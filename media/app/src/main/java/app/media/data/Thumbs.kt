package app.media.data

import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.ImageDecoder
import android.graphics.pdf.PdfRenderer
import android.media.MediaMetadataRetriever
import android.os.ParcelFileDescriptor
import android.util.Size
import app.media.App
import app.media.engine.Vault
import coil3.ImageLoader
import coil3.asImage
import coil3.decode.DataSource
import coil3.fetch.FetchResult
import coil3.fetch.Fetcher
import coil3.fetch.ImageFetchResult
import coil3.key.Keyer
import coil3.request.Options
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.sync.Semaphore
import kotlinx.coroutines.sync.withPermit
import kotlinx.coroutines.withContext

data class Thumb(val item: Item, val px: Int = 384)

class ThumbKeyer : Keyer<Thumb> { override fun key(data: Thumb, options: Options) = "${data.item.key}:${data.item.modified}:${data.px}" }

/** Uses Android's stored thumbnails when it has them, so a big library scrolls without decoding full photos. */
class ThumbFetcher(private val t: Thumb) : Fetcher {
    override suspend fun fetch(): FetchResult = withContext(Dispatchers.IO) {
        gate.withPermit { ImageFetchResult(make(t.item, t.px).asImage(), false, DataSource.DISK) }
    }

    class Factory : Fetcher.Factory<Thumb> { override fun create(data: Thumb, options: Options, imageLoader: ImageLoader): Fetcher = ThumbFetcher(data) }

    companion object {
        private val gate = Semaphore(6)

        fun make(i: Item, px: Int): Bitmap {
            if (i.vaultId == null && i.id != 0L && (i.visual || i.kind == Kind.AUDIO))
                runCatching { return App.ctx.contentResolver.loadThumbnail(Library.uri(i), Size(px, px), null) }
            return when (i.kind) {
                Kind.IMAGE -> app.media.engine.Images.sure(i.ext) { ImageDecoder.decodeBitmap(if (i.vaultId != null) ImageDecoder.createSource(java.nio.ByteBuffer.wrap(Vault.readAll(i))) else ImageDecoder.createSource(i.file)) { d, info, _ ->
                    val s = px.toFloat() / minOf(info.size.width, info.size.height)
                    if (s < 1) d.setTargetSize((info.size.width * s).toInt().coerceAtLeast(1), (info.size.height * s).toInt().coerceAtLeast(1))
                    d.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
                } }
                Kind.VIDEO -> MediaMetadataRetriever().use { r ->
                    open(i).use { r.setDataSource(it.fileDescriptor); r.getScaledFrameAtTime(-1, MediaMetadataRetriever.OPTION_CLOSEST_SYNC, px * 2, px * 2) ?: error("no frame") }
                }
                Kind.PDF -> open(i).use { fd -> PdfRenderer(fd).use { r -> r.openPage(0).use { p ->
                    val s = px.toFloat() / minOf(p.width, p.height)
                    Bitmap.createBitmap((p.width * s).toInt().coerceIn(1, px * 3), (p.height * s).toInt().coerceIn(1, px * 3), Bitmap.Config.ARGB_8888).also { it.eraseColor(Color.WHITE); p.render(it, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY) }
                } } }
                else -> error("no thumbnail")
            }
        }

        /** Read access that also works for vault files, which are decrypted as they are read. */
        fun open(i: Item): ParcelFileDescriptor = if (i.vaultId != null) Vault.openFd(i) else ParcelFileDescriptor.open(i.file, ParcelFileDescriptor.MODE_READ_ONLY)
    }
}

object Thumbs {
    fun open(i: Item) = ThumbFetcher.open(i)
    fun make(i: Item, px: Int) = ThumbFetcher.make(i, px)
}
