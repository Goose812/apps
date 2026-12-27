package app.remote

import android.content.Intent
import app.remote.ir.*

/** Only in the debug build: opens a given screen as if the phone had a transmitter, so try.sh can take pictures in an emulator. */
object Demo {
    var tag = false; private set
    fun start(a: MainActivity, i: Intent) {
        val show = i.getStringExtra("show") ?: return
        Ir.pretend = true; Prefs.swedish = i.getBooleanExtra("sv", false); tag = show == "tag"
        val sony = Remotes.codes.first { it.kind == Kind.TV && it.brand == "Sony" }
        if (show != "empty") Remotes.save(Remote("demo", "Sony", tr("Living room", "Vardagsrum"), Kind.TV, "Sony", sony.keys))
        val lamp = show.removePrefix("lamp").takeIf { show.startsWith("lamp") && it.isNotEmpty() }?.let { n -> Remotes.codes.first { it.kind == Kind.LIGHT && it.brand == n } }
        if (lamp != null) Remotes.save(Remote("lamp", tr("LED strip", "LED-slinga"), tr("Bedroom", "Sovrum"), Kind.LIGHT, lamp.brand, lamp.keys))
        a.home(if (lamp != null) Screen.Use("lamp") else when (show) {
            "brands" -> Screen.Brands; "try" -> Screen.Try(Kind.TV, "Samsung"); "all" -> Screen.Try(Kind.TV, null); "use" -> Screen.Use("demo"); "alllamps" -> Screen.Try(Kind.LIGHT, null)
            "write" -> Screen.Write; "about" -> Screen.About; else -> if (app.remote.phone.parts.any { it.id == show }) Screen.PartInfo(show) else null
        })
        a.tab = when (show) { "tag", "tags" -> Tab.TAGS; "phone" -> Tab.PHONE; else -> Tab.REMOTES }
    }
}
