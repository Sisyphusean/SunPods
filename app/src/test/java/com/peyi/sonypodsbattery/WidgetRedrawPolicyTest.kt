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

    private fun redraw(
        previous: BatteryState = base,
        current: BatteryState = base,
        automatic: Boolean = true,
        a2dpTriggered: Boolean = false,
        postInteraction: Boolean = false,
        modeSynced: Boolean = false
    ) = shouldRedrawWidget(previous, current, automatic, a2dpTriggered, postInteraction, modeSynced)

    @Test fun `unchanged automatic poll skips widget redraw`() {
        assertFalse(redraw(current = base.copy(updatedAt = 1234L)))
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
        changes.forEach { next -> assertTrue(redraw(current = next)) }
        assertTrue(redraw(modeSynced = true))
    }

    @Test fun `manual and connect refreshes redraw while postInteraction skips status flip`() {
        assertTrue(redraw(automatic = false))
        assertTrue(redraw(a2dpTriggered = true))
        assertFalse(redraw(postInteraction = true))
        assertFalse(
            redraw(
                previous = base.copy(status = "Switched to Noise Cancelling"),
                current = base.copy(status = "Updated just now"),
                postInteraction = true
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
