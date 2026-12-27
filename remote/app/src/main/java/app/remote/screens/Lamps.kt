package app.remote.screens

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import app.remote.*
import app.remote.ir.*
import app.remote.ui.*

/** Lamps and LED strips. Their remotes have no brand, only a number of buttons, so that is what you choose by. */
private class Lamp(val brand: String, val title: String, val note: String, val buttons: Int, val colours: Boolean)

private fun lamps() = listOf(
    Lamp("24", tr("24 buttons", "24 knappar"), tr("LED strips and colour bulbs", "LED-slingor och färglampor"), 24, true),
    Lamp("44", tr("44 buttons", "44 knappar"), tr("LED strips, with DIY buttons", "LED-slingor, med DIY-knappar"), 44, true),
    Lamp("40", tr("40 buttons", "40 knappar"), tr("LED strips with separate white", "LED-slingor med separat vitt"), 40, true),
    Lamp("21", tr("21 buttons", "21 knappar"), tr("LED strips and underwater lamps", "LED-slingor och undervattenslampor"), 21, true),
    Lamp("13", tr("13 buttons", "13 knappar"), tr("Lights with 8 modes and a timer", "Ljus med 8 lägen och timer"), 13, false),
    Lamp("10", tr("10 buttons", "10 knappar"), tr("LED candles", "LED-ljus"), 10, false),
    Lamp("8", tr("8 buttons", "8 knappar"), tr("LED candles", "LED-ljus"), 8, false),
    Lamp("6", tr("6 buttons", "6 knappar"), tr("LED candles", "LED-ljus"), 6, false),
    Lamp("Osram Ledvance", "Osram Ledvance", tr("Colour bulbs", "Färglampor"), 24, true),
)

@Composable
internal fun Lamps() {
    val main = LocalMain.current
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = 24.dp)) {
        Txt(tr("For lamps whose remote has a small bulb at the front. Philips Hue, IKEA's smart lamps and others that use radio or Wi-Fi can't be reached this way.",
            "För lampor vars fjärrkontroll har en liten lampa längst fram. Philips Hue, IKEA:s smarta lampor och andra som använder radio eller wifi går inte att nå så här."), style = Type.small, color = Ark.muted)
        Spacer(Modifier.height(20.dp))
        for (l in lamps()) {
            Hair()
            Row(Modifier.fillMaxWidth().heightIn(min = 84.dp).clickable { main.go(Screen.Try(Kind.LIGHT, l.brand)) }.padding(vertical = 12.dp), verticalAlignment = Alignment.CenterVertically) {
                Picture(l); Spacer(Modifier.width(16.dp))
                Column(Modifier.weight(1f)) { Txt(l.title); Txt(l.note, style = Type.small, color = Ark.muted) }
                Icn(Ic.right, null, size = 20.dp, tint = Ark.muted)
            }
        }
        Hair(); Spacer(Modifier.height(24.dp))
        Txt(tr("Lost it, or not sure?", "Borta, eller osäker?"), style = Type.heading); Spacer(Modifier.height(4.dp))
        Txt(tr("There are only a few codes, so trying them all is quick.", "Det finns bara några få koder, så det går fort att prova alla."), style = Type.small, color = Ark.muted); Spacer(Modifier.height(16.dp))
        PillOutline(tr("Try every code", "Prova alla koder")) { main.go(Screen.Try(Kind.LIGHT, null)) }; Spacer(Modifier.height(32.dp))
    }
}

/** A small remote with the right number of buttons, to recognise it by. */
@Composable
private fun Picture(l: Lamp) {
    val columns = if (l.buttons > 21) 4 else if (l.buttons > 10) 3 else 2; val rows = (l.buttons + columns - 1) / columns
    val line = Ark.lineStrong; val dot = Ark.muted
    Canvas(Modifier.size(40.dp, 60.dp)) {
        val step = 4.8.dp.toPx(); val r = 1.35.dp.toPx(); val pad = 4.5.dp.toPx(); val w = step * (columns - 1) + 2 * pad; val h = step * (rows - 1) + 2 * pad
        val x = (size.width - w) / 2; val y = (size.height - h) / 2
        drawRoundRect(line, Offset(x, y), Size(w, h), CornerRadius(2.dp.toPx()), Stroke(1.2.dp.toPx()))
        for (i in 0 until l.buttons) {
            val row = i / columns; val hue = listOf(8f, 125f, 225f).getOrNull(i % columns)
            val c = if (l.colours && row in 1..(if (columns == 3) rows - 2 else 5) && hue != null) Color.hsl((hue + (row - 1) * 11) % 360, .85f, .55f) else dot
            drawCircle(c, r, Offset(x + pad + i % columns * step, y + pad + row * step))
        }
    }
}

internal fun colourName(rgb: Int): String {
    val h = hue(rgb)
    if (h < 0) { val warm = (rgb shr 16 and 255) - (rgb and 255); return if (warm > 15) tr("Warm white", "Varmvitt") else if (warm < -15) tr("Cold white", "Kallvitt") else tr("White", "Vitt") }
    return when { h < 12 || h >= 345 -> tr("Red", "Röd"); h < 45 -> tr("Orange", "Orange"); h < 68 -> tr("Yellow", "Gul"); h < 155 -> tr("Green", "Grön"); h < 192 -> tr("Turquoise", "Turkos"); h < 245 -> tr("Blue", "Blå"); h < 290 -> tr("Purple", "Lila"); else -> tr("Pink", "Rosa") }
}

/** The remote of a lamp: on and off, brightness, the colours like a rainbow, and then whatever else it has. */
@Composable
internal fun LampPage(keys: Map<String, String>, press: suspend (String, Boolean) -> Unit) {
    val gap = 12.dp
    @Composable fun line(of: List<String>, columns: Int, cell: @Composable RowScope.(String) -> Unit) = of.chunked(columns).forEach { row ->
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(gap)) { row.forEach { cell(it) }; repeat(columns - row.size) { Spacer(Modifier.weight(1f)) } }; Spacer(Modifier.height(gap))
    }
    @Composable fun words(of: List<String>, columns: Int) = line(of, columns) { Key(it, press, Modifier.weight(1f), 56.dp, words = true) }
    @Composable fun title(t: String) { Spacer(Modifier.height(20.dp)); Txt(t, Modifier.fillMaxWidth(), style = Type.small, color = Ark.muted); Spacer(Modifier.height(8.dp)) }
    @Composable fun steps(name: String, label: String) { if ("${name}_up" in keys) { Steps(name, label, press); Spacer(Modifier.height(gap)) } }

    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(gap)) {
        Key("power_off", press, Modifier.weight(1f), 64.dp, words = true); Key("power_on", press, Modifier.weight(1f), 64.dp, strong = true, words = true)
    }
    Spacer(Modifier.height(gap)); steps("light", tr("Brightness", "Ljusstyrka"))
    words(listOf("steady", "candle").filter { it in keys }, 2)

    val colours = rainbow(keys.keys)
    if (colours.isNotEmpty()) { title(tr("Colour", "Färg")); line(colours, 4) { k -> Key(k, press, Modifier.weight(1f), 56.dp, fill = Color(rgb(k)!! or (0xFF shl 24))) } }
    if ("red_up" in keys) { title(tr("Mix your own", "Blanda själv")); steps("red", tr("Red", "Rött")); steps("green", tr("Green", "Grönt")); steps("blue", tr("Blue", "Blått")) }

    val rest = keys.keys.filter { it.startsWith("x") }; val white = rest.filter { it.endsWith("%") }.sortedBy { it.filter(Char::isDigit).toInt() }; val timer = rest.filter { it.startsWith("xTimer") }; val effects = rest - white.toSet() - timer.toSet()
    if ("white_on" in keys) { title(tr("White light", "Vitt ljus")); words(listOf("white_off", "white_on"), 2); steps("white", tr("White", "Vitt")); words(white, 4) }
    if (effects.isNotEmpty() || "mode_up" in keys) { title(tr("Effects", "Effekter")); steps("mode", tr("Effect", "Effekt")); steps("speed", tr("Speed", "Hastighet")); words(effects, if (effects.size == 4) 2 else 3) }
    if (timer.isNotEmpty()) { title("Timer"); words(timer, if (timer.size == 1) 1 else 2) }
}

/** Less and more of something, in one frame. */
@Composable
private fun Steps(name: String, label: String, press: suspend (String, Boolean) -> Unit) =
    Row(Modifier.fillMaxWidth().height(56.dp).clip(R).border(1.dp, Ark.lineStrong, R), verticalAlignment = Alignment.CenterVertically) {
        Key("${name}_down", press, Modifier.width(88.dp).fillMaxHeight(), null, frame = false)
        Txt(label, Modifier.weight(1f), style = Type.small, color = Ark.muted, align = TextAlign.Center)
        Key("${name}_up", press, Modifier.width(88.dp).fillMaxHeight(), null, frame = false)
    }
