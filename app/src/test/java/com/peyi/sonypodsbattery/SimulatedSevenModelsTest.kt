package com.peyi.sonypodsbattery

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * Unit tests for the 7 newly added Sony models:
 * WF-C510, WF-C700N, LinkBuds (WF-L900), ULT WEAR (WH-ULT900N), WH-CH720N, WH-H910N, WI-1000XM2.
 */
class SimulatedSevenModelsTest {
    private fun session(model: EarbudModel, color: Int = 0x01): Pair<SimulatedEarbuds, SonyBatteryClient.SonySession> {
        val sim = SimulatedEarbuds(SimProfiles.forModel(model, color))
        return sim to SonyBatteryClient.SonySession(sim).also { it.initialize() }
    }

    @Test fun `detection LE matching and collision safety for all 7 new models`() {
        // WF-C510
        assertEquals(EarbudModel.WF_C510, EarbudModel.fromName("WF-C510"))
        assertEquals(EarbudModel.WF_C510, EarbudModel.fromName("WFC510"))
        assertNull(EarbudModel.fromName("LE_WF-C510"))
        assertTrue(EarbudModel.WF_C510.matchesLe("LE_WF-C510"))
        assertFalse(EarbudModel.WF_C510.matches("WF-C700N"))

        // WF-C700N
        assertEquals(EarbudModel.WF_C700N, EarbudModel.fromName("WF-C700N"))
        assertEquals(EarbudModel.WF_C700N, EarbudModel.fromName("WFC700N"))
        assertNull(EarbudModel.fromName("LE_WF-C700N"))
        assertTrue(EarbudModel.WF_C700N.matchesLe("LE_WF-C700N"))
        assertFalse(EarbudModel.WF_C700N.matches("WF-C710N"))

        // WF-L900 (LinkBuds) - must not collide with LinkBuds S, Clip, Sound, Open, Fit, Speaker, UC
        assertEquals(EarbudModel.WF_L900, EarbudModel.fromName("LinkBuds"))
        assertEquals(EarbudModel.WF_L900, EarbudModel.fromName("WF-L900"))
        assertNull(EarbudModel.fromName("LE_LinkBuds"))
        assertTrue(EarbudModel.WF_L900.matchesLe("LE_LinkBuds"))
        assertTrue(EarbudModel.WF_L900.matchesLe("LE_WF-L900"))
        assertEquals(EarbudModel.LINKBUDS_S, EarbudModel.fromName("LinkBuds S"))
        assertEquals(EarbudModel.LINKBUDS_CLIP, EarbudModel.fromName("LinkBuds Clip"))
        assertFalse(EarbudModel.WF_L900.matches("LinkBuds S"))
        assertFalse(EarbudModel.WF_L900.matches("LinkBuds-S"))
        assertFalse(EarbudModel.WF_L900.matches("LinkBuds Clip"))
        assertFalse(EarbudModel.WF_L900.matches("LinkBuds-Clip"))
        assertFalse(EarbudModel.WF_L900.matches("LinkBuds Sound"))
        assertNull(EarbudModel.fromName("LinkBuds Sound"))
        assertNull(EarbudModel.fromName("LinkBuds Open"))
        assertNull(EarbudModel.fromName("LinkBuds Fit"))
        assertNull(EarbudModel.fromName("LinkBuds Speaker"))
        assertNull(EarbudModel.fromName("LinkBuds UC"))

        // WH-ULT900N (ULT WEAR)
        assertEquals(EarbudModel.WH_ULT900N, EarbudModel.fromName("ULT WEAR"))
        assertEquals(EarbudModel.WH_ULT900N, EarbudModel.fromName("WH-ULT900N"))
        assertNull(EarbudModel.fromName("LE_ULT WEAR"))
        assertTrue(EarbudModel.WH_ULT900N.matchesLe("LE_ULT WEAR"))
        assertTrue(EarbudModel.WH_ULT900N.matchesLe("LE_WH-ULT900N"))

        // WH-CH720N
        assertEquals(EarbudModel.WH_CH720N, EarbudModel.fromName("WH-CH720N"))
        assertEquals(EarbudModel.WH_CH720N, EarbudModel.fromName("WHCH720N"))
        assertNull(EarbudModel.fromName("LE_WH-CH720N"))
        assertTrue(EarbudModel.WH_CH720N.matchesLe("LE_WH-CH720N"))

        // WH-H910N
        assertEquals(EarbudModel.WH_H910N, EarbudModel.fromName("WH-H910N"))
        assertEquals(EarbudModel.WH_H910N, EarbudModel.fromName("WH-H910N (h.ear)"))
        assertNull(EarbudModel.fromName("LE_WH-H910N"))
        assertTrue(EarbudModel.WH_H910N.matchesLe("LE_WH-H910N (h.ear)"))

        // WI-1000XM2
        assertEquals(EarbudModel.WI_1000XM2, EarbudModel.fromName("WI-1000XM2"))
        assertEquals(EarbudModel.WI_1000XM2, EarbudModel.fromName("WI1000XM2"))
        assertNull(EarbudModel.fromName("LE_WI-1000XM2"))
        assertTrue(EarbudModel.WI_1000XM2.matchesLe("LE_WI-1000XM2"))
    }

    @Test fun `RFCOMM v1 routing includes WH-H910N and WI-1000XM2 only among new models`() {
        assertTrue(EarbudModel.WH_H910N in RFCOMM_V1_ONLY_MODELS)
        assertTrue(EarbudModel.WI_1000XM2 in RFCOMM_V1_ONLY_MODELS)
        assertFalse(EarbudModel.WF_C510 in RFCOMM_V1_ONLY_MODELS)
        assertFalse(EarbudModel.WF_C700N in RFCOMM_V1_ONLY_MODELS)
        assertFalse(EarbudModel.WF_L900 in RFCOMM_V1_ONLY_MODELS)
        assertFalse(EarbudModel.WH_ULT900N in RFCOMM_V1_ONLY_MODELS)
        assertFalse(EarbudModel.WH_CH720N in RFCOMM_V1_ONLY_MODELS)

        assertEquals(RFCOMM_UUID_V1, buildRfcommAttemptOrder(targetModel = EarbudModel.WH_H910N).first().first)
        assertEquals(RFCOMM_UUID_V1, buildRfcommAttemptOrder(targetModel = EarbudModel.WI_1000XM2).first().first)
        assertEquals(RFCOMM_UUID_V2, buildRfcommAttemptOrder(targetModel = EarbudModel.WH_ULT900N).first().first)
    }

    @Test fun `DSEE names, LDAC priority text, and art ids match specs`() {
        assertEquals("DSEE", DeviceSettings(modelName = "WF-C510").dseeName)
        assertEquals("DSEE", DeviceSettings(modelName = "WF-C700N").dseeName)
        assertEquals("DSEE", DeviceSettings(modelName = "LinkBuds").dseeName)
        assertEquals("DSEE", DeviceSettings(modelName = "ULT WEAR").dseeName)
        assertEquals("DSEE", DeviceSettings(modelName = "WH-CH720N").dseeName)
        assertEquals("DSEE HX", DeviceSettings(modelName = "WH-H910N (h.ear)").dseeName)
        assertEquals("DSEE HX", DeviceSettings(modelName = "WI-1000XM2").dseeName)

        assertEquals("Uses AAC when your phone supports it", ConnectionPriority.SOUND_QUALITY.detailFor(EarbudModel.WF_C510))
        assertEquals("Uses AAC when your phone supports it", ConnectionPriority.SOUND_QUALITY.detailFor(EarbudModel.WF_C700N))
        assertEquals("Uses AAC when your phone supports it", ConnectionPriority.SOUND_QUALITY.detailFor(EarbudModel.WF_L900))
        assertEquals("Uses AAC when your phone supports it", ConnectionPriority.SOUND_QUALITY.detailFor(EarbudModel.WH_CH720N))
        assertEquals("Uses LDAC when your phone supports it", ConnectionPriority.SOUND_QUALITY.detailFor(EarbudModel.WH_ULT900N))
        assertEquals("Uses LDAC when your phone supports it", ConnectionPriority.SOUND_QUALITY.detailFor(EarbudModel.WH_H910N))
        assertEquals("Uses LDAC when your phone supports it", ConnectionPriority.SOUND_QUALITY.detailFor(EarbudModel.WI_1000XM2))

        assertEquals("wf_c510", budArt(0x01, EarbudModel.WF_C510).device)
        assertEquals("yellow", budArt(0x07, EarbudModel.WF_C510).hero3d)
        assertEquals("wf_c700n", budArt(0x01, EarbudModel.WF_C700N).device)
        assertEquals("sage", budArt(0x08, EarbudModel.WF_C700N).hero3d)
        assertEquals("lavender", budArt(0x0e, EarbudModel.WF_C700N).hero3d)
        assertEquals("wf_l900", budArt(0x09, EarbudModel.WF_L900).device)
        assertEquals("gray", budArt(0x09, EarbudModel.WF_L900).hero3d)
        assertEquals("white", budArt(0x02, EarbudModel.WF_L900).hero3d)
        assertEquals("wh_ult900n", budArt(0x01, EarbudModel.WH_ULT900N).device)
        assertEquals("off_white", budArt(0x0b, EarbudModel.WH_ULT900N).hero3d)
        assertEquals("forest_gray", budArt(0x08, EarbudModel.WH_ULT900N).hero3d)
        assertEquals("wh_ch720n", budArt(0x01, EarbudModel.WH_CH720N).device)
        assertEquals("pink", budArt(0x06, EarbudModel.WH_CH720N).hero3d)
        assertEquals("wh_h910n", budArt(0x01, EarbudModel.WH_H910N).device)
        assertEquals("red", budArt(0x04, EarbudModel.WH_H910N).hero3d)
        assertEquals("green", budArt(0x08, EarbudModel.WH_H910N).hero3d)
        assertEquals("orange", budArt(0x0c, EarbudModel.WH_H910N).hero3d)
        assertEquals("wi_1000xm2", budArt(0x01, EarbudModel.WI_1000XM2).device)
        assertEquals("silver", budArt(0x03, EarbudModel.WI_1000XM2).hero3d)
    }

    @Test fun `WF-C510 Ambient-only profile clamps NC to Ambient and exposes no ANC extras`() {
        val (_, s) = session(EarbudModel.WF_C510, color = 0x07)
        assertFalse(s.v1)
        assertEquals(ListeningMode.AMBIENT, s.readMode()!!.mode)
        // Attempting to request Noise Cancelling is clamped to Ambient Sound Mode.
        s.setAmbientSoundMode(ListeningMode.NOISE_CANCELLING, 12, focusOnVoice = true)
        assertEquals(ListeningMode.AMBIENT, s.readMode()!!.mode)
        val r = SonyFeatures.readAll(s, DeviceSettings())
        assertEquals("WF-C510", r.modelName)
        assertEquals("DSEE", r.dseeName)
        assertFalse(r.has(Feature.SPEAK_TO_CHAT))
        assertFalse(r.has(Feature.PAUSE_WHEN_REMOVED))
        assertFalse(r.has(Feature.FIT_TEST))
        assertFalse(r.has(Feature.LE_AUDIO_SWITCH))
    }

    @Test fun `WF-C700N and WF-L900 simulated profiles match capabilities`() {
        val (_, c700) = session(EarbudModel.WF_C700N, color = 0x08)
        assertFalse(c700.v1)
        assertEquals(ListeningMode.NOISE_CANCELLING, c700.readMode()!!.mode)
        val c700r = SonyFeatures.readAll(c700, DeviceSettings())
        assertEquals("WF-C700N", c700r.modelName)
        assertEquals("DSEE", c700r.dseeName)
        assertFalse(c700r.has(Feature.SPEAK_TO_CHAT))
        assertFalse(c700r.has(Feature.PAUSE_WHEN_REMOVED))

        val (_, l900) = session(EarbudModel.WF_L900, color = 0x09)
        assertFalse(l900.v1)
        assertNull(l900.functions()?.ncAsmType)
        assertNull(l900.readMode())
        val l900r = SonyFeatures.readAll(l900, DeviceSettings())
        assertEquals("LinkBuds", l900r.modelName)
        assertEquals("DSEE", l900r.dseeName)
        assertTrue(l900r.has(Feature.SPEAK_TO_CHAT))
        assertTrue(l900r.has(Feature.PAUSE_WHEN_REMOVED))
        assertFalse(l900r.has(Feature.FIT_TEST))
    }

    @Test fun `WH-ULT900N and WH-CH720N simulated profiles work as single-battery MDR v2`() {
        val (ultSim, ult) = session(EarbudModel.WH_ULT900N, color = 0x08)
        assertFalse(ult.v1)
        val ultBat = ult.readBattery()
        assertEquals(85, ultBat.left)
        assertNull(ultBat.right)
        assertNull(ultBat.case)
        // Verified 0x53 EQ+ULT reply exists with ULT1 default.
        val ultEq = ult.request(byteArrayOf(0x56, 0x03))!!
        assertEquals(0x01, ultEq[3].toInt() and 0xff)
        val ultR = SonyFeatures.readAll(ult, DeviceSettings())
        assertEquals("ULT WEAR", ultR.modelName)
        assertEquals("DSEE", ultR.dseeName)
        assertTrue(ultR.has(Feature.QUICK_ACCESS))
        assertFalse(ultR.has(Feature.SPEAK_TO_CHAT))
        // Multipoint confirm alert is 0x06 on ULT WEAR.
        val ultAfterMp = SonyFeatures.setGeneral(ult, ultR, 0xd1, on = true)
        assertTrue(ultSim.received.any { (_, p) -> p.size == 4 && (p[0].toInt() and 0xff) == 0x98 && (p[2].toInt() and 0xff) == 0x06 })
        assertEquals(true, ultAfterMp.general!!.first { it.key == "MULTIPOINT_SETTING" }.on)

        val (_, ch) = session(EarbudModel.WH_CH720N, color = 0x06)
        assertFalse(ch.v1)
        val chBat = ch.readBattery()
        assertEquals(90, chBat.left)
        assertNull(chBat.right)
        assertNull(chBat.case)
        val chR = SonyFeatures.readAll(ch, DeviceSettings())
        assertEquals("WH-CH720N", chR.modelName)
        assertEquals("DSEE", chR.dseeName)
        assertFalse(chR.has(Feature.QUICK_ACCESS))
        assertFalse(chR.has(Feature.SPEAK_TO_CHAT))
        assertFalse(chR.has(Feature.PAUSE_WHEN_REMOVED))
    }

    @Test fun `WH-H910N and WI-1000XM2 speak MDR v1 cleanly with DSEE HX`() {
        val (_, h910) = session(EarbudModel.WH_H910N, color = 0x04)
        assertTrue(h910.v1)
        val h910r = SonyFeatures.readAll(h910, DeviceSettings())
        assertTrue(h910r.mdrV1)
        assertEquals("WH-H910N", h910r.modelName)
        assertEquals("DSEE HX", h910r.dseeName)
        assertEquals(16, h910.functions()!!.table1.size)
        assertFalse(h910r.has(Feature.SPEAK_TO_CHAT))
        assertFalse(h910r.has(Feature.PAUSE_WHEN_REMOVED))
        assertTrue(h910.blocked.isEmpty())

        val (_, wi) = session(EarbudModel.WI_1000XM2, color = 0x03)
        assertTrue(wi.v1)
        val wir = SonyFeatures.readAll(wi, DeviceSettings())
        assertTrue(wir.mdrV1)
        assertEquals("WI-1000XM2", wir.modelName)
        assertEquals("DSEE HX", wir.dseeName)
        assertEquals(17, wi.functions()!!.table1.size)
        assertTrue(FnV1.NC_OPTIMIZER in wi.functions()!!.table1)
        assertFalse(wir.has(Feature.SPEAK_TO_CHAT))
        assertFalse(wir.has(Feature.PAUSE_WHEN_REMOVED))
        assertTrue(wi.blocked.isEmpty())
    }
}
