@file:androidx.annotation.OptIn(androidx.media3.common.util.UnstableApi::class)
package app.media.screens

import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapRegionDecoder
import android.graphics.Rect
import android.net.Uri
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.VectorConverter
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.FilterQuality
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.input.pointer.positionChanged
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.Player
import androidx.media3.datasource.BaseDataSource
import androidx.media3.datasource.DataSource
import androidx.media3.datasource.DataSpec
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.exoplayer.SeekParameters
import androidx.media3.exoplayer.source.ProgressiveMediaSource
import androidx.media3.ui.PlayerView
import app.media.LocalNav
import app.media.Screen
import app.media.data.*
import app.media.engine.*
import app.media.ui.*
import coil3.compose.AsyncImage
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale
import kotlin.math.max
import kotlin.math.min

/** Lets the player read vault files directly from their encrypted form. */
class VaultSource(private val item: Item) : BaseDataSource(false) {
    private var r: Sealed.Reader? = null; private var pos = 0L; private var left = 0L; private var uri: Uri? = null
    override fun open(s: DataSpec): Long { transferInitializing(s); val x = Vault.reader(item); r = x; uri = s.uri; pos = s.position; left = if (s.length == C.LENGTH_UNSET.toLong()) x.length - pos else s.length; transferStarted(s); return left }
    override fun read(b: ByteArray, off: Int, len: Int): Int { if (len == 0) return 0; if (left == 0L) return C.RESULT_END_OF_INPUT; val n = r!!.read(pos, b, off, min(len.toLong(), left).toInt()); if (n == 0) return C.RESULT_END_OF_INPUT; pos += n; left -= n; bytesTransferred(n); return n }
    override fun getUri() = uri
    override fun close() { r?.close(); r = null; transferEnded() }
}

fun ExoPlayer.load(i: Item) { if (i.vaultId != null) setMediaSource(ProgressiveMediaSource.Factory(DataSource.Factory { VaultSource(i) }).createMediaSource(MediaItem.fromUri("vault://${i.vaultId}"))) else setMediaItem(MediaItem.fromUri(Uri.fromFile(i.file))); prepare() }

@Composable
fun Viewer(start: List<Item>, index: Int) {
    val nav = LocalNav.current; val lib by Library.items.collectAsState(); val vault = start.firstOrNull()?.vaultId != null
    // Follow renames, favourites and deletions while looking
    val items = if (vault) start.filter { s -> Vault.items.any { it.key == s.key } } else { val now = remember(lib) { lib?.associateBy { it.path } }; start.mapNotNull { s -> if (s.id == 0L || now == null) s else now[s.path] } }
    if (items.isEmpty()) { LaunchedEffect(Unit) { nav.back(true) }; return }
    val pager = rememberPagerState(index.coerceIn(0, items.size - 1)) { items.size }; var ui by remember { mutableStateOf(true) }; var zoomed by remember { mutableStateOf(false) }; var info by remember { mutableStateOf(false) }; var ask by remember { mutableStateOf("") }; val scope = rememberCoroutineScope()
    val i = items[pager.currentPage.coerceIn(0, items.size - 1)]
    LaunchedEffect(pager.currentPage) { zoomed = false }
    Box(Modifier.fillMaxSize().background(Color.Black)) {
        HorizontalPager(pager, Modifier.fillMaxSize(), beyondViewportPageCount = 1, userScrollEnabled = !zoomed, key = { items[it].key }, pageSpacing = 16.dp) { n ->
            val x = items[n]
            if (x.kind == Kind.VIDEO) VideoPage(x, n == pager.settledPage, ui) { ui = !ui } else PhotoPage(x, { ui = !ui }) { if (n == pager.currentPage) zoomed = it }
        }
        AnimatedVisibility(ui, Modifier.align(Alignment.TopCenter), enter = fadeIn(), exit = fadeOut()) {
            Row(Modifier.fillMaxWidth().background(Brush.verticalGradient(listOf(Color(0xAA000000), Color.Transparent))).statusBarsPadding().padding(4.dp), verticalAlignment = Alignment.CenterVertically) {
                IconBtn(Ic.back, "Back") { nav.back() }; Column(Modifier.weight(1f)) { val t = Instant.ofEpochMilli(i.date).atZone(ZoneId.systemDefault()); Txt(dayName(t.toLocalDate()), style = Type.small); Txt(t.format(DateTimeFormatter.ofPattern("HH:mm")), style = Type.micro, color = Ark.muted) }
                if (!vault && i.id != 0L) IconBtn(Ic.heart, if (i.favorite) "Remove from favourites" else "Add to favourites", tint = if (i.favorite) Color(0xFFFF6B5E) else Color.White) { scope.launch { Library.setFavorite(listOf(i), !i.favorite) } }
                IconBtn(Ic.info, "Details") { info = true }
            }
        }
        AnimatedVisibility(ui, Modifier.align(Alignment.BottomCenter), enter = fadeIn(), exit = fadeOut()) {
            Row(Modifier.fillMaxWidth().background(Color(0xCC000000)).navigationBarsPadding().height(72.dp), Arrangement.SpaceEvenly, Alignment.CenterVertically) {
                @Composable fun B(ic: androidx.compose.ui.graphics.vector.ImageVector, t: String, f: () -> Unit) = Column(Modifier.width(72.dp).fillMaxHeight().clickable(onClick = f), Arrangement.Center, Alignment.CenterHorizontally) { Icn(ic, null); Spacer(Modifier.height(4.dp)); Txt(t, style = Type.micro) }
                if (vault) { B(Ic.unlock, "Take out") { ask = "out" }; B(Ic.trash, "Delete") { ask = "gone" } } else {
                    B(Ic.send, "Share") { nav.go(Screen.Share(listOf(i))) }; B(Ic.edit, "Edit") { nav.go(if (i.kind == Kind.VIDEO) Screen.EditVideo(i) else Screen.EditPhoto(i)) }; B(Ic.convert, "Convert") { nav.go(Screen.Convert(listOf(i))) }; B(Ic.lock, "Vault") { ask = "vault" }; B(Ic.trash, "Delete") { ask = "delete" } }
            }
        }
    }
    if (info) Details(i) { info = false }
    when (ask) {
        "delete" -> Confirm("Delete this ${if (i.kind == Kind.VIDEO) "video" else "photo"}?", "It goes to the trash and disappears for good after 30 days.", "Move to trash", true, { ask = "" }) { trash(listOf(i)) }
        "vault" -> ToVault(listOf(i), { ask = "" }) {}
        "out" -> Confirm("Take this out of the vault?", "It goes back to its old folder, where every app can see it.", "Take out", onClose = { ask = "" }) { Jobs.run("Taking out of the vault") { Vault.takeOut(listOf(i), it) } }
        "gone" -> Confirm("Delete for good?", "Files in the vault do not go to the trash. This cannot be undone.", "Delete for good", true, { ask = "" }) { scope.launch { Vault.delete(listOf(i)) } }
    }
}

@Composable
private fun PhotoPage(i: Item, tap: () -> Unit, onZoom: (Boolean) -> Unit) {
    var base by remember(i.key, i.modified) { mutableStateOf<ImageBitmap?>(null) }; var full by remember(i.key) { mutableStateOf(0 to 0) }; var failed by remember(i.key) { mutableStateOf(false) }
    if (i.ext == "gif" && i.vaultId == null) { AsyncImage(i.file, i.name, Modifier.fillMaxSize().pointerInput(Unit) { detectTapGestures { tap() } }, contentScale = ContentScale.Fit); return }
    var box by remember { mutableStateOf(IntSize.Zero) }; val scale = remember(i.key) { Animatable(1f) }; val pan = remember(i.key) { Animatable(Offset.Zero, Offset.VectorConverter) }; val scope = rememberCoroutineScope()
    var tile by remember(i.key) { mutableStateOf<Pair<ImageBitmap, androidx.compose.ui.geometry.Rect>?>(null) }
    LaunchedEffect(i.key, i.modified) { withContext(Dispatchers.IO) { runCatching { full = Images.size(i); base = Images.decode(i, 2600).asImageBitmap() }.onFailure { failed = true } } }
    val fit = base?.let { b -> if (box.width == 0) 1f else min(box.width.toFloat() / b.width, box.height.toFloat() / b.height) } ?: 1f
    fun clamp(o: Offset, s: Float): Offset { val b = base ?: return Offset.Zero; val mx = max(0f, (b.width * fit * s - box.width) / 2); val my = max(0f, (b.height * fit * s - box.height) / 2); return Offset(o.x.coerceIn(-mx, mx), o.y.coerceIn(-my, my)) }
    val real = if (full.first > 0 && base != null) full.first.toFloat() / (base!!.width * fit) else 4f; val top = max(4f, real * 2)
    // When zoomed past the preview's resolution, decode just the visible part at full detail
    LaunchedEffect(scale.value, pan.value, base) {
        val b = base; if (b == null || scale.value * fit < 1.05f || full.first <= b.width || i.vaultId != null) { tile = null; return@LaunchedEffect }; delay(160)
        val s = fit * scale.value; val l = (b.width / 2f - (box.width / 2f + pan.value.x) / s).coerceAtLeast(0f); val t = (b.height / 2f - (box.height / 2f + pan.value.y) / s).coerceAtLeast(0f); val r = (l + box.width / s).coerceAtMost(b.width.toFloat()); val bt = (t + box.height / s).coerceAtMost(b.height.toFloat())
        withContext(Dispatchers.IO) { runCatching { Images.sure(i.ext) { region(i, l / b.width, t / b.height, r / b.width, bt / b.height, max(box.width, box.height))!! } }.getOrNull()?.let { tile = it.asImageBitmap() to androidx.compose.ui.geometry.Rect(l, t, r, bt) } }
    }
    val c = base
    Canvas(Modifier.fillMaxSize().semantics { contentDescription = i.name }.onSizeChanged { box = it }
        .pointerInput(i.key, c) { detectTapGestures(onDoubleTap = { p -> scope.launch { if (scale.value > 1.05f) { launch { scale.animateTo(1f) }; pan.animateTo(Offset.Zero); onZoom(false) } else { val z = min(3f, top); val o = clamp((Offset(box.width / 2f, box.height / 2f) - p) * (z - 1), z); launch { scale.animateTo(z) }; pan.animateTo(o); onZoom(true) } } }) { tap() } }
        .pointerInput(i.key, c) { awaitEachGesture { awaitFirstDown(false)
            while (true) { val e = awaitPointerEvent(); val n = e.changes.count { it.pressed }; if (n == 0) break
                if (n > 1 || scale.value > 1.02f) { val z = e.calculateZoom(); val d = e.calculatePan(); val mid = e.calculateCentroid() - Offset(box.width / 2f, box.height / 2f); val s = (scale.value * z).coerceIn(1f, top); val o = clamp(if (mid.isSpecified()) (pan.value - mid) * (s / scale.value) + mid + d else pan.value + d, s)
                    if (e.changes.any { it.positionChanged() }) { scope.launch { scale.snapTo(s); pan.snapTo(o) }; e.changes.forEach { it.consume() }; onZoom(s > 1.02f) } } } } }
    ) {
        if (c == null) return@Canvas; val s = fit * scale.value
        withTransform({ translate(size.width / 2 + pan.value.x, size.height / 2 + pan.value.y); scale(s, s, Offset.Zero); translate(-c.width / 2f, -c.height / 2f) }) {
            drawImage(c, filterQuality = FilterQuality.Medium)
            tile?.let { (b, r) -> drawImage(b, IntOffset.Zero, IntSize(b.width, b.height), IntOffset(r.left.toInt(), r.top.toInt()), IntSize((r.width + .5f).toInt(), (r.height + .5f).toInt()), filterQuality = FilterQuality.Medium) }
        }
    }
    if (c == null) Box(Modifier.fillMaxSize(), Alignment.Center) { if (failed) Txt("This picture cannot be opened", color = Ark.muted) else Pic(i, Modifier.fillMaxSize().background(Color.Black), ContentScale.Fit) }
}
private fun Offset.isSpecified() = !x.isNaN() && !y.isNaN()

private fun region(i: Item, l: Float, t: Float, r: Float, b: Float, px: Int): Bitmap? {
    val rot = androidx.exifinterface.media.ExifInterface(i.file).rotationDegrees; val d = BitmapRegionDecoder.newInstance(i.path)
    try { val w = d.width; val h = d.height
        val q = when (rot) { 90 -> floatArrayOf(t, 1 - r, b, 1 - l); 180 -> floatArrayOf(1 - r, 1 - b, 1 - l, 1 - t); 270 -> floatArrayOf(1 - b, l, 1 - t, r); else -> floatArrayOf(l, t, r, b) }
        val rc = Rect((q[0] * w).toInt(), (q[1] * h).toInt(), (q[2] * w).toInt(), (q[3] * h).toInt()); if (rc.isEmpty) return null; var s = 1; while (max(rc.width(), rc.height()) / (s * 2) >= px) s *= 2
        val o = d.decodeRegion(rc, android.graphics.BitmapFactory.Options().apply { inSampleSize = s }) ?: return null
        return if (rot == 0) o else Bitmap.createBitmap(o, 0, 0, o.width, o.height, android.graphics.Matrix().apply { postRotate(rot.toFloat()) }, true)
    } finally { d.recycle() }
}

@Composable
fun rememberPlayer(i: Item, effects: List<androidx.media3.common.Effect>? = null): ExoPlayer { val c = LocalContext.current; val p = remember(i.key) { ExoPlayer.Builder(c).setSeekParameters(SeekParameters.EXACT).setHandleAudioBecomingNoisy(true).setAudioAttributes(androidx.media3.common.AudioAttributes.Builder().setUsage(C.USAGE_MEDIA).setContentType(C.AUDIO_CONTENT_TYPE_MOVIE).build(), true).build().apply { if (effects != null) setVideoEffects(effects); load(i) } }
    DisposableEffect(p) { onDispose { p.release() } }; Pausing(p); return p }

/** Stops playback when the app goes to the background. */
@Composable
fun Pausing(p: Player) = Pausing(p) { p.pause() }

@Composable
fun Pausing(p: Any = Unit, pause: () -> Unit) { val o = androidx.lifecycle.compose.LocalLifecycleOwner.current; DisposableEffect(p, o) { val l = androidx.lifecycle.LifecycleEventObserver { _, e -> if (e == androidx.lifecycle.Lifecycle.Event.ON_STOP) pause() }; o.lifecycle.addObserver(l); onDispose { o.lifecycle.removeObserver(l) } } }

@Composable
fun VideoSurface(p: Player, modifier: Modifier = Modifier) = AndroidView({ PlayerView(it).apply { useController = false; setShutterBackgroundColor(android.graphics.Color.TRANSPARENT); player = p } }, modifier, update = { if (it.player !== p) it.player = p }, onRelease = { it.player = null })

@Composable
private fun VideoPage(i: Item, active: Boolean, ui: Boolean, tap: () -> Unit) {
    if (!active) { Pic(i, Modifier.fillMaxSize().background(Color.Black), ContentScale.Fit, 800); return }
    val p = rememberPlayer(i); var on by remember { mutableStateOf(true) }; var err by remember { mutableStateOf<String?>(null) }
    DisposableEffect(p) { val l = object : Player.Listener { override fun onIsPlayingChanged(b: Boolean) { on = b }; override fun onPlayerError(e: androidx.media3.common.PlaybackException) { err = if (Jobs.running.isNotEmpty()) "The phone is busy saving a file. Try again when it is done." else "This video cannot be played on this phone" } }; p.addListener(l); p.playWhenReady = true; onDispose { p.removeListener(l) } }
    Box(Modifier.fillMaxSize()) {
        VideoSurface(p, Modifier.fillMaxSize()); Box(Modifier.fillMaxSize().pointerInput(Unit) { detectTapGestures(onDoubleTap = { o -> p.seekTo((p.currentPosition + if (o.x > size.width / 2) 10_000 else -10_000).coerceIn(0, p.duration.coerceAtLeast(0))) }) { tap() } })
        err?.let { Column(Modifier.align(Alignment.Center).padding(24.dp), horizontalAlignment = Alignment.CenterHorizontally) { Txt(it, color = Ark.muted); Spacer(Modifier.height(16.dp)); PillOutline("Try again") { err = null; p.prepare(); p.play() } } }
        AnimatedVisibility(ui, Modifier.align(Alignment.BottomCenter), enter = fadeIn(), exit = fadeOut()) { Row(Modifier.fillMaxWidth().navigationBarsPadding().padding(bottom = 72.dp).background(Color(0xCC000000)).padding(end = 16.dp), verticalAlignment = Alignment.CenterVertically) { IconBtn(if (on) Ic.pause else Ic.play, if (on) "Pause" else "Play") { if (on) p.pause() else { if (p.playbackState == Player.STATE_ENDED) p.seekTo(0); p.play() } }; Scrubber(p, Modifier.weight(1f)) } }
    }
}

@Composable
fun position(p: Player, every: Long = 33): Long { var t by remember(p) { mutableLongStateOf(0L) }; LaunchedEffect(p) { while (true) { t = p.currentPosition; delay(every) } }; return t }

@Composable
fun Scrubber(p: Player, modifier: Modifier = Modifier) {
    val t = position(p); val d = p.duration.coerceAtLeast(1); var drag by remember { mutableStateOf<Float?>(null) }; val f = drag ?: (t.toFloat() / d).coerceIn(0f, 1f); val ink = Ark.text; val line = Ark.lineStrong; val acc = Ark.accent
    Row(modifier, verticalAlignment = Alignment.CenterVertically) { Txt((f * d).toLong().asTime(), style = Type.digits)
        Canvas(Modifier.weight(1f).height(48.dp).padding(horizontal = 12.dp).semantics { contentDescription = "Position" }.pointerInput(p) { detectTapGestures { p.seekTo((it.x / size.width * p.duration).toLong()) } }.pointerInput(p) { detectHorizontalDragGestures(onDragStart = { drag = (it.x / size.width).coerceIn(0f, 1f) }, onDragEnd = { drag = null }, onDragCancel = { drag = null }) { c, _ -> c.consume(); drag = (c.position.x / size.width).coerceIn(0f, 1f).also { p.seekTo((it * p.duration).toLong()) } } }) {
            val y = size.height / 2; drawLine(line, Offset(0f, y), Offset(size.width, y), 2.dp.toPx()); drawLine(acc, Offset(0f, y), Offset(size.width * f, y), 3.dp.toPx()); drawRoundRect(ink, Offset(size.width * f - 4.dp.toPx(), y - 9.dp.toPx()), androidx.compose.ui.geometry.Size(8.dp.toPx(), 18.dp.toPx()), androidx.compose.ui.geometry.CornerRadius(2.dp.toPx())) }
        Txt(d.asTime(), style = Type.digits, color = Ark.muted) }
}

@Composable
private fun Details(i: Item, close: () -> Unit) {
    val c = LocalContext.current; var rows by remember { mutableStateOf<List<Pair<String, String>>>(emptyList()) }; var place by remember { mutableStateOf<Pair<Double, Double>?>(null) }; val scope = rememberCoroutineScope(); var name by remember { mutableStateOf(false) }; var err by remember { mutableStateOf<String?>(null) }
    LaunchedEffect(i.key) { withContext(Dispatchers.IO) { val r = ArrayList<Pair<String, String>>(); val t = Instant.ofEpochMilli(i.date).atZone(ZoneId.systemDefault()); r += "Taken" to t.format(DateTimeFormatter.ofPattern("d MMMM yyyy, HH:mm:ss", Locale.ENGLISH)); r += "Size" to i.size.asSize()
        runCatching { if (i.kind == Kind.VIDEO) { val v = Video.info(i); r += "Resolution" to "${v.width} × ${v.height}, ${"%.4g".format(Locale.US, v.fps)} fps${if (v.hdr) ", HDR" else ""}"; r += "Length" to v.durationMs.asTime(true); r += "Format" to "${v.codec.substringAfter('/').uppercase()}, ${"%.1f".format(Locale.US, v.bitrate / 1e6)} Mbit/s"; r += "Sound" to if (v.audio) v.audioCodec.substringAfter('/') else "None" }
            else { val (w, h) = Images.size(i); r += "Resolution" to "$w × $h, ${"%.1f".format(Locale.US, w.toDouble() * h / 1e6)} MP"; if (i.vaultId == null) { val f = Images.facts(i.file); r += f.rows; place = f.place } } }
        if (i.vaultId == null) r += "Folder" to i.folderPath.removePrefix(Library.root.path + "/"); rows = r } }
    Sheet(i.name, close) { rows.forEach { (a, b) -> Row(Modifier.fillMaxWidth().padding(vertical = 8.dp)) { Txt(a, Modifier.width(112.dp), color = Ark.muted); Txt(b, Modifier.weight(1f)) } }
        place?.let { (la, lo) -> Row2(Ic.info, "Show place on a map", "Opens your map app") { runCatching { c.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("geo:$la,$lo?q=$la,$lo"))) } } }
        if (i.vaultId == null) { Row2(Ic.edit, "Rename") { name = true }; Row2(Ic.share, "Open with another app") { close(); ShareFit.openWith(c, i.file) }; if (i.kind == Kind.IMAGE) Row2(Ic.photo, "Use as wallpaper or contact photo") { runCatching { c.startActivity(Intent.createChooser(Intent(Intent.ACTION_ATTACH_DATA).setDataAndType(ShareFit.uri(i.file), i.mime).putExtra("mimeType", i.mime).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION), null)) } } }
        err?.let { Txt(it, color = Ark.minus) } }
    if (name) Ask("Rename", "Name", i.name, onClose = { name = false }) { n -> scope.launch { runCatching { Library.rename(i.file, n) }.onSuccess { close() }.onFailure { err = Jobs.explain(it) } } }
}
