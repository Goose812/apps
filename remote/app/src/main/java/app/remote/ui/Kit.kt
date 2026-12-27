package app.remote.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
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
import app.remote.tr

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
        if (onBack != null) IconBtn(Ic.back, tr("Back", "Tillbaka"), onClick = onBack) else Spacer(Modifier.width(16.dp))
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
                Modifier.width(IntrinsicSize.Max).heightIn(min = 48.dp).clickable { onSelect(v) }.semantics { contentDescription = label + if (on) tr(", selected", ", vald") else "" }.padding(horizontal = 12.dp),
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
        Spacer(Modifier.height(8.dp)); PillOutline(tr("Cancel", "Avbryt"), Modifier.fillMaxWidth(), onClick = onClose)
    }
}

@Composable
fun Empty(title: String, body: String, modifier: Modifier = Modifier, action: @Composable (() -> Unit)? = null) =
    Column(modifier.fillMaxWidth().padding(24.dp, 48.dp)) {
        Txt(title, style = Type.title); Spacer(Modifier.height(8.dp)); Txt(body, color = Ark.muted)
        if (action != null) { Spacer(Modifier.height(24.dp)); action() }
    }
