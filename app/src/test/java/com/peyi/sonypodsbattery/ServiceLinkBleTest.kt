package com.peyi.sonypodsbattery

import android.content.Intent
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * Service Link GATT frames and the MDR Quick Access / Service Link commands against
 * docs/protocol/nc_button_service_link_ble.md. The button tap arrives over BLE as
 * `12 <cid 2> <qaServiceId 2>`; MDR only configures the slots and enables Service Link.
 */
class ServiceLinkBleTest {
    private fun hex(s: String) = s.split(' ').map { it.toInt(16).toByte() }.toByteArray()
    private fun hex(b: ByteArray) = b.joinToString(" ") { "%02x".format(it.toInt() and 0xff) }

    @Test fun `handshake frame is 14 with client id 00 7C`() {
        assertEquals("14 00 7c", hex(ServiceLinkBle.handshakeFrame()))
        assertEquals("00 7c", hex(ServiceLinkBle.CLIENT_ID))
    }

    @Test fun `gatt uuids match the Service Link service`() {
        assertEquals("f76acb00-7cab-495f-bb1a-e664598fd77f", ServiceLinkBle.SERVICE.toString())
        assertEquals("f76acb01-7cab-495f-bb1a-e664598fd77f", ServiceLinkBle.COMMAND.toString())
        assertEquals("f76acb02-7cab-495f-bb1a-e664598fd77f", ServiceLinkBle.RESPONSE.toString())
        assertEquals("f76acb03-7cab-495f-bb1a-e664598fd77f", ServiceLinkBle.EVENT.toString())
    }

    @Test fun `startup frames send handshake then active partner ids then state query`() {
        val frames = ServiceLinkBle.startupFrames(listOf(0x0007, 0x0006)).map(::hex)
        assertEquals(
            listOf("14 00 7c", "14 00 07", "14 00 06", "09 00 7c"),
            frames
        )
        assertEquals("14 00 0c", hex(ServiceLinkBle.connectEstablishedFrame(0x000C)))
        assertEquals("09 00 7c", hex(ServiceLinkBle.quickAccessStateFrame()))
    }

    @Test fun `startup frames deduplicate service ids and only include active slots`() {
        val deduped = ServiceLinkBle.startupFrames(listOf(0x0007, 0x0007, 0x0006)).map(::hex)
        assertEquals(listOf("14 00 7c", "14 00 07", "14 00 06", "09 00 7c"), deduped)

        val noneOnly = ServiceLinkBle.startupFrames(
            ServiceLinkBle.activeServiceIds(
                QuickAccessAction.NONE, 0x07,
                QuickAccessAction.NONE, 0x06
            )
        ).map(::hex)
        assertEquals(listOf("14 00 7c", "09 00 7c"), noneOnly)

        val active = ServiceLinkBle.activeServiceIds(
            QuickAccessAction.ANNOUNCE_BATTERY, 0x07,
            QuickAccessAction.CYCLE_NOISE_CONTROL, 0x07
        )
        assertEquals(listOf(0x07), active)
        val zeroIgnored = ServiceLinkBle.activeServiceIds(
            QuickAccessAction.ANNOUNCE_BATTERY, 0,
            QuickAccessAction.CYCLE_NOISE_CONTROL, null
        )
        assertEquals(emptyList<Int>(), zeroIgnored)
    }

    @Test fun `button events parse for our client id, the broadcast id and partner ids`() {
        assertEquals(0x0007, ServiceLinkBle.eventServiceId(hex("12 00 7C 00 07")))
        assertEquals(0x0006, ServiceLinkBle.eventServiceId(hex("12 FF FF 00 06")))
        assertEquals(0x0001, ServiceLinkBle.eventServiceId(hex("12 00 7C 00 01")))
        // The earbuds may echo the slot's own service ID as the client ID.
        assertEquals(0x0007, ServiceLinkBle.eventServiceId(hex("12 00 07 00 07")))
        assertEquals(0x0006, ServiceLinkBle.eventServiceId(hex("12 00 06 00 06")))
        assertEquals(0x000C, ServiceLinkBle.eventServiceId(hex("12 00 0C 00 0C")))
        assertEquals(0x0207, ServiceLinkBle.eventServiceId(hex("12 02 07 02 07")))
    }

    @Test fun `button events reject foreign ids and short or malformed frames`() {
        assertNull(ServiceLinkBle.eventServiceId(hex("12 00 7D 00 07")))
        assertNull(ServiceLinkBle.eventServiceId(hex("12 00 07 00 06")))
        assertNull(ServiceLinkBle.eventServiceId(hex("12 00 7C 00")))
        assertNull(ServiceLinkBle.eventServiceId(hex("12 00 7C 00 07 00")))
        assertNull(ServiceLinkBle.eventServiceId(hex("13 00 7C 00 07")))
        assertNull(ServiceLinkBle.eventServiceId(ByteArray(0)))
    }

    @Test fun `service link set frame uses inverted on off bytes`() {
        assertEquals("b8 10 00", hex(QuickAccessMdr.serviceLinkSetFrame(true)))
        assertEquals("b8 10 01", hex(QuickAccessMdr.serviceLinkSetFrame(false)))
        assertEquals("b6 10", hex(QuickAccessMdr.serviceLinkGetFrame()))
        assertEquals(true, QuickAccessMdr.parseServiceLink(hex("b7 10 00")))
        assertEquals(false, QuickAccessMdr.parseServiceLink(hex("b7 10 01")))
        assertNull(QuickAccessMdr.parseServiceLink(hex("b7 10 02")))
    }

    @Test fun `quick access slot set frame is f8 0d 02 double triple`() {
        assertEquals("f8 0d 02 07 06", hex(QuickAccessMdr.quickAccessSetFrame(0x07, 0x06)))
        assertEquals("f6 0d", hex(QuickAccessMdr.slotsGetFrame()))
        assertEquals("f0 0d", hex(QuickAccessMdr.capabilityFrame()))
        assertEquals(listOf(0x07, 0x06), QuickAccessMdr.parseSlots(hex("f7 0d 02 07 06")))
        assertNull(QuickAccessMdr.parseSlots(hex("f7 0d 02 07")))
    }

    @Test fun `quick access capability parses the offered function bytes`() {
        // f1 0d key=01 type=01 n=01 action=01 default=00 m=02 {07 06}
        assertEquals(listOf(0x07, 0x06), QuickAccessMdr.parseCapability(hex("f1 0d 01 01 01 01 00 02 07 06")))
        // The no-functions form recorded from the headphones parses to an empty list.
        assertEquals(emptyList<Int>(), QuickAccessMdr.parseCapability(hex("f1 0d 00 00 02 01 00 00 02 00 00")))
        assertNull(QuickAccessMdr.parseCapability(hex("f1 0d 01 01 01 01 00 02 07")))
    }

    @Test fun `slot picker chooses 0x01 primary and 0x0C secondary when available`() {
        val fallback = QuickAccessMdr.selectFunctionPair(supported = null, current = listOf(0x00, 0x00))
        assertEquals(0x01 to 0x0C, fallback)

        val bothRfcommOffered = QuickAccessMdr.selectFunctionPair(
            supported = listOf(0x07, 0x0C, 0x03, 0x01),
            current = listOf(0x00, 0x00)
        )
        assertEquals(0x01 to 0x0C, bothRfcommOffered)

        // Keeping an already-assigned 0x01 / 0x0C pair avoids falling back to GATT IDs on re-apply.
        val keepRfcommPair = QuickAccessMdr.selectFunctionPair(
            supported = null,
            current = listOf(0x01, 0x0C)
        )
        assertEquals(0x01 to 0x0C, keepRfcommPair)

        val offered = QuickAccessMdr.selectFunctionPair(supported = listOf(0x01, 0x04, 0x07), current = listOf(0x00, 0x00))
        assertEquals(0x01 to 0x07, offered)
        assertNotEquals(offered.first, offered.second)

        val amazonOffered = QuickAccessMdr.selectFunctionPair(supported = listOf(0x01, 0x03), current = listOf(0x00, 0x00))
        assertEquals(0x01 to 0x03, amazonOffered)

        // The empty capability from the recordings falls back to 0x01 primary + 0x0C secondary.
        val emptyCapability = QuickAccessMdr.selectFunctionPair(supported = emptyList(), current = listOf(0x00, 0x00))
        assertEquals(0x01 to 0x0C, emptyCapability)
    }

    @Test fun `slot picker assigns 0x01 to triple tap when only triple tap is assigned`() {
        val pair = QuickAccessMdr.selectFunctionPair(
            supported = null,
            current = listOf(0x00, 0x00),
            doubleAssigned = false,
            tripleAssigned = true
        )
        assertEquals(0x0C to 0x01, pair)

        val doubleOnly = QuickAccessMdr.selectFunctionPair(
            supported = null,
            current = listOf(0x00, 0x00),
            doubleAssigned = true,
            tripleAssigned = false
        )
        assertEquals(0x01 to 0x0C, doubleOnly)
    }

    @Test fun `slot picker keeps 0x01 primary and avoids secondary slots already in use`() {
        val pair = QuickAccessMdr.selectFunctionPair(
            supported = listOf(0x07, 0x06, 0x04, 0x02, 0x01),
            current = listOf(0x07, 0x06)
        )
        assertEquals(0x01 to 0x04, pair)
        assertNotEquals(pair.first, pair.second)
    }

    @Test fun `slot picker handles single-id and non-Spotify capability lists`() {
        val onlySpotify = QuickAccessMdr.selectFunctionPair(supported = listOf(0x01), current = listOf(0x00, 0x00))
        assertEquals(0x01 to 0x0C, onlySpotify)
        assertNotEquals(onlySpotify.first, onlySpotify.second)

        val noSpotify = QuickAccessMdr.selectFunctionPair(supported = listOf(0x07, 0x06), current = listOf(0x00, 0x00))
        assertEquals(0x07 to 0x06, noSpotify)
        assertNotEquals(noSpotify.first, noSpotify.second)
    }

    @Test fun `applying actions writes 0x01 and 0x0C and enables service link on simulated headphones`() {
        val sim = SimulatedEarbuds(Wh1000xm6Profile.build())
        val s = SonyBatteryClient.SonySession(sim).also { it.initialize() }
        val before = SonyFeatures.readAll(s, DeviceSettings())
        assertTrue(before.has(Feature.QUICK_ACCESS))
        val after = QuickAccessMdr.apply(
            s,
            before,
            QuickAccessAction.ANNOUNCE_BATTERY,
            QuickAccessAction.CYCLE_NOISE_CONTROL
        )
        assertTrue(sim.received.any { (_, p) -> hex(p) == "f8 0d 02 01 0c" })
        assertTrue(sim.received.any { (_, p) -> hex(p) == "b8 10 00" })
        assertEquals(0x01, after.quickAccessDoubleId)
        assertEquals(0x0C, after.quickAccessTripleId)
        assertEquals(true, after.serviceLinkOn)
        assertEquals(QuickAccessAction.ANNOUNCE_BATTERY, after.quickAccessDouble)
        assertEquals(QuickAccessAction.CYCLE_NOISE_CONTROL, after.quickAccessTriple)

        // Turning both off clears the slots and switches Service Link off (01 = off).
        val off = QuickAccessMdr.apply(s, after, QuickAccessAction.NONE, QuickAccessAction.NONE)
        assertTrue(sim.received.any { (_, p) -> hex(p) == "f8 0d 02 00 00" })
        assertTrue(sim.received.any { (_, p) -> hex(p) == "b8 10 01" })
        assertNull(off.quickAccessDoubleId)
        assertNull(off.quickAccessTripleId)
        assertEquals(false, off.serviceLinkOn)
    }

    @Test fun `simulated WF-1000XM5 answers Quick Access and Service Link with 0x01 and 0x0C`() {
        val sim = SimulatedEarbuds(SimProfiles.XM5)
        val s = SonyBatteryClient.SonySession(sim).also { it.initialize() }
        val before = SonyFeatures.readAll(s, DeviceSettings())
        val after = QuickAccessMdr.apply(s, before, QuickAccessAction.ANNOUNCE_BATTERY, QuickAccessAction.NONE)
        assertTrue(sim.received.any { (_, p) -> hex(p) == "f8 0d 02 01 0c" })
        assertTrue(sim.received.any { (_, p) -> hex(p) == "b8 10 00" })
        assertEquals(0x01, after.quickAccessDoubleId)
        assertEquals(0x0C, after.quickAccessTripleId)
        assertEquals(true, after.serviceLinkOn)

        // Triple-only assignment puts 0x01 on the triple slot and keeps 0x0C (RFCOMM) on double.
        val tripleOnly = QuickAccessMdr.apply(s, after, QuickAccessAction.NONE, QuickAccessAction.CYCLE_NOISE_CONTROL)
        assertTrue(sim.received.any { (_, p) -> hex(p) == "f8 0d 02 0c 01" })
        assertEquals(0x0C, tripleOnly.quickAccessDoubleId)
        assertEquals(0x01, tripleOnly.quickAccessTripleId)
        assertEquals(true, tripleOnly.serviceLinkOn)
    }

    @Test fun `switch to LE Audio is only offered on models that support it`() {
        assertTrue(QuickAccessAction.SWITCH_TO_LE_AUDIO in QuickAccessAction.options(EarbudModel.WH_1000XM6))
        assertTrue(QuickAccessAction.SWITCH_TO_LE_AUDIO in QuickAccessAction.options(EarbudModel.WF_1000XM5))
        assertFalse(QuickAccessAction.SWITCH_TO_LE_AUDIO in QuickAccessAction.options(EarbudModel.WH_1000XM5))
        assertFalse(QuickAccessAction.SWITCH_TO_LE_AUDIO in QuickAccessAction.options(EarbudModel.WF_C710N))
        assertEquals("Off", QuickAccessAction.NONE.label)
        assertEquals("Announce Battery Level", QuickAccessAction.ANNOUNCE_BATTERY.label)
        assertEquals("Connection Priority", QuickAccessAction.TOGGLE_CONNECTION_PRIORITY.label)
        assertEquals("Switch to LE Audio", QuickAccessAction.SWITCH_TO_LE_AUDIO.label)
        assertEquals("Cycle Noise Control", QuickAccessAction.CYCLE_NOISE_CONTROL.label)
        assertEquals("Speak-to-Chat", QuickAccessAction.TOGGLE_SPEAK_TO_CHAT.label)
        assertEquals("Multipoint", QuickAccessAction.TOGGLE_MULTIPOINT.label)
        assertEquals("Open an App…", QuickAccessAction.LAUNCH_APP.label)
        assertEquals("Off", QuickAccessAction.NONE.shortLabel)
        assertEquals("Battery", QuickAccessAction.ANNOUNCE_BATTERY.shortLabel)
        assertEquals("Priority", QuickAccessAction.TOGGLE_CONNECTION_PRIORITY.shortLabel)
        assertEquals("LE Audio", QuickAccessAction.SWITCH_TO_LE_AUDIO.shortLabel)
        assertEquals("Noise Control", QuickAccessAction.CYCLE_NOISE_CONTROL.shortLabel)
        assertEquals("Time", QuickAccessAction.ANNOUNCE_TIME.shortLabel)
        assertEquals("Speak-to-Chat", QuickAccessAction.TOGGLE_SPEAK_TO_CHAT.shortLabel)
        assertEquals("Multipoint", QuickAccessAction.TOGGLE_MULTIPOINT.shortLabel)
        assertEquals("Find Phone", QuickAccessAction.FIND_MY_PHONE.shortLabel)
        assertEquals("Open App", QuickAccessAction.LAUNCH_APP.shortLabel)
    }

    @Test fun `BLE candidates prefer connected GATT and bonded LE then cached scan paired classic`() {
        val classic = "80:99:E7:CA:C8:22"
        val candidates = ServiceLinkCandidates.orderedCandidates(
            classicAddress = classic,
            cachedAddress = "AA:00:00:00:00:01",
            connectedGatt = listOf(
                GattDeviceInfo("AA:00:00:00:00:02", "LE_WF-1000XM5"),
                GattDeviceInfo("AA:00:00:00:00:09", "Pixel Watch")
            ),
            scanMatch = "AA:00:00:00:00:03",
            pairedLe = listOf("AA:00:00:00:00:04", "AA:00:00:00:00:05"),
            classicName = "WF-1000XM5",
            model = EarbudModel.WF_1000XM5
        )
        assertEquals(
            listOf(
                BleCandidateSource.CONNECTED_GATT,
                BleCandidateSource.CACHED,
                BleCandidateSource.SCAN,
                BleCandidateSource.PAIRED_LE,
                BleCandidateSource.PAIRED_LE,
                BleCandidateSource.CLASSIC,
                BleCandidateSource.CLASSIC_AUTOCONNECT
            ),
            candidates.map { it.source }
        )
        assertEquals(
            listOf(
                "AA:00:00:00:00:02", "AA:00:00:00:00:01", "AA:00:00:00:00:03",
                "AA:00:00:00:00:04", "AA:00:00:00:00:05", classic, classic
            ),
            candidates.map { it.address }
        )
        val classicDirect = candidates.single { it.source == BleCandidateSource.CLASSIC }
        assertFalse(classicDirect.autoConnect)
        assertFalse(classicDirect.transportAuto)
        val lastResort = candidates.single { it.source == BleCandidateSource.CLASSIC_AUTOCONNECT }
        assertTrue(lastResort.autoConnect)
        assertTrue(lastResort.transportAuto)
    }

    @Test fun `BLE candidates deduplicate and prefer the earliest source`() {
        val classic = "80:99:e7:ca:c8:22"
        val candidates = ServiceLinkCandidates.orderedCandidates(
            classicAddress = classic,
            cachedAddress = "aa:00:00:00:00:01",
            connectedGatt = listOf(
                GattDeviceInfo("AA:00:00:00:00:01", "WF-1000XM5"),
                GattDeviceInfo("AA:00:00:00:00:02", null)
            ),
            scanMatch = "AA:00:00:00:00:01",
            pairedLe = listOf("AA:00:00:00:00:01", "AA:00:00:00:00:02", classic, classic),
            classicName = "WF-1000XM5",
            model = EarbudModel.WF_1000XM5
        )
        // Connected matches come first; every discovery address appears once and classic autoConnect is last.
        assertEquals(
            listOf(
                BleCandidate("AA:00:00:00:00:01", BleCandidateSource.CONNECTED_GATT),
                BleCandidate("AA:00:00:00:00:02", BleCandidateSource.CONNECTED_GATT),
                BleCandidate(classic.uppercase(), BleCandidateSource.CLASSIC),
                BleCandidate(classic.uppercase(), BleCandidateSource.CLASSIC_AUTOCONNECT, autoConnect = true, transportAuto = true)
            ),
            candidates
        )
        // Paired LE addresses equal to the Classic MAC are never offered as separate paired candidates.
        assertTrue(candidates.none { it.source == BleCandidateSource.PAIRED_LE })
        assertTrue(candidates.none { it.source == BleCandidateSource.SCAN })
        assertTrue(candidates.none { it.source == BleCandidateSource.CACHED })
    }

    @Test fun `bonded LE candidates move ahead of unbonded cached and scan candidates`() {
        val classic = "80:99:E7:CA:C8:22"
        val candidates = ServiceLinkCandidates.orderedCandidates(
            classicAddress = classic,
            cachedAddress = "AA:00:00:00:00:01",
            connectedGatt = listOf(
                GattDeviceInfo("AA:00:00:00:00:02", "LE_WF-1000XM5"),
                GattDeviceInfo("AA:00:00:00:00:09", "Pixel Watch", BleBondState.BONDED)
            ),
            scanMatch = "AA:00:00:00:00:03",
            pairedLe = listOf("AA:00:00:00:00:04", "AA:00:00:00:00:05"),
            classicName = "WF-1000XM5",
            model = EarbudModel.WF_1000XM5,
            bondedAddresses = setOf(
                "AA:00:00:00:00:01",
                "AA:00:00:00:00:04"
            )
        )
        // Connected first, then every bonded LE address, then unbonded scan/paired, classic last.
        assertEquals(
            listOf(
                "AA:00:00:00:00:02",
                "AA:00:00:00:00:01",
                "AA:00:00:00:00:04",
                "AA:00:00:00:00:03",
                "AA:00:00:00:00:05",
                classic,
                classic
            ),
            candidates.map { it.address }
        )
        assertEquals(BleBondState.BONDED, candidates.first { it.address == "AA:00:00:00:00:01" }.bondState)
        assertEquals(BleBondState.BONDED, candidates.first { it.address == "AA:00:00:00:00:04" }.bondState)
        assertEquals(BleBondState.UNKNOWN, candidates.first { it.address == "AA:00:00:00:00:03" }.bondState)
    }

    @Test fun `quick access state response parses connected service ids`() {
        assertEquals(emptyList<Int>(), ServiceLinkBle.parseQuickAccessState(hex("09 00 7c 00")))
        assertEquals(listOf(0x0007), ServiceLinkBle.parseQuickAccessState(hex("09 00 7c 01 00 07")))
        assertEquals(listOf(0x0007, 0x0006), ServiceLinkBle.parseQuickAccessState(hex("09 ff ff 02 00 07 00 06")))
        assertNull(ServiceLinkBle.parseQuickAccessState(hex("09 00 7d 01 00 07")))
        assertNull(ServiceLinkBle.parseQuickAccessState(hex("09 00 7c 02 00 07")))
        assertNull(ServiceLinkBle.parseQuickAccessState(hex("08 00 7c 01")))
        assertNull(ServiceLinkBle.parseQuickAccessState(hex("09 00 7c")))
    }

    @Test fun `bonding extends the probe timeout and unbonded timeouts back off pairing`() {
        assertEquals(
            ServiceLinkCandidates.PROBE_TIMEOUT_MS,
            ServiceLinkCandidates.probeTimeoutMs(BleBondState.NONE)
        )
        assertEquals(
            ServiceLinkCandidates.PROBE_TIMEOUT_MS,
            ServiceLinkCandidates.probeTimeoutMs(BleBondState.BONDED)
        )
        assertEquals(
            ServiceLinkCandidates.BONDING_PROBE_TIMEOUT_MS,
            ServiceLinkCandidates.probeTimeoutMs(BleBondState.BONDING)
        )
        assertTrue(ServiceLinkCandidates.BONDING_PROBE_TIMEOUT_MS > ServiceLinkCandidates.PROBE_TIMEOUT_MS)

        assertTrue(ServiceLinkCandidates.isPairingRequiredStatus(5))
        assertTrue(ServiceLinkCandidates.isPairingRequiredStatus(15))
        assertTrue(ServiceLinkCandidates.isPairingRequiredStatus(137))
        assertFalse(ServiceLinkCandidates.isPairingRequiredStatus(0))
        assertFalse(ServiceLinkCandidates.isPairingRequiredStatus(133))

        assertTrue(ServiceLinkCandidates.shouldBackoffForTimeout(BleBondState.NONE, timedOut = true))
        assertTrue(ServiceLinkCandidates.shouldBackoffForTimeout(BleBondState.BONDING, timedOut = true))
        assertFalse(ServiceLinkCandidates.shouldBackoffForTimeout(BleBondState.BONDED, timedOut = true))
        assertFalse(ServiceLinkCandidates.shouldBackoffForTimeout(BleBondState.NONE, timedOut = false))

        assertTrue(ServiceLinkCandidates.shouldBackoffForSetupFailure(waitingForSetup = true, BleBondState.NONE))
        assertTrue(ServiceLinkCandidates.shouldBackoffForSetupFailure(waitingForSetup = true, BleBondState.BONDING))
        assertFalse(ServiceLinkCandidates.shouldBackoffForSetupFailure(waitingForSetup = false, BleBondState.NONE))
        assertFalse(ServiceLinkCandidates.shouldBackoffForSetupFailure(waitingForSetup = true, BleBondState.BONDED))

        assertTrue(ServiceLinkCandidates.requiresPairingBackoff(5, timedOut = false, BleBondState.NONE))
        assertTrue(ServiceLinkCandidates.requiresPairingBackoff(15, timedOut = false, BleBondState.BONDED))
        assertTrue(ServiceLinkCandidates.requiresPairingBackoff(137, timedOut = false, BleBondState.NONE))
        assertTrue(ServiceLinkCandidates.requiresPairingBackoff(0, timedOut = true, BleBondState.NONE))
        assertFalse(ServiceLinkCandidates.requiresPairingBackoff(133, timedOut = false, BleBondState.NONE))
    }

    @Test fun `pairing backoff is per classic MAC and clears on LE bond, force or changed controls`() {
        val mac = "80:99:E7:CA:C8:22"
        val otherMac = "80:99:E7:CA:C8:23"
        val leMac = "C2:74:EC:09:10:F8"
        val signature = ServiceLinkCandidates.quickAccessSignature(
            QuickAccessAction.ANNOUNCE_BATTERY, 0x0007,
            QuickAccessAction.NONE, null
        )
        val changedAction = ServiceLinkCandidates.quickAccessSignature(
            QuickAccessAction.CYCLE_NOISE_CONTROL, 0x0007,
            QuickAccessAction.NONE, null
        )
        val changedId = ServiceLinkCandidates.quickAccessSignature(
            QuickAccessAction.ANNOUNCE_BATTERY, 0x0006,
            QuickAccessAction.NONE, null
        )
        assertTrue(signature != changedAction)
        assertTrue(signature != changedId)

        val backoff = ServiceLinkPairingBackoff()
        assertFalse(backoff.shouldSkip(mac, signature, bondedAddresses = setOf(mac)))
        backoff.record(
            classicAddress = mac.lowercase(),
            signature = signature,
            reason = "notification setup failed (5)",
            bleAddress = leMac.lowercase(),
            wasBondedAtFailure = false
        )
        // Classic MAC being bonded must NOT clear the backoff for an unbonded LE target.
        assertTrue(backoff.shouldSkip(mac, signature, bondedAddresses = setOf(mac)))
        // Another Classic MAC is unaffected.
        assertFalse(backoff.shouldSkip(otherMac, signature, bondedAddresses = setOf(mac)))
        // A changed Quick Access control is an explicit user retry and clears the backoff.
        assertFalse(backoff.shouldSkip(mac, changedAction, bondedAddresses = setOf(mac)))
        assertFalse(backoff.shouldSkip(mac, signature, bondedAddresses = setOf(mac)))

        backoff.record(mac, signature, "timed out while unbonded", bleAddress = leMac, wasBondedAtFailure = false)
        // Explicit Refresh / retry force clears the backoff.
        assertFalse(backoff.shouldSkip(mac, signature, bondedAddresses = setOf(mac), force = true))
        assertFalse(backoff.shouldSkip(mac, signature, bondedAddresses = setOf(mac)))

        backoff.record(mac, signature, "GATT_INSUFFICIENT_ENCRYPTION (15)", bleAddress = leMac, wasBondedAtFailure = false)
        // Once Android reports the LE target bonded, allow a probe again and clear the entry.
        assertFalse(backoff.shouldSkip(mac, signature, bondedAddresses = setOf(mac, leMac)))
        assertFalse(backoff.shouldSkip(mac, signature, bondedAddresses = setOf(mac)))

        // A failure on an address already bonded at failure time stays backed off until explicit retry.
        backoff.record(mac, signature, "auth on dual-mode classic", bleAddress = mac, wasBondedAtFailure = true)
        assertTrue(backoff.shouldSkip(mac, signature, bondedAddresses = setOf(mac)))
        assertFalse(backoff.shouldSkip(mac, signature, bondedAddresses = setOf(mac), force = true))

        backoff.record(mac, signature, "auth", bleAddress = leMac, wasBondedAtFailure = false)
        backoff.clear(mac)
        assertFalse(backoff.shouldSkip(mac, signature, bondedAddresses = setOf(mac)))
    }

    @Test fun `BLE candidates skip addresses already tried and fall back to classic autoConnect`() {
        val classic = "80:99:E7:CA:C8:22"
        val candidates = ServiceLinkCandidates.orderedCandidates(
            classicAddress = classic,
            scanMatch = "AA:00:00:00:00:03",
            pairedLe = listOf("AA:00:00:00:00:04"),
            tried = setOf("AA:00:00:00:00:03", "AA:00:00:00:00:04", classic),
            classicName = "WF-1000XM5",
            model = EarbudModel.WF_1000XM5
        )
        assertEquals(
            listOf(BleCandidate(classic, BleCandidateSource.CLASSIC_AUTOCONNECT, autoConnect = true, transportAuto = true)),
            candidates
        )
    }

    @Test fun `connected GATT and scan matches work for every eligible Sony model`() {
        for (model in EarbudModel.entries) {
            val classicName = model.displayName
            val leName = "LE_${model.displayName}"
            assertTrue("${model.displayName} name", ServiceLinkCandidates.nameMatchesDevice(classicName, null, model))
            assertTrue("${model.displayName} LE name", ServiceLinkCandidates.nameMatchesDevice(leName, null, model))
            assertFalse(ServiceLinkCandidates.nameMatchesDevice("Pixel 9 Pro", classicName, model))
            assertTrue(
                "${model.displayName} connected by LE address",
                ServiceLinkCandidates.connectedGattMatches(
                    GattDeviceInfo("C2:74:EC:09:10:F8", null),
                    classicName,
                    model,
                    listOf("C2:74:EC:09:10:F8")
                )
            )
            assertTrue(
                "${model.displayName} connected by name",
                ServiceLinkCandidates.connectedGattMatches(
                    GattDeviceInfo("C2:74:EC:09:10:F8", leName),
                    classicName,
                    model,
                    emptyList()
                )
            )
            assertFalse(
                "${model.displayName} unrelated GATT device",
                ServiceLinkCandidates.connectedGattMatches(
                    GattDeviceInfo("11:22:33:44:55:66", "Pixel Watch"),
                    classicName,
                    model,
                    listOf("C2:74:EC:09:10:F8")
                )
            )
            assertTrue(ServiceLinkCandidates.scanResultMatches(true, false, null, classicName, model))
            assertTrue(ServiceLinkCandidates.scanResultMatches(false, true, null, classicName, model))
            assertTrue(ServiceLinkCandidates.scanResultMatches(false, false, leName, classicName, model))
            assertFalse(ServiceLinkCandidates.scanResultMatches(false, false, "Some Speaker", classicName, model))
        }
    }

    @Test fun `quick access action options are valid for all Sony models`() {
        val base = listOf(
            QuickAccessAction.NONE,
            QuickAccessAction.ANNOUNCE_BATTERY,
            QuickAccessAction.TOGGLE_CONNECTION_PRIORITY
        )
        for (model in EarbudModel.entries) {
            val options = QuickAccessAction.options(model)
            assertTrue("${model.displayName} options", options.containsAll(base))
            assertEquals(
                "${model.displayName} noise control option",
                model.hasNoiseControl,
                QuickAccessAction.CYCLE_NOISE_CONTROL in options
            )
            assertEquals(
                "${model.displayName} LE Audio switch option",
                model.supportsLeAudio,
                QuickAccessAction.SWITCH_TO_LE_AUDIO in options
            )
            assertTrue(options.distinct().size == options.size)
        }
    }

    @Test fun `parsed button event dispatches to the assigned double and triple actions`() {
        val doubleId = 512 + 0x07
        val tripleId = 512 + 0x06

        val doubleEvent = ServiceLinkBle.eventServiceId(hex("12 00 7C 02 07"))
        assertEquals(doubleId, doubleEvent)
        val doubleDispatch = resolveQuickAccessDispatch(
            doubleEvent!!,
            doubleId,
            tripleId,
            QuickAccessAction.ANNOUNCE_BATTERY,
            QuickAccessAction.CYCLE_NOISE_CONTROL
        )
        assertEquals(QuickAccessSlot.DOUBLE, doubleDispatch.slot)
        assertEquals(QuickAccessAction.ANNOUNCE_BATTERY, doubleDispatch.action)

        val tripleEvent = ServiceLinkBle.eventServiceId(hex("12 FF FF 02 06"))
        assertEquals(tripleId, tripleEvent)
        val tripleDispatch = resolveQuickAccessDispatch(
            tripleEvent!!,
            doubleId,
            tripleId,
            QuickAccessAction.ANNOUNCE_BATTERY,
            QuickAccessAction.CYCLE_NOISE_CONTROL
        )
        assertEquals(QuickAccessSlot.TRIPLE, tripleDispatch.slot)
        assertEquals(QuickAccessAction.CYCLE_NOISE_CONTROL, tripleDispatch.action)

        val unknown = resolveQuickAccessDispatch(
            0x0001,
            doubleId,
            tripleId,
            QuickAccessAction.ANNOUNCE_BATTERY,
            QuickAccessAction.CYCLE_NOISE_CONTROL
        )
        assertEquals(QuickAccessSlot.UNASSIGNED, unknown.slot)
        assertEquals(QuickAccessAction.NONE, unknown.action)

        // Unset slots never match even a zero service id.
        val unset = resolveQuickAccessDispatch(
            0,
            null,
            null,
            QuickAccessAction.ANNOUNCE_BATTERY,
            QuickAccessAction.CYCLE_NOISE_CONTROL
        )
        assertEquals(QuickAccessSlot.UNASSIGNED, unset.slot)
        assertEquals(QuickAccessAction.NONE, unset.action)
    }

    @Test fun `event parser accepts a custom client id and rejects null-byte mismatches`() {
        val own = byteArrayOf(0x12, 0x34)
        assertEquals(0x000C, ServiceLinkBle.eventServiceId(hex("12 12 34 00 0C"), own))
        assertNull(ServiceLinkBle.eventServiceId(hex("12 12 35 00 0C"), own))
        assertNull(ServiceLinkBle.eventServiceId(hex("12 12 34 00 0C"), byteArrayOf(0x12)))
    }

    private fun spotifyTapFrame(clientId: String, model: String, brand: String): ByteArray {
        val payload = "$clientId\u0000$model\u0000$brand\u0000".toByteArray(Charsets.UTF_8)
        return byteArrayOf(0x01, payload.size.toByte()) + payload
    }

    @Test fun `spotify tap rfcomm uuid matches Sony spec`() {
        assertEquals(
            "9b26d8c0-a8ed-440b-95b0-c4714a518bcc",
            QuickAccessRfcomm.SPOTIFY_TAP_UUID.toString()
        )
    }

    @Test fun `parseSpotifyTapFrame decodes Spotify Tap, Auto Play, and arbitrary valid frames`() {
        val spotify = spotifyTapFrame(QuickAccessRfcomm.SPOTIFY_TAP_CLIENT_ID, "WF-1000XM5", "Sony")
        assertEquals(
            SpotifyTapEvent(QuickAccessRfcomm.SPOTIFY_TAP_CLIENT_ID, "WF-1000XM5", "Sony"),
            QuickAccessRfcomm.parseSpotifyTapFrame(spotify, spotify.size)
        )

        val autoPlay = spotifyTapFrame(QuickAccessRfcomm.AUTO_PLAY_CLIENT_ID, "WH-1000XM6", "Sony")
        assertEquals(
            SpotifyTapEvent(QuickAccessRfcomm.AUTO_PLAY_CLIENT_ID, "WH-1000XM6", "Sony"),
            QuickAccessRfcomm.parseSpotifyTapFrame(autoPlay, autoPlay.size)
        )

        val custom = spotifyTapFrame("custom-client-id", "", "")
        assertEquals(
            SpotifyTapEvent("custom-client-id", "", ""),
            QuickAccessRfcomm.parseSpotifyTapFrame(custom, custom.size)
        )

        // Works when read buffer is larger than the received frame (typical 257-byte socket buffer).
        val padded = ByteArray(QuickAccessRfcomm.READ_BUFFER_SIZE)
        spotify.copyInto(padded)
        assertEquals(
            SpotifyTapEvent(QuickAccessRfcomm.SPOTIFY_TAP_CLIENT_ID, "WF-1000XM5", "Sony"),
            QuickAccessRfcomm.parseSpotifyTapFrame(padded, spotify.size)
        )
    }

    @Test fun `parseSpotifyTapFrame rejects invalid, truncated, and malformed frames`() {
        assertNull(QuickAccessRfcomm.parseSpotifyTapFrame(ByteArray(0), 0))
        assertNull(QuickAccessRfcomm.parseSpotifyTapFrame(byteArrayOf(0x01, 0x05), 2))
        // Wrong opcode
        val badOp = spotifyTapFrame(QuickAccessRfcomm.SPOTIFY_TAP_CLIENT_ID, "WF-1000XM5", "Sony")
        badOp[0] = 0x02
        assertNull(QuickAccessRfcomm.parseSpotifyTapFrame(badOp, badOp.size))
        // payloadLen out of range (0 or > 127)
        assertNull(QuickAccessRfcomm.parseSpotifyTapFrame(byteArrayOf(0x01, 0x00, 0x00), 3))
        assertNull(QuickAccessRfcomm.parseSpotifyTapFrame(byteArrayOf(0x01, 128.toByte()) + ByteArray(128), 130))
        // Length smaller than declared payloadLen
        val valid = spotifyTapFrame(QuickAccessRfcomm.SPOTIFY_TAP_CLIENT_ID, "WF-1000XM5", "Sony")
        assertNull(QuickAccessRfcomm.parseSpotifyTapFrame(valid, valid.size - 1))
        // Length larger than backing array
        assertNull(QuickAccessRfcomm.parseSpotifyTapFrame(valid, valid.size + 1))
        // Missing NUL terminators
        val twoNuls = "abc\u0000def\u0000ghi".toByteArray(Charsets.UTF_8)
        assertNull(
            QuickAccessRfcomm.parseSpotifyTapFrame(
                byteArrayOf(0x01, twoNuls.size.toByte()) + twoNuls,
                2 + twoNuls.size
            )
        )
        // Empty clientId
        val emptyClient = spotifyTapFrame("", "WF-1000XM5", "Sony")
        assertNull(QuickAccessRfcomm.parseSpotifyTapFrame(emptyClient, emptyClient.size))
    }

    @Test fun `youtube music rfcomm uuid matches verified spec`() {
        assertEquals(
            "2573f2dd-a2f8-486c-8476-a63734909acb",
            QuickAccessRfcomm.YOUTUBE_MUSIC_UUID.toString()
        )
        assertEquals(0x000C, QuickAccessRfcomm.YOUTUBE_MUSIC_SERVICE_ID)
    }

    @Test fun `parseYouTubeMusicFrame decodes opcodes 0x00 0x01 0x02 and rejects unknown or empty`() {
        val quickAccess = QuickAccessRfcomm.parseYouTubeMusicFrame(byteArrayOf(0x00), 1)
        assertEquals(
            YouTubeMusicEvent(
                opcode = 0x00,
                triggersQuickAccess = true,
                ack = hex("80 00 01 00"),
                name = "QUICKACCESS_INPUT"
            ),
            quickAccess
        )

        val autoPlay = QuickAccessRfcomm.parseYouTubeMusicFrame(byteArrayOf(0x01), 1)
        assertEquals(
            YouTubeMusicEvent(
                opcode = 0x01,
                triggersQuickAccess = false,
                ack = hex("81 00 01 00"),
                name = "AUTOPLAY_INPUT"
            ),
            autoPlay
        )

        val autoPlayPlaylist = QuickAccessRfcomm.parseYouTubeMusicFrame(byteArrayOf(0x02), 1)
        assertEquals(
            YouTubeMusicEvent(
                opcode = 0x02,
                triggersQuickAccess = false,
                ack = hex("82 00 01 00"),
                name = "AUTOPLAY_PLAYLIST_INPUT"
            ),
            autoPlayPlaylist
        )

        // Works when read buffer is larger than the received frame (typical 1024-byte socket buffer).
        val padded = ByteArray(QuickAccessRfcomm.YOUTUBE_MUSIC_READ_BUFFER_SIZE)
        padded[0] = 0x00
        assertEquals(quickAccess, QuickAccessRfcomm.parseYouTubeMusicFrame(padded, 1))

        assertNull(QuickAccessRfcomm.parseYouTubeMusicFrame(ByteArray(0), 0))
        assertNull(QuickAccessRfcomm.parseYouTubeMusicFrame(byteArrayOf(0x00), 0))
        assertNull(QuickAccessRfcomm.parseYouTubeMusicFrame(byteArrayOf(0x00), 2))
        assertNull(QuickAccessRfcomm.parseYouTubeMusicFrame(byteArrayOf(0x03), 1))
        assertNull(QuickAccessRfcomm.parseYouTubeMusicFrame(byteArrayOf(0x80.toByte()), 1))
        assertNull(QuickAccessRfcomm.parseYouTubeMusicFrame(byteArrayOf(0xff.toByte()), 1))
    }

    @Test fun `service link transport routing avoids BLE for 0x01 and 0x0C RFCOMM slots`() {
        val rfcommOnly = resolveServiceLinkTransports(
            ServiceLinkBle.activeServiceIds(
                QuickAccessAction.ANNOUNCE_BATTERY, QuickAccessMdr.SPOTIFY,
                QuickAccessAction.NONE, QuickAccessMdr.QQ_MUSIC
            )
        )
        assertTrue(rfcommOnly.useRfcomm)
        assertEquals(listOf(0x0001), rfcommOnly.rfcommServiceIds)
        assertFalse(rfcommOnly.useBle)
        assertEquals(emptyList<Int>(), rfcommOnly.gattServiceIds)

        val bothRfcomm = resolveServiceLinkTransports(listOf(0x0001, 0x000C))
        assertTrue(bothRfcomm.useRfcomm)
        assertEquals(listOf(0x0001, 0x000C), bothRfcomm.rfcommServiceIds)
        assertFalse(bothRfcomm.useBle)
        assertEquals(emptyList<Int>(), bothRfcomm.gattServiceIds)

        val ytmOnly = resolveServiceLinkTransports(listOf(QuickAccessMdr.YOUTUBE_MUSIC))
        assertTrue(ytmOnly.useRfcomm)
        assertEquals(listOf(0x000C), ytmOnly.rfcommServiceIds)
        assertFalse(ytmOnly.useBle)
        assertEquals(emptyList<Int>(), ytmOnly.gattServiceIds)

        val tripleRfcommOnly = resolveServiceLinkTransports(
            ServiceLinkBle.activeServiceIds(
                QuickAccessAction.NONE, QuickAccessMdr.QQ_MUSIC,
                QuickAccessAction.CYCLE_NOISE_CONTROL, QuickAccessMdr.SPOTIFY
            )
        )
        assertTrue(tripleRfcommOnly.useRfcomm)
        assertFalse(tripleRfcommOnly.useBle)

        val both = resolveServiceLinkTransports(
            ServiceLinkBle.activeServiceIds(
                QuickAccessAction.ANNOUNCE_BATTERY, QuickAccessMdr.SPOTIFY,
                QuickAccessAction.CYCLE_NOISE_CONTROL, QuickAccessMdr.QQ_MUSIC
            )
        )
        assertTrue(both.useRfcomm)
        assertEquals(listOf(0x0001), both.rfcommServiceIds)
        assertTrue(both.useBle)
        assertEquals(listOf(0x0007), both.gattServiceIds)

        val bleOnly = resolveServiceLinkTransports(listOf(0x0007, 0x0007))
        assertFalse(bleOnly.useRfcomm)
        assertTrue(bleOnly.useBle)
        assertEquals(listOf(0x0007), bleOnly.gattServiceIds)

        val empty = resolveServiceLinkTransports(listOf(0x0000))
        assertFalse(empty.useRfcomm)
        assertFalse(empty.useBle)
    }

    @Test fun `dispatch routes 0x01 and 0x0C RFCOMM taps to whichever slot holds them`() {
        val doubleDispatch = resolveQuickAccessDispatch(
            serviceId = QuickAccessRfcomm.SPOTIFY_TAP_SERVICE_ID,
            doubleId = 0x01,
            tripleId = 0x0C,
            doubleAction = QuickAccessAction.ANNOUNCE_BATTERY,
            tripleAction = QuickAccessAction.CYCLE_NOISE_CONTROL
        )
        assertEquals(QuickAccessSlot.DOUBLE, doubleDispatch.slot)
        assertEquals(QuickAccessAction.ANNOUNCE_BATTERY, doubleDispatch.action)

        val ytmTripleDispatch = resolveQuickAccessDispatch(
            serviceId = QuickAccessRfcomm.YOUTUBE_MUSIC_SERVICE_ID,
            doubleId = 0x01,
            tripleId = 0x0C,
            doubleAction = QuickAccessAction.ANNOUNCE_BATTERY,
            tripleAction = QuickAccessAction.CYCLE_NOISE_CONTROL
        )
        assertEquals(QuickAccessSlot.TRIPLE, ytmTripleDispatch.slot)
        assertEquals(QuickAccessAction.CYCLE_NOISE_CONTROL, ytmTripleDispatch.action)

        val tripleDispatch = resolveQuickAccessDispatch(
            serviceId = QuickAccessRfcomm.SPOTIFY_TAP_SERVICE_ID,
            doubleId = 0x0C,
            tripleId = 0x01,
            doubleAction = QuickAccessAction.NONE,
            tripleAction = QuickAccessAction.CYCLE_NOISE_CONTROL
        )
        assertEquals(QuickAccessSlot.TRIPLE, tripleDispatch.slot)
        assertEquals(QuickAccessAction.CYCLE_NOISE_CONTROL, tripleDispatch.action)
    }

    @Test fun `settings quick access round-trips all actions and launch app packages`() {
        val allNewActions = listOf(
            QuickAccessAction.ANNOUNCE_TIME,
            QuickAccessAction.TOGGLE_SPEAK_TO_CHAT,
            QuickAccessAction.TOGGLE_MULTIPOINT,
            QuickAccessAction.FIND_MY_PHONE,
            QuickAccessAction.LAUNCH_APP
        )
        for (action in allNewActions) {
            assertEquals(action, QuickAccessAction.fromName(action.name))
            val encoded = SettingsStore.quickAccessFields(
                DeviceSettings(
                    quickAccessDouble = action,
                    quickAccessTriple = action,
                    quickAccessDoubleApp = "com.spotify.music",
                    quickAccessTripleApp = "com.google.android.apps.bard"
                )
            )
            val decoded = SettingsStore.applyQuickAccessFields(DeviceSettings(), encoded)
            assertEquals(action, decoded.quickAccessDouble)
            assertEquals(action, decoded.quickAccessTriple)
            assertEquals("com.spotify.music", decoded.quickAccessDoubleApp)
            assertEquals("com.google.android.apps.bard", decoded.quickAccessTripleApp)
        }

        // Blank or missing app packages deserialize to null.
        val emptyEncoded = SettingsStore.quickAccessFields(
            DeviceSettings(
                quickAccessDouble = QuickAccessAction.ANNOUNCE_TIME,
                quickAccessTriple = QuickAccessAction.NONE,
                quickAccessDoubleApp = "",
                quickAccessTripleApp = null
            )
        )
        assertFalse(emptyEncoded.containsKey("qaDApp"))
        assertFalse(emptyEncoded.containsKey("qaTApp"))
        val emptyDecoded = SettingsStore.applyQuickAccessFields(DeviceSettings(), emptyEncoded)
        assertNull(emptyDecoded.quickAccessDoubleApp)
        assertNull(emptyDecoded.quickAccessTripleApp)
    }

    @Test fun `formatAnnounceTime respects 12-hour and 24-hour formats`() {
        assertEquals("It's 9:38 AM", formatAnnounceTime(9, 38, is24Hour = false))
        assertEquals("It's 12:05 AM", formatAnnounceTime(0, 5, is24Hour = false))
        assertEquals("It's 12:00 PM", formatAnnounceTime(12, 0, is24Hour = false))
        assertEquals("It's 1:07 PM", formatAnnounceTime(13, 7, is24Hour = false))
        assertEquals("It's 21:38", formatAnnounceTime(21, 38, is24Hour = true))
        assertEquals("It's 00:05", formatAnnounceTime(0, 5, is24Hour = true))
        assertEquals("It's 09:04", formatAnnounceTime(9, 4, is24Hour = true))
    }

    @Test fun `resolveQuickAccessDispatch routes all new actions to their assigned slots`() {
        val actions = listOf(
            QuickAccessAction.ANNOUNCE_TIME,
            QuickAccessAction.TOGGLE_SPEAK_TO_CHAT,
            QuickAccessAction.TOGGLE_MULTIPOINT,
            QuickAccessAction.FIND_MY_PHONE,
            QuickAccessAction.LAUNCH_APP
        )
        for (i in actions.indices) {
            val doubleAction = actions[i]
            val tripleAction = actions[(i + 1) % actions.size]
            val d = resolveQuickAccessDispatch(
                serviceId = QuickAccessRfcomm.SPOTIFY_TAP_SERVICE_ID,
                doubleId = 0x01,
                tripleId = 0x0C,
                doubleAction = doubleAction,
                tripleAction = tripleAction
            )
            assertEquals(QuickAccessSlot.DOUBLE, d.slot)
            assertEquals(doubleAction, d.action)

            val t = resolveQuickAccessDispatch(
                serviceId = QuickAccessRfcomm.YOUTUBE_MUSIC_SERVICE_ID,
                doubleId = 0x01,
                tripleId = 0x0C,
                doubleAction = doubleAction,
                tripleAction = tripleAction
            )
            assertEquals(QuickAccessSlot.TRIPLE, t.slot)
            assertEquals(tripleAction, t.action)
        }
    }

    @Test fun `new quick access actions are offered for all Sony models`() {
        val expected = listOf(
            QuickAccessAction.ANNOUNCE_TIME,
            QuickAccessAction.TOGGLE_MULTIPOINT,
            QuickAccessAction.FIND_MY_PHONE,
            QuickAccessAction.LAUNCH_APP
        )
        for (model in EarbudModel.entries) {
            val options = QuickAccessAction.options(model)
            assertTrue("${model.displayName} missing new actions", options.containsAll(expected))
            assertEquals(
                "${model.displayName} Speak-to-Chat option",
                model.hasSpeakToChat,
                QuickAccessAction.TOGGLE_SPEAK_TO_CHAT in options
            )
        }
    }

    @Test fun `rfcomm retry policy retries boundedly while A2DP is connected`() {
        assertEquals(
            QuickAccessRfcomm.FIRST_RETRY_DELAY_MS,
            ServiceLinkManager.rfcommRetryDelayMs(attemptsSoFar = 0, a2dpConnected = true)
        )
        assertEquals(
            QuickAccessRfcomm.MAX_RETRY_DELAY_MS,
            ServiceLinkManager.rfcommRetryDelayMs(attemptsSoFar = 1, a2dpConnected = true)
        )
        assertEquals(
            QuickAccessRfcomm.MAX_RETRY_DELAY_MS,
            ServiceLinkManager.rfcommRetryDelayMs(attemptsSoFar = 2, a2dpConnected = true)
        )
        assertNull(
            ServiceLinkManager.rfcommRetryDelayMs(
                attemptsSoFar = QuickAccessRfcomm.MAX_LINK_LOSS_RETRIES,
                a2dpConnected = true
            )
        )
        assertNull(ServiceLinkManager.rfcommRetryDelayMs(attemptsSoFar = 0, a2dpConnected = false))
    }
}
