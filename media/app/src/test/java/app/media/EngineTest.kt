package app.media

import app.media.engine.*
import org.junit.Assert.*
import org.junit.Test
import java.io.ByteArrayOutputStream
import java.io.File
import java.util.Random
import javax.crypto.AEADBadTagException

class EngineTest {
    // --- fitting under a size

    @Test fun planNeverExceedsTheLimit() {
        for (limit in listOf(1_000_000L, 10_000_000L, 20_000_000L, 100_000_000L)) for (sec in listOf(3L, 15L, 60L, 300L, 1200L)) for ((w, h) in listOf(3840 to 2160, 1080 to 1920, 1280 to 720, 640 to 360)) for (fps in listOf(24f, 30f, 60f)) {
            val p = Fit.video(limit, sec * 1000, w, h, fps, true, Codec.H264) ?: continue
            assertTrue("$limit $sec $w $p", p.bytes(sec * 1000) <= limit)
            assertTrue(p.width % 2 == 0 && p.height % 2 == 0 && p.width <= w + 1 && p.height <= h + 1)
        }
    }
    @Test fun shortClipKeepsItsResolution() { val p = Fit.video(20_000_000, 8_000, 1920, 1080, 30f, true, Codec.H264)!!; assertEquals(1080, p.shortSide) }
    @Test fun longClipDropsResolutionInsteadOfBreakingUp() { val p = Fit.video(20_000_000, 180_000, 3840, 2160, 60f, true, Codec.H264)!!; assertTrue(p.shortSide <= 540); assertTrue(p.videoBitrate / (p.width.toDouble() * p.height * p.fps) > .04) }
    @Test fun impossibleIsSaidSo() { assertNull(Fit.video(1_000_000, 3_600_000, 1920, 1080, 30f, true, Codec.H264)) }
    @Test fun doesNotInflate() { val p = Fit.video(1_000_000_000, 60_000, 1920, 1080, 30f, true, Codec.H264, 4_000_000)!!; assertTrue(p.videoBitrate <= 4_400_000) }
    @Test fun retryAsksForLess() { assertTrue(Fit.again(1.0, 100, 101) <= .95) }
    @Test fun splitStaysInside() { val s = Fit.split(18_000_000, listOf(500_000, 40_000_000, 9_000_000)); assertTrue(s.sum() <= 18_000_000); assertEquals(500_000, s[0]) }

    // --- vault

    private val key = ByteArray(32) { it.toByte() }
    private fun sealed(n: Int, id: String = "a"): Pair<File, ByteArray> { val d = ByteArray(n).also { Random(n.toLong()).nextBytes(it) }; val f = File.createTempFile("vault", ".bin"); f.deleteOnExit(); Sealed.write(d.inputStream(), n.toLong(), f, key, id); return f to d }

    @Test fun roundTripAtChunkEdges() { for (n in listOf(0, 1, Sealed.CHUNK - 1, Sealed.CHUNK, Sealed.CHUNK + 1, 3 * Sealed.CHUNK + 77)) { val (f, d) = sealed(n); Sealed.Reader(f, key, "a").use { assertArrayEquals(d, it.stream().readBytes()) } } }
    @Test fun randomAccess() { val (f, d) = sealed(400_000); val r = Random(1); Sealed.Reader(f, key, "a").use { s -> repeat(300) { val p = r.nextInt(400_000); val b = ByteArray(1 + r.nextInt(150_000)); val n = s.read(p.toLong(), b, 0, b.size); assertEquals(minOf(b.size, 400_000 - p), n); assertArrayEquals(d.copyOfRange(p, p + n), b.copyOf(n)) } } }
    @Test fun plainTextIsNotInTheFile() { val t = "very secret words ".repeat(5000).toByteArray(); val f = File.createTempFile("vault", ".bin"); Sealed.write(t.inputStream(), t.size.toLong(), f, key, "a"); assertFalse(String(f.readBytes(), Charsets.ISO_8859_1).contains("secret")) }
    @Test(expected = AEADBadTagException::class) fun wrongKeyFails() { val (f, _) = sealed(1000); Sealed.Reader(f, ByteArray(32), "a").use { it.stream().readBytes() } }
    @Test(expected = AEADBadTagException::class) fun otherIdFails() { val (f, _) = sealed(1000); Sealed.Reader(f, key, "b").use { it.stream().readBytes() } }
    @Test(expected = AEADBadTagException::class) fun changedByteFails() { val (f, _) = sealed(200_000); val b = f.readBytes(); b[90_000] = (b[90_000] + 1).toByte(); f.writeBytes(b); Sealed.Reader(f, key, "a").use { it.stream().readBytes() } }
    @Test(expected = AEADBadTagException::class) fun swappedChunksFail() { val (f, _) = sealed(3 * Sealed.CHUNK); val b = f.readBytes(); val c = Sealed.CHUNK + 28; val x = b.copyOfRange(16, 16 + c); System.arraycopy(b, 16 + c, b, 16, c); System.arraycopy(x, 0, b, 16 + c, c); f.writeBytes(b); Sealed.Reader(f, key, "a").use { it.stream().readBytes() } }
    @Test fun passwordWrap() { val s = Sealed.random(16); val k = Sealed.passwordKey("hunter".toCharArray(), s, 1000); val w = Sealed.wrap(k, key, "m"); assertArrayEquals(key, Sealed.unwrap(Sealed.passwordKey("hunter".toCharArray(), s, 1000), w, "m")); assertThrows(AEADBadTagException::class.java) { Sealed.unwrap(Sealed.passwordKey("Hunter".toCharArray(), s, 1000), w, "m") } }

    // --- geometry and curves

    private fun near(a: Pt, x: Float, y: Float) { assertEquals(x, a.x, 1e-4f); assertEquals(y, a.y, 1e-4f) }
    @Test fun neutralGeometryIsIdentity() { val m = Geometry().matrix(400, 300); near(Geometry.map(m, .2f, .9f), .2f, .9f) }
    @Test fun turnIsClockwise() { val m = Geometry(turns = 1).matrix(400, 300); near(Geometry.map(m, 1f, 0f), 0f, 0f); near(Geometry.map(m, 0f, 0f), 0f, 1f); assertEquals(300 to 400, Geometry(turns = 1).output(400, 300)) }
    @Test fun flips() { near(Geometry.map(Geometry(flipH = true).matrix(9, 7), .1f, .3f), .9f, .3f); near(Geometry.map(Geometry(flipV = true).matrix(9, 7), .1f, .3f), .1f, .7f) }
    @Test fun cropMapsCorners() { val m = Geometry(left = .25f, top = .5f, right = .75f, bottom = 1f).matrix(400, 300); near(Geometry.map(m, 0f, 0f), .25f, .5f); near(Geometry.map(m, 1f, 1f), .75f, 1f) }
    @Test fun straightenShowsNoEmptyCorners() { for (a in listOf(-45f, -10f, 3f, 30f)) for ((w, h) in listOf(400 to 300, 300 to 900)) for (t in 0..3) { val m = Geometry(straighten = a, turns = t).matrix(w, h); for (x in listOf(0f, 1f)) for (y in listOf(0f, 1f)) { val p = Geometry.map(m, x, y); assertTrue("$a $w $p", p.x in -1e-4f..1.0001f && p.y in -1e-4f..1.0001f) } } }
    @Test fun inverse() { val m = Geometry(straighten = 7f, turns = 1, vertical = 20f, left = .1f).matrix(400, 300); val p = Geometry.map(m, .3f, .6f); near(Geometry.map(Geometry.invert(m), p.x, p.y), .3f, .6f) }
    @Test fun curveIsMonotoneAndPassesThrough() { val c = curveTable(listOf(Pt(0f, 0f), Pt(.25f, .1f), Pt(.3f, .8f), Pt(1f, 1f)), 1001); for (i in 1..1000) assertTrue(c[i] >= c[i - 1] - 1e-6); assertEquals(.1f, c[250], 1e-3f); assertEquals(.8f, c[300], 1e-3f) }
    @Test fun straightCurve() { val c = curveTable(Develop.line); for (i in 0..255) assertEquals(i / 255f, c[i], 1e-5f) }
    @Test fun cube() { val s = "TITLE \"x\"\nLUT_3D_SIZE 2\n" + (0 until 8).joinToString("\n") { "${it and 1} ${it shr 1 and 1} ${it shr 2}" }; val (n, v) = parseCube(s.lineSequence()); assertEquals(2, n); assertEquals(1f, v[3], 0f) }

    // --- GIF, read back with the JDK's own decoder

    @Test fun gifDecodes() {
        val w = 97; val h = 61; val o = ByteArrayOutputStream(); val g = Gif(o, w, h); val frames = (0 until 5).map { f -> IntArray(w * h) { i -> val x = i % w; val y = i / w; if ((x - 10 - f * 12) * (x - 10 - f * 12) + (y - 30) * (y - 30) < 80) 0xFF2020 else ((x * 255 / w) shl 16) or ((y * 255 / h) shl 8) or 90 } }
        frames.forEach { g.frame(it, 100) }; g.close()
        val r = javax.imageio.ImageIO.getImageReadersByFormatName("gif").next(); r.input = javax.imageio.ImageIO.createImageInputStream(o.toByteArray().inputStream()); assertEquals(5, r.getNumImages(true))
        val canvas = java.awt.image.BufferedImage(w, h, java.awt.image.BufferedImage.TYPE_INT_ARGB)
        for (n in 0 until 5) { canvas.graphics.drawImage(r.read(n), 0, 0, null); var err = 0L
            for (i in 0 until w * h) { val a = canvas.getRGB(i % w, i / w); val b = frames[n][i]; for (s in listOf(0, 8, 16)) err += Math.abs((a shr s and 255) - (b shr s and 255)) }
            assertTrue("frame $n mean error ${err / (3.0 * w * h)}", err / (3.0 * w * h) < 7) }
    }
    @Test fun gifWithNoise() { val r = Random(4); val o = ByteArrayOutputStream(); val g = Gif(o, 200, 150); repeat(3) { g.frame(IntArray(30000) { r.nextInt(0xFFFFFF) }, 50) }; g.close(); val d = javax.imageio.ImageIO.getImageReadersByFormatName("gif").next(); d.input = javax.imageio.ImageIO.createImageInputStream(o.toByteArray().inputStream()); assertEquals(3, d.getNumImages(true)); d.read(2) }

    @Test fun boxesFitTheText() {
        val l = List(5) { TextLine("line", .1f, .1f + it * .02f, .7f, .116f + it * .02f, false, false) }
        snap(.2f, .127f, .5f, .127f, l).let { assertEquals(.12f, it.t, 1e-4f); assertEquals(.136f, it.b, 1e-4f); assertEquals(.2f, it.l, 0f) } // a straight swipe
        snap(.2f, .108f, .5f, .15f, l).let { assertEquals(.1f, it.t, 1e-4f); assertEquals(.156f, it.b, 1e-4f) } // half of the first and third line
        snap(.2f, .5f, .5f, .5f, l).let { assertEquals(.01f, it.b - it.t, 1e-4f) } // nothing there: still a thin box
        snap(.2f, .5f, .5f, .7f, l).let { assertEquals(.5f, it.t, 1e-4f); assertEquals(.7f, it.b, 1e-4f) }
    }
}
