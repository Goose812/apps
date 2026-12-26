package app.media.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import app.media.App
import app.media.LocalNav
import app.media.Nav
import app.media.Screen
import app.media.data.*
import app.media.engine.*
import app.media.ui.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.File
import java.time.Instant
import java.time.ZoneId
import java.util.zip.ZipEntry
import java.util.zip.ZipFile
import java.util.zip.ZipOutputStream

fun iconOf(i: Item): ImageVector = when (i.kind) { Kind.IMAGE -> Ic.photo; Kind.VIDEO -> Ic.video; Kind.AUDIO -> Ic.music; Kind.PDF -> Ic.pdf; Kind.OFFICE, Kind.TEXT -> Ic.doc; Kind.ARCHIVE -> Ic.archive; Kind.OTHER -> Ic.file }

@OptIn(ExperimentalFoundationApi::class)
@Composable
fun FileRow(i: Item, picked: Boolean, onLong: (() -> Unit)? = null, trailing: @Composable (() -> Unit)? = null, onClick: () -> Unit) =
    Row(Modifier.fillMaxWidth().background(if (picked) Ark.raised else Ark.bg).combinedClickable(onLongClick = onLong, onClick = onClick).padding(16.dp, 10.dp), verticalAlignment = Alignment.CenterVertically) {
        if (i.visual) Pic(i, Modifier.size(44.dp), px = 160) else Box(Modifier.size(44.dp).background(Ark.surface), Alignment.Center) { Icn(if (picked) Ic.check else iconOf(i), null) }
        Spacer(Modifier.width(16.dp)); Column(Modifier.weight(1f)) { Txt(i.name, maxLines = 1); Txt("${i.size.asSize()}  ${dayName(Instant.ofEpochMilli(i.date).atZone(ZoneId.systemDefault()).toLocalDate())}", style = Type.small, color = Ark.inkSoft) }
        if (trailing != null) trailing()
    }

private enum class Shelf(val label: String, val kinds: Set<Kind>) { BROWSE("Browse", emptySet()), PDF("PDF", setOf(Kind.PDF)), DOCS("Documents", setOf(Kind.OFFICE, Kind.TEXT)), AUDIO("Sound", setOf(Kind.AUDIO)), ZIP("Archives", setOf(Kind.ARCHIVE)) }

@Composable
fun FilesHome() {
    var shelf by rememberSaveable { mutableStateOf(Shelf.BROWSE) }; val sel = remember { Selection() }; val nav = LocalNav.current; BackHandler(sel.on) { sel.clear() }
    Column(Modifier.fillMaxSize()) {
        if (sel.on) SelectionTop(sel) else TopBar("Files") { IconBtn(Ic.search, "Search") { nav.go(Screen.Search) } }
        Tabs(Shelf.entries.map { it to it.label }, shelf) { shelf = it; sel.clear() }; Hair()
        Box(Modifier.weight(1f)) {
            if (shelf == Shelf.BROWSE) Browser(sel) else { val all by Library.items.collectAsState(); val l = remember(all, shelf) { all?.filter { it.kind in shelf.kinds } }
                if (l == null) Bar(null) else if (l.isEmpty()) Empty("Nothing here yet", "Files of this type on your phone show up here.") else key(shelf) { LazyColumn(contentPadding = PaddingValues(bottom = 96.dp)) { items(l, key = { it.path }) { i -> FileRow(i, sel.has(i), { sel.toggle(i) }) { if (sel.on) sel.toggle(i) else nav.open(i) } } } } }
            if (sel.on) SelectionBar(sel, Modifier.align(Alignment.BottomCenter))
        }
    }
}

private enum class Sort(val label: String) { NAME("Name"), DATE("Newest"), SIZE("Largest") }

@OptIn(ExperimentalFoundationApi::class)
@Composable
private fun Browser(sel: Selection) {
    val nav = LocalNav.current; var path by rememberSaveable { mutableStateOf(Library.root.path) }; val dir = File(path); var sort by rememberSaveable { mutableStateOf(Sort.NAME) }; var tick by remember { mutableIntStateOf(0) }; val lib by Library.items.collectAsState(); val scope = rememberCoroutineScope()
    var list by remember { mutableStateOf<List<File>?>(null) }; var menu by remember { mutableStateOf<File?>(null) }; var ask by remember { mutableStateOf("") }; var err by remember { mutableStateOf<String?>(null) }
    LaunchedEffect(path, sort, tick, lib) { list = withContext(Dispatchers.IO) { dir.listFiles().orEmpty().filter { !it.name.startsWith(".") }.sortedWith(compareBy<File> { !it.isDirectory }.then(when (sort) { Sort.NAME -> compareBy(String.CASE_INSENSITIVE_ORDER) { it.name }; Sort.DATE -> compareByDescending { it.lastModified() }; Sort.SIZE -> compareByDescending { if (it.isFile) it.length() else 0 } })) } }
    val home = path == Library.root.path; BackHandler(!home && !sel.on) { path = dir.parent!! }
    LazyColumn(contentPadding = PaddingValues(bottom = 96.dp)) {
        item { Row(Modifier.fillMaxWidth().padding(start = if (home) 16.dp else 4.dp, end = 8.dp), verticalAlignment = Alignment.CenterVertically) {
            if (!home) IconBtn(Ic.back, "Up one folder") { path = dir.parent!! }
            Txt(if (home) "This phone" else dir.path.removePrefix(Library.root.path + "/").replace("/", " / "), Modifier.weight(1f), style = Type.heading, maxLines = 1)
            LinkBtn(sort.label, Modifier.padding(horizontal = 8.dp)) { sort = Sort.entries[(sort.ordinal + 1) % 3] }; IconBtn(Ic.plus, "New folder") { ask = "new" }
        } }
        val l = list
        if (l != null && l.isEmpty()) item { Empty("This folder is empty", "Files you save here show up in this list.") }
        items(l.orEmpty(), key = { it.path }) { f ->
            if (f.isDirectory) Row(Modifier.fillMaxWidth().combinedClickable(onLongClick = { menu = f }) { path = f.path }.padding(16.dp, 10.dp), verticalAlignment = Alignment.CenterVertically) { Box(Modifier.size(44.dp).background(Ark.surface), Alignment.Center) { Icn(Ic.folder, null) }; Spacer(Modifier.width(16.dp)); Txt(f.name, Modifier.weight(1f), maxLines = 1); Icn(Ic.next, null, size = 18.dp, tint = Ark.inkFaint) }
            else { val i = remember(f, lib) { lib?.firstOrNull { it.path == f.path } ?: itemOf(f) }; FileRow(i, sel.has(i), { sel.toggle(i) }, { IconBtn(Ic.more, "More for ${f.name}", tint = Ark.inkSoft) { menu = f } }) { if (sel.on) sel.toggle(i) else nav.open(i, l!!.filter { it.isFile }.map { itemOf(it) }) } }
        }
    }
    menu?.let { f -> Sheet(f.name, { menu = null }) {
        if (f.isFile) { Row2(Ic.send, "Share") { menu = null; nav.go(Screen.Share(listOf(itemOf(f)))) }; Row2(Ic.convert, "Convert or compress") { menu = null; nav.go(Screen.Convert(listOf(itemOf(f)))) }; Row2(Ic.share, "Open with another app") { menu = null; ShareFit.openWith(App.ctx, f) } }
        Row2(Ic.edit, "Rename") { ask = "rename" }; Row2(Ic.copy, "Copy to") { menu = null; nav.go(Screen.PickFolder("Copy here") { p -> move(listOf(f), p, false) }) }; Row2(Ic.move, "Move to") { menu = null; nav.go(Screen.PickFolder("Move here") { p -> move(listOf(f), p, true) }) }
        if (f.isFile) Row2(Ic.lock, "Move to vault") { ask = "vault" }
        Row2(Ic.trash, "Delete", danger = true) { ask = "delete" }
    } }
    val m = menu; fun attempt(b: suspend () -> Unit) { scope.launch { runCatching { b() }.onFailure { err = Jobs.explain(it) }; menu = null; tick++ } }
    when (ask) {
        "new" -> Ask("New folder", "Name", action = "Create", onClose = { ask = "" }) { n -> attempt { if (!File(dir, Library.safeName(n)).mkdir()) throw Problem("That folder already exists or cannot be made here") } }
        "rename" -> if (m != null) Ask("Rename", "Name", m.name, onClose = { ask = "" }) { n -> attempt { Library.rename(m, n) } }
        "vault" -> if (m != null) ToVault(listOf(itemOf(m)), { ask = "" }) { menu = null }
        "delete" -> if (m != null) { if (m.isFile) Confirm("Delete ${m.name}?", "It goes to the trash and disappears for good after 30 days.", "Move to trash", true, { ask = "" }) { attempt { if (Library.setTrashed(listOf(itemOf(m)), true) > 0) throw Problem("Android would not move this file to the trash") } }
            else { val n = remember(m) { m.walk().count { it.isFile } }; Confirm("Delete the folder ${m.name}?", if (n == 0) "The folder is empty." else "It holds $n files. Folders do not go to the trash, so this cannot be undone.", "Delete for good", true, { ask = "" }) { attempt { withContext(Dispatchers.IO) { val gone = m.walk().filter { it.isFile }.toList(); if (!m.deleteRecursively()) throw Problem("Some files could not be deleted"); gone.take(500).forEach { Library.scan(it) } } } } } }
    }
    err?.let { Confirm("That did not work", it, "OK", onClose = { err = null }) {} }
}

fun move(f: List<File>, to: String, mv: Boolean) = Jobs.run(if (mv) "Moving" else "Copying") { j -> Library.transfer(f, File(to), mv) { j.progress = it }; emptyList() }

fun zip(l: List<Item>) = Jobs.run("Packing") { j -> withContext(Dispatchers.IO) {
    val t = App.work("z.zip"); val total = l.sumOf { it.size }.coerceAtLeast(1); var n = 0L; val used = HashSet<String>()
    ZipOutputStream(t.outputStream().buffered()).use { z -> for (i in l) { ensureActive(); var name = i.name; var k = 2; while (!used.add(name)) name = i.name.substringBeforeLast('.') + " (${k++})." + i.ext; z.putNextEntry(ZipEntry(name)); i.file.inputStream().use { it.copyTo(z) }; z.closeEntry(); n += i.size; j.progress = n.toFloat() / total } }
    listOf(Library.save(t, if (l.size == 1) l[0].name.substringBeforeLast('.') + ".zip" else "${l.size} files.zip")) } }

/** Unpacks into a new folder next to the archive. Entries that try to leave that folder are refused. */
fun unzip(i: Item) = Jobs.run("Unpacking ${i.name}") { j -> withContext(Dispatchers.IO) {
    val to = Library.free(i.file.parentFile!!.takeIf { it.canWrite() && it.path.startsWith(Library.root.path) } ?: File(Library.root, "Download"), i.name.substringBeforeLast('.')); val out = ArrayList<Item>()
    try { ZipFile(i.file).use { z -> val all = z.entries().toList(); all.forEachIndexed { n, e -> ensureActive(); val f = File(to, e.name); if (!f.canonicalPath.startsWith(to.canonicalPath + File.separator)) throw Problem("This archive tries to write outside its folder, so it was not unpacked")
        if (e.isDirectory) f.mkdirs() else { f.parentFile!!.mkdirs(); z.getInputStream(e).use { s -> f.outputStream().use { s.copyTo(it) } }; val id = if (out.size < 200) Library.scan(f)?.lastPathSegment?.toLongOrNull() ?: 0 else 0; out += itemOf(f, id) }; j.progress = (n + 1f) / all.size } } }
    catch (e: java.util.zip.ZipException) { throw Problem("Only ZIP archives without a password can be unpacked") }
    Library.refresh(); out } }

@Composable
fun PickScreen(s: Screen.Pick) {
    val nav = LocalNav.current; val all by Library.items.collectAsState(); val sel = remember { Selection() }; val l = remember(all) { all.orEmpty().filter { it.kind in s.kinds } }; val order = remember { mutableStateListOf<Item>() }
    fun tap(i: Item) { if (!s.many) { nav.back(true); s.done(listOf(i)) } else { sel.toggle(i); if (sel.has(i)) order += i else order.removeAll { it.key == i.key } } }
    Column(Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding()) {
        TopBar(s.title, { nav.back() }); Hair()
        Box(Modifier.weight(1f)) { if (all == null) Bar(null) else if (l.isEmpty()) Empty("Nothing to pick", "There are no files of this type on the phone.") else if (s.kinds.all { it == Kind.IMAGE || it == Kind.VIDEO }) PhotoGrid(l, sel) { tap(it) } else LazyColumn { items(l, key = { it.path }) { i -> FileRow(i, sel.has(i)) { tap(i) } } } }
        if (s.many) { Hair(); Pill(if (sel.on) "Use ${sel.map.size}" else "Pick at least one", Modifier.fillMaxWidth().padding(16.dp), enabled = sel.on) { val r = order.toList() + sel.list.filter { x -> order.none { it.key == x.key } }; nav.back(true); s.done(r) } }
    }
}

@Composable
fun PickFolderScreen(s: Screen.PickFolder) {
    val nav = LocalNav.current; var path by rememberSaveable { mutableStateOf(Library.root.path) }; var tick by remember { mutableIntStateOf(0) }; var new by remember { mutableStateOf(false) }; val dir = File(path); val home = path == Library.root.path
    val l = remember(path, tick) { dir.listFiles { f -> f.isDirectory && !f.name.startsWith(".") }.orEmpty().sortedBy { it.name.lowercase() } }; BackHandler(!home) { path = dir.parent!! }
    Column(Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding()) {
        TopBar(if (home) "This phone" else dir.name, { if (home) nav.back() else path = dir.parent!! }) { IconBtn(Ic.plus, "New folder") { new = true } }; Hair()
        LazyColumn(Modifier.weight(1f)) { items(l, key = { it.path }) { f -> Row2(Ic.folder, f.name, modifier = Modifier.padding(horizontal = 16.dp)) { path = f.path } } }
        Hair(); Pill(s.title, Modifier.fillMaxWidth().padding(16.dp), enabled = !home) { nav.back(true); s.done(path) }
    }
    if (new) Ask("New folder", "Name", action = "Create", onClose = { new = false }) { File(dir, Library.safeName(it)).mkdir(); tick++ }
}
