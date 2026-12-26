package app.media.engine

import android.content.Context
import android.os.Handler
import android.os.HandlerThread
import android.os.ParcelFileDescriptor
import android.os.ProxyFileDescriptorCallback
import android.os.storage.StorageManager
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.system.ErrnoException
import android.system.OsConstants
import android.util.Base64
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import app.media.App
import app.media.data.Item
import app.media.data.Kind
import app.media.data.Library
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.withContext
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import java.io.File
import java.io.InputStream
import java.security.KeyStore
import java.security.MessageDigest
import java.util.UUID
import java.util.zip.ZipEntry
import java.util.zip.ZipFile
import java.util.zip.ZipOutputStream
import javax.crypto.AEADBadTagException
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

/**
 * The locked folder. Files are encrypted with a random master key, which is itself stored encrypted with a key made
 * from the password. The master key is in memory only while the vault is open. There is no way in without the password.
 */
object Vault {
    @Serializable private data class Head(val v: Int = 1, val salt: String, val rounds: Int, val key: String, val hint: String = "")
    @Serializable private data class Meta(val name: String, val mime: String, val kind: Kind, val date: Long, val size: Long, val w: Int, val h: Int, val dur: Long, val from: String, val added: Long)

    private lateinit var dir: File
    private val head get() = File(dir, "vault.json")
    private val bio get() = File(dir, "fingerprint")
    private var master: ByteArray? = null
    private val json = Json { ignoreUnknownKeys = true }
    private const val ROUNDS = 600_000

    var exists by mutableStateOf(false); private set
    var open by mutableStateOf(false); private set
    var items by mutableStateOf<List<Item>>(emptyList()); private set
    var hasFingerprint by mutableStateOf(false); private set
    var hint by mutableStateOf(""); private set

    /** [folder] is only ever changed by the tests, which must never touch a real vault. */
    fun init(c: Context, folder: String = "vault") {
        dir = File(c.filesDir, folder).apply { mkdirs() }
        exists = head.exists(); hasFingerprint = bio.exists()
        if (exists) hint = runCatching { json.decodeFromString<Head>(head.readText()).hint }.getOrDefault("")
    }

    private fun key() = master?.copyOf() ?: throw Problem("The vault is locked")
    private fun b64(b: ByteArray) = Base64.encodeToString(b, Base64.NO_WRAP)
    private fun unb64(s: String) = Base64.decode(s, Base64.NO_WRAP)

    /** Written to a second file first, so that a crash can never leave the vault without its key. */
    private fun writeHead(password: String, mk: ByteArray, hint: String) {
        val salt = Sealed.random(16)
        val h = Head(1, b64(salt), ROUNDS, b64(Sealed.wrap(Sealed.passwordKey(password.toCharArray(), salt, ROUNDS), mk, "master")), hint)
        val tmp = File(dir, "vault.json.new")
        java.io.FileOutputStream(tmp).use { it.write(json.encodeToString(Head.serializer(), h).toByteArray()); it.fd.sync() }
        check(tmp.renameTo(head)) { "Could not store the vault key" }
        this.hint = hint
    }

    private fun masterFrom(headText: String, password: String): ByteArray? {
        val h = json.decodeFromString<Head>(headText)
        return try { Sealed.unwrap(Sealed.passwordKey(password.toCharArray(), unb64(h.salt), h.rounds), unb64(h.key), "master") } catch (_: AEADBadTagException) { null }
    }

    suspend fun create(password: String, hint: String) = withContext(Dispatchers.Default) {
        check(!head.exists()) { "There is already a vault" }
        val mk = Sealed.random(32); writeHead(password, mk, hint); master = mk
        // The screen that called this goes away once the vault is open, which would cancel what is left
        withContext(NonCancellable) { load(); withContext(Dispatchers.Main) { exists = true } }
    }

    suspend fun unlock(password: String): Boolean = withContext(Dispatchers.Default) { masterFrom(head.readText(), password)?.let { master = it; load(); true } ?: false }

    suspend fun changePassword(old: String, new: String, hint: String): Boolean = withContext(Dispatchers.Default) {
        val mk = masterFrom(head.readText(), old) ?: return@withContext false
        writeHead(new, mk, hint); true
    }

    fun lock() { master?.fill(0); master = null; open = false; items = emptyList() }

    private suspend fun load() = withContext(Dispatchers.IO) {
        val mk = master?.copyOf() ?: return@withContext // locked while a move was still running
        val l = dir.listFiles { f -> f.name.endsWith(".meta") }.orEmpty().mapNotNull { f ->
            val id = f.name.removeSuffix(".meta")
            runCatching { json.decodeFromString<Meta>(String(Sealed.unwrap(mk, f.readBytes(), "meta:$id"))).let { it.added to it.item(id) } }.onFailure { android.util.Log.e("Media", "vault item $id", it) }.getOrNull()
        }.sortedByDescending { it.second.date }.map { it.second }
        withContext(Dispatchers.Main) { if (master != null) { items = l; open = true } }
    }

    private fun Meta.item(id: String) = Item(0, data(id).path, name, mime, kind, date, size, w, h, dur, vaultId = id)
    private fun data(id: String) = File(dir, "$id.bin")
    private fun meta(id: String) = File(dir, "$id.meta")
    private fun readMeta(mk: ByteArray, id: String) = json.decodeFromString<Meta>(String(Sealed.unwrap(mk, meta(id).readBytes(), "meta:$id")))

    private fun put(mk: ByteArray, input: InputStream, m: Meta, progress: (Long) -> Unit): String {
        val id = UUID.randomUUID().toString(); val md = MessageDigest.getInstance("SHA-256")
        try {
            Sealed.write(java.security.DigestInputStream(input, md), m.size, data(id), mk, id, progress)
            // Read it all back before anyone relies on it
            val back = MessageDigest.getInstance("SHA-256"); val buf = ByteArray(Sealed.CHUNK)
            Sealed.Reader(data(id), mk, id).use { r -> var p = 0L; while (true) { val n = r.read(p, buf, 0, buf.size); if (n == 0) break; back.update(buf, 0, n); p += n } }
            if (!md.digest().contentEquals(back.digest())) throw Problem("${m.name} did not verify after encryption, so the original was kept")
            java.io.FileOutputStream(meta(id)).use { it.write(Sealed.wrap(mk, json.encodeToString(Meta.serializer(), m).toByteArray(), "meta:$id")); it.fd.sync() }
            return id
        } catch (e: Throwable) { data(id).delete(); meta(id).delete(); throw e }
    }

    /** Encrypts, verifies, and only then deletes the original for good (not to the trash, where it could still be opened). */
    suspend fun add(files: List<Item>, job: Job) = withContext(Dispatchers.IO) {
        val mk = key(); val total = files.sumOf { it.size }.coerceAtLeast(1); var base = 0L; val left = ArrayList<String>()
        for (i in files) {
            currentCoroutineContext().ensureActive(); job.note = i.name
            val f = i.file; val size = f.length()
            f.inputStream().use { put(mk, it, Meta(i.name, i.mime, i.kind, i.date, size, i.width, i.height, i.duration, i.folderPath, System.currentTimeMillis())) { d -> job.progress = (base + d).toFloat() / total } }
            base += size
            if (Library.deleteForever(listOf(i)) > 0) left += i.name
        }
        load()
        if (left.isNotEmpty()) throw Problem("Encrypted copies are in the vault, but Android would not delete the original of: ${left.joinToString()}")
    }

    /** Puts files back where they came from. */
    suspend fun takeOut(list: List<Item>, job: Job): List<Item> = withContext(Dispatchers.IO) {
        val mk = key(); val out = ArrayList<Item>()
        list.forEachIndexed { n, i ->
            currentCoroutineContext().ensureActive()
            val id = i.vaultId!!; val m = readMeta(mk, id); job.note = i.name
            val folder = File(m.from).takeIf { it.path.startsWith(Library.root.path) && (it.isDirectory || it.mkdirs()) } ?: File(Library.root, "Download")
            val to = Library.free(folder, m.name)
            try { Sealed.Reader(data(id), mk, id).use { r -> to.outputStream().use { o -> r.stream().copyTo(o, Sealed.CHUNK) } }; check(to.length() == m.size) } catch (e: Throwable) { to.delete(); throw e }
            to.setLastModified(m.date); val mid = Library.scan(to)?.lastPathSegment?.toLongOrNull() ?: 0
            remove(id); out += app.media.data.itemOf(to, mid); job.progress = (n + 1f) / list.size
        }
        load(); Library.refresh(); out
    }

    private fun remove(id: String) { meta(id).delete(); data(id).delete() }
    suspend fun delete(list: List<Item>) = withContext(Dispatchers.IO) { list.forEach { remove(it.vaultId!!) }; load() }

    fun readAll(i: Item): ByteArray = Sealed.Reader(File(i.path), key(), i.vaultId!!).use { r -> ByteArray(r.length.toInt()).also { r.read(0, it, 0, it.size) } }

    fun reader(i: Item) = Sealed.Reader(File(i.path), key(), i.vaultId!!)

    private val fdThread by lazy { HandlerThread("vault-fd").apply { start() } }

    /** A read-only file descriptor for players and renderers. Bytes are decrypted when asked for and never touch the disk. */
    fun openFd(i: Item): ParcelFileDescriptor {
        val r = Sealed.Reader(File(i.path), key(), i.vaultId!!)
        return App.ctx.getSystemService(StorageManager::class.java).openProxyFileDescriptor(ParcelFileDescriptor.MODE_READ_ONLY, object : ProxyFileDescriptorCallback() {
            override fun onGetSize() = r.length
            override fun onRead(offset: Long, size: Int, data: ByteArray): Int = try { r.read(offset, data, 0, size) } catch (e: Exception) { throw ErrnoException("read", OsConstants.EIO, e) }
            override fun onRelease() = r.close()
        }, Handler(fdThread.looper))
    }

    // Backup: the encrypted files as they are, in one zip. Uninstalling the app deletes the vault, so this is the safety net.

    suspend fun backup(job: Job): List<Item> = withContext(Dispatchers.IO) {
        val files = dir.listFiles { f -> f.name != "fingerprint" && !f.name.endsWith(".new") }.orEmpty(); val total = files.sumOf { it.length() }.coerceAtLeast(1); var done = 0L
        val tmp = App.work("backup.arkvault")
        ZipOutputStream(tmp.outputStream().buffered(1 shl 18)).use { z -> z.setLevel(0)
            for (f in files) { currentCoroutineContext().ensureActive(); z.putNextEntry(ZipEntry(f.name)); f.inputStream().use { it.copyTo(z, 1 shl 18) }; z.closeEntry(); done += f.length(); job.progress = done.toFloat() / total }
        }
        val day = java.time.LocalDate.now()
        listOf(Library.save(tmp, "Vault backup $day.arkvault"))
    }

    /** Adds everything in a backup to the open vault, re-encrypted with this vault's key. */
    suspend fun restore(file: File, password: String, job: Job): Int = withContext(Dispatchers.IO) {
        val mk = key()
        ZipFile(file).use { z ->
            val h = z.getEntry("vault.json") ?: throw Problem("This is not a vault backup")
            val old = masterFrom(z.getInputStream(h).readBytes().decodeToString(), password) ?: throw Problem("Wrong password for this backup")
            val have = items.map { Triple(it.name, it.size, it.date) }.toSet()
            val ids = z.entries().asSequence().map { it.name }.filter { it.endsWith(".meta") && '/' !in it }.map { it.removeSuffix(".meta") }.toList(); var n = 0
            ids.forEachIndexed { k, id ->
                currentCoroutineContext().ensureActive()
                val m = json.decodeFromString<Meta>(String(Sealed.unwrap(old, z.getInputStream(z.getEntry("$id.meta")).readBytes(), "meta:$id")))
                if (Triple(m.name, m.size, m.date) !in have) {
                    job.note = m.name; val tmp = App.work("restore.bin")
                    try { z.getInputStream(z.getEntry("$id.bin")).use { i -> tmp.outputStream().use { i.copyTo(it, 1 shl 18) } }
                        Sealed.Reader(tmp, old, id).use { r -> put(mk, r.stream(), m) {} }; n++ } finally { tmp.delete() }
                }
                job.progress = (k + 1f) / ids.size
            }
            load(); n
        }
    }

    // Fingerprint: a second encrypted copy of the master key, under a hardware key that only a strong biometric unlocks.

    private const val ALIAS = "vault-fingerprint"
    private fun ks() = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }

    fun enrolCipher(): Cipher {
        KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore").apply {
            init(KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT).setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).setKeySize(256).setUserAuthenticationRequired(true)
                .setUserAuthenticationParameters(0, KeyProperties.AUTH_BIOMETRIC_STRONG).setInvalidatedByBiometricEnrollment(true).build())
        }.generateKey()
        return Cipher.getInstance("AES/GCM/NoPadding").apply { init(Cipher.ENCRYPT_MODE, ks().getKey(ALIAS, null) as SecretKey) }
    }
    fun enrol(c: Cipher) { bio.writeBytes(c.iv + c.doFinal(key())); hasFingerprint = true }

    /** null when the fingerprint key is gone, which happens when a new finger is added to the phone. The password still works. */
    fun openCipher(): Cipher? = runCatching {
        Cipher.getInstance("AES/GCM/NoPadding").apply { init(Cipher.DECRYPT_MODE, ks().getKey(ALIAS, null) as SecretKey, GCMParameterSpec(128, bio.readBytes(), 0, 12)) }
    }.getOrElse { forgetFingerprint(); null }

    suspend fun unlock(c: Cipher) { val b = bio.readBytes(); master = c.doFinal(b, 12, b.size - 12); load() }
    fun forgetFingerprint() { bio.delete(); runCatching { ks().deleteEntry(ALIAS) }; hasFingerprint = false }
}
