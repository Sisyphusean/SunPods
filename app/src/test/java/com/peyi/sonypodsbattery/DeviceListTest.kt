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
        EarbudModel.LINKBUDS_CLIP,
        EarbudModel.LINKBUDS_S
    )
    private val headphones = listOf(
        EarbudModel.WH_1000XM6,
        EarbudModel.WH_1000XM5,
        EarbudModel.WH_1000XM4C,
        EarbudModel.WH_1000XM4
    )

    @Test fun everyModelHasASeries() {
        assertTrue(EarbudModel.entries.all { it.series.isNotBlank() })
    }

    @Test fun groupsBySeriesInDeclaredOrder() {
        val g = groupBySeries(models = EarbudModel.entries)
        assertEquals(listOf("1000X", "C", "LinkBuds"), g.map { it.series })
        assertEquals(
            listOf(
                EarbudModel.WF_1000XM6,
                EarbudModel.WF_1000XM5,
                EarbudModel.WF_1000XM4,
                EarbudModel.WH_1000XM6,
                EarbudModel.WH_1000XM5,
                EarbudModel.WH_1000XM4C,
                EarbudModel.WH_1000XM4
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
                EarbudModel.WH_1000XM4
            ),
            groupBySeries("xm", models = EarbudModel.entries).flatMap { it.models }
        )
        assertEquals(listOf(EarbudModel.WF_C710N), groupBySeries("wf c7", models = EarbudModel.entries).flatMap { it.models })
        assertEquals(listOf(EarbudModel.WF_C710N), groupBySeries("WFC710N", models = EarbudModel.entries).flatMap { it.models })
        assertEquals(headphones, groupBySeries("Headphones", models = EarbudModel.entries).flatMap { it.models })
        assertEquals(listOf(EarbudModel.WF_1000XM4, EarbudModel.WH_1000XM4C, EarbudModel.WH_1000XM4), groupBySeries("xm4", models = EarbudModel.entries).flatMap { it.models })
    }

    @Test fun blankSearchShowsEverything() {
        assertEquals(EarbudModel.entries.size, groupBySeries("  ", models = EarbudModel.entries).sumOf { it.models.size })
    }
}
