package app.remote.screens

import android.content.Intent
import android.net.Uri
import android.nfc.NdefMessage
import android.nfc.NfcAdapter
import android.nfc.Tag
import android.provider.Settings
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import app.remote.*
import app.remote.nfc.*
import app.remote.phone.Tests
import app.remote.ui.*

/** While this is on screen, tags come to the app. [f] runs in the background and may talk to the tag. */
@Composable
fun ReadTags(f: (Tag) -> Unit) {
    val main = LocalMain.current; val g by rememberUpdatedState(f)
    DisposableEffect(Unit) { val mine: (Tag) -> Unit = { g(it) }; main.tags(mine); onDispose { main.tags(null) } }
}

/** Says why tags can't be read, or shows [content]. */
@Composable
private fun NeedsNfc(content: @Composable () -> Unit) {
    val main = LocalMain.current; main.returns
    val nfc = NfcAdapter.getDefaultAdapter(main)
    when {
        nfc == null && !app.remote.ir.Ir.pretend -> Txt(tr("This phone has no NFC, so it can't read or write tags.", "Telefonen saknar NFC och kan därför inte läsa eller skriva taggar."), color = Ark.muted)
        nfc?.isEnabled == false -> { Txt(tr("NFC is switched off.", "NFC är avstängt.")); Spacer(Modifier.height(16.dp)); Pill(tr("Open the settings", "Öppna inställningarna")) { runCatching { main.startActivity(Intent(Settings.ACTION_NFC_SETTINGS)) } } }
        else -> content()
    }
}

@Composable
fun TagsTab() {
    val main = LocalMain.current
    var info by remember { mutableStateOf(if (Demo.tag) TagInfo("04:A2:1B:7C:90:11:80", tr("An NFC tag", "En NFC-tagg"), tr("The common sticker kind, made for reading and writing with a phone.", "Den vanliga sorten som klistermärke, gjord för att läsas och skrivas med en telefon."), listOf(Content(tr("Link", "Länk"), "https://example.com", "https://example.com"), Content(tr("Wi-Fi network", "Wifi-nätverk"), "Example", secret = "password")), 492, 74, Space.WRITABLE) else null) }
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState())) {
        Head(tr("NFC tags", "NFC-taggar"))
        Column(Modifier.padding(horizontal = 24.dp)) {
            Spacer(Modifier.height(16.dp))
            NeedsNfc {
                ReadTags { t -> info = read(t); Tests.set("nfc", true) }
                val i = info
                if (i == null) Txt(tr("Hold a tag or card against the back of the phone, near the camera, to see what it is.", "Håll en tagg eller ett kort mot telefonens baksida, nära kameran, för att se vad det är."), color = Ark.muted) else TagCard(i)
                Spacer(Modifier.height(24.dp)); PillOutline(tr("Write to a tag", "Skriv på en tagg"), icon = Ic.edit) { main.go(Screen.Write) }
            }
            Spacer(Modifier.height(40.dp)); Txt(tr("What a phone can't do", "Vad en telefon inte kan"), style = Type.title); Spacer(Modifier.height(8.dp))
            for ((a, b) in listOf(
                tr("Copy a bank card", "Kopiera ett bankkort") to tr("The card proves itself with a secret that can't be read out. To pay with the phone, add the card in the bank's app or Google Wallet.", "Kortet bevisar vem det är med en hemlighet som inte går att läsa ut. För att betala med telefonen lägger du in kortet i bankens app eller Google Wallet."),
                tr("Become your door tag or bus card", "Bli din dörrbricka eller ditt busskort") to tr("Most are locked, and Android doesn't let a phone pretend to be another card's number. Ask whoever runs the door or the buses for an app.", "De flesta är låsta, och Android låter inte telefonen låtsas ha ett annat korts nummer. Fråga den som sköter dörren eller bussarna om en app."),
                tr("Read from a distance", "Läsa på håll") to tr("A few centimetres is the limit. That is on purpose.", "Några centimeter är gränsen. Det är meningen."),
                tr("Read every tag", "Läsa alla brickor") to tr("Some door tags use another frequency (125 kHz). The phone doesn't notice those at all.", "En del dörrbrickor använder en annan frekvens (125 kHz). Dem märker telefonen inte alls."),
            )) { Hair(); Column(Modifier.padding(vertical = 14.dp)) { Txt(a, style = Type.heading); Txt(b, style = Type.small, color = Ark.muted) } }
            Hair(); Spacer(Modifier.height(32.dp))
        }
    }
}

@Composable
private fun TagCard(i: TagInfo) {
    val main = LocalMain.current
    Column(Modifier.fillMaxWidth().border(1.dp, Ark.lineStrong, R).padding(20.dp)) {
        Txt(i.what, style = Type.title); Spacer(Modifier.height(4.dp)); Txt(i.about, style = Type.small, color = Ark.muted); Spacer(Modifier.height(16.dp))
        for (c in i.contents) {
            var shown by remember(c) { mutableStateOf(false) }
            Txt(c.what, style = Type.label, color = Ark.muted); Txt(c.text)
            c.secret?.let { if (shown) Txt(it, style = Type.digits) else LinkBtn(tr("Show the password", "Visa lösenordet")) { shown = true } }
            c.open?.let { u -> LinkBtn(tr("Open", "Öppna")) { runCatching { main.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(u))) } } }
            Spacer(Modifier.height(12.dp))
        }
        Txt(when (i.state) {
            Space.BLANK -> tr("Empty, and can be written to.", "Tom, och går att skriva på."); Space.WRITABLE -> tr("Can be written to.", "Går att skriva på.")
            Space.LOCKED -> tr("Locked: can be read but not changed.", "Låst: går att läsa men inte ändra."); Space.NOT_FOR_WRITING -> tr("Can't be written to with a phone.", "Går inte att skriva på med en telefon.") }, style = Type.small)
        Spacer(Modifier.height(8.dp))
        if (i.size != null) Txt(tr("${i.used} of ${i.size} bytes used", "${i.used} av ${i.size} byte använda"), style = Type.digits, color = Ark.muted)
        Txt(tr("Number ", "Nummer ") + i.id, style = Type.digits, color = Ark.muted)
    }
}

private enum class What { LINK, TEXT, WIFI }

@Composable
fun WriteScreen() {
    val main = LocalMain.current
    var what by rememberSaveable { mutableStateOf(What.LINK) }; var a by rememberSaveable(what) { mutableStateOf("") }; var b by rememberSaveable(what) { mutableStateOf("") }
    var message by remember { mutableStateOf<NdefMessage?>(null) }; var result by remember { mutableStateOf<Written?>(null) }
    var ask by remember { mutableStateOf<Pair<Tag, TagInfo>?>(null) }; var allowed by remember { mutableStateOf<String?>(null) }

    // Takes the tag either way, so that Android doesn't open the old link while someone is about to write a new one
    ReadTags { t ->
        val m = message
        if (m != null && result !is Written.Checked && result !is Written.NotReadBack && ask == null) {
            val i = read(t)
            if (i.contents.isNotEmpty() && i.state == Space.WRITABLE && allowed != i.id) ask = t to i else result = write(t, m).also { if (it is Written.Checked) Tests.set("nfc", true) }
        }
    }
    Column(Modifier.fillMaxSize()) {
        TopBar(tr("Write to a tag", "Skriv på en tagg"), { if (message != null) { message = null; result = null; allowed = null } else main.back() })
        Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = 24.dp)) {
            Spacer(Modifier.height(8.dp))
            if (message == null) NeedsNfc {
                Choice(null, listOf(What.LINK to tr("Link", "Länk"), What.TEXT to "Text", What.WIFI to tr("Wi-Fi", "Wifi")), what) { what = it }; Spacer(Modifier.height(24.dp))
                when (what) {
                    What.LINK -> Field(a, tr("Web address", "Webbadress")) { a = it }
                    What.TEXT -> Field(a, "Text", single = false) { a = it }
                    What.WIFI -> {
                        Field(a, tr("Network name", "Nätverkets namn"), next = true) { a = it }; Spacer(Modifier.height(20.dp)); Field(b, tr("Password", "Lösenord")) { b = it }; Spacer(Modifier.height(12.dp))
                        Txt(tr("Guests with Android hold their phone to the tag to join. Anyone who can touch the tag can read the password.", "Gäster med Android håller telefonen mot taggen för att ansluta. Alla som kommer åt taggen kan läsa lösenordet."), style = Type.small, color = Ark.muted)
                    }
                }
                val m = remember(what, a, b) { runCatching { when (what) {
                    What.LINK -> asLink(a)?.let(::linkMessage); What.TEXT -> a.trim().ifEmpty { null }?.let(::textMessage)
                    What.WIFI -> if (a.isBlank() || b.isNotEmpty() && b.length !in 8..63) null else wifiMessage(Wifi(a.trim(), b)) } }.getOrNull() }
                if (what == What.WIFI && b.isNotEmpty() && b.length < 8) { Spacer(Modifier.height(8.dp)); Txt(tr("A Wi-Fi password has at least 8 characters.", "Ett wifi-lösenord har minst 8 tecken."), style = Type.small) }
                Spacer(Modifier.height(32.dp)); Pill(tr("Next", "Nästa"), Modifier.fillMaxWidth(), enabled = m != null) { message = m; result = null; allowed = null }
            } else when (val r = result) {
                null -> { Txt(tr("Hold the tag against the back of the phone.", "Håll taggen mot telefonens baksida."), style = Type.display); Spacer(Modifier.height(12.dp)); Txt(tr("Near the camera, and keep it still until it says done. ${message!!.byteArrayLength} bytes.", "Nära kameran, och håll den still tills det står klart. ${message!!.byteArrayLength} byte."), color = Ark.muted) }
                is Written.Failed -> { Txt(tr("Not written", "Inget skrevs"), style = Type.display); Spacer(Modifier.height(12.dp)); Txt(r.why, color = Ark.muted); Spacer(Modifier.height(24.dp)); Txt(tr("Waiting for the tag...", "Väntar på taggen ..."), style = Type.digits, color = Ark.muted) }
                else -> {
                    val sure = r is Written.Checked
                    Txt(if (sure) tr("Done", "Klart") else tr("Written", "Skrivet"), style = Type.display); Spacer(Modifier.height(12.dp))
                    Txt(if (sure) tr("The phone read the tag again, and it has what you wrote.", "Telefonen läste taggen igen, och den har det du skrev.") else tr("The tag was brand new, so the phone couldn't check it in the same go. Hold it to the phone once more under NFC tags to see.", "Taggen var helt ny, så telefonen kunde inte kontrollera den på samma gång. Håll den mot telefonen en gång till under NFC-taggar för att se."), color = Ark.muted)
                    Spacer(Modifier.height(32.dp)); Pill(tr("Finished", "Färdig"), Modifier.fillMaxWidth()) { main.back() }; Spacer(Modifier.height(12.dp))
                    PillOutline(tr("Write the same on another tag", "Skriv samma på en till tagg"), Modifier.fillMaxWidth()) { result = null; allowed = null }
                }
            }
            Spacer(Modifier.height(32.dp))
        }
    }
    ask?.let { (tag, i) ->
        Confirm(tr("Replace what is on it?", "Ersätta det som finns på den?"), tr("The tag already has: ", "Taggen har redan: ") + i.contents.joinToString(", ") { "${it.what.lowercase()} ${it.text.take(80)}" } + ". " + tr("It can't be brought back.", "Det går inte att få tillbaka."), tr("Replace", "Ersätt"), true, { ask = null }) {
            allowed = i.id; ask = null
            // It may still be there. If not, the message says to hold it again.
            val m = message; if (m != null) Thread { result = write(tag, m) }.start()
        }
    }
}
