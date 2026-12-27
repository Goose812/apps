package app.remote.phone

import android.bluetooth.BluetoothManager
import android.content.pm.PackageManager
import android.hardware.Sensor
import android.hardware.SensorManager
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraManager
import android.nfc.NfcAdapter
import android.os.VibratorManager
import android.os.Build
import android.os.Vibrator
import androidx.compose.ui.graphics.vector.ImageVector
import app.remote.App
import app.remote.Prefs
import app.remote.ir.Ir
import app.remote.tr
import app.remote.ui.Ic

/** How sure we are. The order is the one they are explained in. */
enum class Sure { WORKS, REPORTED, OFF, FAILED, TRY, CANT, NONE }

fun Sure.icon() = when (this) { Sure.WORKS -> Ic.sureYes; Sure.REPORTED -> Ic.sureSaid; Sure.OFF -> Ic.sureOff; Sure.FAILED -> Ic.sureNo; Sure.TRY -> Ic.sureTry; Sure.CANT, Sure.NONE -> Ic.sureCant }

fun Sure.label() = when (this) {
    Sure.WORKS -> tr("Tested and works", "Testad och fungerar"); Sure.REPORTED -> tr("The phone reports it", "Telefonen uppger det"); Sure.OFF -> tr("Switched off", "Avstängd")
    Sure.FAILED -> tr("Tested, no sign of it", "Testad, inget livstecken"); Sure.TRY -> tr("Unknown until you try", "Okänt tills du provar"); Sure.CANT -> tr("Can't be checked", "Går inte att kontrollera"); Sure.NONE -> tr("Not in this phone", "Finns inte i telefonen")
}

/** How a part can be tried for real. [Ask] needs the person's eyes or hands, the others give a sign of their own. */
sealed interface Test {
    data object Ask : Test
    data object Tag : Test
    data object Nearby : Test
    data object Plug : Test
    class Live(val sensor: Int, val unit: String, val enough: (List<FloatArray>) -> Boolean) : Test
}

class Part(val id: String, val icon: ImageVector, val group: Int, private val briefs: () -> String, private val names: () -> String, private val uses: () -> String, val test: Test?, private val look: () -> Sure, private val notes: (Sure) -> String? = { null }) {
    /** A few words for the list. */
    val brief get() = briefs()
    val name get() = names(); val use get() = uses()
    /** What the phone says now, together with an earlier test. A test never outweighs "not there" or "switched off". */
    val sure: Sure get() { val now = look(); return if (now == Sure.OFF || now == Sure.NONE) now else when (Tests.of(id)) { true -> Sure.WORKS; false -> Sure.FAILED; null -> now } }
    val note get() = notes(look())
}

/** Results of earlier tests, with the day. */
object Tests {
    fun of(id: String): Boolean? = Prefs.sp.getString("test_$id", null)?.startsWith("ok")
    fun day(id: String): Long? = Prefs.sp.getString("test_$id", null)?.substringAfter(':')?.toLongOrNull()
    fun set(id: String, ok: Boolean) = Prefs.sp.edit().putString("test_$id", (if (ok) "ok:" else "no:") + System.currentTimeMillis()).apply()
}

private val pm get() = App.ctx.packageManager
private fun has(feature: String) = if (pm.hasSystemFeature(feature)) Sure.REPORTED else Sure.NONE
private fun sensor(type: Int) = if (App.ctx.getSystemService(SensorManager::class.java)?.getDefaultSensor(type) != null) Sure.REPORTED else Sure.NONE

fun vibrator(): Vibrator? = if (Build.VERSION.SDK_INT >= 31) App.ctx.getSystemService(VibratorManager::class.java)?.defaultVibrator else @Suppress("DEPRECATION") App.ctx.getSystemService(Vibrator::class.java)

private fun depth(): Sure = runCatching {
    val cm = App.ctx.getSystemService(CameraManager::class.java)
    val found = cm.cameraIdList.any { id -> cm.getCameraCharacteristics(id).get(CameraCharacteristics.REQUEST_AVAILABLE_CAPABILITIES)?.contains(CameraCharacteristics.REQUEST_AVAILABLE_CAPABILITIES_DEPTH_OUTPUT) == true }
    if (found) Sure.REPORTED else Sure.NONE
}.getOrDefault(Sure.CANT)

/** The largest difference in any direction. */
private fun range(l: List<FloatArray>, axes: Int = 3) = if (l.isEmpty()) 0f else (0 until minOf(axes, l[0].size)).maxOf { a -> l.maxOf { it[a] } - l.minOf { it[a] } }

fun groupName(g: Int) = when (g) { 0 -> tr("Talking to other things", "Prata med andra saker"); 1 -> tr("What it can feel", "Vad den kan känna av"); 2 -> tr("Scanning in 3D", "Skanna i 3D"); else -> tr("The rest", "Resten") }

val parts: List<Part> = listOf(
    Part("ir", Ic.remote, 0, { tr("A remote for the TV", "Fjärrkontroll till tv:n") }, { tr("Infrared transmitter", "Infraröd sändare") }, { tr("Works as a remote for TVs, amplifiers, projectors and LED lamps. It can only send, never receive.", "Fungerar som fjärrkontroll till tv, förstärkare, projektorer och LED-lampor. Den kan bara sända, aldrig ta emot.") }, Test.Ask, { if (Ir.available) Sure.REPORTED else Sure.NONE }),
    Part("nfc", Ic.tag, 0, { tr("Reads and writes tags", "Läser och skriver taggar") }, { "NFC" }, { tr("Reads and writes tags a few centimetres away: links, Wi-Fi details, and what kind of card something is.", "Läser och skriver taggar på några centimeters håll: länkar, wifi-uppgifter och vad ett kort är för något.") }, Test.Tag, { NfcAdapter.getDefaultAdapter(App.ctx).let { if (it == null) Sure.NONE else if (it.isEnabled) Sure.REPORTED else Sure.OFF } }),
    Part("pay", Ic.card, 0, { tr("Pay in shops, tickets", "Betala i butik, biljetter") }, { tr("Acting as a card", "Agera som kort") }, { tr("Paying in shops with a bank's app or Google Wallet, and tickets or keys from apps that support it.", "Betala i butik med bankens app eller Google Wallet, och biljetter eller nycklar från appar som har stöd för det.") }, null, { has(PackageManager.FEATURE_NFC_HOST_CARD_EMULATION) }, { tr("Only a real payment shows that it works.", "Bara ett riktigt köp visar att det fungerar.") }),
    Part("bt", Ic.bt, 0, { tr("Headphones, watches, lamps", "Hörlurar, klockor, lampor") }, { "Bluetooth" }, { tr("Headphones, speakers, keyboards, watches and smart lamps.", "Hörlurar, högtalare, tangentbord, klockor och smarta lampor.") }, if (Build.VERSION.SDK_INT >= 31) Test.Nearby else null, { App.ctx.getSystemService(BluetoothManager::class.java)?.adapter.let { if (it == null) Sure.NONE else if (it.isEnabled) Sure.REPORTED else Sure.OFF } }),
    Part("uwb", Ic.find, 0, { tr("Finds lost things", "Hittar borttappade saker") }, { tr("Precise distance (UWB)", "Exakt avstånd (UWB)") }, { tr("Points the way to a lost tag, and some car keys.", "Visar vägen till en borttappad spårningstagg, och vissa bilnycklar.") }, null, { has("android.hardware.uwb") }),
    Part("usb", Ic.usb, 0, { tr("Memory sticks, keyboards", "Usb-minnen, tangentbord") }, { tr("USB things", "USB-saker") }, { tr("Memory sticks, card readers, keyboards and cameras with a USB-C cable or adapter.", "Minnen, kortläsare, tangentbord och kameror med usb-c-kabel eller adapter.") }, Test.Plug, { has(PackageManager.FEATURE_USB_HOST) }),
    Part("video", Ic.screen, 0, { tr("A cable to the TV", "Kabel till tv:n") }, { tr("Picture through USB", "Bild genom usb") }, { tr("A cable straight to a TV or screen. Many phones with USB-C can't do it, and they don't say so.", "Kabel direkt till en tv eller skärm. Många telefoner med usb-c kan inte det, och de säger det inte.") }, Test.Plug, { Sure.TRY }, { tr("The phone doesn't tell. Only connecting a screen shows it.", "Telefonen berättar det inte. Bara att ansluta en skärm visar det.") }),
    Part("jack", Ic.ears, 0, { tr("Headphones with a cable", "Hörlurar med sladd") }, { tr("Headphone socket", "Hörlursuttag") }, { tr("Ordinary headphones with a 3.5 mm plug.", "Vanliga hörlurar med 3,5 mm-kontakt.") }, Test.Plug, { Sure.TRY }, { tr("An app can't see the socket, only what is plugged in. Look along the edges of the phone.", "En app ser inte uttaget, bara det som sitter i. Titta längs telefonens kanter.") }),
    Part("esim", Ic.sim, 0, { tr("A plan without a card", "Abonnemang utan kort") }, { "eSIM" }, { tr("A phone plan without a plastic card, for example when travelling.", "Mobilabonnemang utan plastkort, till exempel på resa.") }, null, { has("android.hardware.telephony.euicc") }),

    Part("accel", Ic.level, 1, { tr("Shakes, spirit level", "Skakningar, vattenpass") }, { tr("Movement", "Rörelse") }, { tr("Turns the screen, counts shakes, and works as a spirit level.", "Vrider skärmen, känner skakningar och fungerar som vattenpass.") }, Test.Live(Sensor.TYPE_ACCELEROMETER, "m/s²") { range(it) > 4 }, { sensor(Sensor.TYPE_ACCELEROMETER) }),
    Part("gyro", Ic.turn, 1, { tr("Games, steady video", "Spel, stadig film") }, { tr("Rotation (gyroscope)", "Vridning (gyroskop)") }, { tr("Steady video, games, and 3D scanning.", "Stadig film, spel och 3D-skanning.") }, Test.Live(Sensor.TYPE_GYROSCOPE, "rad/s") { range(it) > 1.5f }, { sensor(Sensor.TYPE_GYROSCOPE) }),
    Part("compass", Ic.compass, 1, { tr("Which way you face", "Åt vilket håll du tittar") }, { tr("Compass", "Kompass") }, { tr("Shows which way you face on a map, and reacts to magnets and metal in a wall.", "Visar åt vilket håll du tittar på kartan, och reagerar på magneter och metall i en vägg.") }, Test.Live(Sensor.TYPE_MAGNETIC_FIELD, "µT") { range(it) > 15 }, { sensor(Sensor.TYPE_MAGNETIC_FIELD) }),
    Part("light", Ic.sun, 1, { tr("How bright it is", "Hur ljust det är") }, { tr("Light", "Ljus") }, { tr("Sets the screen brightness, and can compare how light it is in two places.", "Ställer in skärmens ljusstyrka och kan jämföra hur ljust det är på två platser.") }, Test.Live(Sensor.TYPE_LIGHT, "lux") { l -> l.isNotEmpty() && l.maxOf { it[0] } > 10 + 2 * l.minOf { it[0] } }, { sensor(Sensor.TYPE_LIGHT) }),
    Part("near", Ic.near, 1, { tr("Your ear during a call", "Örat under samtal") }, { tr("Close to the screen", "Nära skärmen") }, { tr("Turns the screen off against your ear during a call.", "Släcker skärmen mot örat under samtal.") }, Test.Live(Sensor.TYPE_PROXIMITY, "cm") { l -> l.map { it[0] }.distinct().size > 1 }, { sensor(Sensor.TYPE_PROXIMITY) }),
    Part("air", Ic.gauge, 1, { tr("Height and weather", "Höjd och väder") }, { tr("Air pressure", "Lufttryck") }, { tr("Height above sea level, floors climbed, and changes in the weather.", "Höjd över havet, antal trappor och väderomslag.") }, Test.Live(Sensor.TYPE_PRESSURE, "hPa") { l -> l.size > 5 && l.last()[0] in 300f..1100f && range(l, 1) > .08f }, { sensor(Sensor.TYPE_PRESSURE) }),
    Part("steps", Ic.stairs, 1, { tr("Your daily steps", "Dina steg varje dag") }, { tr("Step counter", "Stegräknare") }, { tr("Counts steps without using much battery. Health apps read it.", "Räknar steg utan att dra mycket batteri. Hälsoappar läser den.") }, null, { sensor(Sensor.TYPE_STEP_COUNTER) }),

    Part("depth", Ic.cube, 2, { tr("Scans rooms and things", "Skannar rum och saker") }, { tr("Depth sensor", "Djupsensor") }, { tr("Measures the distance to every point it sees, for scanning rooms and things.", "Mäter avståndet till varje punkt den ser, för att skanna rum och saker.") }, null, ::depth, { if (it == Sure.NONE) tr("No camera in this phone measures depth by itself.", "Ingen kamera i telefonen mäter djup på egen hand.") else tr("A camera says it measures depth. A scanning app shows how well.", "En kamera uppger att den mäter djup. En skanningsapp visar hur bra.") }),
    Part("ar", Ic.scan, 2, { tr("Simple 3D scans", "Enkla 3D-skanningar") }, { tr("Depth from the camera", "Djup från kameran") }, { tr("Google's AR service guesses depth while you move the camera. Enough for measuring and simple 3D scans.", "Googles AR-tjänst räknar ut djup medan du rör kameran. Räcker för att mäta och för enkla 3D-skanningar.") }, null,
        { if (runCatching { pm.getPackageInfo("com.google.ar.core", 0) }.isSuccess) Sure.REPORTED else Sure.CANT }, { if (it == Sure.REPORTED) tr("Google's AR service is installed. Whether it does depth on this very model is something only Google's list or a scanning app can tell.", "Googles AR-tjänst är installerad. Om den klarar djup på just den här modellen vet bara Googles lista eller en skanningsapp.") else tr("Google's AR service isn't installed, so this app can't tell.", "Googles AR-tjänst är inte installerad, så appen kan inte avgöra det.") }),

    Part("torch", Ic.torch, 3, { tr("The light on the back", "Lampan på baksidan") }, { tr("Torch", "Ficklampa") }, { tr("The light on the back.", "Lampan på baksidan.") }, Test.Ask, { has(PackageManager.FEATURE_CAMERA_FLASH) }),
    Part("shake", Ic.shake, 3, { tr("Quiet notices", "Tysta aviseringar") }, { tr("Vibration", "Vibration") }, { tr("Quiet notices, and the tap you feel under a button.", "Tysta aviseringar och knacket du känner under en knapp.") }, Test.Ask, { if (vibrator()?.hasVibrator() == true) Sure.REPORTED else Sure.NONE }),
    Part("finger", Ic.finger, 3, { tr("Unlocks the phone", "Låser upp telefonen") }, { tr("Fingerprint reader", "Fingeravtrycksläsare") }, { tr("Unlocks the phone and apps.", "Låser upp telefonen och appar.") }, null, { has(PackageManager.FEATURE_FINGERPRINT) }, { tr("If you unlock the phone with your finger, you know it works.", "Om du låser upp telefonen med fingret vet du att den fungerar.") }),
)
