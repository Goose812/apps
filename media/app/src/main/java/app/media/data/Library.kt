package app.media.data

import android.content.ContentUris
import android.content.ContentValues
import android.content.Context
import android.database.ContentObserver
import android.media.MediaScannerConnection
import android.net.Uri
import android.os.Bundle
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.provider.MediaStore
import android.provider.MediaStore.Files.FileColumns as F
import app.media.App
import kotlinx.coroutines.*
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import java.io.File
import java.io.IOException
import kotlin.coroutines.resume

/** Everything on the phone, read from Android's own index and refreshed when it changes. */
object Library {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val poke = Channel<Unit>(Channel.CONFLATED)
    private val _items = MutableStateFlow<List<Item>?>(null)
    /** null until the first load is done. Newest first. */
    val items: StateFlow<List<Item>?> = _items
    val hasAccess = MutableStateFlow(false)

    fun start(c: Context) {
        c.contentResolver.registerContentObserver(MediaStore.Files.getContentUri("external"), true,
            object : ContentObserver(Handler(Looper.getMainLooper())) { override fun onChange(self: Boolean) { poke.trySend(Unit) } })
        scope.launch {
            for (x in poke) {
                hasAccess.value = Environment.isExternalStorageManager()
                if (hasAccess.value) runCatching { _items.value = query(false) }.onFailure { android.util.Log.e("Media", "library", it) }
                delay(400) // a burst of changes (a copy, a camera burst) becomes one reload
            }
        }
        refresh()
    }

    fun refresh() { poke.trySend(Unit) }

    private val volume = MediaStore.VOLUME_EXTERNAL
    private val cols = arrayOf(F._ID, F.DATA, F.DISPLAY_NAME, F.MIME_TYPE, MediaStore.MediaColumns.DATE_TAKEN, F.DATE_MODIFIED, F.SIZE, F.WIDTH, F.HEIGHT,
        MediaStore.MediaColumns.DURATION, MediaStore.MediaColumns.IS_FAVORITE, MediaStore.MediaColumns.ORIENTATION)

    private fun query(trashed: Boolean): List<Item> {
        val out = ArrayList<Item>(4096)
        val args = Bundle().apply {
            putString(android.content.ContentResolver.QUERY_ARG_SQL_SELECTION, "${F.SIZE} > 0 AND ${F.MIME_TYPE} IS NOT NULL")
            putInt(MediaStore.QUERY_ARG_MATCH_TRASHED, if (trashed) MediaStore.MATCH_ONLY else MediaStore.MATCH_EXCLUDE)
        }
        App.ctx.contentResolver.query(MediaStore.Files.getContentUri(volume), cols, args, null)?.use { c ->
            while (c.moveToNext()) {
                val path = c.getString(1) ?: continue
                if ("/Android/data/" in path || "/Android/obb/" in path) continue
                val name = c.getString(2) ?: File(path).name
                val mime = c.getString(3)
                val mod = c.getLong(5) * 1000
                val turned = c.getInt(11) % 180 != 0
                val w = c.getInt(7); val h = c.getInt(8)
                out += Item(c.getLong(0), path, name, mime, Kinds.of(name, mime), c.getLong(4).takeIf { it > 0 } ?: mod, c.getLong(6),
                    if (turned) h else w, if (turned) w else h, c.getLong(9), c.getInt(10) == 1, mod)
            }
        }
        out.sortByDescending { it.date }
        return out
    }

    suspend fun trash(): List<Item> = withContext(Dispatchers.IO) { runCatching { query(true) }.getOrDefault(emptyList()) }

    fun uri(i: Item): Uri = ContentUris.withAppendedId(when (i.kind) {
        Kind.IMAGE -> MediaStore.Images.Media.getContentUri(volume)
        Kind.VIDEO -> MediaStore.Video.Media.getContentUri(volume)
        Kind.AUDIO -> MediaStore.Audio.Media.getContentUri(volume)
        else -> MediaStore.Files.getContentUri(volume)
    }, i.id)

    private fun set(i: Item, key: String, on: Boolean): Boolean {
        val v = ContentValues().apply { put(key, if (on) 1 else 0) }
        return runCatching { App.ctx.contentResolver.update(uri(i), v, null, null) > 0 }.getOrElse { android.util.Log.w("Media", "$key ${i.name}", it); false }
    }

    /** Returns how many could not be changed. */
    suspend fun setFavorite(items: List<Item>, on: Boolean) = withContext(Dispatchers.IO) { items.count { !set(it, MediaStore.MediaColumns.IS_FAVORITE, on) }.also { refresh() } }

    /** Android's own trash: it empties itself after 30 days, and other gallery apps see the same one. */
    suspend fun setTrashed(items: List<Item>, on: Boolean) = withContext(Dispatchers.IO) {
        items.count { i -> val x = if (i.id == 0L) indexed(i.file) ?: return@count true else i; !set(x, MediaStore.MediaColumns.IS_TRASHED, on) }.also { refresh() }
    }

    suspend fun deleteForever(items: List<Item>) = withContext(Dispatchers.IO) {
        items.count { i -> val ok = i.file.delete() || !i.file.exists(); if (ok && i.id != 0L) runCatching { App.ctx.contentResolver.delete(uri(i), null, null) }; !ok }.also { refresh() }
    }

    private suspend fun indexed(f: File): Item? { val id = scan(f)?.lastPathSegment?.toLongOrNull() ?: return null; return itemOf(f, id) }

    suspend fun scan(f: File): Uri? = withTimeoutOrNull(5000) {
        suspendCancellableCoroutine { k -> MediaScannerConnection.scanFile(App.ctx, arrayOf(f.path), null) { _, u -> if (k.isActive) k.resume(u) } }
    }

    suspend fun rename(f: File, name: String): File = withContext(Dispatchers.IO) {
        val clean = safeName(name); val to = File(f.parentFile, clean)
        if (to.path == f.path) return@withContext f
        if (to.exists()) throw IOException("There is already a file called $clean here")
        if (!f.renameTo(to)) throw IOException("Android would not rename ${f.name}")
        scan(f); scan(to); refresh(); to
    }

    /** Copies, checks the length, and only then removes the original when [move]. */
    suspend fun transfer(files: List<File>, dir: File, move: Boolean, progress: (Float) -> Unit = {}) = withContext(Dispatchers.IO) {
        dir.mkdirs()
        files.forEachIndexed { n, f ->
            ensureActive()
            if (dir.path == f.path || dir.path.startsWith(f.path + "/")) throw IOException("${f.name} cannot be put inside itself")
            val to = free(dir, f.name)
            if (!(move && f.renameTo(to))) {
                f.copyRecursively(to)
                if (f.isFile) { to.setLastModified(f.lastModified()); if (to.length() != f.length()) { to.delete(); throw IOException("${f.name} did not copy completely") } }
                if (move) f.deleteRecursively()
            }
            scan(to); if (move) scan(f)
            progress((n + 1f) / files.size)
        }
        refresh()
    }

    fun safeName(n: String) = n.trim().replace(Regex("[\\\\/:*?\"<>|\\x00-\\x1f]"), "_").trimStart('.').take(180).ifBlank { "untitled" }

    /** A path in [dir] that nothing uses yet: "name.jpg", "name (2).jpg", ... */
    fun free(dir: File, name: String): File {
        val n = safeName(name); var f = File(dir, n); var i = 2
        val base = n.substringBeforeLast('.', n); val ext = n.substringAfterLast('.', "").let { if (it.isEmpty() || base == n) "" else ".$it" }
        while (f.exists()) f = File(dir, "$base (${i++})$ext")
        return f
    }

    val root: File get() = Environment.getExternalStorageDirectory()

    private fun outDir(kind: Kind) = File(Environment.getExternalStoragePublicDirectory(when (kind) {
        Kind.IMAGE -> Environment.DIRECTORY_PICTURES; Kind.VIDEO -> Environment.DIRECTORY_MOVIES
        Kind.AUDIO -> Environment.DIRECTORY_MUSIC; else -> Environment.DIRECTORY_DOCUMENTS
    }), "Media")

    /** Moves a finished export from the work folder to the public folder for its type. Originals are never overwritten. */
    suspend fun save(tmp: File, name: String): Item = withContext(Dispatchers.IO) {
        val k = Kinds.of(name, null)
        val to = free(outDir(k).apply { mkdirs() }, name)
        if (!tmp.renameTo(to)) { tmp.copyTo(to); tmp.delete() }
        val id = scan(to)?.lastPathSegment?.toLongOrNull() ?: 0
        refresh(); itemOf(to, id)
    }
}
