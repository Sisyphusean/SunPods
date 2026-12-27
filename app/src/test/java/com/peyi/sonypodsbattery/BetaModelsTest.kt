package com.peyi.sonypodsbattery

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class BetaModelsTest {
    @Test fun newBeta1ModelsExposeFullArtAndSpecs() {
        assertEquals(17, EarbudModel.entries.size)
        assertEquals(17, EarbudModel.available.size)

        assertEquals("linkbuds_clip", budArt(0x01, EarbudModel.LINKBUDS_CLIP).device)
        assertEquals("linkbuds_s", budArt(0x01, EarbudModel.LINKBUDS_S).device)
        assertEquals("wh1000xm4c", budArt(0x01, EarbudModel.WH_1000XM4C).device)

        assertEquals("DSEE", DeviceSettings(modelName = "LinkBuds Clip").dseeName)
        assertEquals("DSEE Extreme", DeviceSettings(modelName = "LinkBuds S").dseeName)
        assertEquals("DSEE Extreme", DeviceSettings(modelName = "WH-1000XM4C").dseeName)

        assertEquals("Uses AAC when your phone supports it", ConnectionPriority.SOUND_QUALITY.detailFor(EarbudModel.LINKBUDS_CLIP))
        assertEquals("Uses SBC for a steadier connection in crowded places", ConnectionPriority.STABLE_CONNECTION.detailFor(EarbudModel.LINKBUDS_CLIP))
        assertEquals("Uses LDAC when your phone supports it", ConnectionPriority.SOUND_QUALITY.detailFor(EarbudModel.LINKBUDS_S))
        assertEquals("Uses LDAC when your phone supports it", ConnectionPriority.SOUND_QUALITY.detailFor(EarbudModel.WH_1000XM4C))

        assertTrue(EarbudModel.WH_1000XM4C.pairSteps.last().contains("7 seconds"))
    }

    @Test fun beta2SevenModelsExposeFullArtSpecsAndAliases() {
        assertEquals("wf_c510", budArt(0x01, EarbudModel.WF_C510).device)
        assertEquals("yellow", budArt(0x07, EarbudModel.WF_C510).hero3d)
        assertEquals("wf_c700n", budArt(0x01, EarbudModel.WF_C700N).device)
        assertEquals("lavender", budArt(0x0e, EarbudModel.WF_C700N).hero3d)
        assertEquals("wf_l900", budArt(0x09, EarbudModel.WF_L900).device)
        assertEquals("gray", budArt(0x09, EarbudModel.WF_L900).hero3d)
        assertEquals("wh_ult900n", budArt(0x01, EarbudModel.WH_ULT900N).device)
        assertEquals("forest_gray", budArt(0x08, EarbudModel.WH_ULT900N).hero3d)
        assertEquals("wh_ch720n", budArt(0x01, EarbudModel.WH_CH720N).device)
        assertEquals("pink", budArt(0x06, EarbudModel.WH_CH720N).hero3d)
        assertEquals("wh_h910n", budArt(0x01, EarbudModel.WH_H910N).device)
        assertEquals("orange", budArt(0x0c, EarbudModel.WH_H910N).hero3d)
        assertEquals("wi_1000xm2", budArt(0x01, EarbudModel.WI_1000XM2).device)
        assertEquals("silver", budArt(0x03, EarbudModel.WI_1000XM2).hero3d)

        assertEquals("DSEE", DeviceSettings(modelName = "WF-C510").dseeName)
        assertEquals("DSEE", DeviceSettings(modelName = "WF-C700N").dseeName)
        assertEquals("DSEE", DeviceSettings(modelName = "LinkBuds").dseeName)
        assertEquals("DSEE", DeviceSettings(modelName = "ULT WEAR").dseeName)
        assertEquals("DSEE", DeviceSettings(modelName = "WH-CH720N").dseeName)
        assertEquals("DSEE HX", DeviceSettings(modelName = "WH-H910N").dseeName)
        assertEquals("DSEE HX", DeviceSettings(modelName = "WI-1000XM2").dseeName)

        assertEquals("Uses AAC when your phone supports it", ConnectionPriority.SOUND_QUALITY.detailFor(EarbudModel.WF_C510))
        assertEquals("Uses AAC when your phone supports it", ConnectionPriority.SOUND_QUALITY.detailFor(EarbudModel.WF_C700N))
        assertEquals("Uses AAC when your phone supports it", ConnectionPriority.SOUND_QUALITY.detailFor(EarbudModel.WF_L900))
        assertEquals("Uses AAC when your phone supports it", ConnectionPriority.SOUND_QUALITY.detailFor(EarbudModel.WH_CH720N))
        assertEquals("Uses LDAC when your phone supports it", ConnectionPriority.SOUND_QUALITY.detailFor(EarbudModel.WH_ULT900N))
        assertEquals("Uses LDAC when your phone supports it", ConnectionPriority.SOUND_QUALITY.detailFor(EarbudModel.WH_H910N))
        assertEquals("Uses LDAC when your phone supports it", ConnectionPriority.SOUND_QUALITY.detailFor(EarbudModel.WI_1000XM2))

        assertFalse(EarbudModel.WF_C510.hasAnc)
        assertFalse(EarbudModel.WF_L900.hasAnc)
        assertFalse(EarbudModel.LINKBUDS_CLIP.hasAnc)
        assertTrue(EarbudModel.WF_C700N.hasAnc)
        assertTrue(EarbudModel.WH_ULT900N.hasAnc)

        assertFalse(EarbudModel.WH_CH720N.hasCarryCase)
        assertFalse(EarbudModel.WH_H910N.hasCarryCase)
        assertTrue(EarbudModel.WH_ULT900N.hasCarryCase)
        assertTrue(EarbudModel.WI_1000XM2.hasCarryCase)

        assertEquals(EarbudModel.WH_ULT900N, EarbudModel.fromName("ULT WEAR", includeBeta = true))
        assertEquals(EarbudModel.WH_ULT900N, EarbudModel.fromName("WH-ULT900N", includeBeta = true))
        assertEquals(EarbudModel.WF_L900, EarbudModel.fromName("LinkBuds", includeBeta = true))
        assertEquals(EarbudModel.WF_L900, EarbudModel.fromName("WF-L900", includeBeta = true))
        assertEquals(EarbudModel.LINKBUDS_S, EarbudModel.fromName("LinkBuds S", includeBeta = true))
        assertEquals(EarbudModel.LINKBUDS_CLIP, EarbudModel.fromName("LinkBuds Clip", includeBeta = true))
        assertTrue(EarbudModel.WH_H910N.matchesQuery("h.ear on 3"))
        assertTrue(EarbudModel.WH_ULT900N.matchesQuery("YY2981"))
        assertTrue(EarbudModel.WF_C510.matchesQuery("YY2982"))
        assertTrue(EarbudModel.WI_1000XM2.pairSteps.last().contains("7 seconds"))
        assertTrue(EarbudModel.WH_H910N.pairSteps.last().contains("7 seconds"))
    }

    @Test fun ultWearEqType03ReadsAndWritesWhilePreservingUltMode() {
        val sim = SimulatedEarbuds(WhUlt900nProfile.build(0x01))
        val session = SonyBatteryClient.SonySession(sim).also { it.initialize() }
        val initial = SonyFeatures.readAll(session, DeviceSettings())
        assertTrue(initial.has(Feature.EQ_ULT))
        assertTrue(initial.has(Feature.NOISE_CONTROL))
        assertEquals(0x00, initial.eqPresetCode)
        assertEquals(0, initial.clearBass)
        assertEquals(listOf(0, 0, 0, 0, 0), initial.bands)

        val afterPreset = SonyFeatures.setEqPreset(session, initial, EqPreset.EXCITED)
        assertEquals(EqPreset.EXCITED.code, afterPreset.eqPresetCode)

        val afterBands = SonyFeatures.setEqBands(session, afterPreset, clearBass = 4, bands = listOf(2, 1, 0, -1, 3))
        assertEquals(EqPreset.MANUAL.code, afterBands.eqPresetCode)
        assertEquals(4, afterBands.clearBass)
        assertEquals(listOf(2, 1, 0, -1, 3), afterBands.bands)
    }

    @Test fun openEarModelsReportNoNoiseControlFeature() {
        for (model in listOf(EarbudModel.WF_L900, EarbudModel.LINKBUDS_CLIP)) {
            val sim = SimulatedEarbuds(SimProfiles.forModel(model, 0x01))
            val session = SonyBatteryClient.SonySession(sim).also { it.initialize() }
            val r = SonyFeatures.readAll(session, DeviceSettings())
            assertFalse("${model.id} should not expose NOISE_CONTROL", r.has(Feature.NOISE_CONTROL))
        }
        val c510Sim = SimulatedEarbuds(WfC510Profile.build(0x01))
        val c510Session = SonyBatteryClient.SonySession(c510Sim).also { it.initialize() }
        val c510 = SonyFeatures.readAll(c510Session, DeviceSettings())
        assertTrue("WF-C510 exposes Ambient Sound under NOISE_CONTROL", c510.has(Feature.NOISE_CONTROL))
    }

    @Test fun linkBudsClipExposesListeningModeControlAndTenBandEq() {
        val sim = SimulatedEarbuds(LinkBudsClipProfile.build(0x0e))
        val session = SonyBatteryClient.SonySession(sim).also { it.initialize() }
        val r = SonyFeatures.readAll(session, DeviceSettings())
        assertEquals(0x0e, r.colorCode)
        assertEquals("lavender", budArt(r.colorCode, EarbudModel.LINKBUDS_CLIP).hero3d)
        assertFalse(r.has(Feature.NOISE_CONTROL))
        assertEquals(TouchFunction.PLAYBACK_CONTROL, r.touchLeft)
        assertEquals(TouchFunction.LISTENING_MODE, r.touchRight)
        val rightOptions = r.touchOptions?.get(1).orEmpty().map { it.function }
        assertTrue("Listening Mode should be selectable in Controls", TouchFunction.LISTENING_MODE in rightOptions)
        assertEquals(10, r.eqLayout.bandCount)
        assertEquals("Soft", r.eqLayout.label(r.eqPresetCode))
        assertEquals(10, r.bands?.size)
        var refused = false
        try {
            session.setAmbientSoundMode(ListeningMode.AMBIENT, 20, false)
        } catch (_: EarbudsUnavailableException) {
            refused = true
        }
        assertTrue("Open-ear LinkBuds Clip must refuse noise control writes", refused)
    }

    @Test fun serviceLinkMatchesCaseInsensitiveLePrefixAndRejectsBarePrefix() {
        assertTrue(ServiceLinkCandidates.nameMatchesDevice("le_LinkBuds S", "LinkBuds S", null))
        assertTrue(ServiceLinkCandidates.nameMatchesDevice("LE_LinkBuds S", null, EarbudModel.LINKBUDS_S))
        assertTrue(ServiceLinkCandidates.nameMatchesDevice("LE_WH-1000XM4C", null, EarbudModel.WH_1000XM4C))
        assertFalse(ServiceLinkCandidates.nameMatchesDevice("LE_", "LinkBuds S", EarbudModel.LINKBUDS_S))
    }

    @Test fun whatsNewExtractsBetaSection() {
        val sample = """
            # Changelog

            ## 3.8.0-beta.1

            First public beta.

            ## 3.7.1

            Older release.
        """.trimIndent()
        assertEquals("First public beta.", WhatsNew.section(sample, "3.8.0-beta.1"))
    }

    @Test fun openEarModelsHaveNoNoiseControlEvenBeforeFunctionsArrive() {
        assertFalse(EarbudModel.LINKBUDS_CLIP.hasNoiseControl)
        assertFalse(EarbudModel.WF_L900.hasNoiseControl)
        assertTrue(EarbudModel.WF_C510.hasNoiseControl)
        assertFalse(EarbudModel.WF_C510.hasAnc)
        assertFalse(DeviceSettings(modelName = "LinkBuds Clip").has(Feature.NOISE_CONTROL))
        assertFalse(DeviceSettings(modelName = "LinkBuds").has(Feature.NOISE_CONTROL))
        assertTrue(DeviceSettings(modelName = "WF-C510").has(Feature.NOISE_CONTROL))
    }

    @Test fun quickAccessOptionsHideUnsupportedActions() {
        val clipOpts = QuickAccessAction.options(EarbudModel.LINKBUDS_CLIP)
        assertFalse(QuickAccessAction.CYCLE_NOISE_CONTROL in clipOpts)
        assertFalse(QuickAccessAction.SWITCH_TO_LE_AUDIO in clipOpts)
        val c510Opts = QuickAccessAction.options(EarbudModel.WF_C510)
        assertTrue(QuickAccessAction.CYCLE_NOISE_CONTROL in c510Opts)
        assertFalse(QuickAccessAction.SWITCH_TO_LE_AUDIO in c510Opts)
    }

    @Test fun modeReportParsesAsmOnlyAndExtendedNcAsmTypes() {
        val asmSeamlessOn = SonyBatteryClient.ModeReport.parse(byteArrayOf(0x67, 0x22, 0x01, 0x01, 0x01, 0x0f))!!
        assertEquals(ListeningMode.AMBIENT, asmSeamlessOn.mode)
        assertTrue(asmSeamlessOn.focusOnVoice)
        assertEquals(15, asmSeamlessOn.ambientLevel)

        val asmSeamlessOff = SonyBatteryClient.ModeReport.parse(byteArrayOf(0x67, 0x22, 0x01, 0x00, 0x00, 0x0a))!!
        assertEquals(ListeningMode.OFF, asmSeamlessOff.mode)

        val asmOnOff = SonyBatteryClient.ModeReport.parse(byteArrayOf(0x67, 0x21, 0x01, 0x01, 0x00, 0x01))!!
        assertEquals(ListeningMode.AMBIENT, asmOnOff.mode)

        val type16 = SonyBatteryClient.ModeReport.parse(byteArrayOf(0x67, 0x16, 0x01, 0x01, 0x00, 0x02, 0x00, 0x14))!!
        assertEquals(ListeningMode.NOISE_CANCELLING, type16.mode)
    }

    @Test fun whH910nCustomButtonOmitsNcOptimizer() {
        assertEquals("Switches noise control.", CustomButton.detail("ASSIGNABLE_KEY_ELEM_NCASM", EarbudModel.WH_H910N))
        assertTrue(CustomButton.detail("ASSIGNABLE_KEY_ELEM_NCASM", EarbudModel.WI_1000XM2)!!.contains("optimise"))
    }

    @Test fun linkBudsClipSwitchesListeningModeAndRejectsNoiseControl() {
        val session = SonyBatteryClient.SonySession(SimulatedEarbuds(LinkBudsClipProfile.build()))
        session.initialize()
        val initial = SonyFeatures.readAll(session, DeviceSettings())
        assertTrue(initial.listed(Feature.CLIP_LISTENING_MODE))
        assertEquals(ClipListeningMode.STANDARD, initial.clipListeningMode)

        val voice = SonyFeatures.setClipListeningMode(session, initial, ClipListeningMode.VOICE_BOOST)
        assertEquals(ClipListeningMode.VOICE_BOOST, voice.clipListeningMode)

        val leakage = SonyFeatures.setClipListeningMode(session, voice, ClipListeningMode.SOUND_LEAKAGE)
        assertEquals(ClipListeningMode.SOUND_LEAKAGE, leakage.clipListeningMode)

        val back = SonyFeatures.setClipListeningMode(session, leakage, ClipListeningMode.STANDARD)
        assertEquals(ClipListeningMode.STANDARD, back.clipListeningMode)

        var threw = false
        try {
            session.setAmbientSoundMode(ListeningMode.AMBIENT, 20, false)
        } catch (_: EarbudsUnavailableException) {
            threw = true
        }
        assertTrue("Expected open-ear model to refuse noise control writes", threw)
    }

    @Test fun ultWearSwitchesUltModeWithoutChangingEqPreset() {
        val session = SonyBatteryClient.SonySession(SimulatedEarbuds(WhUlt900nProfile.build()))
        session.initialize()
        val initial = SonyFeatures.readAll(session, DeviceSettings())
        assertEquals(1, initial.ultMode)

        val ult2 = SonyFeatures.setUltMode(session, initial, 2)
        assertEquals(2, ult2.ultMode)
        assertEquals(initial.eqPresetCode, ult2.eqPresetCode)

        val off = SonyFeatures.setUltMode(session, ult2, 0)
        assertEquals(0, off.ultMode)
    }
}
