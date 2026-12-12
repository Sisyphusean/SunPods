package com.peyi.sonypodsbattery

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class WidgetRedrawPolicyTest {
    private val base = BatteryState(
        left = 80,
        right = 80,
        case = 50,
        leftCharging = false,
        rightCharging = false,
        caseCharging = false,
        listeningMode = ListeningMode.NOISE_CANCELLING,
        ambientLevel = 10,
        focusOnVoice = false,
        status = "Updated just now"
    )

    @Test fun `unchanged automatic poll skips widget redraw`() {
        assertFalse(
            shouldRedrawWidget(
                previous = base,
                current = base.copy(updatedAt = 1234L),
                automatic = true,
                a2dpTriggered = false,
                postInteraction = false,
                modeSynced = false
            )
        )
    }

    @Test fun `automatic poll redraws when battery, charging, mode, or status changes`() {
        val changes = listOf(
            base.copy(left = 79),
            base.copy(right = 79),
            base.copy(case = 49),
            base.copy(leftCharging = true),
            base.copy(rightCharging = true),
            base.copy(caseCharging = true),
            base.copy(listeningMode = ListeningMode.AMBIENT),
            base.copy(ambientLevel = 15),
            base.copy(focusOnVoice = true),
            base.copy(status = "Couldn't reach your earbuds.")
        )
        changes.forEach { next ->
            assertTrue(
                shouldRedrawWidget(
                    previous = base,
                    current = next,
                    automatic = true,
                    a2dpTriggered = false,
                    postInteraction = false,
                    modeSynced = false
                )
            )
        }
        assertTrue(
            shouldRedrawWidget(
                previous = base,
                current = base,
                automatic = true,
                a2dpTriggered = false,
                postInteraction = false,
                modeSynced = true
            )
        )
    }

    @Test fun `manual and connect refreshes always redraw while unchanged postInteraction skips`() {
        assertTrue(
            shouldRedrawWidget(
                previous = base,
                current = base,
                automatic = false,
                a2dpTriggered = false,
                postInteraction = false,
                modeSynced = false
            )
        )
        assertTrue(
            shouldRedrawWidget(
                previous = base,
                current = base,
                automatic = true,
                a2dpTriggered = true,
                postInteraction = false,
                modeSynced = false
            )
        )
        assertFalse(
            shouldRedrawWidget(
                previous = base,
                current = base,
                automatic = true,
                a2dpTriggered = false,
                postInteraction = true,
                modeSynced = false
            )
        )
    }

    @Test fun `polling interval stretches to 30 minutes when steady and screen is off`() {
        assertEquals(5 * 60 * 1000L, BatteryPollingService.nextPollInterval(steady = false, screenInteractive = true))
        assertEquals(5 * 60 * 1000L, BatteryPollingService.nextPollInterval(steady = false, screenInteractive = false))
        assertEquals(15 * 60 * 1000L, BatteryPollingService.nextPollInterval(steady = true, screenInteractive = true))
        assertEquals(30 * 60 * 1000L, BatteryPollingService.nextPollInterval(steady = true, screenInteractive = false))
    }
}
