package app.media.screens

import androidx.compose.foundation.*
import androidx.compose.foundation.gestures.*
import androidx.compose.foundation.layout.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import app.media.engine.*
import app.media.ui.*
import java.util.Locale
import kotlin.math.abs
import kotlin.math.min

/** Shape, rotation and straightening, for photos and video. */
@Composable
fun CropPanel(g: Geometry, w: Int, h: Int, ratio: Float, modifier: Modifier, pro: Boolean, setRatio: (Float) -> Unit, done: () -> Unit, set: (Geometry) -> Unit) = Column(modifier.verticalScroll(rememberScrollState()).padding(20.dp, 8.dp)) {
    val now by rememberUpdatedState(g); val (cw, ch) = g.canvas(w, h)
    fun shape(r: Float) { setRatio(r); if (r > 0) { val q = r * ch / cw; val x = min(1f, q); val y = x / q; set(g.copy(left = (1 - x) / 2, right = (1 + x) / 2, top = (1 - y) / 2, bottom = (1 + y) / 2)); done() } }
    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
        IconBtn(Ic.rotate, "Turn a quarter") { setRatio(if (ratio > 0) 1 / ratio else 0f); set(g.copy(turns = (g.turns + 1) % 4, left = 1 - g.bottom, right = 1 - g.top, top = g.left, bottom = g.right)); done() }
        IconBtn(Ic.flip, "Mirror") { set((if (g.turns % 2 == 0) g.copy(flipH = !g.flipH) else g.copy(flipV = !g.flipV)).copy(left = 1 - g.right, right = 1 - g.left, straighten = -g.straighten)); done() }
        Spacer(Modifier.weight(1f)); LinkBtn("Reset") { setRatio(0f); set(Geometry()); done() }
    }
    val o = cw.toFloat() / ch
    Row(Modifier.horizontalScroll(rememberScrollState()), Arrangement.spacedBy(8.dp)) { listOf(0f to "Free", o to "Original", 1f to "1:1", .8f to "4:5", 1.25f to "5:4", .75f to "3:4", 4f / 3 to "4:3", 2f / 3 to "2:3", 1.5f to "3:2", 9f / 16 to "9:16", 16f / 9 to "16:9").forEach { (r, t) -> Chip(t, abs(ratio - r) < .001f) { shape(r) } } }
    Slide("Straighten", g.straighten, -45f..45f, format = { String.format(Locale.US, "%.1f°", it) }, onDone = done) { set(now.copy(straighten = it)) }
    if (pro) { Slide("Vertical perspective", g.vertical, -60f..60f, onDone = done) { set(now.copy(vertical = it)) }; Slide("Horizontal perspective", g.horizontal, -60f..60f, onDone = done) { set(now.copy(horizontal = it)) } }
}

/** The crop frame, laid exactly over the uncropped picture. */
@Composable
fun CropFrame(g: Geometry, w: Int, h: Int, ratio: Float, modifier: Modifier, done: () -> Unit, set: (Geometry) -> Unit) { val now by rememberUpdatedState(g); val rat by rememberUpdatedState(ratio)
    Canvas(modifier.semantics { contentDescription = "Crop frame" }.pointerInput(w, h) { awaitEachGesture {
        val d = awaitFirstDown(); d.consume(); val g0 = now; val W = size.width.toFloat(); val H = size.height.toFloat(); val near = 40.dp.toPx(); val p0 = d.position
        val xs = listOf(g0.left * W, g0.right * W, g0.right * W, g0.left * W); val ys = listOf(g0.top * H, g0.top * H, g0.bottom * H, g0.bottom * H); val k = (0..3).minBy { (Offset(xs[it], ys[it]) - p0).getDistance() }
        val inX = p0.x in xs[0]..xs[1]; val inY = p0.y in ys[0]..ys[2]
        val grab = when { (Offset(xs[k], ys[k]) - p0).getDistance() < near -> k + 1; inY && abs(p0.x - xs[0]) < near -> 5; inX && abs(p0.y - ys[0]) < near -> 6; inY && abs(p0.x - xs[1]) < near -> 7; inX && abs(p0.y - ys[2]) < near -> 8; inX && inY -> 9; else -> 0 }
        while (true) { val c = awaitPointerEvent().changes.firstOrNull { it.id == d.id } ?: break; if (!c.pressed) break; c.consume(); if (grab == 0) continue
            val dx = (c.position.x - p0.x) / W; val dy = (c.position.y - p0.y) / H; var l = g0.left; var t = g0.top; var r = g0.right; var b = g0.bottom; val mn = .04f; val west = grab in listOf(1, 4, 5); val north = grab in listOf(1, 2, 6)
            if (grab == 9) { val x = dx.coerceIn(-l, 1 - r); val y = dy.coerceIn(-t, 1 - b); l += x; r += x; t += y; b += y } else {
                if (west) l = (l + dx).coerceIn(0f, r - mn); if (grab in listOf(2, 3, 7)) r = (r + dx).coerceIn(l + mn, 1f); if (north) t = (t + dy).coerceIn(0f, b - mn); if (grab in listOf(3, 4, 8)) b = (b + dy).coerceIn(t + mn, 1f)
                if (rat > 0) { val (cw, ch) = g0.canvas(w, h); val q = rat * ch / cw; var x = r - l; var y = b - t; if (grab == 6 || grab == 8) x = y * q else y = x / q; val s = min(1f, min((if (west) r else 1 - l) / x, (if (north) b else 1 - t) / y)); x *= s; y *= s; if (west) l = r - x else r = l + x; if (north) t = b - y else b = t + y } }
            set(now.copy(left = l, top = t, right = r, bottom = b)) }
        done() } }) {
        val a = Offset(g.left * size.width, g.top * size.height); val c = Offset(g.right * size.width, g.bottom * size.height); val shade = Color(0xB3000000); val s = Size(c.x - a.x, c.y - a.y)
        drawRect(shade, Offset.Zero, Size(size.width, a.y)); drawRect(shade, Offset(0f, c.y), Size(size.width, size.height - c.y)); drawRect(shade, Offset(0f, a.y), Size(a.x, s.height)); drawRect(shade, Offset(c.x, a.y), Size(size.width - c.x, s.height))
        for (i in 1..2) { drawLine(Color(0x66FFFFFF), Offset(a.x + s.width * i / 3, a.y), Offset(a.x + s.width * i / 3, c.y)); drawLine(Color(0x66FFFFFF), Offset(a.x, a.y + s.height * i / 3), Offset(c.x, a.y + s.height * i / 3)) }
        drawRect(Color.White, a, s, style = Stroke(1.dp.toPx())); val n = 20.dp.toPx(); val t = 3.dp.toPx()
        for ((x, sx) in listOf(a.x to 1, c.x to -1)) for ((y, sy) in listOf(a.y to 1, c.y to -1)) { drawLine(Color.White, Offset(x, y), Offset(x + n * sx, y), t, StrokeCap.Square); drawLine(Color.White, Offset(x, y), Offset(x, y + n * sy), t, StrokeCap.Square) }
    }
}
