package app.remote.ir

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import app.remote.App
import app.remote.Prefs
import org.json.JSONArray
import org.json.JSONObject

/** A saved remote. It keeps its own copy of the codes, so a new version of the collection can't change a remote that works. */
data class Remote(val id: String, val name: String, val room: String, val kind: Kind, val brand: String, val keys: Map<String, String>)

object Remotes {
    /** The packed collection, read the first time it is needed. */
    val codes by lazy { App.ctx.assets.open("codes.txt").bufferedReader().useLines { readCodes(it) } }

    var all by mutableStateOf(read()); private set

    fun save(r: Remote) = write(if (all.any { it.id == r.id }) all.map { if (it.id == r.id) r else it } else all + r)
    fun delete(id: String) = write(all.filter { it.id != id })
    fun get(id: String) = all.firstOrNull { it.id == id }

    private fun write(l: List<Remote>) {
        all = l
        Prefs.sp.edit().putString("remotes", JSONArray(l.map { r ->
            JSONObject().put("id", r.id).put("name", r.name).put("room", r.room).put("kind", r.kind.name).put("brand", r.brand).put("keys", JSONObject(r.keys))
        }).toString()).apply()
    }

    private fun read(): List<Remote> = runCatching {
        val a = JSONArray(Prefs.sp.getString("remotes", "[]"))
        List(a.length()) { i -> a.getJSONObject(i).run {
            val k = getJSONObject("keys")
            Remote(getString("id"), getString("name"), getString("room"), Kind.valueOf(getString("kind")), getString("brand"), k.keys().asSequence().associateWith { k.getString(it) })
        } }
    }.getOrDefault(emptyList())
}
