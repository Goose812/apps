package app.remote.screens

import android.content.Context
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.unit.dp
import app.remote.Prefs
import app.remote.phone.Sums
import app.remote.phone.Test
import app.remote.tr
import app.remote.ui.*
import java.util.Locale
import kotlin.math.*

/** What a sensor says right now, evened out for the drawings. The test itself looks at the values as they come. */
class Feel(private val id: String, private val t: Test.Live, private val onOk: () -> Unit) : SensorEventListener {
    var now by mutableStateOf<FloatArray?>(null); private set
    var up by mutableStateOf<FloatArray?>(null); private set
    var smooth by mutableStateOf<FloatArray?>(null); private set
    var turned by mutableStateOf(Sums.still); private set
    var climbed by mutableStateOf(listOf<Float>()); private set
    var unsure by mutableStateOf(false); private set
    var ok by mutableStateOf(false); private set
    var far = 5f; private set
    private val seen = ArrayDeque<FloatArray>(); private var last = 0L; private var start = 0f

    fun listen(c: Context): () -> Unit {
        val sm = c.getSystemService(SensorManager::class.java); val s = sm.getDefaultSensor(t.sensor); far = min(5f, s?.maximumRange ?: 5f)
        val speed = if (id in setOf("accel", "gyro", "compass")) SensorManager.SENSOR_DELAY_GAME else SensorManager.SENSOR_DELAY_UI
        sm.registerListener(this, s, speed)
        if (id == "compass") sm.getDefaultSensor(Sensor.TYPE_ACCELEROMETER)?.let { sm.registerListener(this, it, speed) } // the dial has to know which way is down
        return { sm.unregisterListener(this) }
    }
    fun restart() { turned = Sums.still }
    override fun onAccuracyChanged(s: Sensor?, a: Int) {}
    override fun onSensorChanged(e: SensorEvent) {
        val x = e.values.copyOf()
        if (e.sensor.type == Sensor.TYPE_ACCELEROMETER) up = mix(up, x, .15f)
        if (e.sensor.type != t.sensor) return
        now = x; smooth = mix(smooth, x, if (id == "air") .1f else .15f)
        when (id) {
            "compass" -> unsure = e.accuracy <= SensorManager.SENSOR_STATUS_ACCURACY_LOW
            "gyro" -> { if (last != 0L) turned = Sums.spin(turned, x, ((e.timestamp - last) / 1e9f).coerceIn(0f, .2f)); last = e.timestamp }
            "air" -> { val p = smooth!![0]; if (start == 0f) start = p; climbed = (climbed + Sums.climb(start, p)).takeLast(300) }
        }
        if (!ok) { seen.addLast(x); if (seen.size > 600) seen.removeFirst(); if (t.enough(seen)) { ok = true; onOk() } }
    }
    private fun mix(old: FloatArray?, new: FloatArray, k: Float) = if (old == null) new else FloatArray(new.size) { old[it] + (new[it] - old[it]) * k }
}

private fun num(v: Float, decimals: Int) = String.format(if (Prefs.swedish) Locale("sv") else Locale.UK, "%.${decimals}f", if (abs(v) < .5f / 10f.pow(decimals)) 0f else v)

/** The drawing for a sensor, what it means in a word or two, and the plain numbers small below. */
@Composable
fun Drawing(id: String, f: Feel, unit: String) {
    val x = f.now ?: return
    LocalConfiguration.current; val rot = LocalView.current.display?.rotation ?: 0
    Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
        when (id) {
            "compass" -> Compass(f, rot)
            "accel" -> Level(f.up ?: x, rot)
            "gyro" -> { Turning(f.turned, rot); LinkBtn(tr("Start over", "Börja om"), onClick = f::restart) }
            "light" -> Light(x[0])
            "near" -> Near(x[0] < f.far)
            "air" -> Climb(f.climbed)
        }
        Spacer(Modifier.height(8.dp))
        val s = when (id) { "compass" -> num((f.smooth ?: x).let { sqrt(it[0] * it[0] + it[1] * it[1] + it[2] * it[2]) }, 0); "accel", "gyro" -> x.take(3).joinToString("  ") { num(it, 1) }; "air" -> num(x[0], 2); "light" -> num(x[0], 0); else -> num(x[0], 1) }
        Txt("$s $unit", style = Type.digits, color = Ark.muted)
    }
}

/** The big line under a drawing. */
@Composable
private fun Says(text: String) { Spacer(Modifier.height(20.dp)); Txt(text, style = Type.title) }

private fun DrawScope.thin() = 1.4.dp.toPx()
private val Square = Modifier.size(240.dp)

@Composable
private fun Compass(f: Feel, rot: Int) {
    val d = f.up?.let { u -> f.smooth?.let { Sums.heading(u, it) } }?.let { Sums.turn(it + rot * 90) }
    if (d == null) { Txt(tr("No direction right now.", "Ingen riktning just nu."), color = Ark.muted); return }
    val line = Ark.lineStrong; val soft = Ark.line; val text = Ark.text; val muted = Ark.muted; val accent = Ark.accent; val m = rememberTextMeasurer()
    Canvas(Square) {
        val r = size.minDimension / 2 - 10.dp.toPx()
        fun at(deg: Float, k: Float) = Math.toRadians((deg - d).toDouble()).let { Offset(center.x + (sin(it) * r * k).toFloat(), center.y - (cos(it) * r * k).toFloat()) }
        drawCircle(line, r, style = Stroke(thin()))
        for (i in 0 until 72) { val big = i % 18 == 0; drawLine(if (i % 6 == 0) line else soft, at(i * 5f, if (big) .88f else .94f), at(i * 5f, 1f), thin(), StrokeCap.Round) }
        listOf("N", tr("E", "Ö"), "S", tr("W", "V")).forEachIndexed { i, s -> val t = m.measure(s, Type.heading.copy(color = if (i == 0) accent else muted)); val p = at(i * 90f, .74f); drawText(t, topLeft = Offset(p.x - t.size.width / 2, p.y - t.size.height / 2)) }
        // The needle: the accent end points north
        val side = r * .075f; val a = Math.toRadians((90 - d).toDouble()); val across = Offset((sin(a) * side).toFloat(), (-cos(a) * side).toFloat())
        fun half(tip: Offset) = Path().apply { moveTo(tip.x, tip.y); lineTo(center.x + across.x, center.y + across.y); lineTo(center.x - across.x, center.y - across.y); close() }
        drawPath(half(at(0f, .56f)), accent); drawPath(half(at(180f, .56f)), text, style = Stroke(thin(), join = StrokeJoin.Round))
        // The mark that stays put: where the top of the phone points
        drawPath(Path().apply { val y = center.y - r; moveTo(center.x, y + 3.dp.toPx()); lineTo(center.x - 6.dp.toPx(), y - 8.dp.toPx()); lineTo(center.x + 6.dp.toPx(), y - 8.dp.toPx()); close() }, text)
    }
    val names = if (Prefs.swedish) listOf("norr", "nordost", "öster", "sydost", "söder", "sydväst", "väster", "nordväst") else listOf("north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest")
    Says("${d.roundToInt() % 360}° ${names[Sums.wind(d)]}")
    val field = f.smooth!!.let { sqrt(it[0] * it[0] + it[1] * it[1] + it[2] * it[2]) }
    // The earth's own field is 25 to 65 µT everywhere
    if (field > 90) Txt(tr("Something magnetic is close, so the direction is wrong.", "Något magnetiskt är nära, så riktningen stämmer inte."), style = Type.small, color = Ark.muted, align = androidx.compose.ui.text.style.TextAlign.Center)
    else if (f.unsure) Txt(tr("Not sure yet. Move the phone in a figure of eight.", "Inte säker än. Rör telefonen i en åtta."), style = Type.small, color = Ark.muted, align = androidx.compose.ui.text.style.TextAlign.Center)
}

/** Lying down it is a round spirit level, standing up a line that stays level. */
@Composable
private fun Level(up: FloatArray, rot: Int) {
    val line = Ark.lineStrong; val soft = Ark.line; val accent = Ark.accent
    val (x, y) = Sums.onScreen(up[0], up[1], rot); val flat = Sums.tilt(up) < 45; val off = if (flat) Sums.tilt(up) else Sums.lean(x, y)
    Canvas(Square) {
        val r = size.minDimension / 2 - 4.dp.toPx()
        drawCircle(line, r, style = Stroke(thin()))
        if (flat) {
            val b = r * .17f; drawCircle(soft, r * .55f, style = Stroke(thin())); drawCircle(line, b + 4.dp.toPx(), style = Stroke(thin()))
            // The bubble goes to the high side, and reaches the edge at 30 degrees
            val k = (r - b) / (9.81f * .5f); var p = Offset(x * k, -y * k); val far = p.getDistance(); if (far > r - b) p = p * ((r - b) / far)
            drawCircle(accent, b, center + p)
        } else {
            val n = hypot(x, y).coerceAtLeast(.1f); val along = Offset(y / n, x / n)
            for (s in listOf(-1f, 1f)) drawLine(line, Offset(center.x + s * r, center.y), Offset(center.x + s * r * .86f, center.y), thin(), StrokeCap.Round)
            drawLine(accent, center - along * (r * .8f), center + along * (r * .8f), 3.dp.toPx(), StrokeCap.Round)
        }
    }
    Says(if (off < 1) tr("Level", "I våg") else tr("${off.roundToInt()}° off level", "${off.roundToInt()}° från våg"))
}

/** A phone that turns like the real one, from how it was held when the test began. */
@Composable
private fun Turning(r: FloatArray, rot: Int) {
    val line = Ark.lineStrong; val accent = Ark.accent; val fill = Ark.surface2
    Canvas(Square) {
        val k = size.minDimension * .4f; val w = .5f; val h = 1f; val d = .06f
        fun p(x: Float, y: Float, z: Float): Offset { val q = Sums.apply(r, x, y, z); val (sx, sy) = Sums.onScreen(q[0], q[1], rot); val near = 1 / (1 - q[2] * .22f); return Offset(center.x + sx * k * near, center.y - sy * k * near) }
        fun face(c: List<Offset>) = Path().apply { moveTo(c[0].x, c[0].y); c.drop(1).forEach { lineTo(it.x, it.y) }; close() }
        val s = Stroke(thin(), join = StrokeJoin.Round, cap = StrokeCap.Round)
        val front = face(listOf(p(-w, h, d), p(w, h, d), p(w, -h, d), p(-w, -h, d))); val back = face(listOf(p(-w, h, -d), p(w, h, -d), p(w, -h, -d), p(-w, -h, -d))); val facing = r[8] >= 0
        drawPath(if (facing) back else front, line, style = s)
        for ((x, y) in listOf(-w to h, w to h, w to -h, -w to -h)) drawLine(line, p(x, y, -d), p(x, y, d), thin(), StrokeCap.Round)
        drawPath(if (facing) front else back, fill); drawPath(if (facing) front else back, accent, style = Stroke(2.dp.toPx(), join = StrokeJoin.Round))
        if (facing) drawLine(accent, p(-.12f, h - .14f, d), p(.12f, h - .14f, d), 2.dp.toPx(), StrokeCap.Round) // the speaker, so that up shows
        else drawPath(face(listOf(p(-w + .1f, h - .1f, -d), p(-w + .38f, h - .1f, -d), p(-w + .38f, h - .38f, -d), p(-w + .1f, h - .38f, -d))), accent, style = s) // the camera
    }
}

@Composable
private fun Light(lux: Float) {
    val line = Ark.lineStrong; val soft = Ark.line; val accent = Ark.accent; val k = Sums.bright(lux)
    Canvas(Modifier.size(200.dp)) {
        val r = size.minDimension / 2; val core = r * .3f
        drawCircle(accent.copy(alpha = k), core); drawCircle(if (k > .02f) accent else line, core, style = Stroke(thin()))
        for (i in 0 until 12) { val a = i * PI / 6; val v = Offset(sin(a).toFloat(), -cos(a).toFloat()); val from = core + 12.dp.toPx(); val whole = r - 4.dp.toPx() - from
            drawLine(soft, center + v * from, center + v * (from + whole), thin(), StrokeCap.Round); if (k > .02f) drawLine(accent, center + v * from, center + v * (from + whole * k), 2.5.dp.toPx(), StrokeCap.Round) }
    }
    Says(when { lux < 2 -> tr("Dark", "Mörkt"); lux < 50 -> tr("Dim", "Dunkelt"); lux < 1000 -> tr("Like a lit room", "Som ett upplyst rum"); lux < 25000 -> tr("Like daylight", "Som dagsljus"); else -> tr("Like full sun", "Som full sol") })
}

/** Seen from the side: the phone, and a hand that is either close or not. Most phones only know those two. */
@Composable
private fun Near(close: Boolean) {
    val line = Ark.lineStrong; val soft = Ark.line; val accent = Ark.accent
    Canvas(Modifier.size(240.dp, 180.dp)) {
        val x = size.width * .22f; val w = 14.dp.toPx(); val y = size.height * .3f; val r = CornerRadius(4.dp.toPx())
        drawRoundRect(line, Offset(x, 4.dp.toPx()), Size(w, size.height - 8.dp.toPx()), r, Stroke(thin()))
        val hand = if (close) x + w + 34.dp.toPx() else size.width - 24.dp.toPx()
        for (i in 1..4) { val q = i * 14.dp.toPx() + 4.dp.toPx(); if (x + w + q < hand) drawArc(if (close) accent else soft, -38f, 76f, false, Offset(x + w - q, y - q), Size(2 * q, 2 * q), style = Stroke(thin(), cap = StrokeCap.Round)) }
        val half = 36.dp.toPx(); if (close) drawRoundRect(accent, Offset(hand, y - half), Size(w, 2 * half), r) else drawRoundRect(line, Offset(hand, y - half), Size(w, 2 * half), r, Stroke(thin()))
    }
    Says(if (close) tr("Something is close", "Något är nära") else tr("Nothing close", "Inget nära"))
}

/** Height since the test began, worked out from the air pressure. */
@Composable
private fun Climb(l: List<Float>) {
    if (l.isEmpty()) return
    val soft = Ark.line; val accent = Ark.accent; val now = l.last()
    Canvas(Modifier.fillMaxWidth().widthIn(max = 420.dp).height(180.dp)) {
        val lo = min(l.min(), -1.5f); val hi = max(l.max(), 1.5f); val e = 8.dp.toPx(); fun y(v: Float) = size.height - e - (v - lo) / (hi - lo) * (size.height - 2 * e)
        val step = if (hi - lo > 40) 10 else if (hi - lo > 12) 5 else 1
        for (m in ceil(lo / step).toInt()..floor(hi / step).toInt()) { val g = y(m * step.toFloat()); drawLine(soft, Offset(0f, g), Offset(size.width, g), if (m == 0) 2.dp.toPx() else 1.dp.toPx()) }
        val dx = (size.width - e) / 299; val path = Path(); l.forEachIndexed { i, v -> if (i == 0) path.moveTo(0f, y(v)) else path.lineTo(i * dx, y(v)) }
        drawPath(path, accent, style = Stroke(2.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round)); drawCircle(accent, 5.dp.toPx(), Offset((l.size - 1) * dx, y(now)))
    }
    Says(if (abs(now) < .5f) tr("The same height", "Samma höjd") else if (now > 0) tr("About ${num(now, 1)} m up", "Ungefär ${num(now, 1)} m upp") else tr("About ${num(-now, 1)} m down", "Ungefär ${num(-now, 1)} m ner"))
}

/** Signal strength, 1 to 4. */
@Composable
fun Bars(n: Int) {
    val on = Ark.accent; val off = Ark.line
    Canvas(Modifier.size(22.dp, 18.dp)) { val w = 3.dp.toPx(); for (i in 0..3) { val h = size.height * (i + 1) / 4; drawRoundRect(if (i < n) on else off, Offset(i * (size.width - w) / 3, size.height - h), Size(w, h), CornerRadius(1.dp.toPx())) } }
}
