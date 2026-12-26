package app.media.data

import android.content.Context
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import app.media.App

object Prefs {
    val sp by lazy { App.ctx.getSharedPreferences("media", Context.MODE_PRIVATE) }
    private var col by mutableStateOf(0)
    var columns: Int
        get() = (if (col == 0) sp.getInt("columns", 3).also { col = it } else col)
        set(v) { col = v.coerceIn(2, 6); sp.edit().putInt("columns", col).apply() }
    fun limit(id: String): Long? = sp.getLong("limit_$id", 0).takeIf { it > 0 }
    fun setLimit(id: String, v: Long?) = sp.edit().apply { if (v == null) remove("limit_$id") else putLong("limit_$id", v) }.apply()
    var stripLocation: Boolean
        get() = sp.getBoolean("strip_location", true)
        set(v) = sp.edit().putBoolean("strip_location", v).apply()
    var advanced: Boolean
        get() = sp.getBoolean("advanced", false)
        set(v) = sp.edit().putBoolean("advanced", v).apply()
    var lastPlatform: String?
        get() = sp.getString("last_platform", null)
        set(v) = sp.edit().putString("last_platform", v).apply()
}
