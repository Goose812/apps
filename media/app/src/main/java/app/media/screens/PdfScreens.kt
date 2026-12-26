package app.media.screens

import androidx.compose.ui.zIndex
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Typeface
import android.os.ParcelFileDescriptor
import android.print.PageRange
import android.print.PrintAttributes
import android.print.PrintDocumentAdapter
import android.print.PrintDocumentInfo
import android.print.PrintManager
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.ScrollState
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.*
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.grid.*
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.*
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import app.media.App
import app.media.Guard
import app.media.LocalNav
import app.media.Screen
import app.media.data.*
import app.media.engine.*
import app.media.ui.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.runInterruptible
import kotlinx.coroutines.withContext
import java.io.File
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min

private fun fd(f: File) = ParcelFileDescriptor.open(f, ParcelFileDescriptor.MODE_READ_ONLY)

private class Printing(private val f: File, private val name: String) : PrintDocumentAdapter() {
    override fun onLayout(o: PrintAttributes?, n: PrintAttributes?, c: android.os.CancellationSignal?, cb: LayoutResultCallback, x: android.os.Bundle?) = cb.onLayoutFinished(PrintDocumentInfo.Builder(name).setContentType(PrintDocumentInfo.CONTENT_TYPE_DOCUMENT).build(), true)
    override fun onWrite(p: Array<out PageRange>?, d: ParcelFileDescriptor, c: android.os.CancellationSignal?, cb: WriteResultCallback) { runCatching { ParcelFileDescriptor.AutoCloseOutputStream(d).use { o -> f.inputStream().use { it.copyTo(o) } } }.onSuccess { cb.onWriteFinished(arrayOf(PageRange.ALL_PAGES)) }.onFailure { cb.onWriteFailed(it.message) } }
}

@Composable
fun PdfReader(item: Item) {
    val nav = LocalNav.current; val c = LocalContext.current; val vault = item.vaultId != null; val scope = rememberCoroutineScope()
    var view by remember { mutableStateOf<PdfView?>(null) }; var file by remember { mutableStateOf(item.file) }; var need by remember { mutableStateOf(false) }; var err by remember { mutableStateOf<String?>(null) }; var pw by remember { mutableStateOf("") }; var wrong by remember { mutableStateOf(false) }
    LaunchedEffect(item.key, item.modified) { withContext(Dispatchers.IO) { try { view = PdfView(Thumbs.open(item)) } catch (_: SecurityException) { need = true } catch (e: Exception) { if (!vault && Pdf.isLocked(item.file)) need = true else err = "This PDF is damaged and cannot be opened" } } }
    DisposableEffect(Unit) { onDispose { view?.close(); if (file != item.file) file.delete() } }
    var find by remember { mutableStateOf(false) }; var q by remember { mutableStateOf("") }; val hits = remember { mutableStateListOf<Int>() }; var searching by remember { mutableStateOf(false) }; var menu by remember { mutableStateOf(false) }; var jump by remember { mutableStateOf(false) }; val list = rememberLazyListState(); var lock by remember { mutableStateOf(false) }
    val at by remember { derivedStateOf { val v = list.layoutInfo.visibleItemsInfo; val m = list.layoutInfo.viewportEndOffset / 2; v.firstOrNull { it.offset <= m && it.offset + it.size > m }?.index ?: list.firstVisibleItemIndex } }
    LaunchedEffect(q, find) { hits.clear(); if (q.length < 2 || !find) return@LaunchedEffect; delay(350); searching = true; try { runInterruptible(Dispatchers.IO) { runCatching { Pdf.search(file, q) { p -> scope.launch { hits += p; if (hits.size == 1) list.scrollToItem(p) } } } } } finally { searching = false } }
    Column(Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding()) {
        if (find) Row(verticalAlignment = Alignment.CenterVertically) { IconBtn(Ic.close, "Close search") { find = false; q = "" }; Field(q, if (searching) "Searching" else if (q.length < 2) "Find in document" else if (hits.isEmpty()) "No matches" else "On ${hits.size} ${if (hits.size == 1) "page" else "pages"}", Modifier.weight(1f).padding(bottom = 8.dp, top = 4.dp)) { q = it }
            IconBtn(Ic.up, "Previous match", enabled = hits.any { it < at }) { hits.lastOrNull { it < at }?.let { scope.launch { list.scrollToItem(it) } } }; IconBtn(Ic.down, "Next match", enabled = hits.any { it > at }) { hits.firstOrNull { it > at }?.let { scope.launch { list.scrollToItem(it) } } } }
        else TopBar(item.name, { nav.back() }) { if (view != null && !vault) { IconBtn(Ic.search, "Search") { find = true }; IconBtn(Ic.edit, "Edit") { nav.go(Screen.MarkPdf(if (file == item.file) item else itemOf(file))) } }; if (!vault) { IconBtn(Ic.send, "Share") { nav.go(Screen.Share(listOf(item))) }; IconBtn(Ic.more, "More") { menu = true } } }
        Hair()
        val v = view
        if (need && v == null) Column(Modifier.padding(24.dp)) { Txt("This PDF has a password", style = Type.title); Spacer(Modifier.height(16.dp)); Field(pw, "Password", password = true) { pw = it }; if (wrong) Txt("That is not the right password", style = Type.small, color = Ark.danger); Spacer(Modifier.height(24.dp)); Pill("Open", Modifier.fillMaxWidth(), enabled = pw.isNotEmpty()) { scope.launch(Dispatchers.IO) { val t = App.work("open-${System.nanoTime()}.pdf"); runCatching { Pdf.unlock(item.file, pw, t); PdfView(fd(t)) }.onSuccess { file = t; view = it; need = false }.onFailure { t.delete(); wrong = true } } } }
        else if (err != null) Empty("This PDF did not open", err!!) else if (v == null) Bar(null)
        else Box(Modifier.weight(1f)) { Pages(v, list, if (find && q.length > 1) hits else emptyList(), q, file); Box(Modifier.align(Alignment.BottomCenter).padding(16.dp).clip(CircleShape).background(Color(0xCC000000)).clickable { jump = true }.padding(16.dp, 8.dp)) { Txt("${at + 1} of ${v.pages}", style = Type.digits, color = Color.White) } }
    }
    if (menu) Sheet(null, { menu = false }) { fun go(s: Screen) { menu = false; nav.go(s) }; val i = if (file == item.file) item else itemOf(file)
        Row2(Ic.grid, "Arrange pages", "Reorder, turn, delete, add") { go(Screen.ArrangePdf(listOf(i))) }; Row2(Ic.doc, "Fill in form fields") { go(Screen.FormPdf(i)) }; Row2(Ic.compress, "Compress or convert") { go(Screen.Convert(listOf(i))) }
        Row2(Ic.copy, "Copy the text on this page") { menu = false; val p = at; scope.launch(Dispatchers.IO) { val t = runCatching { Pdf.text(file, p) }.getOrDefault("").trim(); withContext(Dispatchers.Main) { if (t.isEmpty()) err = null; (c.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager).setPrimaryClip(ClipData.newPlainText("text", t)); if (t.isEmpty()) android.widget.Toast.makeText(c, "This page is a picture and holds no text", android.widget.Toast.LENGTH_LONG).show() } } }
        Row2(Ic.photo, "Save this page as a picture") { menu = false; val p = at; val x = view; Jobs.run("Saving page") { val t = App.work("p.jpg"); Images.encode(x?.render(p, 2400) ?: throw Problem("The document was closed"), ImageFormat.JPG, 92, t); listOf(Library.save(t, item.name.substringBeforeLast('.') + " ${p + 1}.jpg")) } }
        Row2(Ic.key, if (file == item.file) "Lock with password" else "Save without password") { menu = false; if (file == item.file) lock = true else { val f = file; val t = App.work("un.pdf"); f.copyTo(t, true); Jobs.run("Saving") { listOf(Library.save(t, item.name.substringBeforeLast('.') + " unlocked.pdf")) } } }
        Row2(Ic.doc, "Print") { menu = false; runCatching { c.getSystemService(PrintManager::class.java).print(item.name, Printing(file, item.name), null) } }; Row2(Ic.share, "Open with another app") { menu = false; ShareFit.openWith(c, item.file) } }
    if (lock) Ask("Lock ${item.name}", "Password", action = "Lock", password = true, body = "A locked copy is saved. Nobody can open it without this password, including you.", onClose = { lock = false }) { p -> pdfJob("Locking", item, " locked") { t, _ -> Pdf.lock(item.file, p, t) } }
    if (jump) Ask("Go to page", "1 to ${view?.pages}", action = "Go", number = true, onClose = { jump = false }) { t -> t.toIntOrNull()?.let { n -> scope.launch { list.scrollToItem((n - 1).coerceIn(0, (view?.pages ?: 1) - 1)) } } }
}

/** All pages under each other. Pinch or double-tap to zoom; pages are drawn again at the new size. */
@Composable
private fun Pages(v: PdfView, list: androidx.compose.foundation.lazy.LazyListState, hits: List<Int>, q: String, file: File) = BoxWithConstraints(Modifier.fillMaxSize().background(Ark.raised).clipToBounds()) {
    val w = constraints.maxWidth; var zoom by remember { mutableFloatStateOf(1f) }; val side = remember { ScrollState(0) }; val scope = rememberCoroutineScope(); val dens = LocalDensity.current
    fun to(z: Float, x: Float, y: Float) { val n = z.coerceIn(1f, 6f); val k = n / zoom - 1; if (k == 0f) return; val dy = (list.firstVisibleItemScrollOffset + y) * k; val dx = (side.value + x) * k; zoom = n; scope.launch { withFrameNanos { }; side.scrollTo((side.value + dx).toInt()); list.scrollBy(dy) } }
    Box(Modifier.fillMaxSize().pointerInput(v) { awaitEachGesture { awaitFirstDown(false, PointerEventPass.Initial); while (true) { val e = awaitPointerEvent(PointerEventPass.Initial); if (e.changes.none { it.pressed }) break; if (e.changes.count { it.pressed } > 1) { val m = e.calculateCentroid(); val z = e.calculateZoom(); val p = e.calculatePan(); if (z != 1f && !m.x.isNaN()) to(zoom * z, m.x, m.y); scope.launch { side.scrollBy(-p.x); list.scrollBy(-p.y) }; e.changes.forEach { it.consume() } } } } }
        .pointerInput(v) { detectTapGestures(onDoubleTap = { if (zoom > 1.05f) to(1f, it.x, it.y) else to(2.2f, it.x, it.y) }) {} }.horizontalScroll(side)) {
        LazyColumn(Modifier.width(with(dens) { (w * zoom).toDp() }).fillMaxHeight(), list, verticalArrangement = Arrangement.spacedBy(8.dp), contentPadding = PaddingValues(bottom = 72.dp)) {
            items(v.pages) { n ->
                val size = remember(n) { v.size(n) }; var b by remember(n) { mutableStateOf<ImageBitmap?>(null) }; var marks by remember(n) { mutableStateOf<List<TextLine>>(emptyList()) }; val px = min(3200, (w * zoom).toInt())
                LaunchedEffect(n, px) { if (b != null) delay(180); withContext(Dispatchers.Default) { v.render(n, px)?.asImageBitmap()?.let { b = it } } }
                LaunchedEffect(q, n in hits) { marks = if (n in hits) withContext(Dispatchers.IO) { runCatching { Pdf.lines(file, n).filter { it.text.contains(q, true) } }.getOrDefault(emptyList()) } else emptyList() }
                Canvas(Modifier.fillMaxWidth().aspectRatio(size.first.toFloat() / size.second).background(Color.White).semantics { contentDescription = "Page ${n + 1}" }) { b?.let { drawImage(it, dstSize = IntSize(this.size.width.toInt(), this.size.height.toInt()), filterQuality = FilterQuality.Medium) }
                    marks.forEach { drawRect(Color(0xFFFFE14D), Offset(it.l * this.size.width, it.t * this.size.height), Size((it.r - it.l) * this.size.width, (it.b - it.t) * this.size.height), blendMode = BlendMode.Multiply) } }
            }
        }
    }
}

// --- writing on pages

private val sans = Typeface.create(Typeface.SANS_SERIF, Typeface.NORMAL)
private fun paintOf(m: Mark.Words, h: Float) = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply { textSize = m.size * h; color = m.colour; typeface = Typeface.create(if (m.serif) Typeface.SERIF else sans, if (m.bold) Typeface.BOLD else Typeface.NORMAL) }

/** Place of a mark in page fractions. [ar] is width / height of the page. */
private fun bounds(m: Mark, ar: Float): Rect = when (m) {
    is Mark.Ink -> { val w = m.width / 2; Rect(m.points.minOf { it.x } - w, m.points.minOf { it.y } - w * ar, m.points.maxOf { it.x } + w, m.points.maxOf { it.y } + w * ar) }
    is Mark.Box -> Rect(m.l, m.t, m.r, m.b); is Mark.Picture -> Rect(m.l, m.t, m.r, m.b); is Mark.Redact -> Rect(m.l, m.t, m.r, m.b)
    is Mark.Words -> { val p = paintOf(m, 1000f); val l = m.text.lines(); Rect(m.x, m.y, m.x + l.maxOf { p.measureText(it) } / 1000f / ar, m.y + m.size * (1.2f * l.size + .05f)) }
}
private fun shift(m: Mark, x: Float, y: Float): Mark = when (m) { is Mark.Ink -> m.copy(points = m.points.map { Pt(it.x + x, it.y + y) }); is Mark.Box -> m.copy(l = m.l + x, t = m.t + y, r = m.r + x, b = m.b + y); is Mark.Picture -> m.copy(l = m.l + x, t = m.t + y, r = m.r + x, b = m.b + y); is Mark.Redact -> m.copy(l = m.l + x, t = m.t + y, r = m.r + x, b = m.b + y); is Mark.Words -> m.copy(x = m.x + x, y = m.y + y) }
/** Resizes from the top left corner to a new bottom right corner. */
private fun size(m: Mark, r: Rect, x: Float, y: Float): Mark { val kx = ((x - r.left) / r.width).coerceAtLeast(.05f); val ky = ((y - r.top) / r.height).coerceAtLeast(.05f); val k = max(kx, ky)
    return when (m) { is Mark.Ink -> m.copy(points = m.points.map { Pt(r.left + (it.x - r.left) * k, r.top + (it.y - r.top) * k) }, width = m.width * k); is Mark.Box -> m.copy(r = r.left + r.width * kx, b = r.top + r.height * ky); is Mark.Redact -> m.copy(r = r.left + r.width * kx, b = r.top + r.height * ky); is Mark.Picture -> m.copy(r = r.left + r.width * k, b = r.top + r.height * k); is Mark.Words -> m.copy(size = (m.size * k).coerceIn(.004f, .5f)) } }

private fun DrawScope.mark(m: Mark, w: Float, h: Float) { when (m) {
    is Mark.Ink -> { val p = Path(); m.points.forEachIndexed { i, q -> if (i == 0) p.moveTo(q.x * w, q.y * h) else p.lineTo(q.x * w, q.y * h) }; if (m.points.size == 1) p.lineTo(m.points[0].x * w + .1f, m.points[0].y * h); drawPath(p, Color(m.colour).copy(alpha = m.alpha), style = Stroke(m.width * w, cap = StrokeCap.Round, join = StrokeJoin.Round), blendMode = if (m.alpha < 1) BlendMode.Multiply else BlendMode.SrcOver) }
    is Mark.Box -> drawRect(Color(m.colour).copy(alpha = m.alpha), Offset(m.l * w, m.t * h), Size((m.r - m.l) * w, (m.b - m.t) * h), blendMode = if (m.multiply) BlendMode.Multiply else BlendMode.SrcOver)
    is Mark.Redact -> drawRect(Color.Black, Offset(m.l * w, m.t * h), Size((m.r - m.l) * w, (m.b - m.t) * h))
    is Mark.Picture -> drawImage(m.bitmap.asImageBitmap(), dstOffset = IntOffset((m.l * w).toInt(), (m.t * h).toInt()), dstSize = IntSize(((m.r - m.l) * w).toInt().coerceAtLeast(1), ((m.b - m.t) * h).toInt().coerceAtLeast(1)), filterQuality = FilterQuality.Medium)
    is Mark.Words -> { val p = paintOf(m, h); m.text.lines().forEachIndexed { i, l -> drawContext.canvas.nativeCanvas.drawText(l, m.x * w, m.y * h + p.textSize * (.95f + i * 1.2f), p) } }
} }

private enum class Pen(val icon: androidx.compose.ui.graphics.vector.ImageVector, val label: String) { MOVE(Ic.cursor, "Select"), INK(Ic.brush, "Draw"), MARKER(Ic.highlight, "Highlight"), TEXT(Ic.text, "Text"), LINE(Ic.edit, "Edit text"), SIGN(Ic.sign, "Sign"), PICTURE(Ic.photo, "Picture"), WHITE(Ic.file, "White out"), REDACT(Ic.redact, "Redact") }
private val inks = listOf(0xFF000000.toInt(), 0xFF0B2DED.toInt(), 0xFFCD2314.toInt(), 0xFF04771D.toInt(), 0xFFFFFFFF.toInt())
private val markers = listOf(0xFFFFE14D.toInt(), 0xFF9BE58F.toInt(), 0xFF9AD4FF.toInt(), 0xFFFFB3C7.toInt())

@Composable
fun Swatches(l: List<Int>, on: Int, pick: (Int) -> Unit) = Row(Modifier.horizontalScroll(rememberScrollState())) { l.forEach { c -> Box(Modifier.size(44.dp).clickable { pick(c) }.semantics { contentDescription = "Colour #%06X".format(c and 0xFFFFFF) + if (c == on) ", selected" else "" }, Alignment.Center) { Box(Modifier.size(28.dp).clip(CircleShape).border(if (c == on) 2.dp else 0.dp, if (c == on) Ark.ink else Color.Transparent, CircleShape).padding(4.dp).clip(CircleShape).background(Color(c)).border(1.dp, Ark.line, CircleShape)) } } }

@Composable
fun PdfMarker(item: Item) {
    val nav = LocalNav.current; val scope = rememberCoroutineScope(); var view by remember { mutableStateOf<PdfView?>(null) }; var err by remember { mutableStateOf<String?>(null) }
    LaunchedEffect(Unit) { withContext(Dispatchers.IO) { runCatching { view = PdfView(fd(item.file)) }.onFailure { err = "This PDF is locked or damaged. Remove its password first." } } }; DisposableEffect(Unit) { onDispose { view?.close() } }
    var page by remember { mutableIntStateOf(0) }; var marks by remember { mutableStateOf<Map<Int, List<Mark>>>(emptyMap()) }; val past = remember { mutableStateListOf<Map<Int, List<Mark>>>() }; val future = remember { mutableStateListOf<Map<Int, List<Mark>>>() }
    var tool by remember { mutableStateOf(Pen.INK) }; var ink by remember { mutableIntStateOf(inks[1]) }; var hi by remember { mutableIntStateOf(markers[0]) }; var width by remember { mutableFloatStateOf(4f) }; var sel by remember { mutableIntStateOf(-1) }; var write by remember { mutableStateOf<Offset?>(null) }; var fix by remember { mutableStateOf<TextLine?>(null) }; var lines by remember { mutableStateOf<List<TextLine>?>(null) }; var sign by remember { mutableStateOf(false) }; var leave by remember { mutableStateOf(false) }
    val here = marks[page].orEmpty(); fun set(l: List<Mark>, keep: Boolean = true) { if (keep) { past += marks; future.clear() }; marks = if (l.isEmpty()) marks - page else marks + (page to l) }
    val dirty = marks.isNotEmpty(); Guard(if (dirty) ({ leave = true; true }) else null)
    fun save() { val m = marks; pdfJob("Saving PDF", item, " edited") { t, _ -> Pdf.apply(item.file, m, t) }; nav.back(true) }
    var fresh by remember { mutableIntStateOf(-1) }; fun hold() { val i = marks[page].orEmpty().lastIndex; if (tool == Pen.MOVE) sel = i else { fresh = i; tool = Pen.MOVE } } // what was just added stays selected, ready to be moved
    LaunchedEffect(page, tool) { sel = fresh; fresh = -1; if (tool == Pen.LINE || tool == Pen.MARKER || tool == Pen.WHITE || tool == Pen.REDACT) { lines = null; lines = withContext(Dispatchers.IO) { runCatching { Pdf.lines(item.file, page) }.getOrDefault(emptyList()) } } }
    Column(Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding()) {
        TopBar("Edit PDF", { nav.back() }) { IconBtn(Ic.undo, "Undo", enabled = past.isNotEmpty()) { future += marks; marks = past.removeAt(past.lastIndex); sel = -1 }; IconBtn(Ic.redo, "Redo", enabled = future.isNotEmpty()) { past += marks; marks = future.removeAt(future.lastIndex); sel = -1 }; Pill("Save", Modifier.padding(horizontal = 8.dp).height(40.dp), enabled = dirty) { save() } }; Hair()
        val v = view; if (v == null) { if (err != null) Empty("This PDF did not open", err!!) else Bar(null); return@Column }
        val dim = remember(page) { v.size(page) }; val ar = dim.first.toFloat() / dim.second; var bmp by remember(page) { mutableStateOf<ImageBitmap?>(null) }; LaunchedEffect(page) { withContext(Dispatchers.Default) { bmp = v.render(page, 1800)?.asImageBitmap() } }
        var box by remember { mutableStateOf(IntSize.Zero) }; var zoom by remember(page) { mutableFloatStateOf(1f) }; var pan by remember(page) { mutableStateOf(Offset.Zero) }; var live by remember { mutableStateOf<Mark?>(null) }
        val bw = min(box.width.toFloat(), box.height * ar) * zoom; val bh = bw / ar; val org = Offset((box.width - bw) / 2 + pan.x, (box.height - bh) / 2 + pan.y)
        val gBw by rememberUpdatedState(bw); val gOrg by rememberUpdatedState(org); val gHere by rememberUpdatedState(here); val gSel by rememberUpdatedState(sel); val gLines by rememberUpdatedState(lines); fun frac(p: Offset) = Offset((p.x - gOrg.x) / gBw, (p.y - gOrg.y) / (gBw / ar))
        val acc = Ark.accent
        Canvas(Modifier.weight(1f).fillMaxWidth().background(Ark.raised).clipToBounds().onSizeChanged { box = it }.semantics { contentDescription = "Page ${page + 1}" }.pointerInput(page, tool, ink, hi, width) {
            awaitEachGesture {
                val d = awaitFirstDown(); val a = frac(d.position); var multi = false; var moved = false; val pts = ArrayList<Pt>().apply { add(Pt(a.x, a.y)) }; var grab = 0; var orig: Mark? = null; var before: List<Mark>? = null
                if (tool == Pen.MOVE && gSel in gHere.indices) { val r = bounds(gHere[gSel], ar); val hx = gOrg.x + r.right * gBw; val hy = gOrg.y + r.bottom * gBw / ar; orig = gHere[gSel]; before = gHere; grab = if ((Offset(hx, hy) - d.position).getDistance() < 28.dp.toPx()) 2 else if (r.inflate(.01f).contains(a)) 1 else 0 }
                while (true) { val e = awaitPointerEvent(); val down = e.changes.filter { it.pressed }; if (down.isEmpty()) break
                    if (down.size > 1) { multi = true; live = null; val z = e.calculateZoom(); val m = e.calculateCentroid() - Offset(box.width / 2f, box.height / 2f); val nz = (zoom * z).coerceIn(1f, 8f); pan = if (nz <= 1.01f) Offset.Zero else (pan - m) * (nz / zoom) + m + e.calculatePan(); zoom = nz; e.changes.forEach { it.consume() }; continue }
                    if (multi) continue; val p = down[0].position; if ((p - d.position).getDistance() > viewConfiguration.touchSlop) moved = true; val f = frac(p); down[0].consume()
                    fun fit() = snap(min(a.x, f.x), min(a.y, f.y), max(a.x, f.x), max(a.y, f.y), gLines.orEmpty())
                    when (tool) {
                        Pen.INK -> { pts += Pt(f.x, f.y); live = Mark.Ink(ArrayList(pts), width / 1000f, ink) }
                        Pen.MARKER -> live = fit().let { Mark.Box(it.l, it.t, it.r, it.b, hi, .9f, true) }
                        Pen.WHITE -> live = fit().let { Mark.Box(it.l, it.t, it.r, it.b, 0xFFFFFFFF.toInt()) }
                        Pen.REDACT -> live = fit().let { Mark.Redact(it.l, it.t, it.r, it.b) }
                        Pen.MOVE -> if (moved) { val o = orig; if (grab == 0 || o == null) { pan += p - down[0].previousPosition } else { val n = if (grab == 1) shift(o, f.x - a.x, f.y - a.y) else size(o, bounds(o, ar), f.x, f.y); marks = marks + (page to gHere.toMutableList().apply { this[gSel] = n }) } }
                        else -> if (moved && zoom > 1f) pan += p - down[0].previousPosition
                    } }
                val l = live; live = null
                if (multi) { before?.let { if (grab > 0) marks = marks + (page to it) }; return@awaitEachGesture }
                if (tool == Pen.INK && !moved) set(gHere + Mark.Ink(listOf(Pt(a.x, a.y)), width / 1000f, ink)) else if (l != null && moved) set(gHere + l)
                if (tool == Pen.MOVE) { if (moved && grab > 0) { past += marks + (page to before!!); future.clear() } else if (!moved) sel = gHere.indices.lastOrNull { bounds(gHere[it], ar).inflate(.012f).contains(a) } ?: -1 }
                if (!moved) when (tool) { Pen.TEXT -> write = a; Pen.LINE -> fix = gLines?.minByOrNull { x -> val cx = a.x.coerceIn(x.l, x.r) - a.x; val cy = a.y.coerceIn(x.t, x.b) - a.y; cx * cx + cy * cy }?.takeIf { a.y > it.t - .01f && a.y < it.b + .01f && a.x > it.l - .03f && a.x < it.r + .03f }; else -> {} }
            } }) {
            withTransform({ translate(org.x, org.y) }) { drawRect(Color.White, size = Size(bw, bh)); bmp?.let { drawImage(it, dstSize = IntSize(bw.toInt(), bh.toInt()), filterQuality = FilterQuality.Medium) }
                here.forEach { mark(it, bw, bh) }; live?.let { mark(it, bw, bh) }
                if (tool == Pen.LINE) lines?.forEach { drawRect(acc.copy(alpha = .5f), Offset(it.l * bw, it.t * bh), Size((it.r - it.l) * bw, (it.b - it.t) * bh), style = Stroke(1.dp.toPx())) }
                if (tool == Pen.MOVE) here.getOrNull(sel)?.let { val r = bounds(it, ar); drawRect(acc, Offset(r.left * bw, r.top * bh), Size(r.width * bw, r.height * bh), style = Stroke(1.5.dp.toPx())); drawCircle(acc, 8.dp.toPx(), Offset(r.right * bw, r.bottom * bh)); drawCircle(Color.White, 5.dp.toPx(), Offset(r.right * bw, r.bottom * bh)) } }
        }
        Hair(); Row(Modifier.fillMaxWidth().heightIn(min = 52.dp).padding(horizontal = 8.dp), verticalAlignment = Alignment.CenterVertically) {
            IconBtn(Ic.prev, "Previous page", enabled = page > 0) { page-- }; Txt("${page + 1} / ${v.pages}", style = Type.digits); IconBtn(Ic.next, "Next page", enabled = page < v.pages - 1) { page++ }; Spacer(Modifier.width(8.dp))
            Box(Modifier.weight(1f), Alignment.CenterEnd) { when (tool) {
                Pen.INK, Pen.TEXT -> Swatches(inks, ink) { ink = it }; Pen.MARKER -> Swatches(markers, hi) { hi = it }
                Pen.MOVE -> { val m = here.getOrNull(sel); if (m == null) Txt("Tap something you added", style = Type.small, color = Ark.inkSoft) else Row { if (m is Mark.Words) LinkBtn("Edit", Modifier.padding(horizontal = 12.dp)) { write = Offset(m.x, m.y) }; IconBtn(Ic.trash, "Delete") { set(here.filterIndexed { i, _ -> i != sel }); sel = -1 } } }
                Pen.LINE -> Txt(if (lines == null) "Reading the page" else if (lines!!.isEmpty()) "No text here, only a picture" else "Tap a line to change it", style = Type.small, color = Ark.inkSoft)
                Pen.WHITE -> Txt("Hides, but does not remove", style = Type.small, color = Ark.inkSoft); Pen.REDACT -> Txt("Removes for good when saved", style = Type.small, color = Ark.inkSoft); else -> {} } }
        }
        if (tool == Pen.INK) Slide("Thickness", width, 1f..20f, Modifier.padding(horizontal = 20.dp), origin = 4f) { width = it }
        ToolRow(Pen.entries.map { Triple(it, it.icon, it.label) }, tool) { t -> when (t) { Pen.SIGN -> sign = true; Pen.PICTURE -> nav.go(Screen.Pick("Pick a picture", setOf(Kind.IMAGE), false) { x -> scope.launch { val b = withContext(Dispatchers.IO) { runCatching { Images.decode(x[0], 1600) }.getOrNull() } ?: return@launch; val w = .5f; val h = w * ar * b.height / b.width; set(marks[page].orEmpty() + Mark.Picture(.25f, .3f, .25f + w, .3f + h, b)); hold() } }); else -> tool = t } }
        write?.let { o -> val old = here.getOrNull(sel) as? Mark.Words; Written(old?.text ?: "", { write = null }) { t -> if (old != null) set(here.toMutableList().apply { this[sel] = old.copy(text = t) }) else { set(here + Mark.Words(o.x, o.y - .012f, t, .018f, ink)); hold() } } }
        fix?.let { l -> Written(l.text, { fix = null }, "The new text is written over the old. The old text stays hidden inside the file, so use Redact for anything secret.") { t ->
            val b = bmp?.asAndroidBitmap(); val bg = b?.let { it.getPixel(((l.l - .004f) * it.width).toInt().coerceIn(0, it.width - 1), ((l.t + l.b) / 2 * it.height).toInt().coerceIn(0, it.height - 1)) } ?: -1; val fs = (l.b - l.t) * 1.085f
            set(here + Mark.Box(l.l - .002f, l.t, l.r + .002f, l.b, bg) + Mark.Words(l.l, l.t + (l.b - l.t) / 1.28f - fs * .95f, t, fs, if (android.graphics.Color.luminance(bg) > .4f) 0xFF000000.toInt() else -1, l.bold, l.serif)); lines = lines?.map { if (it === l) it.copy(text = t) else it } } }
        if (sign) SignPad({ sign = false }) { b -> sign = false; val w = .35f; val h = w * ar * b.height / b.width; set(here + Mark.Picture(.5f, .75f, .5f + w, .75f + h, b)); hold() }
    }
    if (leave) Leave({ leave = false }, ::save) { nav.back(true) }
}

@Composable
private fun Written(start: String, close: () -> Unit, note: String? = null, ok: (String) -> Unit) = androidx.compose.ui.window.Dialog(close) { var t by remember { mutableStateOf(start) }; val f = remember { androidx.compose.ui.focus.FocusRequester() }
    Column(Modifier.fillMaxWidth().background(if (Ark.dark) Ark.raised else Ark.bg).padding(24.dp)) { Field(t, "Text", Modifier.fillMaxWidth(), single = false) { t = it }; if (note != null) { Spacer(Modifier.height(12.dp)); Txt(note, style = Type.small, color = Ark.inkSoft) }; Spacer(Modifier.height(24.dp)); Pill("Done", Modifier.fillMaxWidth(), enabled = t.isNotBlank()) { close(); ok(t) } } }

/** Draw a signature once and use it again. It is kept in the app's private storage. */
@Composable
private fun SignPad(close: () -> Unit, ok: (Bitmap) -> Unit) {
    val f = remember { File(App.ctx.filesDir, "signature.png") }; var old by remember { mutableStateOf(if (f.exists()) android.graphics.BitmapFactory.decodeFile(f.path) else null) }; val strokes = remember { mutableStateListOf<List<Offset>>() }; var cur by remember { mutableStateOf<List<Offset>>(emptyList()) }
    androidx.compose.ui.window.Dialog(close) { Column(Modifier.fillMaxWidth().background(if (Ark.dark) Ark.raised else Ark.bg).padding(24.dp)) { Txt("Your signature", style = Type.title); Spacer(Modifier.height(16.dp)); val o = old
        if (o != null) { Image(o.asImageBitmap(), "Saved signature", Modifier.fillMaxWidth().height(140.dp).background(Color.White).padding(12.dp), contentScale = ContentScale.Fit); Spacer(Modifier.height(24.dp)); Pill("Use this", Modifier.fillMaxWidth()) { ok(o) }; Spacer(Modifier.height(8.dp)); PillOutline("Draw a new one", Modifier.fillMaxWidth()) { old = null; f.delete() } }
        else { Canvas(Modifier.fillMaxWidth().height(180.dp).background(Color(0xFFF4F4F4)).clipToBounds().semantics { contentDescription = "Signature area" }.pointerInput(Unit) { detectDragGestures(onDragStart = { cur = listOf(it) }, onDragEnd = { strokes += cur; cur = emptyList() }, onDragCancel = { strokes += cur; cur = emptyList() }) { c, _ -> c.consume(); cur = cur + c.position } }) { (strokes + listOf(cur)).forEach { s -> if (s.size > 1) drawPath(smooth(s), Color(0xFF101A4A), style = Stroke(3.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round)) } }
            val dens = LocalDensity.current; Row { LinkBtn("Clear") { strokes.clear() } }; Spacer(Modifier.height(8.dp)); Pill("Use", Modifier.fillMaxWidth(), enabled = strokes.isNotEmpty()) { val all = strokes.flatten(); val pad = 12f; val x = all.minOf { it.x } - pad; val y = all.minOf { it.y } - pad; val k = 2f; val b = Bitmap.createBitmap(((all.maxOf { it.x } + pad - x) * k).toInt(), ((all.maxOf { it.y } + pad - y) * k).toInt(), Bitmap.Config.ARGB_8888); val c = android.graphics.Canvas(b); c.scale(k, k); c.translate(-x, -y)
                val p = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply { color = 0xFF101A4A.toInt(); style = android.graphics.Paint.Style.STROKE; strokeWidth = with(dens) { 3.dp.toPx() }; strokeCap = android.graphics.Paint.Cap.ROUND; strokeJoin = android.graphics.Paint.Join.ROUND }; strokes.forEach { c.drawPath(smooth(it).asAndroidPath(), p) }; f.outputStream().use { b.compress(Bitmap.CompressFormat.PNG, 100, it) }; ok(b) } } } }
}
private fun smooth(s: List<Offset>) = Path().apply { moveTo(s[0].x, s[0].y); for (i in 1 until s.size - 1) quadraticTo(s[i].x, s[i].y, (s[i].x + s[i + 1].x) / 2, (s[i].y + s[i + 1].y) / 2); lineTo(s.last().x, s.last().y) }

@Composable
fun PdfArranger(items: List<Item>) {
    val nav = LocalNav.current; val scope = rememberCoroutineScope(); val src = remember { mutableStateListOf<File>() }; val views = remember { mutableStateListOf<PdfView>() }; val pages = remember { mutableStateListOf<PageRef>() }; var err by remember { mutableStateOf<String?>(null) }; val sel = remember { mutableStateMapOf<Long, Boolean>() }; var touched by remember { mutableStateOf(false) }; var busy by remember { mutableStateOf(true) }; var leave by remember { mutableStateOf(false) }
    suspend fun add(f: File) = withContext(Dispatchers.IO) { runCatching { PdfView(fd(f)) }.onSuccess { v -> withContext(Dispatchers.Main) { val s = src.size; src += f; views += v; pages.addAll((0 until v.pages).map { PageRef(s, it) }) } }.onFailure { err = "${f.name} is locked or damaged, so it was left out" } }
    LaunchedEffect(Unit) { items.forEach { add(it.file) }; busy = false }; DisposableEffect(Unit) { onDispose { views.forEach { it.close() } } }
    Guard(if (touched) ({ leave = true; true }) else null)
    fun save() { val s = src.toList(); val p = pages.toList(); val plain = s.size > 1 && !touched; Jobs.run(if (s.size > 1) "Merging" else "Saving PDF") { j -> val t = App.work("arr.pdf"); if (plain) Pdf.merge(s, t) { j.progress = it } else Pdf.arrange(s, p, t); listOf(Library.save(t, items[0].name.substringBeforeLast('.') + (if (s.size > 1) " merged.pdf" else " arranged.pdf"))) }; nav.back(true) }
    val grid = rememberLazyGridState(); var drag by remember { mutableStateOf<Long?>(null) }; var off by remember { mutableStateOf(Offset.Zero) }
    Column(Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding()) {
        TopBar(if (sel.isEmpty()) if (items.size > 1) "Merge" else "Arrange pages" else "${sel.size} selected", { if (sel.isEmpty()) nav.back() else sel.clear() }) { Pill("Save", Modifier.padding(horizontal = 8.dp).height(40.dp), enabled = pages.isNotEmpty() && !busy) { save() } }; Hair(); err?.let { Txt(it, Modifier.padding(16.dp), color = Ark.danger) }; if (busy) Bar(null)
        LazyVerticalGrid(GridCells.Adaptive(104.dp), Modifier.weight(1f).pointerInput(Unit) { detectDragGesturesAfterLongPress(onDragStart = { p -> grid.layoutInfo.visibleItemsInfo.firstOrNull { Rect(Offset(it.offset.x.toFloat(), it.offset.y.toFloat()), Size(it.size.width.toFloat(), it.size.height.toFloat())).contains(p) }?.let { drag = it.key as? Long; off = Offset.Zero } }, onDragEnd = { drag = null }, onDragCancel = { drag = null }) { c, d -> c.consume(); val k = drag ?: return@detectDragGesturesAfterLongPress; off += d
            val me = grid.layoutInfo.visibleItemsInfo.firstOrNull { it.key == k } ?: return@detectDragGesturesAfterLongPress; val mid = Offset(me.offset.x + me.size.width / 2 + off.x, me.offset.y + me.size.height / 2 + off.y); val over = grid.layoutInfo.visibleItemsInfo.firstOrNull { it.key != k && it.key is Long && mid.x > it.offset.x && mid.x < it.offset.x + it.size.width && mid.y > it.offset.y && mid.y < it.offset.y + it.size.height }
            if (over != null) { off += Offset((me.offset.x - over.offset.x).toFloat(), (me.offset.y - over.offset.y).toFloat()); val a = pages.indexOfFirst { it.id == k }; val b = pages.indexOfFirst { it.id == over.key }; pages.add(b, pages.removeAt(a)); touched = true }
            val vp = grid.layoutInfo.viewportEndOffset; if (mid.y > vp - 160) scope.launch { grid.scrollBy(24f) } else if (mid.y < 160) scope.launch { grid.scrollBy(-24f) } } }, grid, contentPadding = PaddingValues(16.dp), userScrollEnabled = drag == null, horizontalArrangement = Arrangement.spacedBy(12.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            itemsIndexed(pages, key = { _, p -> p.id }) { n, p -> val on = p.id in sel; val mine = drag == p.id; var b by remember(p.id) { mutableStateOf<ImageBitmap?>(null) }; LaunchedEffect(p.id) { withContext(Dispatchers.Default) { b = views[p.source].render(p.index, 300)?.asImageBitmap() } }
                Column((if (mine) Modifier.zIndex(1f).offset { IntOffset(off.x.toInt(), off.y.toInt()) } else Modifier.animateItem()).clickable { if (on) sel.remove(p.id) else sel[p.id] = true }.semantics { contentDescription = "Page ${n + 1}" + if (on) ", selected" else "" }, horizontalAlignment = Alignment.CenterHorizontally) {
                    Box(Modifier.fillMaxWidth().aspectRatio(.8f).background(if (on) Ark.raised else Ark.surface).border(if (on) 2.dp else 1.dp, if (on) Ark.ink else Ark.line).padding(10.dp), Alignment.Center) { b?.let { Image(it, null, Modifier.fillMaxSize().rotate(p.turn.toFloat()), contentScale = ContentScale.Fit) }; if (on) Box(Modifier.align(Alignment.TopEnd).size(22.dp).clip(CircleShape).background(Ark.ink), Alignment.Center) { Icn(Ic.check, null, size = 14.dp, tint = Ark.inverse) } }
                    Spacer(Modifier.height(6.dp)); Txt("${n + 1}", style = Type.digits, color = Ark.inkSoft) } }
        }
        Hair(); Row(Modifier.fillMaxWidth().height(72.dp), Arrangement.SpaceEvenly, Alignment.CenterVertically) {
            @Composable fun B(i: androidx.compose.ui.graphics.vector.ImageVector, t: String, on: Boolean = true, f: () -> Unit) = Column(Modifier.width(76.dp).fillMaxHeight().clickable(enabled = on, onClick = f), Arrangement.Center, Alignment.CenterHorizontally) { Icn(i, null, tint = if (on) Ark.ink else Ark.inkFaint); Spacer(Modifier.height(4.dp)); Txt(t, style = Type.micro, color = if (on) Ark.ink else Ark.inkFaint) }
            if (sel.isEmpty()) { B(Ic.pdf, "Add PDF") { nav.go(Screen.Pick("Add which PDF?", setOf(Kind.PDF), true) { l -> touched = true; scope.launch { l.forEach { add(it.file) } } }) }; B(Ic.photo, "Add photo") { nav.go(Screen.Pick("Add which photos?", setOf(Kind.IMAGE), true) { l -> touched = true; scope.launch { val t = App.work("add${System.nanoTime()}.pdf"); withContext(Dispatchers.IO) { runCatching { Pdf.fromImages(l, true, t) {} } }.onSuccess { add(t) }.onFailure { err = Jobs.explain(it) } } }) }; B(Ic.check, "Select all") { pages.forEach { sel[it.id] = true } } }
            else { B(Ic.rotate, "Turn") { touched = true; for (i in pages.indices) if (pages[i].id in sel) pages[i] = pages[i].copy(turn = (pages[i].turn + 90) % 360) }; B(Ic.split, "Extract") { val s = src.toList(); val p = pages.filter { it.id in sel }; sel.clear(); Jobs.run("Saving pages") { val t = App.work("ex.pdf"); Pdf.arrange(s, p, t); listOf(Library.save(t, items[0].name.substringBeforeLast('.') + " pages.pdf")) } }; B(Ic.trash, "Delete", sel.size < pages.size) { touched = true; pages.removeAll { it.id in sel }; sel.clear() } }
        }
        if (sel.isEmpty()) Txt("Hold a page and drag it to move it. Tap to select.", Modifier.fillMaxWidth().padding(bottom = 12.dp), style = Type.small, color = Ark.inkSoft, align = androidx.compose.ui.text.style.TextAlign.Center)
    }
    if (leave) Leave({ leave = false }, ::save) { nav.back(true) }
}

@Composable
fun PdfForm(item: Item) {
    val nav = LocalNav.current; var f by remember { mutableStateOf<List<Pdf.FormField>?>(null) }; var err by remember { mutableStateOf<String?>(null) }; val v = remember { mutableStateMapOf<String, String>() }; var leave by remember { mutableStateOf(false) }
    LaunchedEffect(Unit) { withContext(Dispatchers.IO) { runCatching { Pdf.form(item.file) }.onSuccess { f = it }.onFailure { err = Jobs.explain(it) } } }; Guard(if (v.isNotEmpty()) ({ leave = true; true }) else null)
    fun save() { val m = v.toMap(); pdfJob("Saving form", item, " filled") { t, _ -> Pdf.fill(item.file, m, t) }; nav.back(true) }
    Column(Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding().imePadding()) { TopBar("Fill form", { nav.back() }) { Pill("Save", Modifier.padding(horizontal = 8.dp).height(40.dp), enabled = v.isNotEmpty()) { save() } }; Hair(); val l = f
        if (err != null) Empty("This form did not open", err!!) else if (l == null) Bar(null) else if (l.isEmpty()) Empty("No form fields", "This PDF is not a fillable form. You can still write on it.") { Pill("Write on it", Modifier.fillMaxWidth()) { nav.swap(Screen.MarkPdf(item)) } }
        else LazyColumn(contentPadding = PaddingValues(24.dp), verticalArrangement = Arrangement.spacedBy(20.dp)) { items(l) { x -> val now = v[x.name] ?: x.value; val label = x.name.substringAfterLast('.').replace('_', ' '); when (x.kind) { "check" -> Switch(label, now == "on") { v[x.name] = if (it) "on" else "" }; "choice" -> Choice(label, x.options.map { it to it }, now) { v[x.name] = it }; else -> Field(now, label, single = false) { v[x.name] = it } } } }
    }
    if (leave) Leave({ leave = false }, ::save) { nav.back(true) }
}
