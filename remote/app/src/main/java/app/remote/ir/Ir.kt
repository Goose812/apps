package app.remote.ir

import android.hardware.ConsumerIrManager
import app.remote.App
import kotlinx.coroutines.asCoroutineDispatcher
import kotlinx.coroutines.withContext
import java.util.concurrent.Executors

/** The phone's infrared transmitter. It only sends: nothing here can know whether anybody received it. */
object Ir {
    /** Set by the debug build to look at the screens in an emulator, which has no transmitter. */
    var pretend = false
    private val manager by lazy { App.ctx.getSystemService(ConsumerIrManager::class.java) }
    val available get() = pretend || manager?.hasIrEmitter() == true
    private val line = Executors.newSingleThreadExecutor().asCoroutineDispatcher() // One signal at a time, never on top of each other
    private var toggle = false

    /** Sends one press. Returns null if the phone accepted it, otherwise what went wrong. */
    suspend fun press(code: String): String? { toggle = !toggle; return send(signal(code, toggle).let { it.hz to it.press }) }
    /** The button is still down. */
    suspend fun hold(code: String): String? = send(signal(code, toggle).let { it.hz to it.hold })

    /** A slow blink that a camera can see: 25 flashes of 30 ms. */
    suspend fun blink(): String? = send(38_000 to IntArray(50) { 30_000 })

    private suspend fun send(s: Pair<Int, IntArray>): String? = withContext(line) {
        if (pretend) return@withContext null
        try {
            val m = manager ?: return@withContext "no transmitter"
            val ranges = m.carrierFrequencies?.toList().orEmpty()
            val hz = if (ranges.isEmpty() || ranges.any { s.first in it.minFrequency..it.maxFrequency }) s.first
                else ranges.flatMap { listOf(it.minFrequency, it.maxFrequency) }.minBy { kotlin.math.abs(it - s.first) }
            m.transmit(hz, s.second); null
        } catch (e: Exception) { e.message ?: e.javaClass.simpleName }
    }
}
