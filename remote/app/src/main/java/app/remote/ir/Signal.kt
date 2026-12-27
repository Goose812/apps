package app.remote.ir

/**
 * What the infrared diode does: [hz] is how fast it flickers while it is on, the arrays are microseconds on, off, on, off...
 * [press] is one press of a button. [hold] is sent again and again while the button is held down. Both end with a pause.
 */
class Signal(val hz: Int, val press: IntArray, val hold: IntArray = press)

/**
 * Turns a stored code into pulses. A code is "protocol:number" (see tools/pack.py, which made them from recordings), or
 * "raw:hz:on,off,on..." for a remote that follows no known protocol.
 *
 * [toggle]: RC5 and RC6 carry a bit that changes with every new press, so the TV can tell two presses from one long press.
 */
fun signal(code: String, toggle: Boolean = false): Signal {
    val (kind, v) = code.split(':', limit = 2)
    fun num() = v.toLong(16)
    return when (kind) {
        "nec" -> one(38_000, 108_000, space(num(), 32, 9000, 4500, 562, 562, 1687))
        "nec42" -> one(38_000, 108_000, space(num(), 42, 9000, 4500, 562, 562, 1687))
        "samsung" -> one(38_000, 108_000, space(num(), 32, 4500, 4500, 560, 560, 1690))
        "pioneer" -> one(40_000, 90_000, space(num(), 32, 8500, 4225, 500, 500, 1500), times = 2)
        "jvc" -> one(38_000, 60_000, space(num(), 16, 8400, 4200, 525, 525, 1575), times = 2)
        "kaseikyo" -> one(37_000, 130_000, space(num(), 48, 3456, 1728, 432, 432, 1296))
        "rca" -> { // 4 + 8 bits, then the same upside down, highest bit first
            val x = num(); val all = x shl 12 or (x.inv() and 0xFFF)
            one(38_000, 64_000, space(all.reversed(24), 24, 4000, 4000, 500, 1000, 2000), times = 2)
        }
        "sharp" -> { // The second frame has everything but the address upside down, and the TV compares them
            val a = sharp(num()); val b = sharp(num() xor 0x7FE0)
            Signal(38_000, a + b)
        }
        "sony12", "sony15", "sony20" -> one(40_000, 45_000, sony(num(), kind.drop(4).toInt()), times = 3) // A Sony TV wants to hear it three times
        "rc5" -> { val (a, c) = v.split('.').map { it.toInt() }; one(36_000, 114_000, rc5(a, c, toggle)) }
        "rc6" -> { val (a, c) = v.split('.').map { it.toInt() }; one(36_000, 107_000, rc6(a, c, toggle)) }
        "raw" -> {
            val (hz, t) = v.split(':'); val p = t.split(',').map { it.toInt() }
            Signal(hz.toInt(), (if (p.size % 2 == 0) p.dropLast(1) else p).toIntArray() + 40_000)
        }
        else -> throw IllegalArgumentException("Unknown protocol $kind")
    }
}

/** One frame, filled up with silence to [period], sent [times] times for a press. */
private fun one(hz: Int, period: Int, frame: IntArray, times: Int = 1): Signal {
    val f = frame + maxOf(period - frame.sum(), 8000)
    val press = IntArray(f.size * times) { f[it % f.size] }
    return Signal(hz, press, if (times == 3) press else f)
}

/** The length of the pause says 0 or 1. Lowest bit first, and a last pulse to close the last pause. */
private fun space(value: Long, bits: Int, on: Int, off: Int, pulse: Int, zero: Int, one: Int) = IntArray(3 + 2 * bits) { i ->
    when { i == 0 -> on; i == 1 -> off; i % 2 == 0 -> pulse; else -> if (value shr (i - 3) / 2 and 1L == 1L) one else zero }
}

private fun sharp(value: Long) = IntArray(32) { i -> if (i % 2 == 0) 320 else if (i == 31) 43_000 else if (value shr i / 2 and 1L == 1L) 1680 else 680 }

/** The length of the pulse says 0 or 1. */
private fun sony(value: Long, bits: Int) = IntArray(1 + 2 * bits) { i -> if (i == 0) 2400 else if (i % 2 == 1) 600 else if (value shr i / 2 - 1 and 1L == 1L) 1200 else 600 }

/** Each bit is half on and half off, and the order says 0 or 1. */
private class Halves(private val unit: Int) {
    private val t = mutableListOf<Int>(); private var on = false
    fun put(level: Boolean, units: Int = 1) {
        if (t.isEmpty() && !level) return // Silence before the first pulse is nothing
        if (t.isNotEmpty() && level == on) t[t.lastIndex] += unit * units else t += unit * units
        on = level
    }
    fun done() = (if (on) t else t.dropLast(1)).toIntArray()
}

private fun rc5(address: Int, command: Int, toggle: Boolean): IntArray {
    // 1, command bit 7 upside down, toggle, 5 bits of address, 6 bits of command
    val bits = 1 shl 13 or ((command shr 6 and 1 xor 1) shl 12) or ((if (toggle) 1 else 0) shl 11) or (address shl 6) or (command and 63)
    val h = Halves(889)
    for (i in 13 downTo 0) { val b = bits shr i and 1 == 1; h.put(!b); h.put(b) }
    return h.done()
}

private fun rc6(address: Int, command: Int, toggle: Boolean): IntArray {
    val h = Halves(444)
    h.put(true, 6); h.put(false, 2)
    fun bit(b: Boolean, units: Int = 1) { h.put(b, units); h.put(!b, units) }
    bit(true); repeat(3) { bit(false) } // Start, mode 0
    bit(toggle, 2)
    for (i in 15 downTo 0) bit((address shl 8 or command) shr i and 1 == 1)
    return h.done()
}

private fun Long.reversed(bits: Int): Long { var r = 0L; for (i in 0 until bits) if (this shr i and 1L == 1L) r = r or (1L shl bits - 1 - i); return r }
