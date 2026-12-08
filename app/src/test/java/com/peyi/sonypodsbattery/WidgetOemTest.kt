package com.peyi.sonypodsbattery

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Test

class WidgetOemTest {
    @Test
    fun `detects OEM widget pinning quirks across manufacturers`() {
        assertEquals(PinQuirk.XIAOMI, WidgetOem.detect("Xiaomi"))
        assertEquals(PinQuirk.XIAOMI, WidgetOem.detect("Redmi"))
        assertEquals(PinQuirk.XIAOMI, WidgetOem.detect("POCO"))
        assertEquals(PinQuirk.OPPO_FAMILY, WidgetOem.detect("OnePlus"))
        assertEquals(PinQuirk.OPPO_FAMILY, WidgetOem.detect("OPPO"))
        assertEquals(PinQuirk.OPPO_FAMILY, WidgetOem.detect("realme"))
        assertEquals(PinQuirk.VIVO, WidgetOem.detect("vivo"))
        assertEquals(PinQuirk.VIVO, WidgetOem.detect("iQOO"))
        assertEquals(PinQuirk.HONOR_HUAWEI, WidgetOem.detect("HONOR"))
        assertEquals(PinQuirk.HONOR_HUAWEI, WidgetOem.detect("HUAWEI"))
        assertEquals(PinQuirk.NONE, WidgetOem.detect("Google"))
        assertEquals(PinQuirk.NONE, WidgetOem.detect("samsung"))
    }

    @Test
    fun `guidance returns text only for quirky OEMs`() {
        assertNotNull(WidgetOem.guidance(PinQuirk.XIAOMI))
        assertNotNull(WidgetOem.guidance(PinQuirk.OPPO_FAMILY))
        assertNotNull(WidgetOem.guidance(PinQuirk.VIVO))
        assertNotNull(WidgetOem.guidance(PinQuirk.HONOR_HUAWEI))
        assertNull(WidgetOem.guidance(PinQuirk.NONE))
    }
}
