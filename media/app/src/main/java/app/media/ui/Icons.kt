package app.media.ui

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.unit.dp

/** One icon family: 24 grid, 1.4 stroke, no fills. */
object Ic {
    private fun i(d: String) = lazy {
        ImageVector.Builder("i", 24.dp, 24.dp, 24f, 24f).addPath(
            PathParser().parsePathString(d).toNodes(), stroke = SolidColor(Color.Black), strokeLineWidth = 1.4f,
            strokeLineCap = StrokeCap.Round, strokeLineJoin = StrokeJoin.Round,
        ).build()
    }
    private fun c(x: Number, y: Number, r: Number) = "M${x.toFloat() - r.toFloat()} ${y}a$r $r 0 1 0 ${2 * r.toFloat()} 0a$r $r 0 1 0 ${-2 * r.toFloat()} 0"

    val photo by i("M4 5h16v14H4zM4 16l5-5 4 4 2.500-2.500L20 17" + c(15.5, 9, 1.3))
    val album by i("M4 8h16v11H4zM6 5h12M8 2.500h8")
    val folder by i("M3.500 6h6l2 2.500h9V19h-17z")
    val tools by i("M4 7h9M17 7h3M4 17h3M11 17h9" + c(15, 7, 2) + c(9, 17, 2))
    val lock by i("M5.500 11h13v9h-13zM8.500 11V8a3.500 3.500 0 0 1 7 0v3")
    val unlock by i("M5.500 11h13v9h-13zM8.500 11V8a3.500 3.500 0 0 1 6.800-1.200")
    val search by i(c(11, 11, 6.5) + "M16 16l4.500 4.500")
    val back by i("M20 12H4M10 6l-6 6 6 6")
    val close by i("M6 6l12 12M18 6L6 18")
    val check by i("M4.500 12.500l5 5L19.500 7")
    val more by i(c(5, 12, .6) + c(12, 12, .6) + c(19, 12, .6))
    val share by i("M12 15V3.500M7.500 8L12 3.500 16.500 8M5 12v8h14v-8")
    val trash by i("M4 6.500h16M9 6.500V4h6v2.500M6 6.500L7 20h10l1-13.500M10 10v6.500M14 10v6.500")
    val heart by i("M12 20s-7.500-4.600-7.500-10.200A4.300 4.300 0 0 1 12 7a4.300 4.300 0 0 1 7.500 2.800C19.500 15.400 12 20 12 20z")
    val edit by i("M4 20l1-4.500L16.500 4 20 7.500 8.500 19zM14 6.500l3.500 3.500")
    val info by i(c(12, 12, 8.5) + "M12 11v5.500M12 7.800v.2")
    val play by i("M7 4.500l12 7.500-12 7.500z")
    val pause by i("M8.500 5v14M15.500 5v14")
    val video by i("M3.500 6.500h12v11h-12zM15.500 10.500l5-3v9l-5-3")
    val film by i("M4 4.500h16v15H4zM8 4.500v15M16 4.500v15M4 9.500h4M4 14.500h4M16 9.500h4M16 14.500h4")
    val doc by i("M6 3.500h8l4 4v13H6zM14 3.500v4h4M9 12h6M9 15.500h6")
    val pdf by i("M4.500 3.500h11l4 4v13h-15zM15.500 3.500v4h4M7 17.500v-5h.8a1.500 1.500 0 0 1 0 3H7M11 12.500v5h.4a2 2 0 0 0 2-2v-1a2 2 0 0 0-2-2zM15.500 17.500v-5H17.500M15.500 15h1.600")
    val music by i("M9 17.500V5l10-2v12.500" + c(6.7, 17.5, 2.3) + c(16.7, 15.5, 2.3))
    val archive by i("M4 4.500h16v4H4zM5.500 8.500V20h13V8.500M10 12h4")
    val file by i("M6 3.500h8l4 4v13H6zM14 3.500v4h4")
    val crop by i("M7 2.500V17h14.500M2.500 7H17v14.500")
    val rotate by i("M19.500 12a7.500 7.500 0 1 1-2.500-5.600M19.500 3.500v4.500H15")
    val flip by i("M12 3v18M9 7l-5.500 10H9zM15 7l5.500 10H15z")
    val sun by i(c(12, 12, 4) + "M12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300L7 7M17 17l1.700 1.700M18.700 5.300L17 7M7 17l-1.700 1.700")
    val drop by i("M12 3.500s6 6.200 6 10.500a6 6 0 0 1-12 0C6 9.700 12 3.500 12 3.500z")
    val curve by i("M4 4v16h16M4 20c7 0 6-13 16-14")
    val wheel by i(c(12, 12, 8.5) + c(12, 12, 2.5) + "M12 3.500v6M4.600 16.200l5.200-3M19.400 16.200l-5.200-3")
    val mask by i("M3.500 5h17v14h-17z" + c(12, 12, 4))
    val layers by i("M12 3.500l9 5-9 5-9-5zM3.500 12.500L12 17l8.500-4.500M3.500 16.200l8.500 4.500 8.500-4.500")
    val brush by i("M20 4c-5 2-9 6-11 9.500l2 2C14.500 13.500 18 9 20 4zM8.500 14.500c-3 0-2.500 3.500-5 5 3.500 1 7.500 0 7-3.500")
    val heal by i("M8 15.500L15.500 8a3 3 0 0 1 4.200 4.200l-7.500 7.500A3 3 0 0 1 8 15.500zM4.300 7.800A3 3 0 0 1 8.500 4.300l2.500 2.500-4 4z")
    val text by i("M5 7V4.500h14V7M12 4.500v15M9 19.500h6")
    val scissors by i(c(6, 6.5, 2.5) + c(6, 17.5, 2.5) + "M8 8l12 10M8 16L20 6")
    val speed by i("M4.500 17.500a8.500 8.500 0 1 1 15 0M12 14l4-5")
    val volume by i("M4 9.500v5h3.500l5 4v-13l-5 4zM16 9a4.500 4.500 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11")
    val mute by i("M4 9.500v5h3.500l5 4v-13l-5 4zM16 9.500l5 5M21 9.500l-5 5")
    val plus by i("M12 4.500v15M4.500 12h15")
    val minus by i("M4.500 12h15")
    val undo by i("M8.500 5L4 9.500 8.500 14M4 9.500h10a5.500 5.500 0 0 1 0 11h-3")
    val redo by i("M15.500 5L20 9.500 15.500 14M20 9.500H10a5.500 5.500 0 0 0 0 11h3")
    val merge by i("M5 4v3c0 5 7 4 7 9v4M19 4v3c0 5-7 4-7 9M9 17.500l3 3 3-3")
    val split by i("M12 4v5c0 4-7 3-7 8v3M12 9c0 4 7 3 7 8v3M2.500 17.500L5 20l2.500-2.500M16.500 17.500L19 20l2.500-2.500")
    val compress by i("M12 3v6M9 6.500L12 9.500l3-3M12 21v-6M9 17.500l3-3 3 3M4 12h16")
    val convert by i("M4 8.500h15M15.500 5L19 8.500 15.500 12M20 15.500H5M8.500 12L5 15.500 8.500 19")
    val sign by i("M3.500 16c3-8 5-11 6.500-10s-3.500 9-2 10 3-5 4.500-5 0 4 1.500 4 2-1.500 3-1.500.8 1.500 3.500 1.500M3.500 20.500h17")
    val highlight by i("M9 14.500L17 4l4 3-8 10.500zM9 14.500l-2 4.500 6-1.500M3.500 21h11")
    val redact by i("M4 7h16v4.500H4zM4 15.500h10M4 19h7M5 7l4.500 4.500M9.500 7l4.500 4.500M14 7l4.500 4.500")
    val copy by i("M8.500 8.500h11v11h-11zM5 15.500H4.500v-11h11V5")
    val move by i("M3.500 6h6l2 2.500h9V19h-17zM9 13.700h6M12.700 11.200l2.500 2.500-2.500 2.500")
    val settings by i(c(12, 12, 3) + "M10.200 3h3.600l.5 2.600 1.900 1.100 2.500-.9 1.800 3.100-2 1.700v2.200l2 1.700-1.800 3.100-2.500-.9-1.900 1.100-.5 2.600h-3.600l-.5-2.600-1.900-1.100-2.500.9-1.800-3.100 2-1.700v-2.200l-2-1.700 1.800-3.100 2.500.9 1.900-1.100z")
    val eye by i("M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z" + c(12, 12, 2.8))
    val eyeOff by i("M4 4l16 16M9.500 6A9 9 0 0 1 12 5.500C18 5.500 21.500 12 21.500 12a17 17 0 0 1-3 3.700M6 7.600A16 16 0 0 0 2.500 12S6 18.500 12 18.500a9 9 0 0 0 4-.9")
    val next by i("M9 5l7 7-7 7")
    val prev by i("M15 5l-7 7 7 7")
    val down by i("M5 9l7 7 7-7")
    val up by i("M5 15l7-7 7 7")
    val magic by i("M4 20L15 9M17.500 3v4M15.500 5h4M19.500 11v3M18 12.500h3M9 3.500v3M7.500 5h3")
    val lasso by i("M12 4.500c5 0 8.500 2.200 8.500 5.500s-3.500 5.500-8.500 5.500S3.500 13.300 3.500 10 7 4.500 12 4.500zM7 14.500c-1.500 1.500-.5 3 1 3s2-1.500 1-2.500M8 17.500c0 1.500-1 3-3 3")
    val grid by i("M4 4h6.500v6.500H4zM13.500 4H20v6.500h-6.500zM4 13.500h6.500V20H4zM13.500 13.500H20V20h-6.500z")
    val clock by i(c(12, 12, 8.5) + "M12 7v5l3.500 2")
    val send by i("M20.500 3.500L3.500 10l7 3.500 3.500 7zM10.500 13.500l5-5")
    val home by i("M4 11l8-7 8 7v9H4zM10 20v-6h4v6")
    val phone by i("M7 2.500h10v19H7zM11 18.500h2")
    val waves by i("M4 12h1.500M7.500 8v8M11 5v14M14.500 8.500v7M18 10.500v3M20 12h.5")
    val cursor by i("M6 3.500l13 7.500-5.800 1.500L10 18.500z")
    val key by i(c(8, 15.5, 4) + "M11 12.500L20 3.500M16.500 7l3 3")
}
