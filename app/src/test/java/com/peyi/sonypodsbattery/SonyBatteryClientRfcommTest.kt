package com.peyi.sonypodsbattery

import java.io.IOException
import java.util.UUID
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * Android 17 rejects an SDP UUID the device doesn't advertise with an instant "Connection timed
 * out". On a WH-1000XM4 (v1-only) that used to burn the two-timeout budget on v2 before v1 was
 * ever tried. Covers the attempt ordering, slow-timeout classification and abort condition.
 */
class SonyBatteryClientRfcommTest {
    private val v1 = RFCOMM_UUID_V1
    private val v2 = RFCOMM_UUID_V2
    private val unknown = UUID.fromString("00001101-0000-1000-8000-00805f9b34fb")

    @Test fun `two fast v2 timeouts do not abort before v1 is tried`() {
        val order = buildRfcommAttemptOrder(cachedUuids = null, targetModel = null)
        var slowTimeouts = 0
        val tried = mutableSetOf<UUID>()
        var v1Index = -1
        for ((index, attempt) in order.withIndex()) {
            if (shouldAbortRfcommLoop(slowTimeouts, tried)) break
            val (uuid, _) = attempt
            tried += uuid
            if (uuid == v1 && v1Index < 0) v1Index = index
            // Only the two fast v2 attempts run before we expect v1 to appear.
            if (index < 2) {
                val error = IOException("Connection timed out")
                assertFalse(isSlowRfcommTimeout(error, 50L))
                // Simulates the loop's timeout counter staying at 0 for a fast SDP rejection.
                if (isSlowRfcommTimeout(error, 50L)) slowTimeouts++
            } else break
        }
        assertEquals("v1 should be reached in the first two attempts", 1, v1Index)
        assertFalse(shouldAbortRfcommLoop(slowTimeouts, tried))
    }

    @Test fun `two real slow timeouts across v2 and v1 abort cleanly`() {
        val order = buildRfcommAttemptOrder(cachedUuids = null, targetModel = null)
        assertTrue(order.any { it.first == v2 })
        assertTrue(order.any { it.first == v1 })
        var slowTimeouts = 0
        val tried = mutableSetOf<UUID>()
        var attemptsRun = 0
        for ((uuid, _) in order) {
            if (shouldAbortRfcommLoop(slowTimeouts, tried)) break
            tried += uuid
            attemptsRun++
            val error = IOException("Connection timed out")
            assertTrue(isSlowRfcommTimeout(error, 1500L))
            if (isSlowRfcommTimeout(error, 1500L)) slowTimeouts++
        }
        assertEquals("abort after one slow timeout on each protocol", 2, attemptsRun)
        assertTrue(tried.containsAll(listOf(v1, v2)))
        assertTrue(shouldAbortRfcommLoop(slowTimeouts, tried))
    }

    @Test fun `cached v1 SDP with renamed Sony device tries v1 first`() {
        val order = buildRfcommAttemptOrder(cachedUuids = listOf(v1), targetModel = null)
        assertEquals(v1, order.first().first)
        assertEquals(
            listOf(v1 to true, v2 to true, v1 to false, v2 to false),
            order
        )
    }

    @Test fun `known v1 model tries v1 first even without cached UUIDs`() {
        val order = buildRfcommAttemptOrder(cachedUuids = null, targetModel = EarbudModel.WH_1000XM4)
        assertEquals(v1, order.first().first)
        assertEquals(listOf(v1 to true, v2 to true, v1 to false, v2 to false), order)
    }

    @Test fun `unknown device with both or unrelated cached UUIDs keeps v2 first and interleaves`() {
        assertEquals(
            listOf(v2 to true, v1 to true, v2 to false, v1 to false),
            buildRfcommAttemptOrder(cachedUuids = null, targetModel = null)
        )
        assertEquals(
            listOf(v2 to true, v1 to true, v2 to false, v1 to false),
            buildRfcommAttemptOrder(cachedUuids = listOf(v1, v2), targetModel = null)
        )
        assertEquals(
            listOf(v2 to true, v1 to true, v2 to false, v1 to false),
            buildRfcommAttemptOrder(cachedUuids = listOf(unknown), targetModel = null)
        )
    }

    @Test fun `fast timeout is not counted but real TimeoutException or slow timeout is`() {
        assertFalse(isSlowRfcommTimeout(IOException("Connection timed out"), 50L))
        assertTrue(isSlowRfcommTimeout(IOException("Connection timed out"), 1500L))
        assertTrue(isSlowRfcommTimeout(IOException("read timed out"), 2000L))
        assertFalse(isSlowRfcommTimeout(IOException("Connection refused"), 5000L))
        assertTrue(isSlowRfcommTimeout(java.util.concurrent.TimeoutException(), 10L))
    }

    @Test fun `abort never fires before both UUIDs were tried`() {
        assertFalse(shouldAbortRfcommLoop(2, emptySet()))
        assertFalse(shouldAbortRfcommLoop(2, setOf(v2)))
        assertFalse(shouldAbortRfcommLoop(2, setOf(v1)))
        assertTrue(shouldAbortRfcommLoop(2, setOf(v1, v2)))
    }

    @Test fun `last good attempt is tried first`() {
        val order = buildRfcommAttemptOrder(cachedUuids = listOf(v1), targetModel = null, lastGood = v1 to false)
        assertEquals(v1 to false, order.first())
        assertEquals(4, order.size)
        assertEquals(4, order.toSet().size)
    }

    @Test fun `v2 lastGood does not override known v1-only models`() {
        val order = buildRfcommAttemptOrder(cachedUuids = null, targetModel = EarbudModel.WH_1000XM4, lastGood = v2 to true)
        assertEquals("v1 should stay first for WH-1000XM4", v1, order.first().first)
    }
}
