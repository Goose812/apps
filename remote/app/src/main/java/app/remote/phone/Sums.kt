package app.remote.phone

import kotlin.math.*

/** The sums behind the drawings, without Android, so that they can be tested. Axes are Android's: x to the right, y to the top edge, z out of the screen. */
object Sums {
    /** Which way the top edge points, in degrees from magnetic north. [up] is the accelerometer at rest, [m] the magnetic field. Null when the two don't give a direction. */
    fun heading(up: FloatArray, m: FloatArray): Float? {
        val a = unit(up) ?: return null
        val e = unit(floatArrayOf(m[1] * a[2] - m[2] * a[1], m[2] * a[0] - m[0] * a[2], m[0] * a[1] - m[1] * a[0])) ?: return null // east
        return turn(deg(atan2(e[1], a[2] * e[0] - a[0] * e[2])))
    }
    fun turn(d: Float) = ((d % 360) + 360) % 360
    /** 0 is north, 1 northeast and so on to 7. */
    fun wind(d: Float) = (turn(d) / 45).roundToInt() % 8

    /** Degrees between the screen and lying flat, whichever side is up. */
    fun tilt(up: FloatArray): Float { val a = unit(up) ?: return 0f; return deg(acos(abs(a[2]).coerceAtMost(1f))) }
    /** Degrees between the nearest edge and level, for a phone standing up. */
    fun lean(x: Float, y: Float): Float { val d = turn(deg(atan2(x, y))) % 90; return if (d > 45) 90 - d else d }

    /** Turns the 3 by 3 matrix [r] by the speed [w] (radians a second) during [dt] seconds. */
    fun spin(r: FloatArray, w: FloatArray, dt: Float): FloatArray {
        val speed = sqrt(w[0] * w[0] + w[1] * w[1] + w[2] * w[2]); val t = speed * dt; if (t < 1e-7f) return r
        val x = w[0] / speed; val y = w[1] / speed; val z = w[2] / speed; val c = cos(t); val s = sin(t); val k = 1 - c
        val q = floatArrayOf(c + x * x * k, x * y * k - z * s, x * z * k + y * s, y * x * k + z * s, c + y * y * k, y * z * k - x * s, z * x * k - y * s, z * y * k + x * s, c + z * z * k)
        return FloatArray(9) { i -> val row = i / 3 * 3; val col = i % 3; r[row] * q[col] + r[row + 1] * q[3 + col] + r[row + 2] * q[6 + col] }
    }
    fun apply(r: FloatArray, x: Float, y: Float, z: Float) = FloatArray(3) { r[3 * it] * x + r[3 * it + 1] * y + r[3 * it + 2] * z }
    val still get() = floatArrayOf(1f, 0f, 0f, 0f, 1f, 0f, 0f, 0f, 1f)

    /** Metres above the place where the pressure was [start]. */
    fun climb(start: Float, now: Float) = 44330f * (1 - (now / start).pow(1 / 5.255f))
    /** 0 in the dark to 1 in full sun. Eyes work like this too: ten times the light is one step. */
    fun bright(lux: Float) = (log10(lux.coerceAtLeast(0f) + 1) / 5).coerceIn(0f, 1f)
    /** 1 to 4 bars for a signal in dBm. */
    fun bars(dbm: Int) = when { dbm >= -60 -> 4; dbm >= -72 -> 3; dbm >= -85 -> 2; else -> 1 }

    /** From the phone's own axes to the screen's, when the screen is turned ([rotation] as in Surface.ROTATION_90 and so on). */
    fun onScreen(x: Float, y: Float, rotation: Int) = when (rotation) { 1 -> -y to x; 2 -> -x to -y; 3 -> y to -x; else -> x to y }

    private fun deg(r: Float) = Math.toDegrees(r.toDouble()).toFloat()
    private fun unit(v: FloatArray): FloatArray? { val n = sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]); return if (n < .1f) null else floatArrayOf(v[0] / n, v[1] / n, v[2] / n) }
}
