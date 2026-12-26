package app.media.screens

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.media3.common.Player
import app.media.App
import app.media.Guard
import app.media.LocalNav
import app.media.Screen
import app.media.data.*
import app.media.engine.*
import app.media.ui.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.util.zip.ZipFile
import kotlin.math.abs
import kotlin.math.max

@Composable
fun DocScreen(item: Item) {
    val nav = LocalNav.current; val c = LocalContext.current; val vault = item.vaultId != null
    Column(Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding().imePadding()) {
        when {
            item.kind == Kind.TEXT && item.ext !in setOf("csv", "tsv", "html", "htm") -> TextDoc(item)
            item.kind == Kind.OFFICE || item.kind == Kind.TEXT -> Rich(item)
            item.kind == Kind.ARCHIVE -> ZipDoc(item)
            else -> { TopBar(item.name, { nav.back() }); Hair(); Empty("Media cannot show this file", "${item.size.asSize()}, ${item.ext.uppercase().ifEmpty { "no file type" }}. Another app on the phone may be able to open it.") { if (!vault) { Pill("Open with another app", Modifier.fillMaxWidth()) { ShareFit.openWith(c, item.file) }; Spacer(Modifier.height(8.dp)); PillOutline("Share", Modifier.fillMaxWidth()) { nav.go(Screen.Share(listOf(item))) } } } }
        }
    }
}

@Composable
private fun TextDoc(item: Item) {
    val nav = LocalNav.current; val scope = rememberCoroutineScope(); var saved by remember { mutableStateOf<String?>(null) }; var t by remember { mutableStateOf("") }; var err by remember { mutableStateOf<String?>(null) }; var leave by remember { mutableStateOf(false) }
    val own = item.vaultId == null && item.path.startsWith(Library.root.path); val big = item.size > 400_000
    LaunchedEffect(item.key) { withContext(Dispatchers.IO) { runCatching { Office.text(item) }.onSuccess { saved = it; t = it }.onFailure { err = Jobs.explain(it) } } }
    val dirty = saved != null && t != saved
    Guard(if (dirty) ({ leave = true; true }) else null)
    fun save(then: () -> Unit = {}) { val x = t; scope.launch { runCatching { withContext(Dispatchers.IO) { if (own) { val n = java.io.File(item.file.parentFile, ".${item.name}.tmp"); n.writeText(x); if (!n.renameTo(item.file)) { n.delete(); throw Problem("Android would not save this file") }; Library.scan(item.file) } else { val f = App.work("t.${item.ext}"); f.writeText(x); Library.save(f, item.name) } } }.onSuccess { saved = x; then() }.onFailure { err = Jobs.explain(it) } } }
    TopBar(item.name, { nav.back() }) { if (dirty && item.vaultId == null) LinkBtn("Save", Modifier.padding(horizontal = 12.dp)) { save() }; if (item.vaultId == null) { IconBtn(Ic.convert, "Convert") { nav.go(Screen.Convert(listOf(item))) }; IconBtn(Ic.send, "Share") { nav.go(Screen.Share(listOf(item))) } } }; Hair()
    err?.let { Txt(it, Modifier.padding(24.dp), color = Ark.danger) }
    val mono = item.ext !in setOf("txt", "md"); val style = if (mono) Type.small.copy(fontFamily = FontFamily.Monospace) else Type.body
    if (saved == null) { if (err == null) Bar(null) } else if (big || item.vaultId != null) { Txt(if (big) "Read only, because the file is large" else "Read only while it is in the vault", Modifier.padding(16.dp, 8.dp), style = Type.small, color = Ark.inkSoft); val lines = remember(saved) { saved!!.lines() }; SelectionContainer { LazyColumn(contentPadding = PaddingValues(16.dp)) { items(lines) { Text(it, color = Ark.ink, style = style) } } } }
    else BasicTextField(t, { t = it }, Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp).semantics { contentDescription = "Text" }, textStyle = style.copy(color = Ark.ink), cursorBrush = SolidColor(Ark.accent))
    if (leave) Leave({ leave = false }, { save { nav.back(true) } }) { nav.back(true) }
}

/** Asked by every editor when there are unsaved changes. */
@Composable
fun Leave(close: () -> Unit, save: (() -> Unit)?, drop: () -> Unit) = androidx.compose.ui.window.Dialog(close) {
    Column(Modifier.fillMaxWidth().background(if (Ark.dark) Ark.raised else Ark.bg).padding(24.dp)) { Txt("Leave without saving?", style = Type.title); Spacer(Modifier.height(12.dp)); Txt("Your changes are lost if you do not save them.", color = Ark.inkSoft); Spacer(Modifier.height(24.dp))
        if (save != null) { Pill("Save", Modifier.fillMaxWidth()) { close(); save() }; Spacer(Modifier.height(8.dp)) }; PillOutline("Leave without saving", Modifier.fillMaxWidth()) { close(); drop() }; Spacer(Modifier.height(8.dp)); LinkBtn("Keep editing", Modifier.align(Alignment.CenterHorizontally), onClick = close) }
}

@Composable
private fun Rich(item: Item) {
    val nav = LocalNav.current; val c = LocalContext.current; var blocks by remember { mutableStateOf<List<Block>?>(null) }; var err by remember { mutableStateOf<String?>(null) }; val state = rememberLazyListState(); val scope = rememberCoroutineScope()
    LaunchedEffect(item.key) { withContext(Dispatchers.IO) { runCatching { Office.read(item) }.onSuccess { blocks = it }.onFailure { err = Jobs.explain(it) } } }
    TopBar(item.name, { nav.back() }) { if (item.vaultId == null) { IconBtn(Ic.share, "Open with another app") { ShareFit.openWith(c, item.file) }; IconBtn(Ic.pdf, "Save as PDF") { nav.go(Screen.Convert(listOf(item))) }; IconBtn(Ic.send, "Share") { nav.go(Screen.Share(listOf(item))) } } }; Hair()
    err?.let { Empty("This document did not open", it) { if (item.vaultId == null) Pill("Open with another app", Modifier.fillMaxWidth()) { ShareFit.openWith(c, item.file) } }; return }
    val b = blocks ?: run { Bar(null); return }
    // Rows of big tables become separate list entries, so a sheet with thousands of rows scrolls smoothly
    val flat = remember(b) { val l = ArrayList<Any>(); val tabs = ArrayList<Pair<Int, String>>(); for (x in b) when (x) { is Block.Part -> { tabs += l.size to x.name; l += x }; is Block.Table -> { val n = x.rows.maxOfOrNull { it.size } ?: 0; val w = IntArray(n) { k -> (x.rows.asSequence().take(300).maxOf { r -> r.getOrElse(k) { "" }.lineSequence().maxOfOrNull { it.length } ?: 0 } * 17 / 2 + 26).coerceIn(44, 260) }; val sc = Any(); x.rows.forEach { l += Triple(it, w, sc) } }; else -> l += x }; l to tabs }
    val (list, tabs) = flat; val at by remember { derivedStateOf { tabs.lastOrNull { it.first <= state.firstVisibleItemIndex }?.first ?: tabs.firstOrNull()?.first } }
    if (tabs.size > 1) { Tabs(tabs, at ?: 0) { scope.launch { state.scrollToItem(it) } }; Hair() }
    val h = remember { HashMap<Any, androidx.compose.foundation.ScrollState>() }
    SelectionContainer { LazyColumn(Modifier.fillMaxSize(), state, contentPadding = PaddingValues(vertical = 16.dp)) { items(list) { x -> when (x) {
        is Block.Part -> Txt(x.name, Modifier.padding(24.dp, 24.dp, 24.dp, 12.dp), style = Type.title)
        is Block.Para -> Text(buildAnnotatedString { if (x.bullet) append("•  "); x.runs.forEach { r -> withStyle(SpanStyle(fontWeight = if (r.bold) FontWeight.SemiBold else null, fontStyle = if (r.italic) FontStyle.Italic else null, textDecoration = if (r.underline) TextDecoration.Underline else null)) { append(r.text) } } }, Modifier.padding(start = (24 + x.indent * 16).dp, end = 24.dp, top = if (x.level > 0) 16.dp else 0.dp, bottom = 8.dp), color = Ark.ink, style = when (x.level) { 0 -> Type.body; 1 -> Type.display; 2 -> Type.title; else -> Type.heading })
        is Block.Picture -> { val p = remember(x) { runCatching { Office.picture(x.data, 1400)?.asImageBitmap() }.getOrNull() }; if (p != null) Image(p, "Picture in the document", Modifier.padding(24.dp, 8.dp).fillMaxWidth(), contentScale = if (p.width > 700) ContentScale.FillWidth else ContentScale.Inside) }
        is Triple<*, *, *> -> { @Suppress("UNCHECKED_CAST") val r = x.first as List<String>; val w = x.second as IntArray; val line = Ark.line; val sc = h.getOrPut(x.third!!) { androidx.compose.foundation.ScrollState(0) }
            Row(Modifier.fillMaxWidth().horizontalScroll(sc).padding(horizontal = 16.dp).height(IntrinsicSize.Min).drawBehind { drawLine(line, Offset(0f, size.height), Offset(size.width, size.height)) }) { w.forEachIndexed { k, cw -> Txt(r.getOrElse(k) { "" }, Modifier.width(cw.dp).padding(8.dp, 8.dp), style = Type.digits) } } }
    } } } }
}

@Composable
private fun ZipDoc(item: Item) {
    val nav = LocalNav.current; val l = remember(item.key) { runCatching { ZipFile(item.file).use { z -> z.entries().toList().filter { !it.isDirectory }.map { it.name to it.size } } }.getOrNull() }
    TopBar(item.name, { nav.back() }) { if (item.vaultId == null) IconBtn(Ic.send, "Share") { nav.go(Screen.Share(listOf(item))) } }; Hair()
    if (l == null) { val c = LocalContext.current; Empty("This archive cannot be opened here", if (item.vaultId != null) "Take it out of the vault first." else "Media unpacks ZIP files. RAR, 7z and TAR need another app.") { if (item.vaultId == null) Pill("Open with another app", Modifier.fillMaxWidth()) { ShareFit.openWith(c, item.file) } }; return }
    Column(Modifier.fillMaxSize()) { LazyColumn(Modifier.weight(1f)) { item { Txt("${l.size} files, ${l.sumOf { max(0, it.second) }.asSize()} unpacked", Modifier.padding(16.dp), color = Ark.inkSoft) }; items(l) { (n, s) -> Row(Modifier.padding(16.dp, 10.dp)) { Txt(n, Modifier.weight(1f), style = Type.small); Spacer(Modifier.width(12.dp)); Txt(max(0, s).asSize(), style = Type.digits, color = Ark.inkSoft) } } }; Hair(); Pill("Unpack", Modifier.fillMaxWidth().padding(16.dp)) { unzip(item); nav.back() } }
}

/** Plays sound, and cuts and converts it. */
@Composable
fun AudioScreen(item: Item) {
    val nav = LocalNav.current; val p = rememberPlayer(item); var on by remember { mutableStateOf(false) }; var peaks by remember { mutableStateOf(FloatArray(0)) }; var len by remember { mutableLongStateOf(item.duration) }; var a by remember { mutableFloatStateOf(0f) }; var b by remember { mutableFloatStateOf(1f) }; var vol by remember { mutableFloatStateOf(100f) }; var cut by remember { mutableStateOf(false) }; val vault = item.vaultId != null; var err by remember { mutableStateOf<String?>(null) }
    DisposableEffect(p) { val l = object : Player.Listener { override fun onIsPlayingChanged(x: Boolean) { on = x }; override fun onPlaybackStateChanged(s: Int) { if (p.duration > 0) len = p.duration }; override fun onPlayerError(e: androidx.media3.common.PlaybackException) { err = "This sound cannot be played on this phone" } }; p.addListener(l); onDispose { p.removeListener(l) } }
    LaunchedEffect(item.key) { peaks = Audio.peaks(item, 160) }; val t = position(p)
    LaunchedEffect(t, b, cut) { if (cut && on && t >= (b * len).toLong() && b < 1f) { p.pause(); p.seekTo((a * len).toLong()) } }
    Column(Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding()) {
        TopBar("Sound", { nav.back() }) { if (!vault) { IconBtn(Ic.convert, "Convert") { nav.go(Screen.Convert(listOf(item))) }; IconBtn(Ic.send, "Share") { nav.go(Screen.Share(listOf(item))) } } }; Hair()
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(24.dp)) {
            Txt(item.name, style = Type.title); Txt("${item.size.asSize()}, ${item.ext.uppercase()}", color = Ark.inkSoft); err?.let { Txt(it, color = Ark.danger) }; Spacer(Modifier.height(40.dp))
            val ink = Ark.ink; val faint = Ark.inkFaint; val line = Ark.line; val acc = Ark.accent; val pos by rememberUpdatedState(t)
            Canvas(Modifier.fillMaxWidth().height(140.dp).semantics { contentDescription = "Waveform" }.pointerInput(len) { detectTapGestures { p.seekTo((it.x / size.width * len).toLong()) } }.pointerInput(len, cut) { var h = 0; detectHorizontalDragGestures(onDragStart = { val f = it.x / size.width; h = if (!cut) 0 else if (abs(f - a) < abs(f - b)) 1 else 2 }) { c, _ -> c.consume(); val f = (c.position.x / size.width).coerceIn(0f, 1f); when (h) { 1 -> { a = f.coerceAtMost(b - .005f); p.seekTo((a * len).toLong()) }; 2 -> b = f.coerceAtLeast(a + .005f); else -> p.seekTo((f * len).toLong()) } } }) {
                val n = if (peaks.isEmpty()) 160 else peaks.size; val w = size.width / n; val m = size.height / 2
                for (k in 0 until n) { val f = k / n.toFloat(); val v = max(.02f, peaks.getOrElse(k) { .02f }) * m * .95f; drawLine(if (cut && (f < a || f > b)) line else if (len > 0 && f <= pos.toFloat() / len) ink else faint, Offset((k + .5f) * w, m - v), Offset((k + .5f) * w, m + v), w * .55f) }
                if (cut) for (x in listOf(a, b)) { drawLine(acc, Offset(x * size.width, 0f), Offset(x * size.width, size.height), 2.dp.toPx()); drawCircle(acc, 7.dp.toPx(), Offset(x * size.width, size.height)) }
            }
            Spacer(Modifier.height(16.dp)); Row { Txt(t.asTime(true), Modifier.weight(1f), style = Type.digits); Txt(len.asTime(true), style = Type.digits, color = Ark.inkSoft) }
            Row(Modifier.fillMaxWidth().padding(vertical = 16.dp), Arrangement.Center, Alignment.CenterVertically) { LinkBtn("−10 s") { p.seekTo(max(0, p.currentPosition - 10_000)) }; Spacer(Modifier.width(32.dp)); Box(Modifier.size(64.dp).background(Ark.ink, androidx.compose.foundation.shape.CircleShape), Alignment.Center) { IconBtn(if (on) Ic.pause else Ic.play, if (on) "Pause" else "Play", tint = Ark.inverse) { if (on) p.pause() else { if (p.playbackState == Player.STATE_ENDED || cut && (p.currentPosition < a * len || p.currentPosition >= b * len)) p.seekTo((a * len).toLong()); p.play() } } }; Spacer(Modifier.width(32.dp)); LinkBtn("+10 s") { p.seekTo(p.currentPosition + 10_000) } }
            if (!vault) { Switch("Cut or change volume", cut, "Saved as a new M4A file") { cut = it; if (!it) { a = 0f; b = 1f } }
                if (cut) { Txt("${(a * len).toLong().asTime(true)} to ${(b * len).toLong().asTime(true)}, ${((b - a) * len).toLong().asTime(true)} long", style = Type.digits, color = Ark.inkSoft); Slide("Volume", vol, 0f..300f, origin = 100f, format = { "${it.toInt()} %" }) { vol = it; p.volume = (it / 100).coerceAtMost(1f) }; Spacer(Modifier.height(16.dp)); Pill("Save", Modifier.fillMaxWidth()) { val x = (a * len).toLong(); val y = if (b >= 1f) 0L else (b * len).toLong(); val v = vol / 100; Jobs.run("Saving sound") { j -> val f = App.work("cut.m4a"); Audio.m4a(item.path, x, y, 192_000, v, f) { j.progress = it }; listOf(Library.save(f, item.name.substringBeforeLast('.') + " cut.m4a")) } } } }
        }
    }
}
