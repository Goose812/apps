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
    val lock by i("M5.500 11h13v9h-13zM8.500 11V8a3.500 3.500 0 0 1 7 0v3")
}
