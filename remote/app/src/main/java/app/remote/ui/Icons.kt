package app.remote.ui

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.unit.dp

/** One icon family: 24 grid, 1.4 stroke, no fills. The same as in Media, plus those of a remote. */
object Ic {
    private fun i(d: String) = lazy {
        ImageVector.Builder("i", 24.dp, 24.dp, 24f, 24f).addPath(
            PathParser().parsePathString(d).toNodes(), stroke = SolidColor(Color.Black), strokeLineWidth = 1.4f,
            strokeLineCap = StrokeCap.Round, strokeLineJoin = StrokeJoin.Round,
        ).build()
    }
    private fun c(x: Number, y: Number, r: Number) = "M${x.toFloat() - r.toFloat()} ${y}a$r $r 0 1 0 ${2 * r.toFloat()} 0a$r $r 0 1 0 ${-2 * r.toFloat()} 0"

    val remote by i("M8.500 9h7v12h-7zM10.500 17.500h3M9 5.800a4.500 4.500 0 0 1 6 0M6.500 3.200a8 8 0 0 1 11 0" + c(12, 12.5, 1.3))
    val tag by i("M4 4.500h16v15H4zM8 9.500c1.200 1.500 1.200 3.500 0 5M11 8c2 2.400 2 5.600 0 8M14 6.500c2.800 3.400 2.800 7.600 0 11")
    val phone by i("M7 2.500h10v19H7zM10.500 18.500h3")
    val back by i("M20 12H4M10 6l-6 6 6 6")
    val close by i("M6 6l12 12M18 6L6 18")
    val check by i("M4.500 12.500l5 5L19.500 7")
    val more by i(c(5, 12, .6) + c(12, 12, .6) + c(19, 12, .6))
    val edit by i("M4 20l1-4.500L16.500 4 20 7.500 8.500 19zM14 6.500l3.500 3.500")
    val info by i(c(12, 12, 8.5) + "M12 11v5.500M12 7.800v.2")
    val plus by i("M12 5v14M5 12h14")
    val minus by i("M5 12h14")
    val right by i("M9 5l7 7-7 7")
    val left by i("M15 5l-7 7 7 7")
    val up by i("M5 15l7-7 7 7")
    val down by i("M5 9l7 7 7-7")
    val power by i("M12 3.500v8M7.300 6.300a7.500 7.500 0 1 0 9.400 0")
    val input by i("M13 4.500h7v15h-7M3.500 12H14M10 8l4 4-4 4")
    val mute by i("M4 9.500v5h3.500l5 4v-13l-5 4zM16 9.500l5 5M21 9.500l-5 5")
    val home by i("M4 11l8-7 8 7M6 9.500V20h12V9.500")
    val menu by i("M4.500 7h15M4.500 12h15M4.500 17h15")
    val exit by i("M6 6l12 12M18 6L6 18")
    val play by i("M7 4.500l12 7.500-12 7.500z")
    val pause by i("M8.500 5v14M15.500 5v14")
    val playPause by i("M4 6l8 6-8 6zM15.500 6v12M19.500 6v12")
    val stop by i("M6 6h12v12H6z")
    val rew by i("M12 6l-8 6 8 6zM20 6l-8 6 8 6z")
    val ff by i("M12 6l8 6-8 6zM4 6l8 6-8 6z")
    val prev by i("M18 6l-9 6 9 6zM6 6v12")
    val next by i("M6 6l9 6-9 6zM18 6v12")
    val rec by i(c(12, 12, 5.5))
    // The parts of a phone
    val card by i("M3 6h18v12.500H3zM3 10h18M6.500 15h3.500")
    val bt by i("M7 7.500l10 9-5 4.500V3l5 4.500-10 9")
    val find by i(c(12, 12, 7) + c(12, 12, 1.8) + "M12 2.500V7M12 17v4.500M2.500 12H7M17 12h4.500")
    val usb by i("M9 3h6v5.500H9zM7 8.500h10v6.500a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3zM12 18v3.500")
    val screen by i("M3 5h18v11.500H3zM8.500 20h7M12 16.500V20")
    val ears by i("M4 14.500V12a8 8 0 0 1 16 0v2.500M4 14h3.500v6H4zM20 14h-3.500v6H20z")
    val sim by i("M6 3h8l4 4v14H6zM9 11h6v6H9z")
    val level by i("M2.500 8.500h19v7h-19zM8.500 8.500v7M15.500 8.500v7" + c(12, 12, 1.6))
    val turn by i("M19.500 12a7.500 7.500 0 1 1-2.200-5.300M17.500 2.800v4h-4" + c(12, 12, 1.6))
    val compass by i(c(12, 12, 8.5) + "M16 8l-2.500 5.500L8 16l2.500-5.500z")
    val sun by i(c(12, 12, 3.8) + "M12 2.500V5M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300L7 7M17 17l1.700 1.700M18.700 5.300L17 7M7 17l-1.700 1.700")
    val near by i("M4.500 3h6v18h-6zM14 9a4.500 4.500 0 0 1 0 6M17 6.500a8.500 8.500 0 0 1 0 11")
    val gauge by i(c(12, 12, 8.5) + "M12 12l3.500-4M6.500 12h1M12 6.500v1M16.500 12h1")
    val stairs by i("M3 19.500h4.500V15H12v-4.500h4.500V6H21")
    val cube by i("M12 3l8 4.500v9L12 21l-8-4.500v-9zM12 12l8-4.500M12 12L4 7.500M12 12v9")
    val scan by i("M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M12 8l3.500 2v4L12 16l-3.500-2v-4z")
    val bulb by i("M9.300 17.500h5.400M10.300 20.500h3.400M9.300 17.500c0-1.600-.700-2.300-1.500-3.200a5.900 5.900 0 1 1 8.400 0c-.800.900-1.500 1.600-1.500 3.200")
    val torch by i("M8 3h8v3.500L14 10v11h-4V10L8 6.500zM12 13v2")
    val shake by i("M8 4h8v16H8zM4.500 8.500v7M19.500 8.500v7")
    val finger by i("M5.500 14.500c.300-1 .400-1.700.400-2.500a6.100 6.100 0 0 1 12.200 0c0 1.500-.100 3-.400 4.500M8.500 18c.600-2 .600-4 .600-6a2.900 2.900 0 0 1 5.800 0c0 3-.300 5.500-1.200 8M12 12c0 3-.200 6-1 8.500")
    // How sure we are, always in a circle
    val sureYes by i(c(12, 12, 8.5) + "M8 12.300l2.800 2.800L16 9.500")
    val sureSaid by i(c(12, 12, 8.5))
    val sureTry by i(c(12, 12, 8.5) + "M9.600 9.800a2.400 2.400 0 1 1 3.400 2.200c-.700.300-1 .800-1 1.600M12 16.300v.2")
    val sureNo by i(c(12, 12, 8.5) + "M9 9l6 6M15 9l-6 6")
    val sureOff by i(c(12, 12, 8.5) + "M6 6l12 12")
    val sureCant by i(c(12, 12, 8.5) + "M8.500 12h7")
    val lock by i("M5.500 11h13v9h-13zM8.500 11V8a3.500 3.500 0 0 1 7 0v3")
}
