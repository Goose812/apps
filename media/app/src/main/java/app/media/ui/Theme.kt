@file:OptIn(ExperimentalTextApi::class)

package app.media.ui

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.selection.LocalTextSelectionColors
import androidx.compose.foundation.text.selection.TextSelectionColors
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.ExperimentalTextApi
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontVariation
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import androidx.compose.ui.unit.sp
import app.media.R as AppR

/**
 * The look of every app in the store, copied by hand from docs/shared/design.css. The names are the same as there
 * (--surface-2 is [surface2]), so a change is easy to bring over. Screens use these names, never colours of their own,
 * except on top of photos and video, which stay black and white.
 *
 * Each app has its own accent, under [data-app="media"] in the CSS: pink here. It marks what is chosen, active or the main thing to press. Red is for errors and deleting.
 */
@Immutable
data class ArkColors(
    val bg: Color, val surface: Color, val surface2: Color,
    val line: Color, val lineStrong: Color,
    val text: Color, val muted: Color,
    val accent: Color, val onAccent: Color, val ring: Color,
    val plus: Color, val minus: Color,
    val dark: Boolean,
)

val LightArk = ArkColors(
    bg = Color(0xFFFFFFFF), surface = Color(0xFFF6F6F7), surface2 = Color(0xFFEDEDEF),
    line = Color(0xFFE2E3E6), lineStrong = Color(0xFF85888F),
    text = Color(0xFF0B0B0C), muted = Color(0xFF5A5D66),
    accent = Color(0xFFE0559B), onAccent = Color(0xFF0B0B0C), ring = Color(0xFFE0559B).copy(alpha = .26f),
    plus = Color(0xFF0A6B22), minus = Color(0xFFC4161C),
    dark = false,
)
val DarkArk = ArkColors(
    bg = Color(0xFF0B0B0C), surface = Color(0xFF161618), surface2 = Color(0xFF212124),
    line = Color(0xFF2C2D31), lineStrong = Color(0xFF6B6E76),
    text = Color(0xFFF3F3F4), muted = Color(0xFFA0A2AA),
    accent = Color(0xFFF584B8), onAccent = Color(0xFF0B0B0C), ring = Color(0xFFF584B8).copy(alpha = .26f),
    plus = Color(0xFF5FCE7B), minus = Color(0xFFFF6B6B),
    dark = true,
)

/** --r, --r-s and --tap. */
val R = RoundedCornerShape(4.dp)
val RS = RoundedCornerShape(2.dp)
val Tap = 48.dp

private fun weights(font: Int) = FontFamily(listOf(400, 500, 600, 700).map { Font(font, FontWeight(it), variationSettings = FontVariation.Settings(FontVariation.weight(it))) })

/** --head, --body and --mono. */
val Head = weights(AppR.font.space_grotesk)
val Body = weights(AppR.font.inter)
val Mono = FontFamily(Font(AppR.font.dm_mono))

object Type {
    /** h1 */
    val display = TextStyle(fontFamily = Head, fontSize = 34.sp, lineHeight = 38.sp, fontWeight = FontWeight.Medium, letterSpacing = (-.02).em)
    /** h2, a little larger since it also heads sheets and sections */
    val title = TextStyle(fontFamily = Head, fontSize = 22.sp, lineHeight = 28.sp, fontWeight = FontWeight.Medium, letterSpacing = (-.005).em)
    val heading = TextStyle(fontFamily = Head, fontSize = 17.sp, lineHeight = 24.sp, fontWeight = FontWeight.Medium)
    val body = TextStyle(fontFamily = Body, fontSize = 16.sp, lineHeight = 24.sp, fontWeight = FontWeight.Normal)
    /** .btn */
    val button = TextStyle(fontFamily = Body, fontSize = 15.sp, lineHeight = 20.sp, fontWeight = FontWeight.SemiBold)
    val small = TextStyle(fontFamily = Body, fontSize = 14.sp, lineHeight = 20.sp, fontWeight = FontWeight.Normal)
    /** .label */
    val label = TextStyle(fontFamily = Body, fontSize = 13.sp, lineHeight = 18.sp, fontWeight = FontWeight.Medium)
    val micro = TextStyle(fontFamily = Body, fontSize = 12.sp, lineHeight = 16.sp, fontWeight = FontWeight.Normal)
    /** .num: every digit has the same width, so numbers stand still while you drag. */
    val digits = TextStyle(fontFamily = Mono, fontSize = 13.sp, lineHeight = 20.sp, fontWeight = FontWeight.Normal)
    val digitsMicro = digits.copy(fontSize = 11.sp, lineHeight = 16.sp)
}

val LocalArk = staticCompositionLocalOf { LightArk }
val Ark: ArkColors @Composable get() = LocalArk.current

/** [forceDark]: viewers and editors are always dark so colours are judged against a neutral surround. */
@Composable
fun ArkTheme(forceDark: Boolean = false, content: @Composable () -> Unit) {
    val c = if (forceDark || isSystemInDarkTheme()) DarkArk else LightArk
    val m = if (c.dark) darkColorScheme(primary = c.accent, onPrimary = c.onAccent, background = c.bg, surface = c.bg, onSurface = c.text, surfaceContainerLow = c.bg, error = c.minus)
    else lightColorScheme(primary = c.accent, onPrimary = c.onAccent, background = c.bg, surface = c.bg, onSurface = c.text, surfaceContainerLow = c.bg, error = c.minus)
    CompositionLocalProvider(LocalArk provides c) {
        MaterialTheme(colorScheme = m) { CompositionLocalProvider(LocalTextSelectionColors provides TextSelectionColors(c.accent, c.accent.copy(alpha = .4f)), content = content) }
    }
}
