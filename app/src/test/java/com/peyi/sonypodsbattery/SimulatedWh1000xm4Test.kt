package com.peyi.sonypodsbattery

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Assert.fail
import org.junit.Test

/**
 * SunPods against simulated WH-1000XM4 headphones (reconstructed; see Wh1000xm4Profile). They speak
 * MDR v1, where many v2 opcodes mean something else (22 is power off, e8 01 the connection mode,
 * T2 48 01 01 01 "prompts on"), so the first tests prove that nothing v2 ever reaches them.
 */
class SimulatedWh1000xm4Test {
    private val t1 = SonyProtocol.DATA_MDR
    private val t2 = SonyProtocol.DATA_MDR_NO2

    private fun session(color: Int = 0x01): Pair<SimulatedEarbuds, SonyBatteryClient.SonySession> {
        val sim = SimulatedEarbuds(Wh1000xm4Profile.build(color))
        return sim to SonyBatteryClient.SonySession(sim).also { it.initialize() }
    }

    private fun hex(b: ByteArray) = b.joinToString(" ") { "%02x".format(it.toInt() and 0xff) }
    private fun bytes(vararg v: Int) = ByteArray(v.size) { v[it].toByte() }

    /** Everything the app sent, as "table: hex" (T1 or T2). */
    private fun SimulatedEarbuds.sent() = received.map { (table, p) -> (if (table == t2) "T2: " else "T1: ") + hex(p) }
    private fun SimulatedEarbuds.sent(line: String) = line in sent()

    // The v1 messages SunPods may send, written out here independently of MdrV1's gate. "xx" is any byte.
    private val v1Reads = listOf(
        "T1: 00 00", "T1: 04 01", "T1: 04 02", "T1: 04 03", "T1: 06 00",
        "T1: 10 00", "T1: 18 00", "T1: 56 01", "T1: 66 02", "T1: e6 01", "T1: e6 02",
        "T1: f6 03", "T1: f0 04", "T1: f6 04", "T1: f6 05", "T1: fa 05",
        "T1: d0 d1 01", "T1: d0 d2 01", "T1: d0 d3 01", "T1: d6 d1", "T1: d6 d2", "T1: d6 d3",
        "T1: a2 01", "T1: a6 01 00", "T1: a6 01 20", "T2: 46 01 01",
    )
    private val v1Writes = listOf(
        "T1: 58 01 xx 00", "T1: 58 01 ff 06 xx xx xx xx xx xx", "T1: e8 01 00 0[01]", "T1: e8 02 00 0[01]",
        "T1: 68 02 (11|00) 02 0[0-2] 01 0[01] xx", "T1: f8 03 00 0[01]", "T1: f8 04 01 1[01] 00",
        "T1: f8 05 01 0[01]", "T1: fc 05 00 0[0-2] 0[01] 0[0-3]", "T1: d8 d[1-3] 01 0[01]", "T1: d8 d1 02 0[0-2]",
        "T1: 94 01 00", "T1: 98 01 xx 01", "T1: a4 01 00 0[1237]", "T1: a8 01 20 xx", "T1: 22 00 01",
        "T2: 48 01 01 0[01]",
    )
    private val v1Patterns = (v1Reads + v1Writes).map { Regex(it.replace("xx", "[0-9a-f]{2}")) }

    /** v2 messages that would do harm on v1, or that v1 doesn't know: none may ever be sent. */
    private val forbidden = listOf(
        "T1: 22 09", "T1: 22 0a", "T1: 22 00", "T1: 24 03 01", "T1: 94 00 00", "T1: 66 17", "T1: 66 15",
        "T1: 56 00", "T1: e6 00", "T1: 12 02", "T1: 46 0c", "T1: f6 01", "T1: f6 0c", "T2: 46 01", "T2: 46 20",
    )

    private fun assertOnlyV1(sim: SimulatedEarbuds) {
        for (line in sim.sent()) {
            assertTrue("not a v1 message SunPods sends: $line", v1Patterns.any { it.matches(line) })
            assertFalse("v2 message sent to v1 headphones: $line", line in forbidden)
            assertFalse("v2 layout sent to v1 headphones: $line", line.startsWith("T1: f8 03 02") || line.startsWith("T1: d8 d2 00") || line.startsWith("T1: fc 03"))
        }
    }

    @Test fun `the model is recognised as headphones, and only the original WH-1000XM4`() {
        assertEquals(EarbudModel.WH_1000XM4, EarbudModel.fromName("WH-1000XM4"))
        assertEquals(EarbudModel.WH_1000XM4, EarbudModel.fromName("WH1000XM4"))
        // The BLE pairing helper has no control channel, and the XM4C is a newer v2 product.
        assertNull(EarbudModel.fromName("LE_WH-1000XM4"))
        assertEquals(EarbudModel.WH_1000XM4C, EarbudModel.fromName("WH-1000XM4C"))
        // Earbuds and headphones never match each other's names.
        assertEquals(EarbudModel.WF_1000XM4, EarbudModel.fromName("WF-1000XM4"))
        assertEquals(EarbudModel.WH_1000XM5, EarbudModel.fromName("WH-1000XM5"))
        assertEquals(EarbudModel.WF_1000XM5, EarbudModel.fromName("WF-1000XM5"))
        assertFalse(EarbudModel.WF_1000XM4.matches("WH-1000XM4"))
        assertFalse(EarbudModel.WH_1000XM4.matches("WF-1000XM4"))
        assertFalse(EarbudModel.WH_1000XM4.matches("WH-1000XM5"))
        assertFalse(EarbudModel.WH_1000XM5.matches("WH-1000XM4"))
        assertTrue(EarbudModel.WH_1000XM4.namePattern.matcher("WH-1000XM4").matches())
        assertFalse(EarbudModel.WH_1000XM4.namePattern.matcher("LE_WH-1000XM4").matches())
        assertFalse(EarbudModel.WH_1000XM4.namePattern.matcher("WH-1000XM4C").matches())

        val m = EarbudModel.WH_1000XM4
        assertTrue(m.headphones)
        assertEquals("headphones", m.noun)
        assertEquals(30.0, m.ratedHoursNc, 0.0)
        assertEquals(38.0, m.ratedHoursOff, 0.0)
        assertEquals(0.0, m.caseCharges, 0.0)
        assertEquals(EarbudModel.WH_1000XM4, SimProfiles.forModel(m, 0x01).model)
    }

    @Test fun `the 4-byte handshake reply makes a v1 session, and v2 stays v2`() {
        val (_, s) = session()
        assertTrue(s.v1)
        val xm5 = SonyBatteryClient.SonySession(SimulatedEarbuds(Wh1000xm5Profile.build())).also { it.initialize() }
        assertFalse(xm5.v1)
        val f = s.functions()!!
        assertTrue(f.v1)
        assertEquals(21, f.table1.size)
        assertNull(f.ncAsmType)
    }

    @Test fun `a refresh and the full settings read send nothing outside the v1 command set`() {
        val (sim, s) = session()
        // What RefreshCoordinator's refresh asks (battery, mode, quiet hours' prompt check, the codec)...
        val result = SonyBatteryClient.refreshOn(s, quietHours = { VoicePrompts.read(it) }, codec = { SonyFeatures.readCodec(it, DeviceSettings()) })
        assertEquals(70, result.left)
        assertEquals(ListeningMode.NOISE_CANCELLING, result.mode!!.mode)
        // ...the live check, the full settings read, and what the screens ask for on their own.
        s.readBattery(); s.readMode()
        val r = SonyFeatures.readAll(s, DeviceSettings())
        Playback.read(s)
        assertNull(VoiceAssistantSetting.read(s))
        assertNull(Multipoint.read(s))
        assertNull(SonyFeatures.readLeOn(s))
        assertTrue(SonyFeatures.leAddresses(s).isEmpty())
        assertTrue(r.mdrV1)

        assertOnlyV1(sim)
        // Reading never changes anything: every message was a v1 read.
        for (line in sim.sent()) assertTrue("not a read: $line", line in v1Reads)
        for (bad in listOf("T1: 22", "T1: e8 01", "T1: f8 03", "T1: 24 03")) assertFalse(bad, sim.sent().any { it.startsWith(bad) })
        // And every path chose its v1 form: the gate never had to refuse anything.
        assertTrue(s.blocked.joinToString { hex(it.second) }, s.blocked.isEmpty())
    }

    @Test fun `every setting and every v2-only action sends only v1 messages`() {
        val (sim, s) = session()
        var r = SonyFeatures.readAll(s, DeviceSettings())
        r = SonyFeatures.setEqPreset(s, r, EqPreset.BASS)
        r = SonyFeatures.setEqBands(s, r, 2, listOf(1, 0, 0, 2, 4))
        r = SonyFeatures.setDsee(s, r, true)
        r = SonyFeatures.setPriority(s, r, ConnectionPriority.STABLE_CONNECTION)
        r = SonyFeatures.setSpeakToChat(s, r, true)
        r = SonyFeatures.setSpeakToChatConfig(s, r, SpeakToChatSensitivity.HIGH, SpeakToChatTimeout.LONG)
        r = SonyFeatures.setPauseWhenRemoved(s, r, false)
        r = SonyFeatures.setAutoOff(s, r, false)
        r = SonyFeatures.setAutoOffOption(s, r, AutoOff.WHEN_REMOVED)
        r = SonyFeatures.setGeneral(s, r, 0xd2, false)
        r = SonyFeatures.setPrompts(s, r, false)
        r = SonyFeatures.setWindReduction(s, r, true)
        for (mode in ListeningMode.entries) s.setAmbientSoundMode(mode, 12, focusOnVoice = true)
        Playback.control(s, Playback.Action.PAUSE)
        SonyFeaturesV1.setVolume(s, 12)
        QuietHoursLike.run(s)
        // What v1 headphones don't have changes nothing and sends nothing.
        assertEquals(r, SonyFeatures.setTouch(s, r, TouchFunction.PLAYBACK_CONTROL, null))
        assertEquals(r, SonyFeatures.setNoiseCycle(s, r, NoiseCycle.NC_OFF))
        assertEquals(r, SonyFeatures.setHeadGestures(s, r, true))
        assertEquals(r, SonyFeatures.setAutoSwitch(s, r, true))
        assertEquals(r, SonyFeatures.setPromptVolume(s, r, 2))
        assertFalse(SonyFeatures.setLeAudio(s, r, true))
        assertFalse(VoicePrompts.setVolume(s, 1, null))
        VoiceAssistantSetting.set(s, 0x31)
        // Earbud-only modules reach the gate, which refuses them before anything is written.
        runCatching { FitTest.tips(s) }
        runCatching { FitTest.run(s, FitTest.Tips(0, listOf(2)), 2) }
        runCatching { EarbudReset.resetSettings(s) }
        runCatching { SafeListening.startMeter(s) }
        runCatching { SafeListening.readLevel(s) }
        runCatching { Multipoint.setPairingMode(s, true) }
        runCatching { Multipoint.playOn(s, PairedDevice("AA:BB:CC:DD:EE:FF", "Phone", 1)) }
        SonyFeatures.powerOff(s)

        assertOnlyV1(sim)
        assertTrue(sim.poweredOff)
        assertTrue("the gate stopped the earbud-only messages", s.blocked.isNotEmpty())
        for ((table, p) in s.blocked) assertFalse(hex(p), sim.received.any { it.first == table && it.second.contentEquals(p) })
    }

    /** What quiet hours do at the start and end of the window, on a v1 session. */
    private object QuietHoursLike {
        fun run(s: SonyBatteryClient.SonySession) {
            VoicePrompts.read(s)
            VoicePrompts.setOn(s, false)
            VoicePrompts.setOn(s, true)
        }
    }

    @Test fun `the gate refuses v2 forms on v1 and lets v1 ones through`() {
        for (v2 in listOf(bytes(0x22, 0x09), bytes(0x22, 0x0a), bytes(0x24, 0x03, 0x01), bytes(0x94, 0x00, 0x00),
            bytes(0xf8, 0x03, 0x02, 0x00, 0x00), bytes(0xd8, 0xd2, 0x00, 0x00), bytes(0x66, 0x17), bytes(0x56, 0x00),
            bytes(0xf8, 0x01, 0x00), bytes(0xfc, 0x03, 0x01, 0x00, 0x01, 0x00, 0x02)))
            assertFalse(hex(v2), MdrV1.allowed(t1, v2))
        assertFalse(MdrV1.allowed(t2, bytes(0x48, 0x01, 0x00)))
        assertFalse(MdrV1.allowed(t2, bytes(0x06, 0x00)))
        for (v1 in listOf(bytes(0x22, 0x00, 0x01), bytes(0x10, 0x00), bytes(0xe8, 0x02, 0x00, 0x01), bytes(0x68, 0x02, 0x11, 0x02, 0x01, 0x01, 0x00, 0x00)))
            assertTrue(hex(v1), MdrV1.allowed(t1, v1))
        assertTrue(MdrV1.allowed(t2, bytes(0x48, 0x01, 0x01, 0x00)))

        val (sim, s) = session()
        assertFalse(s.command(bytes(0x22, 0x09)))
        assertNull(s.request(bytes(0x22, 0x0a)))
        try { s.send(bytes(0x24, 0x03, 0x01)); fail("sent") } catch (_: EarbudsUnavailableException) {}
        assertFalse(sim.sent().any { it.startsWith("T1: 22") || it.startsWith("T1: 24") })
        assertFalse(sim.poweredOff)
        assertEquals(3, s.blocked.size)
    }

    @Test fun `a command isn't confirmed by the ACK of the request before it`() {
        val (sim, s) = session()
        // v1 headphones send a reply before its ACK; here the ACK only comes with the next frame,
        // and the SET itself is never acknowledged.
        sim.lateGetAcks = true
        sim.unacked = { _, p -> hex(p) == "f8 03 00 00" }
        assertNotNull(s.request(bytes(0x10, 0x00)))
        assertFalse(s.command(bytes(0xf8, 0x03, 0x00, 0x00), timeoutMs = 300))
        // With its own ACK it goes through, the earlier request's ACK still arriving first.
        sim.unacked = { _, _ -> false }
        assertNotNull(s.request(bytes(0x10, 0x00)))
        assertTrue(s.command(bytes(0xf8, 0x03, 0x00, 0x01), timeoutMs = 300))
        assertEquals("f7 03 00 01", hex(sim.state[t1, 0xf7, 0x03]!!))
    }

    @Test fun `one battery on 10 00, reported as left`() {
        val (sim, s) = session()
        val b = s.readBattery()
        assertEquals(70, b.left)
        assertNull(b.right)
        assertNull(b.case)
        assertFalse(b.leftCharging)
        assertTrue(sim.sent("T1: 10 00"))
        assertFalse(sim.sent().any { it.startsWith("T1: 22") })
        sim.state[t1, 0x11, 0x00] = bytes(0x11, 0x00, 0x32, 0x01)
        assertTrue(s.readBattery().leftCharging)
    }

    @Test fun `noise control, ambient sound and wind noise reduction, byte for byte`() {
        val (sim, s) = session()
        val first = s.readMode()!!
        assertEquals(ListeningMode.NOISE_CANCELLING, first.mode)
        assertEquals(false, first.windAuto)
        // Noise cancelling doesn't carry the ambient level, so it doesn't replace the app's.
        assertFalse(first.ambientReported)

        assertTrue(s.setAmbientSoundMode(ListeningMode.AMBIENT, 15, focusOnVoice = true).startsWith("applied"))
        assertTrue(sim.sent("T1: 68 02 11 02 00 01 01 0f"))
        assertEquals("67 02 01 02 00 01 01 0f", hex(sim.state[t1, 0x67, 0x02]!!))
        val ambient = s.readMode()!!
        assertEquals(ListeningMode.AMBIENT, ambient.mode)
        assertTrue(ambient.focusOnVoice)
        assertEquals(15, ambient.ambientLevel)
        assertTrue(ambient.ambientReported)

        s.setAmbientSoundMode(ListeningMode.NOISE_CANCELLING, 15, focusOnVoice = true, windAuto = true)
        assertTrue(sim.sent("T1: 68 02 11 02 01 01 00 00"))
        assertEquals(ListeningMode.NOISE_CANCELLING, s.readMode()!!.mode)
        assertEquals(true, s.readMode()!!.windAuto)
        // Choosing noise cancelling again (a widget, an automation) keeps Wind Noise Reduction.
        sim.received.clear()
        s.setAmbientSoundMode(ListeningMode.NOISE_CANCELLING, 15, focusOnVoice = false)
        assertEquals(listOf("T1: 68 02 11 02 01 01 00 00"), sim.sent().filter { it.startsWith("T1: 68") })
        s.setAmbientSoundMode(ListeningMode.NOISE_CANCELLING, 15, focusOnVoice = false, windAuto = false)
        assertTrue(sim.sent("T1: 68 02 11 02 02 01 00 00"))

        s.setAmbientSoundMode(ListeningMode.OFF, 10, focusOnVoice = false)
        assertTrue(sim.sent("T1: 68 02 00 02 00 01 00 0a"))
        assertEquals(ListeningMode.OFF, s.readMode()!!.mode)

        // The switch under noise cancelling.
        s.setAmbientSoundMode(ListeningMode.NOISE_CANCELLING, 10, focusOnVoice = false, windAuto = false)
        var r = SonyFeatures.readAll(s, DeviceSettings())
        assertEquals(false, r.windAuto)
        assertTrue(r.has(Feature.WIND_REDUCTION))
        r = SonyFeatures.setWindReduction(s, r, true)
        assertEquals(true, r.windAuto)
        assertEquals("67 02 01 02 01 01 00 00", hex(sim.state[t1, 0x67, 0x02]!!))

        // A change made on the headphones (the CUSTOM button) is picked up from the notification.
        sim.notifyApp(t1, bytes(0x69, 0x02, 0x01, 0x02, 0x00, 0x01, 0x00, 0x08))
        s.waitFor(200) { false }
        assertEquals(ListeningMode.AMBIENT, s.reportedMode!!.mode)
        assertEquals(8, s.reportedMode!!.ambientLevel)
        assertOnlyV1(sim)
    }

    @Test fun `full read shows what the headphones have and nothing they lack`() {
        val (sim, s) = session(color = 0x05)
        val r = SonyFeatures.readAll(s, DeviceSettings())
        assertEquals("WH-1000XM4", r.modelName)
        assertEquals("2.5.0", r.firmware)
        assertEquals(0x05, r.colorCode)
        assertEquals("AAC", r.codec)
        assertEquals(EqPreset.BRIGHT.code, r.eqPresetCode)
        assertEquals(listOf(0, 0, 0, 0, 0), r.bands)
        assertEquals(false, r.dseeOn)
        assertEquals(ConnectionPriority.SOUND_QUALITY, r.priority)
        assertEquals(false, r.speakToChat)
        assertEquals(SpeakToChatSensitivity.AUTO, r.speakToChatSensitivity)
        assertEquals(SpeakToChatTimeout.STANDARD, r.speakToChatTimeout)
        assertEquals(true, r.pauseWhenRemoved)
        assertEquals(true, r.autoOffWhenRemoved)
        assertEquals(listOf(AutoOff.WHEN_REMOVED, AutoOff.DISABLED), r.autoOffOptions)
        assertFalse(AutoOff.hasTimes(r.autoOffOptions))
        assertEquals(true, r.promptsOn)
        assertNull(r.promptVolume)
        assertEquals(false, r.leModeSupported)
        assertEquals(setOf("TOUCH_PANEL_SETTING", "MULTIPOINT_SETTING"), r.general!!.map { it.key }.toSet())
        assertEquals(true, r.general!!.first { it.key == "TOUCH_PANEL_SETTING" }.on)
        assertEquals(false, r.general!!.first { it.key == "MULTIPOINT_SETTING" }.on)
        assertEquals(listOf("Noise Control", "Google Assistant", "Amazon Alexa"), r.customButtonOptions!!.map(CustomButton::label))
        assertEquals(0, r.customButton)
        assertEquals(0xd1, r.customButtonSlot)
        for (f in listOf(Feature.SPEAK_TO_CHAT, Feature.WIND_REDUCTION, Feature.CODEC, Feature.DSEE, Feature.PAUSE_WHEN_REMOVED,
            Feature.AUTO_OFF_WHEN_REMOVED, Feature.WEARING, Feature.POWER_OFF, Feature.VOICE_PROMPTS))
            assertTrue(f.name, r.has(f))
        for (f in listOf(Feature.TOUCH, Feature.NC_AMB_BUTTON, Feature.HEAD_GESTURES, Feature.FIT_TEST, Feature.VOICE_ASSISTANT,
            Feature.RESET, Feature.LE_AUDIO_SWITCH, Feature.SAFE_LISTENING, Feature.AUTO_SWITCH, Feature.VOLUME_PROTECTION))
            assertFalse(f.name, r.has(f))
        // A v1 pair not yet asked keeps only what v1 can do.
        assertFalse(DeviceSettings(mdrV1 = true).has(Feature.TOUCH))
        assertTrue(DeviceSettings(mdrV1 = true).has(Feature.DSEE))
        // Saved and loaded settings still read as v1.
        assertTrue(r.copy().has(Feature.SPEAK_TO_CHAT))
        assertOnlyV1(sim)
    }

    @Test fun `equaliser on type 01, custom bands after Manual`() {
        val (sim, s) = session()
        var r = SonyFeatures.readAll(s, DeviceSettings())
        r = SonyFeatures.setEqPreset(s, r, EqPreset.BASS)
        assertTrue(sim.sent("T1: 58 01 16 00"))
        assertEquals(EqPreset.BASS.code, r.eqPresetCode)
        r = SonyFeatures.setEqBands(s, r, 3, listOf(1, 0, 0, 2, 4))
        // Bass Boost can't be edited: Manual first, then the bands for the preset in use.
        val eq = sim.sent().filter { it.startsWith("T1: 58") }
        assertEquals(listOf("T1: 58 01 16 00", "T1: 58 01 a0 00", "T1: 58 01 ff 06 0d 0b 0a 0a 0c 0e"), eq)
        assertEquals(EqPreset.MANUAL.code, r.eqPresetCode)
        assertEquals(3, r.clearBass)
        assertEquals(listOf(1, 0, 0, 2, 4), r.bands)
        assertFalse(sim.sent().any { it.startsWith("T1: 56 00") || it.startsWith("T1: 58 00") })
    }

    @Test fun `DSEE is e6 02 and connection priority e6 01, swapped from v2`() {
        val (sim, s) = session()
        var r = SonyFeatures.readAll(s, DeviceSettings())
        assertEquals(false, r.dseeOn)
        assertEquals(ConnectionPriority.SOUND_QUALITY, r.priority)
        sim.received.clear()
        r = SonyFeatures.setDsee(s, r, true)
        assertEquals(true, r.dseeOn)
        assertTrue(sim.sent("T1: e8 02 00 01"))
        // Turning DSEE on never touches the connection mode.
        assertFalse(sim.sent().any { it.startsWith("T1: e8 01") })
        assertEquals("e7 01 00 00", hex(sim.state[t1, 0xe7, 0x01]!!))
        assertEquals("e7 02 00 01", hex(sim.state[t1, 0xe7, 0x02]!!))

        r = SonyFeatures.setPriority(s, r, ConnectionPriority.STABLE_CONNECTION)
        assertEquals(ConnectionPriority.STABLE_CONNECTION, r.priority)
        assertTrue(sim.sent("T1: 94 01 00"))
        assertTrue(sim.sent("T1: e8 01 00 01"))
        assertEquals("e7 02 00 01", hex(sim.state[t1, 0xe7, 0x02]!!))
        r = SonyFeatures.setDsee(s, r, false)
        assertEquals(false, r.dseeOn)
        assertEquals(ConnectionPriority.STABLE_CONNECTION, r.priority)
        assertOnlyV1(sim)
    }

    @Test fun `Speak-to-Chat on type 05 with its own timeouts`() {
        val (sim, s) = session()
        var r = SonyFeatures.readAll(s, DeviceSettings())
        r = SonyFeatures.setSpeakToChat(s, r, true)
        assertTrue(sim.sent("T1: f8 05 01 01"))
        assertEquals(true, r.speakToChat)
        r = SonyFeatures.setSpeakToChatConfig(s, r, SpeakToChatSensitivity.HIGH, SpeakToChatTimeout.LONG)
        // Voice Focus (00 here) goes back as the headphones report it.
        assertTrue(sim.sent("T1: fc 05 00 01 00 02"))
        assertEquals(SpeakToChatSensitivity.HIGH, r.speakToChatSensitivity)
        assertEquals(SpeakToChatTimeout.LONG, r.speakToChatTimeout)
        r = SonyFeatures.setSpeakToChat(s, r, false)
        assertTrue(sim.sent("T1: f8 05 01 00"))
        assertEquals(false, r.speakToChat)
        // The WH-1000XM4 counts about 15, 30 and 60 seconds; other models keep theirs.
        assertEquals("Long (about 1 minute)", SpeakToChatTimeout.LONG.labelFor(true))
        assertEquals("30 sec", SpeakToChatTimeout.STANDARD.shortFor(true))
        assertEquals("Long (about 30 seconds)", SpeakToChatTimeout.LONG.labelFor(false))
        assertEquals(SpeakToChatTimeout.STANDARD.short, SpeakToChatTimeout.STANDARD.shortFor(false))
    }

    @Test fun `pause when removed and auto power off, 01 means on`() {
        val (sim, s) = session()
        var r = SonyFeatures.readAll(s, DeviceSettings())
        r = SonyFeatures.setPauseWhenRemoved(s, r, false)
        assertTrue(sim.sent("T1: f8 03 00 00"))
        assertEquals(false, r.pauseWhenRemoved)
        r = SonyFeatures.setPauseWhenRemoved(s, r, true)
        assertTrue(sim.sent("T1: f8 03 00 01"))
        assertEquals(true, r.pauseWhenRemoved)
        r = SonyFeatures.setAutoOff(s, r, false)
        assertTrue(sim.sent("T1: f8 04 01 11 00"))
        assertEquals(false, r.autoOffWhenRemoved)
        r = SonyFeatures.setAutoOff(s, r, true)
        assertTrue(sim.sent("T1: f8 04 01 10 00"))
        assertEquals(true, r.autoOffWhenRemoved)
        // v2 forms (inverted, other types) never go out.
        assertFalse(sim.sent().any { it.startsWith("T1: f8 01") || it.startsWith("T1: 28 05") || it.startsWith("T1: f8 03 02") })
    }

    @Test fun `voice prompts in the three-byte forms, 01 means on`() {
        val (sim, s) = session()
        var r = SonyFeatures.readAll(s, DeviceSettings())
        assertEquals(true, r.promptsOn)
        r = SonyFeatures.setPrompts(s, r, false)
        assertTrue(sim.sent("T2: 48 01 01 00"))
        // The v2 "off, English" form would mean "on" here.
        assertFalse(sim.sent("T2: 48 01 01 01"))
        assertEquals(false, r.promptsOn)
        assertEquals("47 01 01 00", hex(sim.state[t2, 0x47, 0x01, 0x01]!!))
        r = SonyFeatures.setPrompts(s, r, true)
        assertTrue(sim.sent("T2: 48 01 01 01"))
        assertEquals(true, r.promptsOn)
        assertNull(VoicePrompts.read(s).volume)
    }

    @Test fun `touch panel, two devices and the CUSTOM button`() {
        val (sim, s) = session()
        var r = SonyFeatures.readAll(s, DeviceSettings())
        r = SonyFeatures.setGeneral(s, r, 0xd2, on = false)
        assertTrue(sim.sent("T1: d8 d2 01 00"))
        assertEquals(false, r.general!!.first { it.key == "TOUCH_PANEL_SETTING" }.on)
        // Two devices: alerts on, the change, the headphones ask (06 = to on), the app confirms.
        r = SonyFeatures.setGeneral(s, r, 0xd3, on = true)
        val sent = sim.sent()
        assertTrue(sent.indexOf("T1: 94 01 00") in 0 until sent.indexOf("T1: d8 d3 01 01"))
        assertTrue(sim.sent("T1: 98 01 06 01"))
        assertEquals(true, r.general!!.first { it.key == "MULTIPOINT_SETTING" }.on)
        assertEquals("d7 d3 01 01", hex(sim.state[t1, 0xd7, 0xd3]!!))
        assertOnlyV1(sim)
    }

    @Test fun `the CUSTOM button changes after the headphones' alert, then they restart`() {
        val (sim, s) = session()
        val r = SonyFeatures.readAll(s, DeviceSettings())
        val after = SonyFeaturesV1.setCustomButton(s, r, 1)
        assertTrue(sim.sent("T1: d8 d1 02 01"))
        assertTrue(sim.sent("T1: 98 01 02 01"))
        assertEquals(1, after.customButton)
        assertEquals("d7 d1 02 01", hex(sim.state[t1, 0xd7, 0xd1]!!))
        assertFalse(sim.isConnected)
    }

    @Test fun `volume and playback`() {
        val (sim, s) = session()
        assertEquals(15, SonyFeaturesV1.readVolume(s))
        assertTrue(SonyFeaturesV1.setVolume(s, 16))
        assertTrue(sim.sent("T1: a8 01 20 10"))
        assertEquals(16, SonyFeaturesV1.readVolume(s))
        // Keyed on the third byte: the volume reply and the prompts' reply never overwrite each other.
        assertEquals("a7 01 20 10", hex(sim.state[t1, 0xa7, 0x01, 0x20]!!))
        assertEquals(true, Playback.read(s).playing)
        Playback.control(s, Playback.Action.NEXT)
        assertTrue(sim.sent("T1: a4 01 00 02"))
        assertTrue(sim.sent("T1: a6 01 00"))
        assertOnlyV1(sim)
    }

    @Test fun `power off is 22 00 01`() {
        val (sim, s) = session()
        SonyFeatures.powerOff(s)
        assertTrue(sim.sent("T1: 22 00 01"))
        assertFalse(sim.sent("T1: 24 03 01"))
        assertTrue(sim.poweredOff)
    }
}
