package com.peyi.sonypodsbattery

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class SavedDevicesTest {
    @Test fun `first device keeps empty slot so legacy data stays intact`() {
        assertEquals("", SavedDevices.nextSlotFor("wf1000xm4", emptyList()))
        assertEquals("battery_state", SavedDevices.scopedPrefsName("battery_state", ""))
        assertEquals("device_settings", SavedDevices.scopedPrefsName("device_settings", ""))
        assertEquals("battery_history.csv", SavedDevices.scopedFileName("battery_history.csv", ""))
        assertEquals("battery_health.csv", SavedDevices.scopedFileName("battery_health.csv", ""))
    }

    @Test fun `second device gets an isolated slot`() {
        val primary = SavedDevice("wf1000xm4", EarbudModel.WF_1000XM4, address = "AA:BB:CC:00:00:01", slot = "")
        val slot2 = SavedDevices.nextSlotFor("wh1000xm6", listOf(primary))
        assertEquals("d_wh1000xm6", slot2)
        assertEquals("battery_state__d_wh1000xm6", SavedDevices.scopedPrefsName("battery_state", slot2))
        assertEquals("device_settings__d_wh1000xm6", SavedDevices.scopedPrefsName("device_settings", slot2))
        assertEquals("last_seen__d_wh1000xm6", SavedDevices.scopedPrefsName("last_seen", slot2))
        assertEquals("battery_history__d_wh1000xm6.csv", SavedDevices.scopedFileName("battery_history.csv", slot2))
        assertEquals("battery_health__d_wh1000xm6.csv", SavedDevices.scopedFileName("battery_health.csv", slot2))
    }

    @Test fun `findMatch prefers address match before model match`() {
        val xm4 = SavedDevice("wf1000xm4", EarbudModel.WF_1000XM4, address = "AA:BB:CC:00:00:01", slot = "")
        val xm6 = SavedDevice("wh1000xm6", EarbudModel.WH_1000XM6, address = "AA:BB:CC:00:00:02", slot = "d_wh1000xm6")
        val list = listOf(xm4, xm6)

        assertEquals(xm6, SavedDevices.findMatch(list, address = "aa:bb:cc:00:00:02", model = EarbudModel.WH_1000XM6))
        assertEquals(xm4, SavedDevices.findMatch(list, address = null, model = EarbudModel.WF_1000XM4))
        assertNull(SavedDevices.findMatch(list, address = "FF:EE:DD:00:00:99", model = EarbudModel.WH_1000XM5))
    }

    @Test fun `label falls back to displayName unless nicknamed`() {
        val plain = SavedDevice("wh1000xm6", EarbudModel.WH_1000XM6)
        val nicknamed = plain.copy(nickname = "Travel Cans")
        assertEquals("WH-1000XM6", plain.label)
        assertEquals("Travel Cans", nicknamed.label)
    }

    @Test fun `onboardingSteps skips background and extras when already configured during add`() {
        val regular = onboardingSteps(EarbudModel.WH_1000XM6, phoneSupportsLeAudio = true)
        assertTrue(OnboardingStep.WELCOME in regular)
        assertTrue(OnboardingStep.UPDATES in regular)
        assertTrue(OnboardingStep.EXTRAS in regular)
        assertTrue(OnboardingStep.LEAUDIO in regular)

        val quickAdd = onboardingSteps(
            model = EarbudModel.WH_1000XM6,
            phoneSupportsLeAudio = true,
            addingDevice = true,
            needsBackground = false,
            needsExtras = false
        )
        assertFalse(OnboardingStep.WELCOME in quickAdd)
        assertFalse(OnboardingStep.UPDATES in quickAdd)
        assertFalse(OnboardingStep.EXTRAS in quickAdd)
        assertTrue(OnboardingStep.DEVICE in quickAdd)
        assertTrue(OnboardingStep.EARBUDS in quickAdd)
        assertTrue(OnboardingStep.LEAUDIO in quickAdd)
        assertTrue(OnboardingStep.DONE in quickAdd)
    }

    @Test fun `selectBondedDeviceIndex switches cleanly when two Sony models are both connected`() {
        val xm4 = BondedDeviceInfo("AA:BB:CC:00:00:01", EarbudModel.WH_1000XM4, isLive = true, isClassic = true)
        val xm5 = BondedDeviceInfo("AA:BB:CC:00:00:02", EarbudModel.WF_1000XM5, isLive = true, isClassic = true)
        val list = listOf(xm4, xm5)

        // When user switches active device to WF-1000XM5 even with a stale lastPick on XM4, XM5 wins.
        assertEquals(1, selectBondedDeviceIndex(list, EarbudModel.WF_1000XM5, xm4.address, xm5.address))
        assertEquals(0, selectBondedDeviceIndex(list, EarbudModel.WH_1000XM4, xm5.address, xm4.address))

        // When only one is live (other disconnected) and active points at the disconnected one, the live one still answers.
        val xm4Off = xm4.copy(isLive = false)
        assertEquals(1, selectBondedDeviceIndex(listOf(xm4Off, xm5), EarbudModel.WH_1000XM4, xm4.address, xm4.address))
    }
}
