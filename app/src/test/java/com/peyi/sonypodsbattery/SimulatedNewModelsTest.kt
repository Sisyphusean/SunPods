package com.peyi.sonypodsbattery

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * Unit tests for LinkBuds Clip, WH-1000XM4C, and LinkBuds S:
 *  - Name matching & collision safety (XM4C vs XM4, LinkBuds Clip vs LinkBuds S vs LE_LinkBuds Clip)
 *  - Simulated connect, SonyFeatures.readAll, and mode/EQ/settings/Quick Access round-trips
 *  - Graceful open-ear no-ANC handling on LinkBuds Clip
 */
class SimulatedNewModelsTest {
    private fun session(model: EarbudModel, color: Int = 0x01): Pair<SimulatedEarbuds, SonyBatteryClient.SonySession> {
        val sim = SimulatedEarbuds(SimProfiles.forModel(model, color))
        return sim to SonyBatteryClient.SonySession(sim).also { it.initialize() }
    }

    private fun hex(b: ByteArray) = b.joinToString(" ") { "%02x".format(it.toInt() and 0xff) }
    private fun SimulatedEarbuds.sent(h: String) = received.any { (_, p) -> hex(p) == h }
    private fun SimulatedEarbuds.asked(c: Int, t: Int, table: Int = SonyProtocol.DATA_MDR) =
        received.any { (tb, p) -> tb == table && (p[0].toInt() and 0xff) == c && p.size > 1 && (p[1].toInt() and 0xff) == t }

    @Test fun `model name matching avoids XM4C-XM4 and LinkBuds Clip-LinkBuds S collisions`() {
        // WH-1000XM4C must match BEFORE WH-1000XM4 and never fall through to v1 XM4.
        assertEquals(EarbudModel.WH_1000XM4C, EarbudModel.fromName("WH-1000XM4C"))
        assertEquals(EarbudModel.WH_1000XM4C, EarbudModel.fromName("WH1000XM4C"))
        assertNull(EarbudModel.fromName("LE_WH-1000XM4C"))
        assertTrue(EarbudModel.WH_1000XM4C.matchesLe("LE_WH-1000XM4C"))
        assertEquals(EarbudModel.WH_1000XM4, EarbudModel.fromName("WH-1000XM4"))
        assertEquals(EarbudModel.WH_1000XM4, EarbudModel.fromName("WH1000XM4"))
        assertNull(EarbudModel.fromName("LE_WH-1000XM4"))
        assertFalse(EarbudModel.WH_1000XM4.matches("WH-1000XM4C"))
        assertTrue(EarbudModel.WH_1000XM4C.namePattern.matcher("WH-1000XM4C").matches())
        assertFalse(EarbudModel.WH_1000XM4C.namePattern.matcher("WH-1000XM4").matches())

        // LinkBuds Clip vs LinkBuds S vs LE_ prefixes vs other LinkBuds variants.
        assertEquals(EarbudModel.LINKBUDS_CLIP, EarbudModel.fromName("LinkBuds Clip"))
        assertEquals(EarbudModel.LINKBUDS_CLIP, EarbudModel.fromName("linkbuds-clip"))
        assertNull(EarbudModel.fromName("LE_LinkBuds Clip"))
        assertFalse(EarbudModel.LINKBUDS_CLIP.namePattern.matcher("LE_LinkBuds Clip").matches())
        assertFalse(EarbudModel.LINKBUDS_CLIP.matches("LinkBuds S"))

        assertEquals(EarbudModel.LINKBUDS_S, EarbudModel.fromName("LinkBuds S"))
        assertEquals(EarbudModel.LINKBUDS_S, EarbudModel.fromName("LinkBuds-S"))
        assertEquals(EarbudModel.LINKBUDS_S, EarbudModel.fromName("LE_LinkBuds S"))
        assertTrue(EarbudModel.LINKBUDS_S.matchesLe("LE_LinkBuds S"))
        assertFalse(EarbudModel.LINKBUDS_S.matches("LinkBuds Sound"))
        assertNull(EarbudModel.fromName("LinkBuds Sound"))
        assertNull(EarbudModel.fromName("LinkBuds S Clip"))
        assertNull(EarbudModel.fromName("LinkBuds S Open"))
        assertNull(EarbudModel.fromName("LinkBuds S Fit"))
        assertNull(EarbudModel.fromName("LinkBuds S Speaker"))
        assertNull(EarbudModel.fromName("LinkBuds S UC"))
        assertFalse(EarbudModel.LINKBUDS_S.matches("LinkBuds Clip"))

        // Ratings & family flags.
        assertFalse(EarbudModel.LINKBUDS_CLIP.headphones)
        assertFalse(EarbudModel.LINKBUDS_CLIP.supportsLeAudio)
        assertEquals("LinkBuds", EarbudModel.LINKBUDS_CLIP.series)
        assertFalse(EarbudModel.LINKBUDS_S.headphones)
        assertTrue(EarbudModel.LINKBUDS_S.supportsLeAudio)
        assertEquals("LinkBuds", EarbudModel.LINKBUDS_S.series)
        assertTrue(EarbudModel.WH_1000XM4C.headphones)
        assertFalse(EarbudModel.WH_1000XM4C.supportsLeAudio)
        assertEquals(27.0, EarbudModel.WH_1000XM4C.ratedHoursNc, 0.0)
        assertEquals(34.0, EarbudModel.WH_1000XM4C.ratedHoursOff, 0.0)
        assertEquals(0.0, EarbudModel.WH_1000XM4C.caseCharges, 0.0)
    }

    @Test fun `LinkBuds Clip connects as Classic open-ear without ANC and handles EQ and settings`() {
        val (sim, s) = session(EarbudModel.LINKBUDS_CLIP, color = 0x08)
        assertFalse(s.v1)
        val b = s.readBattery()
        assertEquals(85, b.left)
        assertEquals(80, b.right)
        assertEquals(70, b.case)
        assertTrue(sim.asked(0x22, 0x01))
        assertTrue(sim.asked(0x22, 0x0a))

        // Open-ear: no NC/ASM in support table and readMode() returns null without probing 0x66.
        assertNull(s.functions()?.ncAsmType)
        assertNull(s.readMode())
        assertFalse(sim.asked(0x66, 0x15))
        assertFalse(sim.asked(0x66, 0x17))
        assertFalse(sim.asked(0x66, 0x19))

        var r = SonyFeatures.readAll(s, DeviceSettings())
        assertEquals("LinkBuds Clip", r.modelName)
        assertEquals("2.0.1", r.firmware)
        assertEquals(0x08, r.colorCode)
        assertEquals("AAC", r.codec)
        assertEquals("DSEE", r.dseeName)
        assertEquals("Uses AAC when your phone supports it", ConnectionPriority.SOUND_QUALITY.detailFor(EarbudModel.LINKBUDS_CLIP))
        assertEquals(false, r.leModeSupported)
        assertFalse(r.has(Feature.SPEAK_TO_CHAT))
        assertFalse(r.has(Feature.FIT_TEST))
        assertFalse(r.has(Feature.HEAD_GESTURES))
        assertFalse(r.has(Feature.PAUSE_WHEN_REMOVED))
        assertFalse(r.has(Feature.LE_AUDIO_SWITCH))
        assertTrue(r.has(Feature.EQ_DESCRIBED))
        assertTrue(r.has(Feature.DSEE))
        assertTrue(r.has(Feature.QUICK_ACCESS))
        assertTrue(r.has(Feature.AUTO_OFF_WHEN_REMOVED))
        assertEquals(AutoOff.MIN_15, r.autoOffCode)
        assertTrue(AutoOff.hasTimes(r.autoOffOptions))

        // 10-band EQ round-trip; classic presets are ignored.
        assertEquals(10, r.eqLayout.count)
        r = SonyFeatures.setEqPreset(s, r, EqPreset.BRIGHT)
        assertEquals(0xa0, r.eqPresetCode)
        r = SonyFeatures.setEqPreset(s, r, 0x31)
        assertEquals(0x31, r.eqPresetCode)
        r = SonyFeatures.setEqBands(s, r, null, listOf(2, 1, 0, -1, 0, 1, 2, 1, 0, -2))
        assertTrue(sim.sent("58 00 a0 0a 08 07 06 05 06 07 08 07 06 04"))
        assertEquals(listOf(2, 1, 0, -1, 0, 1, 2, 1, 0, -2), r.bands)

        // Plain DSEE, time-based auto power off, multipoint, and Quick Access round-trips.
        r = SonyFeatures.setDsee(s, r, true)
        assertEquals(true, r.dseeOn)
        r = SonyFeatures.setAutoOffOption(s, r, AutoOff.MIN_30)
        assertTrue(sim.sent("28 04 01 01"))
        assertEquals(AutoOff.MIN_30, r.autoOffCode)
        r = SonyFeatures.setGeneral(s, r, 0xd1, on = true)
        assertTrue(sim.sent("98 00 07 01"))
        assertEquals(true, r.general!!.first { it.key == "MULTIPOINT_SETTING" }.on)
        r = QuickAccessMdr.apply(s, r, QuickAccessAction.ANNOUNCE_BATTERY, QuickAccessAction.NONE)
        assertEquals(QuickAccessAction.ANNOUNCE_BATTERY, r.quickAccessDouble)
        assertEquals(true, r.serviceLinkOn)
        // LE Audio switch option is excluded from Classic-only LinkBuds Clip.
        assertFalse(QuickAccessAction.SWITCH_TO_LE_AUDIO in QuickAccessAction.options(EarbudModel.LINKBUDS_CLIP))

        // Temporary fallback art preserves model identity & finish labels.
        assertEquals("linkbuds_clip", budArt(0x01, EarbudModel.LINKBUDS_CLIP).device)
        assertEquals("green", budArt(0x08, EarbudModel.LINKBUDS_CLIP).hero3d)
        assertEquals("greige", budArt(0x09, EarbudModel.LINKBUDS_CLIP).hero3d)
        assertEquals("lavender", budArt(0x0e, EarbudModel.LINKBUDS_CLIP).hero3d)
    }

    @Test fun `WH-1000XM4C connects as MDR v2 headphones with 10-band EQ, ANC and Quick Access`() {
        val (sim, s) = session(EarbudModel.WH_1000XM4C, color = 0x0e)
        assertFalse(s.v1)
        val b = s.readBattery()
        assertEquals(85, b.left)
        assertNull(b.right)
        assertNull(b.case)
        assertTrue(sim.asked(0x22, 0x00))

        // Noise control round-trip on type 0x17.
        assertEquals(ListeningMode.NOISE_CANCELLING, s.readMode()!!.mode)
        assertTrue(s.setAmbientSoundMode(ListeningMode.AMBIENT, 12, focusOnVoice = true).startsWith("applied"))
        assertTrue(sim.sent("68 17 01 01 01 01 0c"))
        assertEquals(ListeningMode.AMBIENT, s.readMode()!!.mode)
        assertEquals(12, s.readMode()!!.ambientLevel)

        var r = SonyFeatures.readAll(s, DeviceSettings())
        assertEquals("WH-1000XM4C", r.modelName)
        assertEquals("1.1.2", r.firmware)
        assertEquals(0x0e, r.colorCode)
        assertEquals("LDAC", r.codec)
        assertEquals("DSEE Extreme", r.dseeName)
        assertFalse(r.mdrV1)
        assertTrue(r.has(Feature.EQ_DESCRIBED))
        assertTrue(r.has(Feature.NC_AMB_BUTTON))
        assertTrue(r.has(Feature.QUICK_ACCESS))
        assertTrue(r.has(Feature.SPEAK_TO_CHAT))
        assertTrue(r.has(Feature.PAUSE_WHEN_REMOVED))
        assertTrue(r.has(Feature.AUTO_OFF_WHEN_REMOVED))
        assertFalse(r.has(Feature.HEAD_GESTURES))
        assertFalse(r.has(Feature.TOUCH))
        assertFalse(r.has(Feature.FIT_TEST))
        assertFalse(r.has(Feature.LE_AUDIO_SWITCH))
        assertEquals(false, r.leModeSupported)

        // 10-band EQ round-trip.
        assertEquals(10, r.eqLayout.count)
        r = SonyFeatures.setEqPreset(s, r, 0x32)
        assertEquals(0x32, r.eqPresetCode)
        r = SonyFeatures.setEqBands(s, r, null, List(10) { 1 })
        assertTrue(sim.sent("58 00 a0 0a 07 07 07 07 07 07 07 07 07 07"))
        assertEquals(List(10) { 1 }, r.bands)

        // Connection mode type 05 including Low latency, plus Speak-to-Chat, Multipoint, and Quick Access.
        assertTrue(sim.asked(0xe6, 0x05))
        r = SonyFeatures.setPriority(s, r, ConnectionPriority.STABLE_CONNECTION)
        assertTrue(sim.sent("e8 05 01 00"))
        assertEquals(ConnectionPriority.STABLE_CONNECTION, r.priority)
        sim.state[SonyProtocol.DATA_MDR, 0xe7, 0x05] = byteArrayOf(0xe7.toByte(), 0x05, 0x02)
        assertEquals(ConnectionPriority.LOW_LATENCY, SonyFeatures.readAll(s, r).priority)

        r = SonyFeatures.setSpeakToChat(s, r, true)
        assertEquals(true, r.speakToChat)
        r = SonyFeatures.setGeneral(s, r, 0xd1, on = true)
        assertTrue(sim.sent("98 00 07 01"))
        assertEquals(true, r.general!!.first { it.key == "MULTIPOINT_SETTING" }.on)
        r = SonyFeatures.setGeneral(s, r, 0xd2, on = false)
        assertEquals(false, r.general!!.first { it.key == "TOUCH_PANEL_SETTING" }.on)
        r = QuickAccessMdr.apply(s, r, QuickAccessAction.ANNOUNCE_TIME, QuickAccessAction.NONE)
        assertEquals(QuickAccessAction.ANNOUNCE_TIME, r.quickAccessDouble)
        assertEquals(true, r.serviceLinkOn)

        assertEquals("wh1000xm4c", budArt(0x01, EarbudModel.WH_1000XM4C).device)
        assertEquals("black", budArt(0x01, EarbudModel.WH_1000XM4C).hero3d)
        assertEquals("silver", budArt(0x03, EarbudModel.WH_1000XM4C).hero3d)
        assertEquals("lavender", budArt(0x0e, EarbudModel.WH_1000XM4C).hero3d)
    }

    @Test fun `LinkBuds S connects with ANC, 5-band EQ, DSEE Extreme, LE Audio and Quick Access`() {
        val (sim, s) = session(EarbudModel.LINKBUDS_S, color = 0x0b)
        assertFalse(s.v1)
        val b = s.readBattery()
        assertEquals(90, b.left)
        assertEquals(88, b.right)
        assertEquals(75, b.case)
        assertTrue(sim.asked(0x22, 0x09))
        assertTrue(sim.asked(0x22, 0x0a))

        // Noise control round-trip on type 0x17.
        assertEquals(ListeningMode.NOISE_CANCELLING, s.readMode()!!.mode)
        assertTrue(s.setAmbientSoundMode(ListeningMode.AMBIENT, 15, focusOnVoice = false).startsWith("applied"))
        assertEquals(ListeningMode.AMBIENT, s.readMode()!!.mode)
        assertEquals(15, s.readMode()!!.ambientLevel)

        var r = SonyFeatures.readAll(s, DeviceSettings())
        assertEquals("LinkBuds S", r.modelName)
        assertEquals("4.3.1", r.firmware)
        assertEquals(0x0b, r.colorCode)
        assertEquals("LDAC", r.codec)
        assertEquals("DSEE Extreme", r.dseeName)
        assertFalse(r.has(Feature.EQ_DESCRIBED))
        assertFalse(r.has(Feature.HEAD_GESTURES))
        assertTrue(r.has(Feature.DSEE))
        assertTrue(r.has(Feature.SPEAK_TO_CHAT))
        assertTrue(r.has(Feature.LE_AUDIO_SWITCH))
        assertEquals(true, r.leModeSupported)
        assertTrue(r.has(Feature.TOUCH))
        assertTrue(r.has(Feature.FIT_TEST))
        assertTrue(r.has(Feature.QUICK_ACCESS))
        assertTrue(r.has(Feature.SAFE_LISTENING))
        assertEquals(3, r.functions?.safeListeningType)
        assertTrue(r.has(Feature.VOICE_PROMPTS))
        assertNotNull(r.general?.firstOrNull { it.key == "MULTIPOINT_SETTING" })

        // 5-band EQ + Clear Bass round-trip.
        assertEquals(6, r.eqLayout.count)
        assertTrue(r.eqLayout.clearBass)
        r = SonyFeatures.setEqPreset(s, r, EqPreset.BASS)
        assertEquals(EqPreset.BASS.code, r.eqPresetCode)
        r = SonyFeatures.setEqBands(s, r, 2, listOf(1, 0, 0, 1, 2))
        assertEquals(2, r.clearBass)
        assertEquals(listOf(1, 0, 0, 1, 2), r.bands)

        // DSEE Extreme, Speak-to-Chat, Multipoint, Quick Access, and LE Audio switch round-trips.
        r = SonyFeatures.setDsee(s, r, true)
        assertEquals(true, r.dseeOn)
        r = SonyFeatures.setSpeakToChat(s, r, true)
        assertEquals(true, r.speakToChat)
        r = SonyFeatures.setGeneral(s, r, 0xd1, on = true)
        assertTrue(sim.sent("98 00 07 01"))
        assertEquals(true, r.general!!.first { it.key == "MULTIPOINT_SETTING" }.on)
        r = QuickAccessMdr.apply(s, r, QuickAccessAction.ANNOUNCE_BATTERY, QuickAccessAction.SWITCH_TO_LE_AUDIO)
        assertEquals(QuickAccessAction.ANNOUNCE_BATTERY, r.quickAccessDouble)
        assertEquals(QuickAccessAction.SWITCH_TO_LE_AUDIO, r.quickAccessTriple)
        assertEquals(true, r.serviceLinkOn)
        assertTrue(QuickAccessAction.SWITCH_TO_LE_AUDIO in QuickAccessAction.options(EarbudModel.LINKBUDS_S))

        assertTrue(SonyFeatures.setLeAudio(s, r, true))
        assertTrue(sim.sent("98 00 09 01"))

        assertEquals("linkbuds_s", budArt(0x01, EarbudModel.LINKBUDS_S).device)
        assertEquals("black", budArt(0x01, EarbudModel.LINKBUDS_S).hero3d)
        assertEquals("white", budArt(0x02, EarbudModel.LINKBUDS_S).hero3d)
        assertEquals("ecru", budArt(0x0b, EarbudModel.LINKBUDS_S).hero3d)
        assertEquals("blue", budArt(0x05, EarbudModel.LINKBUDS_S).hero3d)
        assertEquals("violet", budArt(0x0e, EarbudModel.LINKBUDS_S).hero3d)
    }
}
