package app.media.engine

import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.math.sqrt

enum class Codec(val mime: String, val label: String, /** Bits per pixel per frame below which the picture visibly falls apart. */ val floor: Double, /** Above this more bits buy nothing visible. */ val plenty: Double) {
    H264("video/avc", "H.264", .045, .16), HEVC("video/hevc", "HEVC", .028, .10), AV1("video/av01", "AV1", .022, .08)
}

data class VideoPlan(val width: Int, val height: Int, val fps: Float, val videoBitrate: Int, val audioBitrate: Int, val codec: Codec, /** 0..1, how good to expect it to look. */ val quality: Double) {
    val shortSide get() = min(width, height)
    fun bytes(ms: Long) = ((videoBitrate + audioBitrate) / 8.0 * ms / 1000).toLong()
}

/** Decides size, frame rate and bitrate so a video lands under a file size. Pure arithmetic, tested without a phone. */
object Fit {
    private val ladder = listOf(2160, 1440, 1080, 720, 540, 480, 360, 240)

    fun scaled(w: Int, h: Int, short: Int): Pair<Int, Int> {
        val k = min(1.0, short.toDouble() / min(w, h)); fun e(v: Double) = max(2, (v / 2).roundToInt() * 2)
        return e(w * k) to e(h * k)
    }

    /**
     * Resolution is lowered before the picture gets blocky: a clean 720p looks better than a broken 1080p.
     * [shrink] below 1 asks for less, for a second try when an encoder overshot.
     * Returns null when no watchable version fits.
     */
    fun video(limit: Long, ms: Long, w: Int, h: Int, fps: Float, audio: Boolean, codec: Codec, sourceBitrate: Int = 0, shrink: Double = 1.0, maxShort: Int = Int.MAX_VALUE): VideoPlan? {
        val total = limit * 8.0 * .965 * shrink / (max(ms, 100L) / 1000.0)
        val a = if (!audio) 0 else (total * .14).toInt().coerceIn(32_000, 128_000)
        var v = total - a
        if (v < 45_000) return null
        val f0 = if (fps in 1f..240f) fps else 30f
        val steps = (listOf(min(min(w, h), maxShort)) + ladder.filter { it < min(min(w, h), maxShort) }).distinct()
        var best: VideoPlan? = null
        search@ for (short in steps) for (f in if (f0 > 31) listOf(f0, 30f) else listOf(f0)) {
            val (pw, ph) = scaled(w, h, short); val rate = v / (pw.toDouble() * ph * f)
            if (rate >= codec.floor || (short == steps.last() && f <= 31)) {
                val cap = codec.plenty * 1.25 * pw * ph * f; var vb = min(v, cap)
                // Re-encoding cannot add quality, so never spend much more than the source had
                if (sourceBitrate > 0) vb = min(vb, max(sourceBitrate * 1.1, 60_000.0))
                best = VideoPlan(pw, ph, f, vb.toInt(), a, codec, ((rate - codec.floor * .5) / (codec.plenty - codec.floor * .5)).coerceIn(0.0, 1.0) * (.55 + .45 * min(1.0, short / 1080.0)))
                break@search
            }
        }
        return best
    }

    /** After an attempt of [got] bytes: how much to ask for next. Always a little under, never a crawl. */
    fun again(shrink: Double, limit: Long, got: Long) = shrink * (limit.toDouble() / got * .95).coerceIn(.3, .95)

    /** Scale for a picture that was [got] bytes and must be [limit]: size grows a bit slower than the number of pixels. */
    fun imageScale(limit: Long, got: Long) = sqrt(limit.toDouble() / got * .92).coerceIn(.2, .92)

    fun words(q: Double) = when { q > .75 -> "looks like the original"; q > .5 -> "looks good"; q > .28 -> "looks fine on a phone"; q > .12 -> "visibly compressed"; else -> "rough" }

    /** The same for a video, where a clean picture can still be a tiny one. */
    fun words(p: VideoPlan) = when { p.quality <= .28 || p.shortSide >= 480 -> words(p.quality); p.shortSide >= 360 -> "clean but small"; else -> "very small picture" }

    /** Splits a shared limit (all files in one e-mail) by how big each file is, giving what small files leave over to the big ones. */
    fun split(limit: Long, sizes: List<Long>): List<Long> {
        if (sizes.sum() <= limit) return sizes.map { max(it, 1) }
        val out = LongArray(sizes.size); var left = limit; val order = sizes.indices.sortedBy { sizes[it] }
        order.forEachIndexed { n, i -> val share = left / (order.size - n); out[i] = min(share, sizes[i]); left -= out[i] }
        return out.toList()
    }
}

/**
 * Where something can be sent and how big it may be. Checked December 2026. These change, so every limit can be edited in Settings.
 * MB is counted as 1,000,000 bytes, which is the stricter reading.
 */
data class Platform(val id: String, val name: String, val limit: Long, val packages: List<String>, val note: String, val sum: Boolean = false)

object Platforms {
    private const val MB = 1_000_000L
    val all = listOf(
        Platform("discord", "Discord", 20 * MB, listOf("com.discord"), "Free account"),
        Platform("discord_basic", "Discord Nitro Basic", 50 * MB, listOf("com.discord"), "Nitro Basic"),
        Platform("discord_nitro", "Discord Nitro", 1000 * MB, listOf("com.discord"), "Nitro"),
        Platform("messenger", "Messenger", 25 * MB, listOf("com.facebook.orca", "com.facebook.mlite"), "Attachments"),
        Platform("whatsapp", "WhatsApp", 16 * MB, listOf("com.whatsapp", "com.whatsapp.w4b"), "Sent as a photo or video"),
        Platform("email", "E-mail", 18 * MB, listOf("com.google.android.gm", "com.microsoft.office.outlook"), "Everything together. 25 MB mail limit, minus what mail encoding adds", sum = true),
        Platform("signal", "Signal", 100 * MB, listOf("org.thoughtcrime.securesms"), "Attachments"),
        Platform("telegram", "Telegram", 2000 * MB, listOf("org.telegram.messenger"), "Free account"),
        Platform("mms", "Text message", 1 * MB, listOf("com.google.android.apps.messaging", "com.android.mms"), "MMS, the operator decides"),
    )
}
