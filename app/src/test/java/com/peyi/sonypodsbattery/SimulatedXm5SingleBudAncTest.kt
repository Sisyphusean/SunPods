package com.peyi.sonypodsbattery

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * End-to-end verification of [SingleBudAncGuard] against simulated WF-1000XM5 earbuds
 * built from real recorded firmware 6.1.0 replies ([SimProfiles.XM5]).
 */
class SimulatedXm5SingleBudAncTest {

    private fun session(sim: SimulatedEarbuds = SimulatedEarbuds(SimProfiles.XM5)) =
        sim to SonyBatteryClient.SonySession(sim).also { it.initialize() }

    private fun readState(s: SonyBatteryClient.SonySession): BatteryState {
        val b = s.readBattery()
        val m = s.readMode()
        return BatteryState(
            left = b.left,
            right = b.right,
            case = b.case,
            leftCharging = b.leftCharging,
            rightCharging = b.rightCharging,
            caseCharging = b.caseCharging,
            listeningMode = m?.mode,
            ambientLevel = m?.ambientLevel ?: 20,
            focusOnVoice = m?.focusOnVoice ?: false,
        )
    }

    /** 23 09 [leftPct] [leftCharging] [rightPct] [rightCharging] ... */
    private fun setLeftCharging(sim: SimulatedEarbuds, charging: Boolean) {
        val payload = sim.state[SonyProtocol.DATA_MDR, 0x23, 0x09]!!
        sim.state[SonyProtocol.DATA_MDR, 0x23, 0x09] = payload.copyOf().also {
            it[3] = if (charging) 0x01 else 0x00
        }
    }

    /** 23 09 [leftPct] [leftCharging] [rightPct] [rightCharging] ... */
    private fun setRightCharging(sim: SimulatedEarbuds, charging: Boolean) {
        val payload = sim.state[SonyProtocol.DATA_MDR, 0x23, 0x09]!!
        sim.state[SonyProtocol.DATA_MDR, 0x23, 0x09] = payload.copyOf().also {
            it[5] = if (charging) 0x01 else 0x00
        }
    }

    /** 67 17 01 [enabled] [ambient: 0=NC, 1=Ambient] [focus] [level] */
    private fun setListeningMode(sim: SimulatedEarbuds, nc: Boolean, ambientLevel: Int = 20) {
        val payload = sim.state[SonyProtocol.DATA_MDR, 0x67, 0x17]!!
        sim.state[SonyProtocol.DATA_MDR, 0x67, 0x17] = payload.copyOf().also {
            it[3] = 0x01
            it[4] = if (nc) 0x00 else 0x01
            it[6] = ambientLevel.toByte()
        }
    }

    @Test
    fun `two buds to one bud firmware drop automatically restores NC on simulated XM5`() {
        val (sim, s) = session()
        val guard = SingleBudAncGuard(cooldownMs = 4_000L)

        // Start with 2 buds active in NC.
        setListeningMode(sim, nc = true)
        val state0 = readState(s)
        assertEquals(2, SingleBudAncGuard.activeBudCount(state0))
        assertEquals(ListeningMode.NOISE_CANCELLING, state0.listeningMode)
        assertEquals(SingleBudAncGuard.Decision.NONE, guard.evaluate(state0, nowMs = 0L))

        // Simulate XM5 firmware dropping to Ambient when left bud goes into the case.
        setLeftCharging(sim, charging = true)
        setListeningMode(sim, nc = false)
        val state1 = readState(s)
        assertEquals(1, SingleBudAncGuard.activeBudCount(state1))
        assertEquals(ListeningMode.AMBIENT, state1.listeningMode)

        assertEquals(SingleBudAncGuard.Decision.RESTORE_NC, guard.evaluate(state1, nowMs = 5_000L))

        // Apply NC restoration over MDR and verify the simulated XM5 reads back NC.
        val note = s.setAmbientSoundMode(ListeningMode.NOISE_CANCELLING, state1.ambientLevel, state1.focusOnVoice)
        assertTrue(note, note.startsWith("applied"))
        assertEquals(ListeningMode.NOISE_CANCELLING, s.readMode()!!.mode)
    }

    @Test
    fun `manual switch to ambient while wearing one bud is respected without fighting`() {
        val (sim, s) = session()
        val guard = SingleBudAncGuard(cooldownMs = 4_000L)

        setLeftCharging(sim, charging = true)
        setListeningMode(sim, nc = false)
        val state1 = readState(s)
        assertEquals(SingleBudAncGuard.Decision.RESTORE_NC, guard.evaluate(state1, nowMs = 5_000L))
        s.setAmbientSoundMode(ListeningMode.NOISE_CANCELLING, state1.ambientLevel, state1.focusOnVoice)
        assertEquals(ListeningMode.NOISE_CANCELLING, s.readMode()!!.mode)

        // User manually switches to Ambient while still on 1 bud.
        s.setAmbientSoundMode(ListeningMode.AMBIENT, 20, false)
        assertEquals(ListeningMode.AMBIENT, s.readMode()!!.mode)

        // Guard must not fight the user's manual choice.
        assertEquals(SingleBudAncGuard.Decision.NONE, guard.evaluate(readState(s), nowMs = 10_000L))
    }

    @Test
    fun `putting both buds back in resets guard for next single bud transition`() {
        val (sim, s) = session()
        val guard = SingleBudAncGuard(cooldownMs = 4_000L)

        // First 1-bud session: restore NC.
        setLeftCharging(sim, charging = true)
        setListeningMode(sim, nc = false)
        val state1 = readState(s)
        assertEquals(SingleBudAncGuard.Decision.RESTORE_NC, guard.evaluate(state1, nowMs = 5_000L))
        s.setAmbientSoundMode(ListeningMode.NOISE_CANCELLING, state1.ambientLevel, state1.focusOnVoice)

        // Both buds active again -> resets guard.
        setLeftCharging(sim, charging = false)
        val state2 = readState(s)
        assertEquals(2, SingleBudAncGuard.activeBudCount(state2))
        assertEquals(SingleBudAncGuard.Decision.NONE, guard.evaluate(state2, nowMs = 10_000L))

        // Right bud goes into case and firmware drops to Ambient -> triggers RESTORE_NC again.
        setRightCharging(sim, charging = true)
        setListeningMode(sim, nc = false)
        val state3 = readState(s)
        assertEquals(1, SingleBudAncGuard.activeBudCount(state3))
        assertEquals(SingleBudAncGuard.Decision.RESTORE_NC, guard.evaluate(state3, nowMs = 15_000L))

        val note = s.setAmbientSoundMode(ListeningMode.NOISE_CANCELLING, state3.ambientLevel, state3.focusOnVoice)
        assertTrue(note, note.startsWith("applied"))
        assertEquals(ListeningMode.NOISE_CANCELLING, s.readMode()!!.mode)
    }

    @Test
    fun `starting directly with one bud out of case in ambient restores NC`() {
        val (sim, s) = session()
        val guard = SingleBudAncGuard(cooldownMs = 4_000L)

        setLeftCharging(sim, charging = true)
        setListeningMode(sim, nc = false)
        val state = readState(s)
        assertEquals(1, SingleBudAncGuard.activeBudCount(state))
        assertEquals(ListeningMode.AMBIENT, state.listeningMode)

        assertEquals(SingleBudAncGuard.Decision.RESTORE_NC, guard.evaluate(state, nowMs = 1_000L))
        val note = s.setAmbientSoundMode(ListeningMode.NOISE_CANCELLING, state.ambientLevel, state.focusOnVoice)
        assertTrue(note, note.startsWith("applied"))
        assertEquals(ListeningMode.NOISE_CANCELLING, s.readMode()!!.mode)
    }

    @Test
    fun `cooldown prevents rapid re-triggers within 4 seconds`() {
        val guard = SingleBudAncGuard(cooldownMs = 4_000L)
        val oneBudAmbient = BatteryState(left = 80, right = 90, leftCharging = true, rightCharging = false, listeningMode = ListeningMode.AMBIENT)
        val twoBuds = BatteryState(left = 80, right = 90, leftCharging = false, rightCharging = false, listeningMode = ListeningMode.NOISE_CANCELLING)

        assertEquals(SingleBudAncGuard.Decision.RESTORE_NC, guard.evaluate(oneBudAmbient, nowMs = 10_000L))
        assertEquals(SingleBudAncGuard.Decision.NONE, guard.evaluate(twoBuds, nowMs = 10_500L))
        // Within 4 s cooldown -> suppressed.
        assertEquals(SingleBudAncGuard.Decision.NONE, guard.evaluate(oneBudAmbient, nowMs = 11_000L))
        // After 4 s cooldown -> allowed.
        assertEquals(SingleBudAncGuard.Decision.RESTORE_NC, guard.evaluate(oneBudAmbient, nowMs = 15_000L))
    }

    @Test
    fun `both buds charging or absent returns NONE`() {
        val (sim, s) = session()
        val guard = SingleBudAncGuard(cooldownMs = 4_000L)

        setLeftCharging(sim, charging = true)
        setRightCharging(sim, charging = true)
        val state = readState(s)
        assertEquals(0, SingleBudAncGuard.activeBudCount(state))
        assertEquals(SingleBudAncGuard.Decision.NONE, guard.evaluate(state, nowMs = 5_000L))
    }
}
