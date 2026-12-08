package com.peyi.sonypodsbattery

import org.junit.Assert.assertEquals
import org.junit.Test

class SimulatedXm5SpeakToChatGuardTest {

    private fun bytes(vararg v: Int) = ByteArray(v.size) { v[it].toByte() }

    @Test
    fun `paused video before speak to chat triggers PAUSE_MEDIA when earbuds push playing after STC ends`() {
        val sim = SimulatedEarbuds(SimProfiles.XM5)
        val session = SonyBatteryClient.SonySession(sim).also { it.initialize() }

        sim.notifyApp(SonyProtocol.DATA_MDR, bytes(0xf5, 0x0c, 0x00, 0x01))
        sim.notifyApp(SonyProtocol.DATA_MDR, bytes(0xf5, 0x0c, 0x00, 0x00))
        sim.notifyApp(SonyProtocol.DATA_MDR, bytes(0xa5, 0x01, 0x00, 0x01, 0x00))

        val stcStart = session.waitFor(500) { it.type == SonyProtocol.DATA_MDR && it.payload.firstOrNull() == 0xf5.toByte() }!!
        val stcEnd = session.waitFor(500) { it.type == SonyProtocol.DATA_MDR && it.payload.firstOrNull() == 0xf5.toByte() }!!
        val playNotify = session.waitFor(500) { it.type == SonyProtocol.DATA_MDR && it.payload.firstOrNull() == 0xa5.toByte() }!!

        val guard = SpeakToChatPauseGuard()
        assertEquals(SpeakToChatPauseGuard.Action.NONE, guard.onMdrFrame(stcStart.payload, false, 1_000L))
        assertEquals(SpeakToChatPauseGuard.Action.NONE, guard.onMdrFrame(stcEnd.payload, false, 2_000L))
        assertEquals(SpeakToChatPauseGuard.Action.PAUSE_MEDIA, guard.onMdrFrame(playNotify.payload, true, 3_000L))
    }

    @Test
    fun `playing video before speak to chat allows normal resume without pausing`() {
        val guard = SpeakToChatPauseGuard()
        assertEquals(SpeakToChatPauseGuard.Action.NONE, guard.onMdrFrame(bytes(0xf5, 0x0c, 0x00, 0x01), true, 1_000L))
        assertEquals(SpeakToChatPauseGuard.Action.NONE, guard.onMdrFrame(bytes(0xf5, 0x0c, 0x00, 0x00), true, 2_000L))
        assertEquals(SpeakToChatPauseGuard.Action.NONE, guard.onMdrFrame(bytes(0xa5, 0x01, 0x00, 0x01, 0x00), true, 3_000L))
    }

    @Test
    fun `manual play after resume window expires is not paused`() {
        val guard = SpeakToChatPauseGuard()
        guard.onMdrFrame(bytes(0xf5, 0x0c, 0x00, 0x01), false, 1_000L)
        guard.onMdrFrame(bytes(0xf5, 0x0c, 0x00, 0x00), false, 5_000L)
        assertEquals(SpeakToChatPauseGuard.Action.NONE, guard.onPlaybackStarted(11_000L))
    }

    @Test
    fun `if media already became active when STC ends guard pauses immediately and disarms`() {
        val guard = SpeakToChatPauseGuard()
        assertEquals(SpeakToChatPauseGuard.Action.NONE, guard.onMdrFrame(bytes(0xf5, 0x0c, 0x00, 0x01), false, 1_000L))
        assertEquals(SpeakToChatPauseGuard.Action.PAUSE_MEDIA, guard.onMdrFrame(bytes(0xf5, 0x0c, 0x00, 0x00), true, 5_000L))
        assertEquals(SpeakToChatPauseGuard.Action.NONE, guard.onPlaybackStarted(5_200L))
    }

    @Test
    fun `cooldown prevents double pause within 3 seconds`() {
        val guard = SpeakToChatPauseGuard()
        // First cycle pauses at t=5000.
        guard.onMdrFrame(bytes(0xf5, 0x0c, 0x00, 0x01), false, 1_000L)
        assertEquals(SpeakToChatPauseGuard.Action.PAUSE_MEDIA, guard.onMdrFrame(bytes(0xf5, 0x0c, 0x00, 0x00), true, 5_000L))
        // Second cycle ending at t=6000 (< 3000 ms cooldown) is suppressed.
        guard.onMdrFrame(bytes(0xf5, 0x0c, 0x00, 0x01), false, 5_500L)
        assertEquals(SpeakToChatPauseGuard.Action.NONE, guard.onMdrFrame(bytes(0xf5, 0x0c, 0x00, 0x00), true, 6_000L))
        // Third cycle ending at t=9000 (>= 3000 ms cooldown) pauses again.
        guard.onMdrFrame(bytes(0xf5, 0x0c, 0x00, 0x01), false, 8_500L)
        assertEquals(SpeakToChatPauseGuard.Action.PAUSE_MEDIA, guard.onMdrFrame(bytes(0xf5, 0x0c, 0x00, 0x00), true, 9_000L))
    }

    @Test
    fun `paused video accidentally started when speak to chat begins triggers PAUSE_MEDIA immediately`() {
        val guard = SpeakToChatPauseGuard()
        assertEquals(SpeakToChatPauseGuard.Action.NONE, guard.onMdrFrame(bytes(0xf5, 0x0c, 0x00, 0x01), false, 1_000L))
        assertEquals(SpeakToChatPauseGuard.Action.PAUSE_MEDIA, guard.onMdrFrame(bytes(0xa5, 0x01, 0x00, 0x01, 0x00), true, 1_300L))
        assertEquals(SpeakToChatPauseGuard.Action.NONE, guard.onPlaybackStarted(1_500L))
    }

    @Test
    fun `unrelated MDR frames like 67 17 and 23 09 return NONE`() {
        val guard = SpeakToChatPauseGuard()
        assertEquals(SpeakToChatPauseGuard.Action.NONE, guard.onMdrFrame(bytes(0x67, 0x17, 0x01, 0x01, 0x01, 0x01, 0x14), false, 1_000L))
        assertEquals(SpeakToChatPauseGuard.Action.NONE, guard.onMdrFrame(bytes(0x23, 0x09, 0x52, 0x00, 0x64, 0x00, 0x64, 0x64), false, 2_000L))
    }
}
