package app.remote.nfc

import java.io.ByteArrayOutputStream

const val WSC = "application/vnd.wfa.wsc"

/** The Wi-Fi details a phone understands on a tag ("Wi-Fi Simple Configuration"): fields of a number, a length and a value, inside each other. */
data class Wifi(val name: String, val password: String)

fun wifiBytes(w: Wifi): ByteArray {
    val open = w.password.isEmpty()
    val credential = field(0x1026, byteArrayOf(1)) +
        field(0x1045, w.name.toByteArray()) +
        field(0x1003, if (open) byteArrayOf(0, 1) else byteArrayOf(0, 0x20)) + // Nothing, or WPA2 with a password
        field(0x100F, if (open) byteArrayOf(0, 1) else byteArrayOf(0, 8)) +    // Nothing, or AES
        field(0x1027, w.password.toByteArray()) +
        field(0x1020, ByteArray(6) { -1 })                                     // Any access point
    return field(0x100E, credential)
}

fun readWifi(b: ByteArray): Wifi? {
    val outer = fields(b)?.firstOrNull { it.first == 0x100E }?.second ?: return null
    val f = fields(outer)?.toMap() ?: return null
    return Wifi((f[0x1045] ?: return null).decodeToString(), f[0x1027]?.decodeToString().orEmpty())
}

private fun field(id: Int, v: ByteArray) = ByteArrayOutputStream().apply { write(id shr 8); write(id); write(v.size shr 8); write(v.size); write(v) }.toByteArray()

private fun fields(b: ByteArray): List<Pair<Int, ByteArray>>? {
    val out = mutableListOf<Pair<Int, ByteArray>>(); var i = 0
    fun two(at: Int) = (b[at].toInt() and 255 shl 8) or (b[at + 1].toInt() and 255)
    while (i + 4 <= b.size) { val n = two(i + 2); if (i + 4 + n > b.size) return null; out += two(i) to b.copyOfRange(i + 4, i + 4 + n); i += 4 + n }
    return out
}

/** "example.com" is a link too. Null if it can't be one. */
fun asLink(s: String): String? = s.trim().let { t ->
    when { t.isEmpty() || ' ' in t -> null; Regex("^[a-zA-Z][a-zA-Z0-9+.-]*:.+").matches(t) -> t; '.' in t -> "https://$t"; else -> null }
}
