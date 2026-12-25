package com.peyi.sonypodsbattery

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class BetaModelsTest {
    @Test fun newBeta1ModelsExposeFullArtAndSpecs() {
        assertEquals(10, EarbudModel.entries.size)
        assertEquals(10, EarbudModel.available.size)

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
}
