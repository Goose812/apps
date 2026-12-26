package app.media.engine

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.ColorSpace
import android.graphics.ImageDecoder
import android.media.MediaCodecList
import android.os.Build
import androidx.exifinterface.media.ExifInterface
import androidx.heifwriter.HeifWriter
import app.media.App
import app.media.data.Item
import app.media.data.Kinds
import java.io.ByteArrayOutputStream
import java.io.File
import java.nio.ByteBuffer
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sqrt

enum class ImageFormat(val ext: String, val label: String, val lossy: Boolean, val alpha: Boolean) {
    JPG("jpg", "JPG", true, false), PNG("png", "PNG", false, true), WEBP("webp", "WebP", true, true), HEIC("heic", "HEIC", true, false);
    val available get() = this != HEIC || Images.canHeic
    companion object { fun of(ext: String) = when (ext) { "png" -> PNG; "webp" -> WEBP; "heic", "heif" -> if (Images.canHeic) HEIC else JPG; else -> JPG } }
}

object Images {
    /** 50 megapixels: the phone's largest normal photo. 200 MP shots are brought down to this when they are edited. */
    const val MAX_PIXELS = 50_300_000L

    val canHeic by lazy { Build.VERSION.SDK_INT >= 28 && MediaCodecList(MediaCodecList.REGULAR_CODECS).codecInfos.any { c -> c.isEncoder && c.supportedTypes.any { it.equals("image/vnd.android.heic", true) || it.equals("video/hevc", true) } } }

    /** Decodes upright, in sRGB, as a normal bitmap. [maxSide] 0 means as large as [MAX_PIXELS] allows. */
    fun decode(i: Item, maxSide: Int = 0): Bitmap = sure(i.ext, maxSide == 0) { decode(if (i.vaultId != null) ImageDecoder.createSource(ByteBuffer.wrap(Vault.readAll(i))) else ImageDecoder.createSource(i.file), maxSide) }
    fun decode(f: File, maxSide: Int = 0): Bitmap = sure(f.extension, maxSide == 0) { decode(ImageDecoder.createSource(f), maxSide) }

    private val tiled = setOf("heic", "heif", "avif"); private val one = Any()
    /**
     * HEIC pictures are stored as tiles that go through the phone's video decoder. If two are read or written at once, one of them often starts over
     * from its first tile halfway through, and Android hands back the mixed-up picture without any error. So the app does one at a time. Other apps can
     * still disturb it, so a picture is read until two readings are the same (three as soon as any differ). A reading in full size, which is what gets
     * saved, is also searched for its own first tile. Finding it again means a mix-up, or a drawing that repeats itself: then eight must be the same.
     */
    fun sure(ext: String, full: Boolean = false, read: () -> Bitmap): Bitmap = if (ext.lowercase() !in tiled) read() else synchronized(one) {
        val seen = HashMap<Int, Int>()
        repeat(16) { val b = read(); val n = seen.merge(print(b), 1, Int::plus)!!; if (n >= (if (full && restarted(b)) (if (seen.size == 1) 8 else 99) else if (seen.size == 1) 2 else 3)) return b; b.recycle(); if (seen.size > 1) { android.util.Log.w("Media", "Readings of a $ext picture differ: ${seen.values}"); Thread.sleep(60) } }
        throw Problem("The phone could not read this picture reliably. Try again when no video is playing or being saved.")
    }
    private fun print(b: Bitmap): Int { val row = IntArray(b.width); var h = b.width; for (y in 0 until b.height step 16) { b.getPixels(row, 0, b.width, 0, y, b.width, 1); h = h * 31 + row.contentHashCode() }; return h }
    /** True if a piece of the first tile, wherever turning the picture has put it, is found again pixel for pixel at a place where another tile could begin. */
    fun restarted(b: Bitmap): Boolean {
        val s = 48; val w = b.width; val h = b.height; if (w < 512 || h < 512) return false; val p = IntArray(s * s); val row = IntArray(s); val q = IntArray(s * s)
        for (fx in listOf(false, true)) for (fy in listOf(false, true)) {
            fun x(c: Int) = if (fx) w - 56 - c * 64 else 8 + c * 64
            fun y(c: Int) = if (fy) h - 56 - c * 64 else 8 + c * 64
            // The most detailed piece, because a stretch of white sky looks the same everywhere
            var best = 0; var bx = 0; var by = 0; for (j in 0 until 4) for (i in 0 until 4) { b.getPixels(q, 0, s, x(i), y(j), s, s); val n = q.toHashSet().size; if (n > best) { best = n; bx = i; by = j; q.copyInto(p) } }
            if (best < 24) continue
            for (j in by until h / 64) for (i in bx until w / 64) { if (i == bx && j == by || x(i) < 0 || y(j) < 0 || x(i) + s > w || y(j) + s > h) continue; b.getPixels(row, 0, s, x(i), y(j), s, 1); if ((0 until s).any { row[it] != p[it] }) continue; b.getPixels(q, 0, s, x(i), y(j), s, s); if (q.contentEquals(p)) return true }
        }
        return false
    }
    /** True if [f] holds the same picture as [b], apart from what compression changes. */
    private fun same(b: Bitmap, f: File): Boolean { val w = min(48, b.width); val h = min(36, b.height); val o = decode(f, max(2, max(b.width, b.height) / 2)); fun grid(x: Bitmap) = IntArray(w * h).also { scale(x, w, h).getPixels(it, 0, w, 0, 0, w, h) }
        val p = grid(b); val q = grid(o); val off = p.indices.count { i -> listOf(0, 8, 16).sumOf { s -> kotlin.math.abs((p[i] shr s and 255) - (q[i] shr s and 255)) } > 90 }; return off <= p.size / 200 }

    private fun decode(s: ImageDecoder.Source, maxSide: Int): Bitmap = try {
        ImageDecoder.decodeBitmap(s) { d, info, _ ->
            val w = info.size.width; val h = info.size.height
            var k = min(1.0, sqrt(MAX_PIXELS.toDouble() / (w.toDouble() * h)))
            if (maxSide > 0) k = min(k, maxSide.toDouble() / max(w, h))
            if (k < 1) d.setTargetSize(max(1, (w * k).toInt()), max(1, (h * k).toInt()))
            d.allocator = ImageDecoder.ALLOCATOR_SOFTWARE; d.setTargetColorSpace(ColorSpace.get(ColorSpace.Named.SRGB)); d.isMutableRequired = false
        }.let { if (it.config == Bitmap.Config.ARGB_8888) it else it.copy(Bitmap.Config.ARGB_8888, false) }
    } catch (e: ImageDecoder.DecodeException) { throw Problem("This picture is damaged or in a format Android cannot read") }

    fun size(i: Item): Pair<Int, Int> {
        var r = 0 to 0
        // Only the header is needed: stopping there saves reading the whole picture
        runCatching { ImageDecoder.decodeBitmap(if (i.vaultId != null) ImageDecoder.createSource(ByteBuffer.wrap(Vault.readAll(i))) else ImageDecoder.createSource(i.file)) { d, info, _ -> r = info.size.width to info.size.height; throw java.util.concurrent.CancellationException() } }
        return r
    }

    fun flat(b: Bitmap, colour: Int = Color.WHITE): Bitmap = if (!b.hasAlpha()) b else Bitmap.createBitmap(b.width, b.height, Bitmap.Config.ARGB_8888).also { Canvas(it).apply { drawColor(colour); drawBitmap(b, 0f, 0f, null) }; it.setHasAlpha(false) }

    /** [from] is the photo whose camera data, and location if wanted, should follow along. */
    fun encode(b: Bitmap, f: ImageFormat, quality: Int, out: File, from: File? = null, location: Boolean = false) {
        val src = if (f.alpha) b else flat(b)
        if (f == ImageFormat.HEIC) {
            val exif = from?.let { exifBlock(it, File(out.path + ".jpg"), location) }
            // The encoder wants even sides
            val e = if (src.width % 2 == 0 && src.height % 2 == 0) src else Bitmap.createBitmap(src, 0, 0, max(2, src.width / 2 * 2), max(2, src.height / 2 * 2))
            repeat(3) {
                out.delete(); synchronized(one) { HeifWriter.Builder(out.path, e.width, e.height, HeifWriter.INPUT_MODE_BITMAP).setQuality(quality).build().use { it.start(); it.addBitmap(e); if (exif != null) it.addExifData(0, exif, 0, exif.size); it.stop(60_000) } }
                if (same(e, out)) return; android.util.Log.w("Media", "A written HEIC did not match its picture")
            }
            out.delete(); throw Problem("The phone could not write a correct HEIC file. Choose JPG instead.")
        }
        out.outputStream().buffered(1 shl 16).use { check(src.compress(compressFormat(f, quality), quality, it)) { "Encoding failed" } }; if (from != null) copyExif(from, out, location)
    }

    private fun compressFormat(f: ImageFormat, q: Int) = when (f) {
        ImageFormat.PNG -> Bitmap.CompressFormat.PNG
        ImageFormat.WEBP -> if (q >= 100) Bitmap.CompressFormat.WEBP_LOSSLESS else Bitmap.CompressFormat.WEBP_LOSSY
        else -> Bitmap.CompressFormat.JPEG
    }

    fun scale(b: Bitmap, w: Int, h: Int): Bitmap {
        // Halve repeatedly first: one big bilinear step would skip pixels and shimmer
        var c = b
        while (c.width >= w * 2 && c.height >= h * 2) c = Bitmap.createScaledBitmap(c, c.width / 2, c.height / 2, true)
        return if (c.width == w && c.height == h) c else Bitmap.createScaledBitmap(c, w, h, true)
    }

    /** HEIC files cannot be given camera data afterwards, so it is written into a tiny JPEG [tmp] and the block is taken from there. */
    private fun exifBlock(from: File, tmp: File, location: Boolean): ByteArray? = try {
        tmp.outputStream().use { Bitmap.createBitmap(8, 8, Bitmap.Config.ARGB_8888).compress(Bitmap.CompressFormat.JPEG, 50, it) }; copyExif(from, tmp, location)
        val d = tmp.readBytes(); var p = 2; var r: ByteArray? = null
        while (r == null && p + 10 < d.size && d[p] == 0xFF.toByte() && d[p + 1] != 0xDA.toByte()) { val n = (d[p + 2].toInt() and 255 shl 8) or (d[p + 3].toInt() and 255); if (d[p + 1] == 0xE1.toByte() && String(d, p + 4, 4, Charsets.US_ASCII) == "Exif") r = d.copyOfRange(p + 4, p + 2 + n); p += 2 + n }
        r
    } catch (e: Exception) { android.util.Log.w("Media", "camera data", e); null } finally { tmp.delete() }

    private val exifTags = listOf(
        ExifInterface.TAG_DATETIME, ExifInterface.TAG_DATETIME_ORIGINAL, ExifInterface.TAG_DATETIME_DIGITIZED, ExifInterface.TAG_OFFSET_TIME, ExifInterface.TAG_OFFSET_TIME_ORIGINAL, ExifInterface.TAG_SUBSEC_TIME_ORIGINAL,
        ExifInterface.TAG_MAKE, ExifInterface.TAG_MODEL, ExifInterface.TAG_LENS_MAKE, ExifInterface.TAG_LENS_MODEL, ExifInterface.TAG_F_NUMBER, ExifInterface.TAG_EXPOSURE_TIME, ExifInterface.TAG_PHOTOGRAPHIC_SENSITIVITY,
        ExifInterface.TAG_FOCAL_LENGTH, ExifInterface.TAG_FOCAL_LENGTH_IN_35MM_FILM, ExifInterface.TAG_EXPOSURE_BIAS_VALUE, ExifInterface.TAG_EXPOSURE_PROGRAM, ExifInterface.TAG_METERING_MODE, ExifInterface.TAG_WHITE_BALANCE, ExifInterface.TAG_FLASH,
        ExifInterface.TAG_ARTIST, ExifInterface.TAG_COPYRIGHT, ExifInterface.TAG_IMAGE_DESCRIPTION, ExifInterface.TAG_USER_COMMENT)
    private val gpsTags = listOf(ExifInterface.TAG_GPS_LATITUDE, ExifInterface.TAG_GPS_LATITUDE_REF, ExifInterface.TAG_GPS_LONGITUDE, ExifInterface.TAG_GPS_LONGITUDE_REF, ExifInterface.TAG_GPS_ALTITUDE, ExifInterface.TAG_GPS_ALTITUDE_REF,
        ExifInterface.TAG_GPS_TIMESTAMP, ExifInterface.TAG_GPS_DATESTAMP, ExifInterface.TAG_GPS_PROCESSING_METHOD, ExifInterface.TAG_GPS_IMG_DIRECTION, ExifInterface.TAG_GPS_IMG_DIRECTION_REF, ExifInterface.TAG_GPS_SPEED, ExifInterface.TAG_GPS_SPEED_REF,
        ExifInterface.TAG_GPS_DEST_BEARING, ExifInterface.TAG_GPS_DEST_BEARING_REF, ExifInterface.TAG_GPS_H_POSITIONING_ERROR, ExifInterface.TAG_GPS_AREA_INFORMATION, ExifInterface.TAG_GPS_DOP, ExifInterface.TAG_GPS_MAP_DATUM, ExifInterface.TAG_GPS_VERSION_ID)

    /** Camera data follows an edit. Orientation does not: the pixels are already upright. */
    fun copyExif(from: File, to: File, location: Boolean) = runCatching {
        val a = ExifInterface(from); val b = ExifInterface(to)
        (if (location) exifTags + gpsTags else exifTags).forEach { t -> a.getAttribute(t)?.let { b.setAttribute(t, it) } }
        b.setAttribute(ExifInterface.TAG_SOFTWARE, "Media"); b.setAttribute(ExifInterface.TAG_ORIENTATION, "1"); b.saveAttributes()
    }

    /** Removes the place a photo was taken without touching the picture itself. False when the format cannot be cleaned that way. */
    fun removeLocation(f: File): Boolean = runCatching {
        val e = ExifInterface(f); if (gpsTags.none { e.getAttribute(it) != null } && e.getAttribute(ExifInterface.TAG_XMP)?.contains("GPS") != true) return true
        gpsTags.forEach { e.setAttribute(it, null) }; if (e.getAttribute(ExifInterface.TAG_XMP)?.contains("GPS") == true) e.setAttribute(ExifInterface.TAG_XMP, null)
        e.saveAttributes(); val c = ExifInterface(f); c.latLong == null
    }.getOrDefault(false)

    /** Best quality JPG under [limit]: lowers quality first, and only then the size of the picture. */
    fun fitJpg(b: Bitmap, limit: Long, out: File, onTry: (String) -> Unit = {}): Pair<Int, Int> {
        var pic = flat(b)
        repeat(8) {
            fun size(q: Int): ByteArray { val o = ByteArrayOutputStream(); pic.compress(Bitmap.CompressFormat.JPEG, q, o); return o.toByteArray() }
            onTry("${pic.width} × ${pic.height}")
            var data = size(92)
            if (data.size > limit) {
                val low = size(68)
                if (low.size <= limit) { data = low; var a = 68; var z = 92; while (z - a > 3) { val m = (a + z) / 2; val d = size(m); if (d.size <= limit) { a = m; data = d } else z = m } }
                else { val k = Fit.imageScale(limit, low.size.toLong()); pic = scale(pic, max(1, (pic.width * k).toInt()), max(1, (pic.height * k).toInt())); return@repeat }
            }
            out.writeBytes(data); return pic.width to pic.height
        }
        throw Problem("This picture cannot be made that small")
    }

    data class Facts(val rows: List<Pair<String, String>>, val place: Pair<Double, Double>?)
    fun facts(f: File): Facts = runCatching {
        val e = ExifInterface(f); val r = ArrayList<Pair<String, String>>()
        val cam = listOfNotNull(e.getAttribute(ExifInterface.TAG_MAKE), e.getAttribute(ExifInterface.TAG_MODEL)).joinToString(" "); if (cam.isNotBlank()) r += "Camera" to cam
        e.getAttribute(ExifInterface.TAG_LENS_MODEL)?.let { r += "Lens" to it }
        val t = e.getAttributeDouble(ExifInterface.TAG_EXPOSURE_TIME, 0.0); val n = e.getAttributeDouble(ExifInterface.TAG_F_NUMBER, 0.0); val iso = e.getAttribute(ExifInterface.TAG_PHOTOGRAPHIC_SENSITIVITY); val mm = e.getAttributeDouble(ExifInterface.TAG_FOCAL_LENGTH, 0.0)
        val s = listOfNotNull(if (t > 0) (if (t < .5) "1/${Math.round(1 / t)} s" else "$t s") else null, if (n > 0) "f/%.1f".format(java.util.Locale.US, n) else null, iso?.let { "ISO $it" }, if (mm > 0) "%.1f mm".format(java.util.Locale.US, mm) else null)
        if (s.isNotEmpty()) r += "Exposure" to s.joinToString("  ")
        Facts(r, e.latLong?.let { it[0] to it[1] })
    }.getOrDefault(Facts(emptyList(), null))
}
