package com.peyi.sonypodsbattery

import android.Manifest
import android.annotation.SuppressLint
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothGatt
import android.bluetooth.BluetoothGattCallback
import android.bluetooth.BluetoothGattCharacteristic
import android.bluetooth.BluetoothGattDescriptor
import android.bluetooth.BluetoothHeadset
import android.bluetooth.BluetoothManager
import android.bluetooth.BluetoothProfile
import android.bluetooth.le.BluetoothLeScanner
import android.bluetooth.le.ScanCallback
import android.bluetooth.le.ScanFilter
import android.bluetooth.le.ScanResult
import android.bluetooth.le.ScanSettings
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.os.Build
import android.os.ParcelUuid
import android.text.format.DateFormat
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.CoroutineStart
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeoutOrNull
import java.util.Calendar
import java.util.Locale
import java.util.UUID
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicInteger
import java.util.concurrent.atomic.AtomicReference

/**
 * Sony's Service Link / AutoPlay GATT service. The headphones are the GATT server; Sound Connect
 * (and SunPods) act as the client. A double or triple press of the NC/AMB button arrives as one
 * notification on the event characteristic: `12 <clientId 2> <qaServiceId 2>`.
 */
internal object ServiceLinkBle {
    val SERVICE: UUID = UUID.fromString("F76ACB00-7CAB-495F-BB1A-E664598FD77F")
    val COMMAND: UUID = UUID.fromString("F76ACB01-7CAB-495F-BB1A-E664598FD77F")
    val RESPONSE: UUID = UUID.fromString("F76ACB02-7CAB-495F-BB1A-E664598FD77F")
    val EVENT: UUID = UUID.fromString("F76ACB03-7CAB-495F-BB1A-E664598FD77F")
    val CCCD: UUID = UUID.fromString("00002902-0000-1000-8000-00805f9b34fb")

    /** Sound Connect's client ID (`core/bluetoothle/m.java`). */
    val CLIENT_ID = byteArrayOf(0x00, 0x7C)

    /** First frame written on connect: opcode 14 (connection established) plus the client ID. */
    fun handshakeFrame(): ByteArray = byteArrayOf(0x14, 0x00, 0x7C)

    /** Connection-established frame for a partner service ID: `14 <serviceIdHi> <serviceIdLo>`. */
    fun connectEstablishedFrame(serviceId: Int): ByteArray = byteArrayOf(
        0x14,
        ((serviceId shr 8) and 0xff).toByte(),
        (serviceId and 0xff).toByte()
    )

    /** Asks the earbuds for their Quick Access state: `09 <cid 2>`. */
    fun quickAccessStateFrame(): ByteArray = byteArrayOf(0x09, 0x00, 0x7C)

    /**
     * Active slot service IDs for the connection setup: only slots with an assigned action,
     * excluding the "none" function byte and duplicates.
     */
    fun activeServiceIds(
        doubleAction: QuickAccessAction,
        doubleId: Int?,
        tripleAction: QuickAccessAction,
        tripleId: Int?
    ): List<Int> {
        val ids = ArrayList<Int>(2)
        if (doubleAction != QuickAccessAction.NONE) doubleId?.takeIf { it != 0 }?.let { ids += it and 0xffff }
        if (tripleAction != QuickAccessAction.NONE) tripleId?.takeIf { it != 0 }?.let { ids += it and 0xffff }
        return ids.distinct()
    }

    /**
     * Ordered frames sent once response and event notifications are on: our handshake,
     * one registration frame per active partner service ID (deduplicated), then the state query.
     */
    fun startupFrames(serviceIds: List<Int>): List<ByteArray> = buildList {
        add(handshakeFrame())
        serviceIds.distinct().forEach { add(connectEstablishedFrame(it)) }
        add(quickAccessStateFrame())
    }

    /**
     * Parses an event-characteristic notification `12 <cid 2> <qaServiceId 2>`.
     * Accepts our client ID, the broadcast ID FF FF, or the slot's own service ID as the
     * client ID; returns the 2-byte service ID, or null for a short, malformed or foreign frame.
     */
    fun eventServiceId(frame: ByteArray, ownClientId: ByteArray = CLIENT_ID): Int? {
        if (frame.size != 5) return null
        if ((frame[0].toInt() and 0xff) != 0x12) return null
        val cid1 = frame[1].toInt() and 0xff
        val cid2 = frame[2].toInt() and 0xff
        val sid1 = frame[3].toInt() and 0xff
        val sid2 = frame[4].toInt() and 0xff
        val own1 = ownClientId.getOrNull(0)?.toInt()?.and(0xff)
        val own2 = ownClientId.getOrNull(1)?.toInt()?.and(0xff)
        val ours = cid1 == own1 && cid2 == own2
        val broadcast = cid1 == 0xff && cid2 == 0xff
        val partnerOwn = cid1 == sid1 && cid2 == sid2
        if (!ours && !broadcast && !partnerOwn) return null
        return (sid1 shl 8) or sid2
    }

    /**
     * Parses a Quick Access state response or event (`09 <cid 2> <count> <serviceId*count>`).
     * Mirrors Sound Connect's `jq0/l.java` and `iq0/f.java`. Returns the list of connected
     * 2-byte service IDs, or null if the frame is malformed or addressed to another client.
     */
    fun parseQuickAccessState(frame: ByteArray, ownClientId: ByteArray = CLIENT_ID): List<Int>? {
        if (frame.size < 4) return null
        if ((frame[0].toInt() and 0xff) != 0x09) return null
        val cid1 = frame[1].toInt() and 0xff
        val cid2 = frame[2].toInt() and 0xff
        val own1 = ownClientId.getOrNull(0)?.toInt()?.and(0xff)
        val own2 = ownClientId.getOrNull(1)?.toInt()?.and(0xff)
        val ours = cid1 == own1 && cid2 == own2
        val broadcast = cid1 == 0xff && cid2 == 0xff
        if (!ours && !broadcast) return null
        val count = frame[3].toInt() and 0xff
        if (4 + count * 2 != frame.size) return null
        return List(count) { i ->
            ((frame[4 + i * 2].toInt() and 0xff) shl 8) or (frame[5 + i * 2].toInt() and 0xff)
        }
    }

    fun hex(bytes: ByteArray): String = bytes.joinToString(" ") { "%02x".format(it.toInt() and 0xff) }
}

/** Bond state used by the pure candidate ordering/backoff rules. */
internal enum class BleBondState { UNKNOWN, NONE, BONDING, BONDED }

/** Where a BLE candidate for Sony's Service Link service came from. */
internal enum class BleCandidateSource { CACHED, CONNECTED_GATT, SCAN, PAIRED_LE, CLASSIC, CLASSIC_AUTOCONNECT }

/** One ordered GATT target to probe. [autoConnect]/[transportAuto] are used only by the last-resort fallback. */
internal data class BleCandidate(
    val address: String,
    val source: BleCandidateSource,
    val autoConnect: Boolean = false,
    val transportAuto: Boolean = false,
    val bondState: BleBondState = BleBondState.UNKNOWN
)

/** A GATT device Android already reports as connected, plus its name and bond state if available. */
internal data class GattDeviceInfo(
    val address: String,
    val name: String?,
    val bondState: BleBondState = BleBondState.UNKNOWN
)

/**
 * Pure multi-model BLE candidate builder and matching rules for Quick Access Service Link.
 * Ordering is: cached BLE address -> already-connected GATT -> active scan match -> paired LE
 * addresses -> Classic device direct -> Classic device autoConnect/TRANSPORT_AUTO last resort.
 */
internal object ServiceLinkCandidates {
    /** Sony's Bluetooth SIG manufacturer ID present in Sound Connect / headphone adverts. */
    const val SONY_MANUFACTURER_ID = 0x012D
    const val SCAN_FILTER_MS = 3_000L
    const val SCAN_FALLBACK_MS = 3_000L
    const val PROBE_TIMEOUT_MS = 10_000L
    const val BONDING_PROBE_TIMEOUT_MS = 25_000L
    const val FIRST_RETRY_DELAY_MS = 3_000L
    const val MAX_RETRY_DELAY_MS = 10_000L
    const val MAX_LINK_LOSS_RETRIES = 3
    const val GATT_INSUFFICIENT_AUTHENTICATION = 5
    const val GATT_INSUFFICIENT_ENCRYPTION = 15
    const val GATT_AUTH_FAIL = 137

    fun normalize(address: String): String = address.trim().uppercase()

    /** While Android is showing the bonding dialog, wait long enough for the user to finish pairing. */
    fun probeTimeoutMs(bondState: BleBondState): Long =
        if (bondState == BleBondState.BONDING) BONDING_PROBE_TIMEOUT_MS else PROBE_TIMEOUT_MS

    /** GATT status 5/15/137 on a CCCD/command write means the link needs BLE bonding before it can succeed. */
    fun isPairingRequiredStatus(status: Int): Boolean =
        status == GATT_INSUFFICIENT_AUTHENTICATION ||
            status == GATT_INSUFFICIENT_ENCRYPTION ||
            status == GATT_AUTH_FAIL

    /** A probe timeout while unbonded is treated as "needs BLE pairing" so reconnects stop popping the dialog. */
    fun shouldBackoffForTimeout(bondState: BleBondState, timedOut: Boolean): Boolean =
        timedOut && bondState != BleBondState.BONDED

    /** Cancelling/failing during CCCD or startup setup on an unbonded target should also back off immediately. */
    fun shouldBackoffForSetupFailure(waitingForSetup: Boolean, bondState: BleBondState): Boolean =
        waitingForSetup && bondState != BleBondState.BONDED

    fun requiresPairingBackoff(status: Int, timedOut: Boolean, bondState: BleBondState): Boolean =
        isPairingRequiredStatus(status) || shouldBackoffForTimeout(bondState, timedOut)

    /** True when [name] belongs to the active Sony model, the Classic device, or any known Sony model. */
    fun nameMatchesDevice(name: String?, classicName: String?, model: EarbudModel?): Boolean {
        if (name.isNullOrBlank()) return false
        val bare = if (name.startsWith("LE_", ignoreCase = true)) name.substring(3) else name
        if (!classicName.isNullOrBlank() && (name.equals(classicName, ignoreCase = true) || bare.equals(classicName, ignoreCase = true))) return true
        if (model != null && (model.matches(name) || model.matches(bare))) return true
        return EarbudModel.fromName(name) != null || EarbudModel.fromName(bare) != null
    }

    /** Already-connected GATT devices are usable when named like the Sony device or matching an LE address we saved. */
    fun connectedGattMatches(
        device: GattDeviceInfo,
        classicName: String?,
        model: EarbudModel?,
        pairedLe: List<String>
    ): Boolean {
        val address = normalize(device.address)
        if (pairedLe.any { normalize(it) == address }) return true
        return nameMatchesDevice(device.name, classicName, model)
    }

    /** An advert is a Service Link candidate when it advertises the service UUID, Sony's manufacturer ID, or a matching name. */
    fun scanResultMatches(
        hasServiceUuid: Boolean,
        hasSonyManufacturerId: Boolean,
        name: String?,
        classicName: String?,
        model: EarbudModel?
    ): Boolean = hasServiceUuid || hasSonyManufacturerId || nameMatchesDevice(name, classicName, model)

    /**
     * Builds the ordered, de-duplicated probe list. Connected GATT devices and already-bonded LE
     * addresses come first so Android does not show a fresh pairing dialog when a usable link
     * already exists. Discovery sources each contribute an address at most once (highest-priority
     * source wins). [tried] holds addresses already attempted before the scan phase. The Classic
     * autoConnect fallback is always appended last so a failed direct classic connection can still
     * be retried in the background.
     */
    fun orderedCandidates(
        classicAddress: String,
        cachedAddress: String? = null,
        connectedGatt: List<GattDeviceInfo> = emptyList(),
        scanMatch: String? = null,
        pairedLe: List<String> = emptyList(),
        classicName: String? = null,
        model: EarbudModel? = null,
        tried: Set<String> = emptySet(),
        bondedAddresses: Set<String> = emptySet()
    ): List<BleCandidate> {
        val classic = normalize(classicAddress)
        val triedNorm = tried.map(::normalize).toSet()
        val paired = pairedLe.map(::normalize).filter { it.isNotBlank() && it != classic }
        val bonded = bondedAddresses.map(::normalize).toSet()
        val out = ArrayList<BleCandidate>()
        val seen = LinkedHashSet<String>()

        fun bondOf(address: String): BleBondState =
            if (normalize(address) in bonded) BleBondState.BONDED else BleBondState.UNKNOWN

        fun addDiscovery(address: String?, source: BleCandidateSource) {
            if (address.isNullOrBlank()) return
            val normalized = normalize(address)
            if (normalized in triedNorm) return
            if (seen.add(normalized)) out += BleCandidate(normalized, source, bondState = bondOf(normalized))
        }

        // Already-connected GATT devices first; bonded ones before unknown/unbonded ones.
        connectedGatt
            .filter { connectedGattMatches(it, classicName, model, paired) }
            .sortedBy { if (it.bondState == BleBondState.BONDED || normalize(it.address) in bonded) 0 else 1 }
            .forEach {
                val normalized = normalize(it.address)
                if (normalized in triedNorm) return@forEach
                if (seen.add(normalized)) {
                    val state = if (normalized in bonded) BleBondState.BONDED
                    else if (it.bondState != BleBondState.UNKNOWN) it.bondState
                    else BleBondState.UNKNOWN
                    out += BleCandidate(normalized, BleCandidateSource.CONNECTED_GATT, bondState = state)
                }
            }

        // Bonded LE addresses next (no OS pairing prompt), then unbonded discovery in the old order.
        fun bondedThenUnbonded(addresses: List<Pair<String?, BleCandidateSource>>) {
            addresses.filter { !it.first.isNullOrBlank() && normalize(it.first!!) in bonded }
                .forEach { addDiscovery(it.first, it.second) }
            addresses.filter { !it.first.isNullOrBlank() && normalize(it.first!!) !in bonded }
                .forEach { addDiscovery(it.first, it.second) }
        }
        bondedThenUnbonded(
            listOf(
                cachedAddress to BleCandidateSource.CACHED,
                scanMatch to BleCandidateSource.SCAN
            ) + paired.map { it to BleCandidateSource.PAIRED_LE }
        )

        if (classic !in seen && classic !in triedNorm) {
            out += BleCandidate(classic, BleCandidateSource.CLASSIC, bondState = bondOf(classic))
        }
        // Last resort: bounded autoConnect / TRANSPORT_AUTO probe on the Classic (possibly dual-mode) device.
        out += BleCandidate(
            classic,
            BleCandidateSource.CLASSIC_AUTOCONNECT,
            autoConnect = true,
            transportAuto = true,
            bondState = bondOf(classic)
        )
        return out
    }

    /**
     * Stable signature of the active Quick Access assignment. Changing an action or slot ID lets
     * the manager clear a "needs pairing" backoff because the user explicitly changed the control.
     */
    fun quickAccessSignature(
        doubleAction: QuickAccessAction,
        doubleId: Int?,
        tripleAction: QuickAccessAction,
        tripleId: Int?
    ): String {
        val ids = ServiceLinkBle.activeServiceIds(doubleAction, doubleId, tripleAction, tripleId)
        return "${doubleAction.name}:${doubleId ?: "-"}|${tripleAction.name}:${tripleId ?: "-"}|" +
            ids.joinToString(",")
    }
}

/** Remembers per-Classic-MAC "needs BLE pairing" failures so reconnect syncs do not spam the OS dialog. */
internal class ServiceLinkPairingBackoff {
    internal data class Entry(
        val signature: String,
        val reason: String,
        val bleAddress: String? = null,
        val wasBondedAtFailure: Boolean = false
    )

    private val lock = Any()
    private val entries = HashMap<String, Entry>()

    fun record(
        classicAddress: String,
        signature: String,
        reason: String,
        bleAddress: String? = null,
        wasBondedAtFailure: Boolean = false
    ) {
        synchronized(lock) {
            entries[ServiceLinkCandidates.normalize(classicAddress)] = Entry(
                signature = signature,
                reason = reason,
                bleAddress = bleAddress?.let(ServiceLinkCandidates::normalize),
                wasBondedAtFailure = wasBondedAtFailure
            )
        }
    }

    /**
     * True when this Classic MAC should skip BLE probing. Only a newly bonded LE target
     * (unbonded when recorded, now present in [bondedAddresses]), a changed Quick Access
     * signature (explicit user edit), or [force] clears the backoff and returns false.
     */
    fun shouldSkip(
        classicAddress: String,
        signature: String,
        bondedAddresses: Set<String>,
        force: Boolean = false
    ): Boolean = synchronized(lock) {
        val key = ServiceLinkCandidates.normalize(classicAddress)
        val entry = entries[key] ?: return false
        val targetNewlyBonded = entry.bleAddress != null &&
            !entry.wasBondedAtFailure &&
            bondedAddresses.any { ServiceLinkCandidates.normalize(it) == entry.bleAddress }
        if (force || targetNewlyBonded || entry.signature != signature) {
            entries.remove(key)
            return false
        }
        true
    }

    fun entry(classicAddress: String): Entry? = synchronized(lock) {
        entries[ServiceLinkCandidates.normalize(classicAddress)]
    }

    fun clear(classicAddress: String) {
        synchronized(lock) { entries.remove(ServiceLinkCandidates.normalize(classicAddress)) }
    }

    fun clearAll() {
        synchronized(lock) { entries.clear() }
    }
}

/**
 * Service Link GATT client. It resolves the working BLE address per Classic device by probing an
 * ordered list of candidates (cached, already-connected GATT, active scan, paired LE addresses,
 * then the Classic device itself with a direct and finally autoConnect/TRANSPORT_AUTO fallback).
 * The first candidate that exposes F76ACB00, enables CCCD on F76ACB02 and F76ACB03 in order, and
 * accepts the `14 00 7C` handshake becomes the session; failures advance to the next candidate.
 */
@SuppressLint("MissingPermission")
internal class ServiceLinkBleClient(
    context: Context,
    private val device: BluetoothDevice,
    private val model: EarbudModel = EarbudModel.active,
    private val cachedAddress: String? = null,
    private val serviceIds: List<Int> = emptyList(),
    private val onQuickAccess: (Int) -> Unit,
    private val onReady: (BleCandidate) -> Unit = {},
    private val onCandidateFailed: (BleCandidate) -> Unit = {},
    private val onPairingRequired: (BleCandidate) -> Unit = {},
    private val onUnavailable: (String) -> Unit = {},
    private val onLost: (String) -> Unit = {}
) {
    private val app: Context = context.applicationContext
    private val lock = Any()
    private val classicAddress = runCatching { ServiceLinkCandidates.normalize(device.address) }.getOrDefault("")
    private val classicLabel = classicAddress.takeLast(5).ifEmpty { "?" }
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    @Volatile private var closed = false
    @Volatile private var pairingBlocked = false
    private var job: Job? = null
    private var active: Probe? = null

    fun connect(): Boolean {
        synchronized(lock) {
            if (closed) {
                log("connect refused for …$classicLabel")
                return false
            }
            if (job != null) return true
        }
        val newJob = scope.launch(start = CoroutineStart.LAZY) {
            val ok = try {
                probeAll()
            } catch (ce: CancellationException) {
                throw ce
            } catch (e: Exception) {
                log("discovery failed: ${e.javaClass.simpleName}: ${e.message}")
                false
            }
            if (!ok && !closed) {
                log("no usable Service Link BLE address for …$classicLabel")
                runCatching { onUnavailable("no usable Service Link BLE address") }
            }
        }
        synchronized(lock) {
            if (closed) {
                newJob.cancel()
                return false
            }
            job = newJob
        }
        newJob.start()
        return true
    }

    /** Intentional close: no [onLost] or [onUnavailable] callback is sent. */
    fun close(reason: String = "closed") {
        val toClose: Probe?
        synchronized(lock) {
            if (closed) return
            closed = true
            job?.cancel()
            job = null
            toClose = active
            active = null
        }
        toClose?.close(reason)
    }

    private fun log(message: String) = DiagnosticsStore.add(app, "Quick Access BLE: $message")

    private fun label(address: String) = address.takeLast(5).ifEmpty { "?" }

    private fun bluetoothManager(): BluetoothManager? = runCatching {
        app.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
    }.getOrNull()

    private fun bluetoothAdapter(): BluetoothAdapter? = runCatching { bluetoothManager()?.adapter }.getOrNull()

    private fun connectedGattDevices(): List<GattDeviceInfo> {
        val manager = bluetoothManager() ?: return emptyList()
        val devices = runCatching { manager.getConnectedDevices(BluetoothProfile.GATT) }.getOrElse {
            log("can't read connected GATT devices: ${it.javaClass.simpleName}${it.message?.let { m -> ": $m" } ?: ""}")
            return emptyList()
        }
        return devices.mapNotNull { d ->
            val address = runCatching { d.address }.getOrNull() ?: return@mapNotNull null
            val name = runCatching { d.name }.getOrNull()
            GattDeviceInfo(address, name, bondStateOf(d))
        }
    }

    private fun bondStateOf(target: BluetoothDevice): BleBondState = when (
        runCatching { target.bondState }.getOrDefault(BluetoothDevice.BOND_NONE)
    ) {
        BluetoothDevice.BOND_BONDED -> BleBondState.BONDED
        BluetoothDevice.BOND_BONDING -> BleBondState.BONDING
        BluetoothDevice.BOND_NONE -> BleBondState.NONE
        else -> BleBondState.UNKNOWN
    }

    private fun bondedLeAddresses(adapter: BluetoothAdapter?): Set<String> = runCatching {
        adapter?.bondedDevices.orEmpty().map { ServiceLinkCandidates.normalize(it.address) }.toSet()
    }.getOrDefault(emptySet())

    private suspend fun probeAll(): Boolean {
        val adapter = bluetoothAdapter()
        val classicName = runCatching { device.name }.getOrNull()
        val pairedLe = runCatching { EarbudAddresses.le(app) }.getOrDefault(emptyList())
        val connected = connectedGattDevices()
        val bondedLe = bondedLeAddresses(adapter)
        val early = ServiceLinkCandidates.orderedCandidates(
            classicAddress = classicAddress,
            cachedAddress = cachedAddress,
            connectedGatt = connected,
            scanMatch = null,
            pairedLe = emptyList(),
            classicName = classicName,
            model = model,
            bondedAddresses = bondedLe
        ).filter { it.source == BleCandidateSource.CACHED || it.source == BleCandidateSource.CONNECTED_GATT }
        val tried = HashSet<String>()
        if (probeCandidates(early, tried)) return true
        if (closed || pairingBlocked) return false

        val scanMatch = if (adapter != null) scanForServiceLink(adapter, classicName, model) else null
        if (closed || pairingBlocked) return false

        val remaining = ServiceLinkCandidates.orderedCandidates(
            classicAddress = classicAddress,
            cachedAddress = null,
            connectedGatt = emptyList(),
            scanMatch = scanMatch,
            pairedLe = pairedLe,
            classicName = classicName,
            model = model,
            tried = tried,
            bondedAddresses = bondedLe
        ).filter { it.source != BleCandidateSource.CACHED && it.source != BleCandidateSource.CONNECTED_GATT }
        return probeCandidates(remaining, tried)
    }

    private suspend fun probeCandidates(candidates: List<BleCandidate>, tried: MutableSet<String>): Boolean {
        for (candidate in candidates) {
            if (closed || pairingBlocked) return false
            tried += ServiceLinkCandidates.normalize(candidate.address)
            when (probeCandidate(candidate)) {
                ProbeOutcome.SUCCESS -> return true
                ProbeOutcome.NEEDS_PAIRING -> {
                    pairingBlocked = true
                    return false
                }
                ProbeOutcome.FAILED -> runCatching { onCandidateFailed(candidate) }
            }
            if (closed || pairingBlocked) return false
        }
        return false
    }

    private enum class ProbeOutcome { SUCCESS, FAILED, NEEDS_PAIRING }

    private suspend fun probeCandidate(candidate: BleCandidate): ProbeOutcome {
        val adapter = bluetoothAdapter()
        val target = resolveDevice(adapter, candidate)
        if (target == null) {
            log("candidate ${candidate.source.name.lowercase()} …${label(candidate.address)} skipped: Bluetooth adapter unavailable")
            return ProbeOutcome.FAILED
        }
        val bondState = bondStateOf(target)
        val probe = Probe(candidate)
        synchronized(lock) {
            if (closed) return ProbeOutcome.FAILED
            active = probe
        }
        val transport = if (candidate.transportAuto) BluetoothDevice.TRANSPORT_AUTO else BluetoothDevice.TRANSPORT_LE
        log(
            "probing ${candidate.source.name.lowercase()} …${label(candidate.address)} (" +
                "${if (candidate.transportAuto) "TRANSPORT_AUTO" else "TRANSPORT_LE"}" +
                "${if (candidate.autoConnect) ", autoConnect" else ""}, bond=${bondState.name.lowercase()})"
        )
        if (!probe.begin(target, transport, candidate.autoConnect)) {
            synchronized(lock) { if (active === probe) active = null }
            return ProbeOutcome.FAILED
        }
        val outcome = try {
            awaitProbe(probe, target)
        } catch (ce: CancellationException) {
            if (!probe.isClosed()) probe.close("cancelled")
            synchronized(lock) { if (active === probe) active = null }
            throw ce
        }
        if (outcome == true) return ProbeOutcome.SUCCESS
        if (outcome == null && !probe.isClosed()) {
            val lastBond = bondStateOf(target)
            val timeoutMs = ServiceLinkCandidates.probeTimeoutMs(lastBond)
            if (ServiceLinkCandidates.shouldBackoffForTimeout(lastBond, timedOut = true)) {
                probe.markPairingRequired()
            }
            probe.fail("timed out after ${timeoutMs / 1000}s (bond=${lastBond.name.lowercase()})")
        }
        val needsPairing = probe.needsPairing()
        synchronized(lock) { if (active === probe) active = null }
        return when {
            needsPairing -> {
                val lastBond = bondStateOf(target)
                if (bondState != BleBondState.BONDED && lastBond == BleBondState.BONDED) {
                    // The user completed pairing while we were waiting; try again next sync rather than backing off.
                    log("candidate ${candidate.source.name.lowercase()} …${label(candidate.address)} failed after bonding; will retry")
                    ProbeOutcome.FAILED
                } else {
                    log("candidate ${candidate.source.name.lowercase()} …${label(candidate.address)} needs BLE pairing; backing off")
                    runCatching { onPairingRequired(candidate.copy(bondState = lastBond)) }
                    pairingBlocked = true
                    ProbeOutcome.NEEDS_PAIRING
                }
            }
            else -> ProbeOutcome.FAILED
        }
    }

    /**
     * Waits for a probe, extending the deadline up to [ServiceLinkCandidates.BONDING_PROBE_TIMEOUT_MS]
     * as soon as Android reports the target is bonding so the dialog is not killed mid-pairing.
     */
    private suspend fun awaitProbe(probe: Probe, target: BluetoothDevice): Boolean? {
        val started = System.currentTimeMillis()
        var state = bondStateOf(target)
        var deadline = started + ServiceLinkCandidates.probeTimeoutMs(state)
        var bondingExtended = state == BleBondState.BONDING
        while (true) {
            val remaining = deadline - System.currentTimeMillis()
            if (remaining <= 0L) return null
            val outcome = withTimeoutOrNull(remaining) { probe.result.await() }
            if (outcome != null) return outcome
            state = bondStateOf(target)
            if (state == BleBondState.BONDING && !bondingExtended) {
                bondingExtended = true
                deadline = maxOf(deadline, System.currentTimeMillis() + ServiceLinkCandidates.BONDING_PROBE_TIMEOUT_MS)
                continue
            }
            return null
        }
    }

    private fun resolveDevice(adapter: BluetoothAdapter?, candidate: BleCandidate): BluetoothDevice? {
        val address = ServiceLinkCandidates.normalize(candidate.address)
        if (address == classicAddress) return device
        if (adapter == null) return null
        return runCatching {
            if (Build.VERSION.SDK_INT >= 31) {
                val type = if (EarbudAddresses.isRandom(address)) BluetoothDevice.ADDRESS_TYPE_RANDOM
                else BluetoothDevice.ADDRESS_TYPE_PUBLIC
                adapter.getRemoteLeDevice(address, type)
            } else {
                adapter.getRemoteDevice(address)
            }
        }.getOrNull()
    }

    private fun scanForServiceLink(adapter: BluetoothAdapter, classicName: String?, model: EarbudModel?): String? {
        if (Build.VERSION.SDK_INT >= 31) {
            if (app.checkSelfPermission(Manifest.permission.BLUETOOTH_SCAN) != PackageManager.PERMISSION_GRANTED) {
                log("BLE scan skipped: BLUETOOTH_SCAN permission not granted; using paired/connected candidates")
                return null
            }
        } else if (app.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            log("BLE scan skipped: location permission not granted; using paired/connected candidates")
            return null
        }
        val scanner = runCatching { adapter.bluetoothLeScanner }.getOrNull() ?: run {
            log("BLE scan skipped: Bluetooth LE scanner unavailable (Bluetooth off?)")
            return null
        }
        log("scanning for Service Link BLE device (${ServiceLinkCandidates.SCAN_FILTER_MS / 1000}s filtered)")
        val exact = scanPhase(
            scanner = scanner,
            filters = listOf(ScanFilter.Builder().setServiceUuid(ParcelUuid(ServiceLinkBle.SERVICE)).build()),
            timeoutMs = ServiceLinkCandidates.SCAN_FILTER_MS,
            classicName = classicName,
            model = model,
            exactOnly = true,
            phase = "filtered"
        )
        if (exact != null) {
            log("BLE scan found Service Link service on …${label(exact)}")
            return exact
        }
        if (closed) return null
        log("no service-UUID match; checking Sony advertisements (${ServiceLinkCandidates.SCAN_FALLBACK_MS / 1000}s unfiltered)")
        val fallback = scanPhase(
            scanner = scanner,
            filters = null,
            timeoutMs = ServiceLinkCandidates.SCAN_FALLBACK_MS,
            classicName = classicName,
            model = model,
            exactOnly = false,
            phase = "unfiltered"
        )
        if (fallback != null) {
            log("BLE scan fallback match on …${label(fallback)} (Sony manufacturer 0x012D/name)")
            return fallback
        }
        log("BLE scan found no matching device")
        return null
    }

    private fun scanPhase(
        scanner: BluetoothLeScanner,
        filters: List<ScanFilter>?,
        timeoutMs: Long,
        classicName: String?,
        model: EarbudModel?,
        exactOnly: Boolean,
        phase: String
    ): String? {
        val exact = AtomicReference<String?>(null)
        val fallback = AtomicReference<String?>(null)
        val matchKind = AtomicReference<String?>(null)
        val seen = AtomicInteger(0)
        val done = CountDownLatch(1)
        val callback = object : ScanCallback() {
            override fun onScanResult(callbackType: Int, result: ScanResult) = consider(result)

            override fun onBatchScanResults(results: MutableList<ScanResult>) {
                results.forEach { consider(it) }
            }

            override fun onScanFailed(errorCode: Int) {
                log("BLE scan failed (error $errorCode)")
                done.countDown()
            }

            private fun consider(result: ScanResult) {
                seen.incrementAndGet()
                val address = runCatching { result.device.address }.getOrNull() ?: return
                val record = result.scanRecord
                val uuids = record?.serviceUuids?.mapNotNull { it?.uuid } ?: emptyList()
                val exactService = uuids.any { it == ServiceLinkBle.SERVICE }
                if (exactService) {
                    if (exact.compareAndSet(null, address)) {
                        matchKind.compareAndSet(null, "service UUID F76ACB00")
                        done.countDown()
                    }
                    return
                }
                if (exactOnly) return
                val sony = runCatching {
                    record?.getManufacturerSpecificData(ServiceLinkCandidates.SONY_MANUFACTURER_ID) != null
                }.getOrDefault(false)
                val name = record?.deviceName ?: runCatching { result.device.name }.getOrNull()
                val byName = ServiceLinkCandidates.nameMatchesDevice(name, classicName, model)
                if (sony || byName) {
                    if (fallback.compareAndSet(null, address)) {
                        matchKind.compareAndSet(null, if (sony) "Sony manufacturer data 0x012D" else "device name")
                        done.countDown()
                    }
                }
            }
        }
        val settings = ScanSettings.Builder()
            .setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY)
            .build()
        val started = runCatching { scanner.startScan(filters, settings, callback) }
        if (started.isFailure) {
            val e = started.exceptionOrNull()
            log("BLE scan couldn't start: ${e?.javaClass?.simpleName}: ${e?.message}")
            return null
        }
        try {
            done.await(timeoutMs, TimeUnit.MILLISECONDS)
        } catch (_: InterruptedException) {
            Thread.currentThread().interrupt()
        } finally {
            runCatching { scanner.stopScan(callback) }
        }
        val found = exact.get() ?: fallback.get()
        val summary = if (found != null) {
            "matched …${label(found)} by ${matchKind.get() ?: "service UUID F76ACB00"}"
        } else {
            "no F76ACB00 match"
        }
        log("BLE scan $phase: ${seen.get()} results seen; $summary")
        return found
    }

    private fun handleReadyLoss(probe: Probe, reason: String) {
        probe.markLost(reason)
        synchronized(lock) { if (active === probe) active = null }
        if (!closed) runCatching { onLost(reason) }
    }

    private fun statusSuffix(status: Int): String = when (status) {
        147 -> " GATT_CONNECTION_TIMEOUT"
        133 -> " GATT_ERROR"
        8 -> " GATT_CONN_TERMINATE_LOCAL_HOST"
        else -> ""
    }

    private fun shortServices(g: BluetoothGatt): String = runCatching {
        g.services.map { it.uuid.toString().take(8).lowercase() }.distinct().joinToString(", ")
    }.getOrDefault("").ifBlank { "none" }

    /** One candidate attempt / ready GATT session. */
    private inner class Probe(val candidate: BleCandidate) {
        val result = CompletableDeferred<Boolean>()
        private val probeLock = Any()
        @Volatile private var closed = false
        @Volatile private var ready = false
        @Volatile private var needsPairing = false
        private var gatt: BluetoothGatt? = null
        private var command: BluetoothGattCharacteristic? = null
        private var response: BluetoothGattCharacteristic? = null
        private var event: BluetoothGattCharacteristic? = null
        private var waitingFor: UUID? = null
        private val pendingFrames = ArrayDeque<ByteArray>()
        private val probeLabel = candidate.address.takeLast(5).ifEmpty { "?" }

        fun isClosed() = closed

        fun needsPairing() = needsPairing

        fun markPairingRequired() {
            needsPairing = true
        }

        private fun noteStatus(status: Int) {
            if (ServiceLinkCandidates.isPairingRequiredStatus(status)) needsPairing = true
        }

        fun begin(target: BluetoothDevice, transport: Int, autoConnect: Boolean): Boolean {
            val g = runCatching {
                target.connectGatt(app, autoConnect, callback, transport)
            }.getOrNull()
            if (g == null) {
                log("connect refused for …$probeLabel")
                synchronized(probeLock) { closed = true }
                result.complete(false)
                return false
            }
            synchronized(probeLock) {
                if (closed) {
                    runCatching { g.disconnect() }
                    runCatching { g.close() }
                    result.complete(false)
                    return false
                }
                gatt = g
            }
            return true
        }

        fun fail(reason: String) {
            val shouldLog = synchronized(probeLock) {
                if (closed) false else {
                    closed = true
                    true
                }
            }
            if (!shouldLog) return
            synchronized(probeLock) {
                waitingFor = null
                pendingFrames.clear()
                command = null
                response = null
                event = null
            }
            log("candidate ${candidate.source.name.lowercase()} …$probeLabel failed: $reason")
            closeGatt()
            result.complete(false)
        }

        fun markLost(reason: String) {
            val shouldLog = synchronized(probeLock) {
                if (closed) false else {
                    closed = true
                    true
                }
            }
            if (!shouldLog) return
            synchronized(probeLock) {
                waitingFor = null
                pendingFrames.clear()
                command = null
                response = null
                event = null
            }
            closeGatt()
            log("disconnected from …$probeLabel ($reason)")
        }

        fun close(reason: String) {
            val shouldLog = synchronized(probeLock) {
                if (closed) false else {
                    closed = true
                    true
                }
            }
            if (!shouldLog) return
            synchronized(probeLock) {
                waitingFor = null
                pendingFrames.clear()
                command = null
                response = null
                event = null
            }
            closeGatt()
            log("disconnected from …$probeLabel ($reason)")
            if (!result.isCompleted) result.complete(false)
        }

        private fun closeGatt() {
            val g = synchronized(probeLock) {
                val current = gatt
                gatt = null
                current
            } ?: return
            runCatching { g.disconnect() }
            runCatching { g.close() }
        }

        private val callback = object : BluetoothGattCallback() {
            override fun onConnectionStateChange(g: BluetoothGatt, status: Int, newState: Int) {
                if (closed) return
                if (status != BluetoothGatt.GATT_SUCCESS) noteStatus(status)
                when (newState) {
                    BluetoothProfile.STATE_CONNECTED -> {
                        log("connected to …$probeLabel (${candidate.source.name.lowercase()}); discovering services")
                        val started = try {
                            g.discoverServices()
                        } catch (_: SecurityException) {
                            fail("Bluetooth permission denied")
                            return
                        }
                        if (!started) fail("discoverServices refused")
                    }
                    BluetoothProfile.STATE_DISCONNECTED -> {
                        val reason = "link lost (status $status${statusSuffix(status)})"
                        if (ready) handleReadyLoss(this@Probe, reason)
                        else {
                            val inSetup = synchronized(probeLock) { waitingFor != null }
                            if (ServiceLinkCandidates.shouldBackoffForSetupFailure(inSetup, bondStateOf(g.device))) {
                                markPairingRequired()
                            }
                            fail("$reason; services [${shortServices(g)}]")
                        }
                    }
                }
            }

            override fun onServicesDiscovered(g: BluetoothGatt, status: Int) {
                if (closed || ready) return
                if (status != BluetoothGatt.GATT_SUCCESS) {
                    noteStatus(status)
                    fail("service discovery failed ($status); services [${shortServices(g)}]")
                    return
                }
                val service = g.getService(ServiceLinkBle.SERVICE)
                if (service == null) {
                    fail("Service Link service not found; discovered [${shortServices(g)}]")
                    return
                }
                val cmd = service.getCharacteristic(ServiceLinkBle.COMMAND)
                val resp = service.getCharacteristic(ServiceLinkBle.RESPONSE)
                val evt = service.getCharacteristic(ServiceLinkBle.EVENT)
                if (cmd == null || resp == null || evt == null) {
                    fail("Service Link characteristics missing; discovered [${shortServices(g)}]")
                    return
                }
                synchronized(probeLock) {
                    command = cmd
                    response = resp
                    event = evt
                    waitingFor = ServiceLinkBle.RESPONSE
                }
                log("Service Link service found on …$probeLabel; enabling response notifications")
                if (!enableNotifications(g, resp)) fail("couldn't enable response notifications")
            }

            override fun onDescriptorWrite(g: BluetoothGatt, descriptor: BluetoothGattDescriptor, status: Int) {
                if (closed || ready) return
                if (status != BluetoothGatt.GATT_SUCCESS) {
                    noteStatus(status)
                    val inSetup = synchronized(probeLock) { waitingFor != null }
                    if (ServiceLinkCandidates.shouldBackoffForSetupFailure(inSetup, bondStateOf(g.device))) {
                        markPairingRequired()
                    }
                    fail("notification setup failed ($status)")
                    return
                }
                when (synchronized(probeLock) { waitingFor }) {
                    ServiceLinkBle.RESPONSE -> {
                        val evt = synchronized(probeLock) { event }
                        if (evt == null) {
                            fail("event characteristic missing")
                            return
                        }
                        synchronized(probeLock) { waitingFor = ServiceLinkBle.EVENT }
                        log("response notifications on; enabling event notifications")
                        if (!enableNotifications(g, evt)) fail("couldn't enable event notifications")
                    }
                    ServiceLinkBle.EVENT -> {
                        val startup = ServiceLinkBle.startupFrames(serviceIds)
                        synchronized(probeLock) {
                            waitingFor = ServiceLinkBle.COMMAND
                            pendingFrames.clear()
                            pendingFrames.addAll(startup)
                        }
                        log(
                            "event notifications on; sending startup frames " +
                                startup.joinToString(" | ") { ServiceLinkBle.hex(it) }
                        )
                        writeNext(g)
                    }
                }
            }

            override fun onCharacteristicWrite(g: BluetoothGatt, characteristic: BluetoothGattCharacteristic, status: Int) {
                if (closed || ready) return
                if (synchronized(probeLock) { waitingFor } != ServiceLinkBle.COMMAND) return
                if (status != BluetoothGatt.GATT_SUCCESS) {
                    noteStatus(status)
                    if (ServiceLinkCandidates.shouldBackoffForSetupFailure(true, bondStateOf(g.device))) {
                        markPairingRequired()
                    }
                    fail("startup write failed ($status)")
                    return
                }
                writeNext(g)
            }

            @Deprecated("Android 12 and below")
            override fun onCharacteristicChanged(g: BluetoothGatt, characteristic: BluetoothGattCharacteristic) {
                changed(characteristic.uuid, characteristic.value ?: return)
            }

            override fun onCharacteristicChanged(g: BluetoothGatt, characteristic: BluetoothGattCharacteristic, value: ByteArray) {
                changed(characteristic.uuid, value)
            }
        }

        private fun changed(uuid: UUID, value: ByteArray) {
            if (closed) return
            val label = when (uuid) {
                ServiceLinkBle.EVENT -> "evt"
                ServiceLinkBle.RESPONSE -> "resp"
                else -> return
            }
            log("rx $label ${ServiceLinkBle.hex(value)}")
            if (value.isEmpty()) return
            val opcode = value[0].toInt() and 0xff
            if (opcode == 0x09) {
                val ids = ServiceLinkBle.parseQuickAccessState(value)
                if (ids != null) {
                    val summary = if (ids.isEmpty()) "none connected"
                    else ids.joinToString(", ") { "0x%04x".format(it) }
                    log("Quick Access state ($label): $summary")
                }
                return
            }
            if (opcode != 0x12) return
            val serviceId = ServiceLinkBle.eventServiceId(value)
            if (serviceId == null) {
                log("ignored $label ${ServiceLinkBle.hex(value)}")
                return
            }
            log("button event service id 0x%04x".format(serviceId))
            runCatching { onQuickAccess(serviceId) }.onFailure {
                log("event handler failed: ${it.javaClass.simpleName}: ${it.message}")
            }
        }

        /** Writes the next queued startup frame, or marks the probe ready when the queue is empty. */
        private fun writeNext(g: BluetoothGatt) {
            if (closed) return
            val next = synchronized(probeLock) { pendingFrames.removeFirstOrNull() }
            if (next == null) {
                synchronized(probeLock) { waitingFor = null }
                ready = true
                log("startup frames sent; ready on …$probeLabel")
                runCatching { onReady(candidate) }.onFailure {
                    log("ready callback failed: ${it.javaClass.simpleName}: ${it.message}")
                }
                result.complete(true)
                return
            }
            if (!writeCommand(g, next)) fail("command write refused")
        }

        private fun enableNotifications(g: BluetoothGatt, characteristic: BluetoothGattCharacteristic): Boolean {
            return try {
                if (!g.setCharacteristicNotification(characteristic, true)) return false
                val descriptor = characteristic.getDescriptor(ServiceLinkBle.CCCD) ?: return false
                val value = BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE
                if (Build.VERSION.SDK_INT >= 33) {
                    g.writeDescriptor(descriptor, value) == 0
                } else {
                    @Suppress("DEPRECATION")
                    run {
                        descriptor.value = value
                        g.writeDescriptor(descriptor)
                    }
                }
            } catch (_: SecurityException) {
                fail("Bluetooth permission denied")
                false
            }
        }

        private fun writeCommand(g: BluetoothGatt, bytes: ByteArray): Boolean {
            val c = synchronized(probeLock) { command } ?: return false
            log("tx ${ServiceLinkBle.hex(bytes)}")
            return try {
                if (Build.VERSION.SDK_INT >= 33) {
                    g.writeCharacteristic(c, bytes, BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT) == 0
                } else {
                    @Suppress("DEPRECATION")
                    run {
                        c.value = bytes
                        c.writeType = BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT
                        g.writeCharacteristic(c)
                    }
                }
            } catch (_: SecurityException) {
                fail("Bluetooth permission denied")
                false
            }
        }
    }
}

/**
 * Owns the Quick Access transports: Classic Bluetooth RFCOMM ([QuickAccessRfcommClient]) for
 * `0x01` (Spotify Tap, insecure RFCOMM) and `0x0C` (YouTube Music, secure RFCOMM with insecure
 * fallback), plus Service Link GATT ([ServiceLinkBleClient]) only when a GATT-based slot is
 * active. Connects only while at least one custom Quick Access action is assigned and the
 * headphones are on Classic Bluetooth (not LE Audio), closing cleanly when disabled or
 * disconnected. Resolved BLE addresses are cached in memory per Classic MAC, and each transport
 * manages its own bounded link-loss reconnect.
 */
internal object ServiceLinkManager {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val lock = Any()
    private var bleClient: ServiceLinkBleClient? = null
    private var bleAddress: String? = null
    private val rfcommClients = HashMap<Int, QuickAccessRfcommClient>()
    private val rfcommAddresses = HashMap<Int, String>()
    private var syncJob: Job? = null
    private var bleRetryJob: Job? = null
    private var bleRetryAttempt = 0
    private val rfcommRetryJobs = HashMap<Int, Job>()
    private val rfcommRetryAttempts = HashMap<Int, Int>()
    /** Classic MAC (uppercase) -> BLE address that successfully reached the Service Link service. */
    private val resolvedBleAddresses = HashMap<String, String>()
    /** Classic MAC -> "needs BLE pairing" backoff so automatic reconnects do not repeat the OS dialog. */
    private val pairingBackoff = ServiceLinkPairingBackoff()

    internal fun cachedBleAddress(classicAddress: String): String? = synchronized(lock) {
        resolvedBleAddresses[classicAddress.uppercase()]
    }

    private fun cacheBleAddress(classicAddress: String, address: String) {
        synchronized(lock) {
            resolvedBleAddresses[classicAddress.uppercase()] = ServiceLinkCandidates.normalize(address)
        }
    }

    private fun forgetBleAddress(classicAddress: String, address: String) {
        synchronized(lock) {
            val key = classicAddress.uppercase()
            if (resolvedBleAddresses[key] == ServiceLinkCandidates.normalize(address)) {
                resolvedBleAddresses.remove(key)
            }
        }
    }

    /** Re-evaluates whether Quick Access RFCOMM / BLE links should be up; respects pairing backoff unless [force] is true. */
    fun sync(context: Context, force: Boolean = false) {
        val app = context.applicationContext
        synchronized(lock) {
            bleRetryJob?.cancel()
            bleRetryJob = null
            rfcommRetryJobs.values.forEach { it.cancel() }
            rfcommRetryJobs.clear()
        }
        launchSync(app, force)
    }

    /** Explicit user retry (Refresh / Quick Access controls): clears a pairing backoff and probes again. */
    fun retryNow(context: Context) = sync(context, force = true)

    internal fun isPairingBackoffActive(classicAddress: String): Boolean =
        pairingBackoff.entry(classicAddress) != null

    private fun launchSync(app: Context, force: Boolean = false) {
        synchronized(lock) {
            syncJob?.cancel()
            syncJob = scope.launch {
                runCatching { syncNow(app, force) }.onFailure {
                    DiagnosticsStore.add(app, "Quick Access: sync failed: ${it.javaClass.simpleName}: ${it.message}")
                }
            }
        }
    }

    /** Closes both transports right away, e.g. when the headphones disconnect. */
    fun disconnect(context: Context, reason: String) {
        val app = context.applicationContext
        synchronized(lock) {
            syncJob?.cancel()
            syncJob = null
            bleRetryJob?.cancel()
            bleRetryJob = null
            bleRetryAttempt = 0
            rfcommRetryJobs.values.forEach { it.cancel() }
            rfcommRetryJobs.clear()
            rfcommRetryAttempts.clear()
        }
        stopAll(app, reason, log = true)
    }

    private suspend fun syncNow(app: Context, force: Boolean = false) {
        val settings = SettingsStore.load(app)
        val active = settings.has(Feature.QUICK_ACCESS) && (
            settings.quickAccessDouble != QuickAccessAction.NONE ||
                settings.quickAccessTriple != QuickAccessAction.NONE
            )
        if (!active) {
            synchronized(lock) {
                bleRetryAttempt = 0
                rfcommRetryJobs.values.forEach { it.cancel() }
                rfcommRetryJobs.clear()
                rfcommRetryAttempts.clear()
            }
            stopAll(app, "no Quick Access actions assigned", log = false)
            return
        }
        if (BuildConfig.TOOLS && SimMode.active(app)) {
            // Simulated earbuds answer the MDR Quick Access / Service Link commands in memory;
            // there is no real RFCOMM or GATT peripheral to attach to.
            stopAll(app, "simulated earbuds", log = false)
            return
        }
        if (Build.VERSION.SDK_INT >= 31 &&
            app.checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) != PackageManager.PERMISSION_GRANTED
        ) {
            stopAll(app, "BLUETOOTH_CONNECT permission not granted", log = true)
            return
        }
        if (LeAudio.anyConnected(app) || settings.leOn == true) {
            stopAll(app, "LE Audio is active", log = true)
            return
        }
        val device = SonyBatteryClient(app).findEarbuds() ?: run {
            stopAll(app, "no paired ${EarbudModel.active.noun}", log = true)
            return
        }
        if (A2dpConnectionHelper.isConnected(app, device) != true) {
            stopAll(app, "Classic Bluetooth disconnected", log = true)
            return
        }
        val address = device.address
        val key = ServiceLinkCandidates.normalize(address)
        val serviceIds = ServiceLinkBle.activeServiceIds(
            doubleAction = settings.quickAccessDouble,
            doubleId = settings.quickAccessDoubleId,
            tripleAction = settings.quickAccessTriple,
            tripleId = settings.quickAccessTripleId
        )
        val transports = resolveServiceLinkTransports(serviceIds)
        val desiredRfcomm = transports.rfcommServiceIds.toSet()

        val staleRfcomm = synchronized(lock) {
            val stale = (rfcommClients.keys + rfcommRetryJobs.keys).filterNot { it in desiredRfcomm }.distinct()
            stale.forEach { id ->
                rfcommRetryJobs.remove(id)?.cancel()
                rfcommRetryAttempts.remove(id)
            }
            stale
        }
        staleRfcomm.forEach { id ->
            stopRfcomm(app, id, "no RFCOMM Quick Access slot active", log = false)
        }
        desiredRfcomm.forEach { id ->
            ensureRfcomm(app, device, address, key, id)
        }

        if (transports.gattServiceIds.isNotEmpty()) {
            ensureBle(app, device, address, key, settings, transports.gattServiceIds, force)
        } else {
            synchronized(lock) {
                bleRetryJob?.cancel()
                bleRetryJob = null
                bleRetryAttempt = 0
            }
            stopBle(app, "no BLE Service Link slot active", log = false)
        }
    }

    private fun ensureRfcomm(app: Context, device: BluetoothDevice, address: String, key: String, serviceId: Int) {
        val normalized = serviceId and 0xffff
        val serviceHex = "0x%04x".format(normalized)
        synchronized(lock) {
            if (rfcommClients[normalized] != null && rfcommAddresses[normalized] == key) return
        }
        stopRfcomm(app, normalized, "reconnecting", log = false)
        var created: QuickAccessRfcommClient? = null
        val next = QuickAccessRfcommClient(
            context = app,
            device = device,
            serviceId = normalized,
            onTap = { tappedId -> QuickAccessActions.onServiceEvent(app, tappedId) },
            onReady = {
                synchronized(lock) {
                    if (rfcommClients[normalized] === created) rfcommRetryAttempts[normalized] = 0
                }
                DiagnosticsStore.add(app, "Quick Access RFCOMM ($serviceHex): ready on …${address.takeLast(5)}")
            },
            onUnavailable = { reason ->
                val clear = synchronized(lock) {
                    val match = rfcommClients[normalized] === created
                    if (match) {
                        rfcommClients.remove(normalized)
                        rfcommAddresses.remove(normalized)
                    }
                    match
                }
                if (clear) {
                    DiagnosticsStore.add(app, "Quick Access RFCOMM ($serviceHex): unavailable for …${address.takeLast(5)} ($reason)")
                    scheduleRfcommRetry(app, device, address, normalized, reason, fromUnavailable = true)
                }
            },
            onLost = { reason ->
                val lost = synchronized(lock) {
                    val match = rfcommClients[normalized] === created
                    if (match) {
                        rfcommClients.remove(normalized)
                        rfcommAddresses.remove(normalized)
                    }
                    match
                }
                if (lost) {
                    DiagnosticsStore.add(app, "Quick Access RFCOMM ($serviceHex): link to …${address.takeLast(5)} lost ($reason)")
                    scheduleRfcommRetry(app, device, address, normalized, reason)
                }
            }
        )
        created = next
        synchronized(lock) {
            rfcommClients[normalized] = next
            rfcommAddresses[normalized] = key
        }
        if (!next.connect()) {
            synchronized(lock) {
                if (rfcommClients[normalized] === next) {
                    rfcommClients.remove(normalized)
                    rfcommAddresses.remove(normalized)
                }
            }
        }
    }

    private fun ensureBle(
        app: Context,
        device: BluetoothDevice,
        address: String,
        key: String,
        settings: DeviceSettings,
        bleServiceIds: List<Int>,
        force: Boolean
    ) {
        synchronized(lock) {
            if (bleClient != null && bleAddress == key) return
        }
        val signature = ServiceLinkCandidates.quickAccessSignature(
            doubleAction = settings.quickAccessDouble,
            doubleId = settings.quickAccessDoubleId,
            tripleAction = settings.quickAccessTriple,
            tripleId = settings.quickAccessTripleId
        )
        val bondedAddresses = runCatching {
            val manager = app.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
            manager?.adapter?.bondedDevices.orEmpty().map { ServiceLinkCandidates.normalize(it.address) }.toSet()
        }.getOrDefault(emptySet())
        if (pairingBackoff.shouldSkip(key, signature, bondedAddresses, force)) {
            DiagnosticsStore.add(
                app,
                "Quick Access BLE: skipping probe for …${address.takeLast(5)} until BLE pairing completes " +
                    "(backoff)"
            )
            stopBle(app, "BLE pairing backoff", log = false)
            return
        }
        stopBle(app, "reconnecting", log = false)
        val model = EarbudModel.fromName(settings.modelName) ?: EarbudModel.active
        val cached = synchronized(lock) { resolvedBleAddresses[key] }
        var created: ServiceLinkBleClient? = null
        val next = ServiceLinkBleClient(
            context = app,
            device = device,
            model = model,
            cachedAddress = cached,
            serviceIds = bleServiceIds,
            onQuickAccess = { serviceId -> QuickAccessActions.onServiceEvent(app, serviceId) },
            onReady = { candidate ->
                pairingBackoff.clear(key)
                cacheBleAddress(address, candidate.address)
                synchronized(lock) {
                    if (bleClient === created) bleRetryAttempt = 0
                }
                DiagnosticsStore.add(
                    app,
                    "Quick Access BLE: ready on …${candidate.address.takeLast(5)} (${candidate.source.name.lowercase()})"
                )
            },
            onCandidateFailed = { candidate ->
                if (candidate.source == BleCandidateSource.CACHED) forgetBleAddress(address, candidate.address)
            },
            onPairingRequired = { candidate ->
                pairingBackoff.record(
                    classicAddress = key,
                    signature = signature,
                    reason = "needs BLE pairing (${candidate.source.name.lowercase()} …${candidate.address.takeLast(5)})",
                    bleAddress = candidate.address,
                    wasBondedAtFailure = candidate.bondState == BleBondState.BONDED
                )
                DiagnosticsStore.add(
                    app,
                    "Quick Access BLE: needs BLE pairing for …${address.takeLast(5)} " +
                        "(target …${candidate.address.takeLast(5)}); backing off automatic probes"
                )
            },
            onUnavailable = { reason ->
                val clear = synchronized(lock) {
                    val match = bleClient === created
                    if (match) {
                        bleClient = null
                        bleAddress = null
                    }
                    match
                }
                if (clear) {
                    DiagnosticsStore.add(app, "Quick Access BLE: unavailable for …${address.takeLast(5)} ($reason)")
                }
            },
            onLost = { reason ->
                val lost = synchronized(lock) {
                    val match = bleClient === created
                    if (match) {
                        bleClient = null
                        bleAddress = null
                    }
                    match
                }
                if (lost) {
                    DiagnosticsStore.add(app, "Quick Access BLE: link to …${address.takeLast(5)} lost ($reason)")
                    scheduleBleRetry(app, device, address, reason)
                }
            }
        )
        created = next
        synchronized(lock) {
            bleClient = next
            bleAddress = key
        }
        if (!next.connect()) {
            synchronized(lock) {
                if (bleClient === next) {
                    bleClient = null
                    bleAddress = null
                }
            }
        }
    }

    internal fun rfcommRetryDelayMs(attemptsSoFar: Int, a2dpConnected: Boolean): Long? {
        if (!a2dpConnected || attemptsSoFar >= QuickAccessRfcomm.MAX_LINK_LOSS_RETRIES) return null
        return if (attemptsSoFar <= 0) QuickAccessRfcomm.FIRST_RETRY_DELAY_MS
        else QuickAccessRfcomm.MAX_RETRY_DELAY_MS
    }

    private fun scheduleRfcommRetry(
        app: Context,
        device: BluetoothDevice,
        address: String,
        serviceId: Int,
        reason: String,
        fromUnavailable: Boolean = false
    ) {
        val serviceHex = "0x%04x".format(serviceId)
        val initialDelayMs: Long
        synchronized(lock) {
            val attempt = rfcommRetryAttempts[serviceId] ?: 0
            val computed = rfcommRetryDelayMs(attempt, a2dpConnected = true)
            if (computed == null) {
                DiagnosticsStore.add(
                    app,
                    "Quick Access RFCOMM ($serviceHex): reconnect retry limit reached for …${address.takeLast(5)}"
                )
                return
            }
            if (!fromUnavailable) rfcommRetryAttempts[serviceId] = attempt + 1
            initialDelayMs = computed
        }
        synchronized(lock) {
            rfcommRetryJobs.remove(serviceId)?.cancel()
            rfcommRetryJobs[serviceId] = scope.launch {
                val delayMs = if (fromUnavailable) {
                    val connected = runCatching { A2dpConnectionHelper.isConnected(app, device) == true }.getOrDefault(false)
                    if (!connected) {
                        DiagnosticsStore.add(
                            app,
                            "Quick Access RFCOMM ($serviceHex): retry skipped; Classic Bluetooth disconnected"
                        )
                        return@launch
                    }
                    val reserved = synchronized(lock) {
                        val current = rfcommRetryAttempts[serviceId] ?: 0
                        val next = rfcommRetryDelayMs(current, connected)
                        if (next != null) rfcommRetryAttempts[serviceId] = current + 1
                        next
                    } ?: run {
                        DiagnosticsStore.add(
                            app,
                            "Quick Access RFCOMM ($serviceHex): reconnect retry limit reached for …${address.takeLast(5)}"
                        )
                        return@launch
                    }
                    reserved
                } else {
                    initialDelayMs
                }
                delay(delayMs)
                val stillClassic = runCatching { A2dpConnectionHelper.isConnected(app, device) == true }.getOrDefault(false)
                if (!stillClassic) {
                    DiagnosticsStore.add(
                        app,
                        "Quick Access RFCOMM ($serviceHex): reconnect skipped; Classic Bluetooth disconnected"
                    )
                    return@launch
                }
                val label = if (fromUnavailable) "connect failure" else "link loss"
                DiagnosticsStore.add(
                    app,
                    "Quick Access RFCOMM ($serviceHex): reconnecting to …${address.takeLast(5)} after $label ($reason)"
                )
                launchSync(app)
            }
        }
    }

    private fun scheduleBleRetry(app: Context, device: BluetoothDevice, address: String, reason: String) {
        val delayMs: Long
        synchronized(lock) {
            if (bleRetryAttempt >= ServiceLinkCandidates.MAX_LINK_LOSS_RETRIES) {
                DiagnosticsStore.add(app, "Quick Access BLE: reconnect retry limit reached for …${address.takeLast(5)}")
                return
            }
            bleRetryAttempt++
            delayMs = if (bleRetryAttempt <= 1) ServiceLinkCandidates.FIRST_RETRY_DELAY_MS
            else ServiceLinkCandidates.MAX_RETRY_DELAY_MS
        }
        synchronized(lock) {
            bleRetryJob?.cancel()
            bleRetryJob = scope.launch {
                delay(delayMs)
                val stillClassic = runCatching { A2dpConnectionHelper.isConnected(app, device) == true }.getOrDefault(false)
                if (!stillClassic) {
                    DiagnosticsStore.add(app, "Quick Access BLE: reconnect skipped; Classic Bluetooth disconnected")
                    return@launch
                }
                DiagnosticsStore.add(
                    app,
                    "Quick Access BLE: reconnecting to …${address.takeLast(5)} after link loss ($reason)"
                )
                launchSync(app)
            }
        }
    }

    private fun stopAll(app: Context, reason: String, log: Boolean) {
        stopAllRfcomm(app, reason, log)
        stopBle(app, reason, log)
    }

    private fun stopAllRfcomm(app: Context, reason: String, log: Boolean) {
        val old: List<Pair<Int, QuickAccessRfcommClient>>
        synchronized(lock) {
            old = rfcommClients.entries.map { it.key to it.value }
            rfcommClients.clear()
            rfcommAddresses.clear()
        }
        old.forEach { (serviceId, client) ->
            if (log) {
                DiagnosticsStore.add(app, "Quick Access RFCOMM (0x%04x): disconnecting ($reason)".format(serviceId))
            }
            client.close(reason)
        }
    }

    private fun stopRfcomm(app: Context, serviceId: Int, reason: String, log: Boolean) {
        val old: QuickAccessRfcommClient?
        synchronized(lock) {
            old = rfcommClients.remove(serviceId)
            rfcommAddresses.remove(serviceId)
        }
        if (old != null) {
            if (log) {
                DiagnosticsStore.add(app, "Quick Access RFCOMM (0x%04x): disconnecting ($reason)".format(serviceId))
            }
            old.close(reason)
        }
    }

    private fun stopBle(app: Context, reason: String, log: Boolean) {
        val old: ServiceLinkBleClient?
        synchronized(lock) {
            old = bleClient
            bleClient = null
            bleAddress = null
        }
        if (old != null) {
            if (log) DiagnosticsStore.add(app, "Quick Access BLE: disconnecting ($reason)")
            old.close(reason)
        }
    }
}

/** Which Quick Access slot a Service Link service ID belongs to. */
internal enum class QuickAccessSlot(val label: String) {
    DOUBLE("Double Tap"), TRIPLE("Triple Tap"), UNASSIGNED("unassigned")
}

internal data class QuickAccessDispatch(val slot: QuickAccessSlot, val action: QuickAccessAction)

/**
 * Pure routing of a `12 <cid> <qaServiceId>` event's service ID to the assigned double/triple tap
 * action. Unknown or unassigned IDs map to [QuickAccessAction.NONE].
 */
internal fun resolveQuickAccessDispatch(
    serviceId: Int,
    doubleId: Int?,
    tripleId: Int?,
    doubleAction: QuickAccessAction,
    tripleAction: QuickAccessAction
): QuickAccessDispatch = when {
    doubleId != null && serviceId == doubleId -> QuickAccessDispatch(QuickAccessSlot.DOUBLE, doubleAction)
    tripleId != null && serviceId == tripleId -> QuickAccessDispatch(QuickAccessSlot.TRIPLE, tripleAction)
    else -> QuickAccessDispatch(QuickAccessSlot.UNASSIGNED, QuickAccessAction.NONE)
}

/** Formats the spoken time announcement respecting 12-hour or 24-hour preference. */
internal fun formatAnnounceTime(hourOfDay: Int, minute: Int, is24Hour: Boolean): String {
    val safeHour = hourOfDay.coerceIn(0, 23)
    val safeMinute = minute.coerceIn(0, 59)
    return if (is24Hour) {
        "It's %02d:%02d".format(Locale.US, safeHour, safeMinute)
    } else {
        val suffix = if (safeHour < 12) "AM" else "PM"
        val hour12 = when (val h = safeHour % 12) { 0 -> 12; else -> h }
        "It's %d:%02d %s".format(Locale.US, hour12, safeMinute, suffix)
    }
}

/** Maps a Service Link button event to the action assigned to that slot and runs it. */
internal object QuickAccessActions {
    private const val BATTERY_KEY = "quick_access_battery"
    private const val TIME_KEY = "quick_access_time"
    private const val SPEAK_TO_CHAT_KEY = "quick_access_speak_to_chat"
    private const val MULTIPOINT_KEY = "quick_access_multipoint"
    private const val FIND_MY_PHONE_DURATION_MS = 8_000L

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val ringLock = Any()
    private var ringPlayer: MediaPlayer? = null
    private var ringTimeoutJob: Job? = null

    fun onServiceEvent(context: Context, serviceId: Int) {
        val app = context.applicationContext
        scope.launch {
            runCatching { handleServiceEvent(app, serviceId) }.onFailure {
                DiagnosticsStore.add(app, "Quick Access: action failed: ${it.javaClass.simpleName}: ${it.message}")
            }
        }
    }

    internal suspend fun handleServiceEvent(context: Context, serviceId: Int) {
        val settings = SettingsStore.load(context)
        val dispatch = resolveQuickAccessDispatch(
            serviceId = serviceId,
            doubleId = settings.quickAccessDoubleId,
            tripleId = settings.quickAccessTripleId,
            doubleAction = settings.quickAccessDouble,
            tripleAction = settings.quickAccessTriple
        )
        DiagnosticsStore.add(
            context,
            "Quick Access: ${dispatch.slot.label} event 0x%04x -> %s".format(
                serviceId,
                if (dispatch.action == QuickAccessAction.NONE) "no action" else dispatch.action.name
            )
        )
        if (dispatch.action != QuickAccessAction.NONE) execute(context, dispatch.slot, dispatch.action, settings)
    }

    private suspend fun execute(
        context: Context,
        slot: QuickAccessSlot,
        action: QuickAccessAction,
        settings: DeviceSettings
    ) {
        when (action) {
            QuickAccessAction.NONE -> Unit
            QuickAccessAction.ANNOUNCE_BATTERY -> announceBattery(context)
            QuickAccessAction.TOGGLE_CONNECTION_PRIORITY -> togglePriority(context)
            QuickAccessAction.SWITCH_TO_LE_AUDIO -> switchToLeAudio(context)
            QuickAccessAction.CYCLE_NOISE_CONTROL -> cycleNoiseControl(context)
            QuickAccessAction.ANNOUNCE_TIME -> announceTime(context)
            QuickAccessAction.TOGGLE_SPEAK_TO_CHAT -> toggleSpeakToChat(context, settings)
            QuickAccessAction.TOGGLE_MULTIPOINT -> toggleMultipoint(context, settings)
            QuickAccessAction.FIND_MY_PHONE -> toggleFindMyPhone(context)
            QuickAccessAction.LAUNCH_APP -> launchApp(context, slot, settings)
        }
    }

    private fun announceBattery(context: Context) {
        val settings = SettingsStore.load(context)
        val model = EarbudModel.fromName(settings.modelName) ?: EarbudModel.active
        val state = BatteryStore.load(context)
        val text = if (model.headphones) {
            state.left?.let { "Battery $it percent" } ?: "Battery level unknown"
        } else {
            val parts = listOfNotNull(
                state.left?.let { "Left $it percent" },
                state.right?.let { "Right $it percent" },
                state.case?.let { "Case $it percent" }
            )
            parts.joinToString(", ").ifEmpty { "Battery level unknown" }
        }
        SpokenNotificationSpeaker.enqueue(context, BATTERY_KEY, text, isTest = true)
        DiagnosticsStore.add(context, "Quick Access: announced battery ($text)")
    }

    private suspend fun togglePriority(context: Context) {
        val settings = SettingsStore.load(context)
        val current = settings.priority ?: ConnectionPriority.SOUND_QUALITY
        val next = if (current == ConnectionPriority.STABLE_CONNECTION) ConnectionPriority.SOUND_QUALITY
        else ConnectionPriority.STABLE_CONNECTION
        val result = RefreshCoordinator.awaitSession(context, "Quick Access: Connection Priority") { session ->
            val updated = SonyFeatures.setPriority(session, settings, next)
            SettingsStore.save(context, updated)
            updated.priority ?: next
        }
        DiagnosticsStore.add(
            context,
            "Quick Access: connection priority -> " +
                (result.getOrNull()?.short ?: result.exceptionOrNull()?.message ?: "failed")
        )
    }

    private suspend fun switchToLeAudio(context: Context) {
        val settings = SettingsStore.load(context)
        val model = EarbudModel.fromName(settings.modelName) ?: EarbudModel.active
        if (!model.supportsLeAudio) {
            DiagnosticsStore.add(context, "Quick Access: ${model.displayName} doesn't support LE Audio")
            return
        }
        SonyControlSessionManager.setClassicOnly(context, false)
        val result = RefreshCoordinator.awaitSession(context, "Quick Access: LE Audio") { session ->
            SonyControlSessionManager.noteSwitch(context)
            val addresses = SonyFeatures.leAddresses(session)
            if (addresses.isNotEmpty()) EarbudAddresses.save(context, addresses)
            SonyFeatures.setLeAudio(session, settings, on = true, phoneSupportsLe = LeAudio.phoneSupports(context))
        }
        DiagnosticsStore.add(
            context,
            "Quick Access: switch to LE Audio " + if (result.getOrDefault(false)) "requested" else "not taken"
        )
    }

    private suspend fun cycleNoiseControl(context: Context) {
        val settings = SettingsStore.load(context)
        val model = EarbudModel.fromName(settings.modelName, includeBeta = true) ?: EarbudModel.current(context)
        if (!model.hasNoiseControl || !settings.has(Feature.NOISE_CONTROL)) {
            DiagnosticsStore.add(context, "Quick Access: noise control not supported on this device")
            return
        }
        val state = BatteryStore.load(context)
        val fallback = if (model.hasAnc) ListeningMode.NOISE_CANCELLING else ListeningMode.AMBIENT
        val current = state.listeningMode ?: RefreshCoordinator.awaitSession(context, "Quick Access: Noise Control") { session ->
            session.readMode()?.mode
        }.getOrNull() ?: fallback
        val next = if (model.hasAnc) {
            when (current) {
                ListeningMode.NOISE_CANCELLING -> ListeningMode.AMBIENT
                ListeningMode.AMBIENT -> ListeningMode.OFF
                ListeningMode.OFF -> ListeningMode.NOISE_CANCELLING
            }
        } else {
            if (current == ListeningMode.AMBIENT) ListeningMode.OFF else ListeningMode.AMBIENT
        }
        val updated = RefreshCoordinator.setListeningMode(context, next, state.ambientLevel, state.focusOnVoice)
        DiagnosticsStore.add(context, "Quick Access: noise control -> ${next.label} (${updated.status})")
    }

    private fun announceTime(context: Context) {
        val cal = Calendar.getInstance()
        val is24Hour = DateFormat.is24HourFormat(context)
        val text = formatAnnounceTime(cal.get(Calendar.HOUR_OF_DAY), cal.get(Calendar.MINUTE), is24Hour)
        SpokenNotificationSpeaker.enqueue(context, TIME_KEY, text, isTest = true)
        DiagnosticsStore.add(context, "Quick Access: announced time ($text)")
    }

    private suspend fun toggleSpeakToChat(context: Context, settings: DeviceSettings) {
        if (!settings.has(Feature.SPEAK_TO_CHAT)) {
            DiagnosticsStore.add(context, "Quick Access: Speak-to-Chat not supported on this device")
            return
        }
        val current = settings.speakToChat ?: false
        val next = !current
        val result = RefreshCoordinator.awaitSession(context, "Quick Access: Speak-to-Chat") { session ->
            val latest = SettingsStore.load(context)
            val updated = SonyFeatures.setSpeakToChat(session, latest, next)
            SettingsStore.save(context, updated)
            updated.speakToChat ?: next
        }
        val finalOn = result.getOrNull()
        if (finalOn != null) {
            if (finalOn != next) {
                SpokenNotificationSpeaker.enqueue(context, SPEAK_TO_CHAT_KEY, "Couldn't change Speak-to-Chat", isTest = true)
                DiagnosticsStore.add(
                    context,
                    "Quick Access: Speak-to-Chat stayed ${if (finalOn) "on" else "off"} (earbuds refused ${if (next) "on" else "off"})"
                )
            } else {
                val text = if (finalOn) "Speak-to-Chat on" else "Speak-to-Chat off"
                SpokenNotificationSpeaker.enqueue(context, SPEAK_TO_CHAT_KEY, text, isTest = true)
                DiagnosticsStore.add(context, "Quick Access: Speak-to-Chat -> ${if (finalOn) "on" else "off"}")
            }
        } else {
            DiagnosticsStore.add(
                context,
                "Quick Access: Speak-to-Chat toggle failed (${result.exceptionOrNull()?.message ?: "unknown"})"
            )
        }
    }

    private suspend fun toggleMultipoint(context: Context, settings: DeviceSettings) {
        val multipoint = settings.general?.firstOrNull { it.key == "MULTIPOINT_SETTING" }
        if (multipoint == null) {
            DiagnosticsStore.add(context, "Quick Access: Multipoint not supported on this device")
            return
        }
        val next = !(multipoint.on ?: false)
        val result = RefreshCoordinator.awaitSession(context, "Quick Access: Multipoint") { session ->
            val latest = SettingsStore.load(context)
            val updated = SonyFeatures.setGeneral(session, latest, multipoint.slot, next)
            SettingsStore.save(context, updated)
            updated.general?.firstOrNull { it.slot == multipoint.slot }?.on ?: next
        }
        val finalOn = result.getOrNull()
        if (finalOn != null) {
            if (finalOn != next) {
                val model = EarbudModel.fromName(settings.modelName) ?: EarbudModel.active
                val msg = if (model.headphones) "Couldn't change Multipoint"
                else "Take both earbuds out to change Multipoint"
                SpokenNotificationSpeaker.enqueue(context, MULTIPOINT_KEY, msg, isTest = true)
                DiagnosticsStore.add(
                    context,
                    "Quick Access: Multipoint stayed ${if (finalOn) "on" else "off"} (earbuds refused ${if (next) "on" else "off"})"
                )
            } else {
                val text = if (finalOn) "Multipoint on" else "Multipoint off"
                SpokenNotificationSpeaker.enqueue(context, MULTIPOINT_KEY, text, isTest = true)
                DiagnosticsStore.add(context, "Quick Access: Multipoint -> ${if (finalOn) "on" else "off"}")
            }
        } else {
            DiagnosticsStore.add(
                context,
                "Quick Access: Multipoint toggle failed (${result.exceptionOrNull()?.message ?: "unknown"})"
            )
        }
    }

    private fun toggleFindMyPhone(context: Context) {
        val stopped = synchronized(ringLock) {
            val current = ringPlayer
            if (current != null) {
                ringPlayer = null
                ringTimeoutJob?.cancel()
                ringTimeoutJob = null
                runCatching { if (current.isPlaying) current.stop() }
                runCatching { current.release() }
                true
            } else {
                false
            }
        }
        if (stopped) {
            DiagnosticsStore.add(context, "Quick Access: Find My Phone stopped")
            return
        }
        val uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
            ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)
        if (uri == null) {
            DiagnosticsStore.add(context, "Quick Access: Find My Phone failed (no alarm or ringtone URI)")
            return
        }
        val player = MediaPlayer()
        player.setOnErrorListener { mp, what, extra ->
            val handled = synchronized(ringLock) {
                if (ringPlayer === mp) {
                    ringPlayer = null
                    ringTimeoutJob?.cancel()
                    ringTimeoutJob = null
                    runCatching { if (mp.isPlaying) mp.stop() }
                    runCatching { mp.release() }
                    true
                } else {
                    false
                }
            }
            if (handled) {
                DiagnosticsStore.add(context, "Quick Access: Find My Phone error ($what/$extra)")
            }
            true
        }
        val started = runCatching {
            player.setAudioAttributes(
                AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build()
            )
            player.setDataSource(context, uri)
            player.isLooping = true
            player.prepare()
            player.start()
        }
        if (started.isFailure) {
            runCatching { player.release() }
            val error = started.exceptionOrNull()
            DiagnosticsStore.add(
                context,
                "Quick Access: Find My Phone failed (${error?.javaClass?.simpleName}: ${error?.message})"
            )
            return
        }
        synchronized(ringLock) {
            ringPlayer?.let { old ->
                runCatching { if (old.isPlaying) old.stop() }
                runCatching { old.release() }
            }
            ringTimeoutJob?.cancel()
            ringPlayer = player
            ringTimeoutJob = scope.launch {
                delay(FIND_MY_PHONE_DURATION_MS)
                val stoppedByTimeout = synchronized(ringLock) {
                    if (ringPlayer === player) {
                        ringPlayer = null
                        ringTimeoutJob = null
                        runCatching { if (player.isPlaying) player.stop() }
                        runCatching { player.release() }
                        true
                    } else {
                        false
                    }
                }
                if (stoppedByTimeout) {
                    DiagnosticsStore.add(context, "Quick Access: Find My Phone finished")
                }
            }
        }
        DiagnosticsStore.add(context, "Quick Access: Find My Phone ringing")
    }

    private fun launchApp(context: Context, slot: QuickAccessSlot, settings: DeviceSettings) {
        val pkg = when (slot) {
            QuickAccessSlot.DOUBLE -> settings.quickAccessDoubleApp
            QuickAccessSlot.TRIPLE -> settings.quickAccessTripleApp
            QuickAccessSlot.UNASSIGNED -> null
        }?.takeIf { it.isNotBlank() }
        if (pkg == null) {
            DiagnosticsStore.add(context, "Quick Access: no app configured for ${slot.label}")
            return
        }
        val intent = context.packageManager.getLaunchIntentForPackage(pkg)
            ?.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        if (intent == null) {
            DiagnosticsStore.add(context, "Quick Access: couldn't launch $pkg (no launch intent)")
            return
        }
        runCatching { context.startActivity(intent) }
            .onSuccess { DiagnosticsStore.add(context, "Quick Access: launched app $pkg") }
            .onFailure {
                DiagnosticsStore.add(
                    context,
                    "Quick Access: failed to launch $pkg (${it.javaClass.simpleName}: ${it.message})"
                )
            }
    }
}
