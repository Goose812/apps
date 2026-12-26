@file:androidx.annotation.OptIn(androidx.media3.common.util.UnstableApi::class)
package app.media.engine

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Typeface
import android.net.Uri
import android.text.Layout
import android.text.StaticLayout
import android.text.TextPaint
import androidx.media3.common.C
import androidx.media3.common.Effect
import androidx.media3.common.MediaItem
import androidx.media3.common.OverlaySettings
import androidx.media3.common.VideoCompositorSettings
import androidx.media3.common.util.Size
import androidx.media3.effect.BaseGlShaderProgram
import androidx.media3.effect.BitmapOverlay
import androidx.media3.effect.GlEffect
import androidx.media3.effect.OverlayEffect
import androidx.media3.effect.Presentation
import androidx.media3.effect.StaticOverlaySettings
import androidx.media3.effect.TextureOverlay
import androidx.media3.transformer.*
import app.media.App
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import java.io.File
import java.util.UUID
import kotlin.math.max
import kotlin.math.min

private fun newId() = UUID.randomUUID().toString().take(8)

enum class Join { CUT, DISSOLVE, BLACK, WHITE }

@Serializable
data class Clip(
    val id: String = newId(), val path: String, val still: Boolean = false, val sourceMs: Long, val hasAudio: Boolean, val w: Int, val h: Int,
    val inMs: Long = 0, val outMs: Long = sourceMs, val speed: Float = 1f, val volume: Float = 1f, val develop: Develop = Develop(), val fill: Boolean = false,
    /** How this clip starts, coming from the one before it. */
    val join: Join = Join.CUT, val joinMs: Long = 600,
    // Only for clips on the upper track
    val startMs: Long = 0, val x: Float = 0f, val y: Float = 0f, val scale: Float = .5f, val opacity: Float = 1f,
) { val lengthMs get() = max(40L, ((outMs - inMs) / speed).toLong()) }

@Serializable data class Title(val id: String = newId(), val text: String = "Title", val startMs: Long, val endMs: Long, val x: Float = 0f, val y: Float = .55f, val size: Float = .08f, val colour: Int = Color.WHITE, val box: Boolean = false, val bold: Boolean = false, val serif: Boolean = false, val fadeMs: Long = 250)
@Serializable data class Sound(val id: String = newId(), val path: String, val sourceMs: Long, val startMs: Long, val inMs: Long = 0, val outMs: Long = sourceMs, val volume: Float = .8f, val fadeInMs: Long = 0, val fadeOutMs: Long = 800) { val lengthMs get() = outMs - inMs }

@Serializable
data class Project(
    val id: String = newId(), val name: String = "Untitled", val width: Int = 1920, val height: Int = 1080, val fps: Int = 30,
    val clips: List<Clip> = emptyList(), val upper: List<Clip> = emptyList(), val titles: List<Title> = emptyList(), val sounds: List<Sound> = emptyList(), val modified: Long = System.currentTimeMillis(),
) {
    /** How much clip [i] overlaps the one before it. Only a dissolve overlaps, and never more than half of either clip. */
    fun overlap(i: Int): Long = if (i <= 0 || clips[i].join != Join.DISSOLVE) 0 else min(clips[i].joinMs, min(clips[i].lengthMs, clips[i - 1].lengthMs) / 2)
    val starts: List<Long> get() { var t = 0L; return clips.indices.map { i -> if (i > 0) t += clips[i - 1].lengthMs - overlap(i); t } }
    val lengthMs: Long get() = clips.lastOrNull()?.let { starts.last() + it.lengthMs } ?: 0
    fun clipAt(ms: Long): Int { val s = starts; return s.indices.lastOrNull { ms >= s[it] } ?: -1 }

    // --- edits, each returning a new project so undo is just the old one

    fun split(ms: Long): Project {
        val i = clipAt(ms); if (i < 0) return this
        val c = clips[i]; val at = ms - starts[i]; if (at < 80 || at > c.lengthMs - 80) return this
        val cut = c.inMs + (at * c.speed).toLong()
        return copy(clips = clips.toMutableList().apply { set(i, c.copy(outMs = cut)); add(i + 1, c.copy(id = newId(), inMs = cut, join = Join.CUT)) })
    }
    fun replace(c: Clip) = copy(clips = clips.map { if (it.id == c.id) c else it }, upper = upper.map { if (it.id == c.id) c else it })
    fun remove(id: String) = copy(clips = clips.filter { it.id != id }.let { l -> if (l.isNotEmpty() && l[0].join == Join.DISSOLVE) listOf(l[0].copy(join = Join.CUT)) + l.drop(1) else l }, upper = upper.filter { it.id != id }, titles = titles.filter { it.id != id }, sounds = sounds.filter { it.id != id })
    fun move(id: String, by: Int): Project { val i = clips.indexOfFirst { it.id == id }; val j = (i + by).coerceIn(0, clips.size - 1); if (i < 0 || i == j) return this; return copy(clips = clips.toMutableList().apply { add(j, removeAt(i)) }) }
    fun duplicate(id: String): Project { val i = clips.indexOfFirst { it.id == id }; return if (i < 0) this else copy(clips = clips.toMutableList().apply { add(i + 1, clips[i].copy(id = newId())) }) }
}

object Projects {
    private val json = Json { ignoreUnknownKeys = true; encodeDefaults = false }
    private val dir get() = File(App.ctx.filesDir, "projects").apply { mkdirs() }
    fun list(): List<Project> = dir.listFiles { f -> f.name.endsWith(".json") }.orEmpty().mapNotNull { runCatching { json.decodeFromString<Project>(it.readText()) }.getOrNull() }.sortedByDescending { it.modified }
    /** Written beside the old file and swapped in, so a crash cannot leave half a project. */
    fun save(p: Project) { val t = File(dir, "${p.id}.tmp"); t.writeText(json.encodeToString(Project.serializer(), p.copy(modified = System.currentTimeMillis()))); t.renameTo(File(dir, "${p.id}.json")) }
    fun delete(p: Project) { File(dir, "${p.id}.json").delete() }
}

/** Turns a project into a Media3 composition. Preview and export use the same one, so what you see is what you get. */
object Timeline {
    private fun us(ms: Long) = ms * 1000

    private fun item(c: Clip, p: Project, live: Live?, upper: Boolean, sound: Boolean = c.sounds, picture: Boolean = true): EditedMediaItem {
        val fx = ArrayList<Effect>()
        if (live != null || !c.develop.isNeutral) fx += DevelopEffect(live ?: Live(c.develop))
        fx += Presentation.createForWidthAndHeight(p.width, p.height, if (c.fill && !upper) Presentation.LAYOUT_SCALE_TO_FIT_WITH_CROP else Presentation.LAYOUT_SCALE_TO_FIT)
        val m = if (c.still) MediaItem.Builder().setUri(Uri.fromFile(File(c.path))).setImageDurationMs(c.lengthMs).build() else Video.source(c.path, c.inMs, c.outMs)
        val b = EditedMediaItem.Builder(m).setFrameRate(p.fps).setRemoveAudio(!sound).setRemoveVideo(!picture).setEffects(Effects(if (sound) Video.gain(c.volume) else emptyList(), if (picture) fx else emptyList()))
        if (c.still) b.setDurationUs(us(c.lengthMs)) else { b.setDurationUs(us(c.sourceMs)); if (c.speed != 1f) b.setSpeed(Video.speed(c.speed)) }
        return b.build()
    }

    private val both = setOf(C.TRACK_TYPE_VIDEO, C.TRACK_TYPE_AUDIO)

    /** Where a picture track is at one moment. x and y run from -1 to 1 with y down; w and h are the share of the frame its picture fills at scale 1. */
    data class Place(val alpha: Float, val x: Float = 0f, val y: Float = 0f, val scale: Float = 1f, val w: Float = 1f, val h: Float = 1f)
    private val full = Place(1f); private val none = Place(0f)

    /** The clips of each picture track, topmost first: upper clips, then the main clips, which take turns on two tracks if any dissolve. */
    private fun split(p: Project): Pair<List<List<Clip>>, List<List<Int>>> {
        val total = p.lengthMs; val up = lanes(p.upper.filter { it.startMs < total }).map { l -> l.map { c -> val room = total - c.startMs; if (c.lengthMs > room) c.copy(outMs = c.inMs + (room * c.speed).toLong()) else c } }
        val all = p.clips.indices.toList(); val main = if (all.any { p.overlap(it) > 0 }) listOf(all.filter { it % 2 == 1 }, all.filter { it % 2 == 0 }) else listOf(all)
        return up to main
    }

    private val Clip.sounds get() = !still && hasAudio && volume > 0f

    /**
     * Each picture track, with its sound as a track of its own if some of it is silent. Media3 can fill in silence by itself, but if a track begins
     * with a silent clip that fails at random when exporting (its loader asks for a sound track before the exporter is ready).
     */
    private fun tracks(p: Project, live: Map<String, Live>, hole: ((Long) -> EditedMediaItem)? = null): List<Pair<EditedMediaItemSequence, EditedMediaItemSequence?>> {
        val total = p.lengthMs; val starts = p.starts; val (up, main) = split(p)
        fun track(list: List<Pair<Long, Clip>>, upper: Boolean): Pair<EditedMediaItemSequence, EditedMediaItemSequence?> {
            fun build(types: Set<Int>, wanted: (Clip) -> Boolean, make: (Clip) -> EditedMediaItem): EditedMediaItemSequence {
                val b = EditedMediaItemSequence.Builder(types); var t = 0L; fun gap(ms: Long) { if (hole != null && C.TRACK_TYPE_VIDEO in types) b.addItem(hole(ms)) else b.addGap(us(ms)) }
                for ((at, c) in list) if (wanted(c)) { if (at > t) gap(at - t); b.addItem(make(c)); t = max(t, at) + c.lengthMs }
                if (t < total) gap(total - t); return b.build()
            }
            fun pic(c: Clip, sound: Boolean) = item(c, p, live[c.id], upper, sound)
            var end = 0L; val solid = list.all { (at, c) -> (at <= end && c.sounds).also { end = at + c.lengthMs } } && end >= total
            if (solid) return build(both, { true }) { pic(it, true) } to null
            return build(setOf(C.TRACK_TYPE_VIDEO), { true }) { pic(it, false) } to if (list.any { it.second.sounds }) build(setOf(C.TRACK_TYPE_AUDIO), { it.sounds }) { item(it, p, null, upper, true, false) } else null
        }
        return up.map { l -> track(l.map { it.startMs to it }, true) } + main.map { l -> track(l.map { starts[it] to p.clips[it] }, false) }
    }

    /** Media3 fills gaps with black, which in the preview would cover the tracks below until the next clip has its first picture ready. This filler is see-through. */
    private fun hole(ms: Long): EditedMediaItem {
        val f = File(App.ctx.cacheDir, "clear.png"); if (f.length() == 0L) f.outputStream().use { Bitmap.createBitmap(16, 16, Bitmap.Config.ARGB_8888).compress(Bitmap.CompressFormat.PNG, 100, it) }
        return EditedMediaItem.Builder(MediaItem.Builder().setUri(Uri.fromFile(f)).setImageDurationMs(ms).build()).setDurationUs(us(ms)).setFrameRate(5).build()
    }

    /** Opacity and place of each picture track over time, in the same order as [tracks]. The last picture stays when the end is reached. */
    fun places(p: Project): List<(Float) -> Place> { val end = p.lengthMs - 1f; return spots(p).map { f -> { ms: Float -> f(min(ms, end)) } } }
    private fun spots(p: Project): List<(Float) -> Place> {
        val starts = p.starts; val (up, main) = split(p)
        return up.map { l -> { ms: Float -> val c = l.lastOrNull { ms >= it.startMs && ms < it.startMs + it.lengthMs }
            if (c == null) none else { val (w, h) = c.develop.geometry.output(c.w, c.h); val k = min(p.width.toFloat() / w, p.height.toFloat() / h); Place(c.opacity, c.x, c.y, c.scale, w * k / p.width, h * k / p.height) } } } +
        main.mapIndexed { n, l -> { ms: Float -> if (n == main.size - 1) full else {
            val i = l.lastOrNull { ms >= starts[it] && ms < starts[it] + p.clips[it].lengthMs }
            if (i == null) none else {
                val a = p.overlap(i); val z = if (i + 1 < p.clips.size) p.overlap(i + 1) else 0; val t = ms - starts[i]; val left = p.clips[i].lengthMs - t
                Place(min(if (a > 0) t / a else 1f, if (z > 0) left / z else 1f).coerceIn(0f, 1f))
            } } } }
    }

    private fun sounds(p: Project) = p.sounds.filter { it.startMs < p.lengthMs }.map { s ->
        val end = min(s.outMs, s.inMs + p.lengthMs - s.startMs); val len = end - s.inMs
        val e = EditedMediaItem.Builder(Video.source(s.path, s.inMs, end)).setRemoveVideo(true).setDurationUs(us(s.sourceMs)).setEffects(Effects(Video.gain(s.volume, us(s.fadeInMs), us(min(s.fadeOutMs, len / 2)), us(len)), emptyList())).build()
        EditedMediaItemSequence.Builder(setOf(C.TRACK_TYPE_AUDIO)).apply { if (s.startMs > 0) addGap(us(s.startMs)) }.addItem(e).build()
    }

    private fun dips(p: Project) = p.clips.indices.filter { it > 0 && (p.clips[it].join == Join.BLACK || p.clips[it].join == Join.WHITE) }.map { Dip(p.starts[it], p.clips[it].joinMs, p.clips[it].join == Join.WHITE) } +
        (if (p.clips.firstOrNull()?.join == Join.BLACK) listOf(Dip(0, p.clips[0].joinMs, false)) else emptyList())
    /** How far the picture is faded at [ms]: 0 not at all, 1 to black, -1 to white. */
    private fun fade(l: List<Dip>, ms: Float): Float { var a = 0f; for (d in l) { val v = (1 - kotlin.math.abs(ms - d.atMs) / (d.ms / 2f)).coerceIn(0f, 1f); if (v > kotlin.math.abs(a)) a = if (d.white) -v else v }; return a }
    fun fade(p: Project): (Float) -> Float { val l = dips(p); return { fade(l, it) } }
    fun opacity(t: Title, ms: Float): Float { val f = max(1f, t.fadeMs.toFloat()); return if (ms < t.startMs || ms > t.endMs) 0f else min((ms - t.startMs) / f, (t.endMs - ms) / f).coerceIn(0f, 1f) }

    /** The whole project as one composition, for exporting. */
    fun compose(p: Project): Composition {
        val pics = tracks(p, emptyMap()); val places = places(p); val top = ArrayList<Effect>(); val d = dips(p)
        if (d.isNotEmpty()) top += DipEffect(d)
        if (p.titles.isNotEmpty()) top += OverlayEffect(p.titles.map { TitleOverlay(it, p) as TextureOverlay })
        val c = Composition.Builder(pics.map { it.first } + pics.mapNotNull { it.second } + sounds(p)).setHdrMode(Composition.HDR_MODE_TONE_MAP_HDR_TO_SDR_USING_OPEN_GL).setEffects(Effects(emptyList(), top))
        // With a single picture track there is nothing to combine, and Media3 refuses the setting
        if (pics.size > 1) c.setVideoCompositorSettings(object : VideoCompositorSettings {
            override fun getOutputSize(inputSizes: List<Size>) = Size(p.width, p.height)
            override fun getOverlaySettings(inputId: Int, presentationTimeUs: Long): OverlaySettings { val a = places.getOrNull(inputId)?.invoke(presentationTimeUs / 1000f) ?: full; return StaticOverlaySettings.Builder().setScale(a.scale, a.scale).setBackgroundFrameAnchor(a.x, -a.y).setAlphaScale(a.alpha).build() }
        })
        return c.build()
    }

    /** One composition per picture track, bottom first, for [Preview]. Places, fades and titles are left to the editor to draw. @param live current grading per clip id, so sliders act on the running preview. */
    fun layers(p: Project, live: Map<String, Live>): List<Composition> = tracks(p, live, ::hole).reversed().mapIndexed { i, s -> Composition.Builder(listOfNotNull(s.first, s.second) + if (i == 0) sounds(p) else emptyList()).setHdrMode(Composition.HDR_MODE_TONE_MAP_HDR_TO_SDR_USING_OPEN_GL).build() }

    /** Upper clips that overlap in time go on separate tracks. */
    private fun lanes(c: List<Clip>): List<List<Clip>> { val l = ArrayList<MutableList<Clip>>(); for (x in c.sortedBy { it.startMs }) (l.firstOrNull { x.startMs >= it.last().startMs + it.last().lengthMs } ?: ArrayList<Clip>().also { l += it }).add(x); return l.reversed() }

    data class Dip(val atMs: Long, val ms: Long, val white: Boolean)

    /** Fade through black or white around a cut. */
    private class DipEffect(private val dips: List<Dip>) : GlEffect {
        override fun toGlShaderProgram(context: android.content.Context, useHdr: Boolean) = object : BaseGlShaderProgram(false, 1) {
            private val gl = DevelopGl(); private var on = false; private var w = 0; private var h = 0
            override fun configure(inputWidth: Int, inputHeight: Int): Size { if (!on) { gl.init(); on = true }; w = inputWidth; h = inputHeight; return Size(w, h) }
            override fun drawFrame(inputTexId: Int, presentationTimeUs: Long) {
                gl.draw(inputTexId, w, h, Develop(), w, h, true, fadeTo = fade(dips, presentationTimeUs / 1000f))
            }
            override fun release() { super.release(); if (on) gl.release() }
        }
    }

    fun drawTitle(t: Title, w: Int, h: Int): Bitmap {
        val p = TextPaint(Paint.ANTI_ALIAS_FLAG).apply { color = t.colour; textSize = t.size * min(w, h); typeface = Typeface.create(if (t.serif) Typeface.SERIF else Typeface.SANS_SERIF, if (t.bold) 700 else 400, false); if (!t.box) setShadowLayer(textSize * .08f, 0f, textSize * .03f, 0x66000000) }
        val pad = p.textSize * .4f; val text = t.text.ifEmpty { " " }
        val want = text.lines().maxOf { p.measureText(it) }.let { min(it + 2, w * .9f) }.toInt().coerceAtLeast(1)
        val l = StaticLayout.Builder.obtain(text, 0, text.length, p, want).setAlignment(Layout.Alignment.ALIGN_CENTER).setIncludePad(false).build()
        val b = Bitmap.createBitmap((want + 2 * pad).toInt(), (l.height + 2 * pad).toInt(), Bitmap.Config.ARGB_8888); val c = Canvas(b)
        if (t.box) c.drawColor(if (Color.luminance(t.colour) > .4f) 0xB3000000.toInt() else 0xD9FFFFFF.toInt())
        c.translate(pad, pad); l.draw(c); return b
    }

    private class TitleOverlay(private val t: Title, private val p: Project) : BitmapOverlay() {
        private val b by lazy { drawTitle(t, p.width, p.height) }
        override fun getBitmap(presentationTimeUs: Long) = b
        override fun getOverlaySettings(presentationTimeUs: Long): OverlaySettings {
            return StaticOverlaySettings.Builder().setAlphaScale(opacity(t, presentationTimeUs / 1000f)).setBackgroundFrameAnchor(t.x, -t.y).build()
        }
    }
}
