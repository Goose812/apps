package app.remote

import app.remote.nfc.*
import org.junit.Assert.*
import org.junit.Test

class WscTest {
    @Test fun wifiThereAndBack() {
        for (w in listOf(Wifi("Test network", "a password"), Wifi("Öppet nät", ""))) assertEquals(w, readWifi(wifiBytes(w)))
        val b = wifiBytes(Wifi("ab", "12345678"))
        assertEquals("100e", b.take(2).joinToString("") { "%02x".format(it) })
        assertEquals(b.size - 4, b[2] * 256 + b[3])
    }
    @Test fun brokenTagsAreNotRead() { assertNull(readWifi(byteArrayOf(0x10, 0x0E, 0x7F, 0x7F, 1))); assertNull(readWifi(ByteArray(0))) }
    @Test fun links() {
        assertEquals("https://example.com", asLink(" example.com ")); assertEquals("tel:112", asLink("tel:112")); assertEquals("http://a.b/c", asLink("http://a.b/c"))
        assertNull(asLink("hello there")); assertNull(asLink("hello")); assertNull(asLink(""))
    }
}
