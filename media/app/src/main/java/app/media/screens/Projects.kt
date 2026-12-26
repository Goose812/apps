@file:androidx.annotation.OptIn(androidx.media3.common.util.UnstableApi::class)
package app.media.screens

import android.graphics.Bitmap
import androidx.compose.foundation.*
import androidx.compose.foundation.gestures.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.*
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipRect
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.*
import androidx.compose.ui.unit.*
import app.media.App
import app.media.Guard
import app.media.LocalNav
import app.media.Nav
import app.media.Screen
import app.media.data.*
import app.media.engine.*
import app.media.ui.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.conflate
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeoutOrNull
import kotlinx.coroutines.withContext
import java.io.File
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

@Composable
fun ProjectsScreen() {
    val nav = LocalNav.current; var tick by remember { mutableIntStateOf(0) }; var list by remember { mutableStateOf<List<Project>?>(null) }; var menu by remember { mutableStateOf<Project?>(null) }; var name by remember { mutableStateOf<Project?>(null) }; var drop by remember { mutableStateOf<Project?>(null) }; val scope = rememberCoroutineScope()
    LaunchedEffect(tick, nav.stack.size) { list = withContext(Dispatchers.IO) { Projects.list() } }
    fun new() = nav.go(Screen.Pick("Pick clips in order", setOf(Kind.VIDEO, Kind.IMAGE), true) { nav.go(Screen.EditProject("", it)) })
    fun edit(f: () -> Unit) { scope.launch { withContext(Dispatchers.IO) { f() }; tick++ } }
    Column(Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding()) {
        TopBar("Video projects", { nav.back() }) { IconBtn(Ic.plus, "New project") { new() } }; Hair(); val l = list
        if (l == null) Bar(null) else if (l.isEmpty()) Empty("No projects yet", "A project joins clips and photos on a timeline, with titles, music, transitions and a grade per clip.") { Pill("New project") { new() } }
        else LazyColumn { items(l, key = { it.id }) { p -> Row(Modifier.fillMaxWidth().clickable { nav.go(Screen.EditProject(p.id)) }.padding(20.dp, 12.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(112.dp, 63.dp).background(Ark.surface)) { p.clips.firstOrNull()?.let { File(it.path) }?.takeIf { it.exists() }?.let { Pic(itemOf(it), Modifier.fillMaxSize()) } }; Spacer(Modifier.width(16.dp))
            Column(Modifier.weight(1f)) { Txt(p.name, maxLines = 1); Txt("${p.lengthMs.asTime()}, ${p.clips.size} ${if (p.clips.size == 1) "clip" else "clips"}", style = Type.small, color = Ark.inkSoft) }; IconBtn(Ic.more, "More") { menu = p } } } }
    }
    menu?.let { p -> Sheet(p.name, { menu = null }) { Row2(Ic.edit, "Rename") { name = p; menu = null }; Row2(Ic.copy, "Duplicate") { edit { Projects.save(p.copy(id = java.util.UUID.randomUUID().toString().take(8), name = p.name + " copy")) }; menu = null }; Row2(Ic.trash, "Delete", danger = true) { drop = p; menu = null } } }
    name?.let { p -> Ask("Rename project", "Name", p.name, onClose = { name = null }) { n -> edit { Projects.save(p.copy(name = n.trim())) } } }
    drop?.let { p -> Confirm("Delete ${p.name}?", "Only the project is deleted. Your clips and finished videos stay.", "Delete", true, { drop = null }) { edit { Projects.delete(p) } } }
}

/** Reads a video or a picture into a clip. Big or unusual pictures get a smaller copy the video pipeline can handle. */
private fun clipOf(i: Item, startMs: Long = 0): Clip {
    if (i.kind == Kind.VIDEO) { val v = Video.info(i); return Clip(path = i.path, sourceMs = v.durationMs, hasAudio = v.audio, w = v.width, h = v.height, startMs = startMs) }
    val (w, h) = Images.size(i); var path = i.path; var rw = w; var rh = h
    if (max(w, h) > 3840 || i.ext !in setOf("jpg", "jpeg", "png", "webp") || runCatching { androidx.exifinterface.media.ExifInterface(i.file).getAttributeInt(androidx.exifinterface.media.ExifInterface.TAG_ORIENTATION, 1) }.getOrDefault(1) > 1) { val f = File(File(App.ctx.filesDir, "stills").apply { mkdirs() }, "${i.path.hashCode().toUInt()}-${i.modified}.jpg"); val b = Images.decode(i, 3840); rw = b.width; rh = b.height; if (!f.exists()) Images.encode(b, ImageFormat.JPG, 93, f); path = f.path }
    return Clip(path = path, still = true, sourceMs = 4000, hasAudio = false, w = rw, h = rh, startMs = startMs)
}

private enum class PT { GRADE, CROP, SPEED, VOLUME, JOIN, LENGTH, PLACE, TITLE, SOUND, FORMAT }
private sealed interface Sel { val id: String; data class Main(override val id: String) : Sel; data class Upper(override val id: String) : Sel; data class Text(override val id: String) : Sel; data class Audio(override val id: String) : Sel }
private data class Block(val sel: Sel, val lane: Int, val from: Long, val to: Long)

private fun <T> lanes(l: List<T>, a: (T) -> Long, b: (T) -> Long): List<Pair<T, Int>> { val ends = ArrayList<Long>(); return l.sortedBy(a).map { x -> var k = ends.indexOfFirst { it <= a(x) }; if (k < 0) { ends += 0L; k = ends.size - 1 }; ends[k] = b(x); x to k } }

@Composable
fun ProjectEditor(id: String, add: List<Item>) {
    val nav = LocalNav.current; var start by remember { mutableStateOf<Project?>(null) }; var err by remember { mutableStateOf<String?>(null) }
    LaunchedEffect(Unit) { withContext(Dispatchers.IO) { runCatching {
        start = if (id.isNotEmpty()) Projects.list().firstOrNull { it.id == id } ?: throw Problem("The project is gone") else {
            val c = add.map { clipOf(it) }; val f = c.first(); val v = c.firstOrNull { !it.still }?.let { Video.info(itemOf(File(it.path))) }; val r = f.w.toFloat() / f.h
            val (w, h) = if (r > 1.2f) 1920 to 1080 else if (r < .85f) 1080 to 1920 else 1080 to 1080; val fps = v?.fps ?: 30f
            Project(name = add[0].name.substringBeforeLast('.'), width = w, height = h, fps = if (fps > 45) 60 else if (fps < 24.5f) 24 else if (fps < 27) 25 else 30, clips = c).also { Projects.save(it) } } }.onFailure { android.util.Log.e("Media", "project", it); err = Jobs.explain(it) } } }
    val s = start; if (s == null) Column(Modifier.fillMaxSize().statusBarsPadding()) { TopBar("Video project", { nav.back(true) }); if (err != null) Empty("The project did not open", err!!) else Bar(null) } else Editor(s, nav)
}

@Composable
private fun Editor(first: Project, nav: Nav) {
    val scope = rememberCoroutineScope(); val ctx = LocalContext.current; val dens = LocalDensityPx()
    var st by remember { mutableStateOf(first) }; var kept by remember { mutableStateOf(first) }; val past = remember { mutableStateListOf<Project>() }; val future = remember { mutableStateListOf<Project>() }
    fun done() { if (st != kept) { past += kept; if (past.size > 100) past.removeAt(0); kept = st; future.clear() } }
    fun put(p: Project) { st = p; done() }
    LaunchedEffect(kept) { delay(300); withContext(Dispatchers.IO) { Projects.save(kept) } }; DisposableEffect(Unit) { onDispose { Projects.save(kept) } }
    val reel = remember { Reel() }; var sel by remember { mutableStateOf<Sel?>(null) }; var panel by remember { mutableStateOf<PT?>(null) }; var part by remember { mutableStateOf(Dev.LOOKS) }; var at by remember { mutableLongStateOf(0L) }; var err by remember { mutableStateOf<String?>(null) }; var busy by remember { mutableStateOf(false) }; var saving by remember { mutableStateOf(false) }; var typing by remember { mutableStateOf<Title?>(null) }; var ratio by remember { mutableFloatStateOf(0f) }; var sample by remember { mutableStateOf<Bitmap?>(null) }
    Guard(when { panel != null -> ({ panel = null; true }); sel != null -> ({ sel = null; true }); else -> null })
    val gone = remember(st.clips, st.upper, st.sounds) { ((st.clips + st.upper).map { it.id to it.path } + st.sounds.map { it.id to it.path }).filter { !File(it.second).exists() }.map { it.first } }
    val clip = (st.clips + st.upper).firstOrNull { it.id == sel?.id }; val title = st.titles.firstOrNull { it.id == sel?.id }; val sound = st.sounds.firstOrNull { it.id == sel?.id }; val upper = sel is Sel.Upper

    // --- preview: one player per picture track, stacked as layers. Places, fades and titles are drawn here, so moving them needs no new composition.
    val lives = remember { HashMap<String, Live>() }; val p = remember { Preview(ctx) { err = "The preview stopped. Exporting may still work." } }; val on = p.playing
    DisposableEffect(p) { onDispose { p.release() } }; Pausing { p.pause() }
    val cropping = panel == PT.CROP && clip != null; val now by rememberUpdatedState(st)
    val shape = remember(st) { fun c(x: Clip) = x.copy(develop = Develop(geometry = x.develop.geometry))
        st.copy(name = "", titles = emptyList(), clips = st.clips.map(::c), upper = st.upper.map { c(it).copy(x = 0f, y = 0f, scale = 1f, opacity = 1f) }) }
    fun feed() = (st.clips + st.upper).forEach { lives.getOrPut(it.id) { Live() }.develop = it.develop }
    var ready by remember { mutableStateOf(false) }; var target by remember { mutableLongStateOf(0L) }
    LaunchedEffect(shape, gone) { at = at.coerceIn(0, max(0, st.lengthMs - 1)); if (st.clips.isEmpty() || gone.isNotEmpty()) { p.release(); ready = false; return@LaunchedEffect }
        if (ready) delay(140); feed(); val k = 720f / min(st.width, st.height); val small = st.copy(width = (st.width * k / 2).roundToInt() * 2, height = (st.height * k / 2).roundToInt() * 2)
        runCatching { err = null; p.load(Timeline.layers(small, lives), at); ready = true }.onFailure { android.util.Log.e("Media", "compose", it); err = Jobs.explain(it) } }
    // One request at a time: those that arrive while a frame is on its way are skipped
    LaunchedEffect(p) { var went = target; snapshotFlow { now to target }.conflate().collect { (_, to) -> feed(); if (!ready || p.playing) { went = to; return@collect }
        if (to != went) { went = to; p.seek(to) } else p.redraw(); withTimeoutOrNull(1500) { delay(16); while (!p.settled) delay(8) } } }
    LaunchedEffect(on) { while (p.playing) { p.sync(); at = min(p.at, st.lengthMs); delay(16) } }
    fun seek(ms: Long) { at = ms.coerceIn(0, max(0, st.lengthMs - 1)); target = at }
    fun toggle() { if (p.playing) p.pause() else if (st.clips.isNotEmpty() && gone.isEmpty()) { if (at >= st.lengthMs - 60) at = 0; if (abs(p.at - at) > 40) p.seek(at); p.play() } }
    var still by remember { mutableStateOf<ImageBitmap?>(null) }
    LaunchedEffect(cropping, clip?.develop?.copy(geometry = clip.develop.geometry.copy(left = 0f, top = 0f, right = 1f, bottom = 1f))) { if (cropping) { val c = clip!!; val into = at - if (upper) c.startMs else st.starts[st.clips.indexOf(c)]; withContext(Dispatchers.IO) { runCatching { Stills.whole(c, into)?.asImageBitmap() }.getOrNull() }?.let { still = it } } else still = null }
    LaunchedEffect(panel, part, sel) { val c = clip; if (panel == PT.GRADE && c != null) sample = withContext(Dispatchers.IO) { runCatching { if (c.still) Images.decode(itemOf(File(c.path)), 700) else { val s0 = if (upper) c.startMs else st.starts[st.clips.indexOf(c)]; Video.frame(itemOf(File(c.path)), (c.inMs + ((at - s0) * c.speed).toLong()).coerceIn(c.inMs, c.outMs - 1), 700) } }.getOrNull() } }

    fun load(l: List<Item>, use: (List<Clip>) -> Unit) { busy = true; scope.launch { val r = withContext(Dispatchers.IO) { runCatching { l.map { clipOf(it) } } }; busy = false; r.onSuccess(use).onFailure { err = Jobs.explain(it) } } }
    fun addClips() { p.pause(); nav.go(Screen.Pick("Pick clips in order", setOf(Kind.VIDEO, Kind.IMAGE), true) { l -> load(l) { c -> val i = st.clipAt(at) + 1; put(st.copy(clips = st.clips.toMutableList().apply { addAll(i, c) })) } }) }
    fun addUpper() { p.pause(); nav.go(Screen.Pick("Pick what goes on top", setOf(Kind.VIDEO, Kind.IMAGE), false) { l -> load(l) { c -> val x = c[0].copy(startMs = at, scale = .45f, x = .45f, y = -.45f, volume = 0f); put(st.copy(upper = st.upper + x)); sel = Sel.Upper(x.id) } }) }
    fun addSound() { p.pause(); nav.go(Screen.Pick("Pick a sound", setOf(Kind.AUDIO), false) { l -> scope.launch { val ms = withContext(Dispatchers.IO) { runCatching { soundMs(l[0]) }.getOrDefault(0L) }; if (ms <= 0) err = "This sound cannot be read" else { val s = Sound(path = l[0].path, sourceMs = ms, startMs = at); put(st.copy(sounds = st.sounds + s)); sel = Sel.Audio(s.id) } } }) }
    fun setClip(c: Clip) { st = st.replace(c) }
    fun setTitle(t: Title) { st = st.copy(titles = st.titles.map { if (it.id == t.id) t else it }) }
    fun setSound(s: Sound) { st = st.copy(sounds = st.sounds.map { if (it.id == s.id) s else it }) }
    fun newTitle() { p.pause(); typing = Title(text = "", startMs = at, endMs = min(st.lengthMs, at + 3000).coerceAtLeast(at + 500)) }

    Column(Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding()) {
        Row(Modifier.fillMaxWidth().height(56.dp).padding(horizontal = 4.dp), verticalAlignment = Alignment.CenterVertically) {
            IconBtn(Ic.back, "Back") { panel = null; sel = null; nav.back(true) }; IconBtn(Ic.undo, "Undo", enabled = past.isNotEmpty()) { future += kept; kept = past.removeAt(past.lastIndex); st = kept }; IconBtn(Ic.redo, "Redo", enabled = future.isNotEmpty()) { past += kept; kept = future.removeAt(future.lastIndex); st = kept }
            Txt(st.name, Modifier.weight(1f).padding(horizontal = 8.dp), style = Type.small, color = Ark.inkSoft, maxLines = 1); Pill("Export", Modifier.padding(end = 8.dp).height(40.dp), enabled = st.clips.isNotEmpty() && gone.isEmpty()) { p.pause(); saving = true }
        }
        Stage(st.width.toFloat() / st.height, Modifier.weight(1f).fillMaxWidth()) {
            Box(Modifier.fillMaxSize().background(Color(0xFF101010))); if (st.clips.isNotEmpty() && !cropping) Layers(st, p) { at }
            if (cropping) { val c = clip!!; val (cw, ch) = c.develop.geometry.canvas(c.w, c.h); Stage(cw.toFloat() / ch, Modifier.fillMaxSize()) { still?.let { Image(it, null, Modifier.fillMaxSize()) }; CropFrame(c.develop.geometry, c.w, c.h, ratio, Modifier.fillMaxSize(), ::done) { g -> setClip(c.copy(develop = c.develop.copy(geometry = g))) } } }
            else Placer(st, sel, at, Modifier.fillMaxSize(), { toggle() }, { sel = it }, ::done, { setTitle(it) }) { setClip(it) }
            if (busy) Bar(null, Modifier.align(Alignment.TopCenter))
        }
        if (gone.isNotEmpty()) Row(Modifier.fillMaxWidth().background(Ark.raised).padding(20.dp, 8.dp), verticalAlignment = Alignment.CenterVertically) { Txt("${gone.size} ${if (gone.size == 1) "file has" else "files have"} been moved or deleted", Modifier.weight(1f), style = Type.small, color = Ark.warn); LinkBtn("Remove them") { put(gone.fold(st) { a, x -> a.remove(x) }) } }
        err?.let { Txt(it, Modifier.padding(20.dp, 4.dp), style = Type.small, color = Ark.danger) }
        Row(Modifier.fillMaxWidth().padding(end = 8.dp), verticalAlignment = Alignment.CenterVertically) { IconBtn(if (on) Ic.pause else Ic.play, if (on) "Pause" else "Play") { toggle() }; Txt(at.asTime(true), style = Type.digits); Txt(" / ${st.lengthMs.asTime(true)}", style = Type.digits, color = Ark.inkSoft); Spacer(Modifier.weight(1f)); val f = 1000L / st.fps + 1; IconBtn(Ic.prev, "One frame back") { p.pause(); seek(at - f) }; IconBtn(Ic.next, "One frame forward") { p.pause(); seek(at + f) } }
        Hair(); val tall = Modifier.fillMaxWidth().height(262.dp); val pt = panel
        if (pt == null) Track(reel, st, sel, at, gone, tall, { sel = it }, { p.pause(); p.scrub(it) }, ::seek, ::done) { st = it }
        else Column(tall) {
            Row(Modifier.fillMaxWidth().height(48.dp), verticalAlignment = Alignment.CenterVertically) { if (pt == PT.GRADE) Tabs(Dev.entries.map { it to it.label }, part, Modifier.weight(1f)) { part = it } else Txt(when (pt) { PT.CROP -> "Crop"; PT.SPEED -> "Speed"; PT.VOLUME, PT.SOUND -> "Sound"; PT.JOIN -> "Transition into this clip"; PT.LENGTH -> "Length"; PT.PLACE -> "Size and place"; PT.TITLE -> "Title"; PT.FORMAT -> "Project format"; else -> "" }, Modifier.weight(1f).padding(start = 20.dp), style = Type.heading); IconBtn(Ic.check, "Done") { panel = null } }
            val body = Modifier.fillMaxWidth().weight(1f).verticalScroll(rememberScrollState()).padding(20.dp, 4.dp)
            when {
                pt == PT.FORMAT -> Column(body) { Choice("Shape", listOf(1920 to 1080 to "16:9", 1080 to 1920 to "9:16", 1080 to 1080 to "1:1", 1080 to 1350 to "4:5", 2560 to 1080 to "21:9").map { it.first to it.second }, listOf(1920 to 1080, 1080 to 1920, 1080 to 1080, 1080 to 1350, 2560 to 1080).firstOrNull { it.first * st.height == it.second * st.width }) { (w, h) -> val k = min(st.width, st.height) / 1080; put(st.copy(width = w * max(1, k), height = h * max(1, k))) }; Spacer(Modifier.height(12.dp)); Choice("Resolution", listOf(1080 to "1080p", 2160 to "4K"), min(st.width, st.height)) { r -> val k = r.toFloat() / min(st.width, st.height); put(st.copy(width = (st.width * k).roundToInt(), height = (st.height * k).roundToInt())) }; Spacer(Modifier.height(12.dp)); Choice("Frames per second", listOf(24, 25, 30, 50, 60).map { it to "$it" }, st.fps) { put(st.copy(fps = it)) } }
                clip != null && pt == PT.GRADE -> DevelopPanel(clip.develop, part, sample, Modifier.weight(1f), video = true, done = ::done) { setClip(clip.copy(develop = it)) }
                clip != null && pt == PT.CROP -> CropPanel(clip.develop.geometry, clip.w, clip.h, ratio, Modifier.fillMaxWidth().weight(1f), true, { ratio = it }, ::done) { setClip(clip.copy(develop = clip.develop.copy(geometry = it))) }
                clip != null && pt == PT.SPEED -> Column(body) { Choice(null, speeds.map { it to speedName(it) }, clip.speed) { put(st.replace(clip.copy(speed = it))) }; Spacer(Modifier.height(8.dp)); Txt("The clip is now ${clip.lengthMs.asTime(true)} long", style = Type.small, color = Ark.inkSoft) }
                clip != null && pt == PT.VOLUME -> Column(body) { if (!clip.hasAudio) Txt("This clip has no sound", color = Ark.inkSoft) else Slide("Volume", clip.volume * 100, 0f..300f, origin = 100f, format = { "${it.toInt()} %" }, onDone = ::done) { setClip(clip.copy(volume = if (it < 1) 0f else if (abs(it - 100) < 4) 1f else it / 100)) } }
                clip != null && pt == PT.JOIN -> Column(body) { val firstClip = st.clips.firstOrNull()?.id == clip.id; Choice(null, if (firstClip) listOf(Join.CUT to "None", Join.BLACK to "Fade in") else listOf(Join.CUT to "Cut", Join.DISSOLVE to "Dissolve", Join.BLACK to "Through black", Join.WHITE to "Through white"), clip.join) { put(st.replace(clip.copy(join = it))) }; if (clip.join != Join.CUT) { Slide("Length", clip.joinMs / 1000f, .2f..3f, origin = .6f, format = { "%.1f s".format(java.util.Locale.US, it) }, onDone = ::done) { setClip(clip.copy(joinMs = (it * 1000).toLong())) }; if (st.clips.size > 2) LinkBtn("Use between all clips") { put(st.copy(clips = st.clips.mapIndexed { i, c -> if (i == 0) c else c.copy(join = clip.join, joinMs = clip.joinMs) })) } } }
                clip != null && pt == PT.LENGTH -> Column(body) { Slide("Seconds", clip.outMs / 1000f, .5f..20f, origin = 4f, format = { "%.1f".format(java.util.Locale.US, it) }, onDone = ::done) { val ms = (it * 1000).toLong(); setClip(clip.copy(outMs = ms, sourceMs = ms)) } }
                clip != null && pt == PT.PLACE -> Column(body) { Row(Modifier.horizontalScroll(rememberScrollState()), Arrangement.spacedBy(8.dp)) { listOf("Full" to listOf(0f, 0f, 1f), "Top left" to listOf(-.55f, -.55f, .4f), "Top right" to listOf(.55f, -.55f, .4f), "Bottom left" to listOf(-.55f, .55f, .4f), "Bottom right" to listOf(.55f, .55f, .4f)).forEach { (n, v) -> Chip(n, false) { put(st.replace(clip.copy(x = v[0], y = v[1], scale = v[2]))) } } }; Slide("Size", clip.scale * 100, 5f..200f, origin = 45f, format = { "${it.toInt()} %" }, onDone = ::done) { setClip(clip.copy(scale = it / 100)) }; Slide("Opacity", clip.opacity * 100, 0f..100f, origin = 100f, format = { "${it.toInt()} %" }, onDone = ::done) { setClip(clip.copy(opacity = it / 100)) }; Txt("Drag it in the picture to move it. Pinch to resize.", style = Type.small, color = Ark.inkSoft) }
                title != null && pt == PT.TITLE -> Column(body) { Row(Modifier.horizontalScroll(rememberScrollState()), Arrangement.spacedBy(8.dp)) { Chip("Edit text", false) { typing = title }; Chip("Bold", title.bold) { setTitle(title.copy(bold = !title.bold)); done() }; Chip("Serif", title.serif) { setTitle(title.copy(serif = !title.serif)); done() }; Chip("Box behind", title.box) { setTitle(title.copy(box = !title.box)); done() } }; Spacer(Modifier.height(8.dp)); Swatches(listOf(0xFFFFFFFF.toInt(), 0xFF000000.toInt(), 0xFFFFC233.toInt(), 0xFFE5332A.toInt(), 0xFF2FA84F.toInt(), 0xFF2F6BFF.toInt(), 0xFFFF7AB0.toInt()), title.colour) { setTitle(title.copy(colour = it)); done() }; Slide("Size", title.size * 100, 2f..40f, origin = 8f, onDone = ::done) { setTitle(title.copy(size = it / 100)) }; Slide("Fade", title.fadeMs / 1000f, 0f..2f, origin = .25f, format = { "%.2f s".format(java.util.Locale.US, it) }, onDone = ::done) { setTitle(title.copy(fadeMs = (it * 1000).toLong())) } }
                sound != null && pt == PT.SOUND -> Column(body) { Slide("Volume", sound.volume * 100, 0f..200f, origin = 80f, format = { "${it.toInt()} %" }, onDone = ::done) { setSound(sound.copy(volume = it / 100)) }; Slide("Fade in", sound.fadeInMs / 1000f, 0f..5f, origin = 0f, format = { "%.1f s".format(java.util.Locale.US, it) }, onDone = ::done) { setSound(sound.copy(fadeInMs = (it * 1000).toLong())) }; Slide("Fade out", sound.fadeOutMs / 1000f, 0f..5f, origin = .8f, format = { "%.1f s".format(java.util.Locale.US, it) }, onDone = ::done) { setSound(sound.copy(fadeOutMs = (it * 1000).toLong())) } }
                else -> LaunchedEffect(Unit) { panel = null }
            }
        }
        Hair(); val tools = ArrayList<Triple<String, ImageVector, () -> Unit>>(); fun t(n: String, i: ImageVector, f: () -> Unit) { tools += Triple(n, i, f) }; fun open(x: PT) { p.pause(); panel = x }
        when (val x = sel) {
            null -> { t("Add clip", Ic.plus) { addClips() }; t("Split", Ic.split) { put(st.split(at)) }; t("On top", Ic.layers) { addUpper() }; t("Title", Ic.text) { newTitle() }; t("Sound", Ic.music) { addSound() }; t("Format", Ic.crop) { open(PT.FORMAT) } }
            is Sel.Main -> if (clip != null) { t("Split", Ic.split) { put(st.split(at)) }; t("Grade", Ic.sun) { open(PT.GRADE) }; t("Crop", Ic.crop) { open(PT.CROP) }; t("Transition", Ic.merge) { open(PT.JOIN) }; if (clip.still) t("Length", Ic.clock) { open(PT.LENGTH) } else { t("Speed", Ic.speed) { open(PT.SPEED) }; t("Sound", Ic.volume) { open(PT.VOLUME) } }; t(if (clip.fill) "Show all" else "Fill", Ic.photo) { put(st.replace(clip.copy(fill = !clip.fill))) }; t("Earlier", Ic.prev) { put(st.move(x.id, -1)) }; t("Later", Ic.next) { put(st.move(x.id, 1)) }; t("Copy", Ic.copy) { put(st.duplicate(x.id)) }; t("Delete", Ic.trash) { put(st.remove(x.id)); sel = null } }
            is Sel.Upper -> if (clip != null) { t("Place", Ic.move) { open(PT.PLACE) }; t("Grade", Ic.sun) { open(PT.GRADE) }; t("Crop", Ic.crop) { open(PT.CROP) }; if (!clip.still) { t("Speed", Ic.speed) { open(PT.SPEED) }; t("Sound", Ic.volume) { open(PT.VOLUME) } }; t("Delete", Ic.trash) { put(st.remove(x.id)); sel = null } }
            is Sel.Text -> if (title != null) { t("Text", Ic.text) { typing = title }; t("Style", Ic.brush) { open(PT.TITLE) }; t("Copy", Ic.copy) { val n = title.copy(id = java.util.UUID.randomUUID().toString().take(8), startMs = title.endMs, endMs = title.endMs + title.endMs - title.startMs); put(st.copy(titles = st.titles + n)); sel = Sel.Text(n.id) }; t("Delete", Ic.trash) { put(st.remove(x.id)); sel = null } }
            is Sel.Audio -> if (sound != null) { t("Volume", Ic.volume) { open(PT.SOUND) }; t("Start here", Ic.move) { put(st.copy(sounds = st.sounds.map { if (it.id == x.id) it.copy(startMs = at) else it })) }; t("Delete", Ic.trash) { put(st.remove(x.id)); sel = null } }
        }
        ToolRow(tools.mapIndexed { i, x -> Triple(i, x.second, x.first) }, null) { tools[it].third() }
    }
    typing?.let { t0 -> TypeText(t0.text, { typing = null }) { x -> val n = t0.copy(text = x); if (st.titles.any { it.id == n.id }) { setTitle(n); done() } else { put(st.copy(titles = st.titles + n)); sel = Sel.Text(n.id); seek(n.startMs + n.fadeMs + 50) }; typing = null } }
    if (saving) ExportProject(st, { n -> put(st.copy(name = n)) }) { saving = false }
}

@Composable private fun LocalDensityPx() = androidx.compose.ui.platform.LocalDensity.current.density

private fun soundMs(i: Item): Long = android.media.MediaMetadataRetriever().use { r -> r.setDataSource(i.path); r.extractMetadata(android.media.MediaMetadataRetriever.METADATA_KEY_DURATION)?.toLong() ?: 0 }

/** The project's picture at [at]: the players on top of each other, then fades and titles, the same order as in the export. */
@Composable
private fun Layers(st: Project, p: Preview, at: () -> Long) {
    val places = remember(st) { Timeline.places(st).reversed() }; val fade = remember(st) { Timeline.fade(st) }
    p.players.forEachIndexed { i, x -> key(x) { Layer(x, Modifier.fillMaxSize().graphicsLayer { val a = places.getOrNull(i)?.invoke(at().toFloat()); alpha = a?.alpha ?: 0f; if (a != null) { scaleX = a.scale; scaleY = a.scale; translationX = a.x * size.width / 2; translationY = a.y * size.height / 2; clip = true
        shape = object : Shape { override fun createOutline(size: Size, layoutDirection: LayoutDirection, density: Density) = Outline.Rectangle(androidx.compose.ui.geometry.Rect(Offset(size.width * (1 - a.w) / 2, size.height * (1 - a.h) / 2), Size(size.width * a.w, size.height * a.h))) } } }) } }
    val k = 720f / min(st.width, st.height); val w = (st.width * k).roundToInt(); val h = (st.height * k).roundToInt()
    val pics = st.titles.map { t -> t to remember(t.text, t.size, t.colour, t.box, t.bold, t.serif, w, h) { Timeline.drawTitle(t, w, h).asImageBitmap() } }
    Canvas(Modifier.fillMaxSize().clipToBounds()) { val ms = at().toFloat(); val f = fade(ms); if (f != 0f) drawRect(if (f < 0) Color.White else Color.Black, alpha = abs(f)); val s = size.width / w
        for ((t, b) in pics) { val a = Timeline.opacity(t, ms); if (a > 0) drawImage(b, IntOffset.Zero, IntSize(b.width, b.height), IntOffset(((t.x + 1) / 2 * size.width - b.width * s / 2).roundToInt(), ((t.y + 1) / 2 * size.height - b.height * s / 2).roundToInt()), IntSize((b.width * s).roundToInt(), (b.height * s).roundToInt()), alpha = a) } }
}

/** A texture and not a surface, because surfaces cannot be faded or laid over each other. */
@Composable
private fun Layer(p: androidx.media3.transformer.CompositionPlayer, modifier: Modifier) = androidx.compose.ui.viewinterop.AndroidView({ c -> android.view.TextureView(c).apply { isOpaque = false; surfaceTextureListener = object : android.view.TextureView.SurfaceTextureListener {
    private var s: android.view.Surface? = null
    override fun onSurfaceTextureAvailable(t: android.graphics.SurfaceTexture, w: Int, h: Int) { s = android.view.Surface(t); p.setVideoSurface(s!!, androidx.media3.common.util.Size(w, h)) }
    override fun onSurfaceTextureSizeChanged(t: android.graphics.SurfaceTexture, w: Int, h: Int) { s?.let { p.setVideoSurface(it, androidx.media3.common.util.Size(w, h)) } }
    override fun onSurfaceTextureDestroyed(t: android.graphics.SurfaceTexture): Boolean { runCatching { p.clearVideoSurface() }; s?.release(); s = null; return true }
    override fun onSurfaceTextureUpdated(t: android.graphics.SurfaceTexture) {} } } }, modifier)

/** Lets titles and clips on the upper track be picked, dragged and pinched right in the picture. */
@Composable
private fun Placer(p: Project, sel: Sel?, at: Long, modifier: Modifier, tap: () -> Unit, pick: (Sel?) -> Unit, done: () -> Unit, setTitle: (Title) -> Unit, setClip: (Clip) -> Unit) {
    val cp by rememberUpdatedState(p); val cs by rememberUpdatedState(sel); val ca by rememberUpdatedState(at)
    fun title(t: Title, W: Float, H: Float): Size { val b = Timeline.drawTitle(t, p.width / 4, p.height / 4); return Size(b.width * 4 * W / p.width, b.height * 4 * H / p.height).also { b.recycle() } }
    fun clip(c: Clip, W: Float, H: Float): Size { val (w, h) = c.develop.geometry.output(c.w, c.h); val k = min(W / w, H / h) * c.scale; return Size(w * k, h * k) }
    Canvas(modifier.pointerInput(Unit) { awaitEachGesture {
        val d = awaitFirstDown(); val W = size.width.toFloat(); val H = size.height.toFloat(); fun on(x: Float, y: Float, s: Size) = abs(d.position.x - (x + 1) / 2 * W) < s.width / 2 + 24 && abs(d.position.y - (y + 1) / 2 * H) < s.height / 2 + 24
        val hit: Sel? = cp.titles.lastOrNull { ca in it.startMs..it.endMs && on(it.x, it.y, title(it, W, H)) }?.let { Sel.Text(it.id) } ?: cp.upper.lastOrNull { ca in it.startMs..it.startMs + it.lengthMs && on(it.x, it.y, clip(it, W, H)) }?.let { Sel.Upper(it.id) }
        var moved = false; var travel = 0f
        while (true) { val e = awaitPointerEvent(); if (e.changes.none { it.pressed }) break; val pan = e.calculatePan(); val z = e.calculateZoom(); travel += pan.getDistance(); if (travel > viewConfiguration.touchSlop || z != 1f) moved = true; if (!moved) continue; e.changes.forEach { it.consume() }; val s = hit ?: cs ?: continue; if (s != cs) pick(s)
            fun snap(v: Float) = if (abs(v) < .02f) 0f else v
            when (s) { is Sel.Text -> cp.titles.firstOrNull { it.id == s.id }?.let { setTitle(it.copy(x = (it.x + pan.x / W * 2).coerceIn(-1f, 1f), y = (it.y + pan.y / H * 2).coerceIn(-1f, 1f), size = (it.size * z).coerceIn(.02f, .5f))) }; is Sel.Upper -> cp.upper.firstOrNull { it.id == s.id }?.let { setClip(it.copy(x = (it.x + pan.x / W * 2).coerceIn(-1.5f, 1.5f), y = (it.y + pan.y / H * 2).coerceIn(-1.5f, 1.5f), scale = (it.scale * z).coerceIn(.05f, 3f))) }; else -> {} } }
        if (moved) { when (val s = cs) { is Sel.Text -> cp.titles.firstOrNull { it.id == s.id }?.let { if (abs(it.x) < .03f) setTitle(it.copy(x = 0f)) }; is Sel.Upper -> cp.upper.firstOrNull { it.id == s.id }?.let { if (abs(it.x) < .03f) setClip(it.copy(x = 0f)) }; else -> {} }; done() } else if (hit != null) pick(hit) else tap() } }) {
        val w = 1.5.dp.toPx(); fun frame(x: Float, y: Float, s: Size) = drawRect(Color.White, Offset((x + 1) / 2 * size.width - s.width / 2, (y + 1) / 2 * size.height - s.height / 2), s, style = Stroke(w))
        when (sel) { is Sel.Text -> p.titles.firstOrNull { it.id == sel.id && at in it.startMs..it.endMs }?.let { frame(it.x, it.y, title(it, size.width, size.height)) }; is Sel.Upper -> p.upper.firstOrNull { it.id == sel.id && at in it.startMs..it.startMs + it.lengthMs }?.let { frame(it.x, it.y, clip(it, size.width, size.height)) }; else -> {} } }
}

/** What the timeline has loaded. Kept by the editor, because a panel takes the timeline's place while it is open. */
private class Reel { var scale by mutableFloatStateOf(.06f) /* dp per ms */; val pics = mutableStateMapOf<String, ImageBitmap>(); val waves = mutableStateMapOf<String, FloatArray>(); val counts = HashMap<String, Int>() }

/** The timeline. Time runs under a fixed line in the middle, so the finger never covers the place being cut. */
@Composable
private fun Track(reel: Reel, p: Project, sel: Sel?, at: Long, gone: List<String>, modifier: Modifier, pick: (Sel?) -> Unit, scrub: (Boolean) -> Unit, seek: (Long) -> Unit, done: () -> Unit, set: (Project) -> Unit) {
    var scale by reel::scale; val pics = reel.pics; val waves = reel.waves; val counts = reel.counts
    val files = (p.clips + p.upper).distinctBy { it.path }.filter { it.id !in gone }; LaunchedEffect(files.map { it.path }) { withContext(Dispatchers.IO) { for (c in files) { if (c.path in counts) continue; if (c.still) { runCatching { pics[c.path + 0] = Images.decode(itemOf(File(c.path)), 240).asImageBitmap(); counts[c.path] = 1 } } else { val n = (c.sourceMs / 1000 + 1).coerceIn(2, 40).toInt(); counts[c.path] = n; Video.strip(itemOf(File(c.path)), n, 200, 0, c.sourceMs) { i, b -> pics[c.path + i] = b.asImageBitmap() } } } } }
    LaunchedEffect(p.sounds.map { it.path }) { for (s in p.sounds) if (s.path !in waves) waves[s.path] = runCatching { Audio.peaks(itemOf(File(s.path)), 500) }.getOrDefault(FloatArray(0)) }
    val starts = p.starts; val titles = lanes(p.titles, { it.startMs }, { it.endMs }); val ups = lanes(p.upper, { it.startMs }, { it.startMs + it.lengthMs }); val sounds = lanes(p.sounds, { it.startMs }, { min(it.startMs + it.lengthMs, max(p.lengthMs, it.startMs + 200)) }); val nt = titles.maxOfOrNull { it.second + 1 } ?: 0; val nu = ups.maxOfOrNull { it.second + 1 } ?: 0; val ns = sounds.maxOfOrNull { it.second + 1 } ?: 0
    val rows = listOf(20f) + List(nt) { 26f } + List(nu) { 38f } + 60f + List(ns) { 32f }; val gap = 4f; fun top(r: Int) = rows.take(r).sum() + r * gap
    val main = 1 + nt + nu
    val bars = titles.map { (t, k) -> Block(Sel.Text(t.id), 1 + k, t.startMs, t.endMs) } + ups.map { (c, k) -> Block(Sel.Upper(c.id), 1 + nt + nu - 1 - k, c.startMs, c.startMs + c.lengthMs) } + p.clips.mapIndexed { i, c -> Block(Sel.Main(c.id), main, starts[i], starts[i] + c.lengthMs) } + sounds.map { (s, k) -> Block(Sel.Audio(s.id), main + 1 + k, s.startMs, min(s.startMs + s.lengthMs, max(p.lengthMs, s.startMs + 200))) }
    val cp by rememberUpdatedState(p); val cb by rememberUpdatedState(bars); val cAt by rememberUpdatedState(at); val cSel by rememberUpdatedState(sel); val scope = rememberCoroutineScope()
    val meas = rememberTextMeasurer(); val ink = Ark.ink; val soft = Ark.inkSoft; val line = Ark.line; val raised = Ark.raised; val acc = Ark.accent; val warn = Ark.danger
    Box(modifier.verticalScroll(rememberScrollState())) { Canvas(Modifier.fillMaxWidth().height(max(262f, top(rows.size) + 8).dp).clipToBounds().systemGestureExclusion().semantics { contentDescription = "Timeline" }.pointerInput(Unit) { awaitEachGesture {
        val d = awaitFirstDown(); val dp = 1.dp.toPx(); val mid = size.width / 2f; val t0 = cAt; val b0 = cb; val p0 = cp; val s0 = cSel; val px = d.position.x; val py = d.position.y / dp
        fun x(ms: Long) = mid + (ms - t0) * scale * dp
        fun ms(dx: Float) = (dx / dp / scale).toLong()
        fun rowTop(r: Int): Float { val nT = b0.maxOfOrNull { it.lane } ?: 0; var y = 0f; for (i in 0 until min(r, nT + 1)) y += rowsAt(p0, i) + gap; return y }
        val me = b0.firstOrNull { it.sel == s0 }; val inMe = me != null && py in rowTop(me.lane) - 6..rowTop(me.lane) + rowsAt(p0, me.lane) + 6; val near = 24 * dp
        val grab = if (inMe && abs(px - (x(me!!.from) - 6 * dp)) < near) 1 else if (inMe && abs(px - (x(me!!.to) + 6 * dp)) < near) 2 else if (inMe && me!!.sel !is Sel.Main && px in x(me.from)..x(me.to)) 3 else 0
        var moved = false; var multi = false; var vel = 0f; if (grab == 0) scrub(true); val slop = viewConfiguration.touchSlop
        while (true) { val e = awaitPointerEvent(); val down = e.changes.filter { it.pressed }; if (down.isEmpty()) break
            if (down.size > 1 && grab == 0) { multi = true; scale = (scale * e.calculateZoom()).coerceIn(.002f, .6f); e.changes.forEach { it.consume() }; continue }
            if (multi) continue; val c = down[0]; val dx = c.position.x - px; if (!moved && abs(dx) < slop) { if (abs(c.position.y - d.position.y) > slop) break; continue }; moved = true; c.consume(); val m = ms(dx)
            if (grab == 0) { vel = c.position.x - c.previousPosition.x; seek(t0 - m) } else set(drag(p0, me!!.sel, grab, m, t0, (8 / scale).toLong())) }
        if (grab == 0) scrub(false); if (grab > 0 && moved) done()
        if (!moved && !multi) { val hit = b0.lastOrNull { px in x(it.from)..x(it.to) && py in rowTop(it.lane)..rowTop(it.lane) + rowsAt(p0, it.lane) }; pick(if (hit?.sel == s0) null else hit?.sel) } else if (grab == 0 && !multi && abs(vel) > 6 * dp) scope.launch { var v = vel; var t = cAt.toFloat(); while (abs(v) > dp) { t -= v / dp / scale; seek(t.toLong()); v *= .9f; delay(16) } }
    } }) {
        val dp = 1.dp.toPx(); val mid = size.width / 2; fun x(ms: Long) = mid + (ms - at) * scale * dp
        // Ruler: the step grows with the zoom so labels never touch
        val step = listOf(100L, 200, 500, 1000, 2000, 5000, 10_000, 30_000, 60_000, 300_000, 600_000).first { it * scale > 56 || it == 600_000L }; var m = max(0L, (at - (mid / dp / scale).toLong()) / step * step); val last = at + (mid / dp / scale).toLong()
        while (m <= last && m <= p.lengthMs + step) { drawLine(line, Offset(x(m), 14 * dp), Offset(x(m), 20 * dp), dp); drawText(meas.measure(m.asTime(step < 1000), Type.micro.copy(color = soft), maxLines = 1, softWrap = false), topLeft = Offset(x(m) + 3 * dp, 2 * dp)); m += step }
        for (b in bars) { val x0 = x(b.from); val x1 = x(b.to); if (x1 < 0 || x0 > size.width) continue; val y = top(b.lane) * dp; val h = rows[b.lane] * dp; val g = if (b.sel is Sel.Main) dp else 0f; val sz = Size(max(2f, x1 - x0 - g), h); val o = Offset(x0, y); val me = b.sel == sel
            clipRect(x0, y, x0 + sz.width, y + h) { when (val s = b.sel) {
                is Sel.Main, is Sel.Upper -> { val c = (if (s is Sel.Main) p.clips else p.upper).first { it.id == s.id }; drawRect(if (c.id in gone) warn else raised, o, sz); val n = counts[c.path] ?: 0; val cw = h * (c.w.toFloat() / c.h).coerceIn(.56f, 1.78f); var q = x0 + max(0f, ((-x0) / cw).toInt() * cw)
                    if (n > 0) while (q < x1 && q < size.width) { val src = c.inMs + ((q - x0) / dp / scale * c.speed).toLong(); val k = if (c.still) 0 else (src * n / max(1, c.sourceMs)).toInt().coerceIn(0, n - 1); pics[c.path + k]?.let { drawImage(it, IntOffset.Zero, IntSize(it.width, it.height), IntOffset(q.toInt(), y.toInt()), IntSize(cw.toInt() + 1, h.toInt())) }; q += cw }
                    val tag = listOfNotNull(if (c.speed != 1f) speedName(c.speed) else null, if (c.hasAudio && c.volume == 0f) "muted" else null, if (!c.develop.colourOnly.isNeutral) "graded" else null).joinToString(", "); if (tag.isNotEmpty() && sz.width > 60 * dp) { val r = meas.measure(tag, Type.micro.copy(color = Color.White)); drawRect(Color(0x99000000), o, Size(r.size.width + 8 * dp, r.size.height + 4 * dp)); drawText(r, topLeft = o + Offset(4 * dp, 2 * dp)) } }
                is Sel.Text -> { val t = p.titles.first { it.id == s.id }; drawRect(Color(0xFF2A3A7A), o, sz); drawText(meas.measure(t.text.replace('\n', ' '), Type.micro.copy(color = Color.White), maxLines = 1, softWrap = false), topLeft = o + Offset(6 * dp, 6 * dp)) }
                is Sel.Audio -> { val a = p.sounds.first { it.id == s.id }; drawRect(Color(0xFF1F4A3A), o, sz); val w = waves[a.path]; if (w != null && w.isNotEmpty()) { var q = max(0f, x0); while (q < min(x1, size.width)) { val src = a.inMs + ((q - x0) / dp / scale).toLong(); val v = w[(src * w.size / max(1, a.sourceMs)).toInt().coerceIn(0, w.size - 1)] * h * .45f * min(1f, a.volume); drawLine(Color(0xFF7FD6B0), Offset(q, y + h / 2 - v), Offset(q, y + h / 2 + v), dp * 1.4f); q += 3 * dp } }; drawText(meas.measure(File(a.path).nameWithoutExtension, Type.micro.copy(color = Color.White), maxLines = 1, softWrap = false), topLeft = o + Offset(6 * dp, 3 * dp)) } } }
            if (me) { drawRect(Color.White, o, sz, style = Stroke(2 * dp)); for ((hx, s) in listOf(x0 - 12 * dp to 0, x1 to 1)) { drawRect(Color.White, Offset(hx, y), Size(12 * dp, h)); drawLine(Color.Black, Offset(hx + 6 * dp, y + h * .3f), Offset(hx + 6 * dp, y + h * .7f), 2 * dp) } } }
        // Transitions are marked on the cut they belong to
        p.clips.forEachIndexed { i, c -> if (c.join != Join.CUT) { val o = Offset(x(starts[i]) + (if (i > 0) p.overlap(i) * scale * dp / 2 else 8 * dp), (top(main) + 30) * dp); drawCircle(Color.Black, 9 * dp, o); drawCircle(when (c.join) { Join.WHITE -> Color.White; Join.BLACK -> Color(0xFF555555); else -> acc }, 7 * dp, o) } }
        drawLine(Color.Black, Offset(mid, 0f), Offset(mid, size.height), 4 * dp, alpha = .5f); drawLine(ink, Offset(mid, 0f), Offset(mid, size.height), 2 * dp)
    } }
}

/** Height in dp of row [r] of the timeline, the same order as it is drawn in. */
private fun rowsAt(p: Project, r: Int): Float { val nt = lanes(p.titles, { it.startMs }, { it.endMs }).maxOfOrNull { it.second + 1 } ?: 0; val nu = lanes(p.upper, { it.startMs }, { it.startMs + it.lengthMs }).maxOfOrNull { it.second + 1 } ?: 0; return when { r == 0 -> 20f; r <= nt -> 26f; r <= nt + nu -> 38f; r == nt + nu + 1 -> 60f; else -> 32f } }

/** Moves an edge (1 start, 2 end) or the whole thing (3) by [m] ms, sticking to the playhead and to cuts within [stick] ms. */
private fun drag(p: Project, sel: Sel, grab: Int, m: Long, at: Long, stick: Long): Project {
    val marks = p.starts + p.lengthMs + at + 0L
    fun snap(v: Long) = marks.minByOrNull { abs(it - v) }?.takeIf { abs(it - v) <= stick } ?: v
    return when (sel) {
        is Sel.Main -> { val c = p.clips.first { it.id == sel.id }; val i = p.clips.indexOf(c); val s = p.starts[i]
            if (grab == 1) { val by = ((if (c.still) m else m) * c.speed).toLong(); if (c.still) p.replace(c.copy(outMs = (c.outMs - m).coerceIn(200, 60_000)).let { it.copy(sourceMs = it.outMs) }) else p.replace(c.copy(inMs = (c.inMs + by).coerceIn(0, c.outMs - 100))) }
            else { val e = if (at > s + 100 && abs(s + c.lengthMs + m - at) <= stick) at - s else c.lengthMs + m; if (c.still) p.replace(c.copy(outMs = e.coerceIn(200, 60_000)).let { it.copy(sourceMs = it.outMs) }) else p.replace(c.copy(outMs = (c.inMs + (e * c.speed).toLong()).coerceIn(c.inMs + 100, c.sourceMs))) } }
        is Sel.Upper -> { val c = p.upper.first { it.id == sel.id }; when (grab) {
            1 -> { val n = max(0, snap(c.startMs + m)); if (c.still) { val len = max(200, c.startMs + c.lengthMs - n); p.replace(c.copy(startMs = c.startMs + c.lengthMs - len, outMs = len, sourceMs = len)) } else { val src = (c.inMs + ((n - c.startMs) * c.speed).toLong()).coerceIn(0, c.outMs - 100); p.replace(c.copy(inMs = src, startMs = max(0, c.startMs + ((src - c.inMs) / c.speed).toLong()))) } }
            2 -> { val len = max(200, snap(c.startMs + c.lengthMs + m) - c.startMs); if (c.still) p.replace(c.copy(outMs = len, sourceMs = len)) else p.replace(c.copy(outMs = (c.inMs + (len * c.speed).toLong()).coerceIn(c.inMs + 100, c.sourceMs))) }
            else -> p.replace(c.copy(startMs = snap(c.startMs + m).coerceIn(0, max(0, p.lengthMs - 100)))) } }
        is Sel.Text -> { val t = p.titles.first { it.id == sel.id }; val n = when (grab) { 1 -> t.copy(startMs = snap(t.startMs + m).coerceIn(0, t.endMs - 200)); 2 -> t.copy(endMs = max(t.startMs + 200, snap(t.endMs + m))); else -> { val s = max(0, snap(t.startMs + m)); t.copy(startMs = s, endMs = s + t.endMs - t.startMs) } }; p.copy(titles = p.titles.map { if (it.id == n.id) n else it }) }
        is Sel.Audio -> { val s = p.sounds.first { it.id == sel.id }; val n = when (grab) { 1 -> { val by = (snap(s.startMs + m) - s.startMs).coerceIn(-min(s.inMs, s.startMs), s.lengthMs - 200); s.copy(startMs = s.startMs + by, inMs = s.inMs + by) }; 2 -> { val end = min(s.startMs + s.lengthMs, p.lengthMs); s.copy(outMs = (s.inMs + snap(end + m) - s.startMs).coerceIn(s.inMs + 200, s.sourceMs)) }; else -> s.copy(startMs = snap(s.startMs + m).coerceIn(0, max(0, p.lengthMs - 100))) }; p.copy(sounds = p.sounds.map { if (it.id == n.id) n else it }) }
    }
}

@Composable
private fun ExportProject(p: Project, rename: (String) -> Unit, close: () -> Unit) = Sheet("Export", close) {
    val o = remember { OutPick() }; var name by remember { mutableStateOf(p.name) }; val sound = p.sounds.any { it.volume > 0 } || (p.clips + p.upper).any { it.hasAudio && it.volume > 0 }
    Field(name, "Name") { name = it }; Spacer(Modifier.height(20.dp)); OutPanel(o, p.width, p.height, p.fps.toFloat(), 0, p.lengthMs, sound); Spacer(Modifier.height(24.dp))
    Pill("Export", Modifier.fillMaxWidth(), enabled = name.isNotBlank() && o.ready(p.lengthMs, p.width, p.height, p.fps.toFloat(), sound)) { val lim = o.limit; val x = o.out(p.width, p.height, p.fps.toFloat(), 0); val n = name.trim(); if (n != p.name) rename(n); close(); Jobs.run("Exporting $n") { j -> val f = Video.project(p, lim, o.codec, x, j); listOf(Library.save(f, "$n.mp4")) } }
}
