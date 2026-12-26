package app.media

import android.app.Application
import android.content.Context
import app.media.data.Library
import app.media.data.ThumbFetcher
import app.media.data.ThumbKeyer
import app.media.engine.Vault
import coil3.ImageLoader
import coil3.PlatformContext
import coil3.SingletonImageLoader
import coil3.gif.AnimatedImageDecoder
import coil3.memory.MemoryCache
import com.tom_roush.pdfbox.android.PDFBoxResourceLoader
import java.io.File

class App : Application(), SingletonImageLoader.Factory {
    override fun onCreate() {
        super.onCreate()
        ctx = this
        PDFBoxResourceLoader.init(this)
        // Leftovers from shares, incoming files and interrupted exports
        Thread { cacheDir.listFiles()?.filter { it.lastModified() < System.currentTimeMillis() - 24 * 3600_000L || it.name == "work" }?.forEach { it.deleteRecursively() } }.start()
        Library.start(this)
        Vault.init(this)
    }

    /** Thumbnails live in memory only. Android keeps its own thumbnail store on disk, and nothing from the vault may be written there. */
    override fun newImageLoader(context: PlatformContext) = ImageLoader.Builder(context)
        .components { add(ThumbKeyer()); add(ThumbFetcher.Factory()); add(AnimatedImageDecoder.Factory()) }
        .memoryCache { MemoryCache.Builder().maxSizePercent(context, .25).build() }
        .diskCache(null).build()

    companion object {
        lateinit var ctx: Context private set
        fun work(name: String) = File(ctx.cacheDir, "work").apply { mkdirs() }.let { File(it, name) }
        /** Files handed to other apps through the FileProvider. */
        fun shared(name: String) = File(ctx.cacheDir, "shared/${System.nanoTime()}").apply { mkdirs() }.let { File(it, name) }
    }
}
