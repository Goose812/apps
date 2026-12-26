@file:androidx.annotation.OptIn(androidx.media3.common.util.UnstableApi::class)
package app.media.engine

import android.media.AudioFormat
import android.media.MediaCodec
import android.media.MediaExtractor
import android.media.MediaFormat
import androidx.media3.transformer.Composition
import androidx.media3.transformer.EditedMediaItem
import androidx.media3.transformer.EditedMediaItemSequence
import app.media.data.Item
import app.media.data.Thumbs
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.withContext
import java.io.File
import java.io.RandomAccessFile
import java.nio.ByteBuffer
import java.nio.ByteOrder

object Audio {
    /** AAC in an .m4a file. Sound that already is AAC is copied without loss when [bitrate] is 0. */
    suspend fun m4a(path: String, inMs: Long, outMs: Long, bitrate: Int, volume: Float, out: File, progress: (Float) -> Unit) {
        val fx = androidx.media3.transformer.Effects(Video.gain(volume), emptyList())
        val e = EditedMediaItem.Builder(Video.source(path, inMs, outMs)).setRemoveVideo(true).setEffects(fx).build()
        val c = Composition.Builder(EditedMediaItemSequence.Builder(e).build()).build()
        Video.export(c, if (bitrate == 0) null else VideoOut(0, 0, 0f, Codec.H264, 1_000_000, bitrate), out, progress = progress)
    }

    /** Decodes to 16-bit PCM and hands it over in pieces. Returns sample rate and channels. */
    private fun decode(i: Item, inMs: Long, outMs: Long, alive: () -> Unit, progress: (Float) -> Unit, sink: (ByteBuffer, Int, Int) -> Unit) = Thumbs.open(i).use { fd ->
        val x = MediaExtractor(); var c: MediaCodec? = null
        try {
            x.setDataSource(fd.fileDescriptor)
            val t = (0 until x.trackCount).firstOrNull { x.getTrackFormat(it).getString(MediaFormat.KEY_MIME)?.startsWith("audio/") == true } ?: throw Problem("There is no sound in this file")
            val f = x.getTrackFormat(t); x.selectTrack(t); x.seekTo(inMs * 1000, MediaExtractor.SEEK_TO_PREVIOUS_SYNC)
            val end = if (outMs > 0) outMs * 1000 else if (f.containsKey(MediaFormat.KEY_DURATION)) f.getLong(MediaFormat.KEY_DURATION) else Long.MAX_VALUE
            c = MediaCodec.createDecoderByType(f.getString(MediaFormat.KEY_MIME)!!); c.configure(f, null, null, 0); c.start()
            var rate = f.getInteger(MediaFormat.KEY_SAMPLE_RATE); var ch = f.getInteger(MediaFormat.KEY_CHANNEL_COUNT); var float = false; val b = MediaCodec.BufferInfo(); var fed = false
            while (true) {
                alive()
                if (!fed) { val n = c.dequeueInputBuffer(5000); if (n >= 0) { val s = x.readSampleData(c.getInputBuffer(n)!!, 0); if (s < 0 || x.sampleTime > end) { c.queueInputBuffer(n, 0, 0, 0, MediaCodec.BUFFER_FLAG_END_OF_STREAM); fed = true } else { c.queueInputBuffer(n, 0, s, x.sampleTime, 0); x.advance() } } }
                val o = c.dequeueOutputBuffer(b, 5000)
                if (o == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) { val g = c.outputFormat; rate = g.getInteger(MediaFormat.KEY_SAMPLE_RATE); ch = g.getInteger(MediaFormat.KEY_CHANNEL_COUNT); float = g.containsKey(MediaFormat.KEY_PCM_ENCODING) && g.getInteger(MediaFormat.KEY_PCM_ENCODING) == AudioFormat.ENCODING_PCM_FLOAT }
                else if (o >= 0) {
                    if (b.size > 0 && b.presentationTimeUs >= inMs * 1000 - 30_000) {
                        val buf = c.getOutputBuffer(o)!!; buf.position(b.offset); buf.limit(b.offset + b.size)
                        val pcm = if (!float) buf else { val s = buf.order(ByteOrder.nativeOrder()).asFloatBuffer(); val d = ByteBuffer.allocate(s.remaining() * 2).order(ByteOrder.LITTLE_ENDIAN); while (s.hasRemaining()) d.putShort((s.get().coerceIn(-1f, 1f) * 32767).toInt().toShort()); d.flip(); d }
                        sink(pcm, rate, ch)
                    }
                    if (end != Long.MAX_VALUE) progress(((b.presentationTimeUs - inMs * 1000).toFloat() / (end - inMs * 1000)).coerceIn(0f, 1f))
                    c.releaseOutputBuffer(o, false); if (b.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) break
                }
            }
        } finally { runCatching { c?.stop() }; c?.release(); x.release() }
    }

    suspend fun wav(i: Item, inMs: Long, outMs: Long, out: File, progress: (Float) -> Unit) = withContext(Dispatchers.IO) {
        RandomAccessFile(out, "rw").use { f ->
            f.setLength(0); f.write(ByteArray(44)); var rate = 44100; var ch = 2; var n = 0L
            decode(i, inMs, outMs, { ensureActive() }, progress) { b, r, c -> rate = r; ch = c; val a = ByteArray(b.remaining()); b.get(a); f.write(a); n += a.size; if (n > 4_200_000_000L) throw Problem("WAV files cannot be bigger than 4 GB") }
            f.seek(0); f.write(ByteBuffer.allocate(44).order(ByteOrder.LITTLE_ENDIAN).put("RIFF".toByteArray()).putInt((36 + n).toInt()).put("WAVEfmt ".toByteArray()).putInt(16).putShort(1).putShort(ch.toShort()).putInt(rate).putInt(rate * ch * 2).putShort((ch * 2).toShort()).putShort(16).put("data".toByteArray()).putInt(n.toInt()).array())
        }
    }

    /** Loudness over time in [n] steps, 0..1, for drawing. */
    suspend fun peaks(i: Item, n: Int): FloatArray = withContext(Dispatchers.IO) {
        val all = ArrayList<Float>(4096); var acc = 0; var k = 0
        runCatching { decode(i, 0, 0, { ensureActive() }, {}) { b, _, _ -> val s = b.order(ByteOrder.LITTLE_ENDIAN).asShortBuffer(); while (s.hasRemaining()) { acc = maxOf(acc, kotlin.math.abs(s.get().toInt())); if (++k == 2048) { all += acc / 32768f; acc = 0; k = 0 } } } }
        if (all.isEmpty()) FloatArray(0) else FloatArray(n) { j -> var m = 0f; for (q in j * all.size / n..minOf(all.size - 1, (j + 1) * all.size / n)) m = maxOf(m, all[q]); m }
    }
}
