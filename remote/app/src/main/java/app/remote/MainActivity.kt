package app.remote

import android.nfc.NfcAdapter
import android.nfc.Tag
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.core.view.WindowCompat
import app.remote.ir.*
import app.remote.screens.*
import app.remote.ui.*

enum class Tab { REMOTES, TAGS, PHONE }

sealed interface Screen {
    data object Home : Screen
    /** Pick what it is and the brand. */
    data object Brands : Screen
    /** Try codes one at a time. [brand] null: every brand. [replace]: a saved remote that gets new codes. */
    data class Try(val kind: Kind, val brand: String?, val replace: String? = null) : Screen
    data class Use(val id: String) : Screen
    data class PartInfo(val id: String) : Screen
    data object Write : Screen
    data object About : Screen
}

class MainActivity : ComponentActivity() {
    private var resumed = false
    private var onTag: ((Tag) -> Unit)? = null
    /** Goes up each time the app comes back, so that screens look again at what is switched on. */
    var returns by mutableIntStateOf(0); private set
    val stack = mutableStateListOf<Screen>(Screen.Home)
    var tab by mutableStateOf(if (Remotes.all.isEmpty()) Tab.PHONE else Tab.REMOTES)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState); enableEdgeToEdge()
        if (BuildConfig.DEBUG) Demo.start(this, intent)
        setContent { ArkTheme { CompositionLocalProvider(LocalMain provides this) { Root() } } }
    }
    override fun onNewIntent(intent: android.content.Intent) { super.onNewIntent(intent); if (BuildConfig.DEBUG) Demo.start(this, intent) }
    override fun onResume() { super.onResume(); resumed = true; returns++; listen() }
    override fun onPause() { super.onPause(); resumed = false; listen() }

    fun go(s: Screen) { stack.add(s) }
    fun back() { if (stack.size > 1) stack.removeAt(stack.lastIndex) }
    /** Leaves the search for a code and opens the remote it ended in. */
    fun home(open: Screen? = null) { stack.clear(); stack.add(Screen.Home); if (open != null) stack.add(open) }

    /** While [f] is set, tags held to the phone come here and not to Android's own window. */
    fun tags(f: ((Tag) -> Unit)?) { onTag = f; listen() }
    private fun listen() {
        val nfc = NfcAdapter.getDefaultAdapter(this) ?: return
        runCatching {
            if (resumed && onTag != null && nfc.isEnabled) nfc.enableReaderMode(this, { t -> onTag?.invoke(t) }, NfcAdapter.FLAG_READER_NFC_A or NfcAdapter.FLAG_READER_NFC_B or NfcAdapter.FLAG_READER_NFC_F or NfcAdapter.FLAG_READER_NFC_V, null)
            else nfc.disableReaderMode(this)
        }
    }

    @Composable
    private fun Root() {
        val dark = isSystemInDarkTheme()
        LaunchedEffect(dark) { WindowCompat.getInsetsController(window, window.decorView).apply { isAppearanceLightStatusBars = !dark; isAppearanceLightNavigationBars = !dark } }
        BackHandler(stack.size > 1) { back() }
        AnimatedContent(stack.last(), Modifier.fillMaxSize().background(Ark.bg), transitionSpec = { fadeIn(tween(140)) togetherWith fadeOut(tween(90)) }, label = "nav") { s ->
            Box(Modifier.fillMaxSize().systemBarsPadding().displayCutoutPadding().imePadding()) {
                when (s) {
                    Screen.Home -> Home(); Screen.Brands -> BrandsScreen(); is Screen.Try -> TryScreen(s); is Screen.Use -> UseScreen(s.id)
                    is Screen.PartInfo -> PartScreen(s.id); Screen.Write -> WriteScreen(); Screen.About -> AboutScreen()
                }
            }
        }
    }

    @Composable
    private fun Home() = Column(Modifier.fillMaxSize()) {
        Box(Modifier.weight(1f)) { when (tab) { Tab.REMOTES -> RemotesTab(); Tab.TAGS -> TagsTab(); Tab.PHONE -> PhoneTab() } }
        Hair()
        Row(Modifier.fillMaxWidth()) {
            for ((t, icon, name) in listOf(Triple(Tab.REMOTES, Ic.remote, tr("Remotes", "Fjärrkontroller")), Triple(Tab.TAGS, Ic.tag, tr("NFC tags", "NFC-taggar")), Triple(Tab.PHONE, Ic.phone, tr("My phone", "Min telefon")))) {
                val on = t == tab
                Column(Modifier.weight(1f).clickable(role = Role.Tab) { tab = t }.semantics { selected = on }.padding(bottom = 8.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                    Box(Modifier.width(56.dp).height(2.dp).background(if (on) Ark.accent else Ark.bg)); Spacer(Modifier.height(8.dp))
                    Icn(icon, null, tint = if (on) Ark.text else Ark.muted); Spacer(Modifier.height(2.dp))
                    Txt(name, style = Type.micro, color = if (on) Ark.text else Ark.muted, maxLines = 1)
                }
            }
        }
    }
}

val LocalMain = staticCompositionLocalOf<MainActivity> { error("no activity") }
