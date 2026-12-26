package app.media

import androidx.compose.runtime.Composable
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.mutableStateListOf
import app.media.data.Item
import app.media.data.Kind

sealed interface Screen {
    data object Home : Screen
    data class Folder(val path: String) : Screen
    data class View(val items: List<Item>, val start: Int) : Screen
    data class EditPhoto(val item: Item) : Screen
    data class EditVideo(val item: Item) : Screen
    data object ProjectList : Screen
    data class EditProject(val id: String, val add: List<Item> = emptyList()) : Screen
    data class ReadPdf(val item: Item) : Screen
    data class MarkPdf(val item: Item) : Screen
    data class ArrangePdf(val items: List<Item>) : Screen
    data class FormPdf(val item: Item) : Screen
    data class Doc(val item: Item) : Screen
    data class Listen(val item: Item) : Screen
    data class Share(val items: List<Item>) : Screen
    data class Convert(val items: List<Item>) : Screen
    data class Pick(val title: String, val kinds: Set<Kind>, val many: Boolean, val done: (List<Item>) -> Unit) : Screen
    data class PickFolder(val title: String, val done: (String) -> Unit) : Screen
    data object Trash : Screen
    data object Settings : Screen
    data object Search : Screen

    val isPicker get() = this is Pick || this is PickFolder
    val isEditor get() = this is EditPhoto || this is EditVideo || this is EditProject
}

/** One opened screen. The id keeps its saved state (scroll, page) apart from other screens of the same type. */
class Entry(val screen: Screen) { val id = next++; companion object { private var next = 0 } }

class Nav {
    val stack = mutableStateListOf(Entry(Screen.Home))
    val top get() = stack.last().screen
    /** Editors set this through [Guard] to ask before losing work. Returns true when it took care of the back press. */
    var guard: (() -> Boolean)? = null
    fun go(s: Screen) { guard = null; stack.add(Entry(s)) }
    fun back(force: Boolean = false): Boolean { if (!force && guard?.invoke() == true) return true; guard = null; if (stack.size <= 1) return false; stack.removeAt(stack.lastIndex); return true }
    fun swap(s: Screen) { guard = null; stack[stack.lastIndex] = Entry(s) }

    /** Opens anything with the right viewer. */
    fun open(i: Item, among: List<Item> = listOf(i)) = when (i.kind) {
        Kind.IMAGE, Kind.VIDEO -> { val l = among.filter { it.visual }; go(Screen.View(l, l.indexOfFirst { it.key == i.key }.coerceAtLeast(0))) }
        Kind.PDF -> go(Screen.ReadPdf(i)); Kind.AUDIO -> go(Screen.Listen(i)); else -> go(Screen.Doc(i))
    }
}
val LocalNav = compositionLocalOf<Nav> { error("no nav") }
val LocalEntry = compositionLocalOf { -1 }

/** Asks before the screen closes. A screen that is fading out may still recompose, so only the top one counts. */
@Composable
fun Guard(f: (() -> Boolean)?) { val nav = LocalNav.current; val id = LocalEntry.current; val top = nav.stack.last().id == id; SideEffect { if (top) nav.guard = f } }
