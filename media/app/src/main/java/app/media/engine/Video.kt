@file:androidx.annotation.OptIn(androidx.media3.common.util.UnstableApi::class)
package app.media.engine

import android.content.Context
import android.graphics.Bitmap
import android.media.MediaCodecInfo
import android.media.MediaCodecList
import android.media.MediaExtractor
import android.media.MediaFormat
import android.media.MediaMetadataRetriever
import android.net.Uri
import androidx.media3.common.C
import androidx.media3.common.Effect
import androidx.media3.common.MediaItem
import androidx.media3.common.MimeTypes
import androidx.media3.common.SpeedParameters
import androidx.media3.common.VideoFrameProcessingException
import androidx.media3.common.audio.AudioProcessor
import androidx.media3.common.audio.DefaultGainProvider
import androidx.media3.common.audio.GainProcessor
import androidx.media3.common.audio.SpeedProvider
import androidx.media3.common.util.Size
import androidx.media3.container.Mp4LocationData
import androidx.media3.effect.BaseGlShaderProgram
import androidx.media3.effect.FrameDropEffect
import androidx.media3.effect.GlEffect
import androidx.media3.effect.Presentation
import androidx.media3.muxer.Muxer
import androidx.media3.transformer.*
import app.media.App
import app.media.data.Item
import app.media.data.Thumbs
import app.media.data.asTime
import kotlinx.coroutines.*
import java.io.File
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException
import kotlin.math.max
import kotlin.math.min

/** Settings that may change while the video plays. The shader reads them again for every frame. */
class Live(@Volatile var develop: Develop = Develop())

/** [DevelopGl] as a step in the video pipeline. */
class DevelopEffect(private val live: Live, private val withGeometry: Boolean = true, private val still: Boolean = false) : GlEffect {
    constructor(d: Develop) : this(Live(d))
    override fun toGlShaderProgram(context: Context, useHdr: Boolean) = object : BaseGlShaderProgram(false, 1) {
        private val gl = DevelopGl(); private var ready = false; private var iw = 0; private var ih = 0; private var ow = 0; private var oh = 0
        private var geo = Geometry()
        override fun configure(inputWidth: Int, inputHeight: Int): Size {
            if (!ready) { gl.init(); ready = true }
            iw = inputWidth; ih = inputHeight; geo = if (withGeometry) live.develop.geometry else Geometry()
            val (w, h) = geo.output(iw, ih); ow = w; oh = h; return Size(ow, oh)
        }
        override fun drawFrame(inputTexId: Int, presentationTimeUs: Long) = try {
            gl.draw(inputTexId, iw, ih, live.develop.let { d -> if (withGeometry && d.geometry.output(iw, ih) == Pair(ow, oh)) d else d.copy(geometry = geo) }, ow, oh, true, if (still) 0f else (presentationTimeUs / 41_700 % 997) / 997f)
        } catch (e: RuntimeException) { throw VideoFrameProcessingException(e) }
        override fun release() { super.release(); if (ready) gl.release() }
    }
}

data class VideoInfo(val width: Int, val height: Int, val durationMs: Long, val fps: Float, val bitrate: Int, val audio: Boolean, val codec: String, val audioCodec: String, val hdr: Boolean, val audioBitrate: Int)

data class VideoOut(val width: Int, val height: Int, val fps: Float, val codec: Codec, val videoBitrate: Int, val audioBitrate: Int = 160_000, val keepLocation: Boolean = false)

object Video {
    fun info(i: Item): VideoInfo {
        var w = 0; var h = 0; var fps = 0f; var audio = false; var codec = ""; var ac = ""; var hdr = false; var ab = 0; var dur = 0L; var rate = 0
        Thumbs.open(i).use { fd ->
            val x = MediaExtractor()
            try {
                try { x.setDataSource(fd.fileDescriptor) } catch (e: Exception) { throw Problem("Android cannot read this video") }
                for (t in 0 until x.trackCount) { val f = x.getTrackFormat(t); val m = f.getString(MediaFormat.KEY_MIME) ?: ""
                    fun int(k: String) = if (f.containsKey(k)) f.getInteger(k) else 0
                    if (m.startsWith("video/") && codec.isEmpty()) { codec = m; fps = if (f.containsKey(MediaFormat.KEY_FRAME_RATE)) runCatching { f.getInteger(MediaFormat.KEY_FRAME_RATE).toFloat() }.getOrElse { f.getFloat(MediaFormat.KEY_FRAME_RATE) } else 0f
                        hdr = int(MediaFormat.KEY_COLOR_TRANSFER).let { it == MediaFormat.COLOR_TRANSFER_HLG || it == MediaFormat.COLOR_TRANSFER_ST2084 } }
                    if (m.startsWith("audio/") && !audio) { audio = true; ac = m; ab = int(MediaFormat.KEY_BIT_RATE) }
                }
            } finally { x.release() }
            MediaMetadataRetriever().use { r ->
                r.setDataSource(fd.fileDescriptor); fun n(k: Int) = r.extractMetadata(k)?.toDoubleOrNull() ?: 0.0
                w = n(MediaMetadataRetriever.METADATA_KEY_VIDEO_WIDTH).toInt(); h = n(MediaMetadataRetriever.METADATA_KEY_VIDEO_HEIGHT).toInt(); if (n(MediaMetadataRetriever.METADATA_KEY_VIDEO_ROTATION).toInt() % 180 != 0) { val s = w; w = h; h = s }
                dur = n(MediaMetadataRetriever.METADATA_KEY_DURATION).toLong(); rate = n(MediaMetadataRetriever.METADATA_KEY_BITRATE).toInt()
                val c = n(MediaMetadataRetriever.METADATA_KEY_VIDEO_FRAME_COUNT); if (c > 1 && dur > 0) (c * 1000 / dur).toFloat().let { if (fps <= 0 || kotlin.math.abs(it - fps) > 2) fps = it }
            }
        }
        if (rate <= 0 && dur > 0) rate = (i.size * 8000 / dur).toInt()
        return VideoInfo(w, h, dur, if (fps in 1f..960f) fps else 30f, rate, audio, codec, ac, hdr, ab)
    }

    private val encoders by lazy { MediaCodecList(MediaCodecList.REGULAR_CODECS).codecInfos.filter { it.isEncoder } }
    fun canEncode(c: Codec) = encoders.any { e -> e.supportedTypes.any { it.equals(c.mime, true) } }
    fun hardware(c: Codec) = encoders.any { e -> e.isHardwareAccelerated && e.supportedTypes.any { it.equals(c.mime, true) } }
    val codecs by lazy { Codec.entries.filter { canEncode(it) } }

    fun gain(volume: Float, fadeInUs: Long = 0, fadeOutUs: Long = 0, lengthUs: Long = 0): List<AudioProcessor> {
        if (volume == 1f && fadeInUs == 0L && fadeOutUs == 0L) return emptyList()
        val b = DefaultGainProvider.Builder(volume)
        fun scaled(p: DefaultGainProvider.FadeProvider) = DefaultGainProvider.FadeProvider { i, n -> p.getGainFactorAt(i, n) * volume }
        if (fadeInUs > 0) b.addFadeAt(0, fadeInUs, scaled(DefaultGainProvider.FADE_IN_EQUAL_POWER))
        if (fadeOutUs > 0 && lengthUs > fadeOutUs) b.addFadeAt(lengthUs - fadeOutUs, fadeOutUs, scaled(DefaultGainProvider.FADE_OUT_EQUAL_POWER))
        return listOf(GainProcessor(b.build()))
    }

    fun speed(s: Float) = SpeedParameters(object : SpeedProvider { override fun getSpeed(timeUs: Long) = s; override fun getNextSpeedChangeTimeUs(timeUs: Long) = C.TIME_UNSET }, true)

    fun source(path: String, inMs: Long = 0, outMs: Long = 0): MediaItem = MediaItem.Builder().setUri(Uri.fromFile(File(path))).apply {
        if (inMs > 0 || outMs > 0) setClippingConfiguration(MediaItem.ClippingConfiguration.Builder().setStartPositionMs(inMs).apply { if (outMs > 0) setEndPositionMs(outMs) }.build())
    }.build()

    /** One clip: trimmed, graded, sped up or muted. */
    fun single(path: String, inMs: Long, outMs: Long, d: Develop, speed: Float, volume: Float, out: VideoOut?): Composition {
        val fx = ArrayList<Effect>()
        if (!d.isNeutral) fx += DevelopEffect(d)
        if (out != null) { fx += Presentation.createForWidthAndHeight(out.width, out.height, Presentation.LAYOUT_SCALE_TO_FIT); fx += FrameDropEffect.createDefaultFrameDropEffect(out.fps) }
        val e = EditedMediaItem.Builder(source(path, inMs, outMs)).setRemoveAudio(volume <= 0f).setEffects(Effects(gain(volume), fx))
        if (speed != 1f) e.setSpeed(speed(speed))
        // Asking for tone mapping makes Media3 encode everything, HDR or not, so a plain trim must not
        return Composition.Builder(EditedMediaItemSequence.Builder(e.build()).build()).apply { if (out != null || !d.isNeutral) setHdrMode(Composition.HDR_MODE_TONE_MAP_HDR_TO_SDR_USING_OPEN_GL) }.build()
    }

    /** Media3 encodes a whole trim as soon as a bitrate is set. Here it is only meant for the frames that must be encoded anyway. */
    private class Copying(private val f: DefaultEncoderFactory) : androidx.media3.transformer.Codec.EncoderFactory by f { override fun videoNeedsEncoding() = false; override fun audioNeedsEncoding() = false }

    /** Drops the recorded place, which phones store inside the video file. */
    private class Cleaner(private val f: Muxer.Factory, private val keepLocation: Boolean) : Muxer.Factory by f {
        override fun create(path: String): Muxer { val m = f.create(path); return object : Muxer by m { override fun addMetadataEntry(e: androidx.media3.common.Metadata.Entry) { if (keepLocation || e !is Mp4LocationData) m.addMetadataEntry(e) } } }
        override fun supportsWritingNegativeTimestampsInEditList() = f.supportsWritingNegativeTimestampsInEditList()
    }

    /**
     * Runs an export. With [out] null the streams are copied without re-encoding where possible.
     * [keep] is the source's bitrate for a plain trim: only the frames up to the next key frame are encoded again, the rest is copied.
     */
    suspend fun export(c: Composition, out: VideoOut?, file: File, keep: Int = 0, keepLocation: Boolean = out?.keepLocation == true, progress: (Float) -> Unit): ExportResult = withContext(Dispatchers.Main) {
        val enc = DefaultEncoderFactory.Builder(App.ctx).setEnableFallback(true)
        if (out != null) {
            enc.setRequestedVideoEncoderSettings(VideoEncoderSettings.Builder().setBitrate(out.videoBitrate).setBitrateMode(MediaCodecInfo.EncoderCapabilities.BITRATE_MODE_VBR).build())
            if (out.audioBitrate > 0) enc.setRequestedAudioEncoderSettings(AudioEncoderSettings.Builder().setBitrate(out.audioBitrate).build())
        }
        val b = Transformer.Builder(App.ctx).setEncoderFactory(enc.build()).setMuxerFactory(Cleaner(InAppMp4Muxer.Factory(), keepLocation))
        if (keep > 0) { b.experimentalSetTrimOptimizationEnabled(true); enc.setRequestedVideoEncoderSettings(VideoEncoderSettings.Builder().setBitrate((keep * 1.1).toInt().coerceAtLeast(400_000)).build()); b.setEncoderFactory(Copying(enc.build())) }
        if (out != null) b.setVideoMimeType(out.codec.mime).setAudioMimeType(MimeTypes.AUDIO_AAC)
        val t = b.build()
        val poll = launch { val h = ProgressHolder(); while (true) { if (t.getProgress(h) == Transformer.PROGRESS_STATE_AVAILABLE) progress(h.progress / 100f); delay(200) } }
        try {
            suspendCancellableCoroutine { k ->
                t.addListener(object : Transformer.Listener {
                    override fun onCompleted(composition: Composition, exportResult: ExportResult) { if (keep > 0) android.util.Log.i("Media", "trim optimisation ${exportResult.optimizationResult}"); if (k.isActive) k.resume(exportResult) }
                    override fun onError(composition: Composition, exportResult: ExportResult, exportException: ExportException) { if (k.isActive) k.resumeWithException(readable(exportException)) }
                })
                k.invokeOnCancellation { android.os.Handler(android.os.Looper.getMainLooper()).post { t.cancel(); file.delete() } }
                t.start(c, file.path)
            }
        } finally { poll.cancel() }
    }

    private fun readable(e: ExportException): Exception = when (e.errorCode) {
        ExportException.ERROR_CODE_DECODING_FORMAT_UNSUPPORTED, ExportException.ERROR_CODE_DECODER_INIT_FAILED -> Problem("The phone cannot decode this video")
        ExportException.ERROR_CODE_ENCODING_FORMAT_UNSUPPORTED, ExportException.ERROR_CODE_ENCODER_INIT_FAILED -> Problem("The phone's encoder does not support this size or format. Try H.264 or a smaller size.")
        else -> { android.util.Log.e("Media", "export", e); Problem("Export failed: ${e.cause?.message ?: e.message}") }
    }

    /** A plain trim. Copies the picture where it can, and then returns true. A format the phone can read but not write is encoded as H.264 instead. */
    suspend fun trim(i: Item, inMs: Long, outMs: Long, volume: Float, keepLocation: Boolean, file: File, job: Job): Boolean {
        val v = info(i); val c = { o: VideoOut? -> single(i.path, inMs, outMs, Develop(), 1f, volume, o) }
        return try { export(c(null), null, file, max(1, v.bitrate), keepLocation) { job.progress = it }.optimizationResult in 1..2 } catch (e: kotlinx.coroutines.CancellationException) { throw e } catch (e: Exception) {
            android.util.Log.w("Media", "fast trim was not possible: ${e.message}"); job.note = "Encoding as H.264"; file.delete()
            val fps = min(v.fps, 60f); val o = VideoOut(v.width / 2 * 2, v.height / 2 * 2, fps, Codec.H264, min(v.bitrate.toLong(), (v.width * v.height * fps * .2).toLong()).toInt().coerceAtLeast(400_000), 192_000, keepLocation)
            export(c(o), o, file) { job.progress = it }; false
        }
    }

    /** Encodes one video to land under [limit] bytes, measuring the result and trying again if the encoder overshot. */
    suspend fun fit(i: Item, limit: Long, job: Job, inMs: Long = 0, outMs: Long = 0, d: Develop = Develop(), speed: Float = 1f, volume: Float = 1f, codec: Codec = Codec.H264, keepLocation: Boolean = false, base: Float = 0f, span: Float = 1f): Pair<File, VideoPlan> {
        val v = info(i); val len = ((if (outMs > 0) outMs else v.durationMs) - inMs).let { (it / speed).toLong() }
        val (gw, gh) = d.geometry.output(v.width, v.height); var shrink = 1.0; val f = App.work("fit-${System.nanoTime()}.mp4")
        repeat(5) { n ->
            val p = Fit.video(limit, len, gw, gh, min(v.fps * speed, 60f), v.audio && volume > 0, codec, v.bitrate, shrink) ?: throw Problem("${i.name} is ${len.asTime()} long, which is too much for this size limit. Trim it first, or pick a place with a higher limit.")
            job.note = "${p.shortSide}p, ${Fit.words(p)}" + if (n > 0) ", try ${n + 1}" else ""
            f.delete()
            export(single(i.path, inMs, outMs, d, speed, volume, VideoOut(p.width, p.height, p.fps, codec, p.videoBitrate, p.audioBitrate)), VideoOut(p.width, p.height, p.fps, codec, p.videoBitrate, p.audioBitrate, keepLocation), f) { job.progress = base + span * it }
            if (f.length() in 1..limit) return f to p
            shrink = Fit.again(shrink, limit, f.length())
        }
        f.delete(); throw Problem("The phone's encoder will not make this video small enough. Trim it or pick a higher limit.")
    }

    /** Renders a project. With [limit] it is encoded again until it fits. */
    suspend fun project(p: Project, limit: Long?, codec: Codec, plan: VideoOut, job: Job): File {
        val sound = p.sounds.any { it.volume > 0 } || (p.clips + p.upper).any { it.hasAudio && it.volume > 0 }; val f = App.work("project-${System.nanoTime()}.mp4"); var shrink = 1.0
        repeat(if (limit == null) 1 else 5) { n ->
            val o = if (limit == null) plan else { val v = Fit.video(limit, p.lengthMs, p.width, p.height, p.fps.toFloat(), sound, codec, 0, shrink) ?: throw Problem("The project is ${p.lengthMs.asTime()} long, which is too much for this size"); job.note = "${v.shortSide}p, ${Fit.words(v)}"; VideoOut(v.width, v.height, v.fps, codec, v.videoBitrate, v.audioBitrate) }
            f.delete(); export(Timeline.compose(p.copy(width = o.width, height = o.height, fps = o.fps.toInt())), o, f) { job.progress = it }
            if (limit == null || f.length() in 1..limit) return f
            shrink = Fit.again(shrink, limit, f.length())
        }
        f.delete(); throw Problem("The phone's encoder will not make this small enough. Pick a higher limit.")
    }

    fun frame(i: Item, ms: Long, max: Int = 0, exact: Boolean = true): Bitmap? = MediaMetadataRetriever().use { r -> Thumbs.open(i).use { fd ->
        r.setDataSource(fd.fileDescriptor); val o = if (exact) MediaMetadataRetriever.OPTION_CLOSEST else MediaMetadataRetriever.OPTION_CLOSEST_SYNC
        if (max > 0) r.getScaledFrameAtTime(ms * 1000, o, max, max) else r.getFrameAtTime(ms * 1000, o)
    } }?.let { if (it.config == Bitmap.Config.ARGB_8888) it else it.copy(Bitmap.Config.ARGB_8888, false) }

    /** Evenly spaced small frames for a timeline, delivered one by one. */
    fun strip(i: Item, count: Int, px: Int, fromMs: Long, toMs: Long, got: (Int, Bitmap) -> Unit) = runCatching {
        MediaMetadataRetriever().use { r -> Thumbs.open(i).use { fd -> r.setDataSource(fd.fileDescriptor)
            for (n in 0 until count) { if (Thread.interrupted()) return@runCatching; r.getScaledFrameAtTime((fromMs + (toMs - fromMs) * n / count) * 1000, MediaMetadataRetriever.OPTION_CLOSEST_SYNC, px, px)?.let { got(n, it) } }
        } }
    }

    /** First renders a small graded clip in one pass, then takes the frames from that: looking up each frame in the original is many times slower. [side] is the longest side. */
    suspend fun gif(i: Item, inMs: Long, outMs: Long, d: Develop, speed: Float, side: Int, fps: Int, out: File, progress: (Float) -> Unit) = withContext(Dispatchers.IO) {
        val v = info(i); val (gw, gh) = d.geometry.output(v.width, v.height); val k = min(1f, side.toFloat() / max(gw, gh)); val w = (gw * k / 2).toInt().coerceAtLeast(8) * 2; val h = (gh * k / 2).toInt().coerceAtLeast(8) * 2; val small = App.work("gif-${System.nanoTime()}.mp4")
        try {
            val o = VideoOut(w, h, min(fps.toFloat(), v.fps * speed), Codec.H264, (w * h * fps).coerceIn(1_500_000, 12_000_000)); export(single(i.path, inMs, outMs, d, speed, 0f, o), o, small) { progress(it * .7f) }
            MediaMetadataRetriever().use { r -> r.setDataSource(small.path); val n = r.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_FRAME_COUNT)?.toInt() ?: 0; if (n == 0) throw Problem("No frames could be read"); val delay = ((outMs - inMs) / speed / n).toInt()
                out.outputStream().buffered().use { s -> val g = Gif(s, w, h); val px = IntArray(w * h); var at = 0
                    while (at < n) { ensureActive(); for (b in r.getFramesAtIndex(at, min(8, n - at))) { (if (b.width == w && b.height == h) b else Bitmap.createScaledBitmap(b, w, h, true)).getPixels(px, 0, w, 0, 0, w, h); g.frame(px, delay); at++; progress(.7f + .3f * at / n) } }
                    g.close() } }
        } finally { small.delete() }
    }
}
