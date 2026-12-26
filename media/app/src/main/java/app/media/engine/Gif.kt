package app.media.engine

import java.io.OutputStream

/**
 * Writes animated GIFs. Each frame gets its own 255-colour palette (median cut) with ordered dithering, and pixels
 * that did not change since the last frame are left transparent, which is most of the saving in a typical clip.
 */
class Gif(private val out: OutputStream, private val w: Int, private val h: Int, loop: Boolean = true) {
    private var last: IntArray? = null

    init {
        out.write("GIF89a".toByteArray()); short(w); short(h); out.write(0x70); out.write(0); out.write(0)
        if (loop) { out.write(byteArrayOf(0x21, 0xFF.toByte(), 11)); out.write("NETSCAPE2.0".toByteArray()); out.write(byteArrayOf(3, 1, 0, 0, 0)) }
    }
    private fun short(v: Int) { out.write(v and 255); out.write(v shr 8 and 255) }

    fun frame(px: IntArray, ms: Int) {
        val old = last; val use = BooleanArray(px.size) { old == null || far(px[it], old[it]) }
        val pal = palette(px, use); val map = ShortArray(32768) { -1 }; val idx = ByteArray(px.size); val shown = old?.copyOf() ?: IntArray(px.size)
        for (y in 0 until h) for (x in 0 until w) {
            val i = y * w + x
            if (!use[i]) { idx[i] = 255.toByte(); continue }
            val d = BAYER[(y and 3) * 4 + (x and 3)]; val c = px[i]
            val r = ((c shr 16 and 255) + d).coerceIn(0, 255); val g = ((c shr 8 and 255) + d).coerceIn(0, 255); val b = ((c and 255) + d).coerceIn(0, 255)
            val k = (r shr 3 shl 10) or (g shr 3 shl 5) or (b shr 3)
            var n = map[k].toInt(); if (n < 0) { n = nearest(pal, r, g, b); map[k] = n.toShort() }
            idx[i] = n.toByte(); shown[i] = px[i]
        }
        last = shown
        out.write(byteArrayOf(0x21, 0xF9.toByte(), 4, (1 shl 2 or 1).toByte())); short(maxOf(2, (ms + 5) / 10)); out.write(255); out.write(0)
        out.write(0x2C); short(0); short(0); short(w); short(h); out.write(0x87)
        for (i in 0 until 256) { val c = pal.getOrElse(i) { 0 }; out.write(c shr 16 and 255); out.write(c shr 8 and 255); out.write(c and 255) }
        lzw(idx)
    }

    fun close() { out.write(0x3B); out.flush() }

    private fun far(a: Int, b: Int): Boolean { val r = (a shr 16 and 255) - (b shr 16 and 255); val g = (a shr 8 and 255) - (b shr 8 and 255); val l = (a and 255) - (b and 255); return r * r + g * g + l * l > 90 }
    private fun nearest(p: IntArray, r: Int, g: Int, b: Int): Int { var best = 0; var bd = Int.MAX_VALUE; for (i in p.indices) { val c = p[i]; val x = (c shr 16 and 255) - r; val y = (c shr 8 and 255) - g; val z = (c and 255) - b; val d = 2 * x * x + 4 * y * y + 3 * z * z; if (d < bd) { bd = d; best = i } }; return best }

    private class Box(val c: IntArray, val from: Int, val to: Int, count: IntArray) {
        var n = 0L; var axis = 0; var range = 0
        init { val lo = intArrayOf(31, 31, 31); val hi = intArrayOf(0, 0, 0); for (i in from until to) { n += count[c[i]]; for (a in 0..2) { val v = c[i] shr (10 - 5 * a) and 31; if (v < lo[a]) lo[a] = v; if (v > hi[a]) hi[a] = v } }; for (a in 0..2) if (hi[a] - lo[a] > range) { range = hi[a] - lo[a]; axis = a } }
    }

    private fun palette(px: IntArray, use: BooleanArray): IntArray {
        val count = IntArray(32768); val sr = LongArray(32768); val sg = LongArray(32768); val sb = LongArray(32768)
        for (i in px.indices) if (use[i]) { val c = px[i]; val r = c shr 16 and 255; val g = c shr 8 and 255; val b = c and 255; val k = (r shr 3 shl 10) or (g shr 3 shl 5) or (b shr 3); count[k]++; sr[k] += r.toLong(); sg[k] += g.toLong(); sb[k] += b.toLong() }
        val cols = (0 until 32768).filter { count[it] > 0 }.toIntArray(); if (cols.isEmpty()) return intArrayOf(0)
        val boxes = ArrayList<Box>(); boxes += Box(cols, 0, cols.size, count)
        while (boxes.size < 255) {
            val b = boxes.filter { it.to - it.from > 1 && it.range > 0 }.maxByOrNull { it.range * Math.sqrt(it.n.toDouble()) } ?: break
            val part = cols.copyOfRange(b.from, b.to).sortedBy { it shr (10 - 5 * b.axis) and 31 }; part.forEachIndexed { i, v -> cols[b.from + i] = v }
            var acc = 0L; var cut = b.from; while (cut < b.to - 1) { acc += count[cols[cut]]; cut++; if (acc * 2 >= b.n) break }
            boxes -= b; boxes += Box(cols, b.from, cut, count); boxes += Box(cols, cut, b.to, count)
        }
        return IntArray(boxes.size) { n -> val b = boxes[n]; var r = 0L; var g = 0L; var l = 0L; for (i in b.from until b.to) { val k = cols[i]; r += sr[k]; g += sg[k]; l += sb[k] }; ((r / b.n).toInt() shl 16) or ((g / b.n).toInt() shl 8) or (l / b.n).toInt() }
    }

    private fun lzw(data: ByteArray) {
        out.write(8); val clear = 256; val end = 257; var bits = 9; var next = 258
        val keys = IntArray(1 shl 14) { -1 }; val vals = IntArray(1 shl 14); val block = ByteArray(255); var bn = 0; var acc = 0; var an = 0
        fun byte(b: Int) { block[bn++] = b.toByte(); if (bn == 255) { out.write(255); out.write(block, 0, 255); bn = 0 } }
        fun code(c: Int) { acc = acc or (c shl an); an += bits; while (an >= 8) { byte(acc and 255); acc = acc ushr 8; an -= 8 } }
        code(clear); var cur = data[0].toInt() and 255
        for (i in 1 until data.size) {
            val c = data[i].toInt() and 255; val key = (cur shl 8) or c; var s = (key * -0x61c88647 ushr 18) and 0x3FFF
            while (keys[s] != -1 && keys[s] != key) s = (s + 1) and 0x3FFF
            if (keys[s] == key) { cur = vals[s]; continue }
            code(cur)
            if (next < 4096) { keys[s] = key; vals[s] = next; if (next == (1 shl bits) && bits < 12) bits++; next++ }
            else { code(clear); keys.fill(-1); bits = 9; next = 258 }
            cur = c
        }
        code(cur); code(end); if (an > 0) byte(acc and 255)
        if (bn > 0) { out.write(bn); out.write(block, 0, bn) }; out.write(0)
    }

    companion object { private val BAYER = intArrayOf(-7, 1, -5, 3, 5, -3, 7, -1, -4, 4, -6, 2, 8, 0, 6, -2) }
}
