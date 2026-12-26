package app.media.data

import android.webkit.MimeTypeMap
import java.io.File
import java.util.Locale

enum class Kind { IMAGE, VIDEO, AUDIO, PDF, OFFICE, TEXT, ARCHIVE, OTHER }

/** One file on the phone. [id] is its MediaStore id, 0 when the file is not indexed there. */
data class Item(
    val id: Long, val path: String, val name: String, val mime: String, val kind: Kind, val date: Long, val size: Long,
    val width: Int = 0, val height: Int = 0, val duration: Long = 0, val favorite: Boolean = false, val modified: Long = date,
    /** Set for something inside the vault; [path] then points at the encrypted file. */
    val vaultId: String? = null,
) {
    val file get() = File(path)
    val folder: String get() = file.parentFile?.name ?: ""
    val folderPath: String get() = file.parent ?: ""
    val ext get() = name.substringAfterLast('.', "").lowercase(Locale.ROOT)
    val visual get() = kind == Kind.IMAGE || kind == Kind.VIDEO
    val key get() = vaultId ?: path
}

object Kinds {
    private val office = setOf("docx", "xlsx", "pptx", "odt", "ods", "odp", "doc", "xls", "ppt", "rtf", "epub")
    private val text = setOf("txt", "md", "csv", "tsv", "json", "xml", "html", "htm", "log", "yml", "yaml", "ini", "cfg", "conf", "srt", "vtt", "kt", "java", "py", "js", "ts", "css", "c", "cpp", "h", "cs", "sh", "sql", "toml", "tex", "gpx", "ics", "vcf")
    private val archive = setOf("zip", "7z", "rar", "tar", "gz", "jar", "apk")
    private val image = setOf("jpg", "jpeg", "png", "webp", "gif", "heic", "heif", "avif", "bmp", "dng", "arw", "cr2", "nef", "raf", "orf", "rw2")
    private val video = setOf("mp4", "mkv", "webm", "mov", "3gp", "avi", "m4v", "ts", "mts")
    private val audio = setOf("mp3", "m4a", "aac", "wav", "flac", "ogg", "opus", "amr", "mid", "wma")

    fun of(name: String, mime: String?): Kind {
        val e = name.substringAfterLast('.', "").lowercase(Locale.ROOT)
        return when {
            mime == "application/pdf" || e == "pdf" -> Kind.PDF
            e in image || mime?.startsWith("image/") == true && e != "svg" -> Kind.IMAGE
            e == "ts" && mime?.startsWith("video/") != true -> Kind.TEXT
            e in video || mime?.startsWith("video/") == true -> Kind.VIDEO
            e in audio || mime?.startsWith("audio/") == true -> Kind.AUDIO
            e in office -> Kind.OFFICE
            e in text || mime?.startsWith("text/") == true -> Kind.TEXT
            e in archive -> Kind.ARCHIVE
            else -> Kind.OTHER
        }
    }

    fun mime(name: String): String {
        val e = name.substringAfterLast('.', "").lowercase(Locale.ROOT)
        return MimeTypeMap.getSingleton().getMimeTypeFromExtension(e) ?: when (e) {
            "dng" -> "image/x-adobe-dng"; "heic" -> "image/heic"; "avif" -> "image/avif"; "md" -> "text/markdown"; "opus" -> "audio/ogg"
            "cube" -> "application/octet-stream"; else -> "application/octet-stream"
        }
    }
    val rawExt = setOf("dng", "arw", "cr2", "nef", "raf", "orf", "rw2")
}

fun itemOf(f: File, id: Long = 0): Item {
    val m = Kinds.mime(f.name)
    return Item(id, f.path, f.name, m, Kinds.of(f.name, m), f.lastModified(), f.length())
}

fun Long.asSize(): String = when {
    this >= 1_000_000_000 -> String.format(Locale.US, "%.2f GB", this / 1e9)
    this >= 10_000_000 -> String.format(Locale.US, "%.0f MB", this / 1e6)
    this >= 1_000_000 -> String.format(Locale.US, "%.1f MB", this / 1e6)
    this >= 1_000 -> "${this / 1000} kB"
    else -> "$this B"
}

fun Long.asTime(tenths: Boolean = false): String {
    val s = this / 1000; val h = s / 3600; val m = s / 60 % 60
    val base = if (h > 0) String.format(Locale.US, "%d:%02d:%02d", h, m, s % 60) else String.format(Locale.US, "%d:%02d", m, s % 60)
    return if (tenths) base + "." + (this % 1000 / 100) else base
}
