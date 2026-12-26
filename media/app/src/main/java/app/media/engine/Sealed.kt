package app.media.engine

import java.io.Closeable
import java.io.File
import java.io.IOException
import java.io.InputStream
import java.io.RandomAccessFile
import java.nio.ByteBuffer
import java.security.SecureRandom
import javax.crypto.Cipher
import javax.crypto.Mac
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.PBEKeySpec
import javax.crypto.spec.SecretKeySpec

/**
 * Encrypted files that can be read from any position, so a video can be scrubbed without decrypting it to disk.
 *
 * Layout: magic(8) length(8), then 64 KiB chunks, each iv(12) + AES-256-GCM(chunk) + tag(16).
 * Every chunk is bound to the file id, its index and the total length: chunks cannot be swapped, dropped or moved
 * between files without the read failing. Each file has its own key, derived from the master key and the id.
 */
object Sealed {
    const val CHUNK = 64 * 1024
    private const val EXTRA = 28
    private const val HEAD = 16
    private val MAGIC = "ARKIV\u0000\u0000\u0001".toByteArray(Charsets.ISO_8859_1)
    private val rnd = SecureRandom()

    fun random(n: Int) = ByteArray(n).also { rnd.nextBytes(it) }

    fun fileKey(master: ByteArray, id: String) = SecretKeySpec(Mac.getInstance("HmacSHA256").run { init(SecretKeySpec(master, "HmacSHA256")); doFinal("file:$id".toByteArray()) }, "AES")

    fun passwordKey(password: CharArray, salt: ByteArray, rounds: Int): ByteArray {
        val spec = PBEKeySpec(password, salt, rounds, 256)
        try { return SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).encoded } finally { spec.clearPassword() }
    }

    fun wrap(key: ByteArray, plain: ByteArray, label: String): ByteArray {
        val iv = random(12); val c = Cipher.getInstance("AES/GCM/NoPadding")
        c.init(Cipher.ENCRYPT_MODE, SecretKeySpec(key, "AES"), GCMParameterSpec(128, iv)); c.updateAAD(label.toByteArray())
        return iv + c.doFinal(plain)
    }

    /** Throws AEADBadTagException when the key is wrong or the data was changed. */
    fun unwrap(key: ByteArray, blob: ByteArray, label: String): ByteArray {
        val c = Cipher.getInstance("AES/GCM/NoPadding")
        c.init(Cipher.DECRYPT_MODE, SecretKeySpec(key, "AES"), GCMParameterSpec(128, blob, 0, 12)); c.updateAAD(label.toByteArray())
        return c.doFinal(blob, 12, blob.size - 12)
    }

    private fun aad(id: String, index: Long, length: Long) = ByteBuffer.allocate(16 + id.length).putLong(index).putLong(length).put(id.toByteArray(Charsets.ISO_8859_1)).array()

    fun write(input: InputStream, length: Long, out: File, master: ByteArray, id: String, progress: (Long) -> Unit = {}) {
        val key = fileKey(master, id); val c = Cipher.getInstance("AES/GCM/NoPadding"); val buf = ByteArray(CHUNK)
        java.io.FileOutputStream(out).use { fos ->
            val o = fos.buffered(1 shl 18)
            o.write(MAGIC); o.write(ByteBuffer.allocate(8).putLong(length).array())
            var done = 0L; var index = 0L
            while (done < length) {
                val want = minOf(CHUNK.toLong(), length - done).toInt(); var n = 0
                while (n < want) { val r = input.read(buf, n, want - n); if (r < 0) throw IOException("The file ended early"); n += r }
                val iv = random(12)
                c.init(Cipher.ENCRYPT_MODE, key, GCMParameterSpec(128, iv)); c.updateAAD(aad(id, index, length))
                o.write(iv); o.write(c.doFinal(buf, 0, n)); done += n; index++; progress(done)
            }
            o.flush(); fos.fd.sync()
        }
    }

    class Reader(file: File, master: ByteArray, private val id: String) : Closeable {
        private val raf = RandomAccessFile(file, "r")
        private val key = fileKey(master, id)
        private val c = Cipher.getInstance("AES/GCM/NoPadding")
        val length: Long
        private var at = -1L
        private var chunk = ByteArray(0)

        init {
            val h = ByteArray(HEAD); raf.readFully(h)
            if (!h.copyOf(8).contentEquals(MAGIC)) { raf.close(); throw IOException("Not a vault file") }
            length = ByteBuffer.wrap(h, 8, 8).long
        }

        /** Returns the number of bytes read, 0 at the end. */
        @Synchronized fun read(pos: Long, buf: ByteArray, off: Int, len: Int): Int {
            var p = pos; var o = off; var left = minOf(len.toLong(), length - pos).coerceAtLeast(0).toInt(); val total = left
            while (left > 0) {
                load(p / CHUNK)
                val i = (p % CHUNK).toInt(); val n = minOf(left, chunk.size - i)
                System.arraycopy(chunk, i, buf, o, n); p += n; o += n; left -= n
            }
            return total
        }

        private fun load(i: Long) {
            if (i == at) return
            val n = minOf(CHUNK.toLong(), length - i * CHUNK).toInt()
            val enc = ByteArray(n + EXTRA); raf.seek(HEAD + i * (CHUNK + EXTRA)); raf.readFully(enc)
            c.init(Cipher.DECRYPT_MODE, key, GCMParameterSpec(128, enc, 0, 12)); c.updateAAD(aad(id, i, length))
            chunk = c.doFinal(enc, 12, enc.size - 12); at = i
        }

        fun stream(): InputStream = object : InputStream() {
            var p = 0L; val one = ByteArray(1)
            override fun read() = if (read(one, 0, 1) < 1) -1 else one[0].toInt() and 255
            override fun read(b: ByteArray, off: Int, len: Int): Int { if (len == 0) return 0; val n = this@Reader.read(p, b, off, len); p += n; return if (n == 0) -1 else n }
            override fun available() = (length - p).coerceAtMost(Int.MAX_VALUE.toLong()).toInt()
        }
        override fun close() { raf.close(); chunk.fill(0) }
    }
}
