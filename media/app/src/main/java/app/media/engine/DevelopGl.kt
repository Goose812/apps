package app.media.engine

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.PorterDuff
import android.graphics.PorterDuffXfermode
import android.graphics.RadialGradient
import android.graphics.Shader
import android.opengl.GLES30.*
import android.opengl.GLUtils
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.nio.FloatBuffer
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin

/**
 * The colour engine. Works inside whatever GL context is current, so the photo editor and the video pipeline both use it.
 *
 * Two parts: a few small passes build an edge-aware blurred brightness map (a guided filter), which lets highlights,
 * shadows and clarity act on areas without halos; then one pass does everything else per pixel.
 */
class DevelopGl {
    private var main = 0; private var stats = 0; private var blur = 0; private var coef = 0
    private val small = IntArray(3); private val smallFbo = IntArray(3); private var sw = 0; private var sh = 0
    private var curveTex = 0; private var lutTex = 0; private var maskTex = 0; private var vao = 0
    private var curveFor: List<List<Pt>>? = null; private var lutFor: String? = null; private var masksFor: List<Mask>? = null; private var maskAspect = 0f
    private var halfFloat = true
    private val locs = HashMap<String, Int>()

    fun init() {
        main = program(MAIN); stats = program(STATS); blur = program(BLUR); coef = program(COEF)
        val a = IntArray(1); glGenVertexArrays(1, a, 0); vao = a[0]
        glGenTextures(3, small, 0); glGenFramebuffers(3, smallFbo, 0)
        val t = IntArray(3); glGenTextures(3, t, 0); curveTex = t[0]; lutTex = t[1]; maskTex = t[2]
        val ext = glGetString(GL_EXTENSIONS) ?: ""
        halfFloat = "color_buffer_half_float" in ext || "color_buffer_float" in ext
    }

    fun release() {
        intArrayOf(main, stats, blur, coef).forEach { glDeleteProgram(it) }
        glDeleteTextures(3, small, 0); glDeleteFramebuffers(3, smallFbo, 0); glDeleteTextures(3, intArrayOf(curveTex, lutTex, maskTex), 0); glDeleteVertexArrays(1, intArrayOf(vao), 0)
    }

    private fun u(p: Int, n: String) = locs.getOrPut("$p/$n") { glGetUniformLocation(p, n) }
    private fun quad() { glBindVertexArray(vao); glDrawArrays(GL_TRIANGLES, 0, 3); glBindVertexArray(0) }
    private fun bind(unit: Int, tex: Int, target: Int = GL_TEXTURE_2D) { glActiveTexture(GL_TEXTURE0 + unit); glBindTexture(target, tex) }

    /**
     * Draws [src] with [d] into the framebuffer that is bound now.
     * @param flip true when row 0 of the textures is the bottom of the picture (the video pipeline), false when it is the top (photos).
     * @param x0..y1 which part of the output to draw, for exporting in strips.
     * @param seed changes the grain, so that it moves in video.
     */
    fun draw(src: Int, w: Int, h: Int, d: Develop, outW: Int, outH: Int, flip: Boolean, seed: Float = 0f, x0: Float = 0f, y0: Float = 0f, x1: Float = 1f, y1: Float = 1f, viewW: Int = outW, viewH: Int = outH, fadeTo: Float = 0f, prepared: Boolean = false) {
        val fbo = IntArray(1); glGetIntegerv(GL_FRAMEBUFFER_BINDING, fbo, 0)
        glDisable(GL_BLEND); glDisable(GL_DEPTH_TEST); glDisable(GL_SCISSOR_TEST); glDisable(GL_CULL_FACE)
        val needBase = d.highlights != 0f || d.shadows != 0f || d.clarity != 0f || d.dehaze != 0f || d.masks.any { it.highlights != 0f || it.shadows != 0f || it.clarity != 0f }
        if (needBase && !prepared) base(src, w, h)
        curves(d); lut(d.lut); masks(d.masks, w, h, flip)

        glBindFramebuffer(GL_FRAMEBUFFER, fbo[0]); glViewport(0, 0, viewW, viewH)
        glUseProgram(main); val p = main
        fun f(n: String, v: Float) = glUniform1f(u(p, n), v)
        bind(0, src); glUniform1i(u(p, "uTex"), 0); bind(1, small[0]); glUniform1i(u(p, "uBase"), 1)
        bind(2, curveTex); glUniform1i(u(p, "uCurve"), 2); bind(3, maskTex); glUniform1i(u(p, "uMaskTex"), 3); bind(4, lutTex, GL_TEXTURE_3D); glUniform1i(u(p, "uLut"), 4)
        val m = d.geometry.matrix(w, h).map { it.toFloat() }.toFloatArray(); glUniformMatrix3fv(u(p, "uGeo"), 1, true, m, 0)
        glUniform4f(u(p, "uRect"), x0, y0, x1, y1); f("uFlip", if (flip) 1f else 0f)
        glUniform2f(u(p, "uSrc"), w.toFloat(), h.toFloat()); glUniform2f(u(p, "uOut"), outW.toFloat(), outH.toFloat())
        f("uHasBase", if (needBase) 1f else 0f)
        f("uExposure", d.exposure); f("uContrast", d.contrast / 100); f("uHighlights", d.highlights / 100); f("uShadows", d.shadows / 100); f("uWhites", d.whites / 100); f("uBlacks", d.blacks / 100)
        f("uTemp", d.temp / 100); f("uTint", d.tint / 100); f("uVibrance", d.vibrance / 100); f("uSaturation", d.saturation / 100)
        f("uTexture", d.texture / 100); f("uClarity", d.clarity / 100); f("uDehaze", d.dehaze / 100); f("uSharpen", d.sharpen / 100); f("uNoise", d.noise / 100)
        f("uVignette", d.vignette / 100); f("uGrain", d.grain / 100); f("uFade", d.fade / 100); f("uMono", if (d.mono) 1f else 0f)
        f("uSeed", seed); f("uBlack", fadeTo)
        f("uCurves", if (d.hasCurves) 1f else 0f); f("uLutAmount", if (lutFor != null) d.lutAmount / 100 else 0f)
        f("uBandsOn", if (d.bands.any { it != 0f }) 1f else 0f); glUniform3fv(u(p, "uBands"), 8, FloatArray(24) { d.bands[it] / 100 }, 0)
        fun tone(n: String, t: Tone) {
            val r = Math.toRadians(t.hue.toDouble()); val s = t.sat / 100 * .22f
            fun c(o: Double) = (cos(r - Math.toRadians(o)) * s).toFloat()
            glUniform3f(u(p, n), c(0.0) + t.lum / 100 * .25f, c(120.0) + t.lum / 100 * .25f, c(240.0) + t.lum / 100 * .25f)
        }
        tone("uLow", d.low); tone("uMid", d.mid); tone("uHigh", d.high); f("uBalance", d.balance / 100)
        val ms = d.masks.take(MAX_MASKS); glUniform1i(u(p, "uMasks"), ms.size); var ch = 0
        ms.forEachIndexed { i, k ->
            glUniform4f(u(p, "uMA[$i]"), k.x, k.y, if (k.kind == Mask.Kind.LINEAR) k.x2 else k.rx, if (k.kind == Mask.Kind.LINEAR) k.y2 else k.ry)
            glUniform4f(u(p, "uMB[$i]"), k.kind.ordinal.toFloat(), k.feather, if (k.invert) 1f else 0f, if (k.kind == Mask.Kind.BRUSH) (ch++).toFloat() else 0f)
            glUniform4f(u(p, "uMC[$i]"), k.exposure, k.contrast / 100, k.highlights / 100, k.shadows / 100)
            glUniform4f(u(p, "uMD[$i]"), k.temp / 100, k.saturation / 100, k.clarity / 100, 0f)
        }
        quad()
        glUseProgram(0); glActiveTexture(GL_TEXTURE0)
        val e = glGetError(); if (e != GL_NO_ERROR) android.util.Log.w("Media", "GL error $e")
    }

    /** Brightness and its spread in a neighbourhood -> the two guided-filter coefficients, in small[0]. */
    private fun base(src: Int, w: Int, h: Int) {
        val k = min(1f, 320f / max(w, h)); val nw = max(8, (w * k).toInt()); val nh = max(8, (h * k).toInt())
        if (nw != sw || nh != sh) {
            sw = nw; sh = nh
            for (i in 0..2) {
                glBindTexture(GL_TEXTURE_2D, small[i])
                if (halfFloat) glTexImage2D(GL_TEXTURE_2D, 0, GL_RGBA16F, sw, sh, 0, GL_RGBA, GL_HALF_FLOAT, null) else glTexImage2D(GL_TEXTURE_2D, 0, GL_RGBA8, sw, sh, 0, GL_RGBA, GL_UNSIGNED_BYTE, null)
                params(GL_TEXTURE_2D)
                glBindFramebuffer(GL_FRAMEBUFFER, smallFbo[i]); glFramebufferTexture2D(GL_FRAMEBUFFER, GL_COLOR_ATTACHMENT0, GL_TEXTURE_2D, small[i], 0)
            }
        }
        glViewport(0, 0, sw, sh)
        fun pass(prog: Int, from: Int, to: Int, dx: Float = 0f, dy: Float = 0f) {
            glBindFramebuffer(GL_FRAMEBUFFER, smallFbo[to]); glUseProgram(prog); bind(0, from); glUniform1i(u(prog, "uTex"), 0)
            glUniform2f(u(prog, "uStep"), dx, dy); quad()
        }
        val r = 1f
        pass(stats, src, 0, 1f / sw, 1f / sh); pass(blur, small[0], 1, r / sw, 0f); pass(blur, small[1], 2, 0f, r / sh)
        pass(coef, small[2], 1); pass(blur, small[1], 2, r / sw, 0f); pass(blur, small[2], 0, 0f, r / sh)
    }

    private fun curves(d: Develop) {
        val key = listOf(d.curve, d.curveR, d.curveG, d.curveB); if (key == curveFor) return
        curveFor = key
        val m = curveTable(d.curve, 1024); val c = listOf(d.curveR, d.curveG, d.curveB).map { curveTable(it, 1024) }
        val b = floats(FloatArray(256 * 4) { i -> val x = i / 4 / 255f; val ch = i % 4; if (ch == 3) 1f else c[ch][(m[(x * 1023).toInt()] * 1023 + .5f).toInt().coerceIn(0, 1023)] })
        glBindTexture(GL_TEXTURE_2D, curveTex); glTexImage2D(GL_TEXTURE_2D, 0, GL_RGBA16F, 256, 1, 0, GL_RGBA, GL_FLOAT, b); params(GL_TEXTURE_2D)
    }

    private fun lut(path: String?) {
        if (path == lutFor && lutFor != null) return
        lutFor = null
        glBindTexture(GL_TEXTURE_3D, lutTex)
        val (n, v) = path?.let { runCatching { File(it).useLines { l -> parseCube(l) } }.getOrNull()?.also { lutFor = path } } ?: (2 to FloatArray(24))
        val rgba = FloatArray(n * n * n * 4) { if (it % 4 == 3) 1f else v[it / 4 * 3 + it % 4] }
        glPixelStorei(GL_UNPACK_ALIGNMENT, 1)
        glTexImage3D(GL_TEXTURE_3D, 0, GL_RGBA16F, n, n, n, 0, GL_RGBA, GL_FLOAT, floats(rgba)); params(GL_TEXTURE_3D); glTexParameteri(GL_TEXTURE_3D, GL_TEXTURE_WRAP_R, GL_CLAMP_TO_EDGE)
        glBindTexture(GL_TEXTURE_3D, 0)
    }

    private fun masks(all: List<Mask>, w: Int, h: Int, flip: Boolean) {
        val ms = all.take(MAX_MASKS).filter { it.kind == Mask.Kind.BRUSH }.take(4); val aspect = w.toFloat() / h
        // Only strokes matter here: moving a slider must not repaint the mask
        val key = ms.map { Mask(it.kind, strokes = it.strokes) }
        if (key == masksFor && aspect == maskAspect) return
        masksFor = key; maskAspect = aspect
        val k = 768f / max(w, h); val mw = if (ms.isEmpty()) 1 else max(1, (w * k).toInt()); val mh = if (ms.isEmpty()) 1 else max(1, (h * k).toInt())
        val buf = ByteBuffer.allocateDirect(mw * mh * 4)
        ms.forEachIndexed { c, m ->
            val b = paintStrokes(m.strokes, mw, mh); val px = IntArray(mw * mh); b.getPixels(px, 0, mw, 0, 0, mw, mh); b.recycle()
            for (i in px.indices) buf.put(i * 4 + c, (px[i] ushr 24).toByte())
        }
        glBindTexture(GL_TEXTURE_2D, maskTex); glPixelStorei(GL_UNPACK_ALIGNMENT, 1)
        glTexImage2D(GL_TEXTURE_2D, 0, GL_RGBA8, mw, mh, 0, GL_RGBA, GL_UNSIGNED_BYTE, buf); params(GL_TEXTURE_2D)
    }

    companion object {
        const val MAX_MASKS = 8

        fun params(t: Int) {
            glTexParameteri(t, GL_TEXTURE_MIN_FILTER, GL_LINEAR); glTexParameteri(t, GL_TEXTURE_MAG_FILTER, GL_LINEAR)
            glTexParameteri(t, GL_TEXTURE_WRAP_S, GL_CLAMP_TO_EDGE); glTexParameteri(t, GL_TEXTURE_WRAP_T, GL_CLAMP_TO_EDGE)
        }
        private fun floats(a: FloatArray): FloatBuffer = ByteBuffer.allocateDirect(a.size * 4).order(ByteOrder.nativeOrder()).asFloatBuffer().apply { put(a); position(0) }

        /** Brush strokes as an alpha-only picture. Sizes are fractions of the longest side. */
        fun paintStrokes(strokes: List<Stroke>, w: Int, h: Int): Bitmap {
            val b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888); val c = Canvas(b)
            for (s in strokes) {
                val r = max(.7f, s.size * max(w, h) / 2)
                val p = Paint(Paint.ANTI_ALIAS_FLAG); val col = 0xFF000000.toInt()
                if (s.erase) p.xfermode = PorterDuffXfermode(PorterDuff.Mode.DST_OUT)
                val core = (1 - s.soft).coerceIn(0f, .98f)
                p.shader = RadialGradient(0f, 0f, r, intArrayOf(col, col, 0), floatArrayOf(0f, core, 1f), Shader.TileMode.CLAMP)
                // Soft dabs overlap, so each one is lighter and they add up along the stroke
                p.alpha = if (s.soft > .1f) 110 else 255
                val step = max(.5f, r * .18f); var last: Pt? = null
                fun dab(x: Float, y: Float) { c.save(); c.translate(x, y); c.drawCircle(0f, 0f, r, p); c.restore() }
                for (q in s.points) {
                    val x = q.x * w; val y = q.y * h; val l = last
                    if (l == null) repeat(if (s.soft > .1f) 3 else 1) { dab(x, y) } else {
                        val dx = x - l.x * w; val dy = y - l.y * h; val n = (kotlin.math.hypot(dx, dy) / step).toInt()
                        for (i in 1..max(1, n)) dab(l.x * w + dx * i / max(1, n), l.y * h + dy * i / max(1, n))
                    }
                    last = q
                }
            }
            return b
        }

        private fun shader(type: Int, src: String): Int {
            val s = glCreateShader(type); glShaderSource(s, src); glCompileShader(s)
            val ok = IntArray(1); glGetShaderiv(s, GL_COMPILE_STATUS, ok, 0)
            check(ok[0] == 1) { "Shader: " + glGetShaderInfoLog(s) }
            return s
        }
        private fun program(frag: String): Int {
            val p = glCreateProgram(); val v = shader(GL_VERTEX_SHADER, VERT); val f = shader(GL_FRAGMENT_SHADER, "#version 300 es\nprecision highp float;\nprecision highp sampler3D;\nin vec2 vP;\nout vec4 o;\n$frag")
            glAttachShader(p, v); glAttachShader(p, f); glLinkProgram(p); glDeleteShader(v); glDeleteShader(f)
            val ok = IntArray(1); glGetProgramiv(p, GL_LINK_STATUS, ok, 0); check(ok[0] == 1) { "Link: " + glGetProgramInfoLog(p) }
            return p
        }

        // One triangle that covers the whole target
        private const val VERT = "#version 300 es\nout vec2 vP;\nvoid main(){ vec2 p = vec2(float((gl_VertexID<<1)&2), float(gl_VertexID&2)); vP = p; gl_Position = vec4(p*2.-1., 0., 1.); }"

        private const val STATS = """
uniform sampler2D uTex; uniform vec2 uStep;
void main(){
  float m=0., q=0.;
  for(int y=0;y<4;y++) for(int x=0;x<4;x++){
    float l = dot(texture(uTex, vP + (vec2(float(x),float(y))-1.5)*.25*uStep).rgb, vec3(.299,.587,.114)); m+=l; q+=l*l; }
  o = vec4(m/16., q/16., 0., 1.);
}"""
        private const val BLUR = """
uniform sampler2D uTex; uniform vec2 uStep;
void main(){
  vec4 s = vec4(0.); float t = 0.;
  for(int i=-9;i<=9;i++){ float w = exp(-float(i*i)/40.); s += w*texture(uTex, vP + float(i)*uStep); t += w; }
  o = s/t;
}"""
        private const val COEF = """
uniform sampler2D uTex; uniform vec2 uStep;
void main(){ vec2 s = texture(uTex, vP).rg; float v = max(0., s.g - s.r*s.r); float a = v/(v + .012); o = vec4(a, s.r*(1.-a), s.r, 1.); }"""

        private const val MAIN = """
uniform sampler2D uTex, uBase, uCurve, uMaskTex; uniform sampler3D uLut;
uniform mat3 uGeo; uniform vec4 uRect; uniform float uFlip; uniform vec2 uSrc, uOut; uniform float uHasBase;
uniform float uExposure,uContrast,uHighlights,uShadows,uWhites,uBlacks,uTemp,uTint,uVibrance,uSaturation;
uniform float uTexture,uClarity,uDehaze,uSharpen,uNoise,uVignette,uGrain,uFade,uMono,uSeed,uBlack,uCurves,uLutAmount,uBandsOn,uBalance;
uniform vec3 uBands[8]; uniform vec3 uLow,uMid,uHigh;
uniform int uMasks; uniform vec4 uMA[8],uMB[8],uMC[8],uMD[8];
const vec3 W = vec3(.299,.587,.114);

vec2 tc(vec2 p){ return vec2(p.x, uFlip>.5 ? 1.-p.y : p.y); }
vec3 src(vec2 p){ return texture(uTex, tc(p)).rgb; }
float luma(vec2 p){ return dot(src(p), W); }
vec3 lin(vec3 c){ return mix(c/12.92, pow((max(c,0.)+.055)/1.055, vec3(2.4)), step(.04045,c)); }
vec3 enc(vec3 c){ c=max(c,0.); return mix(c*12.92, 1.055*pow(c,vec3(1./2.4))-.055, step(.0031308,c)); }
vec3 toLab(vec3 c){
  vec3 l = vec3(.4122214708*c.r+.5363325363*c.g+.0514459929*c.b, .2119034982*c.r+.6806995451*c.g+.1073969566*c.b, .0883024619*c.r+.2817188376*c.g+.6299787005*c.b);
  l = pow(max(l,0.), vec3(1./3.));
  return vec3(.2104542553*l.x+.7936177850*l.y-.0040720468*l.z, 1.9779984951*l.x-2.4285922050*l.y+.4505937099*l.z, .0259040371*l.x+.7827717662*l.y-.8086757660*l.z);
}
vec3 fromLab(vec3 c){
  vec3 l = vec3(c.x+.3963377774*c.y+.2158037573*c.z, c.x-.1055613458*c.y-.0638541728*c.z, c.x-.0894841775*c.y-1.2914855480*c.z); l=l*l*l;
  return vec3(4.0767416621*l.x-3.3077115913*l.y+.2309699292*l.z, -1.2684380046*l.x+2.6097574011*l.y-.3413193965*l.z, -.0041960863*l.x-.7034186147*l.y+1.7076147010*l.z);
}
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float smoothNoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }

float maskAt(int i, vec2 s){
  vec4 a=uMA[i], b=uMB[i]; float m;
  if(b.x<.5){ vec2 q=(s-a.xy)/max(a.zw,vec2(1e-3)); float r=length(q); m = 1.-smoothstep(1.-b.y, 1.0001, r); }
  else if(b.x<1.5){ vec2 asp=vec2(uSrc.x/uSrc.y,1.); vec2 d=(a.zw-a.xy)*asp; m = 1.-smoothstep(0.,1., dot((s-a.xy)*asp,d)/max(dot(d,d),1e-6)); }
  else { vec4 t=texture(uMaskTex, s); int c=int(b.w+.5); m = c==0?t.r:c==1?t.g:c==2?t.b:c==3?t.a:0.; }
  return b.z>.5 ? 1.-m : m;
}

void main(){
  vec2 op = uFlip>.5 ? vec2(vP.x,1.-vP.y) : vP;
  op = mix(uRect.xy, uRect.zw, op);
  vec3 g = uGeo*vec3(op,1.); vec2 s = g.xy/g.z;
  float edge = step(-.0005,s.x)*step(s.x,1.0005)*step(-.0005,s.y)*step(s.y,1.0005);
  vec4 raw = texture(uTex, tc(s)); vec3 c0 = raw.a>0. && raw.a<.999 ? raw.rgb/raw.a : raw.rgb;
  float L0 = dot(c0,W);
  vec2 px = 1./uSrc; float big = max(uSrc.x,uSrc.y);

  // Noise reduction: average neighbours that look alike
  if(uNoise>0.){
    vec3 sum=c0; float tw=1.; float sig=.02+.10*uNoise; vec2 r=px*max(1.,big/2200.)*(1.+uNoise);
    for(int i=0;i<16;i++){ float a=float(i)*2.39996; float d=sqrt((float(i)+.5)/16.)*3.; vec3 n=src(s+vec2(cos(a),sin(a))*d*r); vec3 e=n-c0; float w=exp(-dot(e,e)/(sig*sig)); sum+=n*w; tw+=w; }
    c0 = mix(c0, sum/tw, min(1.,uNoise*1.5)); L0 = dot(c0,W);
  }
  float fine=0., crisp=0.;
  if(uTexture!=0.){ vec2 r=px*max(1.5,big/900.); float n=0.; for(int i=0;i<8;i++){ float a=float(i)*.785398; n+=luma(s+vec2(cos(a),sin(a))*r); } fine=L0-n/8.; }
  if(uSharpen>0.){ vec2 r=px*max(1.,big/3000.); float n=luma(s+vec2(r.x,0.))+luma(s-vec2(r.x,0.))+luma(s+vec2(0.,r.y))+luma(s-vec2(0.,r.y)); crisp=L0-n*.25; crisp*=smoothstep(.002,.02,abs(crisp)); }

  float ev=uExposure, con=uContrast, hi=uHighlights, sh=uShadows, temp=uTemp, sat=uSaturation, cla=uClarity;
  for(int i=0;i<uMasks;i++){ float m=maskAt(i,s); ev+=uMC[i].x*m; con+=uMC[i].y*m; hi+=uMC[i].z*m; sh+=uMC[i].w*m; temp+=uMD[i].x*m; sat+=uMD[i].y*m; cla+=uMD[i].z*m; }

  vec3 p = c0; float gain = 1.;
  if(ev!=0. || temp!=0. || uTint!=0.){
    vec3 wb = vec3(1.+.32*temp+.10*uTint, 1.-.16*uTint, 1.-.38*temp+.10*uTint); wb /= dot(wb, vec3(.2126,.7152,.0722));
    vec3 l = lin(c0)*exp2(ev)*wb; gain = exp2(ev/2.2);
    // Brightened highlights roll off instead of clipping hard
    vec3 e = enc(min(l,vec3(16.))); float knee = 1.-.28*clamp(ev*.8+abs(temp)*.4,0.,1.); vec3 over=max(e-knee,0.); float room=max(1.-knee,1e-4);
    p = ev>0. || temp!=0. ? min(e,vec3(knee)) + room*(1.-exp(-over/room)) : e;
  }
  p += (fine*uTexture*1.4 + crisp*uSharpen*2.2)*gain;

  if(uHasBase>.5){
    vec2 ab = texture(uBase, tc(s)).rg; float b = clamp((ab.x*L0+ab.y)*gain,0.,1.); float L = max(dot(p,W),1e-4); float det = L-b;
    float n = b;
    n += clamp(sh,-1.5,1.5)*(sh>0.?.55:.25)*4.*b*pow(1.-b,3.);
    n += clamp(hi,-1.5,1.5)*(hi>0.?.25:.55)*4.*(1.-b)*pow(b,3.);
    float k = 1.+cla*1.3*smoothstep(0.,.25,b)*(1.-smoothstep(.75,1.,b)*.6);
    float L2 = max(n + det*k, 0.);
    // Lifted shadows keep their colour but do not turn neon
    p = mix(p*(L2/L), p+(L2-L), .35);
    if(uDehaze!=0.){ float hz = uDehaze*(uDehaze>0.?.38:.3)*smoothstep(0.,.7,b); p = (p-hz*.92)/(1.-hz*.92); }
  }
  if(uWhites!=0.) p = p*(1.+uWhites*.28*smoothstep(.15,1.,dot(p,W)));
  if(uBlacks!=0.){ float bk=-uBlacks*.14; p = p + (-bk)*pow(clamp(1.-p,0.,1.),vec3(3.)); }
  if(con!=0.){ vec3 q=clamp(p,0.,1.); vec3 sc=q*q*(3.-2.*q); p += (sc-q)*(con>0.?con*1.15:con*.95); }
  if(uCurves>.5){ vec3 q=clamp(p,0.,1.)*(255./256.)+.5/256.; p = vec3(texture(uCurve,vec2(q.r,.5)).r, texture(uCurve,vec2(q.g,.5)).g, texture(uCurve,vec2(q.b,.5)).b); }

  if(uBandsOn>.5 || uVibrance!=0. || sat!=0. || uMono>.5){
    vec3 lab = toLab(lin(clamp(p,0.,1.))); float C=length(lab.yz); float h=degrees(atan(lab.z,lab.y)); if(h<0.) h+=360.;
    float colourful = smoothstep(.01,.06,C); vec3 adj=vec3(0.);
    if(uBandsOn>.5){
      float ctr[9]; ctr[0]=29.;ctr[1]=57.;ctr[2]=105.;ctr[3]=142.;ctr[4]=195.;ctr[5]=258.;ctr[6]=303.;ctr[7]=345.;ctr[8]=389.;
      float hh = h<29. ? h+360. : h;
      for(int i=0;i<8;i++) if(hh>=ctr[i] && hh<ctr[i+1]){ float t=smoothstep(0.,1.,(hh-ctr[i])/(ctr[i+1]-ctr[i])); adj = mix(uBands[i], uBands[i==7?0:i+1], t); }
      h += adj.x*32.*colourful;
    }
    float k = max(0., 1.+sat)*(1.+adj.y); float vib = uVibrance*(1.-smoothstep(.04,.24,C)); float skin = 1.-.55*exp(-pow((h-55.)/22.,2.)); k *= 1.+vib*(uVibrance>0.?skin:1.);
    if(uMono>.5) k=0.;
    lab.x += adj.z*.22*colourful; float r=radians(h); lab = vec3(lab.x, C*k*cos(r), C*k*sin(r));
    p = enc(fromLab(lab));
  }
  {
    float t=clamp(dot(p,W),0.,1.); float m=.5-uBalance*.3; float wl=1.-smoothstep(0.,m+.12,t); float wh=smoothstep(m-.12,1.,t); float wm=max(0.,1.-wl-wh);
    p += uLow*wl*(.35+.65*smoothstep(0.,.12,t)) + uMid*wm*1.4 + uHigh*wh*(1.-.6*smoothstep(.9,1.,t));
  }
  if(uLutAmount>0.){ float n=float(textureSize(uLut,0).x); vec3 q=clamp(p,0.,1.); p = mix(p, texture(uLut, q*(n-1.)/n+.5/n).rgb, uLutAmount); }
  if(uFade>0.) p = mix(p, p*.80+.13, uFade);
  if(uVignette!=0.){ vec2 v=(op-.5)*2.; float asp=uOut.x/uOut.y; v*= asp>1.?vec2(1.,mix(1.,1./asp,.4)):vec2(mix(1.,asp,.4),1.); float f=smoothstep(.35,1.45,length(v)); p = uVignette<0. ? p*(1.+uVignette*f*.95) : mix(p,vec3(1.),uVignette*f*.9); }
  if(uGrain>0.){ vec2 gp=op*uOut/max(uOut.x,uOut.y)*1500.; float n=smoothNoise(gp+uSeed*91.7)+.5*smoothNoise(gp*2.1+uSeed*37.3)-.75; float t=clamp(dot(p,W),0.,1.); p += n*uGrain*.22*(.35+1.3*t*(1.-t)*2.); }
  p = mix(p, vec3(uBlack<0.?1.:0.), abs(uBlack));
  o = vec4(clamp(p,0.,1.)*edge*raw.a, raw.a);
}"""
    }
}
