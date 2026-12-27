package app.remote

import android.app.Application
import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue

class App : Application() {
    override fun onCreate() { super.onCreate(); ctx = this }
    companion object { lateinit var ctx: Context private set }
}

object Prefs {
    val sp by lazy { App.ctx.getSharedPreferences("remote", Context.MODE_PRIVATE) }
    private var sv by mutableStateOf(sp.getBoolean("swedish", false))
    var swedish: Boolean
        get() = sv
        set(v) { sv = v; sp.edit().putBoolean("swedish", v).apply() }
}

/** Every text stands where it is used, in English and Swedish. English is what the app starts with. */
fun tr(en: String, sv: String) = if (Prefs.swedish) sv else en
