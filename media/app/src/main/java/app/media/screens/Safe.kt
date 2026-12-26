package app.media.screens

import android.app.Activity
import android.hardware.biometrics.BiometricManager
import android.hardware.biometrics.BiometricPrompt
import android.os.CancellationSignal
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.grid.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import app.media.LocalNav
import app.media.Screen
import app.media.data.*
import app.media.engine.*
import app.media.ui.*
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import javax.crypto.Cipher

fun canFinger(a: Activity) = a.getSystemService(BiometricManager::class.java)?.canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_STRONG) == BiometricManager.BIOMETRIC_SUCCESS
fun finger(a: Activity, title: String, c: Cipher, fail: (String?) -> Unit, ok: (Cipher) -> Unit) = BiometricPrompt.Builder(a).setTitle(title).setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_STRONG).setNegativeButton("Use password", a.mainExecutor) { _, _ -> fail(null) }.build()
    .authenticate(BiometricPrompt.CryptoObject(c), CancellationSignal(), a.mainExecutor, object : BiometricPrompt.AuthenticationCallback() { override fun onAuthenticationSucceeded(r: BiometricPrompt.AuthenticationResult) { r.cryptoObject?.cipher?.let(ok) }; override fun onAuthenticationError(code: Int, s: CharSequence?) = fail(if (code == BiometricPrompt.BIOMETRIC_ERROR_USER_CANCELED || code == BiometricPrompt.BIOMETRIC_ERROR_CANCELED) null else s?.toString()) })

@Composable
private fun NewVault(done: () -> Unit) {
    var a by remember { mutableStateOf("") }; var b by remember { mutableStateOf("") }; var hint by remember { mutableStateOf("") }; var sure by remember { mutableStateOf(false) }; var busy by remember { mutableStateOf(false) }; var err by remember { mutableStateOf<String?>(null) }; val scope = rememberCoroutineScope()
    Txt("Make a locked folder", style = Type.title); Spacer(Modifier.height(8.dp)); Txt("Files you put here are encrypted and leave the gallery and every other app. They open only with your password.", color = Ark.inkSoft); Spacer(Modifier.height(24.dp))
    Field(a, "Password, at least 6 characters", password = true, next = true) { a = it }; Spacer(Modifier.height(16.dp)); Field(b, "Same password again", password = true, next = true) { b = it }; Spacer(Modifier.height(16.dp)); Field(hint, "Hint, if you want one. Anyone holding the phone can read it") { hint = it }; Spacer(Modifier.height(16.dp))
    Switch("I understand", sure, "A forgotten password cannot be reset by anyone. Uninstalling Media deletes the vault, so save a backup now and then.") { sure = it }
    val bad = when { a.length < 6 -> null; b.isNotEmpty() && a != b -> "The passwords are not the same"; hint.isNotBlank() && hint.contains(a, true) -> "The hint must not hold the password"; else -> null }; (bad ?: err)?.let { Txt(it, style = Type.small, color = Ark.danger) }; Spacer(Modifier.height(24.dp))
    if (busy) Bar(null) else Pill("Create vault", Modifier.fillMaxWidth(), enabled = a.length >= 6 && a == b && sure && bad == null) { busy = true; scope.launch { runCatching { Vault.create(a, hint.trim()) }.onSuccess { done() }.onFailure { err = Jobs.explain(it) }; busy = false } }
}

private object Tries { var n = 0; var until by mutableLongStateOf(0L) }

@Composable
private fun Unlock(auto: Boolean, done: () -> Unit) {
    val act = LocalContext.current as Activity; val scope = rememberCoroutineScope(); var p by remember { mutableStateOf("") }; var busy by remember { mutableStateOf(false) }; var err by remember { mutableStateOf<String?>(null) }; var now by remember { mutableLongStateOf(System.currentTimeMillis()) }
    LaunchedEffect(Tries.until) { while (System.currentTimeMillis() < Tries.until) { now = System.currentTimeMillis(); delay(250) }; now = System.currentTimeMillis() }; val wait = (Tries.until - now + 999) / 1000
    fun touch() { if (!canFinger(act)) return; val c = Vault.openCipher(); if (c == null) { err = "The fingerprints on this phone have changed. Use your password, then turn fingerprint on again."; return }; finger(act, "Open the vault", c, { err = it }) { x -> scope.launch { runCatching { Vault.unlock(x) }.onSuccess { done() }.onFailure { err = Jobs.explain(it) } } } }
    LaunchedEffect(Unit) { if (auto && Vault.hasFingerprint) touch() }
    fun go() { busy = true; err = null; scope.launch { val ok = runCatching { Vault.unlock(p) }.getOrElse { err = Jobs.explain(it); false }; busy = false; if (ok) { Tries.n = 0; done() } else if (err == null) { err = "Wrong password"; p = ""; if (++Tries.n >= 5) Tries.until = System.currentTimeMillis() + minOf(300_000L, 10_000L shl minOf(5, Tries.n - 5)) } } }
    Txt("The vault is locked", style = Type.title); Spacer(Modifier.height(24.dp)); Field(p, "Password", password = true, enter = { if (p.isNotEmpty() && wait <= 0 && !busy) go() }) { p = it }; Spacer(Modifier.height(8.dp))
    if (wait > 0) Txt("Too many tries. Wait $wait s.", style = Type.small, color = Ark.danger) else err?.let { Txt(it, style = Type.small, color = Ark.danger) }; if (err != null && Vault.hint.isNotEmpty()) Txt("Hint: ${Vault.hint}", style = Type.small, color = Ark.inkSoft)
    Spacer(Modifier.height(24.dp)); if (busy) Bar(null) else Pill("Open", Modifier.fillMaxWidth(), enabled = p.isNotEmpty() && wait <= 0) { go() }; if (Vault.hasFingerprint && canFinger(act)) { Spacer(Modifier.height(8.dp)); PillOutline("Use fingerprint", Modifier.fillMaxWidth()) { touch() } }
}

/** Moves files into the vault, creating or opening it first when needed. */
@Composable
fun ToVault(items: List<Item>, onClose: () -> Unit, onDone: () -> Unit) {
    if (!Vault.exists || !Vault.open) { Sheet(null, onClose) { if (!Vault.exists) NewVault {} else Unlock(true) {} }; return }
    Confirm("Move ${if (items.size == 1) "this file" else "${items.size} files"} to the vault?", "The files are encrypted and checked, and then the originals are deleted for good. Copies in cloud backups, if you use any, are not touched.", "Move to vault", onClose = onClose) { Jobs.run("Moving to the vault") { j -> Vault.add(items, j); emptyList() }; onDone() }
}

@Composable
fun VaultScreen() {
    val nav = LocalNav.current; val act = LocalContext.current as Activity; val scope = rememberCoroutineScope()
    if (!Vault.open) { Column(Modifier.fillMaxSize()) { TopBar("Vault"); Hair(); Column(Modifier.imePadding().verticalScroll(rememberScrollState()).padding(24.dp)) { if (!Vault.exists) NewVault {} else Unlock(true) {} } }; return }
    val l = Vault.items; val sel = remember { Selection() }; var menu by remember { mutableStateOf(false) }; var ask by remember { mutableStateOf("") }; var msg by remember { mutableStateOf<String?>(null) }; BackHandler(sel.on) { sel.clear() }
    fun add() = nav.go(Screen.Pick("Pick what to lock away", Kind.entries.toSet(), true) { x -> Jobs.run("Moving to the vault") { j -> Vault.add(x, j); emptyList() } })
    fun addPics() = nav.go(Screen.Pick("Pick what to lock away", setOf(Kind.IMAGE, Kind.VIDEO), true) { x -> Jobs.run("Moving to the vault") { j -> Vault.add(x, j); emptyList() } })
    Column(Modifier.fillMaxSize()) {
        if (sel.on) SelectionTop(sel) else TopBar("Vault") { IconBtn(Ic.plus, "Add files") { ask = "add" }; IconBtn(Ic.more, "Vault settings") { menu = true }; IconBtn(Ic.lock, "Lock now") { Vault.lock() } }; Hair()
        Box(Modifier.weight(1f)) {
            if (l.isEmpty()) Empty("The vault is empty", "Add photos, videos or documents. They disappear from the gallery and from every other app.") { Pill("Add photos and videos", Modifier.fillMaxWidth()) { addPics() }; Spacer(Modifier.height(8.dp)); PillOutline("Add other files", Modifier.fillMaxWidth()) { add() } }
            else { val pics = l.filter { it.visual }; val rest = l.filter { !it.visual }; PhotoGrid(pics, sel, dated = false, header = if (rest.isEmpty()) null else ({ Column { rest.forEach { i -> FileRow(i, sel.has(i), { sel.toggle(i) }) { if (sel.on) sel.toggle(i) else nav.open(i) } }; Spacer(Modifier.height(16.dp)) } })) { nav.open(it, pics) } }
            if (sel.on) Row(Modifier.align(Alignment.BottomCenter).fillMaxWidth().background(Ark.bg).padding(16.dp), Arrangement.spacedBy(12.dp)) { Pill("Take out", Modifier.weight(1f)) { val s = sel.list; sel.clear(); Jobs.run("Taking out of the vault") { j -> Vault.takeOut(s, j) } }; PillOutline("Delete", Modifier.weight(1f)) { ask = "delete" } }
        }
    }
    if (menu) Sheet("Vault", { menu = false }) {
        if (canFinger(act)) Switch("Open with fingerprint", Vault.hasFingerprint, "The password keeps working too") { on -> if (!on) Vault.forgetFingerprint() else runCatching { finger(act, "Turn on fingerprint", Vault.enrolCipher(), { it?.let { m -> msg = m } }) { c -> runCatching { Vault.enrol(c) }.onFailure { msg = Jobs.explain(it) } } }.onFailure { msg = Jobs.explain(it) } }
        Row2(Ic.archive, "Save a backup", "One encrypted file in Documents. Copy it to a computer") { menu = false; Jobs.run("Backing up the vault") { Vault.backup(it) } }
        Row2(Ic.convert, "Bring in a backup", "Needs the password it was made with") { ask = "restore" }; Row2(Ic.key, "Change password") { ask = "change" }
        Txt("${l.size} files, ${l.sumOf { it.size }.asSize()}. The vault locks itself when you leave the app.", Modifier.padding(top = 16.dp), style = Type.small, color = Ark.inkSoft)
    }
    when (ask) {
        "add" -> Sheet("Add to the vault", { ask = "" }) { Row2(Ic.photo, "Photos and videos") { ask = ""; addPics() }; Row2(Ic.file, "Any file") { ask = ""; add() } }
        "delete" -> Confirm("Delete ${sel.map.size} for good?", "Files in the vault do not go to the trash. This cannot be undone.", "Delete for good", true, { ask = "" }) { val s = sel.list; sel.clear(); scope.launch { Vault.delete(s) } }
        "restore" -> { val all by Library.items.collectAsState(); val f = all.orEmpty().firstOrNull { it.name.endsWith(".arkvault") } ?: remember { java.io.File(android.os.Environment.getExternalStoragePublicDirectory(android.os.Environment.DIRECTORY_DOCUMENTS), "Media").listFiles()?.filter { it.name.endsWith(".arkvault") }?.maxByOrNull { it.lastModified() }?.let { itemOf(it) } ?: java.io.File(Library.root, "Download").listFiles()?.filter { it.name.endsWith(".arkvault") }?.maxByOrNull { it.lastModified() }?.let { itemOf(it) } }
            if (f == null) Confirm("No backup found", "Put the .arkvault file in Documents/Media or in Download, then try again.", "OK", onClose = { ask = "" }) {} else Ask("Bring in ${f.name}?", "Password for the backup", action = "Bring in", password = true, body = "Files that are already here are skipped.", onClose = { ask = "" }) { p -> menu = false; Jobs.run("Bringing in the backup") { j -> Vault.restore(f.file, p, j); emptyList() } } }
        "change" -> Sheet("Change password", { ask = "" }) { var o by remember { mutableStateOf("") }; var n by remember { mutableStateOf("") }; var n2 by remember { mutableStateOf("") }; var h by remember { mutableStateOf(Vault.hint) }; var e by remember { mutableStateOf<String?>(null) }; var busy by remember { mutableStateOf(false) }
            Field(o, "Current password", password = true, next = true) { o = it }; Spacer(Modifier.height(16.dp)); Field(n, "New password, at least 6 characters", password = true, next = true) { n = it }; Spacer(Modifier.height(16.dp)); Field(n2, "New password again", password = true, next = true) { n2 = it }; Spacer(Modifier.height(16.dp)); Field(h, "Hint") { h = it }; e?.let { Txt(it, color = Ark.danger) }; Spacer(Modifier.height(24.dp))
            if (busy) Bar(null) else Pill("Change", Modifier.fillMaxWidth(), enabled = n.length >= 6 && n == n2 && o.isNotEmpty()) { busy = true; scope.launch { val ok = runCatching { Vault.changePassword(o, n, h.trim()) }.getOrDefault(false); busy = false; if (ok) { ask = ""; msg = "The password is changed. Old backups still open with the old password." } else e = "The current password is wrong" } } }
    }
    msg?.let { Confirm("Vault", it, "OK", onClose = { msg = null }) {} }
}
