package app.media.ui

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

/** Colours follow the look of volvocars.com: black on white, one very light grey surface, hairlines, one blue. */
@Immutable
data class ArkColors(
    val bg: Color, val surface: Color, val raised: Color, val ink: Color, val inkSoft: Color, val inkFaint: Color,
    val inverse: Color, val line: Color, val overlay: Color, val accent: Color, val danger: Color, val ok: Color, val warn: Color,
    val dark: Boolean,
)

val LightArk = ArkColors(
    bg = Color.White, surface = Color(0xFFFAFAFA), raised = Color(0xFFF0F0F0), ink = Color.Black, inkSoft = Color(0xFF5E5E5E),
    inkFaint = Color(0xFF787878), inverse = Color.White, line = Color(0x1F000000), overlay = Color(0x0A000000),
    accent = Color(0xFF0B2DED), danger = Color(0xFFCD2314), ok = Color(0xFF04771D), warn = Color(0xFFCE6700), dark = false,
)
val DarkArk = ArkColors(
    bg = Color.Black, surface = Color(0xFF171717), raised = Color(0xFF242424), ink = Color.White, inkSoft = Color(0xFF969696),
    inkFaint = Color(0xFF787878), inverse = Color.Black, line = Color(0x29FFFFFF), overlay = Color(0x14FFFFFF),
    accent = Color(0xFF6E85FF), danger = Color(0xFFEF6658), ok = Color(0xFF07CA31), warn = Color(0xFFFF9933), dark = true,
)

object Type {
    val display = TextStyle(fontSize = 34.sp, lineHeight = 40.sp, fontWeight = FontWeight.Normal)
    val title = TextStyle(fontSize = 24.sp, lineHeight = 32.sp, fontWeight = FontWeight.Normal)
    val heading = TextStyle(fontSize = 16.sp, lineHeight = 24.sp, fontWeight = FontWeight.SemiBold)
    val body = TextStyle(fontSize = 16.sp, lineHeight = 24.sp, fontWeight = FontWeight.Normal)
    val small = TextStyle(fontSize = 14.sp, lineHeight = 20.sp, fontWeight = FontWeight.Normal)
    val micro = TextStyle(fontSize = 12.sp, lineHeight = 16.sp, fontWeight = FontWeight.Normal)
    /** Numbers that change while you drag keep their width. */
    val digits = TextStyle(fontSize = 14.sp, lineHeight = 20.sp, fontWeight = FontWeight.Normal, fontFeatureSettings = "tnum")
}

val LocalArk = staticCompositionLocalOf { LightArk }
val Ark: ArkColors @Composable get() = LocalArk.current

/** [forceDark]: viewers and editors are always black so colours are judged against a neutral surround. */
@Composable
fun ArkTheme(forceDark: Boolean = false, content: @Composable () -> Unit) {
    val c = if (forceDark || isSystemInDarkTheme()) DarkArk else LightArk
    val m = if (c.dark) darkColorScheme(primary = c.ink, onPrimary = c.inverse, background = c.bg, surface = c.bg, onSurface = c.ink, surfaceContainerLow = c.surface, error = c.danger)
    else lightColorScheme(primary = c.ink, onPrimary = c.inverse, background = c.bg, surface = c.bg, onSurface = c.ink, surfaceContainerLow = c.bg, error = c.danger)
    CompositionLocalProvider(LocalArk provides c) { MaterialTheme(colorScheme = m, content = content) }
}
