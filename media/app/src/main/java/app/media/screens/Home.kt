package app.media.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.*
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.detectVerticalDragGestures
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.grid.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import app.media.LocalNav
import app.media.MainActivity
import app.media.Screen
import app.media.data.*
import app.media.engine.Job
import app.media.engine.Jobs
import app.media.engine.Vault
import app.media.ui.*
import coil3.compose.AsyncImage
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.time.format.TextStyle as JStyle
import java.util.Locale

enum class HomeTab(val label: String) { GALLERY("Gallery"), FILES("Files"), TOOLS("Tools"), VAULT("Vault") }
object HomeState { var tab by mutableStateOf(HomeTab.GALLERY) }

@Composable
fun Home() = Column(Modifier.fillMaxSize().statusBarsPadding()) {
    BackHandler(HomeState.tab != HomeTab.GALLERY) { HomeState.tab = HomeTab.GALLERY }
    Box(Modifier.weight(1f)) { when (HomeState.tab) { HomeTab.GALLERY -> Gallery(); HomeTab.FILES -> FilesHome(); HomeTab.TOOLS -> Tools(); HomeTab.VAULT -> VaultScreen() } }
    Hair()
    Row(Modifier.fillMaxWidth().background(Ark.bg).navigationBarsPadding().height(64.dp)) {
        for (t in HomeTab.entries) { val on = t == HomeState.tab; val acc = Ark.accent
            Column(Modifier.weight(1f).fillMaxHeight().clickable { HomeState.tab = t }.semantics { contentDescription = t.label + if (on) ", selected" else "" }.drawBehind { if (on) drawRect(acc, size = size.copy(height = 2.dp.toPx())) }, Arrangement.Center, Alignment.CenterHorizontally) {
                val c = if (on) Ark.text else Ark.muted
                Icn(when (t) { HomeTab.GALLERY -> Ic.photo; HomeTab.FILES -> Ic.folder; HomeTab.TOOLS -> Ic.tools; HomeTab.VAULT -> if (Vault.open) Ic.unlock else Ic.lock }, null, tint = c)
                Spacer(Modifier.height(4.dp)); Txt(t.label, style = Type.micro, color = c)
            }
        }
    }
}

@Composable
fun Pic(i: Item, modifier: Modifier = Modifier, scale: ContentScale = ContentScale.Crop, px: Int = 384) =
    AsyncImage(Thumb(i, px), i.name, modifier.background(Ark.surface2), contentScale = scale)

@OptIn(ExperimentalFoundationApi::class)
@Composable
fun Cell(i: Item, picked: Boolean, selecting: Boolean, onLong: () -> Unit, onClick: () -> Unit) = Box(Modifier.aspectRatio(1f).combinedClickable(onLongClick = onLong, onClick = onClick).semantics { contentDescription = i.name + if (picked) ", selected" else "" }) {
    Pic(i, Modifier.fillMaxSize().then(if (picked) Modifier.padding(10.dp) else Modifier))
    if (i.kind == Kind.VIDEO && !picked) Row(Modifier.align(Alignment.BottomEnd).fillMaxWidth().background(Brush.verticalGradient(listOf(Color.Transparent, Color(0x99000000)))).padding(6.dp), Arrangement.End) { Txt(i.duration.asTime(), style = Type.digitsMicro, color = Color.White) }
    if (i.favorite) Icn(Ic.heart, "Favourite", Modifier.align(Alignment.BottomStart).padding(6.dp), 14.dp, Color.White)
    if (i.ext in Kinds.rawExt) Box(Modifier.align(Alignment.TopEnd).padding(6.dp).background(Color(0x99000000)).padding(4.dp, 1.dp)) { Txt("RAW", style = Type.micro, color = Color.White) }
    if (selecting) Box(Modifier.align(Alignment.TopStart).padding(8.dp).size(24.dp).clip(RS).background(if (picked) Ark.accent else Color(0x66000000)).border(1.dp, if (picked) Ark.accent else Color.White, RS), Alignment.Center) { if (picked) Icn(Ic.check, null, size = 14.dp, tint = Ark.onAccent) }
}

private fun dayOf(ms: Long) = Instant.ofEpochMilli(ms).atZone(ZoneId.systemDefault()).toLocalDate()
fun dayName(d: LocalDate): String { val t = LocalDate.now(); return when { d == t -> "Today"; d == t.minusDays(1) -> "Yesterday"; d.isAfter(t.minusDays(7)) -> d.dayOfWeek.getDisplayName(JStyle.FULL, Locale.ENGLISH)
    d.year == t.year -> d.format(DateTimeFormatter.ofPattern("d MMMM", Locale.ENGLISH)); else -> d.format(DateTimeFormatter.ofPattern("d MMMM yyyy", Locale.ENGLISH)) } }

/** Days have their own heading from this date on. Older pictures are grouped by month. */
private fun daily() = LocalDate.now().minusDays(30).withDayOfMonth(1)

/** The photo grid used everywhere: days or months as headings, long press to select, pinch to change the number of columns. */
@Composable
fun PhotoGrid(items: List<Item>, sel: Selection, state: LazyGridState = rememberLazyGridState(), modifier: Modifier = Modifier, dated: Boolean = true, header: (@Composable () -> Unit)? = null, onOpen: (Item) -> Unit) {
    val groups = remember(items, dated) { if (dated) items.groupBy { val d = dayOf(it.date); if (d < daily()) d.withDayOfMonth(1) else d }.toList() else listOf(LocalDate.MIN to items) }
    val scope = rememberCoroutineScope()
    BoxWithConstraints(modifier.fillMaxSize()) {
        val h = constraints.maxHeight
        LazyVerticalGrid(GridCells.Fixed(Prefs.columns), Modifier.fillMaxSize().pointerInput(Unit) {
            awaitEachGesture {
                awaitFirstDown(false, PointerEventPass.Initial); var start = 0f
                while (true) { val e = awaitPointerEvent(PointerEventPass.Initial); val p = e.changes.filter { it.pressed }; if (p.isEmpty()) break
                    if (p.size == 2) { val d = (p[0].position - p[1].position).getDistance(); if (start == 0f) start = d; p.forEach { it.consume() }
                        if (d / start > 1.3f) { Prefs.columns -= 1; start = d } else if (d / start < .77f) { Prefs.columns += 1; start = d } } }
            }
        }, state, horizontalArrangement = Arrangement.spacedBy(2.dp), verticalArrangement = Arrangement.spacedBy(2.dp), contentPadding = PaddingValues(bottom = 96.dp)) {
            if (header != null) item(span = { GridItemSpan(maxLineSpan) }) { header() }
            for ((day, l) in groups) {
                if (dated) item(key = "d$day", span = { GridItemSpan(maxLineSpan) }, contentType = "day") {
                    Row(Modifier.fillMaxWidth().clickable(enabled = sel.on) { sel.toggleAll(l) }.padding(16.dp, 20.dp, 16.dp, 10.dp), verticalAlignment = Alignment.CenterVertically) { Txt(if (day < daily()) day.format(DateTimeFormatter.ofPattern(if (day.year == LocalDate.now().year) "MMMM" else "MMMM yyyy", Locale.ENGLISH)) else dayName(day), Modifier.weight(1f), style = Type.heading); if (sel.on) Txt("Select all", style = Type.small, underline = true) }
                }
                items(l, key = { it.key }, contentType = { "pic" }) { i -> Cell(i, sel.has(i), sel.on, { sel.toggle(i) }) { if (sel.on) sel.toggle(i) else onOpen(i) } }
            }
        }
        // Drag the handle to travel through the years
        if (dated && items.size > 200) {
            var drag by remember { mutableStateOf<Float?>(null) }
            val rows = remember(groups) { var n = if (header != null) 1 else 0; groups.map { g -> (n to g.first).also { n += g.second.size + 1 } } }
            val f = drag ?: (state.firstVisibleItemIndex.toFloat() / (items.size + groups.size).coerceAtLeast(1)); val hh = 56.dp
            if (state.isScrollInProgress || drag != null) Row(Modifier.align(Alignment.TopEnd).offset { androidx.compose.ui.unit.IntOffset(0, (f.coerceIn(0f, 1f) * (h - 160.dp.toPx())).toInt()) }, verticalAlignment = Alignment.CenterVertically) {
                if (drag != null) { val at = rows.lastOrNull { it.first <= f * (items.size + groups.size) }?.second; if (at != null) Box(Modifier.background(Ark.text).padding(12.dp, 6.dp)) { Txt(at.format(DateTimeFormatter.ofPattern("MMM yyyy", Locale.ENGLISH)), style = Type.small, color = Ark.bg) } }
                Box(Modifier.size(28.dp, hh).pointerInput(items) { detectVerticalDragGestures(onDragStart = { drag = f }, onDragEnd = { drag = null }, onDragCancel = { drag = null }) { c, dy -> c.consume(); drag = ((drag ?: 0f) + dy / (h - 160.dp.toPx())).coerceIn(0f, 1f); scope.launch { state.scrollToItem(((drag ?: 0f) * (items.size + groups.size)).toInt()) } } }, Alignment.CenterEnd) { Box(Modifier.padding(end = 4.dp).size(4.dp, 40.dp).clip(RS).background(if (drag != null) Ark.accent else Ark.lineStrong)) }
            }
        }
    }
}

class Selection { val map = mutableStateMapOf<String, Item>(); val on get() = map.isNotEmpty(); val list get() = map.values.sortedByDescending { it.date }
    fun has(i: Item) = i.key in map; fun toggle(i: Item) { if (has(i)) map.remove(i.key) else map[i.key] = i }; fun clear() = map.clear()
    fun toggleAll(l: List<Item>) { if (l.all { has(it) }) l.forEach { map.remove(it.key) } else l.forEach { map[it.key] = it } } }

private enum class Show(val label: String) { ALL("All"), VIDEO("Videos"), FAV("Favourites"), ALBUMS("Albums") }

@Composable
fun Gallery() {
    val nav = LocalNav.current; val all by Library.items.collectAsState(); val sel = remember { Selection() }; var show by rememberSaveable { mutableStateOf(Show.ALL) }
    BackHandler(sel.on) { sel.clear() }
    val media = remember(all) { all?.filter { it.visual } }
    Column(Modifier.fillMaxSize()) {
        if (sel.on) SelectionTop(sel) else TopBar("Media") { IconBtn(Ic.search, "Search") { nav.go(Screen.Search) }; IconBtn(Ic.trash, "Trash") { nav.go(Screen.Trash) }; IconBtn(Ic.settings, "Settings") { nav.go(Screen.Settings) } }
        Tabs(Show.entries.map { it to it.label }, show) { show = it; sel.clear() }; Hair()
        Box(Modifier.weight(1f)) {
            if (media == null) Bar(null) else if (show == Show.ALBUMS) Albums(media) else {
                val l = remember(media, show) { when (show) { Show.VIDEO -> media.filter { it.kind == Kind.VIDEO }; Show.FAV -> media.filter { it.favorite }; else -> media } }
                if (l.isEmpty()) Empty(if (show == Show.FAV) "No favourites yet" else "Nothing here yet", if (show == Show.FAV) "Open a photo and tap the heart to keep it here." else "Photos and videos on this phone show up here.")
                else key(show) { PhotoGrid(l, sel) { nav.open(it, l) } }
            }
            if (sel.on) SelectionBar(sel, Modifier.align(Alignment.BottomCenter))
        }
    }
}

@Composable
fun Albums(media: List<Item>) {
    val nav = LocalNav.current; val albums = remember(media) { media.groupBy { it.folderPath }.toList().sortedWith(compareByDescending<Pair<String, List<Item>>> { it.first.endsWith("/DCIM/Camera") }.thenByDescending { it.second.size }) }
    LazyVerticalGrid(GridCells.Adaptive(150.dp), contentPadding = PaddingValues(16.dp, 16.dp, 16.dp, 96.dp), horizontalArrangement = Arrangement.spacedBy(16.dp), verticalArrangement = Arrangement.spacedBy(24.dp)) {
        items(albums, key = { it.first }) { (p, l) -> Column(Modifier.clickable { nav.go(Screen.Folder(p)) }) { Pic(l[0], Modifier.fillMaxWidth().aspectRatio(1f), px = 512); Spacer(Modifier.height(10.dp)); Txt(l[0].folder, style = Type.heading, maxLines = 1); Txt("${l.size}", style = Type.small, color = Ark.muted) } }
    }
}

@Composable
fun FolderScreen(path: String) {
    val nav = LocalNav.current; val all by Library.items.collectAsState(); val sel = remember { Selection() }; BackHandler(sel.on) { sel.clear() }
    val l = remember(all, path) { all.orEmpty().filter { it.visual && it.folderPath == path } }
    Column(Modifier.fillMaxSize().statusBarsPadding()) { if (sel.on) SelectionTop(sel) else TopBar(path.substringAfterLast('/'), { nav.back() }); Hair()
        Box(Modifier.weight(1f)) { PhotoGrid(l, sel) { nav.open(it, l) }; if (sel.on) SelectionBar(sel, Modifier.align(Alignment.BottomCenter).navigationBarsPadding()) } }
}

@Composable
fun SelectionTop(sel: Selection) = TopBar("${sel.map.size} selected, ${sel.map.values.sumOf { it.size }.asSize()}") { IconBtn(Ic.close, "Clear selection") { sel.clear() } }

/** What you can do with the chosen files. Only offers what fits their type. */
@Composable
fun SelectionBar(sel: Selection, modifier: Modifier = Modifier) {
    val nav = LocalNav.current; val l = sel.list; val scope = rememberCoroutineScope(); var more by remember { mutableStateOf(false) }; var ask by remember { mutableStateOf("") }; val act = LocalContext.current as MainActivity
    Column(modifier.fillMaxWidth().background(Ark.bg)) { Hair(); Row(Modifier.fillMaxWidth().height(72.dp), Arrangement.SpaceEvenly, Alignment.CenterVertically) {
        @Composable fun B(i: androidx.compose.ui.graphics.vector.ImageVector, t: String, f: () -> Unit) = Column(Modifier.width(72.dp).fillMaxHeight().clickable(onClick = f), Arrangement.Center, Alignment.CenterHorizontally) { Icn(i, null); Spacer(Modifier.height(4.dp)); Txt(t, style = Type.micro) }
        B(Ic.send, "Share") { nav.go(Screen.Share(l)) }; B(Ic.convert, "Convert") { nav.go(Screen.Convert(l)) }; B(Ic.lock, "Vault") { ask = "vault" }; B(Ic.trash, "Delete") { ask = "delete" }; B(Ic.more, "More") { more = true }
    } }
    if (more) Sheet("${l.size} selected", { more = false }) { fun go(f: () -> Unit) { more = false; f() }
        if (l.all { it.kind == Kind.IMAGE }) Row2(Ic.pdf, "Make a PDF", "One picture per page") { go { makePdf(l) ; sel.clear() } }
        if (l.all { it.visual }) Row2(Ic.film, "Start a video project") { go { newProject(nav, l); sel.clear() } }
        if (l.size > 1 && l.all { it.kind == Kind.PDF }) Row2(Ic.merge, "Merge PDFs") { go { nav.go(Screen.ArrangePdf(l.reversed())); sel.clear() } }
        val fav = l.all { it.favorite }; if (l.all { it.visual }) Row2(Ic.heart, if (fav) "Remove from favourites" else "Add to favourites") { go { scope.launch { Library.setFavorite(l, !fav); sel.clear() } } }
        Row2(Ic.copy, "Copy to a folder") { go { nav.go(Screen.PickFolder("Copy here") { p -> transfer(l, p, false) }); sel.clear() } }
        Row2(Ic.move, "Move to a folder") { go { nav.go(Screen.PickFolder("Move here") { p -> transfer(l, p, true) }); sel.clear() } }
        Row2(Ic.archive, "Pack as ZIP") { go { zip(l); sel.clear() } }
    }
    if (ask == "delete") Confirm("Delete ${l.size} ${if (l.size == 1) "file" else "files"}?", "They go to the trash and disappear for good after 30 days.", "Move to trash", true, { ask = "" }) { trash(l); sel.clear() }
    if (ask == "vault") ToVault(l, { ask = "" }) { sel.clear() }
    LaunchedEffect(Unit) { act.askForNotifications() }
}

fun trash(l: List<Item>) = Jobs.run("Moving to trash") { val bad = Library.setTrashed(l, true); if (bad > 0) throw app.media.engine.Problem("$bad could not be moved to the trash"); emptyList() }
fun transfer(l: List<Item>, to: String, move: Boolean) = Jobs.run(if (move) "Moving" else "Copying") { j -> Library.transfer(l.map { it.file }, java.io.File(to), move) { j.progress = it }; emptyList() }

/** Progress of running work and the result of finished work, above everything else. */
@Composable
fun JobBar(modifier: Modifier = Modifier) {
    val nav = LocalNav.current; val shown = Jobs.list.filter { it.state != Job.State.CANCELLED && !(it.state == Job.State.DONE && it.results.isEmpty()) }; val full = nav.top is Screen.EditPhoto || nav.top is Screen.EditVideo || nav.top is Screen.EditProject || nav.top is Screen.View
    Column(modifier.navigationBarsPadding().padding(bottom = if (nav.top is Screen.Home) 76.dp else if (full) 12.dp else 12.dp).padding(horizontal = 12.dp), Arrangement.spacedBy(8.dp)) {
        for (j in shown.take(3)) key(j) { Column(Modifier.fillMaxWidth().background(DarkArk.surface2)) {
            val ink = Color.White
            Row(Modifier.fillMaxWidth().heightIn(min = 60.dp).clickable(enabled = j.state == Job.State.DONE && j.results.isNotEmpty()) { Jobs.list.remove(j); nav.open(j.results[0], j.results) }.padding(start = 16.dp), verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f).padding(vertical = 10.dp)) {
                    Txt(when (j.state) { Job.State.RUNNING -> j.title; Job.State.DONE -> if (j.results.size == 1) "Saved ${j.results[0].name}" else "Saved ${j.results.size} files"; else -> "${j.title} did not finish" }, style = Type.small, color = ink, maxLines = 1)
                    val sub = when (j.state) { Job.State.RUNNING -> listOfNotNull(j.progress?.let { "${(it * 100).toInt()} %" }, j.note.ifEmpty { null }).joinToString("  "); Job.State.DONE -> "${j.results.sumOf { it.size }.asSize()} in ${j.results[0].file.parentFile?.let { p -> "${p.parentFile?.name}/${p.name}" }}"; else -> j.error ?: "" }
                    if (sub.isNotEmpty()) Txt(sub, style = Type.micro, color = Color(0xFFB8B8B8), maxLines = 4)
                }
                if (j.state == Job.State.DONE) Txt("Open", Modifier.padding(horizontal = 8.dp), style = Type.small, color = ink, underline = true)
                IconBtn(Ic.close, if (j.state == Job.State.RUNNING) "Cancel" else "Dismiss", tint = ink) { if (j.state == Job.State.RUNNING) j.cancel() else Jobs.list.remove(j) }
            }
            if (j.state == Job.State.RUNNING) ArkTheme(true) { Bar(j.progress) }
        }
            if (j.state == Job.State.DONE) LaunchedEffect(j) { kotlinx.coroutines.delay(8000); Jobs.list.remove(j) } }
    }
}

@Composable
fun SearchScreen() {
    val nav = LocalNav.current; val all by Library.items.collectAsState(); var q by rememberSaveable { mutableStateOf("") }; val sel = remember { Selection() }
    val hit = remember(all, q) { val w = q.lowercase().split(' ').filter { it.isNotBlank() }; if (w.isEmpty()) emptyList() else all.orEmpty().filter { i -> val d = dayOf(i.date); val t = "${i.name} ${i.folder} ${i.kind} ${d.year} ${d.month.getDisplayName(JStyle.FULL, Locale.ENGLISH)} ${d.month.getDisplayName(JStyle.FULL, Locale.forLanguageTag("sv"))}".lowercase(); w.all { it in t } } }
    Column(Modifier.fillMaxSize().statusBarsPadding().imePadding()) {
        Row(verticalAlignment = Alignment.CenterVertically) { IconBtn(Ic.back, "Back") { nav.back() }; Field(q, "Name, folder, month or year", Modifier.weight(1f).padding(end = 24.dp, top = 8.dp, bottom = 12.dp)) { q = it } }
        val pics = hit.filter { it.visual }; val rest = hit.filter { !it.visual }
        if (q.isNotBlank() && hit.isEmpty()) Empty("No matches", "Try part of a file name, a folder, or a month such as \"july 2025\".")
        else PhotoGrid(pics, sel, dated = false, header = { Column { rest.take(60).forEach { FileRow(it, false) { nav.open(it) } }; if (pics.isNotEmpty() && rest.isNotEmpty()) Spacer(Modifier.height(16.dp)) } }) { nav.open(it, pics) }
    }
}

@Composable
fun TrashScreen() {
    val nav = LocalNav.current; val lib by Library.items.collectAsState(); var l by remember { mutableStateOf<List<Item>?>(null) }; val sel = remember { Selection() }; val scope = rememberCoroutineScope(); var ask by remember { mutableStateOf<List<Item>?>(null) }
    LaunchedEffect(lib) { l = Library.trash() }; BackHandler(sel.on) { sel.clear() }
    Column(Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding()) {
        if (sel.on) SelectionTop(sel) else TopBar("Trash", { nav.back() }) { if (!l.isNullOrEmpty()) LinkBtn("Empty", Modifier.padding(horizontal = 16.dp)) { ask = l } }; Hair()
        Box(Modifier.weight(1f)) { val x = l; if (x == null) Bar(null) else if (x.isEmpty()) Empty("The trash is empty", "Deleted files stay here for 30 days.") else PhotoGrid(x, sel, dated = false) { sel.toggle(it) } }
        if (sel.on) Row(Modifier.padding(16.dp), Arrangement.spacedBy(12.dp)) { Pill("Restore", Modifier.weight(1f)) { val s = sel.list; sel.clear(); scope.launch { Library.setTrashed(s, false); l = Library.trash() } }; PillOutline("Delete now", Modifier.weight(1f)) { ask = sel.list } }
    }
    ask?.let { x -> Confirm("Delete ${x.size} for good?", "This cannot be undone.", "Delete for good", true, { ask = null }) { sel.clear(); scope.launch { Library.deleteForever(x); l = Library.trash() } } }
}
