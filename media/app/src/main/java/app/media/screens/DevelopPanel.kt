package app.media.screens

import androidx.compose.foundation.relocation.bringIntoViewRequester
import androidx.compose.foundation.relocation.BringIntoViewRequester
import androidx.compose.foundation.systemGestureExclusion
import android.graphics.Bitmap
import androidx.compose.foundation.*
import androidx.compose.foundation.gestures.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.*
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.input.pointer.positionChanged
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import app.media.LocalNav
import app.media.Screen
import app.media.data.Kind
import app.media.engine.*
import app.media.ui.*
import java.util.Locale
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.min
import kotlin.math.sin

/** The groups of colour settings. The same panel serves photos, video clips and adjustment layers. */
enum class Dev(val label: String, val icon: ImageVector, val simple: Boolean) {
    LOOKS("Looks", Ic.magic, true), LIGHT("Light", Ic.sun, true), COLOUR("Colour", Ic.drop, true), EFFECTS("Effects", Ic.eye, true), DETAIL("Detail", Ic.waves, false), CURVE("Curves", Ic.curve, false), MIX("Mixer", Ic.grid, false), WHEELS("Wheels", Ic.wheel, false)
}
internal val two: (Float) -> String = { String.format(Locale.US, "%+.2f", it).let { s -> if (s == "+0.00" || s == "-0.00") "0" else s } }

@Composable
fun DevelopPanel(d: Develop, part: Dev, sample: Bitmap?, modifier: Modifier = Modifier, video: Boolean = false, onWhite: (() -> Unit)? = null, done: () -> Unit, change: (Develop) -> Unit) {
    val now by rememberUpdatedState(d); fun set(x: Develop) { change(x); done() }
    if (part == Dev.LOOKS) { LooksPanel(d, sample, modifier, done, change); return }
    Column(modifier.fillMaxWidth().verticalScroll(rememberScrollState()).padding(20.dp, 4.dp, 20.dp, 12.dp)) {
        @Composable fun S(t: String, v: Float, r: ClosedFloatingPointRange<Float> = -100f..100f, track: Brush? = null, f: Develop.(Float) -> Develop) = Slide(t, v, r, track = track, onDone = done) { change(now.f(it)) }
        when (part) {
            Dev.LIGHT -> { if (sample != null) Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(8.dp)) { Chip("Auto", false) { set(Auto.light(sample, d)) }; if (onWhite != null) Chip("Pick white balance", false, onClick = onWhite) }
                Slide("Exposure", d.exposure, -4f..4f, onDone = done, format = two) { change(now.copy(exposure = it)) }; S("Contrast", d.contrast) { copy(contrast = it) }; S("Highlights", d.highlights) { copy(highlights = it) }; S("Shadows", d.shadows) { copy(shadows = it) }; S("Whites", d.whites) { copy(whites = it) }; S("Blacks", d.blacks) { copy(blacks = it) } }
            Dev.COLOUR -> { if (onWhite != null) Chip("Pick white balance", false, onClick = onWhite)
                S("Warmth", d.temp, track = Brush.horizontalGradient(listOf(Color(0xFF4A7BD8), Color(0xFF9A9A9A), Color(0xFFE8A33A)))) { copy(temp = it) }; S("Tint", d.tint, track = Brush.horizontalGradient(listOf(Color(0xFF4DA65A), Color(0xFF9A9A9A), Color(0xFFC957B0)))) { copy(tint = it) }; S("Vibrance", d.vibrance) { copy(vibrance = it) }; S("Saturation", d.saturation) { copy(saturation = it) }; Switch("Black and white", d.mono) { set(d.copy(mono = it)) } }
            Dev.EFFECTS -> { S("Vignette", d.vignette) { copy(vignette = it) }; S("Grain", d.grain, 0f..100f) { copy(grain = it) }; S("Fade", d.fade, 0f..100f) { copy(fade = it) }; S("Dehaze", d.dehaze) { copy(dehaze = it) } }
            Dev.DETAIL -> { S("Clarity", d.clarity) { copy(clarity = it) }; S("Texture", d.texture) { copy(texture = it) }; S("Sharpening", d.sharpen, 0f..100f) { copy(sharpen = it) }; S("Noise reduction", d.noise, 0f..100f) { copy(noise = it) } }
            Dev.CURVE -> CurvePanel(d, done, change)
            Dev.MIX -> { var b by remember { mutableIntStateOf(0) }; val cols = Develop.bandColours.map { Color(it) }
                Row(Modifier.fillMaxWidth(), Arrangement.SpaceBetween) { cols.forEachIndexed { i, c -> Box(Modifier.size(40.dp).clickable { b = i }.semantics { contentDescription = Develop.bandNames[i] + if (i == b) ", selected" else "" }, Alignment.Center) { Box(Modifier.size(if (i == b) 32.dp else 24.dp).border(if (i == b) 2.dp else 0.dp, if (i == b) Ark.accent else Color.Transparent, CircleShape).padding(if (i == b) 5.dp else 0.dp).clip(CircleShape).background(c)); if (d.bands.subList(i * 3, i * 3 + 3).any { it != 0f }) Box(Modifier.align(Alignment.BottomCenter).size(4.dp).clip(CircleShape).background(Ark.text)) } } }
                Txt(Develop.bandNames[b], Modifier.padding(top = 8.dp), style = Type.heading); fun put(k: Int, v: Float) = change(now.copy(bands = now.bands.toMutableList().apply { this[b * 3 + k] = v }))
        val c = cols[b]
                Slide("Hue", d.bands[b * 3], -100f..100f, track = Brush.horizontalGradient(listOf(cols[(b + 7) % 8], c, cols[(b + 1) % 8])), onDone = done) { put(0, it) }; Slide("Saturation", d.bands[b * 3 + 1], -100f..100f, track = Brush.horizontalGradient(listOf(Color.Gray, c)), onDone = done) { put(1, it) }; Slide("Brightness", d.bands[b * 3 + 2], -100f..100f, track = Brush.horizontalGradient(listOf(Color(0xFF202020), c, Color(0xFFF2F2F2))), onDone = done) { put(2, it) } }
            Dev.WHEELS -> { Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(12.dp)) { Wheel("Shadows", d.low, Modifier.weight(1f), done) { change(now.copy(low = it)) }; Wheel("Midtones", d.mid, Modifier.weight(1f), done) { change(now.copy(mid = it)) }; Wheel("Highlights", d.high, Modifier.weight(1f), done) { change(now.copy(high = it)) } }
                S("Shadow brightness", d.low.lum) { copy(low = low.copy(lum = it)) }; S("Midtone brightness", d.mid.lum) { copy(mid = mid.copy(lum = it)) }; S("Highlight brightness", d.high.lum) { copy(high = high.copy(lum = it)) }; S("Balance", d.balance) { copy(balance = it) } }
            Dev.LOOKS -> {}
        }
    }
}

@Composable
private fun Wheel(label: String, t: Tone, modifier: Modifier, done: () -> Unit, change: (Tone) -> Unit) = Column(modifier, horizontalAlignment = Alignment.CenterHorizontally) {
    val now by rememberUpdatedState(t); val line = Ark.line; val ink = Ark.text
    Canvas(Modifier.fillMaxWidth().aspectRatio(1f).padding(4.dp).semantics { contentDescription = "$label colour" }.pointerInput(Unit) { detectTapGestures(onDoubleTap = { change(now.copy(sat = 0f)); done() }) }.pointerInput(Unit) {
        // Moves by how far you drag, not to where you touch, so small changes are easy
        var x = 0f; var y = 0f; detectDragGestures(onDragStart = { val a = Math.toRadians(now.hue.toDouble()); x = (cos(a) * now.sat).toFloat(); y = (-sin(a) * now.sat).toFloat() }, onDragEnd = { done() }, onDragCancel = { done() }) { c, d -> c.consume(); val r = size.width / 2f; x += d.x / r * 70; y += d.y / r * 70; val s = hypot(x, y); if (s > 100) { x *= 100 / s; y *= 100 / s }; change(now.copy(hue = ((Math.toDegrees(atan2(-y, x).toDouble()) + 360) % 360).toFloat(), sat = min(100f, s))) } }) {
        val r = size.minDimension / 2; val hues = (0..12).map { Color.hsv((360 - it * 30f) % 360, .75f, .85f) }; drawCircle(Brush.sweepGradient(hues), r); drawCircle(Brush.radialGradient(listOf(Color(0xFF3A3A3A), Color(0x003A3A3A)), radius = r * 1.05f), r); drawCircle(line, r, style = Stroke(1.dp.toPx())); val a = Math.toRadians(t.hue.toDouble()); val p = center + Offset((cos(a) * t.sat / 100 * r).toFloat(), (-sin(a) * t.sat / 100 * r).toFloat()); drawCircle(Color.Black, 8.dp.toPx(), p); drawCircle(ink, 6.dp.toPx(), p) }
    Txt(label, Modifier.padding(top = 4.dp), style = Type.micro, color = Ark.muted)
}

@Composable
private fun CurvePanel(d: Develop, done: () -> Unit, change: (Develop) -> Unit) {
    var ch by remember { mutableIntStateOf(0) }; val now by rememberUpdatedState(d); fun get(x: Develop) = when (ch) { 1 -> x.curveR; 2 -> x.curveG; 3 -> x.curveB; else -> x.curve }
        fun put(p: List<Pt>) = change(when (ch) { 1 -> now.copy(curveR = p); 2 -> now.copy(curveG = p); 3 -> now.copy(curveB = p); else -> now.copy(curve = p) })
    val ink = Ark.text; val line = Ark.line; val col = listOf(ink, Color(0xFFFF6A5E), Color(0xFF57C765), Color(0xFF6E9BFF))[ch]
    Row(verticalAlignment = Alignment.CenterVertically) { Tabs(listOf(0 to "All", 1 to "Red", 2 to "Green", 3 to "Blue"), ch, Modifier.weight(1f)) { ch = it }; LinkBtn("Reset") { put(Develop.line); done() } }; val pts = get(d)
    Canvas(Modifier.fillMaxWidth().height(188.dp).systemGestureExclusion().padding(8.dp).semantics { contentDescription = "Curve" }.pointerInput(ch) { detectTapGestures(onDoubleTap = { o -> val p = get(now); val i = p.indices.minBy { hypot(p[it].x * size.width - o.x, (1 - p[it].y) * size.height - o.y) }; if (i > 0 && i < p.size - 1 && hypot(p[i].x * size.width - o.x, (1 - p[i].y) * size.height - o.y) < 40.dp.toPx()) { put(p - p[i]); done() } }) }
        .pointerInput(ch) { awaitEachGesture { val f = awaitFirstDown(); val W = size.width.toFloat(); val H = size.height.toFloat(); var p = get(now); var i = p.indices.minBy { hypot(p[it].x * W - f.position.x, (1 - p[it].y) * H - f.position.y) }; var moved = false; val fresh = hypot(p[i].x * W - f.position.x, (1 - p[i].y) * H - f.position.y) > 32.dp.toPx()
            while (true) { val e = awaitPointerEvent(); val c = e.changes.firstOrNull { it.id == f.id } ?: break; if (!c.pressed) break; if (!c.positionChanged()) continue; if (!moved && (c.position - f.position).getDistance() < viewConfiguration.touchSlop) continue
                if (!moved && fresh && p.size < 10) { val x = (f.position.x / W).coerceIn(.02f, .98f); p = (p + Pt(x, curveTable(p)[(x * 255).toInt()])).sortedBy { it.x }; i = p.indexOfFirst { it.x == x } }; moved = true; c.consume()
                val lo = if (i == 0) 0f else p[i - 1].x + .02f; val hi = if (i == p.size - 1) 1f else p[i + 1].x - .02f; p = p.toMutableList().apply { this[i] = Pt((c.position.x / W).coerceIn(lo, maxOf(lo, hi)), (1 - c.position.y / H).coerceIn(0f, 1f)) }; put(p) }
            if (moved) done() } }) {
        drawRect(line, style = Stroke(1f)); for (k in 1..3) { drawLine(line, Offset(size.width * k / 4, 0f), Offset(size.width * k / 4, size.height)); drawLine(line, Offset(0f, size.height * k / 4), Offset(size.width, size.height * k / 4)) }; drawLine(line, Offset(0f, size.height), Offset(size.width, 0f))
        val t = curveTable(pts, 128); val p = Path(); t.forEachIndexed { i, v -> val x = i / 127f * size.width; val y = (1 - v) * size.height; if (i == 0) p.moveTo(x, y) else p.lineTo(x, y) }; drawPath(p, col, style = Stroke(2.dp.toPx())); pts.forEach { drawCircle(Color.Black, 8.dp.toPx(), Offset(it.x * size.width, (1 - it.y) * size.height)); drawCircle(col, 6.dp.toPx(), Offset(it.x * size.width, (1 - it.y) * size.height)) }
    }
    Txt("Drag the line to bend it. Double-tap a point to remove it.", style = Type.micro, color = Ark.muted)
}

@OptIn(ExperimentalFoundationApi::class)
@Composable
private fun LooksPanel(d: Develop, sample: Bitmap?, modifier: Modifier, done: () -> Unit, change: (Develop) -> Unit) {
    val nav = LocalNav.current; val start = remember { d }; var tick by remember { mutableIntStateOf(0) }; val mine = remember(tick) { MyLooks.all() }; val luts = remember(tick) { MyLooks.luts() }; var on by remember { mutableStateOf<Develop?>(null) }; var amount by remember { mutableFloatStateOf(100f) }; var name by remember { mutableStateOf(false) }; var drop by remember { mutableStateOf<String?>(null) }; var err by remember { mutableStateOf<String?>(null) }
    fun use(l: Develop, k: Float): Develop { val x = l.strength(k / 100); return if (l.isNeutral) start.copy(geometry = d.geometry, masks = d.masks).let { if (start == d) Develop(geometry = d.geometry, masks = d.masks) else it } else x.copy(geometry = d.geometry, masks = d.masks, lut = l.lut ?: start.lut, lutAmount = if (l.lut != null) x.lutAmount else start.lutAmount) }
    val small = remember(sample) { sample?.let { val k = 170f / min(it.width, it.height); Bitmap.createScaledBitmap(it, (it.width * k).toInt().coerceAtLeast(1), (it.height * k).toInt().coerceAtLeast(1), true) } }
    Column(modifier.fillMaxWidth().verticalScroll(rememberScrollState()).padding(vertical = 8.dp)) {
        LazyRow(contentPadding = PaddingValues(horizontal = 20.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) { items(Looks.all.map { it.first to it.second } + mine.toList(), key = { it.first }) { (n, l) -> var b by remember(small) { mutableStateOf<ImageBitmap?>(null) }; LaunchedEffect(small, l) { small?.let { b = PhotoGpu.render(it, l).asImageBitmap() } }
            Column(Modifier.width(76.dp).combinedClickable(onLongClick = { if (n in mine) drop = n }) { on = l; amount = 100f; change(use(l, 100f)); done() }.semantics { contentDescription = "Look $n" }, horizontalAlignment = Alignment.CenterHorizontally) { Box(Modifier.size(76.dp).background(Ark.surface2).border(if (on == l) 2.dp else 0.dp, if (on == l) Ark.accent else Color.Transparent)) { b?.let { Image(it, null, Modifier.fillMaxSize().padding(if (on == l) 4.dp else 0.dp), contentScale = ContentScale.Crop) } }; Txt(n, Modifier.padding(top = 6.dp), style = Type.micro, color = if (on == l) Ark.text else Ark.muted, maxLines = 1) } } }
        Column(Modifier.padding(horizontal = 20.dp)) { on?.takeIf { !it.isNeutral }?.let { l -> Slide("Strength", amount, 0f..100f, origin = 100f, format = { "${it.toInt()} %" }, onDone = done) { amount = it; change(use(l, it)) } }
            Spacer(Modifier.height(8.dp)); Row(Modifier.horizontalScroll(rememberScrollState()), Arrangement.spacedBy(8.dp)) { Chip("Save as my look", false, enabled = !d.colourOnly.isNeutral) { name = true }; Chip("Copy settings", false, enabled = !d.colourOnly.isNeutral) { MyLooks.copied = d.colourOnly }; MyLooks.copied?.let { c -> Chip("Paste settings", false) { change(c.copy(geometry = d.geometry, masks = d.masks)); done() } }; Chip("Clear all", false, enabled = !d.colourOnly.isNeutral) { on = null; change(Develop(geometry = d.geometry, masks = d.masks)); done() } }
            Spacer(Modifier.height(16.dp)); Txt("LUT files", style = Type.heading); Spacer(Modifier.height(8.dp)); Row(Modifier.horizontalScroll(rememberScrollState()), Arrangement.spacedBy(8.dp)) { Chip("None", d.lut == null) { change(d.copy(lut = null)); done() }; luts.forEach { f -> Chip(f.nameWithoutExtension, d.lut == f.path) { change(d.copy(lut = f.path, lutAmount = 100f)); done() } }; Chip("Add .cube file", false) { nav.go(Screen.Pick("Pick a .cube file", setOf(Kind.OTHER), false) { x -> runCatching { MyLooks.addLut(x[0].file) }.onSuccess { tick++ ; change(d.copy(lut = it.path, lutAmount = 100f)); done() }.onFailure { err = Jobs.explain(it) } }) } }
            if (d.lut != null) Slide("LUT strength", d.lutAmount, 0f..100f, origin = 100f, format = { "${it.toInt()} %" }, onDone = done) { change(d.copy(lutAmount = it)) }; err?.let { Txt(it, style = Type.small, color = Ark.minus) } }
    }
    if (name) Ask("Save look", "Name", onClose = { name = false }) { MyLooks.put(it.trim(), d); tick++ }; drop?.let { n -> Confirm("Delete the look $n?", "Pictures you have already saved with it stay as they are.", "Delete", true, { drop = null }) { MyLooks.put(n, null); tick++ } }
}

/** Row of tools under an editor. */
@Composable
fun <T> ToolRow(items: List<Triple<T, ImageVector, String>>, on: T?, modifier: Modifier = Modifier, pick: (T) -> Unit) = Row(modifier.fillMaxWidth().horizontalScroll(rememberScrollState()).padding(horizontal = 4.dp)) {
    items.forEach { (v, i, t) -> val c = if (v == on) Ark.text else Ark.muted; val see = remember { BringIntoViewRequester() }; LaunchedEffect(v == on) { if (v == on) see.bringIntoView() }
        Column(Modifier.bringIntoViewRequester(see).width(74.dp).height(64.dp).clickable { pick(v) }.semantics(true) { contentDescription = t + if (v == on) ", selected" else "" }, Arrangement.Center, Alignment.CenterHorizontally) { Icn(i, null, tint = c); Spacer(Modifier.height(5.dp)); Txt(t, style = Type.micro, color = c, maxLines = 1); Spacer(Modifier.height(3.dp)); Box(Modifier.size(20.dp, 2.dp).background(if (v == on) Ark.accent else Color.Transparent)) } }
}
