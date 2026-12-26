package app.media.engine

import android.graphics.Bitmap
import android.graphics.Canvas
import android.opengl.EGL14
import android.opengl.EGLConfig
import android.opengl.EGLContext
import android.opengl.GLES30.*
import android.opengl.GLUtils
import kotlinx.coroutines.asCoroutineDispatcher
import kotlinx.coroutines.withContext
import java.nio.ByteBuffer
import java.util.concurrent.Executors
import kotlin.math.max
import kotlin.math.min

/** Runs [DevelopGl] off screen for pictures. All GL work happens on one thread of its own. */
object PhotoGpu {
    private val thread = Executors.newSingleThreadExecutor { Thread(it, "photo-gpu") }.asCoroutineDispatcher()
    private var gl: DevelopGl? = null
    private var src = 0; private var srcOf: Bitmap? = null; private var srcGen = 0
    private var fbo = 0; private var out = 0; private var ow = 0; private var oh = 0
    var maxTexture = 4096; private set

    private fun start(): DevelopGl {
        gl?.let { return it }
        val d = EGL14.eglGetDisplay(EGL14.EGL_DEFAULT_DISPLAY); val v = IntArray(2); check(EGL14.eglInitialize(d, v, 0, v, 1)) { "No EGL" }
        val cfg = arrayOfNulls<EGLConfig>(1); val n = IntArray(1)
        EGL14.eglChooseConfig(d, intArrayOf(EGL14.EGL_RED_SIZE, 8, EGL14.EGL_GREEN_SIZE, 8, EGL14.EGL_BLUE_SIZE, 8, EGL14.EGL_ALPHA_SIZE, 8, EGL14.EGL_RENDERABLE_TYPE, 0x40, EGL14.EGL_SURFACE_TYPE, EGL14.EGL_PBUFFER_BIT, EGL14.EGL_NONE), 0, cfg, 0, 1, n, 0)
        val c: EGLContext = EGL14.eglCreateContext(d, cfg[0], EGL14.EGL_NO_CONTEXT, intArrayOf(EGL14.EGL_CONTEXT_CLIENT_VERSION, 3, EGL14.EGL_NONE), 0)
        val s = EGL14.eglCreatePbufferSurface(d, cfg[0], intArrayOf(EGL14.EGL_WIDTH, 1, EGL14.EGL_HEIGHT, 1, EGL14.EGL_NONE), 0)
        check(EGL14.eglMakeCurrent(d, s, s, c)) { "Could not start the GPU" }
        val i = IntArray(1); glGetIntegerv(GL_MAX_TEXTURE_SIZE, i, 0); maxTexture = i[0]
        glGenTextures(1, i, 0); src = i[0]; glGenTextures(1, i, 0); out = i[0]; glGenFramebuffers(1, i, 0); fbo = i[0]
        return DevelopGl().also { it.init(); gl = it }
    }

    private fun upload(b: Bitmap) {
        if (srcOf === b && srcGen == b.generationId) return
        glBindTexture(GL_TEXTURE_2D, src); GLUtils.texImage2D(GL_TEXTURE_2D, 0, b, 0); DevelopGl.params(GL_TEXTURE_2D)
        val e = glGetError(); if (e != GL_NO_ERROR) { srcOf = null; throw OutOfMemoryError("texture ${b.width}x${b.height}: $e") }
        srcOf = b; srcGen = b.generationId
    }

    private fun target(w: Int, h: Int) {
        glBindFramebuffer(GL_FRAMEBUFFER, fbo)
        if (w == ow && h == oh) return
        glBindTexture(GL_TEXTURE_2D, out); glTexImage2D(GL_TEXTURE_2D, 0, GL_RGBA8, w, h, 0, GL_RGBA, GL_UNSIGNED_BYTE, null); DevelopGl.params(GL_TEXTURE_2D)
        glFramebufferTexture2D(GL_FRAMEBUFFER, GL_COLOR_ATTACHMENT0, GL_TEXTURE_2D, out, 0); ow = w; oh = h
    }

    /**
     * Applies [d] to [b]. The result is at most [maxSide] on its long side (0 = full size).
     * Large pictures come out in strips, so the GPU never needs a second full-size buffer.
     */
    suspend fun render(b: Bitmap, d: Develop, maxSide: Int = 0): Bitmap = withContext(thread) {
        val g = start(); val sb = if (b.config == Bitmap.Config.ARGB_8888) b else b.copy(Bitmap.Config.ARGB_8888, false)
        upload(sb)
        var (w, h) = d.geometry.output(sb.width, sb.height)
        val k = if (maxSide > 0) min(1f, maxSide.toFloat() / max(w, h)) else 1f; w = max(1, Math.round(w * k)); h = max(1, Math.round(h * k))
        val result = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val rows = min(h, max(1, 6_000_000 / w)); val buf = ByteBuffer.allocateDirect(w * rows * 4); val canvas = Canvas(result)
        var strip: Bitmap? = null; var y = 0
        while (y < h) {
            val n = min(rows, h - y); target(w, n)
            g.draw(sb.let { src }, sb.width, sb.height, d, w, h, false, 0f, 0f, y.toFloat() / h, 1f, (y + n).toFloat() / h, w, n, prepared = y > 0)
            buf.clear(); glPixelStorei(GL_PACK_ALIGNMENT, 1); glReadPixels(0, 0, w, n, GL_RGBA, GL_UNSIGNED_BYTE, buf); buf.position(0)
            if (n == h) result.copyPixelsFromBuffer(buf) else {
                if (strip == null || strip.height != n) strip = Bitmap.createBitmap(w, n, Bitmap.Config.ARGB_8888)
                strip.copyPixelsFromBuffer(buf); canvas.drawBitmap(strip, 0f, y.toFloat(), null)
            }
            y += n
        }
        if (sb.width.toLong() * sb.height > 20_000_000) { // do not sit on a full-size texture after an export
            glBindTexture(GL_TEXTURE_2D, src); glTexImage2D(GL_TEXTURE_2D, 0, GL_RGBA8, 1, 1, 0, GL_RGBA, GL_UNSIGNED_BYTE, null); srcOf = null
        }
        result.setHasAlpha(b.hasAlpha()); result
    }

    suspend fun forget() = withContext(thread) { srcOf = null }
}
