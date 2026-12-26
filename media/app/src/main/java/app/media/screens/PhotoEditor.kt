package app.media.screens

import android.graphics.Bitmap
import androidx.compose.foundation.*
import androidx.compose.foundation.gestures.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.*
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke as Line
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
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
import kotlinx.coroutines.flow.conflate
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin

private data class Work(val d: Develop = Develop(), val layers: List<Layer> = emptyList(), val heals: List<Heal> = emptyList())
private enum class Tool(val label: String, val icon: ImageVector, val simple: Boolean, val dev: Dev? = null) {
    LOOKS("Looks", Ic.magic, true, Dev.LOOKS), LIGHT("Light", Ic.sun, true, Dev.LIGHT), COLOUR("Colour", Ic.drop, true, Dev.COLOUR), CROP("Crop", Ic.crop, true), HEAL("Retouch", Ic.heal, true), DRAW("Mark up", Ic.brush, true), TEXT("Text", Ic.text, true), EFFECTS("Effects", Ic.eye, true, Dev.EFFECTS),
    LAYERS("Layers", Ic.layers, false), MASKS("Masks", Ic.mask, false), CURVE("Curves", Ic.curve, false, Dev.CURVE), MIX("Mixer", Ic.grid, false, Dev.MIX), WHEELS("Wheels", Ic.wheel, false, Dev.WHEELS), DETAIL("Detail", Ic.waves, false, Dev.DETAIL)
}
private enum class Draw(val label: String, val shape: Layer.Shape?) { PEN("Pen", null), ERASE("Eraser", null), BLUR("Hide", Layer.Shape.FILL), ARROW("Arrow", Layer.Shape.ARROW), BOX("Box", Layer.Shape.BOX), OVAL("Oval", Layer.Shape.OVAL), LINE("Line", Layer.Shape.LINE) }
private val paints = listOf(0xFFFFFFFF.toInt(), 0xFF000000.toInt(), 0xFFE5332A.toInt(), 0xFFFFC233.toInt(), 0xFF2FA84F.toInt(), 0xFF2F6BFF.toInt(), 0xFF8A4FD8.toInt(), 0xFFFF7AB0.toInt())

/** Holds the preview with repairs already painted in, so moving a slider does not repeat them. */
private class Healed(val src: Bitmap) { private var b: Bitmap? = null; private var done: List<Heal> = emptyList()
    fun get(h: List<Heal>): Bitmap { if (h.isEmpty()) { done = h; b = null; return src }; val keep = b != null && h.size >= done.size && h.subList(0, done.size) == done; val x = if (keep) b!! else src.copy(Bitmap.Config.ARGB_8888, true); (if (keep) h.drop(done.size) else h).forEach { Retouch.apply(x, it) }; b = x; done = h; return x } }

private suspend fun finish(item: Item, w: Work): Bitmap { var b = Images.decode(item); if (w.heals.isNotEmpty()) { val m = b.copy(Bitmap.Config.ARGB_8888, true); b.recycle(); b = m; w.heals.forEach { Retouch.apply(b, it) } }; val r = PhotoGpu.render(b, w.d); b.recycle(); val o = Layers.compose(r, w.layers); if (o !== r) r.recycle(); return o }

@Composable
fun PhotoEditor(item: Item) {
    val nav = LocalNav.current; val scope = rememberCoroutineScope(); var src by remember { mutableStateOf<Bitmap?>(null) }; var err by remember { mutableStateOf<String?>(null) }
    LaunchedEffect(Unit) { withContext(Dispatchers.IO) { runCatching { src = Images.decode(item, 2400) }.onFailure { err = Jobs.explain(it) } } }
    var st by remember { mutableStateOf(Work()) }; var kept by remember { mutableStateOf(Work()) }; val past = remember { mutableStateListOf<Work>() }; val future = remember { mutableStateListOf<Work>() }
    fun done() { if (st != kept) { past += kept; if (past.size > 80) past.removeAt(0); kept = st; future.clear() } }
    fun put(w: Work) { st = w; done() }
    var pro by remember { mutableStateOf(Prefs.advanced) }; var tool by remember { mutableStateOf(Tool.LIGHT) }; var shown by remember { mutableStateOf<ImageBitmap?>(null) }; var out by remember { mutableStateOf<Bitmap?>(null) }; var compare by remember { mutableStateOf(false) }; var busy by remember { mutableStateOf(false) }; var leave by remember { mutableStateOf(false) }; var saving by remember { mutableStateOf(false) }
    var sel by remember { mutableStateOf<String?>(null) }; var mask by remember { mutableIntStateOf(-1) }; var brush by remember { mutableFloatStateOf(46f) }; var soft by remember { mutableFloatStateOf(40f) }; var colour by remember { mutableIntStateOf(paints[2]) }; var draw by remember { mutableStateOf(Draw.PEN) }; var clone by remember { mutableStateOf(false) }; var from by remember { mutableStateOf<Pt?>(null) }; var white by remember { mutableStateOf(false) }; var hiding by remember { mutableIntStateOf(0) }; var lasso by remember { mutableStateOf(false) }; var erase by remember { mutableStateOf(false) }; var ratio by remember { mutableFloatStateOf(0f) }; var adj by remember { mutableStateOf<String?>(null) }; var typing by remember { mutableStateOf<Layer?>(null) }
    Guard(when { adj != null -> ({ adj = null; true }); st != Work() -> ({ leave = true; true }); else -> null })
    val s0 = src; if (s0 == null) { Column(Modifier.fillMaxSize().statusBarsPadding()) { TopBar(item.name, { nav.back(true) }); if (err != null) Empty("This picture did not open", err!!) else Bar(null) }; return }
    val healed = remember { Healed(s0) }; val cropping = tool == Tool.CROP
    LaunchedEffect(Unit) { snapshotFlow { listOf(st, tool == Tool.CROP, compare) }.conflate().collect { (w, c, cmp) -> w as Work; withContext(Dispatchers.Default) { runCatching {
        val g = w.d.geometry; val full = if (c as Boolean) g.copy(left = 0f, top = 0f, right = 1f, bottom = 1f) else g; val b = if (cmp as Boolean) PhotoGpu.render(s0, Develop(geometry = full), 2000) else { val r = PhotoGpu.render(healed.get(w.heals), w.d.copy(geometry = full), 2000); if (c) r else Layers.compose(r, w.layers) }; out = b; shown = b.asImageBitmap() }.onFailure { android.util.Log.e("Media", "preview", it) } } } }
    fun geo(g: Geometry) { st = st.copy(d = st.d.copy(geometry = g), layers = Layers.follow(st.layers, st.d.geometry, g, s0.width, s0.height)) }
    fun layer(l: Layer) { st = st.copy(layers = st.layers.map { if (it.id == l.id) l else it }) }
    fun add(l: Layer) { put(st.copy(layers = st.layers + l)); sel = l.id }
    fun masked(m: Mask) { if (mask in st.d.masks.indices) st = st.copy(d = st.d.copy(masks = st.d.masks.toMutableList().apply { this[mask] = m })) }
    val L = st.layers.firstOrNull { it.id == sel }

    var box by remember { mutableStateOf(IntSize.Zero) }; var zoom by remember { mutableFloatStateOf(1f) }; var pan by remember { mutableStateOf(Offset.Zero) }; val trail = remember { mutableStateListOf<Offset>() }; var drag by remember { mutableStateOf<Pair<Offset, Offset>?>(null) }; val dens = LocalDensity.current.density
    val g = st.d.geometry; val (ow, oh) = if (cropping) g.canvas(s0.width, s0.height) else g.output(s0.width, s0.height); val pad = if (cropping) 28 * dens else 0f; val fit = min((box.width - 2 * pad) / ow, (box.height - 2 * pad) / oh).coerceAtLeast(.0001f); val z = if (cropping) 1f else zoom; val bw = ow * fit * z; val bh = oh * fit * z; val org = Offset((box.width - bw) / 2 + if (cropping) 0f else pan.x, (box.height - bh) / 2 + if (cropping) 0f else pan.y)
    val cB by rememberUpdatedState(Size(bw, bh)); val cO by rememberUpdatedState(org); val cL by rememberUpdatedState(L); val cSt by rememberUpdatedState(st)
    fun toFrac(p: Offset) = Offset((p.x - cO.x) / cB.width, (p.y - cO.y) / cB.height)
    fun toSrc(f: Offset): Pt = Geometry.map(cSt.d.geometry.matrix(s0.width, s0.height), f.x, f.y)
    fun toOut(p: Pt): Offset = Geometry.map(Geometry.invert(cSt.d.geometry.matrix(s0.width, s0.height)), p.x, p.y).let { Offset(it.x, it.y) }
    /** Brush diameter on screen -> fraction of the longest side of the source picture. */
    fun srcSize(): Float { val a = toSrc(Offset(.5f, .5f)); val b = toSrc(Offset(.5f + brush * dens / cB.width, .5f)); return hypot((b.x - a.x) * s0.width, (b.y - a.y) * s0.height) / max(s0.width, s0.height) }
    fun outSize() = brush * dens / max(cB.width, cB.height)
    val healing = tool == Tool.HEAL; val picking = tool == Tool.LAYERS || tool == Tool.TEXT || tool == Tool.DRAW && L?.placed == true

    fun cut(points: List<Offset>) { busy = true; val w = st; scope.launch { val l = withContext(Dispatchers.Default) { runCatching {
        val b = finish(item, w.copy(layers = emptyList())); val W = b.width; val H = b.height; val x0 = (points.minOf { it.x } * W - 3).toInt().coerceIn(0, W - 2); val y0 = (points.minOf { it.y } * H - 3).toInt().coerceIn(0, H - 2); val x1 = (points.maxOf { it.x } * W + 3).toInt().coerceIn(x0 + 1, W); val y1 = (points.maxOf { it.y } * H + 3).toInt().coerceIn(y0 + 1, H)
        val r = Bitmap.createBitmap(x1 - x0, y1 - y0, Bitmap.Config.ARGB_8888); val c = android.graphics.Canvas(r); val p = android.graphics.Path().apply { points.forEachIndexed { i, q -> if (i == 0) moveTo(q.x * W - x0, q.y * H - y0) else lineTo(q.x * W - x0, q.y * H - y0) }; close() }
        c.drawPath(p, android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply { maskFilter = android.graphics.BlurMaskFilter(max(1f, W / 1500f), android.graphics.BlurMaskFilter.Blur.NORMAL) }); c.drawBitmap(b, -x0.toFloat(), -y0.toFloat(), android.graphics.Paint().apply { xfermode = android.graphics.PorterDuffXfermode(android.graphics.PorterDuff.Mode.SRC_IN) }); b.recycle()
        Layer(Layer.Kind.PICTURE, "Cut-out", x = (x0 + x1) / 2f / W, y = (y0 + y1) / 2f / H, w = (x1 - x0).toFloat() / W, bitmap = r) }.getOrNull() }; busy = false; if (l != null) add(l) } }

    Column(Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding()) {
        Row(Modifier.fillMaxWidth().height(56.dp).padding(horizontal = 4.dp), verticalAlignment = Alignment.CenterVertically) {
            IconBtn(Ic.close, "Close") { nav.back() }; IconBtn(Ic.undo, "Undo", enabled = past.isNotEmpty()) { future += kept; kept = past.removeAt(past.lastIndex); st = kept; mask = -1 }; IconBtn(Ic.redo, "Redo", enabled = future.isNotEmpty()) { past += kept; kept = future.removeAt(future.lastIndex); st = kept; mask = -1 }
            Box(Modifier.size(48.dp).pointerInput(Unit) { detectTapGestures(onPress = { compare = true; tryAwaitRelease(); compare = false }) }.semantics { contentDescription = "Hold to see the original" }, Alignment.Center) { Icn(Ic.eye, null, tint = if (st == Work()) Ark.inkFaint else Ark.ink) }
            Spacer(Modifier.weight(1f)); Chip("Advanced", pro, Modifier.padding(end = 8.dp)) { pro = !pro; Prefs.advanced = pro; if (!pro && !tool.simple) tool = Tool.LIGHT }; Pill("Save", Modifier.padding(end = 8.dp).height(40.dp), enabled = st != Work() && !busy) { saving = true }
        }
        Box(Modifier.weight(1f).fillMaxWidth().clipToBounds()) {
            Canvas(Modifier.fillMaxSize().onSizeChanged { box = it }.semantics { contentDescription = "Picture" }.pointerInput(tool, draw, clone, white, hiding, lasso, erase, mask, sel, ratio) {
                awaitEachGesture {
                    val d = awaitFirstDown(); val a = toFrac(d.position); var multi = false; var moved = false; val slop = viewConfiguration.touchSlop; val near = 30.dp.toPx(); fun px(f: Offset) = Offset(cO.x + f.x * cB.width, cO.y + f.y * cB.height)
                    val painting = !white && (tool == Tool.HEAL || tool == Tool.DRAW && draw.shape == null || tool == Tool.MASKS && cSt.d.masks.getOrNull(mask)?.kind == Mask.Kind.BRUSH || tool == Tool.LAYERS && (hiding != 0 || lasso)); val shaping = tool == Tool.DRAW && draw.shape != null
                    val l0 = cL; val g0 = cSt.d.geometry; val m0 = cSt.d.masks.getOrNull(mask); var grab = 0
                    if (cropping) { val r = listOf(Offset(g0.left, g0.top), Offset(g0.right, g0.top), Offset(g0.right, g0.bottom), Offset(g0.left, g0.bottom)); val k = r.indices.minBy { (px(r[it]) - d.position).getDistance() }; grab = if ((px(r[k]) - d.position).getDistance() < near * 1.3f) k + 1 else { val p1 = px(r[0]); val p2 = px(r[2]); val inX = d.position.x in p1.x..p2.x; val inY = d.position.y in p1.y..p2.y; when { inY && abs(d.position.x - p1.x) < near -> 5; inX && abs(d.position.y - p1.y) < near -> 6; inY && abs(d.position.x - p2.x) < near -> 7; inX && abs(d.position.y - p2.y) < near -> 8; inX && inY -> 9; else -> 0 } } }
                    else if (tool == Tool.MASKS && m0 != null && m0.kind != Mask.Kind.BRUSH) { val hs = if (m0.kind == Mask.Kind.RADIAL) listOf(Pt(m0.x + m0.rx, m0.y), Pt(m0.x, m0.y + m0.ry), Pt(m0.x, m0.y)) else listOf(Pt(m0.x2, m0.y2), Pt(m0.x, m0.y)); val k = hs.indices.minBy { (px(toOut(hs[it])) - d.position).getDistance() }; if ((px(toOut(hs[k])) - d.position).getDistance() < near * 1.4f) grab = if (m0.kind == Mask.Kind.RADIAL) k + 1 else k + 4 }
                    else if (picking && !painting && !shaping && l0?.placed == true) { val (w, h) = Layers.size(l0, cB.width.toInt(), cB.height.toInt()); val t = l0.angle * PI.toFloat() / 180; val c = px(Offset(l0.x, l0.y)); val hx = c + Offset(cos(t) * w / 2 - sin(t) * h / 2, sin(t) * w / 2 + cos(t) * h / 2); grab = if ((hx - d.position).getDistance() < near) 2 else if (Layers.hit(l0, a.x, a.y, cB.width.toInt(), cB.height.toInt(), 12.dp.toPx())) 1 else 0 }
                    if (painting) { trail.clear(); trail += a }; var last = d.position
                    while (true) { val e = awaitPointerEvent(); val down = e.changes.filter { it.pressed }; if (down.isEmpty()) break
                        if (down.size > 1 && !cropping) { trail.clear(); drag = null; val zz = e.calculateZoom(); val mv = e.calculatePan()
                            if (l0?.placed == true && picking && grab == 1) { val l = cL ?: break; val b = cB; layer(l.copy(w = l.w * zz, h = l.h * zz, angle = l.angle + e.calculateRotation(), x = l.x + mv.x / b.width, y = l.y + mv.y / b.height)); moved = true }
                            else { if (!multi && moved && !painting) { st = kept }; val m = e.calculateCentroid() - Offset(box.width / 2f, box.height / 2f); val nz = (zoom * zz).coerceIn(1f, 12f); pan = if (nz < 1.02f) Offset.Zero else (pan - m) * (nz / zoom) + m + mv; zoom = nz }
                            multi = true; e.changes.forEach { it.consume() }; continue }
                        if (multi) continue; val p = down[0].position; if ((p - d.position).getDistance() > slop) moved = true; val f = toFrac(p); down[0].consume(); if (!moved) continue
                        when {
                            white -> {}
                            painting -> if ((p - last).getDistance() > 2.dp.toPx()) { trail += f; last = p }
                            shaping -> drag = a to f
                            cropping -> { val dx = f.x - a.x; val dy = f.y - a.y; var (l, t, r, b) = listOf(g0.left, g0.top, g0.right, g0.bottom); val mn = .04f
                                when (grab) { 9 -> { val x = dx.coerceIn(-l, 1 - r); val y = dy.coerceIn(-t, 1 - b); l += x; r += x; t += y; b += y }; 0 -> {}
                                    else -> { if (grab in listOf(1, 4, 5)) l = (l + dx).coerceIn(0f, r - mn); if (grab in listOf(2, 3, 7)) r = (r + dx).coerceIn(l + mn, 1f); if (grab in listOf(1, 2, 6)) t = (t + dy).coerceIn(0f, b - mn); if (grab in listOf(3, 4, 8)) b = (b + dy).coerceIn(t + mn, 1f)
                                        if (ratio > 0) { val (cw, ch) = g0.canvas(s0.width, s0.height); val q = ratio * ch / cw // width / height in fractions
                                            var w = r - l; var h = b - t; if (grab == 6 || grab == 8) w = h * q else h = w / q; val mw = if (grab in listOf(1, 4, 5)) r else 1 - l; val mh = if (grab in listOf(1, 2, 6)) b else 1 - t; val k = min(1f, min(mw / w, mh / h)); w *= k; h *= k; if (grab in listOf(1, 4, 5)) l = r - w else r = l + w; if (grab in listOf(1, 2, 6)) t = b - h else b = t + h } } }
                                geo(g0.copy(left = l, top = t, right = r, bottom = b)) }
                            grab > 0 && tool == Tool.MASKS && m0 != null -> { val q = toSrc(f); masked(when (grab) { 1 -> m0.copy(rx = abs(q.x - m0.x).coerceAtLeast(.01f)); 2 -> m0.copy(ry = abs(q.y - m0.y).coerceAtLeast(.01f)); 3 -> m0.copy(x = q.x, y = q.y); 4 -> m0.copy(x2 = q.x, y2 = q.y); else -> m0.copy(x = q.x, y = q.y) }) }
                            grab == 1 && l0 != null -> layer(l0.copy(x = l0.x + f.x - a.x, y = l0.y + f.y - a.y))
                            grab == 2 && l0 != null -> { val c = px(Offset(l0.x, l0.y)); val v0 = d.position - c; val v1 = p - c; val k = (v1.getDistance() / v0.getDistance().coerceAtLeast(1f)).coerceAtLeast(.03f); var an = l0.angle + Math.toDegrees((atan2(v1.y, v1.x) - atan2(v0.y, v0.x)).toDouble()).toFloat(); val snap = Math.round(an / 90) * 90f; if (abs(an - snap) < 3) an = snap; layer(l0.copy(w = l0.w * k, h = l0.h * k, angle = an)) }
                            zoom > 1f -> pan += p - down[0].previousPosition
                        } }
                    val pts = trail.toList(); trail.clear(); val dg = drag; drag = null; if (multi) { done(); return@awaitEachGesture }
                    when {
                        white -> { val b = healed.get(cSt.heals); val q = toSrc(a); val x = (q.x * b.width).toInt(); val y = (q.y * b.height).toInt(); var r = 0; var gr = 0; var bl = 0; var n = 0; for (j in -3..3) for (i in -3..3) if (x + i in 0 until b.width && y + j in 0 until b.height) { val c = b.getPixel(x + i, y + j); r += c shr 16 and 255; gr += c shr 8 and 255; bl += c and 255; n++ }; if (n > 0) put(st.copy(d = Auto.white(android.graphics.Color.rgb(r / n, gr / n, bl / n), st.d))); white = false }
                        healing && pts.isNotEmpty() -> { val sp = pts.map { toSrc(it) }; if (clone && from == null) from = sp[0] else { val sz = srcSize(); busy = true; val w = cSt; scope.launch { withContext(Dispatchers.Default) { val o = if (clone) Pt(from!!.x - sp[0].x, from!!.y - sp[0].y) else Retouch.find(healed.get(w.heals), sp, sz); val h = Heal(sp, sz, o.x, o.y, clone); withContext(Dispatchers.Main) { if (clone) from = null; put(st.copy(heals = st.heals + h)) } }; busy = false } } }
                        tool == Tool.LAYERS && lasso -> { lasso = false; if (pts.size > 8) cut(pts) }
                        tool == Tool.LAYERS && hiding != 0 && l0 != null && pts.isNotEmpty() -> { layer(l0.copy(hide = l0.hide + Stroke(pts.map { Pt(it.x, it.y) }, outSize(), soft / 100, hiding == 2))); done() }
                        tool == Tool.MASKS && painting && m0 != null -> { masked(m0.copy(strokes = m0.strokes + Stroke(pts.map { toSrc(it) }, srcSize(), soft / 100, erase))); done() }
                        tool == Tool.DRAW && draw.shape == null -> { val ink = Ink(Stroke(pts.map { Pt(it.x, it.y) }, outSize() * .35f, soft / 100 * .6f, draw == Draw.ERASE), colour); val t = cSt.layers.firstOrNull { it.id == sel && it.kind == Layer.Kind.PAINT } ?: cSt.layers.lastOrNull { it.kind == Layer.Kind.PAINT }; if (t != null) { layer(t.copy(ink = t.ink + ink)); done(); sel = t.id } else if (draw == Draw.PEN) add(Layer(Layer.Kind.PAINT, "Drawing", ink = listOf(ink))) }
                        shaping && dg != null -> { val (p, q) = dg; val blur = draw == Draw.BLUR; add(Layer(if (blur) Layer.Kind.BLUR else Layer.Kind.SHAPE, if (blur) "Hidden area" else draw.label, x = (p.x + q.x) / 2, y = (p.y + q.y) / 2, w = q.x - p.x, h = q.y - p.y, shape = if (blur) Layer.Shape.FILL else draw.shape!!, colour = colour, thick = (outSize() * .22f).coerceAtLeast(.002f))) }
                        !moved && (tool == Tool.LAYERS || tool == Tool.TEXT || shaping) -> { val hit = cSt.layers.lastOrNull { it.visible && Layers.hit(it, a.x, a.y, cB.width.toInt(), cB.height.toInt(), 8.dp.toPx()) }; if (hit != null) { if (hit.id == sel && hit.kind == Layer.Kind.TEXT) typing = hit; sel = hit.id } else if (tool == Tool.TEXT) { typing = Layer(Layer.Kind.TEXT, "Text", x = a.x, y = a.y, w = .06f, colour = paints[0]) } else sel = null }
                        !moved && tool == Tool.MASKS && m0 == null -> {}
                        else -> done()
                    }
                } }) {
                val b = shown ?: return@Canvas
                withTransform({ translate(org.x, org.y); scale(bw / b.width, bh / b.height, Offset.Zero) }) { drawImage(b, filterQuality = FilterQuality.Medium) }
                fun P(f: Offset) = Offset(org.x + f.x * bw, org.y + f.y * bh)
                if (cropping) { val a = P(Offset(g.left, g.top)); val c = P(Offset(g.right, g.bottom)); val shade = Color(0xB3000000); drawRect(shade, org, Size(bw, a.y - org.y)); drawRect(shade, Offset(org.x, c.y), Size(bw, org.y + bh - c.y)); drawRect(shade, Offset(org.x, a.y), Size(a.x - org.x, c.y - a.y)); drawRect(shade, Offset(c.x, a.y), Size(org.x + bw - c.x, c.y - a.y)); val w = c.x - a.x; val h = c.y - a.y
                    for (i in 1..2) { drawLine(Color(0x66FFFFFF), Offset(a.x + w * i / 3, a.y), Offset(a.x + w * i / 3, c.y)); drawLine(Color(0x66FFFFFF), Offset(a.x, a.y + h * i / 3), Offset(c.x, a.y + h * i / 3)) }; drawRect(Color.White, a, Size(w, h), style = Line(1.dp.toPx())); val t = 3.dp.toPx(); val n = 20.dp.toPx()
                    for ((x, sx) in listOf(a.x to 1, c.x to -1)) for ((y, sy) in listOf(a.y to 1, c.y to -1)) { drawLine(Color.White, Offset(x, y), Offset(x + n * sx, y), t, StrokeCap.Square); drawLine(Color.White, Offset(x, y), Offset(x, y + n * sy), t, StrokeCap.Square) } }
                if (tool == Tool.MASKS) st.d.masks.forEachIndexed { i, m -> marks(m, i == mask) { P(toOut(it)) } }
                if (picking && !compare) L?.takeIf { it.placed && it.visible }?.let { l -> val (w, h) = Layers.size(l, bw.toInt().coerceAtLeast(1), bh.toInt().coerceAtLeast(1)); val c = P(Offset(l.x, l.y)); withTransform({ translate(c.x, c.y); rotate(l.angle, Offset.Zero) }) { drawRect(Color.Black, Offset(-w / 2, -h / 2), Size(w, h), style = Line(3.dp.toPx()), alpha = .35f); drawRect(Color.White, Offset(-w / 2, -h / 2), Size(w, h), style = Line(1.5.dp.toPx())); drawCircle(Color.Black, 9.dp.toPx(), Offset(w / 2, h / 2)); drawCircle(Color.White, 7.dp.toPx(), Offset(w / 2, h / 2)) } }
                if (trail.isNotEmpty()) { val p = Path().apply { trail.forEachIndexed { i, q -> P(q).let { if (i == 0) moveTo(it.x, it.y) else lineTo(it.x, it.y) } }; if (trail.size == 1) P(trail[0]).let { lineTo(it.x + .1f, it.y) } }
                    if (lasso) { drawPath(p, Color.Black, style = Line(3.dp.toPx())); drawPath(p, Color.White, style = Line(1.5.dp.toPx())) } else drawPath(p, when { tool == Tool.DRAW && draw == Draw.PEN -> Color(colour); healing -> Color(0x66FFFFFF); erase || draw == Draw.ERASE && tool == Tool.DRAW || hiding == 2 -> Color(0x5533CC66); else -> Color(0x55FF3B30) }, style = Line(if (tool == Tool.DRAW) brush * dens * .35f * (1 - soft / 100 * .3f) else brush * dens, cap = StrokeCap.Round, join = StrokeJoin.Round)) }
                drag?.let { (a, c) -> val p = P(a); val q = P(c); if (draw == Draw.ARROW || draw == Draw.LINE) drawLine(Color(colour), p, q, 3.dp.toPx()) else drawRect(if (draw == Draw.BLUR) Color(0x99888888) else Color(colour), Offset(min(p.x, q.x), min(p.y, q.y)), Size(abs(q.x - p.x), abs(q.y - p.y)), style = if (draw == Draw.BLUR) androidx.compose.ui.graphics.drawscope.Fill else Line(3.dp.toPx())) }
                if (healing && clone) from?.let { f -> val c = P(toOut(f)); drawCircle(Color.Black, brush * dens / 2 + 1.dp.toPx(), c, style = Line(3.dp.toPx())); drawCircle(Color.White, brush * dens / 2, c, style = Line(1.5.dp.toPx())) }
            }
            if (busy || shown == null) Bar(null, Modifier.align(Alignment.TopCenter)); if (pro && !cropping && tool.dev != null) out?.let { Histogram(it, Modifier.align(Alignment.TopEnd).padding(12.dp)) }
            val tip = when { compare -> "Original"; white -> "Tap something that should be grey or white"; lasso -> "Draw around what you want to cut out"; healing && clone && from == null -> "Tap where to copy from"; healing && clone -> "Now paint where it should go"; healing && st.heals.isEmpty() -> "Paint over what should disappear"; tool == Tool.TEXT && L?.kind != Layer.Kind.TEXT -> "Tap where the text should be"; hiding == 1 -> "Paint to hide parts of this layer"; hiding == 2 -> "Paint to bring parts back"; else -> null }; if (tip != null) Box(Modifier.align(Alignment.BottomCenter).padding(12.dp).clip(CircleShape).background(Color(0xCC000000)).padding(16.dp, 8.dp)) { Txt(tip, style = Type.small) }
        }
        Hair(); val panel = Modifier.fillMaxWidth().height(if (pro) 262.dp else 226.dp)
        val al = st.layers.firstOrNull { it.id == adj }
        if (al != null) { var part by remember { mutableStateOf(Dev.LIGHT) }; Column(panel) { Row(verticalAlignment = Alignment.CenterVertically) { IconBtn(Ic.back, "Back to layers") { adj = null }; Tabs(Dev.entries.map { it to it.label }, part, Modifier.weight(1f)) { part = it } }; DevelopPanel(al.develop, part, out, Modifier.weight(1f), done = ::done) { x -> st.layers.firstOrNull { it.id == adj }?.let { layer(it.copy(develop = x)) } } } }
        else when (tool) {
            Tool.CROP -> CropPanel(g, s0.width, s0.height, ratio, panel, pro, { ratio = it }, ::done) { geo(it) }
            Tool.HEAL -> Column(panel.padding(20.dp, 12.dp)) { Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) { Chip("Heal", !clone) { clone = false; from = null }; Chip("Clone", clone) { clone = true; from = null }; Chip("Remove last", false, enabled = st.heals.isNotEmpty()) { put(st.copy(heals = st.heals.dropLast(1))) } }; Slide("Brush size", brush, 10f..160f, origin = 46f) { brush = it }; Txt(if (clone) "Copies one place to another exactly as it is." else "Covers spots, wires and small objects with texture from nearby. For big objects, work in small pieces.", Modifier.padding(top = 8.dp), style = Type.small, color = Ark.inkSoft) }
            Tool.DRAW -> Column(panel.verticalScroll(rememberScrollState()).padding(20.dp, 12.dp)) { Row(Modifier.horizontalScroll(rememberScrollState()), Arrangement.spacedBy(8.dp)) { Draw.entries.forEach { x -> Chip(x.label, x == draw) { draw = x; if (L?.kind != Layer.Kind.PAINT) sel = null } } }; if (draw == Draw.BLUR) Txt("Drag over a face, number plate or address. It becomes coarse blocks that cannot be turned back.", Modifier.padding(vertical = 12.dp), style = Type.small, color = Ark.inkSoft) else { Spacer(Modifier.height(8.dp)); if (draw != Draw.ERASE) Swatches(paints, colour) { colour = it; if (L?.kind == Layer.Kind.SHAPE) { layer(L.copy(colour = it)); done() } }; Slide("Thickness", brush, 6f..160f, origin = 46f) { brush = it }; if (draw.shape == null) Slide("Softness", soft, 0f..100f, origin = 40f) { soft = it } }
                if (L != null && L.placed) LinkBtn("Delete", color = Ark.danger) { put(st.copy(layers = st.layers - L)); sel = null } }
            Tool.TEXT -> Column(panel.verticalScroll(rememberScrollState()).padding(20.dp, 12.dp)) { if (L?.kind == Layer.Kind.TEXT) TextPanel(L, { typing = L }, { put(st.copy(layers = st.layers - L)); sel = null }, ::done) { layer(it) } else Pill("Add text", Modifier.fillMaxWidth()) { typing = Layer(Layer.Kind.TEXT, "Text", w = .06f, colour = paints[0]) } }
            Tool.MASKS -> MaskPanel(st.d.masks, mask, brush, soft, erase, panel, { mask = it; erase = false }, { brush = it }, { soft = it }, { erase = it }, { l, i -> put(st.copy(d = st.d.copy(masks = l))); mask = i }, ::done) { masked(it) }
            Tool.LAYERS -> LayerPanel(st.layers, L, hiding, lasso, brush, soft, panel, { sel = it; hiding = 0 }, { hiding = it; lasso = false }, { lasso = it; hiding = 0 }, { brush = it }, { soft = it }, { put(st.copy(layers = it)) }, ::done, { layer(it) }, { adj = it }, { typing = it }) { k -> when (k) {
                Layer.Kind.TEXT -> typing = Layer(k, "Text", w = .06f, colour = paints[0]); Layer.Kind.PAINT -> { add(Layer(k, "Drawing")); tool = Tool.DRAW; draw = Draw.PEN }; Layer.Kind.ADJUST -> { val l = Layer(k, "Adjustment"); add(l); adj = l.id }
                Layer.Kind.PICTURE -> nav.go(Screen.Pick("Pick a picture", setOf(Kind.IMAGE), false) { x -> scope.launch { busy = true; val b = withContext(Dispatchers.IO) { runCatching { Images.decode(x[0], 3000) }.getOrNull() }; busy = false; if (b != null) add(Layer(k, x[0].name.substringBeforeLast('.'), w = min(.8f, .8f * oh / ow * b.width / b.height), bitmap = b)) } }); else -> {} } }
            else -> DevelopPanel(st.d, tool.dev!!, out, panel, onWhite = { white = true }, done = ::done) { st = st.copy(d = it) }
        }
        Hair(); ToolRow(Tool.entries.filter { pro || it.simple }.map { Triple(it, it.icon, it.label) }, tool) { tool = it; white = false; hiding = 0; lasso = false; adj = null; erase = false; if (it == Tool.CROP) { zoom = 1f; pan = Offset.Zero } }
    }
    typing?.let { t -> TypeText(t.text, { typing = null }) { x -> val old = st.layers.any { it.id == t.id }; val l = t.copy(text = x, name = x.lineSequence().first().take(24)); if (old) { layer(l); done() } else add(l); typing = null } }
    if (saving) SavePhoto(item, st, { saving = false }) { nav.back(true) }
    if (leave) Leave({ leave = false }, { saving = true }) { nav.back(true) }
}

@Composable
fun TypeText(start: String, close: () -> Unit, ok: (String) -> Unit) = androidx.compose.ui.window.Dialog(close) { var t by remember { mutableStateOf(start) }; Column(Modifier.fillMaxWidth().background(Ark.raised).padding(24.dp)) { Field(t, "Text", single = false) { t = it }; Spacer(Modifier.height(24.dp)); Pill("Done", Modifier.fillMaxWidth(), enabled = t.isNotBlank()) { ok(t) } } }

private fun DrawScope.marks(m: Mask, on: Boolean, at: (Pt) -> Offset) { val c = if (on) Color.White else Color(0x80FFFFFF); val dark = Color(0x66000000); val w = 1.5.dp.toPx(); fun dot(p: Offset) { drawCircle(Color.Black, 9.dp.toPx(), p); drawCircle(c, 7.dp.toPx(), p) }
    when (m.kind) {
        Mask.Kind.RADIAL -> { val p = Path().apply { for (i in 0..64) { val a = i / 64f * 2 * PI.toFloat(); at(Pt(m.x + cos(a) * m.rx, m.y + sin(a) * m.ry)).let { if (i == 0) moveTo(it.x, it.y) else lineTo(it.x, it.y) } } }; drawPath(p, dark, style = Line(w * 2)); drawPath(p, c, style = Line(w)); dot(at(Pt(m.x, m.y))); if (on) { dot(at(Pt(m.x + m.rx, m.y))); dot(at(Pt(m.x, m.y + m.ry))) } }
        Mask.Kind.LINEAR -> { val a = at(Pt(m.x, m.y)); val b = at(Pt(m.x2, m.y2)); val d = b - a; val n = Offset(-d.y, d.x) / d.getDistance().coerceAtLeast(1f) * size.maxDimension; drawLine(dark, a, b, w * 2); drawLine(c, a, b, w); drawLine(c, a - n, a + n, w); drawLine(c.copy(alpha = .5f), b - n, b + n, w); dot(a); dot(b) }
        Mask.Kind.BRUSH -> m.strokes.firstOrNull()?.points?.firstOrNull()?.let { dot(at(it)) }
    } }

@Composable
private fun Histogram(b: Bitmap, modifier: Modifier) { var h by remember { mutableStateOf<Array<FloatArray>?>(null) }; LaunchedEffect(b) { h = withContext(Dispatchers.Default) { runCatching { Auto.histogram(b) }.getOrNull() } }
    Canvas(modifier.size(112.dp, 56.dp).background(Color(0x99000000)).padding(4.dp).semantics { contentDescription = "Histogram" }) { h?.let { a -> listOf(Color(0xFFE5484D), Color(0xFF4CAF50), Color(0xFF3B73E8), Color(0xFFBBBBBB)).forEachIndexed { k, c -> val p = Path().apply { moveTo(0f, size.height); a[k].forEachIndexed { i, v -> lineTo(i / 63f * size.width, size.height * (1 - v)) }; lineTo(size.width, size.height); close() }; drawPath(p, c.copy(alpha = if (k == 3) .35f else .6f), blendMode = if (k == 3) BlendMode.SrcOver else BlendMode.Plus) } } } }

@Composable
private fun TextPanel(l: Layer, edit: () -> Unit, delete: () -> Unit, done: () -> Unit, set: (Layer) -> Unit) { val now by rememberUpdatedState(l); fun now2(x: Layer) { set(x); done() }
    Row(Modifier.horizontalScroll(rememberScrollState()), Arrangement.spacedBy(8.dp)) { Chip("Edit text", false, onClick = edit); Chip("Bold", l.bold) { now2(l.copy(bold = !l.bold)) }; Chip("Serif", l.serif) { now2(l.copy(serif = !l.serif)) }; Chip("Box behind", l.plate) { now2(l.copy(plate = !l.plate)) }; Chip("Delete", false, onClick = delete) }
    Spacer(Modifier.height(8.dp)); Swatches(paints, l.colour) { now2(l.copy(colour = it)) }; Slide("Size", l.w * 1000, 10f..400f, origin = 60f, onDone = done) { set(now.copy(w = it / 1000)) }; Slide("Turn", l.angle, -180f..180f, onDone = done) { set(now.copy(angle = it)) } }

@Composable
private fun MaskPanel(l: List<Mask>, on: Int, brush: Float, soft: Float, erase: Boolean, modifier: Modifier, pick: (Int) -> Unit, size: (Float) -> Unit, edge: (Float) -> Unit, rub: (Boolean) -> Unit, all: (List<Mask>, Int) -> Unit, done: () -> Unit, set: (Mask) -> Unit) = Column(modifier.verticalScroll(rememberScrollState()).padding(20.dp, 12.dp)) {
    val full = l.size >= 8; Row(Modifier.horizontalScroll(rememberScrollState()), Arrangement.spacedBy(8.dp)) { l.forEachIndexed { i, m -> Chip("${i + 1} ${when (m.kind) { Mask.Kind.RADIAL -> "Oval"; Mask.Kind.LINEAR -> "Gradient"; Mask.Kind.BRUSH -> "Brush" }}", i == on) { pick(i) } }
        Chip("+ Oval", false, enabled = !full) { all(l + Mask(Mask.Kind.RADIAL), l.size) }; Chip("+ Gradient", false, enabled = !full) { all(l + Mask(Mask.Kind.LINEAR, x = .5f, y = .1f, x2 = .5f, y2 = .5f), l.size) }; Chip("+ Brush", false, enabled = !full && l.count { it.kind == Mask.Kind.BRUSH } < 4) { all(l + Mask(Mask.Kind.BRUSH), l.size) } }
    val m = l.getOrNull(on); if (m == null) { Spacer(Modifier.height(16.dp)); Txt("A mask changes only part of the picture. Add an oval, a gradient, or paint one with your finger.", style = Type.small, color = Ark.inkSoft); return@Column }
    val now by rememberUpdatedState(m); Row(Modifier.padding(top = 8.dp), Arrangement.spacedBy(8.dp)) { Chip("Swap inside and outside", m.invert) { set(m.copy(invert = !m.invert)); done() }; Chip("Delete", false) { all(l.filterIndexed { i, _ -> i != on }, -1) } }
    if (m.kind == Mask.Kind.BRUSH) { Row(Modifier.padding(top = 8.dp), Arrangement.spacedBy(8.dp)) { Chip("Paint", !erase) { rub(false) }; Chip("Erase", erase) { rub(true) } }; Slide("Brush size", brush, 10f..160f, origin = 46f, onChange = size); Slide("Softness", soft, 0f..100f, origin = 40f, onChange = edge) }; if (m.kind == Mask.Kind.RADIAL) Slide("Soft edge", m.feather * 100, 0f..100f, origin = 60f, onDone = done) { set(now.copy(feather = it / 100)) }
    Slide("Exposure", m.exposure, -4f..4f, format = two, onDone = done) { set(now.copy(exposure = it)) }
    @Composable fun S(t: String, v: Float, f: Mask.(Float) -> Mask) = Slide(t, v, -100f..100f, onDone = done) { set(now.f(it)) }
    S("Contrast", m.contrast) { copy(contrast = it) }; S("Highlights", m.highlights) { copy(highlights = it) }; S("Shadows", m.shadows) { copy(shadows = it) }; S("Warmth", m.temp) { copy(temp = it) }; S("Saturation", m.saturation) { copy(saturation = it) }; S("Clarity", m.clarity) { copy(clarity = it) }
}

@Composable
private fun LayerPanel(l: List<Layer>, on: Layer?, hiding: Int, lasso: Boolean, brush: Float, soft: Float, modifier: Modifier, pick: (String?) -> Unit, hide: (Int) -> Unit, cut: (Boolean) -> Unit, size: (Float) -> Unit, edge: (Float) -> Unit, all: (List<Layer>) -> Unit, done: () -> Unit, set: (Layer) -> Unit, adjust: (String) -> Unit, type: (Layer) -> Unit, add: (Layer.Kind) -> Unit) = Column(modifier.verticalScroll(rememberScrollState()).padding(vertical = 12.dp)) {
    Row(Modifier.horizontalScroll(rememberScrollState()).padding(horizontal = 20.dp), Arrangement.spacedBy(8.dp)) { Chip("+ Text", false) { add(Layer.Kind.TEXT) }; Chip("+ Picture", false) { add(Layer.Kind.PICTURE) }; Chip("+ Drawing", false) { add(Layer.Kind.PAINT) }; Chip("+ Adjustment", false) { add(Layer.Kind.ADJUST) }; Chip("Cut out", lasso) { cut(!lasso) } }; Spacer(Modifier.height(8.dp))
    l.reversed().forEach { x -> val me = x.id == on?.id; Column(Modifier.fillMaxWidth().background(if (me) Ark.surface else Color.Transparent)) {
        Row(Modifier.fillMaxWidth().height(52.dp).clickable { pick(if (me) null else x.id) }.padding(start = 20.dp, end = 8.dp), verticalAlignment = Alignment.CenterVertically) { Icn(when (x.kind) { Layer.Kind.TEXT -> Ic.text; Layer.Kind.PICTURE -> Ic.photo; Layer.Kind.PAINT -> Ic.brush; Layer.Kind.ADJUST -> Ic.sun; Layer.Kind.SHAPE -> Ic.edit; Layer.Kind.BLUR -> Ic.redact }, null, size = 20.dp); Spacer(Modifier.width(14.dp)); Txt(x.name, Modifier.weight(1f), maxLines = 1, color = if (x.visible) Ark.ink else Ark.inkFaint); IconBtn(if (x.visible) Ic.eye else Ic.eyeOff, if (x.visible) "Hide layer" else "Show layer") { set(x.copy(visible = !x.visible)); done() } }
        if (me) Column(Modifier.padding(horizontal = 20.dp)) { val now by rememberUpdatedState(x); val i = l.indexOfFirst { it.id == x.id }
            Row(Modifier.horizontalScroll(rememberScrollState()), Arrangement.spacedBy(8.dp)) { if (x.kind == Layer.Kind.ADJUST) Chip("Adjust", false) { adjust(x.id) }; if (x.kind == Layer.Kind.TEXT) Chip("Edit text", false) { type(x) }; Chip("Up", false, enabled = i < l.size - 1) { all(l.toMutableList().apply { add(i + 1, removeAt(i)) }) }; Chip("Down", false, enabled = i > 0) { all(l.toMutableList().apply { add(i - 1, removeAt(i)) }) }; Chip("Copy", false) { all(l.toMutableList().apply { add(i + 1, x.copy(id = java.util.UUID.randomUUID().toString().take(8), x = x.x + if (x.placed) .04f else 0f, y = x.y + if (x.placed) .04f else 0f)) }) }; Chip("Hide parts", hiding == 1) { hide(if (hiding == 1) 0 else 1) }; if (x.hide.isNotEmpty()) Chip("Bring back", hiding == 2) { hide(if (hiding == 2) 0 else 2) }; Chip("Delete", false) { all(l - x); pick(null) } }
            if (hiding != 0) { Slide("Brush size", brush, 10f..160f, origin = 46f, onChange = size); Slide("Softness", soft, 0f..100f, origin = 40f, onChange = edge) }
            Slide("Opacity", x.opacity * 100, 0f..100f, origin = 100f, format = { "${it.toInt()} %" }, onDone = done) { set(now.copy(opacity = it / 100)) }; Txt("Blend", style = Type.small, color = Ark.inkSoft); Spacer(Modifier.height(4.dp)); Row(Modifier.horizontalScroll(rememberScrollState()).padding(bottom = 12.dp), Arrangement.spacedBy(8.dp)) { Mix.entries.forEach { m -> Chip(m.label, m == x.mix) { set(x.copy(mix = m)); done() } } } } }; Hair() }
    Row(Modifier.fillMaxWidth().height(52.dp).padding(horizontal = 20.dp), verticalAlignment = Alignment.CenterVertically) { Icn(Ic.photo, null, size = 20.dp); Spacer(Modifier.width(14.dp)); Txt("Photo"); Spacer(Modifier.weight(1f)); Txt("Always at the bottom", style = Type.micro, color = Ark.inkFaint) }
}

@Composable
private fun SavePhoto(item: Item, w: Work, close: () -> Unit, gone: () -> Unit) = Sheet("Save a copy", close) {
    var f by remember { mutableStateOf(ImageFormat.of(item.ext)) }; var q by remember { mutableFloatStateOf(93f) }; var side by remember { mutableIntStateOf(0) }; var loc by remember { mutableStateOf(true) }
    Txt("The original is not changed.", color = Ark.inkSoft); Spacer(Modifier.height(16.dp)); Choice("Format", ImageFormat.entries.filter { it.available }.map { it to it.label }, f) { f = it }; Spacer(Modifier.height(16.dp)); Choice("Longest side", listOf(0 to "Full size", 3840 to "3840", 2048 to "2048", 1080 to "1080"), side) { side = it }; Spacer(Modifier.height(8.dp)); if (f.lossy) Slide("Quality", q, 40f..100f, origin = 93f) { q = it }; Switch("Keep location", loc) { loc = it }; Spacer(Modifier.height(16.dp))
    Pill("Save", Modifier.fillMaxWidth()) { close(); Jobs.run("Saving photo") { var b = finish(item, w); if (side > 0 && max(b.width, b.height) > side) { val k = side.toFloat() / max(b.width, b.height); b = Images.scale(b, (b.width * k).toInt(), (b.height * k).toInt()) }; val t = App.work("e.${f.ext}"); Images.encode(b, f, q.toInt(), t, item.file, loc); listOf(Library.save(t, item.name.substringBeforeLast('.') + " edited." + f.ext)) }; gone() }
}
