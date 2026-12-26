package app.media.ui

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.setProgress
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import kotlin.math.abs
import kotlin.math.roundToInt

@Composable
fun Txt(
    text: String, modifier: Modifier = Modifier, style: TextStyle = Type.body, color: Color = Ark.ink,
    maxLines: Int = Int.MAX_VALUE, align: TextAlign? = null, underline: Boolean = false,
) = Text(text, modifier, color = color, style = style, maxLines = maxLines, overflow = TextOverflow.Ellipsis, textAlign = align,
    textDecoration = if (underline) TextDecoration.Underline else null)

@Composable
fun Icn(icon: ImageVector, label: String?, modifier: Modifier = Modifier, size: Dp = 24.dp, tint: Color = Ark.ink) =
    Icon(icon, label, modifier.size(size), tint = tint)

@Composable
fun IconBtn(icon: ImageVector, label: String, modifier: Modifier = Modifier, tint: Color = Ark.ink, enabled: Boolean = true, onClick: () -> Unit) =
    Box(modifier.size(48.dp).clip(CircleShape).clickable(enabled = enabled, onClickLabel = label, onClick = onClick).alpha(if (enabled) 1f else .3f), Alignment.Center) {
        Icn(icon, label, tint = tint)
    }

/** The main action on a screen. Black pill, as on the site. */
@Composable
fun Pill(text: String, modifier: Modifier = Modifier, icon: ImageVector? = null, enabled: Boolean = true, danger: Boolean = false, onClick: () -> Unit) =
    Row(
        modifier.height(48.dp).alpha(if (enabled) 1f else .3f).clip(CircleShape).background(if (danger) Ark.danger else Ark.ink)
            .clickable(enabled = enabled, onClick = onClick).padding(horizontal = 24.dp),
        horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically,
    ) {
        val c = if (danger) Color.White else Ark.inverse
        if (icon != null) { Icn(icon, null, size = 20.dp, tint = c); Spacer(Modifier.width(8.dp)) }
        Txt(text, color = c, maxLines = 1)
    }

@Composable
fun PillOutline(text: String, modifier: Modifier = Modifier, icon: ImageVector? = null, enabled: Boolean = true, onClick: () -> Unit) =
    Row(
        modifier.height(48.dp).alpha(if (enabled) 1f else .3f).clip(CircleShape).border(1.dp, Ark.ink, CircleShape)
            .clickable(enabled = enabled, onClick = onClick).padding(horizontal = 24.dp),
        horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically,
    ) {
        if (icon != null) { Icn(icon, null, size = 20.dp); Spacer(Modifier.width(8.dp)) }
        Txt(text, maxLines = 1)
    }

@Composable
fun LinkBtn(text: String, modifier: Modifier = Modifier, color: Color = Ark.ink, onClick: () -> Unit) =
    Box(modifier.heightIn(min = 48.dp).clickable(onClick = onClick), Alignment.CenterStart) { Txt(text, color = color, underline = true) }

@Composable
fun Hair(modifier: Modifier = Modifier) = Box(modifier.fillMaxWidth().height(1.dp).background(Ark.line))

/** Light grey square tile with a line icon and an underlined label. */
@Composable
fun Tile(icon: ImageVector, title: String, note: String? = null, modifier: Modifier = Modifier, onClick: () -> Unit) =
    Column(modifier.background(Ark.surface).clickable(onClick = onClick).padding(20.dp)) {
        Icn(icon, null)
        Spacer(Modifier.height(12.dp))
        Txt(title, underline = true)
        if (note != null) { Spacer(Modifier.height(4.dp)); Txt(note, style = Type.small, color = Ark.inkSoft) }
    }

@Composable
fun TopBar(title: String, onBack: (() -> Unit)? = null, modifier: Modifier = Modifier, actions: @Composable RowScope.() -> Unit = {}) =
    Row(modifier.fillMaxWidth().height(56.dp).padding(horizontal = 4.dp), verticalAlignment = Alignment.CenterVertically) {
        if (onBack != null) IconBtn(Ic.back, "Back", onClick = onBack) else Spacer(Modifier.width(16.dp))
        Txt(title, Modifier.weight(1f), style = Type.heading, maxLines = 1)
        actions()
    }

/** Text tabs, the chosen one underlined with a 2 dp bar. */
@Composable
fun <T> Tabs(items: List<Pair<T, String>>, selected: T, modifier: Modifier = Modifier, onSelect: (T) -> Unit) =
    Row(modifier.horizontalScroll(rememberScrollState()).padding(horizontal = 12.dp)) {
        items.forEach { (v, label) ->
            val on = v == selected
            Column(
                Modifier.width(IntrinsicSize.Max).heightIn(min = 48.dp).clickable { onSelect(v) }.semantics { contentDescription = label + if (on) ", selected" else "" }.padding(horizontal = 12.dp),
                verticalArrangement = Arrangement.Center,
            ) {
                Txt(label, style = Type.small, color = if (on) Ark.ink else Ark.inkSoft, maxLines = 1)
                Spacer(Modifier.height(6.dp))
                Box(Modifier.fillMaxWidth().height(2.dp).background(if (on) Ark.ink else Color.Transparent))
            }
        }
    }

@Composable
fun Chip(text: String, on: Boolean, modifier: Modifier = Modifier, enabled: Boolean = true, onClick: () -> Unit) =
    Box(
        modifier.heightIn(min = 40.dp).alpha(if (enabled) 1f else .35f).clip(CircleShape).background(if (on) Ark.ink else Color.Transparent)
            .border(1.dp, if (on) Ark.ink else Ark.line, CircleShape).clickable(enabled = enabled, onClick = onClick).padding(horizontal = 16.dp, vertical = 8.dp),
        Alignment.Center,
    ) { Txt(text, style = Type.small, color = if (on) Ark.inverse else Ark.ink, maxLines = 1) }

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun <T> Choice(label: String?, items: List<Pair<T, String>>, selected: T?, modifier: Modifier = Modifier, enabled: (T) -> Boolean = { true }, onSelect: (T) -> Unit) =
    Column(modifier.fillMaxWidth()) {
        if (label != null) { Txt(label, style = Type.heading); Spacer(Modifier.height(8.dp)) }
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            items.forEach { (v, t) -> Chip(t, v == selected, enabled = enabled(v)) { onSelect(v) } }
        }
    }

/**
 * Editor slider. Drag anywhere on the row, double-tap to reset. The bar grows from [origin] so that
 * a two-sided setting shows which way it was moved.
 */
@Composable
fun Slide(
    label: String, value: Float, range: ClosedFloatingPointRange<Float>, modifier: Modifier = Modifier, origin: Float = 0f.coerceIn(range),
    track: Brush? = null, enabled: Boolean = true, format: (Float) -> String = { v -> v.roundToInt().let { if (it > 0 && range.start < 0) "+$it" else "$it" } },
    onDone: () -> Unit = {}, onChange: (Float) -> Unit,
) {
    val v by rememberUpdatedState(value)
    val change by rememberUpdatedState(onChange)
    val done by rememberUpdatedState(onDone)
    val span = range.endInclusive - range.start
    Column(
        modifier.fillMaxWidth().alpha(if (enabled) 1f else .35f)
            .semantics(mergeDescendants = true) {
                contentDescription = label
                progressBarRangeInfo = ProgressBarRangeInfo(v, range)
                setProgress { change(it.coerceIn(range)); done(); true }
            }
            .pointerInput(range, enabled) { if (enabled) detectTapGestures(onDoubleTap = { change(origin); done() }) }
            .pointerInput(range, enabled) {
                if (!enabled) return@pointerInput
                var acc = 0f
                detectHorizontalDragGestures(onDragStart = { acc = v }, onDragEnd = { done() }, onDragCancel = { done() }) { ch, dx ->
                    ch.consume()
                    acc = (acc + dx / size.width * span).coerceIn(range)
                    // small magnet at the origin, so zero is easy to hit
                    change(if (abs(acc - origin) < span * .008f) origin else acc)
                }
            }
            .padding(vertical = 8.dp),
    ) {
        Row(Modifier.fillMaxWidth()) {
            Txt(label, Modifier.weight(1f), style = Type.small, maxLines = 1)
            Txt(format(value), style = Type.digits, color = if (value == origin) Ark.inkSoft else Ark.ink)
        }
        val ink = Ark.ink; val line = Ark.line; val bg = Ark.bg
        Canvas(Modifier.fillMaxWidth().height(22.dp)) {
            val y = size.height / 2; val pad = 7.dp.toPx(); val w = size.width - 2 * pad
            fun x(a: Float) = pad + (a - range.start) / span * w
            if (track != null) drawLine(track, Offset(pad, y), Offset(pad + w, y), 4.dp.toPx(), StrokeCap.Round)
            else {
                drawLine(line, Offset(pad, y), Offset(pad + w, y), 2.dp.toPx(), StrokeCap.Round)
                drawLine(ink, Offset(x(origin), y), Offset(x(value), y), 2.dp.toPx())
            }
            drawCircle(bg, 8.dp.toPx(), Offset(x(value), y)); drawCircle(ink, 6.dp.toPx(), Offset(x(value), y))
        }
    }
}

@Composable
fun Switch(label: String, on: Boolean, note: String? = null, modifier: Modifier = Modifier, onChange: (Boolean) -> Unit) =
    Row(modifier.fillMaxWidth().heightIn(min = 56.dp).clickable { onChange(!on) }.semantics { contentDescription = "$label, ${if (on) "on" else "off"}" }, verticalAlignment = Alignment.CenterVertically) {
        Column(Modifier.weight(1f).padding(vertical = 8.dp)) { Txt(label); if (note != null) Txt(note, style = Type.small, color = Ark.inkSoft) }
        Spacer(Modifier.width(16.dp))
        val p by animateFloatAsState(if (on) 1f else 0f, label = "switch")
        val ink = Ark.ink; val off = Ark.inkFaint; val inv = Ark.inverse
        Canvas(Modifier.size(44.dp, 26.dp)) {
            val r = size.height / 2
            drawRoundRect(if (on) ink else off, cornerRadius = androidx.compose.ui.geometry.CornerRadius(r))
            drawCircle(inv, r - 3.dp.toPx(), Offset(r + p * (size.width - 2 * r), r))
        }
    }

@Composable
fun Field(
    value: String, label: String, modifier: Modifier = Modifier, password: Boolean = false, number: Boolean = false, single: Boolean = true, next: Boolean = false, enter: (() -> Unit)? = null,
    onChange: (String) -> Unit,
) = BasicTextField(
    value, onChange, modifier.fillMaxWidth().semantics { contentDescription = label }, textStyle = Type.body.copy(color = Ark.ink), singleLine = single,
    cursorBrush = SolidColor(Ark.accent),
    keyboardOptions = KeyboardOptions(
        keyboardType = if (password) KeyboardType.Password else if (number) KeyboardType.Decimal else KeyboardType.Text,
        imeAction = if (next) ImeAction.Next else if (single) ImeAction.Done else ImeAction.Default,
    ),
    keyboardActions = if (enter == null) androidx.compose.foundation.text.KeyboardActions.Default else androidx.compose.foundation.text.KeyboardActions(onDone = { enter() }),
    visualTransformation = if (password) PasswordVisualTransformation() else VisualTransformation.None,
    decorationBox = { inner -> // the label belongs to the field, so that a tap on it starts typing
        Column { Txt(label, style = Type.small, color = Ark.inkSoft); Box(Modifier.fillMaxWidth().padding(vertical = 10.dp)) { inner() }; Box(Modifier.fillMaxWidth().height(1.dp).background(Ark.ink)) }
    },
)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun Sheet(title: String?, onClose: () -> Unit, content: @Composable ColumnScope.() -> Unit) = ModalBottomSheet(
    onDismissRequest = onClose, sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true),
    shape = RoundedCornerShape(topStart = 8.dp, topEnd = 8.dp), containerColor = if (Ark.dark) Ark.surface else Ark.bg, contentColor = Ark.ink, tonalElevation = 0.dp,
    dragHandle = { Box(Modifier.fillMaxWidth().padding(vertical = 10.dp), Alignment.Center) { Box(Modifier.size(32.dp, 3.dp).clip(CircleShape).background(Ark.line)) } },
) {
    Column(Modifier.fillMaxWidth().imePadding().verticalScroll(rememberScrollState()).padding(start = 24.dp, end = 24.dp, bottom = 24.dp)) {
        if (title != null) { Txt(title, style = Type.title); Spacer(Modifier.height(16.dp)) }
        content()
    }
}

@Composable
fun Row2(icon: ImageVector?, title: String, note: String? = null, modifier: Modifier = Modifier, danger: Boolean = false, trailing: @Composable (() -> Unit)? = null, onClick: () -> Unit) =
    Row(modifier.fillMaxWidth().heightIn(min = 56.dp).clickable(onClick = onClick).padding(vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
        val c = if (danger) Ark.danger else Ark.ink
        if (icon != null) { Icn(icon, null, tint = c); Spacer(Modifier.width(16.dp)) }
        Column(Modifier.weight(1f)) { Txt(title, color = c, maxLines = 2); if (note != null) Txt(note, style = Type.small, color = Ark.inkSoft) }
        if (trailing != null) trailing()
    }

@Composable
fun Confirm(title: String, body: String, action: String, danger: Boolean = false, onClose: () -> Unit, onYes: () -> Unit) = Dialog(onClose) {
    Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(4.dp)).background(if (Ark.dark) Ark.raised else Ark.bg).padding(24.dp)) {
        Txt(title, style = Type.title); Spacer(Modifier.height(12.dp)); Txt(body, color = Ark.inkSoft); Spacer(Modifier.height(24.dp))
        Pill(action, Modifier.fillMaxWidth(), danger = danger) { onClose(); onYes() }
        Spacer(Modifier.height(8.dp)); PillOutline("Cancel", Modifier.fillMaxWidth(), onClick = onClose)
    }
}

@Composable
fun Ask(title: String, label: String, initial: String = "", action: String = "Save", password: Boolean = false, number: Boolean = false, body: String? = null, onClose: () -> Unit, onYes: (String) -> Unit) = Dialog(onClose) {
    var t by remember { mutableStateOf(initial) }
    Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(4.dp)).background(if (Ark.dark) Ark.raised else Ark.bg).padding(24.dp)) {
        Txt(title, style = Type.title); Spacer(Modifier.height(12.dp))
        if (body != null) { Txt(body, color = Ark.inkSoft); Spacer(Modifier.height(16.dp)) }
        Field(t, label, password = password, number = number, enter = { if (t.isNotBlank()) { onClose(); onYes(t) } }) { t = it }; Spacer(Modifier.height(24.dp))
        Pill(action, Modifier.fillMaxWidth(), enabled = t.isNotBlank()) { onClose(); onYes(t) }
        Spacer(Modifier.height(8.dp)); PillOutline("Cancel", Modifier.fillMaxWidth(), onClick = onClose)
    }
}

@Composable
fun Empty(title: String, body: String, modifier: Modifier = Modifier, action: @Composable (() -> Unit)? = null) =
    Column(modifier.fillMaxWidth().padding(24.dp, 48.dp)) {
        Txt(title, style = Type.title); Spacer(Modifier.height(8.dp)); Txt(body, color = Ark.inkSoft)
        if (action != null) { Spacer(Modifier.height(24.dp)); action() }
    }

@Composable
fun Bar(progress: Float?, modifier: Modifier = Modifier) {
    val ink = Ark.ink; val line = Ark.line
    val t = if (progress == null) androidx.compose.animation.core.rememberInfiniteTransition(label = "bar").let {
        val p by it.animateFloat(0f, 1f, androidx.compose.animation.core.infiniteRepeatable(androidx.compose.animation.core.tween(1200)), label = "bar"); p } else 0f
    Canvas(modifier.fillMaxWidth().height(2.dp)) {
        drawRect(line)
        if (progress != null) drawRect(ink, size = size.copy(width = size.width * progress.coerceIn(0f, 1f)))
        else drawRect(ink, topLeft = Offset(size.width * (t * 1.3f - .3f), 0f), size = size.copy(width = size.width * .3f))
    }
}
