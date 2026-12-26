package app.media.engine

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.graphics.pdf.PdfRenderer
import android.os.ParcelFileDescriptor
import app.media.App
import app.media.data.Item
import app.media.data.Kind
import app.media.data.Thumbs
import com.tom_roush.harmony.awt.AWTColor
import com.tom_roush.pdfbox.cos.COSName
import com.tom_roush.pdfbox.io.MemoryUsageSetting
import com.tom_roush.pdfbox.multipdf.PDFMergerUtility
import com.tom_roush.pdfbox.pdmodel.PDDocument
import com.tom_roush.pdfbox.pdmodel.PDPage
import com.tom_roush.pdfbox.pdmodel.PDPageContentStream
import com.tom_roush.pdfbox.pdmodel.PDResources
import com.tom_roush.pdfbox.pdmodel.common.PDRectangle
import com.tom_roush.pdfbox.pdmodel.encryption.AccessPermission
import com.tom_roush.pdfbox.pdmodel.encryption.InvalidPasswordException
import com.tom_roush.pdfbox.pdmodel.encryption.StandardProtectionPolicy
import com.tom_roush.pdfbox.pdmodel.font.PDFont
import com.tom_roush.pdfbox.pdmodel.font.PDType0Font
import com.tom_roush.pdfbox.pdmodel.font.PDType1Font
import com.tom_roush.pdfbox.pdmodel.graphics.blend.BlendMode
import com.tom_roush.pdfbox.pdmodel.graphics.form.PDFormXObject
import com.tom_roush.pdfbox.pdmodel.graphics.image.JPEGFactory
import com.tom_roush.pdfbox.pdmodel.graphics.image.LosslessFactory
import com.tom_roush.pdfbox.pdmodel.graphics.image.PDImageXObject
import com.tom_roush.pdfbox.pdmodel.graphics.state.PDExtendedGraphicsState
import com.tom_roush.pdfbox.text.PDFTextStripper
import com.tom_roush.pdfbox.text.TextPosition
import com.tom_roush.pdfbox.util.Matrix as PMatrix
import java.io.ByteArrayOutputStream
import java.io.Closeable
import java.io.File
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/** Something drawn on a page. Positions are fractions of the page as it is seen, y down. */
sealed interface Mark {
    data class Ink(val points: List<Pt>, val width: Float, val colour: Int, val alpha: Float = 1f) : Mark
    data class Words(val x: Float, val y: Float, val text: String, /** Height of the letters as a fraction of the page height. */ val size: Float, val colour: Int = Color.BLACK, val bold: Boolean = false, val serif: Boolean = false) : Mark
    data class Box(val l: Float, val t: Float, val r: Float, val b: Float, val colour: Int, val alpha: Float = 1f, val multiply: Boolean = false) : Mark
    data class Picture(val l: Float, val t: Float, val r: Float, val b: Float, val bitmap: Bitmap) : Mark
    /** Truly removes what is under it: the page is turned into a picture with the area painted over. */
    data class Redact(val l: Float, val t: Float, val r: Float, val b: Float) : Mark
}

/** One page of the document being arranged: page [index] of [source], turned by [turn] degrees. */
data class PageRef(val source: Int, val index: Int, val turn: Int = 0, val id: Long = System.nanoTime() + index)

data class TextLine(val text: String, val l: Float, val t: Float, val r: Float, val b: Float, val bold: Boolean, val serif: Boolean)

/** Fits a box drawn by finger to the text: a swipe along a line takes the height of that line, and a bigger box grows over lines it covers partly, so that no half letters stay readable. */
fun snap(l: Float, t: Float, r: Float, b: Float, lines: List<TextLine>): TextLine {
    val near = lines.filter { it.l < r && it.r > l }; val m = (t + b) / 2
    val one = near.filter { m > it.t - .004f && m < it.b + .004f && b - t < (it.b - it.t) * 1.3f }.minByOrNull { kotlin.math.abs((it.t + it.b) / 2 - m) }
    if (one != null) return TextLine("", l, one.t, r, one.b, false, false)
    val hit = near.filter { minOf(b, it.b) - maxOf(t, it.t) > (it.b - it.t) * .25f }; val c = maxOf(0f, .01f - (b - t)) / 2
    return TextLine("", l, minOf(t - c, hit.minOfOrNull { it.t } ?: t), r, maxOf(b + c, hit.maxOfOrNull { it.b } ?: b), false, false)
}

/** Draws pages. PdfRenderer allows one open page at a time, hence the lock. */
class PdfView(fd: ParcelFileDescriptor) : Closeable {
    private val r = PdfRenderer(fd); val pages = r.pageCount; private var closed = false
    @Synchronized fun size(i: Int): Pair<Int, Int> = if (closed) 1 to 1 else r.openPage(i).use { it.width to it.height }
    /** Renders the part of page [i] between fractions [l],[t] and [rr],[b] into a bitmap [w] wide. */
    @Synchronized fun render(i: Int, w: Int, l: Float = 0f, t: Float = 0f, rr: Float = 1f, b: Float = 1f): Bitmap? = if (closed) null else r.openPage(i).use { p ->
        val k = w / (p.width * (rr - l)); val h = max(1, (p.height * (b - t) * k).roundToInt()); val out = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888); out.eraseColor(Color.WHITE)
        p.render(out, null, Matrix().apply { setScale(k, k); postTranslate(-l * p.width * k, -t * p.height * k) }, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY); out
    }
    @Synchronized override fun close() { if (!closed) { closed = true; r.close() } }
}

object Pdf {
    private val mem get() = MemoryUsageSetting.setupMixed(80_000_000).setTempDir(App.ctx.cacheDir)

    fun isLocked(f: File): Boolean = try { PDDocument.load(f, mem).use { false } } catch (_: InvalidPasswordException) { true } catch (_: Exception) { false }

    fun open(f: File, password: String = ""): PDDocument = try { PDDocument.load(f, password, mem).also { it.isAllSecurityToBeRemoved = true } }
    catch (_: InvalidPasswordException) { throw Problem("${f.name} needs a password") }
    catch (e: java.io.IOException) { throw Problem("${f.name} is not a readable PDF") }

    fun unlock(f: File, password: String, out: File) = open(f, password).use { it.save(out) }
    fun lock(f: File, password: String, out: File) = open(f).use { d ->
        d.protect(StandardProtectionPolicy(password, password, AccessPermission()).apply { encryptionKeyLength = 256; isPreferAES = true }); d.save(out)
    }

    fun merge(files: List<File>, out: File, progress: (Float) -> Unit = {}) = PDDocument(mem).use { d ->
        val m = PDFMergerUtility(); val open = ArrayList<PDDocument>()
        try { files.forEachIndexed { i, f -> val s = open(f); open += s; m.appendDocument(d, s); progress((i + 1f) / files.size) }; d.save(out) } finally { open.forEach { it.close() } }
    }

    /** Builds a PDF from pages in any order, from any of the [sources]. */
    fun arrange(sources: List<File>, pages: List<PageRef>, out: File) {
        if (pages.isEmpty()) throw Problem("A PDF needs at least one page")
        val open = sources.map { open(it) }
        try { PDDocument(mem).use { d -> for (p in pages) { val s = open[p.source].getPage(p.index); val n = d.importPage(s); n.resources = s.resources; n.mediaBox = s.mediaBox; n.cropBox = s.cropBox; n.rotation = (s.rotation + p.turn + 360) % 360 }; d.save(out) } } finally { open.forEach { it.close() } }
    }

    /** "1-3, 5, 8-" -> zero-based page groups. */
    fun ranges(t: String, count: Int): List<List<Int>> = t.split(',', ';').map { it.trim() }.filter { it.isNotEmpty() }.map { p ->
        val a = p.split('-', '–').map { it.trim() }; fun n(s: String, d: Int) = if (s.isEmpty()) d else s.toIntOrNull() ?: throw Problem("\"$p\" is not a page range")
        val x = n(a[0], 1); val y = if (a.size > 1) n(a[1], count) else x; if (a.size > 2 || x < 1 || y > count || x > y) throw Problem("\"$p\" does not fit a document with $count pages"); (x - 1..y - 1).toList()
    }.ifEmpty { throw Problem("Type which pages, for example 1-3, 5") }

    fun split(f: File, groups: List<List<Int>>, name: (Int) -> File): List<File> = groups.mapIndexed { i, g -> name(i).also { arrange(listOf(f), g.map { p -> PageRef(0, p) }, it) } }

    fun fromImages(items: List<Item>, a4: Boolean, out: File, progress: (Float) -> Unit) = PDDocument(mem).use { d ->
        items.forEachIndexed { n, i ->
            val b = Images.decode(i, 3000); val iw = b.width.toFloat(); val ih = b.height.toFloat()
            val box = if (a4) (if (iw > ih) PDRectangle(PDRectangle.A4.height, PDRectangle.A4.width) else PDRectangle.A4) else (72f / 200).let { k -> PDRectangle(iw * k, ih * k) }
            val p = PDPage(box); d.addPage(p); val m = if (a4) 28f else 0f; val k = min((box.width - 2 * m) / iw, (box.height - 2 * m) / ih)
            val x = if (b.hasAlpha()) LosslessFactory.createFromImage(d, b) else JPEGFactory.createFromImage(d, b, .88f)
            PDPageContentStream(d, p).use { it.drawImage(x, (box.width - iw * k) / 2, (box.height - ih * k) / 2, iw * k, ih * k) }
            b.recycle(); progress((n + 1f) / items.size)
        }
        d.save(out)
    }

    /** Shrinks the pictures inside a PDF and leaves its text sharp and searchable. */
    fun shrinkImages(f: File, maxSide: Int, quality: Float, out: File, progress: (Float) -> Unit = {}) = open(f).use { d ->
        val done = HashMap<Any, PDImageXObject?>(); val n = d.numberOfPages
        fun walk(r: PDResources?, depth: Int) {
            if (r == null || depth > 4) return
            for (name in r.xObjectNames.toList()) {
                if (r.isImageXObject(name)) {
                    val key: Any = r.cosObject.getCOSDictionary(COSName.XOBJECT)?.getItem(name) ?: continue
                    val small = done.getOrPut(key) { runCatching {
                        val x = r.getXObject(name) as PDImageXObject; if (x.isStencil || x.width * x.height < 20_000) return@runCatching null
                        val b = x.image ?: return@runCatching null; val k = min(1f, maxSide.toFloat() / max(b.width, b.height))
                        val s = if (k < 1) Images.scale(b, max(1, (b.width * k).toInt()), max(1, (b.height * k).toInt())) else b
                        val y = if (x.softMask != null || b.hasAlpha() && x.mask != null) LosslessFactory.createFromImage(d, s) else JPEGFactory.createFromImage(d, Images.flat(s), quality)
                        if (y.cosObject.length < x.cosObject.length) y else null
                    }.getOrNull() }
                    if (small != null) r.put(name, small)
                } else runCatching { (r.getXObject(name) as? PDFormXObject)?.let { walk(it.resources, depth + 1) } }
            }
        }
        d.pages.forEachIndexed { i, p -> walk(p.resources, 0); progress((i + 1f) / n) }
        d.save(out)
    }

    /** Last resort for size: every page becomes a picture. */
    fun flatten(f: File, dpi: Int, quality: Float, out: File, progress: (Float) -> Unit = {}) = PdfView(ParcelFileDescriptor.open(f, ParcelFileDescriptor.MODE_READ_ONLY)).use { v -> PDDocument(mem).use { d ->
        for (i in 0 until v.pages) { val (w, h) = v.size(i); val b = v.render(i, max(1, w * dpi / 72)) ?: continue; b.setHasAlpha(false); val p = PDPage(PDRectangle(w.toFloat(), h.toFloat())); d.addPage(p)
            PDPageContentStream(d, p).use { it.drawImage(JPEGFactory.createFromImage(d, b, quality), 0f, 0f, w.toFloat(), h.toFloat()) }; b.recycle(); progress((i + 1f) / v.pages) }
        d.save(out)
    } }

    /** Returns a sentence saying what it took. */
    fun fit(f: File, limit: Long, out: File, progress: (Float) -> Unit): String {
        val steps = listOf<Pair<String, (File) -> Unit>>(
            "pictures inside made smaller" to { o -> shrinkImages(f, 2000, .72f, o, progress) }, "pictures inside made smaller" to { o -> shrinkImages(f, 1300, .55f, o, progress) }, "pictures inside made much smaller" to { o -> shrinkImages(f, 800, .4f, o, progress) },
            "pages turned into pictures, so the text can no longer be selected" to { o -> flatten(f, 130, .55f, o, progress) }, "pages turned into small pictures, so the text can no longer be selected" to { o -> flatten(f, 90, .4f, o, progress) })
        for ((what, step) in steps) { step(out); if (out.length() in 1..limit) return what }
        out.delete(); throw Problem("This PDF cannot be made small enough. Try splitting it.")
    }

    // --- text

    fun text(f: File, page: Int? = null): String = open(f).use { d -> PDFTextStripper().apply { if (page != null) { startPage = page + 1; endPage = page + 1 } }.getText(d) }

    /** Lines of text with their place on the page, as fractions of what is seen. */
    fun lines(f: File, page: Int): List<TextLine> = open(f).use { d ->
        val out = ArrayList<TextLine>(); val p = d.getPage(page); val turned = p.rotation % 180 != 0; val w = if (turned) p.cropBox.height else p.cropBox.width; val h = if (turned) p.cropBox.width else p.cropBox.height
        object : PDFTextStripper() {
            override fun writeString(text: String, pos: MutableList<TextPosition>) {
                if (text.isBlank()) return
                val a = pos.first(); val z = pos.last(); val size = pos.maxOf { max(it.heightDir * 1.35f, it.fontSizeInPt * .72f) }; val name = a.font?.name?.lowercase() ?: ""
                out += TextLine(text.trimEnd(), a.xDirAdj / w, (a.yDirAdj - size) / h, (z.xDirAdj + z.widthDirAdj) / w, (a.yDirAdj + size * .28f) / h, "bold" in name || "black" in name || "semibold" in name, "times" in name || "serif" in name && "sans" !in name || "roman" in name || "georgia" in name || "garamond" in name || "cmr" in name)
            }
        }.apply { sortByPosition = true; startPage = page + 1; endPage = page + 1 }.getText(d)
        out
    }

    /** Pages that contain [q]. */
    fun search(f: File, q: String, found: (Int) -> Unit) = open(f).use { d -> for (i in 0 until d.numberOfPages) { if (Thread.interrupted()) return@use; if (PDFTextStripper().apply { startPage = i + 1; endPage = i + 1 }.getText(d).contains(q, true)) found(i) } }

    private fun font(d: PDDocument, m: Mark.Words, cache: HashMap<String, PDFont>): PDFont {
        val std = when { m.serif && m.bold -> PDType1Font.TIMES_BOLD; m.serif -> PDType1Font.TIMES_ROMAN; m.bold -> PDType1Font.HELVETICA_BOLD; else -> PDType1Font.HELVETICA }
        if (runCatching { std.encode(m.text.replace("\n", "")) }.isSuccess) return std
        // Letters outside Latin: embed the phone's own font instead
        return cache.getOrPut("sys${m.bold}") { val f = listOf("Roboto-Regular.ttf", "NotoSans-Regular.ttf", "DroidSans.ttf").map { File("/system/fonts", it) }.first { it.exists() }; PDType0Font.load(d, f) }
    }

    /** Writes [marks] (by page) into a copy of the PDF. */
    fun apply(f: File, marks: Map<Int, List<Mark>>, out: File) {
        val redacted = marks.filter { m -> m.value.any { it is Mark.Redact } }.keys
        val view = if (redacted.isEmpty()) null else PdfView(ParcelFileDescriptor.open(f, ParcelFileDescriptor.MODE_READ_ONLY)); val fonts = HashMap<String, PDFont>()
        try { open(f).use { d ->
            for ((n, list) in marks) {
                if (n in redacted) {
                    // The whole page is rebuilt as a picture. Covering text with a box would leave it readable underneath.
                    val p = d.getPage(n); val (w, h) = view!!.size(n); val b = view.render(n, w * 200 / 72)!!; val c = Canvas(b); val black = Paint()
                    list.filterIsInstance<Mark.Redact>().forEach { c.drawRect(it.l * b.width, it.t * b.height, it.r * b.width, it.b * b.height, black) }; b.setHasAlpha(false)
                    p.cosObject.removeItem(COSName.CONTENTS); p.cosObject.removeItem(COSName.ANNOTS); p.resources = PDResources(); p.rotation = 0; val r = PDRectangle(w.toFloat(), h.toFloat()); p.mediaBox = r; p.cropBox = r
                    PDPageContentStream(d, p).use { it.drawImage(JPEGFactory.createFromImage(d, b, .85f), 0f, 0f, r.width, r.height) }
                }
                val p = d.getPage(n); val box = p.cropBox; val rot = ((p.rotation % 360) + 360) % 360; val w = if (rot % 180 != 0) box.height else box.width; val h = if (rot % 180 != 0) box.width else box.height
                PDPageContentStream(d, p, PDPageContentStream.AppendMode.APPEND, true, true).use { s ->
                    // From here on: the page as it is seen, origin bottom left
                    val a = Math.toRadians(rot.toDouble()); val at = when (rot) { 90 -> box.width to 0f; 180 -> box.width to box.height; 270 -> 0f to box.height; else -> 0f to 0f }
                    s.transform(PMatrix(Math.cos(a).toFloat(), Math.sin(a).toFloat(), -Math.sin(a).toFloat(), Math.cos(a).toFloat(), box.lowerLeftX + at.first, box.lowerLeftY + at.second))
                    for (m in list) { s.saveGraphicsState()
                        fun look(alpha: Float, mult: Boolean) { if (alpha < 1f || mult) s.setGraphicsStateParameters(PDExtendedGraphicsState().apply { strokingAlphaConstant = alpha; nonStrokingAlphaConstant = alpha; if (mult) blendMode = BlendMode.MULTIPLY }) }
                        fun col(c: Int) = AWTColor(Color.red(c), Color.green(c), Color.blue(c))
                        when (m) {
                            is Mark.Ink -> if (m.points.isNotEmpty()) { look(m.alpha, m.alpha < 1f); s.setStrokingColor(col(m.colour)); s.setLineWidth(m.width * w); s.setLineCapStyle(1); s.setLineJoinStyle(1)
                                val q = m.points; s.moveTo(q[0].x * w, h - q[0].y * h); if (q.size == 1) s.lineTo(q[0].x * w + .1f, h - q[0].y * h); for (i in 1 until q.size) s.lineTo(q[i].x * w, h - q[i].y * h); s.stroke() }
                            is Mark.Box -> { look(m.alpha, m.multiply); s.setNonStrokingColor(col(m.colour)); s.addRect(m.l * w, h - m.b * h, (m.r - m.l) * w, (m.b - m.t) * h); s.fill() }
                            is Mark.Picture -> s.drawImage(if (m.bitmap.hasAlpha()) LosslessFactory.createFromImage(d, m.bitmap) else JPEGFactory.createFromImage(d, m.bitmap, .9f), m.l * w, h - m.b * h, (m.r - m.l) * w, (m.b - m.t) * h)
                            is Mark.Words -> { val fn = font(d, m, fonts); val size = m.size * h; s.setNonStrokingColor(col(m.colour))
                                m.text.lines().forEachIndexed { i, l -> s.beginText(); s.setFont(fn, size); s.newLineAtOffset(m.x * w, h - m.y * h - size * (.95f + i * 1.2f)); s.showText(l.filter { c -> c >= ' ' }); s.endText() } }
                            is Mark.Redact -> {}
                        }
                        s.restoreGraphicsState()
                    }
                }
            }
            d.save(out)
        } } finally { view?.close() }
    }

    fun stamp(f: File, watermark: String?, numbers: Boolean, out: File) {
        PdfView(ParcelFileDescriptor.open(f, ParcelFileDescriptor.MODE_READ_ONLY)).use { it.pages }
        open(f).use { d -> d.pages.forEachIndexed { n, p ->
            val b = p.cropBox; PDPageContentStream(d, p, PDPageContentStream.AppendMode.APPEND, true, true).use { s ->
                if (!watermark.isNullOrBlank()) { val fn = PDType1Font.HELVETICA_BOLD; val t = watermark.filter { c -> runCatching { fn.encode(c.toString()) }.isSuccess }; val len = fn.getStringWidth(t) / 1000; val size = min(b.width, b.height) * .9f / max(len, 1f); val a = Math.atan2(b.height.toDouble(), b.width.toDouble())
                    s.saveGraphicsState(); s.setGraphicsStateParameters(PDExtendedGraphicsState().apply { nonStrokingAlphaConstant = .16f }); s.setNonStrokingColor(AWTColor(0, 0, 0)); s.beginText(); s.setFont(fn, size)
                    s.setTextMatrix(PMatrix(Math.cos(a).toFloat(), Math.sin(a).toFloat(), -Math.sin(a).toFloat(), Math.cos(a).toFloat(), b.lowerLeftX + b.width / 2 - (Math.cos(a) * len * size / 2).toFloat(), b.lowerLeftY + b.height / 2 - (Math.sin(a) * len * size / 2).toFloat())); s.showText(t); s.endText(); s.restoreGraphicsState() }
                if (numbers) { val t = "${n + 1}"; val fn = PDType1Font.HELVETICA; s.beginText(); s.setFont(fn, 10f); s.newLineAtOffset(b.lowerLeftX + b.width / 2 - fn.getStringWidth(t) / 200, b.lowerLeftY + 20); s.showText(t); s.endText() }
            }
        }; d.save(out) }
    }

    // --- form fields

    data class FormField(val name: String, val value: String, val kind: String, val options: List<String>)
    fun form(f: File): List<FormField> = open(f).use { d -> d.documentCatalog.acroForm?.fieldTree?.mapNotNull { x -> when (x) {
        is com.tom_roush.pdfbox.pdmodel.interactive.form.PDTextField -> FormField(x.fullyQualifiedName, x.value ?: "", "text", emptyList())
        is com.tom_roush.pdfbox.pdmodel.interactive.form.PDCheckBox -> FormField(x.fullyQualifiedName, if (x.isChecked) "on" else "", "check", emptyList())
        is com.tom_roush.pdfbox.pdmodel.interactive.form.PDRadioButton -> FormField(x.fullyQualifiedName, x.value ?: "", "choice", x.onValues.toList())
        is com.tom_roush.pdfbox.pdmodel.interactive.form.PDChoice -> FormField(x.fullyQualifiedName, x.value.firstOrNull() ?: "", "choice", x.options)
        else -> null } }.orEmpty() }
    fun fill(f: File, values: Map<String, String>, out: File) = open(f).use { d ->
        val form = d.documentCatalog.acroForm ?: throw Problem("This PDF has no form fields")
        for ((k, v) in values) runCatching { when (val x = form.getField(k)) { is com.tom_roush.pdfbox.pdmodel.interactive.form.PDCheckBox -> if (v == "on") x.check() else x.unCheck(); null -> {}; else -> x.setValue(v) } }.onFailure { throw Problem("The field \"$k\" would not take that value") }
        d.save(out)
    }
}
