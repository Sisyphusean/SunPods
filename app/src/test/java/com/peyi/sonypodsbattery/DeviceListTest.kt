package com.peyi.sonypodsbattery

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class DeviceListTest {
    private val buds = listOf(
        EarbudModel.WF_1000XM6,
        EarbudModel.WF_1000XM5,
        EarbudModel.WF_1000XM4,
        EarbudModel.WF_C710N,
        EarbudModel.WF_C700N,
        EarbudModel.WF_C510,
        EarbudModel.LINKBUDS_CLIP,
        EarbudModel.LINKBUDS_S,
        EarbudModel.WF_L900
    )
    private val headphones = listOf(
        EarbudModel.WH_1000XM6,
        EarbudModel.WH_1000XM5,
        EarbudModel.WH_1000XM4C,
        EarbudModel.WH_1000XM4,
        EarbudModel.WI_1000XM2,
        EarbudModel.WH_ULT900N,
        EarbudModel.WH_CH720N,
        EarbudModel.WH_H910N
    )

    @Test fun everyModelHasASeries() {
        assertTrue(EarbudModel.entries.all { it.series.isNotBlank() })
    }

    @Test fun groupsBySeriesInDeclaredOrder() {
        val g = groupBySeries(models = EarbudModel.entries)
        assertEquals(listOf("1000X", "C", "LinkBuds", "ULT", "CH", "h.ear"), g.map { it.series })
        assertEquals(
            listOf(
                EarbudModel.WF_1000XM6,
                EarbudModel.WF_1000XM5,
                EarbudModel.WF_1000XM4,
                EarbudModel.WH_1000XM6,
                EarbudModel.WH_1000XM5,
                EarbudModel.WH_1000XM4C,
                EarbudModel.WH_1000XM4,
                EarbudModel.WI_1000XM2
            ),
            g.first().models
        )
        assertEquals(EarbudModel.entries.toSet(), g.flatMap { it.models }.toSet())
    }

    @Test fun availableMatchesBuildVariantFlag() {
        val expected = if (BuildConfig.IS_BETA || BuildConfig.TOOLS) EarbudModel.entries.size else EarbudModel.entries.count { !it.betaOnly }
        assertEquals(expected, EarbudModel.available.size)
        assertEquals(expected, groupBySeries().sumOf { it.models.size })
    }

    @Test fun familyFilterKeepsOnlyThatKind() {
        assertEquals(buds, groupBySeries(family = false, models = EarbudModel.entries).flatMap { it.models })
        assertEquals(headphones, groupBySeries(family = true, models = EarbudModel.entries).flatMap { it.models })
    }

    @Test fun searchIgnoresCaseSpacesAndDashes() {
        assertEquals(
            listOf(
                EarbudModel.WF_1000XM6,
                EarbudModel.WF_1000XM5,
                EarbudModel.WF_1000XM4,
                EarbudModel.WH_1000XM6,
                EarbudModel.WH_1000XM5,
                EarbudModel.WH_1000XM4C,
                EarbudModel.WH_1000XM4,
                EarbudModel.WI_1000XM2
            ),
            groupBySeries("xm", models = EarbudModel.entries).flatMap { it.models }
        )
        assertEquals(listOf(EarbudModel.WF_C710N, EarbudModel.WF_C700N), groupBySeries("wf c7", models = EarbudModel.entries).flatMap { it.models })
        assertEquals(listOf(EarbudModel.WF_C710N), groupBySeries("WFC710N", models = EarbudModel.entries).flatMap { it.models })
        assertEquals(headphones, groupBySeries("Headphones", models = EarbudModel.entries).flatMap { it.models })
        assertEquals(listOf(EarbudModel.WF_1000XM4, EarbudModel.WH_1000XM4C, EarbudModel.WH_1000XM4), groupBySeries("xm4", models = EarbudModel.entries).flatMap { it.models })
        assertEquals(listOf(EarbudModel.WH_ULT900N), groupBySeries("WH-ULT900N", models = EarbudModel.entries).flatMap { it.models })
        assertEquals(listOf(EarbudModel.WH_H910N), groupBySeries("h.ear on 3", models = EarbudModel.entries).flatMap { it.models })
        assertEquals(listOf(EarbudModel.WF_L900), groupBySeries("WF-L900", models = EarbudModel.entries).flatMap { it.models })
    }

    @Test fun blankSearchShowsEverything() {
        assertEquals(EarbudModel.entries.size, groupBySeries("  ", models = EarbudModel.entries).sumOf { it.models.size })
    }
}
