package app.media.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import app.media.App
import app.media.LocalNav
import app.media.Nav
import app.media.Screen
import app.media.data.*
import app.media.engine.*
import app.media.ui.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.File
import java.util.Locale
import kotlin.math.max
import kotlin.math.min

fun makePdf(l: List<Item>) = Jobs.run("Making a PDF") { j -> val t = App.work("img.pdf"); Pdf.fromImages(l, true, t) { j.progress = it }; listOf(Library.save(t, l[0].name.substringBeforeLast('.') + ".pdf")) }
fun newProject(nav: Nav, l: List<Item>) = nav.go(Screen.EditProject("", l))

/** Runs a PDF operation on one file and saves the result under a new name. */
fun pdfJob(title: String, i: Item, suffix: String, work: (File, Job) -> Unit) = Jobs.run(title) { j -> val t = App.work("p${System.nanoTime()}.pdf"); work(t, j); listOf(Library.save(t, i.name.substringBeforeLast('.') + suffix + ".pdf")) }

/** Every single-purpose job people go to a website for. Each tile picks files and goes straight to the job. */
@Composable
fun Tools() {
    val nav = LocalNav.current; val img = setOf(Kind.IMAGE); val vid = setOf(Kind.VIDEO); val pdf = setOf(Kind.PDF); var ask by remember { mutableStateOf<Pair<String, Item>?>(null) }; var pass by remember { mutableStateOf<Triple<Item, String, String>?>(null) }
    fun pick(t: String, k: Set<Kind>, many: Boolean, f: (List<Item>) -> Unit) = nav.go(Screen.Pick(t, k, many, f))
    fun one(t: String, k: Set<Kind>, f: (Item) -> Unit) = pick(t, k, false) { f(it[0]) }
    data class T(val i: ImageVector, val t: String, val n: String, val f: () -> Unit)
    val any = Kind.entries.toSet()
    Column(Modifier.fillMaxSize()) { TopBar("Tools") { IconBtn(Ic.settings, "Settings") { nav.go(Screen.Settings) } }; Hair()
        Column(Modifier.verticalScroll(rememberScrollState()).padding(16.dp, 0.dp, 16.dp, 112.dp)) {
            @Composable fun Part(title: String, l: List<T>) { Spacer(Modifier.height(28.dp)); Txt(title, style = Type.title); Spacer(Modifier.height(12.dp)); l.chunked(2).forEach { r -> Row(Modifier.fillMaxWidth().height(IntrinsicSize.Min).padding(bottom = 12.dp), Arrangement.spacedBy(12.dp)) { r.forEach { Tile(it.i, it.t, it.n, Modifier.weight(1f).fillMaxHeight(), it.f) }; if (r.size == 1) Spacer(Modifier.weight(1f)) } } }
            Part("Anything", listOf(T(Ic.send, "Fit for sharing", "Shrink to a chat app's limit") { pick("Pick what to send", any, true) { nav.go(Screen.Share(it)) } }, T(Ic.convert, "Convert", "Other format, size or quality") { pick("Pick files of one type", setOf(Kind.IMAGE, Kind.VIDEO, Kind.AUDIO, Kind.PDF, Kind.OFFICE, Kind.TEXT), true) { nav.go(Screen.Convert(it)) } }))
            Part("Photos", listOf(T(Ic.sun, "Edit a photo", "Light, colour, layers, retouch") { one("Pick a photo", img) { nav.go(Screen.EditPhoto(it)) } }, T(Ic.pdf, "Photos to PDF", "One picture per page") { pick("Pick in page order", img, true) { makePdf(it) } }, T(Ic.compress, "Compress photos", "Smaller files, many at once") { pick("Pick photos", img, true) { nav.go(Screen.Convert(it)) } }, T(Ic.eyeOff, "Remove location", "Clean copies without the place") { pick("Pick photos", img, true) { cleanLocation(it) } }))
            Part("Video", listOf(T(Ic.scissors, "Trim or grade", "One clip, quick") { one("Pick a video", vid) { nav.go(Screen.EditVideo(it)) } }, T(Ic.film, "Video projects", "Timeline with tracks and titles") { nav.go(Screen.ProjectList) }, T(Ic.compress, "Compress video", "Pick size, format, quality") { pick("Pick videos", vid, true) { nav.go(Screen.Convert(it)) } }, T(Ic.waves, "Video to sound", "Save the soundtrack") { pick("Pick videos", vid, true) { sound(it) } }))
            Part("PDF", listOf(T(Ic.sign, "Sign or annotate", "Draw, highlight, edit text") { one("Pick a PDF", pdf) { nav.go(Screen.MarkPdf(it)) } }, T(Ic.merge, "Merge", "Several files into one") { pick("Pick in order", pdf, true) { nav.go(Screen.ArrangePdf(it)) } }, T(Ic.split, "Split", "Pull out page ranges") { one("Pick a PDF", pdf) { ask = "split" to it } }, T(Ic.grid, "Arrange pages", "Reorder, turn, delete, add") { one("Pick a PDF", pdf) { nav.go(Screen.ArrangePdf(listOf(it))) } },
                T(Ic.compress, "Compress PDF", "Shrinks the pictures inside") { pick("Pick PDFs", pdf, true) { nav.go(Screen.Convert(it)) } }, T(Ic.doc, "Fill a form", "Type into form fields") { one("Pick a PDF", pdf) { nav.go(Screen.FormPdf(it)) } }, T(Ic.key, "Lock with password", "AES-256") { one("Pick a PDF", pdf) { ask = "lock" to it } }, T(Ic.unlock, "Remove password", "When you know it") { one("Pick a PDF", pdf) { ask = "unlock" to it } },
                T(Ic.text, "Watermark", "Text across every page") { one("Pick a PDF", pdf) { ask = "mark" to it } }, T(Ic.file, "Number pages", "At the bottom of each page") { one("Pick a PDF", pdf) { i -> pdfJob("Numbering pages", i, " numbered") { t, _ -> Pdf.stamp(i.file, null, true, t) } } }))
            Part("Files", listOf(T(Ic.archive, "Make a ZIP", "Pack files together") { pick("Pick files", any, true) { zip(it) } }, T(Ic.folder, "Unpack a ZIP", "Into a new folder") { one("Pick an archive", setOf(Kind.ARCHIVE)) { unzip(it) } }))
        }
    }
    ask?.let { (w, i) -> val stem = i.name.substringBeforeLast('.'); when (w) {
        "split" -> Ask("Split ${i.name}", "Pages, for example 1-3, 5, 8-", action = "Split", body = "Each range becomes its own PDF.", onClose = { ask = null }) { t -> Jobs.run("Splitting") { val n = PdfView(android.os.ParcelFileDescriptor.open(i.file, android.os.ParcelFileDescriptor.MODE_READ_ONLY)).use { it.pages }; val g = Pdf.ranges(t, n); Pdf.split(i.file, g) { App.work("s$it.pdf") }.mapIndexed { k, f -> Library.save(f, "$stem p${g[k].first() + 1}${if (g[k].size > 1) "-${g[k].last() + 1}" else ""}.pdf") } } }
        "lock" -> Ask("Lock ${i.name}", "Password", action = "Lock", password = true, body = "A locked copy is saved. Nobody can open it without this password, including you.", onClose = { ask = null }) { p -> pdfJob("Locking", i, " locked") { t, _ -> Pdf.lock(i.file, p, t) } }
        "unlock" -> Ask("Remove password", "Current password", action = "Unlock", password = true, body = "An open copy is saved.", onClose = { ask = null }) { p -> pdfJob("Unlocking", i, " unlocked") { t, _ -> try { Pdf.unlock(i.file, p, t) } catch (e: Problem) { throw Problem("That is not the right password") } } }
        "mark" -> Ask("Watermark", "Text", action = "Add", onClose = { ask = null }) { x -> pdfJob("Adding watermark", i, " watermark") { t, _ -> Pdf.stamp(i.file, x, false, t) } }
    } }
}

fun cleanLocation(l: List<Item>) = Jobs.run("Removing location") { j -> withContext(Dispatchers.IO) { l.mapIndexed { n, i -> val t = App.work("c$n.${i.ext}"); i.file.copyTo(t, true); if (!Images.removeLocation(t)) { t.delete(); val f = App.work("c$n.jpg"); Images.encode(Images.decode(i), ImageFormat.JPG, 95, f); Images.copyExif(i.file, f, false); j.progress = (n + 1f) / l.size; return@mapIndexed Library.save(f, i.name.substringBeforeLast('.') + " clean.jpg") }; j.progress = (n + 1f) / l.size; Library.save(t, i.name.substringBeforeLast('.') + " clean." + i.ext) } } }
fun sound(l: List<Item>) = Jobs.run("Saving sound") { j -> l.mapIndexed { n, i -> if (!Video.info(i).audio) throw Problem("${i.name} has no sound"); val t = App.work("a$n.m4a"); Audio.m4a(i.path, 0, 0, 192_000, 1f, t) { j.progress = (n + it) / l.size }; Library.save(t, i.name.substringBeforeLast('.') + ".m4a") } }

@Composable
fun ShareScreen(items: List<Item>) {
    val nav = LocalNav.current; val c = LocalContext.current; var to by remember { mutableStateOf<Platform?>(null) }; var strip by remember { mutableStateOf(Prefs.stripLocation) }; var custom by remember { mutableStateOf(false) }; var job by remember { mutableStateOf<Job?>(null) }; var ready by remember { mutableStateOf<List<Ready>>(emptyList()) }
    val total = items.sumOf { it.size }; val list = remember { Platforms.all.sortedByDescending { (if (ShareFit.installed(c, it) != null) 2 else 0) + if (it.id == Prefs.lastPlatform) 1 else 0 } }
    fun start(p: Platform) { to = p; Prefs.lastPlatform = p.id; ready = emptyList(); job = Jobs.run("Fitting for ${p.name}") { j -> ready = ShareFit.prepare(items, ShareFit.limit(p), p.sum, strip, j); emptyList() } }
    fun reset() { job?.cancel(); job = null; to = null; ready = emptyList() }
    Column(Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding()) {
        TopBar("Share", { if (to != null) reset() else nav.back() }); Hair()
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(24.dp)) {
            val p = to; val j = job
            if (p == null) {
                Txt(if (items.size == 1) items[0].name else "${items.size} files", style = Type.title, maxLines = 2); Txt(total.asSize(), color = Ark.inkSoft); Spacer(Modifier.height(24.dp)); Txt("Where is it going?", style = Type.heading); Txt("Files over the limit are shrunk to fit. The rest are sent in full quality.", style = Type.small, color = Ark.inkSoft); Spacer(Modifier.height(8.dp))
                for (x in list) { val lim = ShareFit.limit(x); val over = if (x.sum) total > lim else items.any { it.size > lim }; val here = ShareFit.installed(c, x) != null; Row2(null, x.name, "${lim.asSize()}${if (here) "" else ", app not found"}", trailing = { Txt(if (over) "Will shrink" else "Fits", style = Type.small, color = if (over) Ark.warn else Ark.ok) }) { start(x) }; Hair() }
                Row2(Ic.compress, "Another size", "Choose the limit yourself") { custom = true }; Hair(); Row2(Ic.share, "Send as it is", "No changes") { ShareFit.send(c, items.map { it.file.let { f -> if (f.path.startsWith(Library.root.path) || "/shared/" in f.path) f else App.shared(it.name).also { t -> f.copyTo(t, true) } } }, null) }
                Spacer(Modifier.height(16.dp)); Switch("Remove location", strip, "The place a photo was taken is not sent along") { strip = it; Prefs.stripLocation = it }
            } else {
                Txt(p.name, style = Type.title); Txt("Up to ${ShareFit.limit(p).asSize()}${if (p.sum) " together" else if (items.size > 1) " per file" else ""}", color = Ark.inkSoft); Spacer(Modifier.height(24.dp))
                when (j?.state) {
                    Job.State.RUNNING -> { Txt(j.note.ifEmpty { "Starting" }); Spacer(Modifier.height(12.dp)); Bar(j.progress); Spacer(Modifier.height(24.dp)); Txt("You can leave this screen. The work goes on in the background.", style = Type.small, color = Ark.inkSoft) }
                    Job.State.FAILED -> { Txt(j.error ?: "", color = Ark.danger); if (items.size == 1 && items[0].kind == Kind.VIDEO) { Spacer(Modifier.height(16.dp)); PillOutline("Trim it first", Modifier.fillMaxWidth()) { nav.swap(Screen.EditVideo(items[0])) } } }
                    Job.State.DONE -> ready.forEach { r -> Row(Modifier.padding(vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) { val o = remember(r) { itemOf(r.file) }; if (o.visual) Pic(o, Modifier.size(72.dp)) else Box(Modifier.size(72.dp).background(Ark.surface), Alignment.Center) { Icn(iconOf(o), null) }; Spacer(Modifier.width(16.dp)); Column { Txt(r.file.name, maxLines = 1); Txt(if (r.file.length() == r.before) r.file.length().asSize() else "${r.before.asSize()} to ${r.file.length().asSize()}", style = Type.digits, color = Ark.inkSoft); Txt(r.what, style = Type.small, color = Ark.inkSoft) } } }
                    else -> {}
                }
            }
        }
        if (job?.state == Job.State.DONE && ready.isNotEmpty()) { Hair(); Column(Modifier.padding(16.dp)) { val pkg = to?.let { ShareFit.installed(c, it) }; Pill(if (pkg != null) "Open ${to!!.name}" else "Send", Modifier.fillMaxWidth(), Ic.send) { ShareFit.send(c, ready.map { it.file }, pkg) }; Spacer(Modifier.height(8.dp)); PillOutline("Save a copy", Modifier.fillMaxWidth()) { val r = ready; Jobs.run("Saving") { r.map { x -> val t = App.work(x.file.name); x.file.copyTo(t, true); Library.save(t, x.file.name) } } } } }
    }
    if (custom) Ask("Another size", "Largest file size in MB", "10", "Shrink", number = true, onClose = { custom = false }) { t -> t.replace(',', '.').toDoubleOrNull()?.takeIf { it > 0 }?.let { start(Platform("custom", "Your limit", (it * 1_000_000).toLong(), emptyList(), "")) } }
}

@Composable
fun ConvertScreen(items: List<Item>) {
    val nav = LocalNav.current; val kinds = items.map { it.kind }.toSet(); val k = kinds.singleOrNull()
    Column(Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding()) {
        TopBar("Convert", { nav.back() }); Hair()
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(24.dp)) {
            Txt(if (items.size == 1) items[0].name else "${items.size} files", style = Type.title, maxLines = 2); Txt(items.sumOf { it.size }.asSize(), color = Ark.inkSoft); Spacer(Modifier.height(24.dp))
            when (k) { Kind.IMAGE -> ConvertImages(items); Kind.VIDEO -> ConvertVideos(items); Kind.AUDIO -> ConvertAudio(items); Kind.PDF -> ConvertPdf(items); Kind.OFFICE, Kind.TEXT -> ConvertDocs(items); null -> Txt("These files are of different types. Pick files of one type at a time.", color = Ark.inkSoft); else -> Txt("There is nothing to convert this type of file to.", color = Ark.inkSoft) }
        }
    }
}
@Composable private fun Go(t: String, f: () -> Unit) { val nav = LocalNav.current; Spacer(Modifier.height(32.dp)); Pill(t, Modifier.fillMaxWidth()) { f(); nav.back(true) } }

@Composable
private fun ConvertImages(l: List<Item>) {
    var f by remember { mutableStateOf(ImageFormat.JPG) }; var q by remember { mutableFloatStateOf(85f) }; var side by remember { mutableIntStateOf(0) }; var loc by remember { mutableStateOf(!Prefs.stripLocation) }; var size by remember { mutableStateOf<Long?>(null) }
    LaunchedEffect(f, q, side) { size = null; kotlinx.coroutines.delay(250); size = withContext(Dispatchers.Default) { runCatching { val t = App.work("est.${f.ext}"); val b = Images.decode(l[0], if (side == 0) 0 else side); Images.encode(b, f, q.toInt(), t); t.length().also { t.delete() } }.getOrNull() } }
    Choice("Format", ImageFormat.entries.filter { it.available }.map { it to it.label }, f) { f = it }; Spacer(Modifier.height(24.dp)); Choice("Longest side", listOf(0 to "Original", 4096 to "4096", 2560 to "2560", 1920 to "1920", 1280 to "1280", 800 to "800"), side) { side = it }; Spacer(Modifier.height(24.dp))
    if (f.lossy) Slide("Quality", q, 20f..100f, origin = 85f) { q = it }
    Switch("Keep location", loc) { loc = it }; Spacer(Modifier.height(8.dp)); Txt(size?.let { "${l[0].size.asSize()} becomes ${it.asSize()}${if (l.size > 1) " for the first one" else ""}" } ?: "Measuring", color = Ark.inkSoft)
    Go(if (l.size == 1) "Convert" else "Convert ${l.size}") { Jobs.run("Converting pictures") { j -> l.mapIndexed { n, i -> j.note = i.name; val t = App.work("i$n.${f.ext}"); Images.encode(Images.decode(i, side), f, q.toInt(), t, i.file, loc); j.progress = (n + 1f) / l.size; Library.save(t, i.name.substringBeforeLast('.') + "." + f.ext) } } }
}

@Composable
private fun ConvertVideos(l: List<Item>) {
    var info by remember { mutableStateOf<VideoInfo?>(null) }; var err by remember { mutableStateOf<String?>(null) }; var what by remember { mutableStateOf("video") }; var codec by remember { mutableStateOf(Codec.H264) }; var short by remember { mutableIntStateOf(0) }; var fps by remember { mutableIntStateOf(0) }; var q by remember { mutableFloatStateOf(50f) }; var audio by remember { mutableStateOf(true) }; var by by remember { mutableStateOf("quality") }; var mb by remember { mutableStateOf("20") }
    LaunchedEffect(Unit) { withContext(Dispatchers.IO) { runCatching { info = Video.info(l[0]) }.onFailure { err = Jobs.explain(it) } } }
    err?.let { Txt(it, color = Ark.danger); return }; val v = info ?: run { Bar(null); return }
    Txt("${v.width} × ${v.height}, ${v.fps.toInt()} fps, ${v.durationMs.asTime()}, ${"%.1f".format(Locale.US, v.bitrate / 1e6)} Mbit/s", style = Type.small, color = Ark.inkSoft); Spacer(Modifier.height(24.dp))
    Choice("Convert to", listOf("video" to "Video", "gif" to "GIF", "m4a" to "Sound, M4A", "wav" to "Sound, WAV"), what) { what = it }; Spacer(Modifier.height(24.dp))
    if (what == "gif") { if (v.durationMs > 20_000) Txt("GIFs get very big. Only the first 20 seconds are used. Trim the video in the editor to choose another part.", style = Type.small, color = Ark.warn); Go("Make GIF") { Jobs.run("Making GIF") { j -> l.mapIndexed { n, i -> val t = App.work("g$n.gif"); Video.gif(i, 0, min(Video.info(i).durationMs, 20_000), Develop(), 1f, 480, 12, t) { j.progress = (n + it) / l.size }; Library.save(t, i.name.substringBeforeLast('.') + ".gif") } } }; return }
    if (what != "video") { Go("Save sound") { if (what == "m4a") sound(l) else Jobs.run("Saving sound") { j -> l.mapIndexed { n, i -> val t = App.work("w$n.wav"); Audio.wav(i, 0, 0, t) { j.progress = (n + it) / l.size }; Library.save(t, i.name.substringBeforeLast('.') + ".wav") } } }; return }
    Choice("Format", Video.codecs.map { it to if (Video.hardware(it)) it.label else "${it.label}, slow" }, codec) { codec = it }; Spacer(Modifier.height(4.dp)); Txt(when (codec) { Codec.H264 -> "Plays everywhere"; Codec.HEVC -> "About a third smaller. Some computers and chat apps cannot play it"; Codec.AV1 -> "Smallest. Only newer devices play it" }, style = Type.small, color = Ark.inkSoft); Spacer(Modifier.height(24.dp))
    Choice("Aim for", listOf("quality" to "Quality", "size" to "File size"), by) { by = it }; Spacer(Modifier.height(16.dp))
    if (by == "size") { Field(mb, "Largest file size in MB", number = true) { mb = it }; val lim = mb.replace(',', '.').toDoubleOrNull()?.let { (it * 1e6).toLong() }; val p = lim?.let { Fit.video(it, v.durationMs, v.width, v.height, min(v.fps, 60f), v.audio, codec, v.bitrate) }; Spacer(Modifier.height(8.dp)); Txt(if (lim == null) "Type a number" else if (p == null) "This video is too long for that size" else "${p.shortSide}p at ${p.fps.toInt()} fps, ${Fit.words(p)}", color = Ark.inkSoft)
        if (lim != null && p != null) Go("Compress") { Jobs.run("Compressing video") { j -> l.mapIndexed { n, i -> val (t, _) = Video.fit(i, lim, j, codec = codec, base = n.toFloat() / l.size, span = 1f / l.size); Library.save(t, i.name.substringBeforeLast('.') + " small.mp4") } } }; return }
    val s = min(v.width, v.height); Choice("Resolution", listOf(0 to "Original") + listOf(2160, 1440, 1080, 720, 480).filter { it < s }.map { it to "${it}p" }, short) { short = it }; Spacer(Modifier.height(24.dp))
    if (v.fps > 31) { Choice("Frame rate", listOf(0 to "Original", 30 to "30 fps"), fps) { fps = it }; Spacer(Modifier.height(24.dp)) }
    Slide("Quality", q, 5f..100f, origin = 50f) { q = it }; Switch("Keep sound", audio) { audio = it }
    fun plan(i: VideoInfo): VideoOut { val (w, h) = Fit.scaled(i.width, i.height, if (short == 0) min(i.width, i.height) else short); val f = if (fps == 0) i.fps else min(fps.toFloat(), i.fps); val bpp = codec.floor + (codec.plenty * 1.1 - codec.floor) * (q / 100.0).let { it * it * .6 + it * .4 }; return VideoOut(w, h, f, codec, min(bpp * w * h * f, max(i.bitrate * 1.15, 200_000.0)).toInt(), if (audio) 160_000 else 0) }
    val o = plan(v); Txt("${l[0].size.asSize()} becomes about ${((o.videoBitrate + if (v.audio) o.audioBitrate else 0) / 8.0 * v.durationMs / 1000).toLong().asSize()}", color = Ark.inkSoft)
    Go(if (l.size == 1) "Convert" else "Convert ${l.size}") { Jobs.run("Converting video") { j -> l.mapIndexed { n, i -> j.note = i.name; val x = plan(Video.info(i)); val t = App.work("v$n.mp4"); Video.export(Video.single(i.path, 0, 0, Develop(), 1f, if (audio) 1f else 0f, x), x.copy(keepLocation = true), t) { j.progress = (n + it) / l.size }; Library.save(t, i.name.substringBeforeLast('.') + ".mp4") } } }
}

@Composable
private fun ConvertAudio(l: List<Item>) { var w by remember { mutableStateOf(false) }; var r by remember { mutableIntStateOf(160) }; Choice("Format", listOf(false to "M4A", true to "WAV"), w) { w = it }; Spacer(Modifier.height(24.dp)); if (!w) Choice("Quality", listOf(64 to "64 kbit/s", 96 to "96", 128 to "128", 160 to "160", 256 to "256"), r) { r = it }; Spacer(Modifier.height(8.dp)); Txt("Android has no MP3 encoder. M4A plays on everything made in the last fifteen years and sounds better at the same size.", style = Type.small, color = Ark.inkSoft)
    Go("Convert") { Jobs.run("Converting sound") { j -> l.mapIndexed { n, i -> val e = if (w) "wav" else "m4a"; val t = App.work("s$n.$e"); if (w) Audio.wav(i, 0, 0, t) { j.progress = (n + it) / l.size } else Audio.m4a(i.path, 0, 0, r * 1000, 1f, t) { j.progress = (n + it) / l.size }; Library.save(t, i.name.substringBeforeLast('.') + "." + e) } } } }

@Composable
private fun ConvertPdf(l: List<Item>) { var w by remember { mutableStateOf("small") }; var lvl by remember { mutableIntStateOf(1) }; Choice("Do what", listOf("small" to "Compress", "img" to "Pages to pictures", "txt" to "Text only"), w) { w = it }; Spacer(Modifier.height(24.dp)); if (w == "small") { Choice("How much", listOf(0 to "A little", 1 to "Normal", 2 to "A lot"), lvl) { lvl = it }; Spacer(Modifier.height(8.dp)); Txt("Only the pictures inside are compressed. Text stays sharp and searchable.", style = Type.small, color = Ark.inkSoft) }
    Go("Convert") { Jobs.run("Converting PDF") { j -> withContext(Dispatchers.IO) { l.flatMap { i -> val stem = i.name.substringBeforeLast('.'); when (w) {
        "small" -> { val t = App.work("c.pdf"); val (s, q) = listOf(2200 to .8f, 1500 to .62f, 950 to .45f)[lvl]; Pdf.shrinkImages(i.file, s, q, t) { j.progress = it }; if (t.length() >= i.size * .97) { t.delete(); throw Problem("${i.name} is already as small as it gets") }; listOf(Library.save(t, "$stem small.pdf")) }
        "img" -> PdfView(android.os.ParcelFileDescriptor.open(i.file, android.os.ParcelFileDescriptor.MODE_READ_ONLY)).use { v -> (0 until v.pages).map { n -> val t = App.work("pg.jpg"); Images.encode(v.render(n, 2000)!!, ImageFormat.JPG, 90, t); j.progress = (n + 1f) / v.pages; Library.save(t, "$stem ${n + 1}.jpg") } }
        else -> { val x = Pdf.text(i.file); if (x.isBlank()) throw Problem("${i.name} holds no text. It is probably a scan."); val t = App.work("t.txt"); t.writeText(x); listOf(Library.save(t, "$stem.txt")) } } } } } } }

@Composable
private fun ConvertDocs(l: List<Item>) { Txt("Makes a simple PDF with the text, headings, tables and pictures. Exact page layout, headers and special fonts are not carried over.", color = Ark.inkSoft); Go("Make PDF") { Jobs.run("Making PDF") { j -> withContext(Dispatchers.IO) { l.mapIndexed { n, i -> val t = App.work("d.pdf"); Office.toPdf(Office.read(i), t); j.progress = (n + 1f) / l.size; Library.save(t, i.name.substringBeforeLast('.') + ".pdf") } } } } }

@Composable
fun SettingsScreen() {
    val nav = LocalNav.current; var edit by remember { mutableStateOf<Platform?>(null) }; var n by remember { mutableIntStateOf(0) }; var strip by remember { mutableStateOf(Prefs.stripLocation) }
    Column(Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding()) { TopBar("Settings", { nav.back() }); Hair()
        Column(Modifier.verticalScroll(rememberScrollState()).padding(24.dp)) {
            Txt("Sharing", style = Type.title); Switch("Remove location when sharing", strip) { strip = it; Prefs.stripLocation = it }
            Spacer(Modifier.height(24.dp)); Txt("Size limits", style = Type.title); Txt("As of December 2026. Apps change these now and then. Tap one to correct it.", style = Type.small, color = Ark.inkSoft); key(n) { Platforms.all.forEach { p -> Row2(null, p.name, p.note, trailing = { Txt(ShareFit.limit(p).asSize(), style = Type.digits, color = if (Prefs.limit(p.id) != null) Ark.accent else Ark.inkSoft) }) { edit = p }; Hair() } }
            Spacer(Modifier.height(24.dp)); Txt("Private by design", style = Type.title); Spacer(Modifier.height(8.dp)); Txt("Media has no internet permission, so Android blocks it from sending anything. There is no account, no tracking and no ads.", color = Ark.inkSoft); Spacer(Modifier.height(16.dp)); Txt("Exports are saved as new files in the Media folder under Pictures, Movies, Music or Documents. Originals are never overwritten.", color = Ark.inkSoft); Spacer(Modifier.height(16.dp)); Txt("Version ${app.media.BuildConfig.VERSION_NAME}", style = Type.small, color = Ark.inkFaint)
        } }
    edit?.let { p -> Ask(p.name, "Limit in MB (standard ${p.limit / 1_000_000})", "${ShareFit.limit(p) / 1_000_000}", number = true, onClose = { edit = null }) { t -> val v = t.replace(',', '.').toDoubleOrNull()?.let { (it * 1e6).toLong() }; Prefs.setLimit(p.id, v?.takeIf { it > 0 && it != p.limit }); n++ } }
}
