package app.media.engine

import android.graphics.Bitmap
import android.graphics.BlendMode
import android.graphics.BlurMaskFilter
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PorterDuff
import android.graphics.PorterDuffXfermode
import android.graphics.RectF
import android.graphics.Typeface
import android.text.Layout
import android.text.StaticLayout
import android.text.TextPaint
import kotlinx.serialization.builtins.MapSerializer
import kotlinx.serialization.builtins.serializer
import kotlinx.serialization.json.Json
import java.io.File
import java.util.UUID
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.ln
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.math.sin
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue

enum class Mix(val label: String, val mode: BlendMode) {
    NORMAL("Normal", BlendMode.SRC_OVER), MULTIPLY("Multiply", BlendMode.MULTIPLY), SCREEN("Screen", BlendMode.SCREEN), OVERLAY("Overlay", BlendMode.OVERLAY), SOFT("Soft light", BlendMode.SOFT_LIGHT), HARD("Hard light", BlendMode.HARD_LIGHT),
    DARKEN("Darken", BlendMode.DARKEN), LIGHTEN("Lighten", BlendMode.LIGHTEN), DODGE("Colour dodge", BlendMode.COLOR_DODGE), BURN("Colour burn", BlendMode.COLOR_BURN), DIFFERENCE("Difference", BlendMode.DIFFERENCE), EXCLUSION("Exclusion", BlendMode.EXCLUSION),
    HUE("Hue", BlendMode.HUE), SATURATION("Saturation", BlendMode.SATURATION), COLOUR("Colour", BlendMode.COLOR), LUMINOSITY("Luminosity", BlendMode.LUMINOSITY)
}

data class Ink(val stroke: Stroke, val colour: Int)

/** One layer above the photo. Positions are fractions of the finished (cropped) picture; [x],[y] is the middle. */
data class Layer(
    val kind: Kind, val name: String, val id: String = UUID.randomUUID().toString().take(8), val visible: Boolean = true, val opacity: Float = 1f, val mix: Mix = Mix.NORMAL,
    /** Painted away. The layer itself is never changed, so it can be painted back. */
    val hide: List<Stroke> = emptyList(),
    val x: Float = .5f, val y: Float = .5f, /** Fraction of the picture's width (or of its longest side for text, as letter height). */ val w: Float = .5f, val h: Float = .5f, val angle: Float = 0f,
    val text: String = "", val colour: Int = Color.WHITE, val bold: Boolean = false, val serif: Boolean = false, val plate: Boolean = false, val shape: Shape = Shape.ARROW, val thick: Float = .008f,
    val bitmap: Bitmap? = null, val ink: List<Ink> = emptyList(), val develop: Develop = Develop(),
) {
    enum class Kind { TEXT, PICTURE, PAINT, ADJUST, SHAPE, BLUR }
    enum class Shape(val label: String) { ARROW("Arrow"), BOX("Box"), OVAL("Oval"), LINE("Line"), FILL("Filled box") }
    val placed get() = kind == Kind.TEXT || kind == Kind.PICTURE || kind == Kind.SHAPE || kind == Kind.BLUR
}

object Layers {
    private fun words(l: Layer, W: Int, H: Int): StaticLayout {
        val p = TextPaint(Paint.ANTI_ALIAS_FLAG).apply { color = l.colour; textSize = max(1f, l.w * max(W, H)); typeface = Typeface.create(if (l.serif) Typeface.SERIF else Typeface.SANS_SERIF, if (l.bold) 700 else 400, false) }
        val t = l.text.ifEmpty { " " }; val need = t.lines().maxOf { p.measureText(it) }.toInt() + 2
        return StaticLayout.Builder.obtain(t, 0, t.length, p, need).setAlignment(Layout.Alignment.ALIGN_CENTER).setIncludePad(false).build()
    }

    /** Width and height in pixels before turning. */
    fun size(l: Layer, W: Int, H: Int): Pair<Float, Float> = when (l.kind) {
        Layer.Kind.TEXT -> words(l, W, H).let { val pad = if (l.plate) l.w * max(W, H) * .7f else 0f; it.width + pad to it.height + pad * .7f }
        Layer.Kind.PICTURE -> (l.w * W).let { it to it * l.bitmap!!.height / l.bitmap.width }
        else -> abs(l.w) * W to abs(l.h) * H
    }

    /** Is this point (fractions of the picture) on the layer? */
    fun hit(l: Layer, px: Float, py: Float, W: Int, H: Int, slack: Float = 0f): Boolean { if (!l.placed) return false; val (w, h) = size(l, W, H); val a = -l.angle * PI / 180; val dx = (px - l.x) * W; val dy = (py - l.y) * H; val x = dx * cos(a) - dy * sin(a); val y = dx * sin(a) + dy * cos(a); return abs(x) <= w / 2 + slack && abs(y) <= h / 2 + slack }

    private fun content(c: Canvas, l: Layer, W: Int, H: Int) { when (l.kind) {
        Layer.Kind.PAINT -> l.ink.forEach { i -> val s = i.stroke; val r = max(.5f, s.size * max(W, H) / 2); val p = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeWidth = r * 2 * (1 - s.soft * .5f); strokeCap = Paint.Cap.ROUND; strokeJoin = Paint.Join.ROUND; color = i.colour; if (s.soft > .05f) maskFilter = BlurMaskFilter(max(.5f, r * s.soft * .6f), BlurMaskFilter.Blur.NORMAL); if (s.erase) xfermode = PorterDuffXfermode(PorterDuff.Mode.DST_OUT) }
            c.drawPath(Path().apply { s.points.forEachIndexed { k, q -> if (k == 0) moveTo(q.x * W, q.y * H) else lineTo(q.x * W, q.y * H) }; if (s.points.size == 1) lineTo(s.points[0].x * W + .1f, s.points[0].y * H) }, p) }
        else -> { val (w, h) = size(l, W, H); c.save(); c.translate(l.x * W, l.y * H); c.rotate(l.angle)
            when (l.kind) {
                Layer.Kind.TEXT -> { if (l.plate) c.drawRect(-w / 2, -h / 2, w / 2, h / 2, Paint().apply { color = if (Color.luminance(l.colour) > .4f) 0xD9000000.toInt() else 0xE6FFFFFF.toInt() }); val t = words(l, W, H); c.translate(-t.width / 2f, -t.height / 2f); t.draw(c) }
                Layer.Kind.PICTURE -> c.drawBitmap(l.bitmap!!, null, RectF(-w / 2, -h / 2, w / 2, h / 2), Paint(Paint.FILTER_BITMAP_FLAG or Paint.ANTI_ALIAS_FLAG))
                Layer.Kind.SHAPE -> { val t = l.thick * max(W, H); val p = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = l.colour; style = if (l.shape == Layer.Shape.FILL) Paint.Style.FILL else Paint.Style.STROKE; strokeWidth = t; strokeCap = Paint.Cap.ROUND; strokeJoin = Paint.Join.ROUND }; val x = l.w * W / 2; val y = l.h * H / 2
                    when (l.shape) { Layer.Shape.BOX, Layer.Shape.FILL -> c.drawRect(-w / 2, -h / 2, w / 2, h / 2, p); Layer.Shape.OVAL -> c.drawOval(-w / 2, -h / 2, w / 2, h / 2, p); Layer.Shape.LINE -> c.drawLine(-x, -y, x, y, p)
                        Layer.Shape.ARROW -> { val a = atan2(y, x); val n = min(t * 5, hypot(x, y)); c.drawPath(Path().apply { moveTo(-x, -y); lineTo(x, y); moveTo(x - n * cos(a - .5f), y - n * sin(a - .5f)); lineTo(x, y); lineTo(x - n * cos(a + .5f), y - n * sin(a + .5f)) }, p) } } }
                else -> {}
            }; c.restore() }
    } }

    /** Draws all layers over [base] at its size. Preview and export run the same code. */
    suspend fun compose(base: Bitmap, layers: List<Layer>): Bitmap {
        val on = layers.filter { it.visible && it.opacity > 0f && !(it.kind == Layer.Kind.ADJUST && it.develop.isNeutral) }; if (on.isEmpty()) return base
        val W = base.width; val H = base.height; val cur = base.copy(Bitmap.Config.ARGB_8888, true); val c = Canvas(cur)
        for (l in on) {
            val adj = if (l.kind == Layer.Kind.ADJUST) PhotoGpu.render(cur, l.develop.colourOnly) else null
            val bounds = if (l.placed) { val (w, h) = size(l, W, H); val r = hypot(w, h) / 2 + l.thick * max(W, H) * 5 + 4; RectF(l.x * W - r, l.y * H - r, l.x * W + r, l.y * H + r).apply { if (!intersect(0f, 0f, W.toFloat(), H.toFloat())) setEmpty() } } else RectF(0f, 0f, W.toFloat(), H.toFloat())
            if (bounds.isEmpty) continue
            val blurred = if (l.kind == Layer.Kind.BLUR) pixelate(cur, l, W, H) else null
            c.saveLayer(bounds, Paint().apply { alpha = (l.opacity * 255).roundToInt(); blendMode = l.mix.mode })
            if (adj != null) c.drawBitmap(adj, 0f, 0f, null) else if (blurred != null) { c.save(); c.translate(l.x * W, l.y * H); c.rotate(l.angle); val (w, h) = size(l, W, H); if (l.shape == Layer.Shape.OVAL) c.clipPath(Path().apply { addOval(-w / 2, -h / 2, w / 2, h / 2, Path.Direction.CW) }); c.drawBitmap(blurred, null, RectF(-w / 2, -h / 2, w / 2, h / 2), null); c.restore() } else content(c, l, W, H)
            if (l.hide.isNotEmpty()) { val k = min(1f, 1200f / max(W, H)); val m = DevelopGl.paintStrokes(l.hide, max(1, (W * k).toInt()), max(1, (H * k).toInt())); c.drawBitmap(m, null, RectF(0f, 0f, W.toFloat(), H.toFloat()), Paint(Paint.FILTER_BITMAP_FLAG).apply { xfermode = PorterDuffXfermode(PorterDuff.Mode.DST_OUT) }); m.recycle() }
            c.restore(); adj?.recycle()
        }
        cur.setHasAlpha(base.hasAlpha()); return cur
    }

    /** Coarse blocks holding only averages, so what was there cannot be read back. */
    private fun pixelate(b: Bitmap, l: Layer, W: Int, H: Int): Bitmap? {
        val (w, h) = size(l, W, H); if (w < 2 || h < 2) return null; val k = 10f / max(w, h); val nw = max(2, (w * k).roundToInt()); val nh = max(2, (h * k).roundToInt())
        val m = Matrix().apply { setTranslate(-l.x * W, -l.y * H); postRotate(-l.angle); postTranslate(w / 2, h / 2); postScale(nw * 8 / w, nh * 8 / h) }
        val mid = Bitmap.createBitmap(nw * 8, nh * 8, Bitmap.Config.ARGB_8888); Canvas(mid).drawBitmap(b, m, Paint(Paint.FILTER_BITMAP_FLAG)); val s = IntArray(nw * 8 * nh * 8); mid.getPixels(s, 0, nw * 8, 0, 0, nw * 8, nh * 8)
        val o = IntArray(nw * nh) { i -> var r = 0; var g = 0; var bl = 0; for (y in 0 until 8) for (x in 0 until 8) { val p = s[(i / nw * 8 + y) * nw * 8 + i % nw * 8 + x]; r += p shr 16 and 255; g += p shr 8 and 255; bl += p and 255 }; Color.rgb(r / 64, g / 64, bl / 64) }
        return Bitmap.createBitmap(o, nw, nh, Bitmap.Config.ARGB_8888)
    }

    /** Keeps layers on the same spot in the picture when the crop or rotation changes. */
    fun follow(layers: List<Layer>, from: Geometry, to: Geometry, w: Int, h: Int): List<Layer> {
        if (from == to || layers.isEmpty()) return layers
        val (aw, ah) = from.output(w, h); val (bw, bh) = to.output(w, h); val m = from.matrix(w, h); val inv = Geometry.invert(to.matrix(w, h)); fun go(x: Float, y: Float): Pt { val s = Geometry.map(m, x, y); return Geometry.map(inv, s.x, s.y) }
        val o = go(.5f, .5f); val e = go(.5f + 10f / aw, .5f); val dx = (e.x - o.x) * bw; val dy = (e.y - o.y) * bh; val k = hypot(dx, dy) / 10f; val turn = Math.toDegrees(atan2(dy, dx).toDouble()).toFloat(); val long = k * max(aw, ah) / max(bw, bh)
        fun s(l: List<Stroke>) = l.map { x -> x.copy(points = x.points.map { go(it.x, it.y) }, size = x.size * long) }
        return layers.map { l -> val c = go(l.x, l.y); l.copy(x = c.x, y = c.y, w = if (l.kind == Layer.Kind.TEXT) l.w * long else l.w * k * aw / bw, h = l.h * k * ah / bh, thick = l.thick * long, angle = l.angle + turn, hide = s(l.hide), ink = l.ink.map { it.copy(stroke = s(listOf(it.stroke))[0]) }) }
    }
}

/** A repaired spot. Everything is in fractions of the untouched photo. [dx],[dy] is where the good pixels come from. */
data class Heal(val points: List<Pt>, /** Diameter, as a fraction of the longest side. */ val size: Float, val dx: Float, val dy: Float, val clone: Boolean = false)

object Retouch {
    /** Looks around the spot for the place whose surroundings match best. */
    fun find(b: Bitmap, points: List<Pt>, size: Float): Pt {
        val k = min(1f, 1100f / max(b.width, b.height)); val s = if (k < 1) Bitmap.createScaledBitmap(b, max(1, (b.width * k).toInt()), max(1, (b.height * k).toInt()), true) else b; val w = s.width; val h = s.height; val px = IntArray(w * h); s.getPixels(px, 0, w, 0, 0, w, h)
        val r = max(2f, size * max(w, h) / 2); val pts = thin(points, 24).map { it.x * w to it.y * h }; fun near(x: Float, y: Float, d: Float) = pts.any { (a, c) -> hypot(a - x, c - y) < d }
        val ring = pts.flatMap { (x, y) -> (0 until 16).flatMap { a -> listOf(1.15f, 1.45f).map { q -> val t = a * PI.toFloat() / 8; x + cos(t) * r * q to y + sin(t) * r * q } } }.filter { (x, y) -> x >= 0 && y >= 0 && x < w && y < h && !near(x, y, r * 1.05f) }.let { l -> if (l.size > 260) l.filterIndexed { i, _ -> i % (l.size / 260 + 1) == 0 } else l }
        var best = Pt(r * 2.6f / w * if (pts[0].first < w / 2) 1 else -1, 0f); var score = Float.MAX_VALUE; val reach = pts.maxOf { (x, y) -> hypot(x - pts[0].first, y - pts[0].second) }
        for (q in listOf(2.1f, 2.6f, 3.3f, 4.2f, 5.5f, 7f)) for (a in 0 until 28) {
            val d = r * q + (if (q > 3) reach * .5f else 0f); val t = a * 2 * PI.toFloat() / 28; val dx = cos(t) * d; val dy = sin(t) * d
            if (pts.any { (x, y) -> x + dx < r || y + dy < r || x + dx >= w - r || y + dy >= h - r || near(x + dx, y + dy, r * 1.9f) }) continue
            var n = 0; val sum = FloatArray(3); var sq = 0f
            for ((x, y) in ring) { val sx = (x + dx).toInt(); val sy = (y + dy).toInt(); if (sx !in 0 until w || sy !in 0 until h) continue; val p = px[y.toInt() * w + x.toInt()]; val o = px[sy * w + sx]; n++; for (c in 0..2) { val e = ((p shr (16 - 8 * c) and 255) - (o shr (16 - 8 * c) and 255)).toFloat(); sum[c] += e; sq += e * e } }
            if (n < ring.size / 2 || n == 0) continue; val mean = sum.sumOf { (it / n * (it / n)).toDouble() }.toFloat(); val v = sq / n - mean + mean * .35f + q * 4
            if (v < score) { score = v; best = Pt(dx / w, dy / h) }
        }
        return best
    }
    private fun thin(p: List<Pt>, n: Int) = if (p.size <= n) p else List(n) { p[it * (p.size - 1) / (n - 1)] }

    /** Copies texture from the source and bends its colour to meet the edges, so light and shade carry on across the repair. */
    fun apply(b: Bitmap, heal: Heal) {
        val W = b.width; val H = b.height; val r = max(1.5f, heal.size * max(W, H) / 2); val mg = r * 1.45f + 3
        val x0 = (heal.points.minOf { it.x } * W - mg).toInt().coerceIn(0, W - 1); val y0 = (heal.points.minOf { it.y } * H - mg).toInt().coerceIn(0, H - 1); val x1 = (heal.points.maxOf { it.x } * W + mg).toInt().coerceIn(x0 + 1, W); val y1 = (heal.points.maxOf { it.y } * H + mg).toInt().coerceIn(y0 + 1, H); val w = x1 - x0; val h = y1 - y0
        val t = IntArray(w * h); b.getPixels(t, 0, w, x0, y0, w, h); val ox = (heal.dx * W).roundToInt(); val oy = (heal.dy * H).roundToInt()
        val src = IntArray(w * h); run { val sx = x0 + ox; val sy = y0 + oy; val a = max(0, sx); val c = min(W, sx + w); if (c > a) for (y in 0 until h) { val yy = (sy + y).coerceIn(0, H - 1); b.getPixels(src, y * w + a - sx, w, a, yy, c - a, 1); for (x in 0 until a - sx) src[y * w + x] = src[y * w + a - sx]; for (x in c - sx until w) src[y * w + x] = src[y * w + c - sx - 1] } else return }
        val mb = Bitmap.createBitmap(w, h, Bitmap.Config.ALPHA_8); Canvas(mb).drawPath(Path().apply { heal.points.forEachIndexed { i, p -> val x = p.x * W - x0; val y = p.y * H - y0; if (i == 0) moveTo(x, y) else lineTo(x, y) }; if (heal.points.size == 1) rLineTo(.1f, 0f) }, Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeWidth = r * 2 * .9f; strokeCap = Paint.Cap.ROUND; strokeJoin = Paint.Join.ROUND; maskFilter = BlurMaskFilter(max(.6f, r * .1f), BlurMaskFilter.Blur.NORMAL) })
        val row = mb.rowBytes; val mask = ByteArray(row * h); mb.copyPixelsToBuffer(java.nio.ByteBuffer.wrap(mask)); mb.recycle(); fun m(x: Int, y: Int) = mask[y * row + x].toInt() and 255
        val g = 56f / max(w, h); val gw = max(2, (w * min(1f, g)).roundToInt()); val gh = max(2, (h * min(1f, g)).roundToInt()); val d = Array(3) { FloatArray(gw * gh) }
        if (!heal.clone) {
            val n = IntArray(gw * gh); for (y in 0 until h) { val gy = y * gh / h; for (x in 0 until w) if (m(x, y) < 6) { val i = gy * gw + x * gw / w; n[i]++; val p = t[y * w + x]; val o = src[y * w + x]; for (c in 0..2) d[c][i] += ((p shr (16 - 8 * c) and 255) - (o shr (16 - 8 * c) and 255)).toFloat() } }
            val known = BooleanArray(gw * gh) { n[it] > 0 }; for (c in 0..2) { val a = d[c]; var s = 0f; var k = 0; for (i in a.indices) if (known[i]) { a[i] /= n[i]; s += a[i]; k++ }; val mean = if (k > 0) s / k else 0f; for (i in a.indices) if (!known[i]) a[i] = mean
                repeat(500) { for (y in 0 until gh) for (x in 0 until gw) { val i = y * gw + x; if (known[i]) continue; var v = 0f; var q = 0; if (x > 0) { v += a[i - 1]; q++ }; if (x < gw - 1) { v += a[i + 1]; q++ }; if (y > 0) { v += a[i - gw]; q++ }; if (y < gh - 1) { v += a[i + gw]; q++ }; a[i] += (v / q - a[i]) * 1.6f } } }
        }
        for (y in 0 until h) for (x in 0 until w) { val a = m(x, y); if (a == 0) continue; val i = y * w + x; val p = t[i]; val o = src[i]; var out = p and -0x1000000
            val fx = ((x + .5f) * gw / w - .5f).coerceIn(0f, gw - 1f); val fy = ((y + .5f) * gh / h - .5f).coerceIn(0f, gh - 1f); val ix = min(fx.toInt(), gw - 2); val iy = min(fy.toInt(), gh - 2); val ux = fx - ix; val uy = fy - iy
            for (c in 0..2) { val sh = 16 - 8 * c; val e = d[c]; val j = iy * gw + ix; val add = if (heal.clone) 0f else (e[j] * (1 - ux) + e[j + 1] * ux) * (1 - uy) + (e[j + gw] * (1 - ux) + e[j + gw + 1] * ux) * uy; val old = p shr sh and 255; val new = (o shr sh and 255) + add; out = out or ((old + (new - old) * a / 255f).roundToInt().coerceIn(0, 255) shl sh) }; t[i] = out }
        b.setPixels(t, 0, w, x0, y0, w, h)
    }
}

/** Settings worked out from the picture itself. No models, only its brightness spread and colour balance. */
object Auto {
    private fun luma(p: Int) = ((p shr 16 and 255) * .299f + (p shr 8 and 255) * .587f + (p and 255) * .114f) / 255
    fun light(b: Bitmap, d: Develop): Develop {
        val s = Bitmap.createScaledBitmap(b, 96, 96, true); val px = IntArray(96 * 96); s.getPixels(px, 0, 96, 0, 0, 96, 96); val l = px.map { luma(it) }.sorted(); fun q(f: Float) = l[(f * (l.size - 1)).toInt()]
        val mid = q(.5f).coerceAtLeast(.03f); val lo = q(.03f); val hi = q(.97f); val ev = (ln(.46f / mid) / ln(2f) * 1.1f).coerceIn(-1.2f, 1.6f) * .7f; val span = hi - lo
        return d.copy(exposure = (ev * 20).roundToInt() / 20f, contrast = ((.86f - span) * 60).coerceIn(-10f, 34f).roundToInt().toFloat(), highlights = if (hi > .93f || ev > .4f) -30f else -8f, shadows = if (lo < .08f) 26f else 10f, whites = ((.95f - hi) * 60).coerceIn(-10f, 25f).roundToInt().toFloat(), blacks = (-(lo - .04f) * 110).coerceIn(-25f, 10f).roundToInt().toFloat(), vibrance = 14f)
    }
    /** Finds the warmth and tint that make [colour] neutral grey. */
    fun white(colour: Int, d: Develop): Develop { fun lin(v: Int) = (v / 255f).let { if (it <= .04045f) it / 12.92f else Math.pow((it + .055) / 1.055, 2.4).toFloat() }
        val r = lin(colour shr 16 and 255); val g = lin(colour shr 8 and 255); val b = lin(colour and 255); var best = Float.MAX_VALUE; var bt = 0; var bi = 0
        for (t in -100..100 step 2) for (i in -100..100 step 2) { val x = r * (1 + .0032f * t + .001f * i); val y = g * (1 - .0016f * i); val z = b * (1 - .0038f * t + .001f * i); val m = (x + y + z) / 3 + 1e-5f; val e = (abs(x - m) + abs(y - m) + abs(z - m)) / m + (abs(t) + abs(i)) * 1e-5f; if (e < best) { best = e; bt = t; bi = i } }; return d.copy(temp = bt.toFloat(), tint = bi.toFloat()) }
    fun histogram(b: Bitmap): Array<FloatArray> { val step = max(1, max(b.width, b.height) / 220); val h = Array(4) { FloatArray(64) }; val row = IntArray(b.width); for (y in 0 until b.height step step) { b.getPixels(row, 0, b.width, 0, y, b.width, 1); for (x in 0 until b.width step step) { val p = row[x]; h[0][(p shr 16 and 255) shr 2]++; h[1][(p shr 8 and 255) shr 2]++; h[2][(p and 255) shr 2]++; h[3][(luma(p) * 255).toInt() shr 2]++ } }; val m = h.maxOf { it.drop(1).dropLast(1).max() }.coerceAtLeast(1f); h.forEach { a -> for (i in a.indices) a[i] = min(1f, a[i] / m) }; return h }
}

/** Fades a look towards doing nothing. */
fun Develop.strength(k: Float): Develop { fun c(p: List<Pt>) = if (p == Develop.line) p else p.map { Pt(it.x, it.x + (it.y - it.x) * k) }
        fun t(x: Tone) = x.copy(sat = x.sat * k, lum = x.lum * k)
    return copy(exposure = exposure * k, contrast = contrast * k, highlights = highlights * k, shadows = shadows * k, whites = whites * k, blacks = blacks * k, temp = temp * k, tint = tint * k, vibrance = vibrance * k, saturation = saturation * k, texture = texture * k, clarity = clarity * k, dehaze = dehaze * k, sharpen = sharpen * k, noise = noise * k, vignette = vignette * k, grain = grain * k, fade = fade * k, curve = c(curve), curveR = c(curveR), curveG = c(curveG), curveB = c(curveB), bands = bands.map { it * k }, low = t(low), mid = t(mid), high = t(high), balance = balance * k, lutAmount = lutAmount * k) }

/** Looks the user has saved, and LUT files brought in from elsewhere. */
object MyLooks {
    private val f get() = File(app.media.App.ctx.filesDir, "looks.json"); private val json = Json { ignoreUnknownKeys = true }; private val ser = MapSerializer(String.serializer(), Develop.serializer())
    fun all(): Map<String, Develop> = runCatching { json.decodeFromString(ser, f.readText()) }.getOrDefault(emptyMap())
    fun put(name: String, d: Develop?) { val m = LinkedHashMap(all()); if (d == null) m.remove(name) else m[name] = d.colourOnly; val t = File(f.path + ".new"); t.writeText(json.encodeToString(ser, m)); t.renameTo(f) }
    private val dir get() = File(app.media.App.ctx.filesDir, "luts").apply { mkdirs() }
    fun luts(): List<File> = dir.listFiles().orEmpty().sortedBy { it.name.lowercase() }
    fun addLut(src: File): File { src.useLines { parseCube(it) }; val to = File(dir, src.name); src.copyTo(to, true); return to }
    /** The last copied settings, to paste on another photo or clip. */
    var copied: Develop? by androidx.compose.runtime.mutableStateOf<Develop?>(null)
}
