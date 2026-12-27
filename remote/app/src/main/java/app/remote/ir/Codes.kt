package app.remote.ir

enum class Kind { TV, AMP, PROJECTOR }

/** The buttons of one remote from the packed collection: button name to code. A name that starts with x is shown as it is, "xHDMI 1". */
class CodeSet(val kind: Kind, val brand: String, val models: String, val keys: Map<String, String>) {
    /** What to try first: something you notice at once. */
    val probe get() = listOf("power", "power_off", "mute", "vol_up").first { it in keys }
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
    return sets.groupBy { it.keys[it.probe] }.values.sortedByDescending { g -> g.distinctBy { it.brand }.size }.map { g -> g.maxBy { it.keys.size } }
}
