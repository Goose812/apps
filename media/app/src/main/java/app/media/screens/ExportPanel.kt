package app.media.screens

import androidx.compose.foundation.layout.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import app.media.data.*
import app.media.engine.*
import app.media.ui.*
import kotlin.math.max
import kotlin.math.min

/** What the user picked for an encode. */
class OutPick {
    var codec by mutableStateOf(Codec.H264); var short by mutableIntStateOf(0); var fps by mutableIntStateOf(0); var q by mutableFloatStateOf(60f); var bySize by mutableStateOf(false); var mb by mutableStateOf("20")
    /** Bytes, or null when aiming for quality. */
    val limit get() = if (!bySize) null else mb.replace(',', '.').toDoubleOrNull()?.takeIf { it > 0 }?.let { (it * 1e6).toLong() }
    /** [source] is the bitrate of the original, 0 when there is none to compare with. */
    fun out(w: Int, h: Int, rate: Float, source: Int): VideoOut { val (x, y) = Fit.scaled(w, h, if (short == 0) min(w, h) else short); val f = if (fps == 0) rate else min(fps.toFloat(), rate); val bpp = codec.floor + (codec.plenty * 1.1 - codec.floor) * (q / 100.0).let { it * it * .6 + it * .4 }; val v = bpp * x * y * f; return VideoOut(x, y, f, codec, (if (source > 0) min(v, max(source * 1.15, 200_000.0)) else v).toInt(), 192_000) }
}

@Composable
fun OutPanel(o: OutPick, w: Int, h: Int, rate: Float, source: Int, ms: Long, audio: Boolean) {
    Choice("Format", Video.codecs.map { it to if (Video.hardware(it)) it.label else "${it.label}, slow" }, o.codec) { o.codec = it }; Spacer(Modifier.height(4.dp))
    Txt(when (o.codec) { Codec.H264 -> "Plays everywhere"; Codec.HEVC -> "About a third smaller. Some computers and chat apps cannot play it"; Codec.AV1 -> "Smallest. Only newer devices play it" }, style = Type.small, color = Ark.inkSoft); Spacer(Modifier.height(20.dp))
    Choice("Aim for", listOf(false to "Quality", true to "File size"), o.bySize) { o.bySize = it }; Spacer(Modifier.height(12.dp))
    if (o.bySize) { Field(o.mb, "Largest file size in MB", number = true) { o.mb = it }; val l = o.limit; val p = l?.let { Fit.video(it, ms, w, h, min(rate, 60f), audio, o.codec, source) }; Spacer(Modifier.height(8.dp)); Txt(if (l == null) "Type a number" else if (p == null) "This video is too long for that size" else "${p.shortSide}p at ${p.fps.toInt()} fps, ${Fit.words(p)}", color = Ark.inkSoft); return }
    val s = min(w, h); val steps = listOf(2160, 1440, 1080, 720, 480).filter { it < s }; if (steps.isNotEmpty()) { Choice("Resolution", listOf(0 to "${s}p") + steps.map { it to "${it}p" }, o.short) { o.short = it }; Spacer(Modifier.height(20.dp)) }
    if (rate > 31) { Choice("Frame rate", listOf(0 to "${rate.toInt()} fps", 30 to "30 fps"), o.fps) { o.fps = it }; Spacer(Modifier.height(20.dp)) }
    Slide("Quality", o.q, 5f..100f, origin = 60f) { o.q = it }; val x = o.out(w, h, rate, source); Txt("About ${((x.videoBitrate + if (audio) x.audioBitrate else 0) / 8.0 * ms / 1000).toLong().asSize()}", color = Ark.inkSoft)
}

fun OutPick.ready(ms: Long, w: Int, h: Int, rate: Float, audio: Boolean) = !bySize || limit?.let { Fit.video(it, ms, w, h, min(rate, 60f), audio, codec) } != null
