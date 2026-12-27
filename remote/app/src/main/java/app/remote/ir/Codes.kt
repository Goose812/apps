package app.remote.ir

enum class Kind { TV, AMP, PROJECTOR, LIGHT }

/** The buttons of one remote from the packed collection: button name to code. A name that starts with x is shown as it is, "xHDMI 1", and rgbFF2A1F is a colour.
 * A remote for LED lamps has no brand: there [brand] is its number of buttons. */
class CodeSet(val kind: Kind, val brand: String, val models: String, val keys: Map<String, String>) {
    /** What to try first: something you notice at once. */
    val probe get() = listOf("power", "power_off", "mute", "vol_up").first { it in keys }
    val signal get() = keys.getValue(probe)
}

/** Reads assets/codes.txt. */
fun readCodes(lines: Sequence<String>): List<CodeSet> {
    val out = mutableListOf<CodeSet>(); var keys = LinkedHashMap<String, String>()
    for (l in lines) when {
        l.startsWith("@") -> {
            val (kind, brand, models) = l.drop(1).split(';', limit = 3); keys = LinkedHashMap()
            out += CodeSet(Kind.valueOf(kind.uppercase()), brand, models, keys)
        }
        '=' in l && !l.startsWith("#") -> l.split('=', limit = 2).let { (k, c) -> keys[k] = c }
    }
    return out
}

/** The remotes to try for a brand, or for every brand: the same signal is only tried once, those used by most brands first. */
fun candidates(all: List<CodeSet>, kind: Kind, brand: String?): List<CodeSet> {
    val sets = all.filter { it.kind == kind }
    if (brand != null) return sets.filter { it.brand == brand }
    // The lamps are already in order, the most usual first
    if (kind == Kind.LIGHT) return sets.groupBy { it.signal }.values.map { g -> g.maxBy { it.keys.size } }
    return sets.groupBy { it.signal }.values.sortedByDescending { g -> g.distinctBy { it.brand }.size }.map { g -> g.maxBy { it.keys.size } }
}

/** Different remotes for lamps can switch off with the same signal. These are the ones that [set] may be. */
fun lookalikes(all: List<CodeSet>, set: CodeSet) = if (set.kind != Kind.LIGHT) listOf(set) else all.filter { it.kind == Kind.LIGHT && it.signal == set.signal }

/** The colour of a button, 0xFF2A1F, or null if it isn't one. */
fun rgb(key: String) = if (key.length == 9 && key.startsWith("rgb")) key.drop(3).toIntOrNull(16) else null

/** Hue in degrees, or -1 for the whites. */
fun hue(rgb: Int): Int {
    val r = rgb shr 16 and 255; val g = rgb shr 8 and 255; val b = rgb and 255; val most = maxOf(r, g, b); val d = most - minOf(r, g, b)
    if (d < most * .35) return -1
    val h = when (most) { r -> 60f * (g - b) / d; g -> 120 + 60f * (b - r) / d; else -> 240 + 60f * (r - g) / d }
    return Math.floorMod(h.toInt(), 360)
}

/** Like a rainbow, then the whites from warm to cold. */
fun rainbow(keys: Collection<String>) = keys.filter { rgb(it) != null }.sortedBy { k -> val c = rgb(k)!!; val h = hue(c); if (h < 0) 1000 + (c and 255) - (c shr 16 and 255) else h }
