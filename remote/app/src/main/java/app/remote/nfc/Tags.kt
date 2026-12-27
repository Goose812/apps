package app.remote.nfc

import android.nfc.NdefMessage
import android.nfc.NdefRecord
import android.nfc.Tag
import android.nfc.TagLostException
import android.nfc.tech.IsoDep
import android.nfc.tech.MifareUltralight
import android.nfc.tech.Ndef
import android.nfc.tech.NdefFormatable
import app.remote.tr
import java.util.Locale

/** One thing on a tag. [open]: an address the phone can go to. [secret]: shown only when asked for. */
class Content(val what: String, val text: String, val open: String? = null, val secret: String? = null)

/** A tag in plain words. [size] and [used] are bytes, null when the tag doesn't say. */
class TagInfo(val id: String, val what: String, val about: String, val contents: List<Content>, val size: Int?, val used: Int, val state: Space)
enum class Space { BLANK, WRITABLE, LOCKED, NOT_FOR_WRITING }

sealed interface Written {
    data object Checked : Written
    /** Android can prepare a brand new tag, but not read it back in the same go. */
    data object NotReadBack : Written
    class Failed(val why: String) : Written
}

/** Runs on Android's NFC thread while the tag is held to the phone. */
fun read(tag: Tag): TagInfo {
    val tech = tag.techList.map { it.substringAfterLast('.') }
    val ndef = Ndef.get(tag)
    val message = ndef?.let { n -> runCatching { n.connect(); n.ndefMessage }.getOrNull().also { runCatching { n.close() } } ?: n.cachedNdefMessage }
    val records = message?.records.orEmpty().filter { it.tnf != NdefRecord.TNF_EMPTY }
    val (what, about) = when {
        "IsoDep" in tech -> smartCard(tag)
        "MifareClassic" in tech -> tr("A Mifare Classic card or key fob", "Ett Mifare Classic-kort eller en nyckelbricka") to
            tr("Common for doors, gyms, laundry rooms and older bus cards. What is on it is locked with keys that only the owner has.", "Vanligt till dörrar, gym, tvättstugor och äldre busskort. Innehållet är låst med nycklar som bara ägaren har.")
        ndef != null || "NdefFormatable" in tech || "MifareUltralight" in tech -> tr("An NFC tag", "En NFC-tagg") to
            (MifareUltralight.get(tag)?.let { tr("The common sticker kind, made for reading and writing with a phone.", "Den vanliga sorten som klistermärke, gjord för att läsas och skrivas med en telefon.") } ?: tr("Made for reading with a phone.", "Gjord för att läsas med en telefon."))
        "NfcV" in tech -> tr("A long range tag", "En tagg med lång räckvidd") to tr("Often found in library books, ski passes and shops.", "Finns ofta i biblioteksböcker, liftkort och butiker.")
        "NfcF" in tech -> tr("A FeliCa card", "Ett FeliCa-kort") to tr("Mostly travel and payment cards from Japan.", "Mest rese- och betalkort från Japan.")
        "NfcBarcode" in tech -> tr("A printed tag", "En tryckt tagg") to tr("It only holds a number.", "Den har bara ett nummer.")
        else -> tr("A card with a plain chip", "Ett kort med ett enkelt chip") to tr("The phone can read its number and nothing more.", "Telefonen kan läsa dess nummer men inget mer.")
    }
    val state = when {
        ndef != null && ndef.isWritable -> if (records.isEmpty()) Space.BLANK else Space.WRITABLE
        ndef != null -> Space.LOCKED
        NdefFormatable.get(tag) != null -> Space.BLANK
        else -> Space.NOT_FOR_WRITING
    }
    return TagInfo(tag.id.joinToString(":") { "%02X".format(it) }, what, about, records.map(::content), ndef?.maxSize, if (records.isEmpty()) 0 else message!!.byteArrayLength, state)
}

/** Bank cards and passports answer to their public name. The app asks for the name, and reads nothing from them. */
private fun smartCard(tag: Tag): Pair<String, String> {
    val answers = runCatching {
        IsoDep.get(tag).use { d ->
            d.connect(); d.timeout = 1000
            fun knows(name: ByteArray, p2: Int) = d.transceive(byteArrayOf(0, 0xA4.toByte(), 4, p2.toByte(), name.size.toByte()) + name + (if (p2 == 0) byteArrayOf(0) else ByteArray(0)))
                .takeLast(2).let { it.size == 2 && it[0] == 0x90.toByte() && it[1] == 0.toByte() }
            if (knows("2PAY.SYS.DDF01".toByteArray(), 0)) "pay" else if (knows(byteArrayOf(0xA0.toByte(), 0, 0, 2, 0x47, 0x10, 1), 0x0C)) "pass" else ""
        }
    }.getOrDefault("")
    return when (answers) {
        "pay" -> tr("A bank card", "Ett bankkort") to tr("The phone sees that it is one, and stops there. It can't be copied: the secret never leaves the chip.", "Telefonen ser att det är ett sådant och stannar där. Det går inte att kopiera: hemligheten lämnar aldrig chippet.")
        "pass" -> tr("A passport or ID card", "Ett pass eller id-kort") to tr("The content only opens with the details printed inside it.", "Innehållet öppnas bara med uppgifterna som är tryckta i det.")
        else -> tr("A card with a computer chip", "Ett kort med datachip") to tr("For example a travel card, work badge or key card. What is on it is protected.", "Till exempel resekort, passerkort eller nyckelkort. Innehållet är skyddat.")
    }
}

private fun content(r: NdefRecord): Content {
    val link = r.toUri()?.toString()
    val mime = r.toMimeType()
    return when {
        r.tnf == NdefRecord.TNF_WELL_KNOWN && r.type.contentEquals(NdefRecord.RTD_TEXT) -> Content(tr("Text", "Text"), text(r.payload))
        mime == WSC -> readWifi(r.payload)?.let { Content(tr("Wi-Fi network", "Wifi-nätverk"), it.name, secret = it.password.ifEmpty { null }) } ?: Content(tr("Wi-Fi network", "Wifi-nätverk"), tr("Can't be read", "Går inte att läsa"))
        r.tnf == NdefRecord.TNF_EXTERNAL_TYPE && String(r.type) == "android.com:pkg" -> Content(tr("Opens an app", "Öppnar en app"), String(r.payload))
        link != null -> when {
            link.startsWith("tel:") -> Content(tr("Phone number", "Telefonnummer"), link.drop(4), link)
            link.startsWith("mailto:") -> Content(tr("Email address", "E-postadress"), link.drop(7), link)
            link.startsWith("geo:") -> Content(tr("Place", "Plats"), link.drop(4), link)
            else -> Content(tr("Link", "Länk"), link, link)
        }
        mime != null && (mime.contains("vcard") || mime.startsWith("text/")) -> Content(if (mime.contains("vcard")) tr("Contact", "Kontakt") else tr("Text", "Text"), String(r.payload).take(1000))
        else -> Content(tr("Something else", "Något annat"), (mime ?: String(r.type)) + ", ${r.payload.size} " + tr("bytes", "byte"))
    }
}

private fun text(p: ByteArray): String {
    if (p.isEmpty()) return ""
    val skip = 1 + (p[0].toInt() and 63); if (skip > p.size) return ""
    return String(p, skip, p.size - skip, if (p[0].toInt() and 128 == 0) Charsets.UTF_8 else Charsets.UTF_16)
}

fun linkMessage(url: String) = NdefMessage(NdefRecord.createUri(url))
fun textMessage(s: String) = NdefMessage(NdefRecord.createTextRecord(Locale.getDefault().language.ifEmpty { "en" }, s))
fun wifiMessage(w: Wifi) = NdefMessage(NdefRecord.createMime(WSC, wifiBytes(w)))

/** Writes and then reads it back: only what comes back the same counts as written. */
fun write(tag: Tag, m: NdefMessage): Written = try {
    val n = Ndef.get(tag); val f = NdefFormatable.get(tag)
    when {
        n != null -> n.use {
            n.connect()
            if (!n.isWritable) Written.Failed(tr("This tag is locked, so nothing can be written to it.", "Taggen är låst, så det går inte att skriva på den."))
            else if (n.maxSize < m.byteArrayLength) Written.Failed(tr("Too long: this tag holds ${n.maxSize} bytes and this needs ${m.byteArrayLength}.", "För långt: taggen rymmer ${n.maxSize} byte och det här behöver ${m.byteArrayLength}."))
            else { n.writeNdefMessage(m); if (n.ndefMessage == m) Written.Checked else Written.Failed(tr("The tag doesn't have what was written. Try again.", "Taggen har inte det som skrevs. Försök igen.")) }
        }
        f != null -> f.use { f.connect(); f.format(m); Written.NotReadBack }
        else -> Written.Failed(tr("This isn't a tag you can write to.", "Det här är inte en tagg som går att skriva på."))
    }
} catch (e: TagLostException) { Written.Failed(tr("The tag moved away too soon. Hold it still and try again.", "Taggen försvann för tidigt. Håll den still och försök igen."))
} catch (e: Exception) { Written.Failed(tr("It didn't work. Hold the tag still and try again.", "Det gick inte. Håll taggen still och försök igen.")) }
