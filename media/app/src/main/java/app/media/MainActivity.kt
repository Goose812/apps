package app.media

import android.Manifest
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.OpenableColumns
import android.provider.Settings
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveableStateHolder
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.unit.dp
import androidx.lifecycle.lifecycleScope
import app.media.data.*
import app.media.engine.Vault
import app.media.screens.*
import app.media.ui.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.File

class MainActivity : ComponentActivity() {
    private val nav = Nav()
    private val askNotify = registerForActivityResult(ActivityResultContracts.RequestPermission()) {}

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState); enableEdgeToEdge()
        setContent { ArkTheme { CompositionLocalProvider(LocalNav provides nav) { Root() } } }
        if (savedInstanceState == null) take(intent)
    }
    override fun onNewIntent(intent: Intent) { super.onNewIntent(intent); setIntent(intent); take(intent) }
    override fun onResume() { super.onResume(); Library.refresh() }
    override fun onStop() { super.onStop(); if (!isChangingConfigurations) { Vault.lock(); nav.stack.removeAll { e -> val s = e.screen; (s as? Screen.View)?.items?.any { i -> i.vaultId != null } == true || (s as? Screen.ReadPdf)?.item?.vaultId != null || (s as? Screen.Doc)?.item?.vaultId != null || (s as? Screen.Listen)?.item?.vaultId != null }; if (nav.stack.isEmpty()) nav.stack.add(Entry(Screen.Home)) } }

    fun askForFiles() = startActivity(Intent(Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION, Uri.parse("package:$packageName")))
    fun askForNotifications() { if (Build.VERSION.SDK_INT >= 33) askNotify.launch(Manifest.permission.POST_NOTIFICATIONS) }

    /** Files sent or opened from other apps are copied in, because Android only lends them for a moment. */
    private fun take(i: Intent) {
        @Suppress("DEPRECATION") val uris = when (i.action) {
            Intent.ACTION_VIEW -> listOfNotNull(i.data); Intent.ACTION_SEND -> listOfNotNull(i.getParcelableExtra<Uri>(Intent.EXTRA_STREAM)); Intent.ACTION_SEND_MULTIPLE -> i.getParcelableArrayListExtra<Uri>(Intent.EXTRA_STREAM).orEmpty(); else -> return }
        if (uris.isEmpty()) return
        lifecycleScope.launch {
            val items = withContext(Dispatchers.IO) { uris.mapNotNull { u -> runCatching {
                if (u.scheme == "file") { val f = File(u.path!!); if (f.canonicalPath.startsWith(dataDir.canonicalPath)) return@runCatching null; return@runCatching itemOf(f) }
                var name = contentResolver.query(u, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { if (it.moveToFirst()) it.getString(0) else null } ?: "file"
                if ('.' !in name) android.webkit.MimeTypeMap.getSingleton().getExtensionFromMimeType(contentResolver.getType(u) ?: i.type)?.let { name += ".$it" }
                val f = File(cacheDir, "incoming/${System.nanoTime()}").apply { mkdirs() }.let { File(it, Library.safeName(name)) }
                contentResolver.openInputStream(u)!!.use { s -> f.outputStream().use { s.copyTo(it) } }; itemOf(f)
            }.getOrNull() } }
            if (items.isEmpty()) return@launch
            if (i.action == Intent.ACTION_VIEW) nav.open(items[0]) else nav.go(Screen.Share(items))
        }
    }

    @Composable
    private fun Root() {
        val access by Library.hasAccess.collectAsState(); val s = nav.top
        BackHandler(nav.stack.size > 1) { nav.back() }
        val secret = s is Screen.Home && HomeState.tab == HomeTab.VAULT || (s as? Screen.View)?.items?.firstOrNull()?.vaultId != null || (s as? Screen.ReadPdf)?.item?.vaultId != null || (s as? Screen.Doc)?.item?.vaultId != null || (s as? Screen.Listen)?.item?.vaultId != null
        LaunchedEffect(secret) { if (secret) window.addFlags(WindowManager.LayoutParams.FLAG_SECURE) else window.clearFlags(WindowManager.LayoutParams.FLAG_SECURE) }
        // A picker opens on top of the screen that asked for it, which stays alive so an editor keeps its unsaved work
        val base = nav.stack.last { !it.screen.isPicker }; val over = nav.stack.last().takeIf { it.screen.isPicker }
        val dark = s is Screen.View || s.isEditor
        val sys = androidx.compose.foundation.isSystemInDarkTheme()
        LaunchedEffect(dark, sys) { androidx.core.view.WindowCompat.getInsetsController(window, window.decorView).apply { isAppearanceLightStatusBars = !dark && !sys; isAppearanceLightNavigationBars = !dark && !sys } }
        ArkTheme(forceDark = dark || over != null && base.screen.isEditor) {
            Box(Modifier.fillMaxSize().background(Ark.bg)) {
                val holder = rememberSaveableStateHolder()
                if (!access && s is Screen.Home) Welcome() else {
                    val ids = nav.stack.map { it.id }; val known = remember { mutableSetOf<Int>() }
                    LaunchedEffect(ids) { (known - ids.toSet()).forEach { holder.removeState(it) }; known.retainAll(ids.toSet()); known += ids }
                    AnimatedContent(base, transitionSpec = { fadeIn(tween(160)) togetherWith fadeOut(tween(100)) }, contentKey = { it.id }, label = "nav") { e ->
                        holder.SaveableStateProvider(e.id) { CompositionLocalProvider(LocalEntry provides e.id) { Show(e.screen) } }
                    }
                }
                over?.let { e -> ArkTheme { Box(Modifier.fillMaxSize().background(Ark.bg).pointerInput(Unit) { awaitPointerEventScope { while (true) awaitPointerEvent().changes.forEach { it.consume() } } }) { holder.SaveableStateProvider(e.id) { CompositionLocalProvider(LocalEntry provides e.id) { Show(e.screen) } } } } }
                JobBar(Modifier.align(Alignment.BottomCenter))
            }
        }
    }

    @Composable
    private fun Welcome() = Column(Modifier.fillMaxSize().systemBarsPadding().padding(24.dp)) {
        Spacer(Modifier.weight(1f))
        Txt("Everything on your phone, in one place.", style = Type.display); Spacer(Modifier.height(16.dp))
        Txt("Photos, videos, PDFs and documents. View, edit, convert and shrink them. Nothing leaves this phone: Media has no internet access, no account and no ads.", color = Ark.inkSoft)
        Spacer(Modifier.height(32.dp)); Txt("Media needs access to your files to show them.", color = Ark.inkSoft); Spacer(Modifier.height(16.dp))
        Pill("Allow file access", Modifier.fillMaxWidth()) { askForFiles(); }
        Spacer(Modifier.weight(.35f))
    }

    @Composable
    private fun Show(s: Screen) = when (s) {
        Screen.Home -> Home(); is Screen.Folder -> FolderScreen(s.path); is Screen.View -> Viewer(s.items, s.start)
        is Screen.EditPhoto -> PhotoEditor(s.item); is Screen.EditVideo -> VideoEditor(s.item); Screen.ProjectList -> ProjectsScreen(); is Screen.EditProject -> ProjectEditor(s.id, s.add)
        is Screen.ReadPdf -> PdfReader(s.item); is Screen.MarkPdf -> PdfMarker(s.item); is Screen.ArrangePdf -> PdfArranger(s.items); is Screen.FormPdf -> PdfForm(s.item)
        is Screen.Doc -> DocScreen(s.item); is Screen.Listen -> AudioScreen(s.item); is Screen.Share -> ShareScreen(s.items); is Screen.Convert -> ConvertScreen(s.items)
        is Screen.Pick -> PickScreen(s); is Screen.PickFolder -> PickFolderScreen(s); Screen.Trash -> TrashScreen(); Screen.Settings -> SettingsScreen(); Screen.Search -> SearchScreen()
    }
}
