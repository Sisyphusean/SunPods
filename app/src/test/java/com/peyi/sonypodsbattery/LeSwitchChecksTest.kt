package com.peyi.sonypodsbattery

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class LeSwitchChecksTest {
    @Test fun `allLePaired requires every LE address to be bonded`() {
        val leAddrs = listOf("C2:74:EC:09:10:F8", "80:99:E7:CA:C8:22")
        assertFalse(LeSwitchChecks.allLePaired(emptyList(), leAddrs))
        assertFalse(LeSwitchChecks.allLePaired(leAddrs, listOf("C2:74:EC:09:10:F8")))
        assertTrue(LeSwitchChecks.allLePaired(leAddrs, listOf("c2:74:ec:09:10:f8", "80:99:E7:CA:C8:22")))
    }

    @Test fun `expectedLeCount and allLeConnected handle earbuds vs headphones`() {
        assertEquals(2, LeSwitchChecks.expectedLeCount(EarbudModel.WF_1000XM5))
        assertEquals(2, LeSwitchChecks.expectedLeCount(EarbudModel.WF_1000XM6))
        assertEquals(1, LeSwitchChecks.expectedLeCount(EarbudModel.WH_1000XM6))

        assertFalse(LeSwitchChecks.allLeConnected(0, EarbudModel.WF_1000XM5))
        assertFalse(LeSwitchChecks.allLeConnected(1, EarbudModel.WF_1000XM5))
        assertTrue(LeSwitchChecks.allLeConnected(2, EarbudModel.WF_1000XM5))
        assertTrue(LeSwitchChecks.allLeConnected(2, EarbudModel.WF_1000XM6))
        assertTrue(LeSwitchChecks.allLeConnected(1, EarbudModel.WH_1000XM6))
    }

    @Test fun `effectiveLeMode prefers live link and falls back to saved setting`() {
        assertTrue(LeSwitchChecks.effectiveLeMode(leConnected = true, classicConnected = false, savedLeOn = false))
        assertFalse(LeSwitchChecks.effectiveLeMode(leConnected = false, classicConnected = true, savedLeOn = true))
        assertTrue(LeSwitchChecks.effectiveLeMode(leConnected = false, classicConnected = false, savedLeOn = true))
        assertFalse(LeSwitchChecks.effectiveLeMode(leConnected = false, classicConnected = false, savedLeOn = false))
        assertFalse(LeSwitchChecks.effectiveLeMode(leConnected = false, classicConnected = false, savedLeOn = null))
    }

    @Test fun `showClassicReconnect only shows when classicOnly and disconnected`() {
        assertTrue(LeSwitchChecks.showClassicReconnect(classicOnly = true, leConnected = false, classicConnected = false))
        assertFalse(LeSwitchChecks.showClassicReconnect(classicOnly = false, leConnected = false, classicConnected = false))
        assertFalse(LeSwitchChecks.showClassicReconnect(classicOnly = true, leConnected = true, classicConnected = false))
        assertFalse(LeSwitchChecks.showClassicReconnect(classicOnly = true, leConnected = false, classicConnected = true))
    }

    @Test fun `showFinishClassicSwitch hides for disconnected LE Audio users`() {
        assertFalse(LeSwitchChecks.showFinishClassicSwitch(leOn = true, leConnected = false, classicConnected = false, classicOnly = false))
        assertTrue(LeSwitchChecks.showFinishClassicSwitch(leOn = true, leConnected = false, classicConnected = true, classicOnly = false))
        assertTrue(LeSwitchChecks.showFinishClassicSwitch(leOn = true, leConnected = false, classicConnected = false, classicOnly = true))
        assertFalse(LeSwitchChecks.showFinishClassicSwitch(leOn = true, leConnected = true, classicConnected = true, classicOnly = true))
    }

    @Test fun `showOneEarbudConnected only shows on partial LE earbud link when not switching to Classic`() {
        assertTrue(LeSwitchChecks.showOneEarbudConnected(EarbudModel.WF_1000XM5, leConnected = true, leCount = 1, classicOnly = false, leOn = true))
        assertFalse(LeSwitchChecks.showOneEarbudConnected(EarbudModel.WF_1000XM5, leConnected = true, leCount = 2, classicOnly = false, leOn = true))
        assertFalse(LeSwitchChecks.showOneEarbudConnected(EarbudModel.WF_1000XM5, leConnected = true, leCount = 1, classicOnly = true, leOn = true))
        assertFalse(LeSwitchChecks.showOneEarbudConnected(EarbudModel.WF_1000XM5, leConnected = true, leCount = 1, classicOnly = false, leOn = false))
        assertFalse(LeSwitchChecks.showOneEarbudConnected(EarbudModel.WH_1000XM6, leConnected = true, leCount = 1, classicOnly = false, leOn = true))
    }
}
