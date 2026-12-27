package app.remote

import app.remote.phone.Sums
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import kotlin.math.PI

class SumsTest {
    private val flat = floatArrayOf(0f, 0f, 9.81f)

    @Test fun compassLyingFlat() {
        // The field points north and down into the ground, as in Europe
        assertEquals(0f, Sums.heading(flat, floatArrayOf(0f, 20f, -45f))!!, .1f)
        assertEquals("north to the left means that the phone faces east", 90f, Sums.heading(flat, floatArrayOf(-20f, 0f, -45f))!!, .1f)
        assertEquals(180f, Sums.heading(flat, floatArrayOf(0f, -20f, -45f))!!, .1f)
        assertEquals(270f, Sums.heading(flat, floatArrayOf(20f, 0f, -45f))!!, .1f)
        assertNull("falling", Sums.heading(floatArrayOf(0f, 0f, 0f), floatArrayOf(0f, 20f, -45f)))
    }

    @Test fun compassHeldAtASlant() {
        // Facing north with the top edge lifted 30 degrees: the same place, seen in the phone's own axes
        val s = .5f; val c = .8660254f; val n = 20f; val u = -45f
        assertEquals(0f, Sums.turn(Sums.heading(floatArrayOf(0f, 9.81f * s, 9.81f * c), floatArrayOf(0f, n * c + u * s, -n * s + u * c))!! + 5) - 5, .1f)
    }

    @Test fun directions() { assertEquals(listOf(0, 0, 1, 2, 7, 0), listOf(0f, 22f, 23f, 90f, 315f, 359f).map(Sums::wind)) }

    @Test fun level() {
        assertEquals(0f, Sums.tilt(flat), .1f); assertEquals(0f, Sums.tilt(floatArrayOf(0f, 0f, -9.81f)), .1f); assertEquals(90f, Sums.tilt(floatArrayOf(0f, 9.81f, 0f)), .1f)
        assertEquals(0f, Sums.lean(0f, 9.81f), .1f); assertEquals(0f, Sums.lean(-9.81f, 0f), .1f); assertEquals(45f, Sums.lean(5f, 5f), .1f); assertEquals(5.7f, Sums.lean(-1f, 10f), .1f)
    }

    @Test fun aQuarterTurnInManySteps() {
        var r = Sums.still; repeat(100) { r = Sums.spin(r, floatArrayOf(0f, 0f, (PI / 2).toFloat()), .01f) }
        val top = Sums.apply(r, 0f, 1f, 0f) // counter-clockwise, seen from the front: the top edge ends up to the left
        assertEquals(-1f, top[0], .001f); assertEquals(0f, top[1], .001f); assertEquals(0f, top[2], .001f)
    }

    @Test fun height() { assertEquals(0f, Sums.climb(1013f, 1013f), .01f); assertEquals(8.3f, Sums.climb(1013.25f, 1012.25f), .1f); assertEquals(-8.3f, Sums.climb(1013.25f, 1014.25f), .1f) }

    @Test fun lightAndSignal() { assertEquals(0f, Sums.bright(0f), 0f); assertEquals(1f, Sums.bright(120000f), 0f); assertEquals(.4f, Sums.bright(99f), .01f); assertEquals(listOf(4, 3, 2, 1), listOf(-40, -70, -80, -99).map(Sums::bars)) }
}
