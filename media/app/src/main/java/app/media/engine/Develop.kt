package app.media.engine

import kotlinx.serialization.Serializable
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.sin
import kotlin.math.tan

@Serializable data class Pt(val x: Float, val y: Float)
@Serializable data class Tone(val hue: Float = 0f, val sat: Float = 0f, val lum: Float = 0f)

@Serializable
data class Geometry(
    val turns: Int = 0, val flipH: Boolean = false, val flipV: Boolean = false, val straighten: Float = 0f, val vertical: Float = 0f, val horizontal: Float = 0f,
    val left: Float = 0f, val top: Float = 0f, val right: Float = 1f, val bottom: Float = 1f,
) {
    val isNeutral get() = this == Geometry()
    /** Size of the picture after quarter turns, before cropping. */
    fun canvas(w: Int, h: Int) = if (turns % 2 != 0) h to w else w to h
    fun output(w: Int, h: Int): Pair<Int, Int> { val (cw, ch) = canvas(w, h); return max(1, Math.round((right - left) * cw)) to max(1, Math.round((bottom - top) * ch)) }

    /**
     * Row-major 3x3 matrix from output position to source position, both 0..1 with y down.
     * The picture is enlarged just enough when straightened that no empty corner shows.
     */
    fun matrix(w: Int, h: Int): DoubleArray {
        val (cwI, chI) = canvas(w, h); val cw = cwI.toDouble(); val ch = chI.toDouble()
        val a = Math.toRadians(straighten.toDouble()); val c = cos(a); val s = sin(a)
        val zoom = max(c + abs(s) * ch / cw, c + abs(s) * cw / ch) * (1 + (abs(vertical) + abs(horizontal)) / 100.0 * .5)
        val m = Mat()
        m.then(right - left.toDouble(), 0.0, left.toDouble(), 0.0, bottom - top.toDouble(), top.toDouble())     // output -> canvas 0..1
        m.then(cw, 0.0, -cw / 2, 0.0, ch, -ch / 2)                                                             // -> pixels around the centre
        m.then(c / zoom, s / zoom, 0.0, -s / zoom, c / zoom, 0.0)
        m.then(1 / cw, 0.0, 0.0, 0.0, 1 / ch, 0.0)                                                             // -> -.5...5
        m.keystone(horizontal / 100.0 * .5, vertical / 100.0 * .5)
        if (flipH) m.then(-1.0, 0.0, 0.0, 0.0, 1.0, 0.0)
        if (flipV) m.then(1.0, 0.0, 0.0, 0.0, -1.0, 0.0)
        repeat(((turns % 4) + 4) % 4) { m.then(0.0, 1.0, 0.0, -1.0, 0.0, 0.0) }                                  // each turn clockwise
        m.then(1.0, 0.0, .5, 0.0, 1.0, .5)
        return m.v
    }

    private class Mat {
        var v = doubleArrayOf(1.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 1.0)
        fun mul(o: DoubleArray) { val r = DoubleArray(9); for (i in 0..2) for (j in 0..2) for (k in 0..2) r[i * 3 + j] += o[i * 3 + k] * v[k * 3 + j]; v = r }
        fun then(a: Double, b: Double, c: Double, d: Double, e: Double, f: Double) = mul(doubleArrayOf(a, b, c, d, e, f, 0.0, 0.0, 1.0))
        fun keystone(px: Double, py: Double) { if (px != 0.0 || py != 0.0) mul(doubleArrayOf(1.0, 0.0, 0.0, 0.0, 1.0, 0.0, px, py, 1.0)) }
    }

    companion object {
        fun map(m: DoubleArray, x: Float, y: Float): Pt { val w = m[6] * x + m[7] * y + m[8]; return Pt(((m[0] * x + m[1] * y + m[2]) / w).toFloat(), ((m[3] * x + m[4] * y + m[5]) / w).toFloat()) }
        fun invert(m: DoubleArray): DoubleArray {
            val (a, b, c, d, e) = m; val f = m[5]; val g = m[6]; val h = m[7]; val i = m[8]
            val det = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g)
            return doubleArrayOf(e * i - f * h, c * h - b * i, b * f - c * e, f * g - d * i, a * i - c * g, c * d - a * f, d * h - e * g, b * g - a * h, a * e - b * d).map { it / det }.toDoubleArray()
        }
    }
}

@Serializable data class Stroke(val points: List<Pt>, val size: Float, val soft: Float = .5f, val erase: Boolean = false)

/** A local adjustment. Positions are in the untouched picture (0..1), so cropping later does not move them. */
@Serializable
data class Mask(
    val kind: Kind, val x: Float = .5f, val y: Float = .5f, val x2: Float = .5f, val y2: Float = .75f, val rx: Float = .25f, val ry: Float = .25f,
    val feather: Float = .6f, val invert: Boolean = false, val strokes: List<Stroke> = emptyList(),
    val exposure: Float = 0f, val contrast: Float = 0f, val highlights: Float = 0f, val shadows: Float = 0f, val temp: Float = 0f, val saturation: Float = 0f, val clarity: Float = 0f,
) { enum class Kind { RADIAL, LINEAR, BRUSH } }

/** Every colour setting. The same settings and the same shader serve photos, video clips and adjustment layers. */
@Serializable
data class Develop(
    val exposure: Float = 0f, val contrast: Float = 0f, val highlights: Float = 0f, val shadows: Float = 0f, val whites: Float = 0f, val blacks: Float = 0f,
    val temp: Float = 0f, val tint: Float = 0f, val vibrance: Float = 0f, val saturation: Float = 0f,
    val texture: Float = 0f, val clarity: Float = 0f, val dehaze: Float = 0f, val sharpen: Float = 0f, val noise: Float = 0f,
    val vignette: Float = 0f, val grain: Float = 0f, val fade: Float = 0f, val mono: Boolean = false,
    val curve: List<Pt> = line, val curveR: List<Pt> = line, val curveG: List<Pt> = line, val curveB: List<Pt> = line,
    /** Hue, saturation, luminance for each of the eight colour bands. */
    val bands: List<Float> = noBands,
    val low: Tone = Tone(), val mid: Tone = Tone(), val high: Tone = Tone(), val balance: Float = 0f,
    val lut: String? = null, val lutAmount: Float = 100f,
    val masks: List<Mask> = emptyList(), val geometry: Geometry = Geometry(),
) {
    val isNeutral get() = this == Develop()
    val colourOnly get() = copy(geometry = Geometry(), masks = emptyList())
    val hasCurves get() = curve != line || curveR != line || curveG != line || curveB != line

    companion object {
        val line = listOf(Pt(0f, 0f), Pt(1f, 1f))
        val noBands = List(24) { 0f }
        val bandNames = listOf("Red", "Orange", "Yellow", "Green", "Aqua", "Blue", "Purple", "Magenta")
        val bandColours = listOf(0xFFE5484D, 0xFFF2853B, 0xFFE8C93A, 0xFF4CAF50, 0xFF2FB8B3, 0xFF3B73E8, 0xFF8A56D8, 0xFFD94C9E)
    }
}

/** Smooth curve through the points that never overshoots (monotone cubic), sampled in [n] steps. */
fun curveTable(points: List<Pt>, n: Int = 256): FloatArray {
    val p = points.sortedBy { it.x }; val k = p.size
    if (k == 0) return FloatArray(n) { it / (n - 1f) }
    if (k == 1) return FloatArray(n) { p[0].y }
    val dx = FloatArray(k - 1) { max(1e-4f, p[it + 1].x - p[it].x) }; val d = FloatArray(k - 1) { (p[it + 1].y - p[it].y) / dx[it] }
    val m = FloatArray(k) { i -> if (i == 0) d[0] else if (i == k - 1) d[k - 2] else if (d[i - 1] * d[i] <= 0) 0f else 3 * (dx[i - 1] + dx[i]) / ((2 * dx[i] + dx[i - 1]) / d[i - 1] + (dx[i] + 2 * dx[i - 1]) / d[i]) }
    var s = 0
    return FloatArray(n) { i ->
        val x = i / (n - 1f)
        if (x <= p[0].x) p[0].y else if (x >= p[k - 1].x) p[k - 1].y else {
            while (s < k - 2 && x > p[s + 1].x) s++
            val t = (x - p[s].x) / dx[s]; val t2 = t * t; val t3 = t2 * t
            ((2 * t3 - 3 * t2 + 1) * p[s].y + (t3 - 2 * t2 + t) * dx[s] * m[s] + (-2 * t3 + 3 * t2) * p[s + 1].y + (t3 - t2) * dx[s] * m[s + 1]).coerceIn(0f, 1f)
        }
    }
}

/** Reads a .cube file (3D). Returns the grid size and RGB triples, red changing fastest. */
fun parseCube(lines: Sequence<String>): Pair<Int, FloatArray> {
    var n = 0; var out = FloatArray(0); var i = 0; var lo = floatArrayOf(0f, 0f, 0f); var hi = floatArrayOf(1f, 1f, 1f)
    for (raw in lines) {
        val l = raw.trim(); if (l.isEmpty() || l[0] == '#') continue
        val t = l.split(Regex("\\s+"))
        when {
            t[0] == "LUT_3D_SIZE" -> { n = t[1].toInt(); if (n !in 2..129) throw Problem("Unsupported LUT size $n"); out = FloatArray(n * n * n * 3) }
            t[0] == "LUT_1D_SIZE" -> throw Problem("This is a 1D LUT. Only 3D .cube files work here.")
            t[0] == "DOMAIN_MIN" -> lo = FloatArray(3) { t[it + 1].toFloat() }
            t[0] == "DOMAIN_MAX" -> hi = FloatArray(3) { t[it + 1].toFloat() }
            l[0].isDigit() || l[0] == '-' || l[0] == '.' -> { if (n == 0 || i + 3 > out.size) throw Problem("This LUT file is damaged"); for (c in 0..2) out[i++] = t[c].toFloat() }
        }
    }
    if (n == 0 || i != out.size) throw Problem("This LUT file is incomplete")
    if (lo.any { it != 0f } || hi.any { it != 1f }) throw Problem("LUTs with a custom input range are not supported")
    return n to out
}

object Looks {
    private fun s(a: Float, b: Float) = listOf(Pt(0f, a), Pt(.25f, .25f - b), Pt(.75f, .75f + b), Pt(1f, 1f))
    val all: List<Pair<String, Develop>> = listOf(
        "Original" to Develop(),
        "Clear" to Develop(contrast = 14f, highlights = -20f, shadows = 18f, vibrance = 18f, clarity = 14f),
        "Nordic" to Develop(temp = -14f, contrast = 8f, saturation = -18f, highlights = -18f, shadows = 12f, low = Tone(220f, 14f), fade = 10f),
        "Dusk" to Develop(exposure = -.15f, temp = 10f, contrast = 14f, low = Tone(265f, 20f), high = Tone(32f, 18f), vibrance = 12f),
        "Amber" to Develop(temp = 22f, contrast = 8f, saturation = -6f, high = Tone(42f, 16f), curve = s(.03f, .02f)),
        "Teal" to Develop(contrast = 16f, low = Tone(195f, 26f), high = Tone(28f, 20f), vibrance = 8f),
        "Matte" to Develop(contrast = -10f, fade = 34f, saturation = -16f, shadows = 14f),
        "Vivid" to Develop(contrast = 18f, vibrance = 42f, clarity = 18f, dehaze = 8f),
        "Film" to Develop(curve = listOf(Pt(0f, .06f), Pt(.25f, .24f), Pt(.7f, .74f), Pt(1f, .96f)), low = Tone(170f, 10f), high = Tone(48f, 12f), grain = 24f, saturation = -10f),
        "Mono" to Develop(mono = true, contrast = 16f, clarity = 10f),
        "Noir" to Develop(mono = true, contrast = 46f, blacks = -22f, vignette = -34f, grain = 22f),
        "Silver" to Develop(mono = true, fade = 22f, contrast = -6f, highlights = 12f),
    )
}
