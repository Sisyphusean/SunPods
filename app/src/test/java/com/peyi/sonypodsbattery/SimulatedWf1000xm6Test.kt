package com.peyi.sonypodsbattery

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * SunPods against simulated WF-1000XM6 earbuds (reconstructed from Sound Connect's layouts;
 * see Wf1000xm6Profile). Two buds plus a case, battery on type 0x22 with 0x09/0x0a, noise control
 * type 0x19 with Auto Ambient Sound, a 10-band EQ with its own presets, and nothing the earbuds
 * lack is asked for.
 */
class SimulatedWf1000xm6Test {
    private fun session(color: Int = 0x01): Pair<SimulatedEarbuds, SonyBatteryClient.SonySession> {
        val sim = SimulatedEarbuds(Wf1000xm6Profile.build(color))
        return sim to SonyBatteryClient.SonySession(sim).also { it.initialize() }
    }

    private fun SimulatedEarbuds.asked(c: Int, t: Int, table: Int = SonyProtocol.DATA_MDR) =
        received.any { (tb, p) -> tb == table && (p[0].toInt() and 0xff) == c && p.size > 1 && (p[1].toInt() and 0xff) == t }

    private fun SimulatedEarbuds.sent(hex: String) = received.any { (_, p) -> hex(p) == hex }

    private fun hex(b: ByteArray) = b.joinToString(" ") { "%02x".format(it.toInt() and 0xff) }

    @Test fun `the model is recognised as earbuds, on Classic and LE Audio`() {
        assertEquals(EarbudModel.WF_1000XM6, EarbudModel.fromName("WF-1000XM6"))
        assertEquals(EarbudModel.WF_1000XM6, EarbudModel.fromName("LE_WF-1000XM6"))
        assertTrue(EarbudModel.WF_1000XM6.matchesLe("LE_WF-1000XM6"))
        assertTrue(SonyBatteryClient.isTargetModel("LE_WF-1000XM6"))
        assertEquals(EarbudModel.WH_1000XM6, EarbudModel.fromName("WH-1000XM6"))
        assertFalse(EarbudModel.WF_1000XM6.headphones)
        assertEquals("earbuds", EarbudModel.WF_1000XM6.noun)
        assertEquals(8.0, EarbudModel.WF_1000XM6.ratedHoursNc, 0.0)
        assertEquals(12.0, EarbudModel.WF_1000XM6.ratedHoursOff, 0.0)
        assertEquals(2.0, EarbudModel.WF_1000XM6.caseCharges, 0.0)
        assertTrue(EarbudModel.WF_1000XM6.supportsLeAudio)
        assertTrue(EarbudModel.WF_1000XM6.pairSteps.any { it.contains("case") })
        assertTrue(EarbudModel.WF_1000XM6.pairSteps.any { it.contains("back") })
    }

    @Test fun `two buds and a case battery`() {
        val (sim, s) = session()
        val b = s.readBattery()
        assertEquals(91, b.left)
        assertEquals(100, b.right)
        assertEquals(66, b.case)
        assertFalse(b.leftCharging)
        assertTrue(sim.asked(0x22, 0x09))
        assertTrue(sim.asked(0x22, 0x0a))
        assertFalse(sim.asked(0x22, 0x00))
    }

    @Test fun `noise control reads the 9-byte type 0x19`() {
        val (sim, s) = session()
        val m = s.readMode()!!
        assertEquals(ListeningMode.NOISE_CANCELLING, m.mode)
        assertEquals(20, m.ambientLevel)
        assertFalse(m.focusOnVoice)
        assertEquals(false, m.autoAmbient)
        assertEquals(0x00, m.naSens)
        assertNull(m.windAuto)
        assertTrue(sim.asked(0x66, 0x19))
        assertFalse(sim.asked(0x66, 0x17))
    }

    @Test fun `noise control changes send 9 bytes with Auto Ambient Sound back`() {
        val (sim, s) = session()
        val note = s.setAmbientSoundMode(ListeningMode.AMBIENT, 10, focusOnVoice = false)
        assertTrue(note, note.startsWith("applied"))
        assertTrue(sim.sent("68 19 01 01 01 00 0a 00 00"))
        val now = s.readMode()!!
        assertEquals(ListeningMode.AMBIENT, now.mode)
        assertEquals(10, now.ambientLevel)
        s.setAmbientSoundMode(ListeningMode.OFF, 10, focusOnVoice = false)
        assertTrue(sim.sent("68 19 01 00 00 00 0a 00 00"))
        assertEquals(ListeningMode.OFF, s.readMode()!!.mode)
    }

    @Test fun `auto ambient sound and its sensitivity`() {
        val (sim, s) = session()
        var r = SonyFeatures.readAll(s, DeviceSettings())
        assertTrue(r.has(Feature.AUTO_AMBIENT))
        assertEquals(false, r.autoAmbient)
        assertEquals(AutoAmbientSensitivity.STANDARD, r.autoAmbientSensitivity)
        s.setAmbientSoundMode(ListeningMode.AMBIENT, 10, focusOnVoice = false)
        r = SonyFeatures.setAutoAmbient(s, r, true)
        assertTrue(sim.sent("68 19 01 01 01 00 0a 01 00"))
        assertEquals(true, r.autoAmbient)
        r = SonyFeatures.setAutoAmbientSensitivity(s, r, AutoAmbientSensitivity.HIGH)
        assertTrue(sim.sent("68 19 01 01 01 00 0a 01 01"))
        assertEquals(AutoAmbientSensitivity.HIGH, r.autoAmbientSensitivity)
        val s2 = SonyBatteryClient.SonySession(sim).also { it.initialize() }
        s2.setAmbientSoundMode(ListeningMode.AMBIENT, 12, focusOnVoice = true)
        assertTrue(sim.sent("68 19 01 01 01 01 0c 01 01"))
        val now = s2.readMode()!!
        assertEquals(true, now.autoAmbient)
    }

    @Test fun `ten-band equalizer with thirteen steps and presets`() {
        val (sim, s) = session()
        var r = SonyFeatures.readAll(s, DeviceSettings())
        assertTrue(r.has(Feature.EQ_DESCRIBED))
        val layout = r.eqLayout
        assertTrue(layout.described)
        assertEquals(10, layout.count)
        assertEquals(13, layout.steps)
        assertEquals(-6, layout.min)
        assertEquals(6, layout.max)
        val codes = layout.shown(r.eqPresetCode).map { it.first }
        assertEquals(listOf(0x00, 0x30, 0x31, 0x32, 0x33, 0xa0, 0xa1, 0xa2, 0xa3), codes)
        assertTrue(codes.none { it in 0x10..0x17 })
        r = SonyFeatures.setEqPreset(s, r, EqPreset.BRIGHT)
        assertTrue(sim.sent("58 00 10 00"))
        assertEquals(0xa0, r.eqPresetCode)
        r = SonyFeatures.setEqBands(s, r, null, listOf(2, 1, 0, -1, 0, 1, 2, 1, 0, 9))
        assertTrue(sim.sent("58 00 a0 0a 08 07 06 05 06 07 08 07 06 0c"))
        assertEquals(listOf(2, 1, 0, -1, 0, 1, 2, 1, 0, 6), r.bands)
    }

    @Test fun `dsee, priority, speak-to-chat and head gestures`() {
        val (_, s) = session()
        val r = SonyFeatures.readAll(s, DeviceSettings())
        val rr = SonyFeatures.setDsee(s, r, true)
        assertTrue(rr.dseeOn == true)
        assertTrue(rr.has(Feature.DSEE))
        val rp = SonyFeatures.setPriority(s, r, ConnectionPriority.STABLE_CONNECTION)
        assertEquals(ConnectionPriority.STABLE_CONNECTION, rp.priority)
        val rs = SonyFeatures.setSpeakToChat(s, r, true)
        assertTrue(rs.has(Feature.SPEAK_TO_CHAT))
        val rh = SonyFeatures.setHeadGestures(s, r, true)
        assertTrue(rh.has(Feature.HEAD_GESTURES))
    }

    @Test fun `general settings do not include the touch panel switch`() {
        val (_, s) = session()
        val r = SonyFeatures.setGeneral(s, SonyFeatures.readAll(s, DeviceSettings()), 0xd1, false)
        assertTrue(r.general!!.none { it.slot == 0xd3 })
        assertTrue(r.has(Feature.TOUCH))
        assertTrue(r.has(Feature.FIT_TEST))
        assertTrue(r.has(Feature.LE_AUDIO_SWITCH))
    }

    @Test fun `le audio addresses and switching`() {
        val (sim, s) = session()
        val r = SonyFeatures.readAll(s, DeviceSettings())
        assertTrue(r.has(Feature.LE_AUDIO_SWITCH))
        assertEquals(true, r.leModeSupported)
        assertEquals(3, SonyFeatures.leAddresses(s).size)
        assertTrue(SonyFeatures.setLeAudio(s, r, true))
        assertTrue(sim.sent("98 00 09 01"))
    }

    @Test fun `touch panel, movesPlayback confirmation, volume guard, and noise cycle`() {
        val (sim, s) = session()
        val initial = SonyFeatures.readAll(s, DeviceSettings())
        assertEquals(TouchFunction.AMBIENT_SOUND_CONTROL, initial.touchLeft)
        assertEquals(TouchFunction.PLAYBACK_CONTROL, initial.touchRight)
        var r = SonyFeatures.setTouch(s, initial, TouchFunction.PLAYBACK_CONTROL, TouchFunction.AMBIENT_SOUND_CONTROL)
        assertTrue(r.has(Feature.TOUCH))
        assertEquals(TouchFunction.PLAYBACK_CONTROL, r.touchLeft)
        assertEquals(TouchFunction.AMBIENT_SOUND_CONTROL, r.touchRight)
        r = SonyFeatures.setTouch(s, r, TouchFunction.PLAYBACK_CONTROL, TouchFunction.NONE)
        assertEquals(TouchFunction.NONE, r.touchRight)
        assertTrue(sim.sent("98 00 0f 01"))
        val rejected = runCatching { SonyFeatures.setTouch(s, r, TouchFunction.VOLUME_CONTROL, TouchFunction.NONE) }.exceptionOrNull()
        assertTrue(rejected is EarbudsUnavailableException)
        assertEquals(TouchFunction.PLAYBACK_CONTROL, SonyFeatures.readAll(s, DeviceSettings()).touchLeft)
        val cycled = SonyFeatures.setNoiseCycle(s, r, NoiseCycle.NC_OFF)
        assertEquals(NoiseCycle.NC_OFF, cycled.noiseCycle)
    }

    @Test fun `no headphone nc amb button, auto off, multipoint, power off and safe listening tws`() {
        val (sim, s) = session()
        val r = SonyFeatures.readAll(s, DeviceSettings())
        assertFalse(r.has(Feature.NC_AMB_BUTTON))
        assertTrue(r.has(Feature.POWER_OFF))
        assertTrue(r.has(Feature.AUTO_AMBIENT))
        assertTrue(r.has(Feature.AUTO_SWITCH))
        assertTrue(r.general!!.any { it.key == "MULTIPOINT_SETTING" })
        assertFalse(r.listed(Feature.WIND_REDUCTION))
        assertEquals(true, r.autoOffWhenRemoved)
        assertNotNull(r.autoOffOptions)
        assertEquals(3, r.functions?.safeListeningType)
        assertFalse(sim.asked(0x66, 0x30))
        assertFalse(sim.asked(0xd6, 0xd3))
        assertFalse(sim.asked(0x22, 0x00))
    }

    @Test fun `pause when removed updates setting`() {
        val (_, s) = session()
        val r = SonyFeatures.setPauseWhenRemoved(s, SonyFeatures.readAll(s, DeviceSettings()), false)
        assertEquals(false, r.pauseWhenRemoved)
    }

    @Test fun `single bud anc guard restores when the right bud is in the case`() {
        val (sim, s) = session()
        sim.state[SonyProtocol.DATA_MDR, 0x23, 0x09]!!.let { it[5] = 0x01 }
        sim.state[SonyProtocol.DATA_MDR, 0x67, 0x19]!!.let { it[4] = 0x01 }
        val b = s.readBattery()
        val m = s.readMode()
        val state = BatteryState(
            left = b.left, right = b.right, case = b.case,
            leftCharging = b.leftCharging, rightCharging = b.rightCharging, caseCharging = b.caseCharging,
            listeningMode = m?.mode, ambientLevel = m?.ambientLevel ?: 20, focusOnVoice = m?.focusOnVoice ?: false
        )
        assertEquals(SingleBudAncGuard.Decision.RESTORE_NC, SingleBudAncGuard().evaluate(state, 5_000L))
    }

    @Test fun `speak to chat pause guard`() {
        val guard = SpeakToChatPauseGuard()
        assertEquals(SpeakToChatPauseGuard.Action.NONE, guard.onMdrFrame(byteArrayOf(0xf5.toByte(), 0x0c, 0x00, 0x01), false, 1_000L))
        assertEquals(SpeakToChatPauseGuard.Action.PAUSE_MEDIA, guard.onMdrFrame(byteArrayOf(0xa5.toByte(), 0x01, 0x00, 0x01, 0x00), true, 1_500L))
    }

    @Test fun `bud art and profiles`() {
        assertEquals("silver", budArt(0x03, EarbudModel.WF_1000XM6).hero3d)
        assertEquals("black", budArt(0x01, EarbudModel.WF_1000XM6).hero3d)
        assertEquals(EarbudModel.WF_1000XM6, SimProfiles.forModel(EarbudModel.WF_1000XM6, 0x01).model)
    }
}
