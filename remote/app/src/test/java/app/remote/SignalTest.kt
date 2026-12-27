package app.remote

import app.remote.ir.*
import org.junit.Assert.*
import org.junit.Test
import java.io.File
import kotlin.math.abs

/** A wrong pulse can't be seen on the screen, so the signals are checked here, against recordings of real remotes and codes everyone knows. */
class SignalTest {
    private val codes = readCodes(File("src/main/assets/codes.txt").readLines().asSequence())

    /** Reads the pulses of one frame up to the long pause. */
    private fun frame(t: IntArray) = t.toList().let { l -> l.take(l.withIndex().first { (i, x) -> i % 2 == 1 && x > 6000 || i == l.lastIndex }.index.let { if (it == l.lastIndex && it % 2 == 0) it + 1 else it }) }

    /** Recorders are up to 0.25 ms late on an edge. The smallest difference that means something is 0.44 ms (RC6), so a wrong bit is still caught. */
    private fun alike(a: List<Int>, b: List<Int>) = a.size == b.size && a.zip(b).all { (x, y) -> abs(x - y) <= maxOf(x * .2, 280.0) }

    @Test fun matchesRecordingsOfRealRemotes() {
        val seen = mutableMapOf<String, Int>()
        for (l in File("src/test/resources/captures.txt").readLines().filter { it.isNotBlank() }) {
            val (code, pulses, where) = l.split('|'); val real = frame(pulses.split(',').map { it.toInt() }.toIntArray())
            val ours = listOf(false, true).map { signal(code, it).press }
            // Sharp sends two frames and a recording can begin with either
            val frames = ours.map { frame(it) } + if (code.startsWith("sharp")) listOf(ours[0].drop(32).dropLast(1)) else emptyList()
            assertTrue("$where: $code\nreal $real\nours ${frames[0]}", frames.any { alike(it, real) })
            seen.merge(code.substringBefore(':'), 1, Int::plus)
        }
        assertTrue("Every protocol should have recordings, but only $seen", seen.keys.containsAll(listOf("nec", "samsung", "sony12", "rc5", "rc6", "kaseikyo", "sharp", "rca", "jvc")))
    }

    /** Pause coded signals, read the way the well known lists write them: first bit highest. */
    private fun bits(code: String, n: Int): String = frame(signal(code).press).drop(2).chunked(2).take(n).joinToString("") { (_, off) -> if (off > 1000) "1" else "0" }.chunked(4).joinToString("") { it.toInt(2).toString(16).uppercase() }
    private fun code(brand: String, key: String) = codes.first { it.kind == Kind.TV && it.brand == brand && key in it.keys }.keys[key]!!

    /** The comparison above must notice a single wrong bit. */
    @Test fun aWrongBitIsNoticed() {
        for ((a, b) in listOf("rc6:0.12" to "rc6:0.13", "rc5:0.12" to "rc5:0.13", "sony12:95" to "sony12:94", "nec:F708FB04" to "nec:F708FB05", "rca:F2A" to "rca:F2B", "sharp:22C1" to "sharp:22C0", "kaseikyo:BD3D00802002" to "kaseikyo:BD3D00802003"))
            assertFalse(a, alike(frame(signal(a).press), frame(signal(b).press)))
    }

    @Test fun wellKnownCodes() {
        assertEquals("20DF10EF", bits(code("LG", "power"), 32))
        assertEquals("20DF40BF", bits(code("LG", "vol_up"), 32))
        assertEquals("E0E040BF", bits(code("Samsung", "power"), 32))
        assertEquals("E0E0E01F", bits(code("Samsung", "vol_up"), 32))
        assertEquals("40040100BCBD", bits(code("Panasonic", "power"), 48))
        assertEquals("400401000405", bits(code("Panasonic", "vol_up"), 48))
        assertEquals("02FD48B7", bits(code("Toshiba", "power"), 32))
    }

    /** Sony's 12 bits as in every table: power is A90. Short pulse 0, long pulse 1, three times, 45 ms apart, at 40 kHz. */
    @Test fun sony() {
        val s = signal(code("Sony", "power"))
        assertEquals(40_000, s.hz)
        assertEquals(listOf(2400, 600, 1200, 600, 600, 600, 1200, 600, 600, 600, 1200, 600, 600, 600, 600, 600, 1200, 600, 600, 600, 600, 600, 600, 600, 600), frame(s.press))
        assertEquals(3 * 26, s.press.size); assertEquals(135_000, s.press.sum())
        val table = mapOf("vol_up" to "490", "vol_down" to "C90", "mute" to "290", "ch_up" to "090", "ch_down" to "890", "1" to "010", "0" to "910", "input" to "A50")
        for ((k, hex) in table) assertEquals(k, hex, frame(signal(code("Sony", k)).press).drop(1).chunked(2).joinToString("") { (_, on) -> if (on > 900) "1" else "0" }.chunked(4).joinToString("") { it.toInt(2).toString(16).uppercase() })
    }

    /** From Philips' own description: RC5 address 0 command 12 is 11T00000001100, RC6 starts with 6 on, 2 off. */
    @Test fun philips() {
        assertEquals(26 * 889, frame(signal("rc5:0.12").press).sum()) // 14 bits, without the silence at both ends
        assertNotEquals(signal("rc5:0.12", false).press.toList(), signal("rc5:0.12", true).press.toList())
        val r = frame(signal("rc6:0.12").press)
        assertEquals(listOf(2664, 888, 444), r.take(3)); assertEquals(36_000, signal("rc6:0.12").hz)
    }

    /** Recordings from the Arduino-IRremote project (MIT), which has the address and command written next to them. */
    @Test fun measuredByOthers() {
        assertTrue(alike(frame(signal("rc5:17.54", false).press), listOf(950, 850, 1850, 1700, 1850, 850, 900, 850, 1000, 1700, 950, 850, 950, 800, 1850, 1750, 950, 850, 1850)))
        assertTrue(alike(frame(signal("rc5:17.118", true).press), listOf(1900, 1700, 950, 850, 1850, 800, 950, 800, 1000, 1700, 1000, 750, 950, 900, 1800, 1700, 1000, 800, 1850)))
        assertTrue(alike(frame(signal("rc6:241.118", false).press), listOf(2700, 850, 550, 800, 550, 350, 550, 350, 550, 800, 1400, 400, 550, 400, 550, 350, 550, 800, 550, 350, 500, 450, 1000, 750, 1000, 450, 500, 400, 500, 850, 950, 450, 550, 750, 550)))
    }

    /** The two most usual remotes for LED strips, as their codes are written everywhere. */
    @Test fun lamps() {
        fun lamp(n: String, key: String) = bits(codes.first { it.kind == Kind.LIGHT && it.brand == n }.keys.getValue(key), 32)
        for ((k, hex) in mapOf("power_on" to "00F7C03F", "power_off" to "00F740BF", "light_up" to "00F700FF", "light_down" to "00F7807F", "rgbFF2A1F" to "00F720DF", "rgb1FC93A" to "00F7A05F", "rgb2A5CFF" to "00F7609F", "rgbFFFFFF" to "00F7E01F", "xFlash" to "00F7D02F")) assertEquals(k, hex, lamp("24", k))
        for ((k, hex) in mapOf("power_on" to "00FF02FD", "power_off" to "00FF827D", "light_up" to "00FF3AC5", "light_down" to "00FFBA45", "rgbFF2A1F" to "00FF1AE5", "rgb1FC93A" to "00FF9A65", "rgb2A5CFF" to "00FFA25D", "rgbFFFFFF" to "00FF22DD")) assertEquals(k, hex, lamp("44", k))
        val tried = candidates(codes, Kind.LIGHT, null)
        assertEquals("24", tried.first().brand); assertEquals(tried.size, tried.map { it.signal }.distinct().size)
        // Every lamp can be found by trying them all, and no button is lost on the screen
        for (s in codes.filter { it.kind == Kind.LIGHT }) {
            assertTrue(s.brand, tried.any { s in lookalikes(codes, it) }); assertEquals("power_off", s.probe); assertTrue("power_on" in s.keys)
            val shown = setOf("power_on", "power_off", "steady", "candle", "white_on", "white_off") + listOf("light", "speed", "mode", "red", "green", "blue", "white").flatMap { listOf("${it}_up", "${it}_down") }
            for (k in s.keys.keys) assertTrue("${s.brand} $k", k in shown || k.startsWith("x") || rgb(k) != null)
        }
    }

    @Test fun coloursInOrder() {
        assertEquals(-1, hue(0xFFF1DC)); assertEquals(0, hue(0xFF0000)); assertEquals(120, hue(0x00FF00)); assertEquals(240, hue(0x0000FF)); assertEquals(300, hue(0xFF00FF)); assertNull(rgb("red"))
        assertEquals(listOf("rgbFF2A1F", "rgbFFE600", "rgb1FC93A", "rgb2A5CFF", "rgbFF4F9A", "rgbFFF1DC", "rgbFFFFFF", "rgbDDF8FF"), rainbow(listOf("rgbFFFFFF", "rgbDDF8FF", "rgbFFF1DC", "rgbFF4F9A", "rgb2A5CFF", "red", "rgb1FC93A", "rgbFFE600", "rgbFF2A1F")))
    }

    @Test fun everyPackedCodeCanBeSent() {
        assertTrue(codes.size > 100)
        for (s in codes) for ((k, c) in s.keys) for (t in listOf(signal(c).press, signal(c, true).hold)) {
            val name = "${s.brand} $k $c"
            assertEquals(name, 0, t.size % 2); assertTrue(name, t.all { it in 50..200_000 })
            assertTrue(name, t.sum() < 2_000_000); assertTrue(name, signal(c).hz in 30_000..60_000) // Android refuses more than 2 seconds
        }
        for (s in codes) assertTrue(s.brand, s.probe in s.keys)
    }

    @Test fun tryingEveryCodeTriesEachOnce() {
        val all = candidates(codes, Kind.TV, null)
        assertEquals(all.size, all.map { it.keys[it.probe] }.distinct().size)
        assertTrue(candidates(codes, Kind.TV, "Sony").first().keys["power"] == "sony12:95")
        assertTrue(all.any { it.keys["power"] == "sony12:95" })
    }
}
