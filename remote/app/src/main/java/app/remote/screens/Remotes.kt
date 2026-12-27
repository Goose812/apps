package app.remote.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.onClick
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import app.remote.*
import app.remote.ir.*
import app.remote.phone.Tests
import app.remote.ui.*
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeoutOrNull

fun Kind.label() = when (this) { Kind.TV -> "TV"; Kind.AMP -> tr("Sound", "Ljud"); Kind.PROJECTOR -> tr("Projector", "Projektor"); Kind.LIGHT -> tr("Lamp", "Lampa") }
private fun Kind.the() = when (this) { Kind.TV -> tr("the TV", "tv:n"); Kind.AMP -> tr("the amplifier or soundbar", "förstärkaren eller högtalaren"); Kind.PROJECTOR -> tr("the projector", "projektorn"); Kind.LIGHT -> tr("the lamp", "lampan") }
private fun Kind.icon() = if (this == Kind.LIGHT) Ic.bulb else Ic.remote
/** Remotes for lamps go by their number of buttons. */
private fun brandName(brand: String) = if (brand.toIntOrNull() != null) tr("$brand buttons", "$brand knappar") else brand

/** The heading of the three main screens. */
@Composable
fun Head(title: String) {
    val main = LocalMain.current
    Row(Modifier.fillMaxWidth().padding(start = 24.dp, end = 12.dp, top = 20.dp), verticalAlignment = Alignment.CenterVertically) {
        Txt(title, Modifier.weight(1f), style = Type.display); IconBtn(Ic.info, tr("About and language", "Om appen och språk")) { main.go(Screen.About) }
    }
}

@Composable
fun RemotesTab() {
    val main = LocalMain.current; val all = Remotes.all
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState())) {
        Head(tr("Remotes", "Fjärrkontroller"))
        Column(Modifier.padding(horizontal = 24.dp)) {
            Spacer(Modifier.height(16.dp))
            if (!Ir.available) {
                Txt(tr("This phone has no infrared transmitter, so it can't work as a remote for a TV that listens for one.", "Telefonen har ingen infraröd sändare och kan därför inte vara fjärrkontroll till en tv som lyssnar efter en."), color = Ark.muted)
                Spacer(Modifier.height(24.dp)); PillOutline(tr("See what it does have", "Se vad den har")) { main.tab = Tab.PHONE }
                return@Column
            }
            if (all.isEmpty()) Txt(tr("Pick your brand and try codes until the TV or lamp reacts. Then the remote is saved here.", "Välj märke och prova koder tills tv:n eller lampan reagerar. Sedan sparas fjärrkontrollen här."), color = Ark.muted)
            all.sortedWith(compareBy({ it.room.lowercase() }, { it.name.lowercase() })).forEach { r ->
                Hair(); Row2(r.kind.icon(), r.name, r.room.ifEmpty { r.kind.label() }, Modifier.heightIn(min = 72.dp), trailing = { Icn(Ic.right, null, size = 20.dp, tint = Ark.muted) }) { main.go(Screen.Use(r.id)) }
            }
            if (all.isNotEmpty()) Hair()
            Spacer(Modifier.height(24.dp))
            val add = tr("Add a remote", "Lägg till fjärrkontroll")
            if (all.isEmpty()) Pill(add, icon = Ic.plus) { main.go(Screen.Brands) } else PillOutline(add, icon = Ic.plus) { main.go(Screen.Brands) }
            Spacer(Modifier.height(24.dp))
        }
    }
}

@Composable
fun BrandsScreen() {
    val main = LocalMain.current
    var kind by rememberSaveable { mutableStateOf(Kind.TV) }; var find by rememberSaveable { mutableStateOf("") }
    val brands = remember(kind) { Remotes.codes.filter { it.kind == kind }.map { it.brand }.distinct().sortedBy { it.lowercase() } }
    val shown = brands.filter { it.contains(find.trim(), true) }
    Column(Modifier.fillMaxSize()) {
        val lamp = kind == Kind.LIGHT
        TopBar(if (lamp) tr("Which remote did it have?", "Vilken fjärrkontroll hade den?") else tr("Which brand is it?", "Vilket märke är det?"), main::back)
        Column(Modifier.padding(horizontal = 24.dp)) {
            Choice(null, Kind.entries.map { it to it.label() }, kind) { kind = it; find = "" }
            Spacer(Modifier.height(16.dp))
            if (!lamp) Field(find, tr("Search", "Sök")) { find = it }; Spacer(Modifier.height(12.dp))
        }
        if (lamp) return@Column Lamps()
        LazyColumn(Modifier.weight(1f), contentPadding = PaddingValues(horizontal = 24.dp)) {
            items(shown, key = { it }) { b -> Hair(); Row2(null, b, trailing = { Icn(Ic.right, null, size = 20.dp, tint = Ark.muted) }) { main.go(Screen.Try(kind, b)) } }
            item(key = "all") {
                Hair(); Spacer(Modifier.height(24.dp))
                Txt(if (shown.isEmpty()) tr("No codes for that brand", "Inga koder för det märket") else tr("Not in the list?", "Finns inte i listan?"), style = Type.heading)
                Spacer(Modifier.height(4.dp)); Txt(tr("Many brands share the same codes, so another brand's may work.", "Många märken delar samma koder, så ett annat märkes kan fungera."), style = Type.small, color = Ark.muted)
                Spacer(Modifier.height(16.dp)); PillOutline(tr("Try every code", "Prova alla koder")) { main.go(Screen.Try(kind, null)) }; Spacer(Modifier.height(32.dp))
            }
        }
    }
}

/** One code at a time. Infrared goes one way, so the person has to say whether anything happened. */
@Composable
fun TryScreen(s: Screen.Try) {
    val main = LocalMain.current; val scope = rememberCoroutineScope()
    val sets = remember(s) { candidates(Remotes.codes, s.kind, s.brand) }
    var at by rememberSaveable { mutableIntStateOf(0) }; var sent by rememberSaveable { mutableStateOf(false) }; var found by rememberSaveable { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }; var busy by remember { mutableStateOf(false) }
    val the = s.kind.the()
    fun send(i: Int, key: String = sets[i].probe) { if (busy) return; busy = true; scope.launch { error = Ir.press(sets[i].keys.getValue(key)); sent = error == null; busy = false } }

    Column(Modifier.fillMaxSize()) {
        val lamp = s.kind == Kind.LIGHT
        TopBar(s.brand?.let(::brandName) ?: if (lamp) tr("Every lamp code", "Alla lampkoder") else tr("Every brand", "Alla märken"), main::back)
        if (found) return@Column SaveForm(s, sets[at])
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = 24.dp)) {
            if (at >= sets.size) return@Column Nothing(s, sets.size) { at = 0; sent = false }
            val set = sets[at]; Spacer(Modifier.height(12.dp))
            Txt(tr("CODE ${at + 1} OF ${sets.size}", "KOD ${at + 1} AV ${sets.size}"), style = Type.digits, color = Ark.muted); Spacer(Modifier.height(8.dp))
            Txt(if (sent && lamp) tr("Did the lamp go off?", "Släcktes lampan?") else if (sent) tr("Did $the react?", "Reagerade $the?") else tr("Point the top of the phone at $the.", "Rikta telefonens överkant mot $the."), style = Type.display); Spacer(Modifier.height(12.dp))
            Txt(if (sent && lamp) tr("If it changed in some other way, a similar remote is close: go on to the next code.", "Om den ändrades på något annat sätt är en liknande fjärrkontroll nära: gå vidare till nästa kod.")
                else if (lamp) tr("Have it switched on, with the little eye on its cable or box in sight. The phone sends the off button.", "Ha den tänd, med det lilla ögat på sladden eller dosan synligt. Telefonen sänder av-knappen.")
                else if (sent) tr("Give it a few seconds. Infrared only goes one way, so the phone can't know: you have to look.", "Ge den några sekunder. Infrarött går bara åt ett håll, så telefonen kan inte veta: du måste titta.")
                else if (set.probe == "power_off") tr("This remote has separate buttons for on and off. Have $the switched on to begin with.", "Den här fjärrkontrollen har skilda knappar för på och av. Ha $the på när du börjar.")
                else tr("It should be plugged in, and nothing in the way. The phone sends the power button.", "Den ska ha ström och inget får stå i vägen. Telefonen sänder strömknappen."), color = Ark.muted)
            if (s.brand == null) { Spacer(Modifier.height(8.dp)); Txt(tr("From: ", "Från: ") + brandName(set.brand), style = Type.small, color = Ark.muted) }
            error?.let { Spacer(Modifier.height(12.dp)); Txt(tr("The phone couldn't send: ", "Telefonen kunde inte sända: ") + it, color = Ark.minus) }
        }
        if (at < sets.size) Column(Modifier.padding(24.dp)) {
            if (!sent) Pill(tr("Send", "Sänd"), Modifier.fillMaxWidth(), enabled = !busy) { send(at) }
            else {
                Pill(if (lamp) tr("Yes, it went off", "Ja, den släcktes") else tr("Yes, it reacted", "Ja, den reagerade"), Modifier.fillMaxWidth()) { Tests.set("ir", true); found = true }; Spacer(Modifier.height(12.dp))
                PillOutline(if (at + 1 < sets.size) tr("No, send the next code", "Nej, sänd nästa kod") else tr("No", "Nej"), Modifier.fillMaxWidth(), enabled = !busy) { at++; if (at < sets.size) send(at) }
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(24.dp)) {
                    LinkBtn(tr("Send it again", "Sänd igen")) { send(at) }
                    if (at > 0) LinkBtn(tr("Back to the one before", "Tillbaka till förra")) { at--; send(at) }
                }
            }
        }
    }
}

@Composable
private fun Nothing(s: Screen.Try, tried: Int, again: () -> Unit) {
    val main = LocalMain.current
    Spacer(Modifier.height(12.dp)); Txt(tr("None of them worked", "Ingen av dem fungerade"), style = Type.display); Spacer(Modifier.height(12.dp))
    Txt(tr("You tried $tried of $tried. The likely reasons:", "Du provade $tried av $tried. Troliga orsaker:"), color = Ark.muted); Spacer(Modifier.height(12.dp))
    for (t in listOf(
        if (s.kind == Kind.LIGHT) tr("It listens to radio, Bluetooth or Wi-Fi and not infrared. Common for smart lamps, and for remotes without a small bulb at the front.", "Den lyssnar på radio, Bluetooth eller wifi och inte infrarött. Vanligt för smarta lampor och för fjärrkontroller utan en liten lampa längst fram.")
        else tr("It listens to Bluetooth or Wi-Fi and not infrared. Common for sticks, boxes and some new TVs.", "Den lyssnar på Bluetooth eller wifi och inte infrarött. Vanligt för stickor, boxar och en del nya tv-apparater."),
        tr("The app doesn't have its code.", "Appen har inte dess kod."),
        tr("Something was in the way, or the phone pointed wrong. Hold it a metre or two away.", "Något var i vägen, eller så pekade telefonen fel. Håll den någon meter bort."),
    )) Row(Modifier.padding(vertical = 6.dp)) { Txt("–", Modifier.width(16.dp), color = Ark.muted); Txt(t) }
    Spacer(Modifier.height(24.dp))
    if (s.brand != null) { Pill(if (s.kind == Kind.LIGHT) tr("Try every code", "Prova alla koder") else tr("Try every brand's codes", "Prova alla märkens koder"), Modifier.fillMaxWidth()) { main.back(); main.go(Screen.Try(s.kind, null, s.replace)) }; Spacer(Modifier.height(12.dp)) }
    PillOutline(tr("Start over", "Börja om"), Modifier.fillMaxWidth(), onClick = again); Spacer(Modifier.height(12.dp))
    if (Tests.of("ir") != true) LinkBtn(tr("Check that the transmitter works", "Kontrollera att sändaren fungerar")) { main.go(Screen.PartInfo("ir")) }
}

@Composable
private fun SaveForm(s: Screen.Try, found: CodeSet) {
    val alike = remember(found) { if (s.brand == null) lookalikes(Remotes.codes, found) else listOf(found) }; var pick by rememberSaveable { mutableIntStateOf(maxOf(alike.indexOf(found), 0)) }; val set = alike[pick]
    val main = LocalMain.current; val old = s.replace?.let(Remotes::get)
    var name by rememberSaveable { mutableStateOf(old?.name ?: if (s.brand == null || s.kind == Kind.LIGHT) s.kind.label() else set.brand) }; var room by rememberSaveable { mutableStateOf(old?.room.orEmpty()) }
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = 24.dp)) {
        Spacer(Modifier.height(12.dp)); Txt(tr("Found it", "Där var den"), style = Type.display); Spacer(Modifier.height(12.dp))
        Txt(tr("Give the remote a name. If some buttons do nothing later, its menu lets you look for a better code.", "Ge fjärrkontrollen ett namn. Om några knappar inte gör något sedan kan du leta efter en bättre kod i dess meny."), color = Ark.muted); Spacer(Modifier.height(24.dp))
        if (alike.size > 1) {
            Choice(tr("How many buttons did its remote have?", "Hur många knappar hade dess fjärrkontroll?"), alike.mapIndexed { i, x -> i to x.brand }, pick) { pick = it }; Spacer(Modifier.height(8.dp))
            Txt(tr("These switch off with the same signal. Not sure? Take the one with most buttons.", "De här släcks med samma signal. Osäker? Ta den med flest knappar."), style = Type.small, color = Ark.muted); Spacer(Modifier.height(24.dp))
        }
        Names(name, room, { name = it }, { room = it }); Spacer(Modifier.height(32.dp))
        Pill(tr("Save", "Spara"), Modifier.fillMaxWidth(), enabled = name.isNotBlank()) {
            val r = Remote(old?.id ?: System.currentTimeMillis().toString(), name.trim(), room.trim(), set.kind, set.brand, set.keys); Remotes.save(r); main.home(Screen.Use(r.id))
        }
        Spacer(Modifier.height(24.dp))
    }
}

@Composable
private fun Names(name: String, room: String, onName: (String) -> Unit, onRoom: (String) -> Unit) {
    Field(name, tr("Name", "Namn"), next = true, onChange = onName); Spacer(Modifier.height(20.dp))
    Field(room, tr("Room (if you like)", "Rum (om du vill)"), onChange = onRoom)
    val rooms = Remotes.all.map { it.room }.filter { it.isNotEmpty() }.distinct()
    if (rooms.isNotEmpty()) { Spacer(Modifier.height(12.dp)); Choice(null, rooms.map { it to it }, room, onSelect = onRoom) }
}

// ── The remote itself ──

private enum class Page { MAIN, DIGITS, MORE }

private val icons: Map<String, ImageVector> get() = mapOf("power" to Ic.power, "mute" to Ic.mute, "input" to Ic.input, "up" to Ic.up, "down" to Ic.down, "left" to Ic.left, "right" to Ic.right, "back" to Ic.back, "home" to Ic.home, "menu" to Ic.menu, "exit" to Ic.exit, "info" to Ic.info,
    "play" to Ic.play, "pause" to Ic.pause, "play_pause" to Ic.playPause, "stop" to Ic.stop, "rew" to Ic.rew, "ff" to Ic.ff, "prev" to Ic.prev, "next" to Ic.next, "rec" to Ic.rec, "vol_up" to Ic.plus, "vol_down" to Ic.minus, *listOf("light", "speed", "red", "green", "blue", "white").flatMap { listOf("${it}_up" to Ic.plus, "${it}_down" to Ic.minus) }.toTypedArray(), "mode_up" to Ic.right, "mode_down" to Ic.left, "ch_up" to Ic.up, "ch_down" to Ic.down)

private fun keyName(k: String) = if (k.startsWith("x")) k.drop(1) else rgb(k)?.let(::colourName) ?: when (k) {
    "light_up" -> tr("Brighter", "Ljusare"); "light_down" -> tr("Dimmer", "Mörkare"); "speed_up" -> tr("Faster", "Snabbare"); "speed_down" -> tr("Slower", "Långsammare"); "mode_up" -> tr("Next effect", "Nästa effekt"); "mode_down" -> tr("Previous effect", "Förra effekten")
    "candle" -> tr("Flicker", "Fladdra"); "steady" -> tr("Steady", "Fast sken"); "white_on" -> tr("White on", "Vitt på"); "white_off" -> tr("White off", "Vitt av"); "white_up" -> tr("More white", "Mer vitt"); "white_down" -> tr("Less white", "Mindre vitt")
    "red_up" -> tr("More red", "Mer rött"); "red_down" -> tr("Less red", "Mindre rött"); "green_up" -> tr("More green", "Mer grönt"); "green_down" -> tr("Less green", "Mindre grönt"); "blue_up" -> tr("More blue", "Mer blått"); "blue_down" -> tr("Less blue", "Mindre blått")
    "power" -> tr("Power", "Ström"); "power_on" -> tr("On", "På"); "power_off" -> tr("Off", "Av"); "mute" -> tr("Mute", "Ljud av"); "input" -> tr("Input", "Källa"); "vol_up" -> tr("Volume up", "Höj volymen"); "vol_down" -> tr("Volume down", "Sänk volymen")
    "ch_up" -> tr("Next channel", "Nästa kanal"); "ch_down" -> tr("Previous channel", "Förra kanalen"); "up" -> tr("Up", "Upp"); "down" -> tr("Down", "Ner"); "left" -> tr("Left", "Vänster"); "right" -> tr("Right", "Höger"); "ok" -> "OK"
    "back" -> tr("Back", "Tillbaka"); "home" -> tr("Home", "Hem"); "menu" -> tr("Menu", "Meny"); "exit" -> tr("Exit", "Avsluta"); "info" -> "Info"; "guide" -> tr("Guide", "Tv-guide"); "settings" -> tr("Settings", "Inställningar"); "options" -> tr("Options", "Alternativ")
    "play" -> tr("Play", "Spela"); "pause" -> tr("Pause", "Pausa"); "play_pause" -> tr("Play or pause", "Spela eller pausa"); "stop" -> tr("Stop", "Stopp"); "rew" -> tr("Rewind", "Spola bakåt"); "ff" -> tr("Fast forward", "Spola framåt"); "prev" -> tr("Previous", "Föregående"); "next" -> tr("Next", "Nästa"); "rec" -> tr("Record", "Spela in")
    "text" -> tr("Teletext", "Text-tv"); "subtitle" -> tr("Subtitles", "Undertexter"); "sleep" -> tr("Sleep timer", "Insomningstimer"); "red" -> tr("Red", "Röd"); "green" -> tr("Green", "Grön"); "yellow" -> tr("Yellow", "Gul"); "blue" -> tr("Blue", "Blå")
    "bass_up" -> tr("Bass +", "Bas +"); "bass_down" -> tr("Bass −", "Bas −"); "treble_up" -> tr("Treble +", "Diskant +"); "treble_down" -> tr("Treble −", "Diskant −"); "freeze" -> tr("Freeze", "Frys bilden"); "blank" -> tr("Blank", "Släck bilden"); "keystone" -> "Keystone"; "aspect" -> tr("Picture shape", "Bildformat")
    else -> k
}

/** These go on for as long as they are held. */
private val held = setOf("vol_up", "vol_down", "ch_up", "ch_down", "up", "down", "left", "right", "bass_up", "bass_down", "treble_up", "treble_down", "light_up", "light_down", "white_up", "white_down", "red_up", "red_down", "green_up", "green_down", "blue_up", "blue_down")
private val media = listOf("prev", "rew", "play", "play_pause", "pause", "stop", "ff", "next", "rec")
private val main1 = setOf("power", "power_on", "power_off", "mute", "input", "vol_up", "vol_down", "ch_up", "ch_down", "up", "down", "left", "right", "ok", "back", "home", "menu", "exit", "info")
private val colours = listOf("red" to Color(0xFFE5484D), "green" to Color(0xFF46A758), "yellow" to Color(0xFFF5D90A), "blue" to Color(0xFF3E8BFF))

@Composable
fun UseScreen(id: String) {
    val main = LocalMain.current; val r = Remotes.get(id) ?: return
    var page by rememberSaveable { mutableStateOf(Page.MAIN) }; var menu by remember { mutableStateOf(false) }; var status by remember { mutableStateOf<Pair<String, Boolean>?>(null) }
    val keys = r.keys; val rest = keys.keys.filter { it !in main1 && it.toIntOrNull() == null && !(it == "guide" && ("up" in keys || "ok" in keys)) }
    val press: suspend (String, Boolean) -> Unit = { k, first ->
        val e = if (first) Ir.press(keys.getValue(k)) else Ir.hold(keys.getValue(k))
        status = if (e == null) tr("Sent: ", "Sänt: ") + keyName(k).lowercase() to true else tr("Couldn't send: ", "Kunde inte sända: ") + e to false
    }
    Column(Modifier.fillMaxSize()) {
        TopBar(if (r.room.isEmpty()) r.name else "${r.name}, ${r.room}", main::back) { IconBtn(Ic.more, tr("Change this remote", "Ändra fjärrkontrollen")) { menu = true } }
        val lamp = r.kind == Kind.LIGHT
        val pages = if (lamp) emptyList() else listOfNotNull(Page.MAIN to tr("Main", "Vanliga"), (Page.DIGITS to tr("Numbers", "Siffror")).takeIf { "1" in keys }, (Page.MORE to tr("More", "Fler")).takeIf { rest.isNotEmpty() })
        if (pages.size > 1) { Tabs(pages, page) { page = it }; Hair() }
        Box(Modifier.weight(1f).fillMaxWidth(), Alignment.TopCenter) {
            Column(Modifier.widthIn(max = 420.dp).fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = 24.dp, vertical = 20.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                if (lamp) LampPage(keys, press) else when (page) { Page.MAIN -> MainPage(keys, press); Page.DIGITS -> Digits(keys, press); Page.MORE -> More(keys, rest, press) }
            }
        }
        Txt(status?.first ?: tr("Point the top of the phone at it", "Rikta telefonens överkant mot den"), Modifier.fillMaxWidth().padding(12.dp), style = Type.digits, color = if (status?.second == false) Ark.minus else Ark.muted, align = TextAlign.Center, maxLines = 2)
    }
    if (menu) EditSheet(r) { menu = false }
}

@Composable
private fun MainPage(keys: Map<String, String>, press: suspend (String, Boolean) -> Unit) {
    val gap = 12.dp
    // Power keeps its place at the top, alone in the accent colour
    val power = listOf("power").filter { it in keys }.ifEmpty { listOf("power_on", "power_off").filter { it in keys } }
    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(gap)) {
        power.forEach { Key(it, press, Modifier.weight(1f), 64.dp, strong = it != "power_on") }
        if ("input" in keys) Key("input", press, Modifier.weight(1f), 64.dp, words = true)
    }
    Spacer(Modifier.height(20.dp))
    val vol = "vol_up" in keys || "vol_down" in keys; val ch = "ch_up" in keys || "ch_down" in keys
    val middle = listOf("mute", "home", "menu").filter { it in keys }
    Row(Modifier.fillMaxWidth().height(200.dp), horizontalArrangement = Arrangement.spacedBy(gap)) {
        if (vol) Rocker("vol_up", "vol_down", tr("VOL", "VOL"), keys, press, Modifier.weight(1f))
        if (middle.isNotEmpty()) Column(Modifier.weight(1f).fillMaxHeight(), verticalArrangement = Arrangement.spacedBy(gap)) { middle.forEach { Key(it, press, Modifier.fillMaxWidth().weight(1f), null) } }
        if (ch) Rocker("ch_up", "ch_down", tr("CH", "KAN"), keys, press, Modifier.weight(1f))
    }
    if ("up" in keys || "ok" in keys) {
        Spacer(Modifier.height(20.dp))
        for (row in listOf(listOf("back", "up", "info"), listOf("left", "ok", "right"), listOf("exit", "down", "guide"))) {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(gap)) { row.forEach { k -> if (k in keys) Key(k, press, Modifier.weight(1f), 68.dp, quiet = k in setOf("back", "info", "exit", "guide")) else Spacer(Modifier.weight(1f)) } }
            Spacer(Modifier.height(gap))
        }
    } else listOf("back", "exit", "info").filter { it in keys }.takeIf { it.isNotEmpty() }?.let { l ->
        Spacer(Modifier.height(20.dp)); Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(gap)) { l.forEach { Key(it, press, Modifier.weight(1f), 64.dp, words = true) } }
    }
}

@Composable
private fun Digits(keys: Map<String, String>, press: suspend (String, Boolean) -> Unit) {
    for (row in listOf("123", "456", "789", " 0 ")) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) { row.forEach { c -> if (c.toString() in keys) Key(c.toString(), press, Modifier.weight(1f), 76.dp) else Spacer(Modifier.weight(1f)) } }
        Spacer(Modifier.height(12.dp))
    }
}

@Composable
private fun More(keys: Map<String, String>, rest: List<String>, press: suspend (String, Boolean) -> Unit) {
    val gap = 12.dp
    val colour = colours.filter { it.first in keys }
    if (colour.isNotEmpty()) { Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(gap)) { colour.forEach { (k, c) -> Key(k, press, Modifier.weight(1f), 56.dp, bar = c) } }; Spacer(Modifier.height(24.dp)) }
    val play = media.filter { it in keys }
    play.chunked(4).forEach { row -> Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(gap)) { row.forEach { Key(it, press, Modifier.weight(1f), 56.dp) }; repeat(4 - row.size) { Spacer(Modifier.weight(1f)) } }; Spacer(Modifier.height(gap)) }
    if (play.isNotEmpty()) Spacer(Modifier.height(12.dp))
    rest.filter { k -> k !in media && colours.none { it.first == k } }.chunked(2).forEach { row ->
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(gap)) { row.forEach { Key(it, press, Modifier.weight(1f), 56.dp, words = true) }; if (row.size == 1) Spacer(Modifier.weight(1f)) }; Spacer(Modifier.height(gap))
    }
}

/** Two buttons in one tall frame, like on an ordinary remote. */
@Composable
private fun Rocker(up: String, down: String, label: String, keys: Map<String, String>, press: suspend (String, Boolean) -> Unit, modifier: Modifier) =
    Column(modifier.fillMaxHeight().clip(R).border(1.dp, Ark.lineStrong, R), horizontalAlignment = Alignment.CenterHorizontally) {
        if (up in keys) Key(up, press, Modifier.fillMaxWidth().weight(1f), null, frame = false) else Spacer(Modifier.weight(1f))
        Txt(label, style = Type.digits, color = Ark.muted)
        if (down in keys) Key(down, press, Modifier.fillMaxWidth().weight(1f), null, frame = false) else Spacer(Modifier.weight(1f))
    }

@Composable
internal fun Key(k: String, press: suspend (String, Boolean) -> Unit, modifier: Modifier, height: Dp?, strong: Boolean = false, words: Boolean = false, quiet: Boolean = false, frame: Boolean = true, bar: Color? = null, fill: Color? = null) {
    val scope = rememberCoroutineScope(); val touch = LocalHapticFeedback.current; val name = keyName(k); val send by rememberUpdatedState(press); var down by remember { mutableStateOf(false) }
    fun one() { touch.performHapticFeedback(HapticFeedbackType.VirtualKey); scope.launch { send(k, true) } }
    val back = fill ?: if (strong) Ark.accent else if (down) Ark.surface2 else if (quiet || !frame) Color.Transparent else Ark.surface
    Box(
        modifier.then(if (height != null) Modifier.height(height) else Modifier).clip(R).background(back).then(if (frame && !strong && !quiet) Modifier.border(if (fill != null && down) 3.dp else 1.dp, if (fill == null) Ark.line else if (down) Ark.text else Ark.lineStrong, R) else Modifier)
            .semantics { contentDescription = name; role = Role.Button; onClick { one(); true } }
            .pointerInput(k) {
                detectTapGestures(onPress = {
                    // A finger that starts to scroll takes the press back, so wait a moment before sending
                    val early = withTimeoutOrNull(70) { tryAwaitRelease() }
                    if (early == false) return@detectTapGestures
                    down = true; one()
                    if (early == null) {
                        val more = if (k in held) scope.launch { delay(350); while (true) { send(k, false); delay(20) } } else null
                        tryAwaitRelease(); more?.cancel()
                    } else scope.launch { delay(90); down = false }.join()
                    down = false
                })
            },
        Alignment.Center,
    ) {
        val c = if (strong) Ark.onAccent else if (quiet) Ark.muted else Ark.text; val icon = icons[k]
        when {
            fill != null -> Unit
            bar != null -> Box(Modifier.width(28.dp).height(6.dp).background(bar))
            words -> Txt(name, Modifier.padding(horizontal = 8.dp), style = Type.button, color = c, maxLines = 1)
            k.toIntOrNull() != null -> Txt(k, style = Type.title)
            k == "ok" -> Txt("OK", style = Type.heading, color = c)
            icon != null -> Icn(icon, null, size = 26.dp, tint = c)
            else -> Txt(name, Modifier.padding(horizontal = 8.dp), style = Type.button, color = c, maxLines = 1)
        }
    }
}

@Composable
private fun EditSheet(r: Remote, close: () -> Unit) {
    val main = LocalMain.current
    var name by remember { mutableStateOf(r.name) }; var room by remember { mutableStateOf(r.room) }; var sure by remember { mutableStateOf(false) }
    Sheet(tr("Change this remote", "Ändra fjärrkontrollen"), close) {
        Names(name, room, { name = it }, { room = it }); Spacer(Modifier.height(24.dp))
        Pill(tr("Save", "Spara"), Modifier.fillMaxWidth(), enabled = name.isNotBlank()) { Remotes.save(r.copy(name = name.trim(), room = room.trim())); close() }; Spacer(Modifier.height(16.dp))
        LinkBtn(tr("Some buttons do nothing: look for a better code", "Några knappar gör inget: leta efter en bättre kod")) { close(); main.go(Screen.Try(r.kind, r.brand.takeIf { r.kind != Kind.LIGHT }, r.id)) }
        LinkBtn(tr("Delete this remote", "Ta bort fjärrkontrollen"), color = Ark.minus) { sure = true }
    }
    if (sure) Confirm(tr("Delete ${r.name}?", "Ta bort ${r.name}?"), tr("You can find it again by trying codes.", "Du kan hitta den igen genom att prova koder."), tr("Delete", "Ta bort"), true, { sure = false }) { close(); main.home(); Remotes.delete(r.id) }
}
