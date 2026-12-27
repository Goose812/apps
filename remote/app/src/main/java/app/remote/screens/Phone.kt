package app.remote.screens

import android.Manifest
import android.annotation.SuppressLint
import android.bluetooth.BluetoothManager
import android.bluetooth.le.ScanCallback
import android.bluetooth.le.ScanResult
import android.content.Intent
import android.content.pm.PackageManager
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraManager
import android.hardware.display.DisplayManager
import android.hardware.usb.UsbManager
import android.media.AudioDeviceInfo
import android.media.AudioManager
import android.os.Build
import android.os.VibrationEffect
import android.provider.Settings
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import app.remote.*
import app.remote.ir.Ir
import app.remote.phone.*
import app.remote.ui.*
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import java.text.DateFormat
import java.util.Date

@Composable
private fun Sure.colour() = when (this) { Sure.WORKS -> Ark.plus; Sure.REPORTED -> Ark.text; Sure.FAILED -> Ark.minus; else -> Ark.muted }

@Composable
fun PhoneTab() {
    val main = LocalMain.current; main.returns // Look again after a visit to Android's settings
    val name = remember { Settings.Global.getString(main.contentResolver, Settings.Global.DEVICE_NAME)?.ifBlank { null } ?: "${Build.MANUFACTURER} ${Build.MODEL}" }
    val now = parts.map { it to it.sure }
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState())) {
        Head(tr("My phone", "Min telefon"))
        Column(Modifier.padding(horizontal = 24.dp)) {
            Txt("$name · Android ${Build.VERSION.RELEASE}", style = Type.digits, color = Ark.muted); Spacer(Modifier.height(16.dp))
            Txt(tr("What it has, and what that is good for. Only what you have tested here says that it works.", "Vad den har och vad det är bra till. Bara det du har testat här får stå som att det fungerar."), color = Ark.muted)
            now.filter { it.second != Sure.NONE }.groupBy { it.first.group }.toSortedMap().forEach { (g, l) ->
                Spacer(Modifier.height(32.dp)); Txt(groupName(g), style = Type.title); Spacer(Modifier.height(8.dp)); l.forEach { (p, s) -> PartRow(p, s) }; Hair()
            }
            val missing = now.filter { it.second == Sure.NONE }
            if (missing.isNotEmpty()) { Spacer(Modifier.height(32.dp)); Txt(tr("Not in this phone", "Finns inte i telefonen"), style = Type.title); Spacer(Modifier.height(8.dp)); missing.forEach { (p, s) -> PartRow(p, s) }; Hair() }
            Spacer(Modifier.height(32.dp))
        }
    }
}

@Composable
private fun PartRow(p: Part, s: Sure) {
    val main = LocalMain.current
    Hair()
    Row(Modifier.fillMaxWidth().clickable { main.go(Screen.PartInfo(p.id)) }.padding(vertical = 14.dp), verticalAlignment = Alignment.CenterVertically) {
        Column(Modifier.weight(1f)) {
            Txt(p.name, style = Type.heading, color = if (s == Sure.NONE) Ark.muted else Ark.text)
            Txt(p.use, style = Type.small, color = Ark.muted)
            if (s != Sure.NONE) { Spacer(Modifier.height(6.dp)); Mark(s) }
        }
        Spacer(Modifier.width(12.dp)); Icn(Ic.right, null, size = 20.dp, tint = Ark.muted)
    }
}

@Composable
private fun Mark(s: Sure) = Row(verticalAlignment = Alignment.CenterVertically) {
    if (s == Sure.WORKS) { Icn(Ic.check, null, size = 16.dp, tint = Ark.plus); Spacer(Modifier.width(6.dp)) }
    Txt(s.label(), style = Type.digits, color = s.colour())
}

@Composable
fun PartScreen(id: String) {
    val main = LocalMain.current; val p = parts.first { it.id == id }; main.returns
    var done by remember { mutableIntStateOf(0) }; val s = remember(done, main.returns) { p.sure }
    fun result(ok: Boolean) { if (Tests.of(id) != ok) { Tests.set(id, ok) }; done++ }
    Column(Modifier.fillMaxSize()) {
        TopBar("", main::back)
        Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = 24.dp)) {
            Txt(p.name, style = Type.display); Spacer(Modifier.height(12.dp)); Mark(s)
            val day = Tests.day(id)
            if (day != null && (s == Sure.WORKS || s == Sure.FAILED)) Txt(DateFormat.getDateInstance(DateFormat.LONG, if (Prefs.swedish) java.util.Locale("sv") else java.util.Locale.UK).format(Date(day)), style = Type.digits, color = Ark.muted)
            Spacer(Modifier.height(16.dp)); Txt(p.use)
            p.note?.let { Spacer(Modifier.height(12.dp)); Txt(it, color = Ark.muted) }
            Spacer(Modifier.height(32.dp))
            when {
                s == Sure.NONE -> {}
                s == Sure.OFF -> Pill(tr("Open the settings", "Öppna inställningarna")) { runCatching { main.startActivity(Intent(if (id == "nfc") Settings.ACTION_NFC_SETTINGS else Settings.ACTION_BLUETOOTH_SETTINGS)) } }
                p.test == null -> Txt(if (s == Sure.CANT) "" else tr("There is no test for this in the app, so it can only repeat what the phone says.", "Det finns inget test för det här i appen, så den kan bara upprepa vad telefonen säger."), style = Type.small, color = Ark.muted)
                else -> { Txt("Test", style = Type.title); Spacer(Modifier.height(12.dp)); when (val t = p.test) {
                    Test.Ask -> AskTest(id, ::result); Test.Tag -> TagTest(::result); Test.Nearby -> NearbyTest(::result); Test.Plug -> PlugTest(id, ::result); is Test.Live -> LiveTest(id, t, ::result); null -> {} } }
            }
            Spacer(Modifier.height(32.dp))
        }
    }
}

/** The person says what happened. */
@Composable
private fun AskTest(id: String, result: (Boolean) -> Unit) {
    val main = LocalMain.current; val scope = rememberCoroutineScope(); var tried by remember { mutableStateOf(false) }; var busy by remember { mutableStateOf(false) }; var error by remember { mutableStateOf<String?>(null) }
    val (how, start, question) = when (id) {
        "ir" -> Triple(tr("Infrared can't be seen by eye, but most cameras see it. Point another phone's camera at the top edge of this one, where the small dark window is. Use its front camera if the back one shows nothing.", "Infrarött ljus syns inte med ögat, men de flesta kameror ser det. Rikta en annan telefons kamera mot den här telefonens överkant, där det lilla mörka fönstret sitter. Ta dess framkamera om den bakre inte visar något."),
            tr("Blink", "Blinka"), tr("Did a small light blink in the other camera?", "Blinkade ett litet ljus i den andra kameran?"))
        "torch" -> Triple(tr("Turns the light on for two seconds.", "Tänder lampan i två sekunder."), tr("Light up", "Tänd"), tr("Did it light up?", "Lyste den?"))
        else -> Triple(tr("Hold the phone in your hand.", "Håll telefonen i handen."), tr("Vibrate", "Vibrera"), tr("Did you feel it?", "Kände du det?"))
    }
    Txt(how, color = Ark.muted); Spacer(Modifier.height(16.dp))
    val run = { busy = true; error = null; scope.launch {
        error = when (id) {
            "ir" -> { var e: String? = null; repeat(3) { if (e == null) e = Ir.blink() }; e }
            "torch" -> runCatching { val cm = main.getSystemService(CameraManager::class.java); val cam = cm.cameraIdList.first { cm.getCameraCharacteristics(it).get(CameraCharacteristics.FLASH_INFO_AVAILABLE) == true }
                try { cm.setTorchMode(cam, true); delay(2000) } finally { cm.setTorchMode(cam, false) } }.exceptionOrNull()?.let { it.message ?: "?" }
            else -> runCatching { vibrator()!!.vibrate(VibrationEffect.createWaveform(longArrayOf(0, 300, 200, 300), -1)); delay(800) }.exceptionOrNull()?.let { it.message ?: "?" }
        }
        busy = false; tried = error == null
    }; Unit }
    if (!tried) Pill(if (busy) tr("Now...", "Nu ...") else start, enabled = !busy, onClick = run)
    else {
        Txt(question, style = Type.heading); Spacer(Modifier.height(12.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) { Pill(tr("Yes", "Ja")) { result(true); tried = false }; PillOutline(tr("No", "Nej")) { result(false); tried = false } }
        LinkBtn(tr("Once more", "En gång till"), onClick = run)
    }
    error?.let { Spacer(Modifier.height(12.dp)); Txt(tr("The phone refused: ", "Telefonen vägrade: ") + it, color = Ark.minus) }
}

@Composable
private fun Waiting(text: String) { Txt(text, color = Ark.muted) }

@Composable
private fun Got(text: String) = Row(verticalAlignment = Alignment.CenterVertically) { Icn(Ic.check, null, size = 20.dp, tint = Ark.plus); Spacer(Modifier.width(8.dp)); Txt(text, style = Type.heading) }

@Composable
private fun TagTest(result: (Boolean) -> Unit) {
    var got by remember { mutableStateOf<String?>(null) }
    ReadTags { t -> got = app.remote.nfc.read(t).what; result(true) }
    got?.let { Got(tr("Found: ", "Hittade: ") + it) } ?: Waiting(tr("Hold a bank card, travel card or tag against the back of the phone, near the camera. Waiting...", "Håll ett bankkort, resekort eller en tagg mot telefonens baksida, nära kameran. Väntar ..."))
}

@SuppressLint("MissingPermission")
@Composable
private fun NearbyTest(result: (Boolean) -> Unit) {
    val main = LocalMain.current; var on by remember { mutableStateOf(false) }; var over by remember { mutableStateOf(false) }; val found = remember { mutableStateMapOf<String, String>() }
    val ask = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { on = it }
    if (Build.VERSION.SDK_INT < 31) return
    if (on) DisposableEffect(Unit) {
        val scanner = main.getSystemService(BluetoothManager::class.java)?.adapter?.bluetoothLeScanner
        val cb = object : ScanCallback() { override fun onScanResult(type: Int, r: ScanResult) { found[r.device.address] = r.scanRecord?.deviceName.orEmpty(); result(true) } }
        runCatching { scanner?.startScan(cb) }; onDispose { runCatching { scanner?.stopScan(cb) } }
    }
    LaunchedEffect(on) { if (on) { delay(10_000); on = false; over = true } }
    if (!on) { Txt(tr("Looks for Bluetooth things nearby for ten seconds. Android asks for permission first.", "Letar efter Bluetooth-saker i närheten i tio sekunder. Android ber om lov först."), color = Ark.muted); Spacer(Modifier.height(16.dp)) }
    if (on || found.isNotEmpty()) { Got(tr("Heard ${found.size} nearby", "Hörde ${found.size} i närheten")); val names = found.values.filter { it.isNotBlank() }.distinct().take(5); if (names.isNotEmpty()) Txt(names.joinToString(", "), style = Type.small, color = Ark.muted); Spacer(Modifier.height(16.dp)) }
    else if (over) { Txt(tr("Nothing heard. That can also mean that nothing nearby is sending.", "Inget hördes. Det kan också betyda att inget i närheten sänder.")); Spacer(Modifier.height(16.dp)) }
    if (!on) Pill(tr("Look around", "Leta")) { found.clear(); over = false; if (main.checkSelfPermission(Manifest.permission.BLUETOOTH_SCAN) == PackageManager.PERMISSION_GRANTED) on = true else ask.launch(Manifest.permission.BLUETOOTH_SCAN) }
}

/** Waits for something to be plugged in. Nothing plugged in says nothing, so this test can only give a yes. */
@Composable
private fun PlugTest(id: String, result: (Boolean) -> Unit) {
    val main = LocalMain.current; var got by remember { mutableStateOf<String?>(null) }; var usbSound by remember { mutableStateOf(false) }
    LaunchedEffect(Unit) { while (true) {
        val outs = main.getSystemService(AudioManager::class.java).getDevices(AudioManager.GET_DEVICES_OUTPUTS)
        val now = runCatching { when (id) {
            "usb" -> main.getSystemService(UsbManager::class.java)?.deviceList?.values?.firstOrNull()?.let { it.productName ?: it.manufacturerName ?: tr("a USB thing", "en usb-sak") }
            "video" -> main.getSystemService(DisplayManager::class.java).getDisplays(DisplayManager.DISPLAY_CATEGORY_PRESENTATION).firstOrNull()?.name
            else -> { usbSound = outs.any { it.type == AudioDeviceInfo.TYPE_USB_HEADSET }; outs.firstOrNull { it.type == AudioDeviceInfo.TYPE_WIRED_HEADPHONES || it.type == AudioDeviceInfo.TYPE_WIRED_HEADSET }?.let { tr("headphones", "hörlurar") } }
        } }.getOrNull()
        if (now != null && got == null) result(true); got = now; delay(700)
    } }
    val g = got
    if (g != null) Got(tr("Found: ", "Hittade: ") + g) else Waiting(when (id) {
        "usb" -> tr("Plug in a memory stick, mouse or keyboard. Waiting...", "Anslut ett usb-minne, en mus eller ett tangentbord. Väntar ...")
        "video" -> tr("Connect a TV or screen with a cable. Turn off casting first, so it isn't mistaken for the cable. Waiting...", "Anslut en tv eller skärm med kabel. Stäng av trådlös spegling först, så att den inte misstas för kabeln. Väntar ...")
        else -> tr("Plug in headphones. Waiting...", "Anslut hörlurar. Väntar ...") })
    if (usbSound && g == null) { Spacer(Modifier.height(8.dp)); Txt(tr("There are headphones on the USB port, but that is another socket.", "Det sitter hörlurar i usb-porten, men det är ett annat uttag.")) }
}

@Composable
private fun LiveTest(id: String, t: Test.Live, result: (Boolean) -> Unit) {
    val main = LocalMain.current; var v by remember { mutableStateOf<FloatArray?>(null) }; var ok by remember { mutableStateOf(false) }
    DisposableEffect(t) {
        val sm = main.getSystemService(SensorManager::class.java); val seen = ArrayDeque<FloatArray>()
        val l = object : SensorEventListener {
            override fun onAccuracyChanged(s: Sensor?, a: Int) {}
            override fun onSensorChanged(e: SensorEvent) { val x = e.values.copyOf(); v = x; seen.addLast(x); if (seen.size > 600) seen.removeFirst(); if (!ok && t.enough(seen)) { ok = true; result(true) } }
        }
        sm.registerListener(l, sm.getDefaultSensor(t.sensor), SensorManager.SENSOR_DELAY_UI); onDispose { sm.unregisterListener(l) }
    }
    Txt(when (id) {
        "accel" -> tr("Shake the phone.", "Skaka telefonen."); "gyro" -> tr("Turn the phone in your hand.", "Vrid telefonen i handen."); "compass" -> tr("Turn all the way around, or bring a magnet near.", "Vrid dig ett varv, eller håll en magnet nära.")
        "light" -> tr("Cover the top of the screen with your hand, then take it away.", "Täck skärmens överkant med handen och ta sedan bort den."); "near" -> tr("Hold your hand over the top of the screen, then take it away.", "Håll handen över skärmens överkant och ta sedan bort den.")
        else -> tr("Lift the phone from the floor to above your head.", "Lyft telefonen från golvet till ovanför huvudet.") }, color = Ark.muted)
    Spacer(Modifier.height(16.dp))
    val axes = when (id) { "accel", "gyro", "compass" -> 3; else -> 1 }; val x = v
    if (x == null) Waiting(tr("No value yet...", "Inget värde än ...")) else Row(horizontalArrangement = Arrangement.spacedBy(20.dp), verticalAlignment = Alignment.Bottom) {
        x.take(axes).forEach { Txt(String.format(if (Prefs.swedish) java.util.Locale("sv") else java.util.Locale.UK, if (id == "air") "%.2f" else "%.1f", it), style = Type.digits.copy(fontSize = Type.title.fontSize)) }; Txt(t.unit, style = Type.digits, color = Ark.muted) }
    Spacer(Modifier.height(16.dp))
    if (ok) Got(tr("It follows along", "Den hänger med")) else if (x != null) Waiting(tr("Waiting for a clear change...", "Väntar på en tydlig ändring ..."))
}
