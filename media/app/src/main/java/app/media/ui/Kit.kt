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
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.setProgress
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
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
    text: String, modifier: Modifier = Modifier, style: TextStyle = Type.body, color: Color = Ark.text,
    maxLines: Int = Int.MAX_VALUE, align: TextAlign? = null, underline: Boolean = false,
) = Text(text, modifier, color = color, style = style, maxLines = maxLines, overflow = TextOverflow.Ellipsis, textAlign = align,
    textDecoration = if (underline) TextDecoration.Underline else null)

@Composable
fun Icn(icon: ImageVector, label: String?, modifier: Modifier = Modifier, size: Dp = 24.dp, tint: Color = Ark.text) =
    Icon(icon, label, modifier.size(size), tint = tint)

@Composable
fun IconBtn(icon: ImageVector, label: String, modifier: Modifier = Modifier, tint: Color = Ark.text, enabled: Boolean = true, onClick: () -> Unit) =
    Box(modifier.size(48.dp).clip(R).clickable(enabled = enabled, onClickLabel = label, onClick = onClick).alpha(if (enabled) 1f else .3f), Alignment.Center) {
        Icn(icon, label, tint = tint)
    }

/** .btn, the main action on a screen. */
@Composable
fun Pill(text: String, modifier: Modifier = Modifier, icon: ImageVector? = null, enabled: Boolean = true, danger: Boolean = false, onClick: () -> Unit) =
    Row(
        modifier.height(Tap).alpha(if (enabled) 1f else .45f).clip(R).background(if (danger) Ark.minus else Ark.accent)
            .clickable(enabled = enabled, onClick = onClick).padding(horizontal = 20.dp),
        horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically,
    ) {
        val c = if (danger) Ark.bg else Ark.onAccent
        if (icon != null) { Icn(icon, null, size = 20.dp, tint = c); Spacer(Modifier.width(8.dp)) }
        Txt(text, style = Type.button, color = c, maxLines = 1)
    }

/** .btn.outline */
@Composable
fun PillOutline(text: String, modifier: Modifier = Modifier, icon: ImageVector? = null, enabled: Boolean = true, onClick: () -> Unit) =
    Row(
        modifier.height(Tap).alpha(if (enabled) 1f else .45f).clip(R).background(Ark.bg).border(1.dp, Ark.lineStrong, R)
            .clickable(enabled = enabled, onClick = onClick).padding(horizontal = 20.dp),
        horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically,
    ) {
        if (icon != null) { Icn(icon, null, size = 20.dp); Spacer(Modifier.width(8.dp)) }
        Txt(text, style = Type.button.copy(fontWeight = FontWeight.Medium), maxLines = 1)
    }

@Composable
fun LinkBtn(text: String, modifier: Modifier = Modifier, color: Color = Ark.text, onClick: () -> Unit) =
    Box(modifier.heightIn(min = 48.dp).clickable(onClick = onClick), Alignment.CenterStart) { Txt(text, style = Type.button.copy(fontWeight = FontWeight.Medium), color = color, underline = true) }

@Composable
fun Hair(modifier: Modifier = Modifier) = Box(modifier.fillMaxWidth().height(1.dp).background(Ark.line))

/** Outlined square tile with a line icon. */
@Composable
fun Tile(icon: ImageVector, title: String, note: String? = null, modifier: Modifier = Modifier, onClick: () -> Unit) =
    Column(modifier.clip(R).border(1.dp, Ark.line, R).clickable(onClick = onClick).padding(16.dp)) {
        Icn(icon, null)
        Spacer(Modifier.height(12.dp))
        Txt(title, style = Type.body.copy(fontWeight = FontWeight.Medium))
        if (note != null) { Spacer(Modifier.height(4.dp)); Txt(note, style = Type.small, color = Ark.muted) }
    }

@Composable
fun TopBar(title: String, onBack: (() -> Unit)? = null, modifier: Modifier = Modifier, actions: @Composable RowScope.() -> Unit = {}) =
    Row(modifier.fillMaxWidth().height(56.dp).padding(horizontal = 4.dp), verticalAlignment = Alignment.CenterVertically) {
        if (onBack != null) IconBtn(Ic.back, "Back", onClick = onBack) else Spacer(Modifier.width(16.dp))
        Txt(title, Modifier.weight(1f), style = Type.heading, maxLines = 1)
        actions()
    }

/** .tabs, the chosen one with a 2 dp bar in the accent colour. */
@Composable
fun <T> Tabs(items: List<Pair<T, String>>, selected: T, modifier: Modifier = Modifier, onSelect: (T) -> Unit) =
    Row(modifier.horizontalScroll(rememberScrollState()).padding(horizontal = 12.dp)) {
        items.forEach { (v, label) ->
            val on = v == selected
            Column(
                Modifier.width(IntrinsicSize.Max).heightIn(min = 48.dp).clickable { onSelect(v) }.semantics { contentDescription = label + if (on) ", selected" else "" }.padding(horizontal = 12.dp),
                verticalArrangement = Arrangement.Center,
            ) {
                Txt(label, style = Type.small.copy(fontWeight = FontWeight.Medium), color = if (on) Ark.text else Ark.muted, maxLines = 1)
                Spacer(Modifier.height(6.dp))
                Box(Modifier.fillMaxWidth().height(2.dp).background(if (on) Ark.accent else Color.Transparent))
            }
        }
    }

/** .chips button */
@Composable
fun Chip(text: String, on: Boolean, modifier: Modifier = Modifier, enabled: Boolean = true, onClick: () -> Unit) =
    Box(
        modifier.heightIn(min = 44.dp).alpha(if (enabled) 1f else .45f).clip(R).background(if (on) Ark.accent else Color.Transparent)
            .border(1.dp, if (on) Ark.accent else Ark.lineStrong, R).clickable(enabled = enabled, onClick = onClick).padding(horizontal = 14.dp, vertical = 8.dp),
        Alignment.Center,
    ) { Txt(text, style = if (on) Type.small.copy(fontWeight = FontWeight.SemiBold) else Type.small, color = if (on) Ark.onAccent else Ark.text, maxLines = 1) }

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
            Txt(format(value), style = Type.digits, color = if (value == origin) Ark.muted else Ark.text)
        }
        val ink = Ark.text; val line = Ark.lineStrong; val bg = Ark.bg; val acc = Ark.accent
        Canvas(Modifier.fillMaxWidth().height(22.dp)) {
            val y = size.height / 2; val pad = 7.dp.toPx(); val w = size.width - 2 * pad
            fun x(a: Float) = pad + (a - range.start) / span * w
            if (track != null) drawLine(track, Offset(pad, y), Offset(pad + w, y), 4.dp.toPx(), StrokeCap.Round)
            else {
                drawLine(line, Offset(pad, y), Offset(pad + w, y), 1.dp.toPx())
                drawLine(acc, Offset(x(origin), y), Offset(x(value), y), 3.dp.toPx())
            }
            fun knob(c: Color, w: Float, h: Float) = drawRoundRect(c, Offset(x(value) - w / 2, y - h / 2), Size(w, h), CornerRadius(2.dp.toPx()))
            knob(bg, 12.dp.toPx(), 22.dp.toPx()); knob(ink, 8.dp.toPx(), 18.dp.toPx())
        }
    }
}

@Composable
fun Switch(label: String, on: Boolean, note: String? = null, modifier: Modifier = Modifier, onChange: (Boolean) -> Unit) =
    Row(modifier.fillMaxWidth().heightIn(min = 56.dp).clickable { onChange(!on) }.semantics { contentDescription = "$label, ${if (on) "on" else "off"}" }, verticalAlignment = Alignment.CenterVertically) {
        Column(Modifier.weight(1f).padding(vertical = 8.dp)) { Txt(label); if (note != null) Txt(note, style = Type.small, color = Ark.muted) }
        Spacer(Modifier.width(16.dp))
        val p by animateFloatAsState(if (on) 1f else 0f, label = "switch")
        val acc = Ark.accent; val off = Ark.lineStrong; val knob = if (on) Ark.onAccent else Ark.lineStrong
        Canvas(Modifier.size(44.dp, 26.dp)) {
            val w = 1.dp.toPx(); val g = 4.dp.toPx(); val k = size.height - 2 * g
            if (on) drawRoundRect(acc, cornerRadius = CornerRadius(4.dp.toPx()))
            else drawRoundRect(off, Offset(w / 2, w / 2), Size(size.width - w, size.height - w), CornerRadius(4.dp.toPx()), Stroke(w))
            drawRoundRect(knob, Offset(g + p * (size.width - 2 * g - k), g), Size(k, k), CornerRadius(2.dp.toPx()))
        }
    }

@Composable
fun Field(
    value: String, label: String, modifier: Modifier = Modifier, password: Boolean = false, number: Boolean = false, single: Boolean = true, next: Boolean = false, enter: (() -> Unit)? = null,
    onChange: (String) -> Unit,
) {
  var focus by remember { mutableStateOf(false) }
  BasicTextField(
    value, onChange, modifier.fillMaxWidth().onFocusChanged { focus = it.isFocused }.semantics { contentDescription = label }, textStyle = (if (number) Type.body.copy(fontFamily = Mono) else Type.body).copy(color = Ark.text), singleLine = single,
    cursorBrush = SolidColor(Ark.accent),
    keyboardOptions = KeyboardOptions(
        keyboardType = if (password) KeyboardType.Password else if (number) KeyboardType.Decimal else KeyboardType.Text,
        imeAction = if (next) ImeAction.Next else if (single) ImeAction.Done else ImeAction.Default,
    ),
    keyboardActions = if (enter == null) androidx.compose.foundation.text.KeyboardActions.Default else androidx.compose.foundation.text.KeyboardActions(onDone = { enter() }),
    visualTransformation = if (password) PasswordVisualTransformation() else VisualTransformation.None,
    decorationBox = { inner -> // the label belongs to the field, so that a tap on it starts typing
        val ring = if (focus) Ark.ring else Color.Transparent
        Column {
            Txt(label, style = Type.label, color = Ark.muted); Spacer(Modifier.height(6.dp))
            Box(
                Modifier.fillMaxWidth().heightIn(min = Tap)
                    .drawBehind { val o = 1.5.dp.toPx(); drawRoundRect(ring, Offset(-o, -o), Size(size.width + 2 * o, size.height + 2 * o), CornerRadius(5.5.dp.toPx()), Stroke(2 * o)) }
                    .border(1.dp, if (focus) Ark.accent else Ark.lineStrong, R).padding(horizontal = 12.dp, vertical = 11.dp),
                Alignment.CenterStart,
            ) { inner() }
        }
    },
  )
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun Sheet(title: String?, onClose: () -> Unit, content: @Composable ColumnScope.() -> Unit) = ModalBottomSheet(
    onDismissRequest = onClose, sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true),
    shape = RoundedCornerShape(topStart = 4.dp, topEnd = 4.dp), containerColor = Ark.bg, contentColor = Ark.text, tonalElevation = 0.dp,
    dragHandle = { Box(Modifier.fillMaxWidth().padding(vertical = 10.dp), Alignment.Center) { Box(Modifier.size(32.dp, 2.dp).background(Ark.lineStrong)) } },
) {
    Column(Modifier.fillMaxWidth().imePadding().verticalScroll(rememberScrollState()).padding(start = 24.dp, end = 24.dp, bottom = 24.dp)) {
        if (title != null) { Txt(title, style = Type.title); Spacer(Modifier.height(16.dp)) }
        content()
    }
}

@Composable
fun Row2(icon: ImageVector?, title: String, note: String? = null, modifier: Modifier = Modifier, danger: Boolean = false, trailing: @Composable (() -> Unit)? = null, onClick: () -> Unit) =
    Row(modifier.fillMaxWidth().heightIn(min = 56.dp).clickable(onClick = onClick).padding(vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
        val c = if (danger) Ark.minus else Ark.text
        if (icon != null) { Icn(icon, null, tint = c); Spacer(Modifier.width(16.dp)) }
        Column(Modifier.weight(1f)) { Txt(title, color = c, maxLines = 2); if (note != null) Txt(note, style = Type.small, color = Ark.muted) }
        if (trailing != null) { Spacer(Modifier.width(12.dp)); trailing() }
    }

/** The dialog box: thin line, no shadow. */
@Composable
fun Modifier.dialog() = clip(R).background(Ark.bg).border(1.dp, Ark.line, R).padding(24.dp)

@Composable
fun Confirm(title: String, body: String, action: String, danger: Boolean = false, onClose: () -> Unit, onYes: () -> Unit) = Dialog(onClose) {
    Column(Modifier.fillMaxWidth().dialog()) {
        Txt(title, style = Type.title); Spacer(Modifier.height(12.dp)); Txt(body, color = Ark.muted); Spacer(Modifier.height(24.dp))
        Pill(action, Modifier.fillMaxWidth(), danger = danger) { onClose(); onYes() }
        Spacer(Modifier.height(8.dp)); PillOutline("Cancel", Modifier.fillMaxWidth(), onClick = onClose)
    }
}

@Composable
fun Ask(title: String, label: String, initial: String = "", action: String = "Save", password: Boolean = false, number: Boolean = false, body: String? = null, onClose: () -> Unit, onYes: (String) -> Unit) = Dialog(onClose) {
    var t by remember { mutableStateOf(initial) }
    Column(Modifier.fillMaxWidth().dialog()) {
        Txt(title, style = Type.title); Spacer(Modifier.height(12.dp))
        if (body != null) { Txt(body, color = Ark.muted); Spacer(Modifier.height(16.dp)) }
        Field(t, label, password = password, number = number, enter = { if (t.isNotBlank()) { onClose(); onYes(t) } }) { t = it }; Spacer(Modifier.height(24.dp))
        Pill(action, Modifier.fillMaxWidth(), enabled = t.isNotBlank()) { onClose(); onYes(t) }
        Spacer(Modifier.height(8.dp)); PillOutline("Cancel", Modifier.fillMaxWidth(), onClick = onClose)
    }
}

@Composable
fun Empty(title: String, body: String, modifier: Modifier = Modifier, action: @Composable (() -> Unit)? = null) =
    Column(modifier.fillMaxWidth().padding(24.dp, 48.dp)) {
        Txt(title, style = Type.title); Spacer(Modifier.height(8.dp)); Txt(body, color = Ark.muted)
        if (action != null) { Spacer(Modifier.height(24.dp)); action() }
    }

@Composable
fun Bar(progress: Float?, modifier: Modifier = Modifier) {
    val ink = Ark.accent; val line = Ark.line
    val t = if (progress == null) androidx.compose.animation.core.rememberInfiniteTransition(label = "bar").let {
        val p by it.animateFloat(0f, 1f, androidx.compose.animation.core.infiniteRepeatable(androidx.compose.animation.core.tween(1200)), label = "bar"); p } else 0f
    Canvas(modifier.fillMaxWidth().height(2.dp)) {
        drawRect(line)
        if (progress != null) drawRect(ink, size = size.copy(width = size.width * progress.coerceIn(0f, 1f)))
        else drawRect(ink, topLeft = Offset(size.width * (t * 1.3f - .3f), 0f), size = size.copy(width = size.width * .3f))
    }
}
