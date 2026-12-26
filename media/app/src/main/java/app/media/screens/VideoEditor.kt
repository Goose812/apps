@file:androidx.annotation.OptIn(androidx.media3.common.util.UnstableApi::class)
package app.media.screens

import android.graphics.Bitmap
import androidx.compose.foundation.*
import androidx.compose.foundation.gestures.*
import androidx.compose.foundation.layout.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.*
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.*
import androidx.media3.common.PlaybackException
import androidx.media3.common.PlaybackParameters
import androidx.media3.common.Player
import app.media.App
import app.media.Guard
import app.media.LocalNav
import app.media.Screen
import app.media.data.*
import app.media.engine.*
import app.media.ui.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.conflate
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeoutOrNull
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min

/** One cut and grade of one video. [b] 0 means to the end. */
private data class Cut(val a: Long = 0, val b: Long = 0, val d: Develop = Develop(), val speed: Float = 1f, val volume: Float = 1f) { val plain get() = d.isNeutral && speed == 1f && (volume == 1f || volume == 0f) }

private enum class VTool(val label: String, val icon: ImageVector, val dev: Dev? = null) { TRIM("Trim", Ic.scissors), LOOKS("Looks", Ic.magic, Dev.LOOKS), LIGHT("Light", Ic.sun, Dev.LIGHT), COLOUR("Colour", Ic.drop, Dev.COLOUR), CROP("Crop", Ic.crop), SPEED("Speed", Ic.speed), SOUND("Sound", Ic.volume), EFFECTS("Effects", Ic.eye, Dev.EFFECTS), CURVE("Curves", Ic.curve, Dev.CURVE), WHEELS("Wheels", Ic.wheel, Dev.WHEELS), MIX("Mixer", Ic.grid, Dev.MIX), DETAIL("Detail", Ic.waves, Dev.DETAIL) }

val speeds = listOf(.25f, .5f, .75f, 1f, 1.25f, 1.5f, 2f, 4f, 8f)
fun speedName(s: Float) = (if (s % 1f == 0f) s.toInt().toString() else s.toString()) + "×"

/** Centres something of the given shape in the space there is. */
@Composable
fun Stage(aspect: Float, modifier: Modifier = Modifier, content: @Composable BoxScope.() -> Unit) = BoxWithConstraints(modifier.clipToBounds(), Alignment.Center) { val w = min(maxWidth.value, maxHeight.value * aspect); Box(Modifier.size(w.dp, (w / aspect).dp), content = content) }

@Composable
fun VideoEditor(item: Item) {
    val nav = LocalNav.current; var info by remember { mutableStateOf<VideoInfo?>(null) }; var err by remember { mutableStateOf<String?>(null) }
    LaunchedEffect(Unit) { withContext(Dispatchers.IO) { runCatching { info = Video.info(item) }.onFailure { err = Jobs.explain(it) } } }
    val v = info; if (v == null || err != null) { Column(Modifier.fillMaxSize().statusBarsPadding()) { TopBar(item.name, { nav.back(true) }); if (err != null) Empty("This video did not open", err!!) else Bar(null) }; return }
    var st by remember { mutableStateOf(Cut()) }; var kept by remember { mutableStateOf(Cut()) }; val past = remember { mutableStateListOf<Cut>() }; val future = remember { mutableStateListOf<Cut>() }
    fun done() { if (st != kept) { past += kept; kept = st; future.clear() } }
    fun put(c: Cut) { st = c; done() }
    val len = v.durationMs; val end = if (st.b > 0) st.b else len; var tool by remember { mutableStateOf(VTool.TRIM) }; var saving by remember { mutableStateOf(false) }; var leave by remember { mutableStateOf(false) }; var compare by remember { mutableStateOf(false) }; var ratio by remember { mutableFloatStateOf(0f) }; var sample by remember { mutableStateOf<Bitmap?>(null) }
    Guard(if (st != Cut()) ({ leave = true; true }) else null)
    val live = remember { Live() }; val p = rememberPlayer(item, remember { listOf(DevelopEffect(live)) }); var on by remember { mutableStateOf(false) }; val t = position(p); val cropping = tool == VTool.CROP && !compare
    DisposableEffect(p) { val l = object : Player.Listener { override fun onIsPlayingChanged(b: Boolean) { on = b }; override fun onPlayerError(e: PlaybackException) { android.util.Log.e("Media", "player", e); err = "The phone cannot play this video" } }; p.addListener(l); onDispose { p.removeListener(l) } }

    // The grade is read again for every frame. Only a new output size needs a new effect
    val g = st.d.geometry; val shown = when { compare -> Develop(geometry = g); cropping -> st.d.copy(geometry = g.copy(left = 0f, top = 0f, right = 1f, bottom = 1f)); else -> st.d }; val dim = shown.geometry.output(v.width, v.height); var was by remember { mutableStateOf(dim) }
    val want by rememberUpdatedState(shown); var flip by remember { mutableStateOf(false) }
    LaunchedEffect(p) { snapshotFlow { want }.conflate().collect { x ->
        live.develop = x; val o = x.geometry.output(v.width, v.height); if (o != was) { was = o; p.setVideoEffects(listOf(DevelopEffect(live))) }
        // A paused frame is drawn again by seeking a millisecond back and forth, as a seek to the same place does nothing
        if (!p.isPlaying) { flip = !flip; p.seekTo(max(0, p.currentPosition + if (flip) 1 else -1)); withTimeoutOrNull(500) { delay(16); while (p.playbackState == Player.STATE_BUFFERING) delay(8) } }
    } }
    LaunchedEffect(st.speed) { p.playbackParameters = PlaybackParameters(st.speed) }; LaunchedEffect(st.volume) { p.volume = min(1f, st.volume) }
    LaunchedEffect(t, on) { if (on && (t >= end - 20 && end < len || t < st.a - 300)) p.seekTo(st.a) }
    LaunchedEffect(tool) { if (tool == VTool.LOOKS || tool == VTool.LIGHT) withContext(Dispatchers.IO) { sample = runCatching { Video.frame(item, p.let { t }, 800) }.getOrNull() } }
    fun toggle() { if (on) p.pause() else { if (p.playbackState == Player.STATE_ENDED || t >= end - 20 || t < st.a) p.seekTo(st.a); p.play() } }

    Column(Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding()) {
        Row(Modifier.fillMaxWidth().height(56.dp).padding(horizontal = 4.dp), verticalAlignment = Alignment.CenterVertically) {
            IconBtn(Ic.close, "Close") { nav.back() }; IconBtn(Ic.undo, "Undo", enabled = past.isNotEmpty()) { future += kept; kept = past.removeAt(past.lastIndex); st = kept }; IconBtn(Ic.redo, "Redo", enabled = future.isNotEmpty()) { past += kept; kept = future.removeAt(future.lastIndex); st = kept }
            Box(Modifier.size(48.dp).pointerInput(Unit) { detectTapGestures(onPress = { compare = true; tryAwaitRelease(); compare = false }) }.semantics { contentDescription = "Hold to see the original" }, Alignment.Center) { Icn(Ic.eye, null, tint = if (st.d.isNeutral) Ark.inkFaint else Ark.ink) }
            Spacer(Modifier.weight(1f)); Pill("Save", Modifier.padding(end = 8.dp).height(40.dp), enabled = st != Cut()) { p.pause(); saving = true }
        }
        Stage(dim.first.toFloat() / dim.second, Modifier.weight(1f).fillMaxWidth()) { VideoSurface(p, Modifier.fillMaxSize()); if (cropping) CropFrame(g, v.width, v.height, ratio, Modifier.fillMaxSize(), ::done) { st = st.copy(d = st.d.copy(geometry = it)) } else Box(Modifier.fillMaxSize().pointerInput(Unit) { detectTapGestures { toggle() } }) }
        Row(Modifier.fillMaxWidth().padding(end = 16.dp), verticalAlignment = Alignment.CenterVertically) { IconBtn(if (on) Ic.pause else Ic.play, if (on) "Pause" else "Play") { toggle() }; Txt(t.asTime(true), style = Type.digits); Spacer(Modifier.weight(1f)); Txt("${((end - st.a) / st.speed).toLong().asTime(true)} long", style = Type.digits, color = Ark.inkSoft) }
        TrimBar(item, len, st.a, end, t, Modifier.fillMaxWidth().padding(horizontal = 20.dp), { p.pause(); p.isScrubbingModeEnabled = it }, { p.seekTo(it) }, ::done) { a, b -> st = st.copy(a = a, b = if (b >= len) 0 else b) }
        Spacer(Modifier.height(8.dp)); Hair(); val panel = Modifier.fillMaxWidth().height(230.dp)
        when (tool) {
            VTool.TRIM -> Column(panel.verticalScroll(rememberScrollState()).padding(20.dp, 12.dp)) { val f = 1000f / v.fps
                Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(8.dp)) { Chip("Start here", false, enabled = t < end - 100) { put(st.copy(a = t)) }; Chip("End here", false, enabled = t > st.a + 100) { put(st.copy(b = t)) }; Spacer(Modifier.weight(1f)); IconBtn(Ic.prev, "One frame back") { p.pause(); p.seekTo(max(0, (t - f).toLong())) }; IconBtn(Ic.next, "One frame forward") { p.pause(); p.seekTo(min(len, (t + f + 1).toLong())) } }
                Spacer(Modifier.height(8.dp)); Row2(Ic.photo, "Save this frame as a photo") { val at = t; val d = st.d; Jobs.run("Saving frame") { val b = Video.frame(item, at) ?: throw Problem("This frame could not be read"); val o = App.work("frame.jpg"); Images.encode(PhotoGpu.render(b, d), ImageFormat.JPG, 95, o); listOf(Library.save(o, item.name.substringBeforeLast('.') + " frame ${"%d.%01d".format(java.util.Locale.US, at / 1000, at % 1000 / 100)}s.jpg")) } }
                Row2(Ic.film, "Continue in a video project", "More clips, titles, music") { p.pause(); nav.swap(Screen.EditProject("", listOf(item))) } }
            VTool.CROP -> CropPanel(g, v.width, v.height, ratio, panel, false, { ratio = it }, ::done) { st = st.copy(d = st.d.copy(geometry = it)) }
            VTool.SPEED -> Column(panel.padding(20.dp, 16.dp)) { Choice("Speed", speeds.map { it to speedName(it) }, st.speed) { put(st.copy(speed = it)) }; Spacer(Modifier.height(12.dp)); if (st.speed < 1) Txt("Slow motion looks best on videos filmed at 60 fps or more. This one is ${v.fps.toInt()} fps.", style = Type.small, color = Ark.inkSoft) }
            VTool.SOUND -> Column(panel.padding(20.dp, 16.dp)) { if (!v.audio) Txt("This video has no sound", color = Ark.inkSoft) else { Slide("Volume", st.volume * 100, 0f..300f, origin = 100f, format = { "${it.toInt()} %" }, onDone = ::done) { st = st.copy(volume = if (it < 1) 0f else if (abs(it - 100) < 4) 1f else it / 100) }; if (st.volume > 1) Txt("Louder than 100 % is heard only in the saved video.", style = Type.small, color = Ark.inkSoft) } }
            else -> DevelopPanel(st.d, tool.dev!!, sample, panel, video = true, done = ::done) { st = st.copy(d = it) }
        }
        Hair(); ToolRow(VTool.entries.map { Triple(it, it.icon, it.label) }, tool) { tool = it }
    }
    if (saving) SaveVideo(item, v, st, end, { saving = false }) { nav.back(true) }
    if (leave) Leave({ leave = false }, { p.pause(); saving = true }) { nav.back(true) }
}

@Composable
private fun SaveVideo(item: Item, v: VideoInfo, c: Cut, end: Long, close: () -> Unit, gone: () -> Unit) = Sheet("Save a copy", close) {
    var kind by remember { mutableStateOf(if (c.plain) "same" else "video") }; val o = remember { OutPick() }; var side by remember { mutableIntStateOf(480) }; var loc by remember { mutableStateOf(true) }; val ms = ((end - c.a) / c.speed).toLong(); val (w, h) = c.d.geometry.output(v.width, v.height); val rate = min(v.fps * c.speed, max(v.fps, 60f)); val sound = v.audio && c.volume > 0; val name = item.name.substringBeforeLast('.')
    Txt("The original is not changed.", color = Ark.inkSoft); Spacer(Modifier.height(16.dp)); Choice("Save as", (if (c.plain) listOf("same" to "Same quality, fast") else emptyList()) + listOf("video" to if (c.plain) "Other format" else "Video", "gif" to "GIF"), kind) { kind = it }; Spacer(Modifier.height(20.dp))
    when (kind) { "gif" -> { Choice("Longest side", listOf(320 to "320", 480 to "480", 640 to "640"), side) { side = it }; if (ms > 20_000) { Spacer(Modifier.height(12.dp)); Txt("GIFs get very big. Trim it to 20 seconds or less.", color = Ark.warn, style = Type.small) } }; "video" -> OutPanel(o, w, h, rate, v.bitrate, ms, sound); else -> Txt("The picture is copied as it is. Only the first moment after the cut is encoded again.", style = Type.small, color = Ark.inkSoft) }
    if (kind != "gif") Switch("Keep location", loc) { loc = it }; Spacer(Modifier.height(20.dp))
    Pill("Save", Modifier.fillMaxWidth(), enabled = when (kind) { "gif" -> ms <= 20_000; "video" -> o.ready(ms, w, h, rate, sound); else -> true }) { close(); val lim = o.limit
        when (kind) {
            "gif" -> Jobs.run("Making GIF") { j -> val f = App.work("e.gif"); Video.gif(item, c.a, end, c.d, c.speed, side, 12, f) { j.progress = it }; listOf(Library.save(f, "$name.gif")) }
            "same" -> Jobs.run("Trimming video") { j -> val f = App.work("trim.mp4"); Video.trim(item, c.a, c.b, c.volume, loc, f, j); listOf(Library.save(f, "$name cut.mp4")) }
            else -> Jobs.run("Saving video") { j -> val f = if (lim != null) Video.fit(item, lim, j, c.a, c.b, c.d, c.speed, c.volume, o.codec, loc).first else App.work("e.mp4").also { val x = o.out(w, h, rate, v.bitrate).copy(keepLocation = loc); Video.export(Video.single(item.path, c.a, c.b, c.d, c.speed, c.volume, x), x, it) { q -> j.progress = q } }; listOf(Library.save(f, "$name edited.mp4")) }
        }; gone() }
}

/** The whole video as small frames, with a handle at each end of the part that is kept. */
@Composable
fun TrimBar(item: Item, len: Long, a: Long, b: Long, at: Long, modifier: Modifier, drag: (Boolean) -> Unit, seek: (Long) -> Unit, done: () -> Unit, set: (Long, Long) -> Unit) {
    val n = 12; val pics = remember { mutableStateMapOf<Int, ImageBitmap>() }; LaunchedEffect(item.key) { withContext(Dispatchers.IO) { Video.strip(item, n, 220, 0, len) { i, x -> pics[i] = x.asImageBitmap() } } }; val ca by rememberUpdatedState(a); val cb by rememberUpdatedState(b); val raised = Ark.raised
    Canvas(modifier.height(56.dp).systemGestureExclusion().semantics { contentDescription = "Trim" }.pointerInput(len) { awaitEachGesture { val d = awaitFirstDown(); val pad = 14.dp.toPx(); val w = size.width - 2 * pad
        fun ms(x: Float) = ((x - pad) / w * len).toLong().coerceIn(0, len)
        fun x(m: Long) = pad + m.toFloat() / len * w
        val da = abs(d.position.x - (x(ca) - pad / 2)); val db = abs(d.position.x - (x(cb) + pad / 2)); val near = 26.dp.toPx(); val grab = if (min(da, db) > near) 0 else if (da < db) 1 else 2; val off = if (grab == 1) x(ca) - d.position.x else if (grab == 2) x(cb) - d.position.x else 0f; d.consume(); drag(true); if (grab == 0) seek(ms(d.position.x)); val least = min(100L, len)
        while (true) { val c = awaitPointerEvent().changes.firstOrNull { it.id == d.id } ?: break; if (!c.pressed) break; c.consume(); val m = ms(c.position.x + off); when (grab) { 1 -> { val q = m.coerceIn(0, max(0, cb - least)); set(q, cb); seek(q) }; 2 -> { val q = m.coerceIn(min(len, ca + least), len); set(ca, q); seek(q) }; else -> seek(m) } }
        drag(false); done() } }) {
        val pad = 14.dp.toPx(); val w = size.width - 2 * pad; val cw = w / n; drawRect(raised, Offset(pad, 0f), Size(w, size.height))
        for (i in 0 until n) pics[i]?.let { p -> val k = max(cw / p.width, size.height / p.height); val sw = cw / k; val sh = size.height / k; drawImage(p, IntOffset(((p.width - sw) / 2).toInt(), ((p.height - sh) / 2).toInt()), IntSize(sw.toInt(), sh.toInt()), IntOffset((pad + i * cw).toInt(), 0), IntSize(cw.toInt() + 1, size.height.toInt())) }
        val xa = pad + a.toFloat() / len * w; val xb = pad + b.toFloat() / len * w; drawRect(Color(0xB3000000), Offset(pad, 0f), Size(xa - pad, size.height)); drawRect(Color(0xB3000000), Offset(xb, 0f), Size(pad + w - xb, size.height)); val line = 2.dp.toPx(); drawRect(Color.White, Offset(xa - pad, 0f), Size(pad, size.height)); drawRect(Color.White, Offset(xb, 0f), Size(pad, size.height)); drawRect(Color.White, Offset(xa, 0f), Size(xb - xa, line)); drawRect(Color.White, Offset(xa, size.height - line), Size(xb - xa, line))
        for (x in listOf(xa - pad / 2, xb + pad / 2)) drawLine(Color.Black, Offset(x, size.height * .35f), Offset(x, size.height * .65f), line); val x = pad + at.toFloat().coerceIn(0f, len.toFloat()) / len * w; drawLine(Color.Black, Offset(x, 0f), Offset(x, size.height), 4.dp.toPx(), alpha = .5f); drawLine(Color.White, Offset(x, -4.dp.toPx()), Offset(x, size.height + 4.dp.toPx()), line)
    }
}
