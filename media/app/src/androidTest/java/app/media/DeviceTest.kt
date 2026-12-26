@file:androidx.annotation.OptIn(androidx.media3.common.util.UnstableApi::class)
package app.media

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Shader
import android.media.MediaMetadataRetriever
import android.os.ParcelFileDescriptor
import androidx.exifinterface.media.ExifInterface
import androidx.test.ext.junit.runners.AndroidJUnit4
import app.media.data.*
import app.media.engine.*
import kotlinx.coroutines.runBlocking
import org.junit.Assert.*
import org.junit.BeforeClass
import org.junit.Test
import org.junit.runner.RunWith
import java.io.File
import kotlin.math.abs
import kotlin.math.min
import kotlin.math.sin

@RunWith(AndroidJUnit4::class)
class DeviceTest {
    companion object {
        lateinit var dir: File; lateinit var clip: File; lateinit var wav: File
        fun picture(w: Int, h: Int, seed: Int = 0): Bitmap {
            val b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888); val c = Canvas(b); val p = Paint(Paint.ANTI_ALIAS_FLAG)
            p.shader = LinearGradient(0f, 0f, w.toFloat(), h.toFloat(), intArrayOf(0xFF103060.toInt(), 0xFFE0A060.toInt(), 0xFFF8F8F0.toInt()), null, Shader.TileMode.CLAMP); c.drawPaint(p); p.shader = null
            val r = java.util.Random(seed.toLong()); repeat(60) { p.color = Color.rgb(r.nextInt(256), r.nextInt(256), r.nextInt(256)); c.drawCircle(r.nextFloat() * w, r.nextFloat() * h, r.nextFloat() * w * .06f, p) }; b.setHasAlpha(false); return b
        }
        fun solid(c: Int, w: Int = 640, h: Int = 360) = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888).also { it.eraseColor(c); it.setHasAlpha(false) }
        fun save(b: Bitmap, n: String) = File(dir, n).also { f -> f.outputStream().use { b.compress(if (n.endsWith("png")) Bitmap.CompressFormat.PNG else Bitmap.CompressFormat.JPEG, 95, it) } }
        fun still(f: File, ms: Long, id: String = f.name) = Clip(id = id, path = f.path, still = true, sourceMs = ms, hasAudio = false, w = 640, h = 360)
        val job = Job("test")

        @BeforeClass @JvmStatic fun make() = runBlocking {
            dir = File(App.ctx.cacheDir, "t").apply { deleteRecursively(); mkdirs() }
            wav = File(dir, "tone.wav"); val n = 44100 * 8
            wav.outputStream().buffered().use { o -> val h = java.nio.ByteBuffer.allocate(44 + n * 2).order(java.nio.ByteOrder.LITTLE_ENDIAN); h.put("RIFF".toByteArray()).putInt(36 + n * 2).put("WAVEfmt ".toByteArray()).putInt(16).putShort(1).putShort(1).putInt(44100).putInt(88200).putShort(2).putShort(16).put("data".toByteArray()).putInt(n * 2); for (i in 0 until n) h.putShort((sin(i * .06) * 9000).toInt().toShort()); o.write(h.array()) }
            val a = save(picture(1280, 720, 1), "a.jpg"); val b = save(picture(1280, 720, 2), "b.jpg"); clip = File(dir, "clip.mp4")
            val p = Project(width = 1280, height = 720, clips = listOf(still(a, 3000).copy(develop = Develop(grain = 100f)), still(b, 3000).copy(develop = Develop(grain = 100f))), sounds = listOf(Sound(path = wav.path, sourceMs = 8000, startMs = 0)))
            Video.export(Timeline.compose(p), VideoOut(1280, 720, 30f, Codec.H264, 8_000_000), clip) {}; Unit
        }
    }
    private fun diff(a: Bitmap, b: Bitmap): Pair<Double, Int> { assertEquals(a.width to a.height, b.width to b.height); var s = 0L; var m = 0; for (y in 0 until a.height step 3) for (x in 0 until a.width step 3) { val p = a.getPixel(x, y); val q = b.getPixel(x, y); for (k in listOf(0, 8, 16)) { val d = abs((p shr k and 255) - (q shr k and 255)); s += d; m = maxOf(m, d) } }; return s / (3.0 * (a.width / 3) * (a.height / 3)) to m }
    private fun at(f: File, ms: Long) = MediaMetadataRetriever().use { it.setDataSource(f.path); it.getFrameAtTime(ms * 1000, MediaMetadataRetriever.OPTION_CLOSEST)!! }
    private fun near(c: Int, r: Int, g: Int, b: Int, tol: Int = 28) = assertTrue("got ${Color.red(c)},${Color.green(c)},${Color.blue(c)} wanted $r,$g,$b", abs(Color.red(c) - r) < tol && abs(Color.green(c) - g) < tol && abs(Color.blue(c) - b) < tol)

    // --- colour engine
    @Test fun neutralChangesNothing() = runBlocking { val b = picture(901, 603); val (_, m) = diff(b, PhotoGpu.render(b, Develop())); assertTrue("max $m", m <= 1) }
    @Test fun nearNeutralIsContinuous() = runBlocking { val b = picture(800, 600); for (d in listOf(Develop(vibrance = .1f), Develop(shadows = .1f), Develop(temp = .1f), Develop(contrast = .1f), Develop(exposure = .002f), Develop(curve = listOf(Pt(0f, 0f), Pt(.5f, .5f), Pt(1f, 1f))))) { val (_, m) = diff(b, PhotoGpu.render(b, d)); assertTrue("$d max $m", m <= 3) } }
    @Test fun slidersGoTheRightWay() = runBlocking {
        val b = picture(640, 480); fun mean(x: Bitmap, c: Int): Double { var s = 0L; var n = 0; for (y in 0 until x.height step 4) for (i in 0 until x.width step 4) { s += x.getPixel(i, y) shr c and 255; n++ }; return s.toDouble() / n }
        val r0 = mean(b, 16); val g0 = mean(b, 8); val b0 = mean(b, 0)
        assertTrue(mean(PhotoGpu.render(b, Develop(exposure = 1f)), 8) > g0 + 15); assertTrue(mean(PhotoGpu.render(b, Develop(shadows = 80f)), 8) > g0 + 3); assertTrue(mean(PhotoGpu.render(b, Develop(highlights = -80f)), 8) < g0 - 3)
        val w = PhotoGpu.render(b, Develop(temp = 60f)); assertTrue(mean(w, 16) - mean(w, 0) > r0 - b0 + 10); val m = PhotoGpu.render(b, Develop(mono = true)); val c = m.getPixel(300, 200); assertTrue(abs(Color.red(c) - Color.blue(c)) <= 2)
        assertTrue(mean(PhotoGpu.render(b, Develop(blacks = -80f)), 8) < g0); assertTrue(mean(PhotoGpu.render(b, Develop(whites = 80f)), 8) > g0)
    }
    @Test fun geometryIsExact() = runBlocking {
        val b = solid(Color.BLACK, 400, 200); Canvas(b).drawRect(0f, 0f, 100f, 50f, Paint().apply { color = Color.RED }) // red top left
        val t = PhotoGpu.render(b, Develop(geometry = Geometry(turns = 1))); assertEquals(200 to 400, t.width to t.height); near(t.getPixel(180, 40), 255, 0, 0); near(t.getPixel(20, 40), 0, 0, 0)
        near(PhotoGpu.render(b, Develop(geometry = Geometry(flipH = true))).getPixel(380, 20), 255, 0, 0); near(PhotoGpu.render(b, Develop(geometry = Geometry(flipV = true))).getPixel(20, 180), 255, 0, 0)
        val c = PhotoGpu.render(b, Develop(geometry = Geometry(right = .25f, bottom = .25f))); assertEquals(100 to 50, c.width to c.height); near(c.getPixel(95, 45), 255, 0, 0)
    }
    @Test fun stripsJoinWithoutSeams() = runBlocking { val b = picture(4000, 3000); val d = Develop(shadows = 40f, clarity = 40f, vignette = -40f, contrast = 20f); val full = PhotoGpu.render(b, d); val small = PhotoGpu.render(b, d, 1000); val s = Images.scale(full, 1000, 750); val (avg, _) = diff(small, s); assertTrue("avg $avg", avg < 3.0)
        for (y in 1 until full.height step 1) { val row = 6_000_000 / 4000; if (y % row == 0) { var e = 0; for (x in 0 until 4000 step 40) e += abs(Color.green(full.getPixel(x, y)) - Color.green(full.getPixel(x, y - 1))); assertTrue("seam at $y: $e", e / 100 < 12) } } }
    @Test fun masksStayLocal() = runBlocking {
        val b = solid(0xFF606060.toInt(), 600, 400); val r = PhotoGpu.render(b, Develop(masks = listOf(Mask(Mask.Kind.RADIAL, x = .25f, y = .5f, rx = .1f, ry = .15f, exposure = 1.5f)))); assertTrue(Color.red(r.getPixel(150, 200)) > 140); near(r.getPixel(500, 200), 0x60, 0x60, 0x60, 3)
        val s = PhotoGpu.render(b, Develop(masks = listOf(Mask(Mask.Kind.BRUSH, exposure = 1.5f, strokes = listOf(Stroke(listOf(Pt(.5f, .1f), Pt(.9f, .1f)), .06f)))))); assertTrue(Color.red(s.getPixel(420, 40)) > 140); near(s.getPixel(420, 360), 0x60, 0x60, 0x60, 3)
        val l = PhotoGpu.render(b, Develop(masks = listOf(Mask(Mask.Kind.LINEAR, x = .5f, y = .2f, x2 = .5f, y2 = .6f, exposure = 1.5f)))); assertTrue(Color.red(l.getPixel(300, 10)) > 140); near(l.getPixel(300, 390), 0x60, 0x60, 0x60, 3)
    }
    @Test fun lutIsApplied() = runBlocking { val f = File(dir, "swap.cube"); f.writeText("LUT_3D_SIZE 2\n" + (0 until 8).joinToString("\n") { "${it shr 2 and 1} ${it shr 1 and 1} ${it and 1}" }); near(PhotoGpu.render(solid(0xFFC04010.toInt()), Develop(lut = f.path)).getPixel(100, 100), 0x10, 0x40, 0xC0, 4) }

    // --- images
    @Test fun formats() { val b = picture(800, 600); for (f in ImageFormat.entries.filter { it.available }) { val o = File(dir, "x.${f.ext}"); Images.encode(b, f, 90, o); val (avg, _) = diff(b, Images.decode(o)); assertTrue("$f $avg", avg < 4) } }
    @Test fun fitJpg() { val b = picture(4000, 3000, 7); for (l in listOf(2_000_000L, 300_000L, 40_000L)) { val f = File(dir, "fit.jpg"); Images.fitJpg(b, l, f); assertTrue(f.length() in l / 6..l) } }
    @Test fun exposureIsRead() { val f = save(picture(64, 64), "ex.jpg"); ExifInterface(f).apply { setAttribute(ExifInterface.TAG_EXPOSURE_TIME, "0.004"); setAttribute(ExifInterface.TAG_F_NUMBER, "1.7"); setAttribute(ExifInterface.TAG_PHOTOGRAPHIC_SENSITIVITY, "64"); setAttribute(ExifInterface.TAG_FOCAL_LENGTH, "57/10"); saveAttributes() }
        assertEquals("1/250 s  f/1.7  ISO 64  5.7 mm", Images.facts(f).rows.first { it.first == "Exposure" }.second) }
    @Test fun locationIsRemoved() = runBlocking {
        val f = save(picture(800, 600), "gps.jpg"); ExifInterface(f).apply { setLatLong(64.75, 20.95); setAttribute(ExifInterface.TAG_MODEL, "Cam"); saveAttributes() }; assertNotNull(ExifInterface(f).latLong)
        val r = ShareFit.prepare(listOf(itemOf(f)), 20_000_000, false, true, job).single(); assertNull(ExifInterface(r.file).latLong); assertEquals("Cam", ExifInterface(r.file).getAttribute(ExifInterface.TAG_MODEL)); assertNotNull("original untouched", ExifInterface(f).latLong); Unit
    }

    // --- video
    @Test fun clipIsWhatWasAskedFor() { val v = Video.info(itemOf(clip)); assertEquals(1280 to 720, v.width to v.height); assertTrue("${v.durationMs}", abs(v.durationMs - 6000) < 150); assertTrue(v.audio); assertEquals("video/avc", v.codec) }
    @Test fun videoFitsUnderLimits() = runBlocking { val src = itemOf(clip); android.util.Log.i("MediaTest", "source ${clip.length()}"); for (l in listOf(2_000_000L, 700_000L)) { val (f, p) = Video.fit(src, l, job); android.util.Log.i("MediaTest", "limit $l got ${f.length()} plan $p"); assertTrue("${f.length()} > $l", f.length() <= l); assertTrue("wasteful: ${f.length()} of $l", f.length() > l * .45); assertTrue(abs(Video.info(itemOf(f)).durationMs - 6000) < 200) } }
    @Test fun plainTrim() = runBlocking { val f = File(dir, "trim.mp4"); assertTrue("the picture was not copied", Video.trim(itemOf(clip), 1300, 4300, 1f, false, f, job)); val v = Video.info(itemOf(f)); assertTrue("${v.durationMs}", abs(v.durationMs - 3000) < 200); assertTrue(v.audio); val (d, _) = diff(at(clip, 2300), at(f, 1000)); assertTrue("picture differs $d", d < 12) }
    @Test fun tooLongIsRefused() = runBlocking { try { Video.fit(itemOf(clip), 20_000, job); fail() } catch (e: Problem) { assertTrue(e.message!!.contains("Trim")) } }
    @Test fun trimSpeedCropGrade() = runBlocking {
        val f = File(dir, "e.mp4"); Video.export(Video.single(clip.path, 1000, 5000, Develop(mono = true, geometry = Geometry(right = .5f, turns = 1)), 2f, 1f, VideoOut(360, 1280, 30f, Codec.H264, 4_000_000)), VideoOut(360, 1280, 30f, Codec.H264, 4_000_000), f) {}
        val v = Video.info(itemOf(f)); assertEquals(360 to 1280, v.width to v.height); assertTrue("${v.durationMs}", abs(v.durationMs - 2000) < 200); val c = at(f, 1000).getPixel(150, 600); assertTrue(abs(Color.red(c) - Color.blue(c)) < 12)
    }
    @Test fun videoGradeMatchesPhotoGrade() = runBlocking {
        val d = Develop(exposure = .4f, contrast = 20f, saturation = 30f, geometry = Geometry(top = .5f)); val f = File(dir, "g.mp4"); Video.export(Video.single(clip.path, 0, 0, d, 1f, 1f, VideoOut(1280, 360, 30f, Codec.H264, 12_000_000)), VideoOut(1280, 360, 30f, Codec.H264, 12_000_000), f) {}
        val (avg, _) = diff(PhotoGpu.render(at(clip, 1500).copy(Bitmap.Config.ARGB_8888, false), d), at(f, 1500).copy(Bitmap.Config.ARGB_8888, false)); assertTrue("avg $avg", avg < 9)
    }
    private suspend fun render(p: Project, n: String): File { val f = File(dir, n); Video.export(Timeline.compose(p), VideoOut(p.width, p.height, 30f, Codec.H264, 5_000_000), f) {}; return f }
    @Test fun projectCutsAndDips() = runBlocking {
        val r = save(solid(Color.RED), "r.png"); val b = save(solid(Color.BLUE), "bl.png"); val f = render(Project(width = 640, height = 360, clips = listOf(still(r, 2000), still(b, 2000).copy(join = Join.BLACK, joinMs = 800))), "cut.mp4")
        assertTrue(abs(Video.info(itemOf(f)).durationMs - 4000) < 150); near(at(f, 700).getPixel(320, 180), 255, 0, 0); near(at(f, 2000).getPixel(320, 180), 0, 0, 0, 60); near(at(f, 3300).getPixel(320, 180), 0, 0, 255)
    }
    @Test fun projectDissolves() = runBlocking {
        val r = save(solid(Color.RED), "r2.png"); val b = save(solid(Color.BLUE), "b2.png"); val g = save(solid(Color.GREEN), "g2.png")
        val f = render(Project(width = 640, height = 360, clips = listOf(still(r, 2000), still(b, 3000).copy(join = Join.DISSOLVE, joinMs = 1000), still(g, 2000).copy(join = Join.DISSOLVE, joinMs = 1000))), "dis.mp4")
        assertTrue("${Video.info(itemOf(f)).durationMs}", abs(Video.info(itemOf(f)).durationMs - 5000) < 150); near(at(f, 400).getPixel(320, 180), 255, 0, 0); val m = at(f, 1500).getPixel(320, 180); assertTrue("mid ${Integer.toHexString(m)}", Color.red(m) in 70..200 && Color.blue(m) in 70..200); near(at(f, 2500).getPixel(320, 180), 0, 0, 255); near(at(f, 4700).getPixel(320, 180), 0, 255, 0)
    }
    @Test fun projectUpperTrackAndTitles() = runBlocking {
        val r = save(solid(Color.RED), "r3.png"); val b = save(solid(Color.BLUE), "b3.png")
        val f = render(Project(width = 640, height = 360, clips = listOf(still(r, 4000)), upper = listOf(still(b, 1500).copy(startMs = 1000, scale = .4f, x = .5f, y = -.5f)), titles = listOf(Title(text = "████", startMs = 3000, endMs = 3900, x = 0f, y = .5f, size = .2f, fadeMs = 50))), "up.mp4")
        near(at(f, 500).getPixel(480, 90), 255, 0, 0); near(at(f, 1700).getPixel(480, 90), 0, 0, 255); near(at(f, 1700).getPixel(100, 300), 255, 0, 0); near(at(f, 2800).getPixel(480, 90), 255, 0, 0); near(at(f, 3400).getPixel(320, 270), 255, 255, 255, 50)
    }
    @Test fun projectMixesClipsWithAndWithoutSound() = runBlocking { val r = save(solid(Color.RED), "r4.png"); val c = Clip(path = clip.path, sourceMs = 6000, hasAudio = true, w = 1280, h = 720, inMs = 1000, outMs = 3000, speed = 2f); val f = render(Project(width = 640, height = 360, clips = listOf(still(r, 1000), c, still(r, 1000)), sounds = listOf(Sound(path = wav.path, sourceMs = 8000, startMs = 1500))), "mix.mp4"); val v = Video.info(itemOf(f)); assertTrue("${v.durationMs}", abs(v.durationMs - 3000) < 150); assertTrue(v.audio) }
    /** Plays a project the way the editor does. Returns how many pictures each track showed, their last positions, the largest gap between tracks, and where it stopped. */
    private fun play(p: Project, from: Long = 0): String {
        val th = android.os.HandlerThread("reader").apply { start() }; val main = android.os.Handler(th.looper); val pos = java.util.concurrent.ConcurrentHashMap<Int, Long>(); val ins = androidx.test.platform.app.InstrumentationRegistry.getInstrumentation(); val readers = ArrayList<android.media.ImageReader>(); var bad = false; lateinit var v: Preview; val seen = HashMap<Int, ArrayList<Long>>(); var apart = 0L
        ins.runOnMainSync { v = Preview(App.ctx) { bad = true }; v.load(Timeline.layers(p, emptyMap()), from); v.players.forEachIndexed { i, pl -> val l = seen.getOrPut(i) { ArrayList() }; val r = android.media.ImageReader.newInstance(640, 360, android.graphics.PixelFormat.RGBA_8888, 3); r.setOnImageAvailableListener({ it.acquireLatestImage()?.close(); l += pos[i] ?: 0L }, main); readers += r; pl.setVideoSurface(r.surface, androidx.media3.common.util.Size(640, 360)) }; v.play() }
        val t0 = System.currentTimeMillis(); var on = true; var steady = 0
        while (on && !bad && System.currentTimeMillis() - t0 < p.lengthMs - from + 15000) { Thread.sleep(16); ins.runOnMainSync { v.sync(); on = v.playing; val a = v.players.map { it.currentPosition }; a.forEachIndexed { i, x -> pos[i] = x }; if (v.settled && v.players.all { it.playWhenReady } && on) steady++ else steady = 0; if (steady > 10 && a.max() < p.lengthMs) apart = maxOf(apart, a.max() - a.min()) } }
        val took = System.currentTimeMillis() - t0; var end = 0L; ins.runOnMainSync { end = v.at; v.release() }; readers.forEach { it.close() }; th.quitSafely()
        val s = "ended ${!on && !bad} at $end of ${p.lengthMs} after $took ms, apart $apart, pictures ${seen.toSortedMap().values.map { "${it.size} last ${it.lastOrNull()}" }}"; android.util.Log.i("MediaTest", "PV $s"); assertTrue(s, !on && !bad); seen.values.forEach { l -> assertTrue(s, l.size > 10) }; assertTrue(s, (seen[0]!!.last()) > p.lengthMs - 400); assertTrue(s, apart < 200); return s
    }
    @Test fun previewPlaysToTheEnd() { val c = Clip(path = clip.path, sourceMs = 6000, hasAudio = true, w = 1280, h = 720, inMs = 0, outMs = 2500); val c2 = c.copy(id = "b", inMs = 2500, outMs = 5000); val up = still(save(solid(Color.RED), "pv.png"), 1500, "u").copy(scale = .4f, startMs = 500)
        val cuts = Project(name = "x", width = 1280, height = 720, clips = listOf(c, c2)); play(cuts); play(cuts.copy(upper = listOf(up))); play(cuts.copy(clips = listOf(c, c2.copy(join = Join.DISSOLVE, joinMs = 600), c.copy(id = "d", join = Join.DISSOLVE, joinMs = 600)))); play(cuts.copy(sounds = listOf(Sound(path = clip.path, sourceMs = 6000, startMs = 1000))), 1200) }
    /** Plays a dissolve and looks at what each track shows: see-through before its clip begins, and the clip's own picture afterwards. */
    @Test fun previewTracksAreClearInTheirGaps() {
        val ins = androidx.test.platform.app.InstrumentationRegistry.getInstrumentation(); val th = android.os.HandlerThread("reader").apply { start() }; val h = android.os.Handler(th.looper); val r = save(solid(Color.RED), "g1.png"); val b = save(solid(Color.BLUE), "g2.png"); val seen = List(2) { java.util.Collections.synchronizedList(ArrayList<Pair<Long, Int>>()) }; val pos = java.util.concurrent.atomic.AtomicLong(); var bad = false; lateinit var v: Preview
        val p = Project(name = "x", width = 1280, height = 720, clips = listOf(still(r, 2000), still(b, 2500, "b").copy(join = Join.DISSOLVE, joinMs = 600))); val readers = List(2) { i -> android.media.ImageReader.newInstance(640, 360, android.graphics.PixelFormat.RGBA_8888, 3).also { it.setOnImageAvailableListener({ x -> x.acquireLatestImage()?.use { im -> val pl = im.planes[0]; val o = 180 * pl.rowStride + 320 * pl.pixelStride; val g = pl.buffer; seen[i] += pos.get() to Color.argb(g[o + 3].toInt() and 255, g[o].toInt() and 255, g[o + 1].toInt() and 255, g[o + 2].toInt() and 255) } }, h) } }
        ins.runOnMainSync { v = Preview(App.ctx) { bad = true }; v.load(Timeline.layers(p, emptyMap()), 0); v.players.forEachIndexed { i, pl -> pl.setVideoSurface(readers[i].surface, androidx.media3.common.util.Size(640, 360)) }; v.play() }
        val t0 = System.currentTimeMillis(); var on = true; while (on && !bad && System.currentTimeMillis() - t0 < 25_000) { Thread.sleep(16); ins.runOnMainSync { v.sync(); on = v.playing; pos.set(v.at) } }; ins.runOnMainSync { v.release() }; th.quitSafely(); th.join(); readers.forEach { it.close() }
        val s = seen.map { l -> l.map { it.second }.fold(ArrayList<String>()) { a, c -> val x = Integer.toHexString(c); if (a.lastOrNull() != x) a += x; a } }; android.util.Log.i("MediaTest", "GAP $s"); assertFalse(bad)
        assertTrue("$s", Color.alpha(seen[1].first().second) == 0); near(seen[1].last().second, 0, 0, 255); assertTrue("$s", seen[0].any { Color.red(it.second) > 220 } && Color.alpha(seen[0].last().second) == 0)
        val pl = Timeline.places(p); assertEquals(1f, pl[0](p.lengthMs.toFloat()).alpha)
    }
    /** Quick changes one after the other, as when trying speeds. A decoder that closes too late must not leave a preview that never starts. */
    @Test fun previewSurvivesQuickEdits() {
        val ins = androidx.test.platform.app.InstrumentationRegistry.getInstrumentation(); val th = android.os.HandlerThread("reader").apply { start() }; val h = android.os.Handler(th.looper); val seen = java.util.IdentityHashMap<Any, android.media.ImageReader>(); var bad = false; lateinit var v: Preview
        val up = still(save(solid(Color.RED), "pq.png"), 1500, "u").copy(scale = .4f); fun edit(speed: Float) = Project(name = "x", width = 1280, height = 720, clips = List(2) { Clip(path = clip.path, sourceMs = 6000, hasAudio = true, w = 1280, h = 720, inMs = it * 2500L, outMs = it * 2500L + 2500, id = "$it", speed = speed) }, upper = listOf(up), sounds = listOf(Sound(path = wav.path, sourceMs = 8000, startMs = 0)))
        fun surfaces() = v.players.forEach { pl -> if (pl !in seen) { val r = android.media.ImageReader.newInstance(640, 360, android.graphics.PixelFormat.RGBA_8888, 3); r.setOnImageAvailableListener({ it.acquireLatestImage()?.close() }, h); seen[pl] = r; pl.setVideoSurface(r.surface, androidx.media3.common.util.Size(640, 360)) } }
        ins.runOnMainSync { v = Preview(App.ctx) { bad = true } }
        for ((n, x) in listOf(1f, 2f, .5f, 1.5f, 1f, 4f, .75f, 1f).withIndex()) { ins.runOnMainSync { v.load(Timeline.layers(edit(x), emptyMap()), 0); surfaces() }; Thread.sleep(listOf(0L, 300, 900)[n % 3]) }
        ins.runOnMainSync { v.play() }; val t0 = System.currentTimeMillis(); var at = 0L; while (at < 2000 && !bad && System.currentTimeMillis() - t0 < 25_000) { Thread.sleep(16); ins.runOnMainSync { v.sync(); at = v.at } }
        android.util.Log.i("MediaTest", "QE at $at after ${System.currentTimeMillis() - t0} ms, ${seen.size} players used"); ins.runOnMainSync { v.release() }; seen.values.forEach { it.close() }; th.quitSafely(); assertTrue("stopped at $at", !bad && at >= 2000)
    }
    @Test fun projectExportsEveryMix() = runBlocking { val c = Clip(path = clip.path, sourceMs = 6000, hasAudio = true, w = 1280, h = 720, inMs = 0, outMs = 1500); val c2 = c.copy(id = "b", inMs = 2500, outMs = 4000); val up = still(save(solid(Color.RED), "pv.png"), 800, "u").copy(scale = .4f)
        val cuts = Project(name = "x", width = 640, height = 360, clips = listOf(c, c2)); val dis = cuts.copy(clips = listOf(c, c2.copy(join = Join.DISSOLVE, joinMs = 400))); val late = Sound(path = wav.path, sourceMs = 8000, startMs = 700); val first = late.copy(startMs = 0)
        val mute = Clip(path = clip.path, sourceMs = 6000, hasAudio = true, volume = 0f, w = 1280, h = 720, inMs = 0, outMs = 1500, id = "m"); val st = still(File(up.path), 900, "s")
        val all = linkedMapOf("dissolve" to dis, "upper from 0" to cuts.copy(upper = listOf(up)), "upper later" to cuts.copy(upper = listOf(up.copy(startMs = 500))), "sound from 0" to cuts.copy(sounds = listOf(first)), "sound later" to cuts.copy(sounds = listOf(late)), "dissolve + upper" to dis.copy(upper = listOf(up)), "dissolve + upper + sound" to dis.copy(upper = listOf(up), sounds = listOf(late)),
            "stills + sound" to cuts.copy(clips = listOf(st, st.copy(id = "s2")), sounds = listOf(late)), "stills" to cuts.copy(clips = listOf(st, st.copy(id = "s2", join = Join.DISSOLVE, joinMs = 300))), "muted then sound" to cuts.copy(clips = listOf(mute, c2)), "sound then still" to cuts.copy(clips = listOf(c, st)), "upper video with sound, later" to cuts.copy(upper = listOf(c2.copy(id = "uv", startMs = 700, scale = .5f, outMs = 3500))), "fast + slow" to cuts.copy(clips = listOf(c.copy(speed = 2f), c2.copy(speed = .5f))))
        repeat(6) { val n = c.copy(hasAudio = false); val q = c2.copy(hasAudio = false, join = Join.DISSOLVE, joinMs = 400); all["silent $it"] = Project(name = "x", width = 1920, height = 1080, clips = listOf(n, q), upper = listOf(up), sounds = listOf(late.copy(startMs = 2200))) }
        val bad = ArrayList<String>(); for ((n, p) in all) { val r = runCatching { val f = render(p, "mix.mp4"); val v = Video.info(itemOf(f)); check(abs(v.durationMs - p.lengthMs) < 150) { "is ${v.durationMs} ms, wanted ${p.lengthMs}" }; check(v.audio || !(p.sounds.isNotEmpty() || (p.clips + p.upper).any { it.hasAudio && it.volume > 0 })) { "audio ${v.audio}" } }; android.util.Log.i("MediaTest", "MIX $n: ${r.exceptionOrNull()?.message ?: "ok"}"); r.exceptionOrNull()?.let { bad += "$n: ${it.message}" } }; assertTrue(bad.joinToString("\n"), bad.isEmpty()) }
    @Test fun gifAndSound() = runBlocking {
        val g = File(dir, "o.gif"); Video.gif(itemOf(clip), 0, 1000, Develop(), 1f, 240, 10, g) {}; assertTrue(g.length() > 5000); assertEquals(240, Images.decode(g).width); android.graphics.Movie.decodeFile(g.path).let { assertTrue("${it.duration()}", abs(it.duration() - 1000) < 150) }
        val m = File(dir, "o.m4a"); Audio.m4a(clip.path, 0, 0, 96_000, 1f, m) {}; assertTrue(m.length() > 10_000); val w = File(dir, "o.wav"); Audio.wav(itemOf(clip), 1000, 3000, w) {}; val expect = 2 * 44100 * 2L; assertTrue("${w.length()}", w.length() in expect - 20_000..expect * 2 + 40_000)
        val p = Audio.peaks(itemOf(wav), 50); assertEquals(50, p.size); assertTrue(p.average() in .2..0.35)
    }

    // --- PDF
    private fun pdf(n: String, pages: Int): File { val f = File(dir, n); com.tom_roush.pdfbox.pdmodel.PDDocument().use { d -> repeat(pages) { i -> val p = com.tom_roush.pdfbox.pdmodel.PDPage(com.tom_roush.pdfbox.pdmodel.common.PDRectangle.A4); d.addPage(p); com.tom_roush.pdfbox.pdmodel.PDPageContentStream(d, p).use { s -> s.beginText(); s.setFont(com.tom_roush.pdfbox.pdmodel.font.PDType1Font.HELVETICA, 24f); s.newLineAtOffset(72f, 700f); s.showText("$n page ${i + 1} SECRET"); s.endText() } }; d.save(f) }; return f }
    private fun pages(f: File) = PdfView(ParcelFileDescriptor.open(f, ParcelFileDescriptor.MODE_READ_ONLY)).use { it.pages }
    @Test fun pdfMergeSplitArrange() {
        val a = pdf("a.pdf", 3); val b = pdf("b.pdf", 2); val m = File(dir, "m.pdf"); Pdf.merge(listOf(a, b), m); assertEquals(5, pages(m)); assertTrue(Pdf.text(m, 3).contains("b.pdf page 1"))
        val s = Pdf.split(m, Pdf.ranges("1-2, 5", 5)) { File(dir, "s$it.pdf") }; assertEquals(listOf(2, 1), s.map { pages(it) }); assertTrue(Pdf.text(s[1]).contains("b.pdf page 2"))
        val o = File(dir, "o.pdf"); Pdf.arrange(listOf(a, b), listOf(PageRef(1, 1), PageRef(0, 2, 90)), o); assertEquals(2, pages(o)); assertTrue(Pdf.text(o, 0).contains("b.pdf page 2")); PdfView(ParcelFileDescriptor.open(o, ParcelFileDescriptor.MODE_READ_ONLY)).use { val (w, h) = it.size(1); assertTrue(w > h) }
        assertThrows(Problem::class.java) { Pdf.ranges("4-9", 5) }
    }
    @Test fun pdfPassword() { val a = pdf("p.pdf", 1); val l = File(dir, "l.pdf"); Pdf.lock(a, "hej123", l); assertTrue(Pdf.isLocked(l)); assertThrows(Problem::class.java) { Pdf.text(l) }; val u = File(dir, "u.pdf"); Pdf.unlock(l, "hej123", u); assertFalse(Pdf.isLocked(u)); assertTrue(Pdf.text(u).contains("SECRET")) }
    @Test fun redactionRemovesTheText() {
        val a = pdf("red.pdf", 2); val line = Pdf.lines(a, 0).single(); assertTrue(line.text.contains("SECRET")); assertTrue("$line", line.t in .1f..0.16f && line.l in .1f..0.14f)
        val o = File(dir, "red2.pdf"); Pdf.apply(a, mapOf(0 to listOf(Mark.Redact(line.l, line.t, line.r, line.b))), o); assertFalse(Pdf.text(o, 0).contains("SECRET")); assertTrue(Pdf.text(o, 1).contains("SECRET")); assertFalse(String(o.readBytes(), Charsets.ISO_8859_1).contains("red.pdf page 1"))
        val b = PdfView(ParcelFileDescriptor.open(o, ParcelFileDescriptor.MODE_READ_ONLY)).use { it.render(0, 600)!! }; near(b.getPixel(((line.l + line.r) / 2 * 600).toInt(), ((line.t + line.b) / 2 * b.height).toInt()), 0, 0, 0)
    }
    @Test fun marksLandWhereTheyWereDrawnOnAnyRotation() { val a = pdf("rot.pdf", 1); for (turn in listOf(0, 90, 180, 270)) { val t = File(dir, "t$turn.pdf"); Pdf.arrange(listOf(a), listOf(PageRef(0, 0, turn)), t); val o = File(dir, "to$turn.pdf"); Pdf.apply(t, mapOf(0 to listOf(Mark.Box(.7f, .8f, .8f, .9f, Color.RED), Mark.Words(.1f, .5f, "Tjänare Łódź Ελλ", .03f))), o); val b = PdfView(ParcelFileDescriptor.open(o, ParcelFileDescriptor.MODE_READ_ONLY)).use { it.render(0, 500)!! }; near(b.getPixel(375, (b.height * .85f).toInt()), 255, 0, 0); near(b.getPixel(125, (b.height * .15f).toInt().coerceAtLeast(2)), 255, 255, 255, 256) } }
    @Test fun pdfFromImagesAndShrink() { val i = (1..3).map { itemOf(save(picture(3000, 2000, it), "p$it.jpg")) }; val f = File(dir, "i.pdf"); Pdf.fromImages(i, true, f) {}; assertEquals(3, pages(f)); val o = File(dir, "sm.pdf"); val l = f.length() / 3; Pdf.fit(f, l, o) {}; assertTrue(o.length() <= l); assertEquals(3, pages(o)) }

    /** Counts places in a decoded copy of [grid] that hold another part of the picture. */
    private fun misplaced(o: Bitmap): Int { var wrong = 0; for (y in 0 until 30) for (x in 0 until 40) { val c = o.getPixel((x * 2 + 1) * o.width / 80, (y * 2 + 1) * o.height / 60); if (abs(Color.red(c) - (x * 2 + 1) * 255 / 80) > 60 || abs(Color.green(c) - (y * 2 + 1) * 255 / 60) > 60) wrong++ }; return wrong }
    /** Noisy like a real photo, because an even picture is decoded too fast to provoke the fault. */
    private fun grid(): Bitmap { val r = java.util.Random(4); return Bitmap.createBitmap(IntArray(4000 * 3000) { val n = r.nextInt(31) - 15; Color.rgb((it % 4000 * 255 / 4000 + n).coerceIn(0, 255), (it / 4000 * 255 / 3000 + n).coerceIn(0, 255), 90) }, 4000, 3000, Bitmap.Config.ARGB_8888) }
    /** The viewer, the editor and the saving all read HEIC at the same time. Two at once used to mix up the tiles, in what was shown and in what was saved. */
    @Test fun heicSurvivesTheAppsOwnTraffic() {
        val b = grid(); val f = File(dir, "grid.heic"); Images.encode(b, ImageFormat.HEIC, 93, f); val bad = java.util.Collections.synchronizedList(ArrayList<String>())
        val t = List(3) { k -> Thread { runCatching { repeat(3) { val x = Images.decode(f, if (k == 0) 0 else 1500); misplaced(x).let { if (it > 0) bad += "read: $it" }; if (k == 0) { val o = File(dir, "again.heic"); Images.encode(x, ImageFormat.HEIC, 93, o); misplaced(Images.decode(o)).let { if (it > 0) bad += "saved: $it" } }; x.recycle() } }.onFailure { bad += "$it" } }.apply { start() } }; t.forEach { it.join() }
        assertTrue(bad.toString(), bad.isEmpty())
    }
    /** Another app that keeps the decoder busy cannot be held back. Then the app may give up, but never hand out a wrong picture. */
    @Test fun heicIsNeverWrongWhenAnotherAppInterferes() {
        val f = File(dir, "grid2.heic"); Images.encode(grid(), ImageFormat.HEIC, 93, f); var stop = false; var n = 0; var raw = 0; var good = 0; var gaveUp = 0; val bad = ArrayList<Int>()
        val other = Thread { while (!stop) { val x = android.graphics.ImageDecoder.decodeBitmap(android.graphics.ImageDecoder.createSource(f)) { d, _, _ -> d.allocator = android.graphics.ImageDecoder.ALLOCATOR_SOFTWARE }; n++; if (misplaced(x) > 0) raw++; x.recycle() } }.apply { start() }
        try { repeat(5) { try { val x = Images.decode(f); misplaced(x).let { if (it > 0) bad += it else good++ }; x.recycle() } catch (e: Problem) { gaveUp++ } } } finally { stop = true; other.join() }
        android.util.Log.i("MediaTest", "HEIC unguarded $raw of $n wrong, guarded $good right, $gaveUp given up, wrong $bad"); assertTrue("$bad", bad.isEmpty()); assertTrue("$good", good >= 3)
    }
    @Test fun aRestartedPictureIsRecognised() {
        val b = grid(); val t = System.currentTimeMillis(); assertFalse(Images.restarted(b)); android.util.Log.i("MediaTest", "HEIC search ${System.currentTimeMillis() - t} ms")
        // The last tile alone, and everything from the middle of a row
        for (k in listOf(39, 20, 1)) for (turn in listOf(0f, 90f, 180f, 270f)) { val c = b.copy(Bitmap.Config.ARGB_8888, true); for (n in k until 48) { val x = n % 8 * 512; val y = n / 8 * 512; val sx = (n - k) % 8 * 512; val sy = (n - k) / 8 * 512; val pw = min(512, 4000 - maxOf(x, sx)); val ph = min(512, 3000 - maxOf(y, sy)); val px = IntArray(pw * ph); b.getPixels(px, 0, pw, sx, sy, pw, ph); c.setPixels(px, 0, pw, x, y, pw, ph) }
            assertTrue("$k $turn", Images.restarted(Bitmap.createBitmap(c, 0, 0, 4000, 3000, android.graphics.Matrix().apply { postRotate(turn) }, false))) }
    }
    @Test fun heicKeepsCameraData() {
        val j = save(picture(640, 480), "cam.jpg"); androidx.exifinterface.media.ExifInterface(j).apply { setAttribute("DateTimeOriginal", "2024:05:06 07:08:09"); setAttribute("Model", "Testkamera"); setLatLong(64.75, 20.95); saveAttributes() }
        for (loc in listOf(true, false)) { val o = File(dir, "cam$loc.heic"); Images.encode(Images.decode(j), ImageFormat.HEIC, 90, o, j, loc); val e = androidx.exifinterface.media.ExifInterface(o); assertEquals("2024:05:06 07:08:09", e.getAttribute("DateTimeOriginal")); assertEquals("Testkamera", e.getAttribute("Model")); assertEquals(loc, e.latLong != null); assertEquals(640 to 480, Images.size(itemOf(o))) }
    }

    // --- vault
    @Test fun vaultStreamsWithoutDecryptingToDisk() = runBlocking {
        val real = File(App.ctx.filesDir, "vault").list()?.toSet(); File(App.ctx.filesDir, "vault-test").deleteRecursively(); Vault.init(App.ctx, "vault-test"); Vault.create("rätt lösen", "hint"); val orig = clip.readBytes(); val pdfB = pdf("v.pdf", 2)
        val c1 = File(Library.root, "Download/media-test.mp4").also { it.parentFile!!.mkdirs(); it.writeBytes(orig) }; val c2 = File(Library.root, "Download/media-test.pdf").also { pdfB.copyTo(it, true) }
        Vault.add(listOf(itemOf(c1), itemOf(c2)), job); assertFalse(c1.exists()); assertFalse(c2.exists()); assertEquals(2, Vault.items.size)
        val v = Vault.items.first { it.kind == Kind.VIDEO }; assertEquals(720, Video.info(v).height); assertNotNull(Video.frame(v, 3000)); val p = Vault.items.first { it.kind == Kind.PDF }; assertEquals(2, PdfView(Vault.openFd(p)).use { it.pages })
        Vault.lock(); assertFalse(Vault.unlock("fel")); assertFalse(Vault.open); assertTrue(Vault.unlock("rätt lösen")); assertTrue(Vault.changePassword("rätt lösen", "nytt", "")); Vault.lock(); assertFalse(Vault.unlock("rätt lösen")); assertTrue(Vault.unlock("nytt"))
        val bk = Vault.backup(job).single(); Vault.delete(Vault.items); assertEquals(0, Vault.items.size); assertEquals(2, Vault.restore(bk.file, "nytt", job)); assertEquals(2, Vault.items.size)
        val out = Vault.takeOut(Vault.items, job); assertArrayEquals(orig, out.first { it.kind == Kind.VIDEO }.file.readBytes()); assertEquals(0, Vault.items.size); out.forEach { it.file.delete() }; bk.file.delete(); File(App.ctx.filesDir, "vault-test").deleteRecursively(); Vault.lock(); Vault.init(App.ctx); assertEquals(real, File(App.ctx.filesDir, "vault").list()?.toSet())
    }
    @Test fun trashAndBack() = runBlocking {
        val f = File(Library.root, "Pictures/media-trash.jpg"); f.parentFile!!.mkdirs(); save(picture(300, 200), "tr.jpg").copyTo(f, true); assertEquals(0, Library.setTrashed(listOf(itemOf(f)), true)); assertFalse(f.exists())
        val t = Library.trash().first { "media-trash" in it.name }; assertEquals(0, Library.setTrashed(listOf(t), false)); assertTrue(f.exists()); Library.deleteForever(listOf(itemOf(f))); assertFalse(f.exists())
    }
}
