package app.media.engine

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Typeface
import android.graphics.pdf.PdfDocument
import android.text.SpannableStringBuilder
import android.text.Spanned
import android.text.StaticLayout
import android.text.TextPaint
import android.text.style.StyleSpan
import android.text.style.UnderlineSpan
import app.media.data.Item
import app.media.data.Thumbs
import org.xmlpull.v1.XmlPullParser
import java.io.ByteArrayInputStream
import java.io.File
import java.time.LocalDateTime
import java.time.format.DateTimeFormatter
import java.util.Locale
import java.util.zip.ZipInputStream
import kotlin.math.max
import kotlin.math.min

data class Run(val text: String, val bold: Boolean = false, val italic: Boolean = false, val underline: Boolean = false)
sealed interface Block {
    /** [level] 0 is body text, 1 the largest heading. */
    data class Para(val runs: List<Run>, val level: Int = 0, val bullet: Boolean = false, val indent: Int = 0) : Block { val text get() = runs.joinToString("") { it.text } }
    data class Table(val rows: List<List<String>>) : Block
    class Picture(val data: ByteArray) : Block
    /** A new sheet or slide. */
    data class Part(val name: String) : Block
}

/** Reads the content of Word, Excel, PowerPoint and OpenDocument files. It aims for the content, not for a copy of the layout. */
object Office {
    private const val MAX_ROWS = 20_000
    private const val MAX_PART = 200_000_000L

    fun read(i: Item): List<Block> = when (i.ext) {
        "docx", "xlsx", "pptx", "odt", "ods", "odp", "epub" -> { val z = unzip(i); try { when (i.ext) { "docx" -> docx(z); "xlsx" -> xlsx(z); "pptx" -> pptx(z); "epub" -> epub(z); else -> odf(z) } } catch (e: Problem) { throw e } catch (e: Exception) { android.util.Log.e("Media", "office", e); throw Problem("${i.name} is damaged or protected with a password") } }
        "doc", "xls", "ppt" -> throw Problem("This is the old Office format from before 2007. Media reads the newer ${i.ext}x files.")
        "rtf" -> rtf(text(i))
        "csv", "tsv" -> listOf(Block.Table(csv(text(i), i.ext == "tsv")))
        "html", "htm" -> html(text(i))
        else -> text(i).lines().map { Block.Para(listOf(Run(it))) }
    }.ifEmpty { listOf(Block.Para(listOf(Run("This document is empty.")))) }

    fun bytes(i: Item): ByteArray = if (i.vaultId != null) Vault.readAll(i) else i.file.readBytes()

    /** Text files come as UTF-8, UTF-16 with a mark, or old Windows text. */
    fun text(i: Item): String { val b = bytes(i); return decode(b) }
    fun decode(b: ByteArray): String = when {
        b.size >= 3 && b[0] == 0xEF.toByte() && b[1] == 0xBB.toByte() && b[2] == 0xBF.toByte() -> String(b, 3, b.size - 3)
        b.size >= 2 && b[0] == 0xFF.toByte() && b[1] == 0xFE.toByte() -> String(b, 2, b.size - 2, Charsets.UTF_16LE)
        b.size >= 2 && b[0] == 0xFE.toByte() && b[1] == 0xFF.toByte() -> String(b, 2, b.size - 2, Charsets.UTF_16BE)
        else -> runCatching { Charsets.UTF_8.newDecoder().decode(java.nio.ByteBuffer.wrap(b)).toString() }.getOrElse { String(b, charset("windows-1252")) }
    }

    private fun unzip(i: Item): Map<String, ByteArray> {
        val out = HashMap<String, ByteArray>(); var total = 0L
        val s = if (i.vaultId != null) ByteArrayInputStream(bytes(i)) else i.file.inputStream()
        ZipInputStream(s.buffered()).use { z -> while (true) { val e = z.nextEntry ?: break; if (e.isDirectory) continue
            if (listOf(".xml", ".rels", ".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp", ".xhtml", ".html", ".htm", ".opf").none { e.name.endsWith(it, true) }) continue
            val o = java.io.ByteArrayOutputStream(); val buf = ByteArray(1 shl 16); while (true) { val n = z.read(buf); if (n < 0) break; total += n; if (total > MAX_PART) throw Problem("This document is too big to open here"); o.write(buf, 0, n) }; out[e.name] = o.toByteArray() } }
        if (out.isEmpty()) throw Problem("${i.name} is damaged or protected with a password"); return out
    }

    private fun parser(b: ByteArray): XmlPullParser = android.util.Xml.newPullParser().apply { setFeature(XmlPullParser.FEATURE_PROCESS_NAMESPACES, true); setInput(ByteArrayInputStream(b), null) }
    /** Attribute by local name, whatever prefix the file uses. */
    private fun XmlPullParser.at(n: String): String? { for (k in 0 until attributeCount) if (getAttributeName(k) == n) return getAttributeValue(k); return null }
    private inline fun XmlPullParser.walk(f: (Int) -> Unit) { var e = eventType; while (e != XmlPullParser.END_DOCUMENT) { f(e); e = next() } }
    private fun on(p: XmlPullParser) = p.at("val").let { it == null || it != "0" && it != "false" && it != "none" }

    private fun rels(z: Map<String, ByteArray>, part: String): Map<String, String> { val dir = part.substringBeforeLast('/', ""); val b = z["$dir/_rels/${part.substringAfterLast('/')}.rels"] ?: return emptyMap(); val m = HashMap<String, String>()
        parser(b).let { p -> p.walk { if (it == XmlPullParser.START_TAG && p.name == "Relationship" && p.at("TargetMode") != "External") m[p.at("Id") ?: ""] = path(dir, p.at("Target") ?: "") } }; return m }
    private fun path(dir: String, t: String): String { if (t.startsWith("/")) return t.drop(1); val l = ArrayList(dir.split('/').filter { it.isNotEmpty() }); for (s in t.split('/')) when (s) { "..", -> l.removeLastOrNull(); ".", "" -> {}; else -> l += s }; return l.joinToString("/") }

    private fun docx(z: Map<String, ByteArray>): List<Block> {
        val levels = HashMap<String, Int>()
        z["word/styles.xml"]?.let { b -> val p = parser(b); var id = ""; p.walk { if (it == XmlPullParser.START_TAG) when (p.name) { "style" -> id = p.at("styleId") ?: ""; "name" -> { val n = p.at("val")?.lowercase() ?: ""; if (n.startsWith("heading ")) n.removePrefix("heading ").toIntOrNull()?.let { l -> levels[id] = min(l, 4) } else if (n == "title") levels[id] = 1 } } } }
        val main = "word/document.xml"; val r = rels(z, main); val out = ArrayList<Block>(); val p = parser(z[main] ?: throw Problem("This is not a Word document"))
        var runs = ArrayList<Run>(); var level = 0; var bullet = false; var indent = 0; var b = false; var i = false; var u = false; var inRun = false; var depth = 0; var rows = ArrayList<List<String>>(); var row = ArrayList<String>(); val cell = StringBuilder(); var fallback = 0
        p.walk { e -> if (e == XmlPullParser.START_TAG) { if (fallback == 0) when (p.name) {
            "Fallback" -> fallback++ // the same drawing again, for old programs
            "tbl" -> { depth++; if (depth == 1) rows = ArrayList() }; "tr" -> if (depth == 1) row = ArrayList(); "tc" -> if (depth == 1) cell.clear()
            "p" -> { runs = ArrayList(); level = 0; bullet = false; indent = 0 }
            "pStyle" -> level = levels[p.at("val")] ?: 0; "numPr" -> bullet = true; "ilvl" -> indent = p.at("val")?.toIntOrNull() ?: 0
            "r" -> { inRun = true; b = false; i = false; u = false }
            "b" -> if (inRun) b = on(p); "i" -> if (inRun) i = on(p); "u" -> if (inRun) u = on(p)
            "t" -> if (inRun) runs += Run(p.nextText(), b, i, u); "tab" -> if (inRun) runs += Run("\t"); "br", "cr" -> if (inRun) runs += Run("\n")
            "blip" -> r[p.at("embed")]?.let { z[it] }?.let { if (depth == 0) out += Block.Picture(it) }
        } } else if (e == XmlPullParser.END_TAG) when (p.name) {
            "Fallback" -> fallback--; "r" -> inRun = false
            "p" -> if (fallback == 0) { val t = Block.Para(runs, level, bullet, indent); if (depth == 0) { if (t.text.isNotEmpty() || (out.lastOrNull() as? Block.Para)?.text?.isNotEmpty() == true) out += t } else { if (cell.isNotEmpty()) cell.append('\n'); cell.append(t.text) } }
            "tc" -> if (depth == 1) row += cell.toString(); "tr" -> if (depth == 1) rows += row; "tbl" -> { if (depth == 1) out += Block.Table(rows); depth-- }
        } }
        return out
    }

    private fun xlsx(z: Map<String, ByteArray>): List<Block> {
        val shared = ArrayList<String>(); z["xl/sharedStrings.xml"]?.let { b -> val p = parser(b); val s = StringBuilder(); var ph = false; p.walk { if (it == XmlPullParser.START_TAG) when (p.name) { "si" -> s.clear(); "rPh" -> ph = true; "t" -> { val t = p.nextText(); if (!ph) s.append(t) } } else if (it == XmlPullParser.END_TAG) when (p.name) { "si" -> shared += s.toString(); "rPh" -> ph = false } } }
        val custom = HashMap<Int, String>(); val fmt = ArrayList<Int>()
        z["xl/styles.xml"]?.let { b -> val p = parser(b); var xfs = false; p.walk { if (it == XmlPullParser.START_TAG) when (p.name) { "numFmt" -> custom[p.at("numFmtId")?.toIntOrNull() ?: -1] = p.at("formatCode") ?: ""; "cellXfs" -> xfs = true; "xf" -> if (xfs) fmt += p.at("numFmtId")?.toIntOrNull() ?: 0 } else if (it == XmlPullParser.END_TAG && p.name == "cellXfs") xfs = false } }
        val book = "xl/workbook.xml"; val r = rels(z, book); val sheets = ArrayList<Pair<String, String>>(); var d1904 = false
        parser(z[book] ?: throw Problem("This is not an Excel file")).let { p -> p.walk { if (it == XmlPullParser.START_TAG) { if (p.name == "sheet" && p.at("state") != "hidden" && p.at("state") != "veryHidden") r[p.getAttributeValue("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id") ?: p.at("id")]?.let { t -> sheets += (p.at("name") ?: "Sheet") to t }; if (p.name == "workbookPr") d1904 = p.at("date1904") == "1" } } }
        fun number(v: String, style: Int): String { val n = v.toDoubleOrNull() ?: return v; val id = fmt.getOrElse(style) { 0 }; val c = custom[id]?.replace(Regex("\"[^\"]*\"|\\[[^]]*]|\\\\."), "")
            val time = id in 18..21 || id in 45..47 || c != null && c.contains(Regex("[hs]", RegexOption.IGNORE_CASE)); val date = id in 14..17 || id == 22 || c != null && c.contains(Regex("[yd]", RegexOption.IGNORE_CASE))
            if (date || time) return runCatching { val t = LocalDateTime.of(if (d1904) 1904 else 1899, if (d1904) 1 else 12, if (d1904) 1 else 30, 0, 0).plusSeconds(Math.round(n * 86400)); t.format(DateTimeFormatter.ofPattern(if (date && time || id == 22) "yyyy-MM-dd HH:mm" else if (date) "yyyy-MM-dd" else "HH:mm:ss")) }.getOrDefault(v)
            if (id == 9 || id == 10 || c?.contains('%') == true) return plain(n * 100, if (id == 9) 0 else 2) + " %"
            return plain(n, when { id == 1 || id == 3 -> 0; id == 2 || id == 4 -> 2; else -> 10 }) }
        val out = ArrayList<Block>()
        for ((name, file) in sheets) { val p = parser(z[file] ?: continue); val rows = ArrayList<List<String>>(); var row = ArrayList<String>(); var col = 0; var type = ""; var style = 0; var v = ""; var cut = false; var next = 1
            p.walk { e -> if (e == XmlPullParser.START_TAG) when (p.name) {
                "row" -> { row = ArrayList(); val n = p.at("r")?.toIntOrNull() ?: next; while (next < n && next - 1 < MAX_ROWS && n - next < 200) { rows += emptyList<String>(); next++ }; next = n + 1 }
                "c" -> { val a = p.at("r"); col = if (a == null) row.size else a.takeWhile { it.isLetter() }.fold(0) { s, c -> s * 26 + (c.uppercaseChar() - 'A' + 1) } - 1; type = p.at("t") ?: ""; style = p.at("s")?.toIntOrNull() ?: 0; v = "" }
                "v" -> v = p.nextText(); "t" -> v += p.nextText()
            } else if (e == XmlPullParser.END_TAG) when (p.name) { "c" -> if (col < 512) { while (row.size < col) row += ""; row += when (type) { "s" -> shared.getOrElse(v.toIntOrNull() ?: -1) { "" }; "b" -> if (v == "1") "TRUE" else "FALSE"; "str", "inlineStr", "e", "d" -> v; else -> if (v.isEmpty()) "" else number(v, style) } }
                "row" -> if (rows.size < MAX_ROWS) rows += row else cut = true } }
            while (rows.isNotEmpty() && rows.last().all { it.isBlank() }) rows.removeAt(rows.lastIndex)
            out += Block.Part(name); if (rows.isEmpty()) out += Block.Para(listOf(Run("This sheet is empty."))) else out += Block.Table(rows); if (cut) out += Block.Para(listOf(Run("Only the first $MAX_ROWS rows are shown.", italic = true))) }
        return out
    }
    private fun plain(n: Double, digits: Int): String = java.math.BigDecimal(n).setScale(digits, java.math.RoundingMode.HALF_UP).let { if (digits == 10) it.stripTrailingZeros() else it }.toPlainString()

    private fun pptx(z: Map<String, ByteArray>): List<Block> {
        val main = "ppt/presentation.xml"; val r = rels(z, main); val order = ArrayList<String>(); parser(z[main] ?: throw Problem("This is not a PowerPoint file")).let { p -> p.walk { if (it == XmlPullParser.START_TAG && p.name == "sldId") r[p.getAttributeValue("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id")]?.let { t -> order += t } } }
        val out = ArrayList<Block>()
        order.forEachIndexed { n, s -> out += Block.Part("Slide ${n + 1}"); val rel = rels(z, s); val p = parser(z[s] ?: return@forEachIndexed); var title = false; var runs = ArrayList<Run>(); var lvl = 0; var table = false; var rows = ArrayList<List<String>>(); var row = ArrayList<String>(); val cell = StringBuilder(); var b = false; var i = false
            p.walk { e -> if (e == XmlPullParser.START_TAG) when (p.name) { "sp" -> title = false; "ph" -> title = p.at("type").let { it == "title" || it == "ctrTitle" }; "tbl" -> { table = true; rows = ArrayList() }; "tr" -> row = ArrayList(); "tc" -> cell.clear()
                "p" -> { runs = ArrayList(); lvl = 0 }; "pPr" -> lvl = p.at("lvl")?.toIntOrNull() ?: 0; "rPr" -> { b = p.at("b") == "1"; i = p.at("i") == "1" }; "r" -> { b = false; i = false }; "t" -> runs += Run(p.nextText(), b, i); "br" -> runs += Run("\n"); "blip" -> rel[p.at("embed")]?.let { z[it] }?.let { out += Block.Picture(it) } }
            else if (e == XmlPullParser.END_TAG) when (p.name) { "p" -> { val t = Block.Para(runs, if (title) 2 else 0, false, lvl); if (table) { if (cell.isNotEmpty()) cell.append('\n'); cell.append(t.text) } else if (t.text.isNotBlank()) out += t }; "tc" -> row += cell.toString(); "tr" -> rows += row; "tbl" -> { table = false; out += Block.Table(rows) } } } }
        return out
    }

    private fun odf(z: Map<String, ByteArray>): List<Block> {
        val p = parser(z["content.xml"] ?: throw Problem("This document has no content")); val out = ArrayList<Block>(); val bold = HashSet<String>(); val ital = HashSet<String>(); var st = ""; var runs = ArrayList<Run>(); var level = 0; var list = 0; var inP = 0; val spans = ArrayDeque<String>(); var depth = 0; var rows = ArrayList<List<String>>(); var row = ArrayList<String>(); val cell = StringBuilder(); var again = 1; var rowAgain = 1; var skip = 0
        fun add(t: String) { if (inP > 0 && skip == 0) runs += Run(t, spans.any { it in bold }, spans.any { it in ital }) }
        p.walk { e -> when (e) {
            XmlPullParser.START_TAG -> when (p.name) { "style" -> st = p.at("name") ?: ""; "text-properties" -> { if (p.at("font-weight") == "bold") bold += st; if (p.at("font-style") == "italic") ital += st }
                "h", "p" -> { if (inP++ == 0) { runs = ArrayList(); level = if (p.name == "h") min(4, p.at("outline-level")?.toIntOrNull() ?: 1) else 0 } }; "span" -> spans.addLast(p.at("style-name") ?: ""); "annotation", "note", "notes", "tracked-changes" -> skip++
                "s" -> add(" ".repeat((p.at("c")?.toIntOrNull() ?: 1).coerceAtMost(200))); "tab" -> add("\t"); "line-break" -> add("\n"); "list" -> list++
                "table" -> { depth++; if (depth == 1) { rows = ArrayList(); p.at("name")?.let { if (z.keys.none { k -> k.startsWith("word") } && p.namespace.contains("table")) out += Block.Part(it) } } }; "table-row" -> if (depth == 1) { row = ArrayList(); rowAgain = p.at("number-rows-repeated")?.toIntOrNull() ?: 1 }
                "table-cell", "covered-table-cell" -> if (depth == 1) { cell.clear(); again = p.at("number-columns-repeated")?.toIntOrNull() ?: 1 }; "page" -> out += Block.Part(p.at("name")?.replace("page", "Slide ") ?: "Slide"); "image" -> p.at("href")?.let { z[it.removePrefix("./")] }?.let { if (skip == 0) out += Block.Picture(it) } }
            XmlPullParser.TEXT -> if (inP > 0) add(p.text.replace(Regex("\\s+"), " "))
            XmlPullParser.END_TAG -> when (p.name) { "span" -> spans.removeLastOrNull(); "list" -> list--; "annotation", "note", "notes", "tracked-changes" -> skip--
                "h", "p" -> if (--inP == 0 && skip == 0) { val t = Block.Para(runs, level, list > 0, max(0, list - 1)); if (depth > 0) { if (cell.isNotEmpty()) cell.append('\n'); cell.append(t.text) } else if (t.text.isNotBlank()) out += t }
                "table-cell", "covered-table-cell" -> if (depth == 1) { val t = cell.toString(); if (t.isNotEmpty() || again < 50) repeat(min(again, 512)) { row += t } }
                "table-row" -> if (depth == 1) { val r = row.dropLastWhile { it.isEmpty() }; if (r.isNotEmpty() || rowAgain < 50) repeat(min(rowAgain, 1000)) { if (rows.size < MAX_ROWS) rows += r } }
                "table" -> { if (depth == 1) { while (rows.isNotEmpty() && rows.last().isEmpty()) rows.removeAt(rows.lastIndex); if (rows.isNotEmpty()) out += Block.Table(rows) }; depth-- } } } }
        return out
    }

    private fun epub(z: Map<String, ByteArray>): List<Block> { val opf = z.keys.firstOrNull { it.endsWith(".opf") } ?: throw Problem("This book cannot be read"); val dir = opf.substringBeforeLast('/', ""); val files = HashMap<String, String>(); val order = ArrayList<String>(); val p = parser(z[opf]!!)
        p.walk { if (it == XmlPullParser.START_TAG) when (p.name) { "item" -> files[p.at("id") ?: ""] = path(dir, java.net.URLDecoder.decode(p.at("href") ?: "", "UTF-8")); "itemref" -> files[p.at("idref")]?.let { f -> order += f } } }; return order.flatMap { f -> z[f]?.let { html(decode(it)) } ?: emptyList() } }

    private fun html(s: String): List<Block> { val clean = s.replace(Regex("(?is)<(script|style|head)\\b.*?</\\1>"), ""); val t = android.text.Html.fromHtml(clean, android.text.Html.FROM_HTML_MODE_LEGACY); val out = ArrayList<Block>(); var a = 0
        while (a < t.length) { var b = t.indexOf('\n', a); if (b < 0) b = t.length; if (b > a) { val runs = ArrayList<Run>(); var x = a; var big = 0f; while (x < b) { val y = t.nextSpanTransition(x, b, Any::class.java); val st = t.getSpans(x, y, StyleSpan::class.java); t.getSpans(x, y, android.text.style.RelativeSizeSpan::class.java).forEach { big = max(big, it.sizeChange) }; runs += Run(t.subSequence(x, y).toString().replace("\uFFFC", ""), st.any { it.style and Typeface.BOLD != 0 }, st.any { it.style and Typeface.ITALIC != 0 }); x = y }
            if (runs.any { it.text.isNotBlank() }) out += Block.Para(runs, when { big >= 1.45f -> 1; big >= 1.25f -> 2; big >= 1.15f -> 3; else -> 0 }) }; a = b + 1 }; return out }

    private fun rtf(s: String): List<Block> { val out = StringBuilder(); var i = 0; val skip = ArrayDeque<Boolean>().apply { addLast(false) }; val hidden = setOf("fonttbl", "colortbl", "stylesheet", "info", "pict", "header", "footer", "listtable", "listoverridetable", "generator", "themedata", "datastore", "latentstyles", "rsidtbl")
        while (i < s.length) { val c = s[i]; when {
            c == '{' -> { skip.addLast(skip.last()); i++ }; c == '}' -> { if (skip.size > 1) skip.removeLast(); i++ }
            c == '\\' && i + 1 < s.length -> { val d = s[i + 1]; if (d == '\'') { if (!skip.last()) s.substring(i + 2, min(i + 4, s.length)).toIntOrNull(16)?.let { out.append(String(byteArrayOf(it.toByte()), charset("windows-1252"))) }; i += 4 } else if (d == '*') { skip[skip.lastIndex] = true; i += 2 } else if (!d.isLetter()) { if (!skip.last()) out.append(if (d == '~') ' ' else if (d == '\n' || d == '\r') '\n' else d); i += 2 }
                else { var j = i + 1; while (j < s.length && s[j].isLetter()) j++; val w = s.substring(i + 1, j); val k = j; if (j < s.length && s[j] == '-') j++; while (j < s.length && s[j].isDigit()) j++; val n = s.substring(k, j).toIntOrNull(); if (j < s.length && s[j] == ' ') j++
                    if (w in hidden) skip[skip.lastIndex] = true else if (!skip.last()) when (w) { "par", "line", "row" -> out.append('\n'); "tab", "cell" -> out.append('\t'); "u" -> if (n != null) { out.append((if (n < 0) n + 65536 else n).toChar()); if (j < s.length && s[j] == '\\' && s.getOrNull(j + 1) == '\'') j += 4 else if (j < s.length && s[j] !in "\\{}") j++ }; "emdash" -> out.append('\u2014'); "endash" -> out.append('\u2013'); "bullet" -> out.append('•'); "rquote" -> out.append('’'); "lquote" -> out.append('‘'); "ldblquote" -> out.append('“'); "rdblquote" -> out.append('”') }; i = j } }
            else -> { if (c != '\n' && c != '\r' && !skip.last()) out.append(c); i++ } } }
        return out.lines().map { Block.Para(listOf(Run(it))) } }

    fun csv(s: String, tab: Boolean): List<List<String>> { val head = s.lineSequence().firstOrNull() ?: ""; val sep = if (tab) '\t' else listOf(';', ',', '\t', '|').maxBy { c -> head.count { it == c } }; val rows = ArrayList<List<String>>(); var row = ArrayList<String>(); val c = StringBuilder(); var q = false; var i = 0
        while (i < s.length && rows.size < MAX_ROWS) { val x = s[i]; when { q && x == '"' && s.getOrNull(i + 1) == '"' -> { c.append('"'); i++ }; x == '"' -> q = !q; !q && x == sep -> { row += c.toString(); c.clear() }; !q && x == '\n' -> { row += c.toString().trimEnd('\r'); c.clear(); rows += row; row = ArrayList() }; else -> c.append(x) }; i++ }
        if (c.isNotEmpty() || row.isNotEmpty()) { row += c.toString(); rows += row }; return rows }

    // --- to PDF

    private fun styled(p: Block.Para): CharSequence = SpannableStringBuilder().apply { if (p.bullet) append("•  "); for (r in p.runs) { val a = length; append(r.text); val st = (if (r.bold) Typeface.BOLD else 0) or (if (r.italic) Typeface.ITALIC else 0); if (st != 0) setSpan(StyleSpan(st), a, length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE); if (r.underline) setSpan(UnderlineSpan(), a, length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE) } }
    val sizes = floatArrayOf(11f, 22f, 17f, 14f, 12f)

    /** A4 pages with real, selectable text. Sheets wider than they are tall get lying pages and smaller letters. */
    fun toPdf(blocks: List<Block>, out: File) {
        val d = PdfDocument(); val wide = blocks.filterIsInstance<Block.Table>().any { t -> t.rows.maxOf { it.size } > 6 }; val w = if (wide) 842 else 595; val h = if (wide) 595 else 842; val m = 50f; val inner = w - 2 * m
        var page: PdfDocument.Page? = null; var c: Canvas? = null; var y = m; var n = 0
        fun fresh() { page?.let { d.finishPage(it) }; page = d.startPage(PdfDocument.PageInfo.Builder(w, h, ++n).create()); c = page!!.canvas; y = m }
        fun layout(t: CharSequence, size: Float, width: Float, bold: Boolean = false) = StaticLayout.Builder.obtain(t, 0, t.length, TextPaint(Paint.ANTI_ALIAS_FLAG).apply { textSize = size; color = Color.BLACK; typeface = Typeface.create(Typeface.SANS_SERIF, if (bold) Typeface.BOLD else Typeface.NORMAL) }, max(8, width.toInt())).setLineSpacing(0f, 1.2f).setIncludePad(false).build()
        /** Draws line by line, so long text flows over page breaks. */
        fun flow(l: StaticLayout, x: Float) { var k = 0; while (k < l.lineCount) { var z = k; val top = l.getLineTop(k); while (z < l.lineCount && y + l.getLineBottom(z) - top <= h - m) z++; if (z == k) { if (y > m) { fresh(); continue }; z = k + 1 }
            c!!.save(); c!!.translate(x, y - top); c!!.clipRect(0f, top.toFloat(), l.width.toFloat(), l.getLineBottom(z - 1).toFloat()); l.draw(c!!); c!!.restore(); y += l.getLineBottom(z - 1) - top; k = z; if (k < l.lineCount) fresh() } }
        try {
            fresh()
            for (b in blocks) when (b) {
                is Block.Part -> { if (y > m) fresh(); flow(layout(b.name, 14f, inner, true), m); y += 10 }
                is Block.Para -> { val s = sizes[b.level.coerceIn(0, 4)]; if (b.level > 0) { y += s * .5f; if (y > h - m - s * 3) fresh() }; if (b.text.isEmpty()) y += s else flow(layout(styled(b), s, inner - b.indent * 16, b.level > 0), m + b.indent * 16); y += s * .45f }
                is Block.Picture -> runCatching { picture(b.data, 1600) }.getOrNull()?.let { p -> val k = min(inner / p.width, min((h - 2 * m) / p.height, .75f)); val pw = p.width * k; val ph = p.height * k; if (y + ph > h - m) fresh(); c!!.drawBitmap(p, null, RectF(m, y, m + pw, y + ph), Paint(Paint.FILTER_BITMAP_FLAG)); y += ph + 10 }
                is Block.Table -> { val cols = b.rows.maxOfOrNull { it.size } ?: 0; if (cols == 0) continue; val size = if (cols > 14) 5.5f else if (cols > 9) 7f else if (cols > 5) 8.5f else 10f; val tp = TextPaint().apply { textSize = size }
                    val need = FloatArray(cols) { k -> (b.rows.asSequence().take(300).maxOf { r -> tp.measureText(r.getOrElse(k) { "" }.lineSequence().maxByOrNull { it.length } ?: "") } + 10).coerceIn(18f, inner * .6f) }; val sum = need.sum(); val cw = FloatArray(cols) { need[it] * if (sum > inner) inner / sum else 1f }; val line = Paint().apply { color = 0xFFCCCCCC.toInt(); strokeWidth = .5f }
                    for (r in b.rows) { val ls = (0 until cols).map { k -> layout(r.getOrElse(k) { "" }, size, cw[k] - 8) }; val rh = min(h - 2 * m, ls.maxOf { it.height } + 7f); if (y + rh > h - m) fresh(); var x = m; ls.forEachIndexed { k, l -> c!!.save(); c!!.clipRect(x, y, x + cw[k], y + rh); c!!.translate(x + 4, y + 3.5f); l.draw(c!!); c!!.restore(); x += cw[k] }; y += rh; c!!.drawLine(m, y, x, y, line) }; y += 12 }
            }
            page?.let { d.finishPage(it) }; page = null; out.outputStream().use { d.writeTo(it) }
        } finally { d.close() }
    }

    fun picture(b: ByteArray, max: Int): Bitmap? { val o = BitmapFactory.Options().apply { inJustDecodeBounds = true }; BitmapFactory.decodeByteArray(b, 0, b.size, o); if (o.outWidth <= 0) return null; var s = 1; while (kotlin.math.max(o.outWidth, o.outHeight) / (s * 2) >= max) s *= 2; return BitmapFactory.decodeByteArray(b, 0, b.size, BitmapFactory.Options().apply { inSampleSize = s }) }
}
