package app.media.engine

import android.content.ClipData
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import androidx.core.content.FileProvider
import app.media.App
import app.media.data.*
import java.io.File
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream
import kotlin.math.max

data class Ready(val file: File, val from: Item, val before: Long, val what: String)

/** Makes a file small enough for the place it is going to, and only touches it when it has to. */
object ShareFit {
    fun limit(p: Platform) = Prefs.limit(p.id) ?: p.limit

    fun installed(c: Context, p: Platform): String? = p.packages.firstOrNull { runCatching { c.packageManager.getPackageInfo(it, 0); true }.getOrDefault(false) }

    private val common = setOf("jpg", "jpeg", "png", "gif", "webp")

    suspend fun prepare(items: List<Item>, limit: Long, sum: Boolean, strip: Boolean, job: Job): List<Ready> {
        val each = if (sum) Fit.split(limit, items.map { it.size }) else items.map { limit }
        return items.mapIndexed { n, i -> one(i, each[n], strip, job, n.toFloat() / items.size, 1f / items.size).also { job.progress = (n + 1f) / items.size } }
    }

    private suspend fun one(i: Item, limit: Long, strip: Boolean, job: Job, base: Float, span: Float): Ready {
        job.note = i.name; val stem = i.name.substringBeforeLast('.')
        fun out(ext: String) = App.shared("$stem.$ext")
        fun asIs(note: String = "sent as it is"): Ready { val f = App.shared(i.name); i.file.copyTo(f, true); return Ready(f, i, i.size, note) }
        when (i.kind) {
            Kind.IMAGE -> {
                if (i.size <= limit && i.ext in common) {
                    val r = asIs(); if (!strip || i.ext == "gif" || Images.removeLocation(r.file)) return r
                    r.file.delete()
                }
                if (i.ext == "gif") { val f = out("gif"); gif(i, limit, f, job); return Ready(f, i, i.size, "animation made smaller") }
                val f = out("jpg"); val b = Images.decode(i); val (w, h) = Images.fitJpg(b, limit, f) { job.note = "${i.name}, $it" }
                Images.copyExif(i.file, f, !strip); if (f.length() > limit) Images.fitJpg(b, limit, f)
                return Ready(f, i, i.size, if (max(w, h) < max(b.width, b.height)) "$w × $h" else "full size, as JPG")
            }
            Kind.VIDEO -> {
                val v = Video.info(i)
                // Everything can play H.264 in MP4. Other formats often arrive as a file nobody can preview.
                if (v.codec == Codec.H264.mime && i.ext in setOf("mp4", "mov", "m4v") && !v.hdr) {
                    if (i.size <= limit) {
                        val f = out("mp4")
                        if (runCatching { Video.export(Video.single(i.path, 0, 0, Develop(), 1f, 1f, null), null, f) { job.progress = base + span * it }; f.length() in 1..limit && Video.info(itemOf(f)).durationMs > v.durationMs * .97 }.getOrElse { if (it is kotlinx.coroutines.CancellationException) throw it; false }) return Ready(f, i, i.size, "sent in original quality")
                        f.delete(); if (!strip) return asIs()
                    }
                }
                val (tmp, p) = Video.fit(i, limit, job, base = base, span = span); val f = out("mp4"); if (!tmp.renameTo(f)) { tmp.copyTo(f); tmp.delete() }
                return Ready(f, i, i.size, "${p.shortSide}p, ${Fit.words(p)}")
            }
            Kind.PDF -> { if (i.size <= limit) return asIs(); val f = out("pdf"); return Ready(f, i, i.size, Pdf.fit(i.file, limit, f) { job.progress = base + span * it }) }
            Kind.AUDIO -> {
                if (i.size <= limit) return asIs(); val sec = max(1, i.duration.takeIf { it > 0 } ?: runCatching { audioMs(i) }.getOrDefault(0)) / 1000.0
                val rate = (limit * 8 * .95 / sec).toInt().coerceAtMost(192_000); if (rate < 24_000) throw Problem("${i.name} is too long for this limit")
                val f = out("m4a"); Audio.m4a(i.path, 0, 0, rate, 1f, f) { job.progress = base + span * it }; if (f.length() > limit) Audio.m4a(i.path, 0, 0, (rate * .8).toInt(), 1f, f) {}
                if (f.length() > limit) throw Problem("${i.name} will not fit under this limit"); return Ready(f, i, i.size, "sound at ${rate / 1000} kbit/s")
            }
            else -> {
                if (i.size <= limit) return asIs()
                val f = out("zip"); ZipOutputStream(f.outputStream().buffered()).use { z -> z.setLevel(9); z.putNextEntry(ZipEntry(i.name)); i.file.inputStream().use { it.copyTo(z) }; z.closeEntry() }
                if (f.length() > limit) { f.delete(); throw Problem("${i.name} is ${i.size.asSize()} and this kind of file cannot be compressed further") }
                return Ready(f, i, i.size, "packed as ZIP")
            }
        }
    }

    private fun audioMs(i: Item) = android.media.MediaMetadataRetriever().use { it.setDataSource(i.path); it.extractMetadata(android.media.MediaMetadataRetriever.METADATA_KEY_DURATION)!!.toLong() }

    @Suppress("DEPRECATION")
    private fun gif(i: Item, limit: Long, out: File, job: Job) {
        val m = i.file.inputStream().buffered().use { android.graphics.Movie.decodeStream(it) } ?: throw Problem("This animation cannot be read"); val len = max(1, m.duration()); var side = max(m.width(), m.height()) * .75f; var fps = 12
        repeat(6) {
            val k = side / max(m.width(), m.height()); val w = max(1, (m.width() * k).toInt()); val h = max(1, (m.height() * k).toInt()); val b = android.graphics.Bitmap.createBitmap(w, h, android.graphics.Bitmap.Config.ARGB_8888); val c = android.graphics.Canvas(b); c.scale(k, k); val px = IntArray(w * h)
            job.note = "$w × $h"; out.outputStream().buffered().use { o -> val g = Gif(o, w, h); var t = 0; while (t < len) { m.setTime(t); b.eraseColor(-1); m.draw(c, 0f, 0f); b.getPixels(px, 0, w, 0, 0, w, h); g.frame(px, 1000 / fps); t += 1000 / fps }; g.close() }
            if (out.length() <= limit) return; side *= Fit.imageScale(limit, out.length()).toFloat(); if (it > 2) fps = 8
        }
        throw Problem("This animation cannot be made that small")
    }

    fun uri(f: File): Uri = FileProvider.getUriForFile(App.ctx, "io.github.goose812.media.files", f)

    /** Opens the app directly when [pkg] is given, otherwise Android's list of apps. */
    fun send(c: Context, files: List<File>, pkg: String?) {
        val uris = files.map { uri(it) }; val types = files.map { Kinds.mime(it.name) }.toSet(); val type = types.singleOrNull() ?: types.map { it.substringBefore('/') }.toSet().singleOrNull()?.let { "$it/*" } ?: "*/*"
        val s = (if (uris.size == 1) Intent(Intent.ACTION_SEND).putExtra(Intent.EXTRA_STREAM, uris[0]) else Intent(Intent.ACTION_SEND_MULTIPLE).putParcelableArrayListExtra(Intent.EXTRA_STREAM, ArrayList(uris))).setType(type).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        s.clipData = ClipData.newRawUri(null, uris[0]).apply { uris.drop(1).forEach { addItem(ClipData.Item(it)) } }
        if (pkg != null) { s.setPackage(pkg); if (c.packageManager.queryIntentActivities(s, PackageManager.MATCH_DEFAULT_ONLY).isNotEmpty()) { c.startActivity(s.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); return }; s.setPackage(null) }
        c.startActivity(Intent.createChooser(s, null).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }

    fun openWith(c: Context, f: File) { runCatching { c.startActivity(Intent.createChooser(Intent(Intent.ACTION_VIEW).setDataAndType(uri(f), Kinds.mime(f.name)).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION), null).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } }
}
