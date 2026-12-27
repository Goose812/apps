package app.remote.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import app.remote.*
import app.remote.ui.*

@Composable
fun AboutScreen() {
    val main = LocalMain.current; var licences by remember { mutableStateOf(false) }
    Column(Modifier.fillMaxSize()) {
        TopBar(tr("About Remote", "Om Remote"), main::back)
        Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = 24.dp)) {
            Spacer(Modifier.height(8.dp)); Choice(tr("Language", "Språk"), listOf(false to "English", true to "Svenska"), Prefs.swedish) { Prefs.swedish = it }
            Spacer(Modifier.height(32.dp)); Txt("Version ${BuildConfig.VERSION_NAME}", style = Type.digits, color = Ark.muted); Spacer(Modifier.height(12.dp))
            Txt(tr("Remote has no account, no ads and no internet access. Nothing leaves the phone. Look at the store page for new versions.", "Remote har inget konto, ingen reklam och ingen internetåtkomst. Inget lämnar telefonen. Titta på butikssidan efter nya versioner."))
            Spacer(Modifier.height(32.dp)); Txt(tr("Where the codes come from", "Var koderna kommer ifrån"), style = Type.title); Spacer(Modifier.height(8.dp))
            Txt(tr("People have recorded their own remotes and shared the codes freely:", "Folk har spelat in sina egna fjärrkontroller och delat koderna fritt:"), color = Ark.muted); Spacer(Modifier.height(8.dp))
            for ((n, l) in listOf("Flipper-IRDB" to "CC0 1.0", "SmartIR, © 2019 Vassilis Panos, 2024 Li Tin O've Weedle" to "MIT", "infrared-protocols, © 2026 Home Assistant Team" to "MIT")) { Hair(); Column(Modifier.padding(vertical = 12.dp)) { Txt(n); Txt(l, style = Type.digits, color = Ark.muted) } }
            Hair(); Spacer(Modifier.height(8.dp))
            LinkBtn(tr("Show the licences", "Visa licenserna")) { licences = !licences }
            if (licences) Txt(remember { listOf("MIT.txt", "OFL-inter.txt", "OFL-spacegrotesk.txt", "OFL-dmmono.txt").joinToString("\n\n") { f -> main.assets.open("licences/$f").bufferedReader().readText() } }, style = Type.micro, color = Ark.muted)
            Spacer(Modifier.height(32.dp))
        }
    }
}
