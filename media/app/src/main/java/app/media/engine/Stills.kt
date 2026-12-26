package app.media.engine

import android.graphics.Bitmap
import android.media.MediaMetadataRetriever
import app.media.data.itemOf
import java.io.File
import kotlin.math.max

/** One moment of a clip, graded but not cropped: the picture under the crop frame. */
object Stills {
    suspend fun whole(c: Clip, into: Long, side: Int = 1100): Bitmap? {
        val ms = (c.inMs + (into.coerceIn(0, c.lengthMs) * c.speed).toLong()).coerceIn(c.inMs, max(c.inMs, c.outMs - 1))
        val f = if (c.still) Images.decode(itemOf(File(c.path)), side) else MediaMetadataRetriever().use { r -> r.setDataSource(c.path)
            (r.getScaledFrameAtTime(ms * 1000, MediaMetadataRetriever.OPTION_CLOSEST, side, side) ?: r.getScaledFrameAtTime(ms * 1000, MediaMetadataRetriever.OPTION_CLOSEST_SYNC, side, side))?.let { if (it.config == Bitmap.Config.ARGB_8888) it else it.copy(Bitmap.Config.ARGB_8888, false) } }
        return f?.let { PhotoGpu.render(it, c.develop.copy(geometry = c.develop.geometry.copy(left = 0f, top = 0f, right = 1f, bottom = 1f))) }
    }
}
