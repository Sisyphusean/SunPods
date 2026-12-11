package com.peyi.sonypodsbattery

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class AllModelsGuardsTest {

    private fun bytes(vararg v: Int) = ByteArray(v.size) { v[it].toByte() }

    private fun session(model: EarbudModel): Pair<SimulatedEarbuds, SonyBatteryClient.SonySession> {
        val sim = SimulatedEarbuds(SimProfiles.forModel(model, 0x01))
        return sim to SonyBatteryClient.SonySession(sim).also { it.initialize() }
    }

    private fun readState(s: SonyBatteryClient.SonySession): BatteryState {
        val b = s.readBattery()
        val m = s.readMode()
        return BatteryState(
            left = b.left, right = b.right, case = b.case,
            leftCharging = b.leftCharging, rightCharging = b.rightCharging,
            caseCharging = b.caseCharging,
            listeningMode = m?.mode,
            ambientLevel = m?.ambientLevel ?: 20,
            focusOnVoice = m?.focusOnVoice ?: false
        )
    }

    @Test
    fun singleBudAnc_restoresNC_onWF1000XM4() {
        val (sim, s) = session(EarbudModel.WF_1000XM4)
        sim.state[SonyProtocol.DATA_MDR, 0x23, 0x09]!!.let { it[3] = 0x01 }
        sim.state[SonyProtocol.DATA_MDR, 0x67, 0x15]!!.let { it[4] = 0x01 }
        val state = readState(s)
        assertEquals(1, SingleBudAncGuard.activeBudCount(state))
        assertEquals(ListeningMode.AMBIENT, state.listeningMode)
        assertEquals(SingleBudAncGuard.Decision.RESTORE_NC, SingleBudAncGuard().evaluate(state, 5_000L))
        assertTrue(s.setAmbientSoundMode(ListeningMode.NOISE_CANCELLING, state.ambientLevel, state.focusOnVoice).startsWith("applied"))
        assertEquals(ListeningMode.NOISE_CANCELLING, s.readMode()!!.mode)
    }

    @Test
    fun singleBudAnc_restoresNC_onWFC710N() {
        val (sim, s) = session(EarbudModel.WF_C710N)
        sim.state[SonyProtocol.DATA_MDR, 0x67, 0x17]!!.let { it[4] = 0x01 }
        val state = readState(s)
        assertEquals(1, SingleBudAncGuard.activeBudCount(state))
        assertEquals(ListeningMode.AMBIENT, state.listeningMode)
        assertEquals(SingleBudAncGuard.Decision.RESTORE_NC, SingleBudAncGuard().evaluate(state, 5_000L))
        assertTrue(s.setAmbientSoundMode(ListeningMode.NOISE_CANCELLING, state.ambientLevel, state.focusOnVoice).startsWith("applied"))
        assertEquals(ListeningMode.NOISE_CANCELLING, s.readMode()!!.mode)
    }

    @Test
    fun singleBudAnc_restoresNC_onWF1000XM6() {
        val (sim, s) = session(EarbudModel.WF_1000XM6)
        sim.state[SonyProtocol.DATA_MDR, 0x23, 0x09]!!.let { it[3] = 0x01 }
        sim.state[SonyProtocol.DATA_MDR, 0x67, 0x19]!!.let { it[4] = 0x01 }
        val state = readState(s)
        assertEquals(1, SingleBudAncGuard.activeBudCount(state))
        assertEquals(ListeningMode.AMBIENT, state.listeningMode)
        assertEquals(SingleBudAncGuard.Decision.RESTORE_NC, SingleBudAncGuard().evaluate(state, 5_000L))
        assertTrue(s.setAmbientSoundMode(ListeningMode.NOISE_CANCELLING, state.ambientLevel, state.focusOnVoice).startsWith("applied"))
        assertEquals(ListeningMode.NOISE_CANCELLING, s.readMode()!!.mode)
    }

    @Test
    fun speakToChatPauseGuard_coversAllVariants() {
        val g = SpeakToChatPauseGuard()
        val playing = bytes(0xa5, 0x01, 0x00, 0x01, 0x00)

        // Start window: f5 0c 00 01 -> a5 01 00 01 00
        assertEquals(SpeakToChatPauseGuard.Action.NONE, g.onMdrFrame(bytes(0xf5, 0x0c, 0x00, 0x01), false, 0L))
        assertEquals(SpeakToChatPauseGuard.Action.PAUSE_MEDIA, g.onMdrFrame(playing, true, 1_000L))

        // Start window: f5 02 01 -> a5 01 00 01 00
        g.reset()
        assertEquals(SpeakToChatPauseGuard.Action.NONE, g.onMdrFrame(bytes(0xf5, 0x02, 0x01), false, 0L))
        assertEquals(SpeakToChatPauseGuard.Action.PAUSE_MEDIA, g.onMdrFrame(playing, true, 1_000L))

        // End window: f5 05 00 01 -> f5 05 00 00 -> a5 01 00 01 00
        g.reset()
        assertEquals(SpeakToChatPauseGuard.Action.NONE, g.onMdrFrame(bytes(0xf5, 0x05, 0x00, 0x01), false, 0L))
        assertEquals(SpeakToChatPauseGuard.Action.NONE, g.onMdrFrame(bytes(0xf5, 0x05, 0x00, 0x00), false, 1_000L))
        assertEquals(SpeakToChatPauseGuard.Action.PAUSE_MEDIA, g.onMdrFrame(playing, true, 2_000L))

        // Playing before STC: f5 02 01 (isMusicActiveNow=true) -> f5 02 00 -> a5 01 00 01 00 -> NONE
        g.reset()
        assertEquals(SpeakToChatPauseGuard.Action.NONE, g.onMdrFrame(bytes(0xf5, 0x02, 0x01), true, 0L))
        assertEquals(SpeakToChatPauseGuard.Action.NONE, g.onMdrFrame(bytes(0xf5, 0x02, 0x00), true, 1_000L))
        assertEquals(SpeakToChatPauseGuard.Action.NONE, g.onMdrFrame(playing, true, 2_000L))
    }
}
