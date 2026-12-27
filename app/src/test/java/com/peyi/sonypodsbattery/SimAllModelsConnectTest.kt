package com.peyi.sonypodsbattery

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Assert.fail
import org.junit.Test

/**
 * Regression guard for Demo mode ("Demo: On"): every supported model, including the MDR v1
 * WH-1000XM4 and all headphones, must open a simulated session, answer the handshake and
 * report battery/status without failing or throwing SonyControlChannelUnavailableException.
 */
class SimAllModelsConnectTest {
    @Test fun `all seventeen models connect initialize and report battery and status in SimMode`() {
        assertEquals("expected all seventeen EarbudModel entries", 17, EarbudModel.entries.size)
        for (model in EarbudModel.entries) {
            val profile = SimProfiles.forModel(model, 0x01)
            assertEquals("profile belongs to ${model.id}", model, profile.model)
            val sim = SimulatedEarbuds(profile)
            try {
                val session = SonyBatteryClient.SonySession(sim)
                session.initialize()
                assertEquals(
                    "protocol mismatch for ${model.id}",
                    model in RFCOMM_V1_ONLY_MODELS,
                    session.v1
                )
                val result = SonyBatteryClient.refreshOn(session, quietHours = {}, codec = {})
                val left = result.left
                assertNotNull("${model.id}: no battery reported", left)
                assertTrue("${model.id}: battery level $left out of range", left!! in 0..100)
                if (model.headphones) {
                    assertNull("${model.id}: headphones should not report a right battery", result.right)
                } else {
                    assertNotNull("${model.id}: no right battery reported", result.right)
                    assertNotNull("${model.id}: no case battery reported", result.case)
                }
                if (model == EarbudModel.LINKBUDS_CLIP || model == EarbudModel.WF_L900) {
                    // Open-ear / open-ring designs have no ANC / Ambient Sound mode.
                    assertNull("${model.id}: open-ear model should not report NC/ASM mode", result.mode)
                    assertNull("${model.id}: open-ear readMode() should return null", session.readMode())
                } else {
                    assertNotNull("${model.id}: no listening mode/status reported", result.mode)
                    assertNotNull("${model.id}: follow-up status read failed", session.readMode())
                }
            } catch (error: SonyControlChannelUnavailableException) {
                fail("${model.id} failed with SonyControlChannelUnavailableException: ${error.message}")
            } catch (error: Exception) {
                fail("${model.id} failed: ${error.javaClass.simpleName}: ${error.message}")
            }
        }
    }
}
