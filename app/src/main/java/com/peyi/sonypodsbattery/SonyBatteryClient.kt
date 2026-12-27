package com.peyi.sonypodsbattery

import android.annotation.SuppressLint
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothSocket
import android.content.Context
import java.io.EOFException
import java.io.IOException
import java.util.UUID
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import java.util.concurrent.TimeoutException

enum class ListeningMode(val label: String) {
    NOISE_CANCELLING("Noise Cancelling"),
    AMBIENT("Ambient Sound"),
    OFF("Off");

    companion object {
        fun fromStored(value: String?): ListeningMode? = entries.firstOrNull { it.name == value }
    }
}

/** The earbuds' confirmation alert (99 ...) and the app's answer to it (98 ...). */
private const val ALERT_NOTIFY = 0x99.toByte()
private const val ALERT_ANSWER = 0x98.toByte()

/** Which inquired type these earbuds answer noise control questions on, once known. */
@Volatile private var noiseType: Byte? = null

/**
 * v1 headphones (the WH-1000XM4): Wind Noise Reduction takes the place of noise cancelling. The
 * last choice seen or made, so choosing Noise Cancelling again keeps it.
 */
@Volatile private var v1Wind: Boolean? = null

class SonyControlChannelUnavailableException(cause: Throwable?) :
    IOException("Sony control channel unavailable", cause)

enum class SonySessionState {
    DISCONNECTED,
    CONNECTING,
    CONNECTED,
    RECONNECT_WAIT
}

internal val RFCOMM_UUID_V2: UUID = UUID.fromString("956c7b26-d49a-4ba8-b03f-b17d393cb6e2")
internal val RFCOMM_UUID_V1: UUID = UUID.fromString("96cc203e-5068-46ad-b32d-e316f5e069ba")

/** Models that only speak MDR v1 (no v2 SDP record), so their RFCOMM UUID should be tried first. */
internal val RFCOMM_V1_ONLY_MODELS: Set<EarbudModel> = setOf(
    EarbudModel.WH_1000XM4,
    EarbudModel.WH_H910N,
    EarbudModel.WI_1000XM2,
)

/** A "Connection timed out" that took at least this long is a real hang, not Android's instant SDP rejection. */
internal const val RFCOMM_SLOW_TIMEOUT_MS = 1500L

/**
 * Orders the RFCOMM UUID/security attempts. Cached SDP UUIDs (or a known v1-only model) put v1
 * first; otherwise v2 and v1 security modes are interleaved so neither protocol is starved.
 * When both protocols are unknown the order is (v2 insecure), (v1 insecure), (v2 secure), (v1 secure).
 */
internal fun buildRfcommAttemptOrder(
    cachedUuids: Collection<UUID>? = null,
    targetModel: EarbudModel? = null,
    lastGood: Pair<UUID, Boolean>? = null,
): List<Pair<UUID, Boolean>> {
    val preferV1 = targetModel in RFCOMM_V1_ONLY_MODELS ||
        (cachedUuids != null && RFCOMM_UUID_V1 in cachedUuids && RFCOMM_UUID_V2 !in cachedUuids)
    val first = if (preferV1) RFCOMM_UUID_V1 else RFCOMM_UUID_V2
    val second = if (preferV1) RFCOMM_UUID_V2 else RFCOMM_UUID_V1
    // Pair.second is "insecure": true = createInsecureRfcommSocketToServiceRecord.
    val attempts = listOf(first to true, second to true, first to false, second to false)
    val promoteLastGood = lastGood != null &&
        lastGood in attempts &&
        (!preferV1 || lastGood.first == RFCOMM_UUID_V1)
    return if (promoteLastGood) listOf(lastGood!!) + attempts.filter { it != lastGood } else attempts
}

/**
 * Android 17 rejects an unsupported SDP UUID with "Connection timed out" in ~50 ms. Only a real
 * hang counts toward the two-timeout abort, and only after both UUIDs have been attempted once.
 */
internal fun isSlowRfcommTimeout(error: Throwable, attemptElapsedMs: Long): Boolean {
    if (error is TimeoutException) return true
    val message = error.message ?: ""
    return message.contains("timed out", ignoreCase = true) && attemptElapsedMs >= RFCOMM_SLOW_TIMEOUT_MS
}

internal fun shouldAbortRfcommLoop(slowTimeouts: Int, triedUuids: Set<UUID>): Boolean =
    slowTimeouts >= 2 && RFCOMM_UUID_V2 in triedUuids && RFCOMM_UUID_V1 in triedUuids

object SonyControlSessionManager {
    private val UUID_V2: UUID = RFCOMM_UUID_V2
    private val UUID_V1: UUID = RFCOMM_UUID_V1

    private var state = SonySessionState.DISCONNECTED
    private var activeAddress: String? = null
    /** The LE earbud the control channel is open on, in LE Audio mode. */
    @Volatile private var activeLeAddress: String? = null
    private var activeSocket: SonyLink? = null
    private var connectingSocket: SonyLink? = null
    private var activeSession: SonyBatteryClient.SonySession? = null
    private const val IDLE_DROP_MS = 90_000L
    private var connectionGeneration = 0L
    private val lastGoodByAddress = java.util.concurrent.ConcurrentHashMap<String, Pair<java.util.UUID, Boolean>>()

    @Synchronized
    fun currentState(): SonySessionState = state

    @SuppressLint("MissingPermission")
    /** One command at a time on the link, so live checks never interleave with other requests. */
    private val io = java.util.concurrent.locks.ReentrantLock()

    internal fun <T> withSession(
        context: Context,
        device: BluetoothDevice,
        action: (SonyBatteryClient.SonySession) -> T
    ): T {
        io.lock()
        try {
            val session = getOrOpen(context, device)
            return try {
                action(session)
            } catch (error: SonyControlChannelUnavailableException) {
                throw error
            } catch (refused: EarbudsUnavailableException) {
                // The earbuds answered, they just said no: the link is fine, so keep it and don't retry.
                throw refused
            } catch (error: Exception) {
                close(context, "I/O failure: ${error.message ?: error.javaClass.simpleName}")
                throw SonyControlChannelUnavailableException(error)
            }
        } finally {
            io.unlock()
        }
    }

    /**
     * Like [withSession], then runs the same action on the other earbud in LE Audio mode. Over LE
     * each earbud has its own control channel and keeps its own settings (a change sent to the
     * right earbud never reaches the left), so Sony's app writes to both. Classic needs nothing:
     * the earbuds share settings between themselves. The other earbud failing isn't fatal.
     */
    internal fun <T> withBothEarbuds(
        context: Context,
        device: BluetoothDevice,
        action: (SonyBatteryClient.SonySession) -> T
    ): T {
        io.lock()
        try {
            val result = withSession(context, device, action)
            onOtherEarbud(context) { action(it) }
            return result
        } finally {
            io.unlock()
        }
    }

    /**
     * The earbuds' own connection setting as last seen: true = Classic only. While they're set to
     * Classic, SunPods never opens its LE control channel. Holding that link open after a switch
     * kept the right earbud on LE Audio indefinitely, because it waits for the phone to let go.
     */
    fun setClassicOnly(context: Context, classicOnly: Boolean, deviceId: String? = null) {
        context.getSharedPreferences("sunpods_connection", Context.MODE_PRIVATE)
            .edit().putBoolean(SavedDevices.classicOnlyKey(context, deviceId), classicOnly).apply()
    }

    fun classicOnlyKnown(context: Context, deviceId: String? = null): Boolean =
        context.getSharedPreferences("sunpods_connection", Context.MODE_PRIVATE)
            .contains(SavedDevices.classicOnlyKey(context, deviceId))

    fun classicOnly(context: Context, deviceId: String? = null): Boolean {
        val p = context.getSharedPreferences("sunpods_connection", Context.MODE_PRIVATE)
        val key = SavedDevices.classicOnlyKey(context, deviceId)
        if (p.contains(key)) return p.getBoolean(key, false)
        // Installs from before this flag: fall back to the last reading of the earbuds' setting.
        return SettingsStore.load(context, deviceId).leOn == false
    }

    /** A switch between Classic and LE Audio just started; the links are expected to be in flux. */
    fun noteSwitch(context: Context) {
        context.getSharedPreferences("sunpods_connection", Context.MODE_PRIVATE).edit().putLong("switch_at", System.currentTimeMillis()).apply()
    }

    fun switchedRecently(context: Context, withinMs: Long = 90_000): Boolean =
        System.currentTimeMillis() - context.getSharedPreferences("sunpods_connection", Context.MODE_PRIVATE).getLong("switch_at", 0) < withinMs

    /** The earbuds' Classic link dropping; a run of these with no audio means a broken pairing. */
    fun noteAclDrop(context: Context) {
        context.getSharedPreferences("sunpods_connection", Context.MODE_PRIVATE).edit().putLong("acl_drop_at", System.currentTimeMillis()).apply()
    }

    fun aclDroppedRecently(context: Context, withinMs: Long = 60_000): Boolean =
        System.currentTimeMillis() - context.getSharedPreferences("sunpods_connection", Context.MODE_PRIVATE).getLong("acl_drop_at", 0) < withinMs

    /** Drops the LE control channel so the earbuds can leave LE Audio, after a switch to Classic. */
    fun releaseLe(context: Context) {
        setClassicOnly(context, true)
        io.lock()
        try {
            if (activeSocket is GattLink || connectingSocket is GattLink) close(context, "earbuds switched to Classic")
        } finally {
            io.unlock()
        }
    }

    /** Runs [action] on a short-lived control channel to the other LE earbud, if there is one. */
    @SuppressLint("MissingPermission")
    internal fun <T> onOtherEarbud(context: Context, action: (SonyBatteryClient.SonySession) -> T): T? {
        if (activeSocket !is GattLink) return null
        val main = activeLeAddress ?: run { DiagnosticsStore.add(context, "Other earbud: skipped, no LE address for this session"); return null }
        val connected = LeAudio.connectedEarbuds(context)
        val other = connected.firstOrNull { !it.address.equals(main, true) } ?: run {
            DiagnosticsStore.add(context, "Other earbud: skipped, session on $main, LE earbuds ${connected.map { it.address }}")
            return null
        }
        io.lock()
        var link: SonyLink? = null
        return try {
            link = GattLink.open(context, other) { }
            val session = SonyBatteryClient.SonySession(link)
            session.initialize()
            action(session).also { DiagnosticsStore.add(context, "Other earbud (${other.address}): done") }
        } catch (error: Exception) {
            DiagnosticsStore.add(context, "Other earbud (${other.address}) didn't take the change: ${error.message ?: error.javaClass.simpleName}")
            null
        } finally {
            runCatching { link?.close() }
            io.unlock()
        }
    }

    /**
     * Like [withSession], but returns null if another command is still using the link after
     * [waitMs] (at once by default).
     */
    internal fun <T> withSessionIfFree(
        context: Context,
        device: BluetoothDevice,
        waitMs: Long = 0,
        action: (SonyBatteryClient.SonySession) -> T
    ): T? {
        if (!(if (waitMs > 0) io.tryLock(waitMs, java.util.concurrent.TimeUnit.MILLISECONDS) else io.tryLock())) return null
        try {
            return withSession(context, device, action)
        } finally {
            io.unlock()
        }
    }

    @SuppressLint("MissingPermission")
    fun ensureConnected(context: Context, device: BluetoothDevice) {
        getOrOpen(context, device)
    }

    fun enterReconnectWait(context: Context) {
        updateState(context, SonySessionState.RECONNECT_WAIT)
    }

    fun prepareManualReconnect(context: Context) {
        if (currentState() == SonySessionState.RECONNECT_WAIT) {
            close(context, "manual reconnect requested")
        }
    }

    fun prepareA2dpReconnect(context: Context) {
        if (currentState() == SonySessionState.RECONNECT_WAIT) {
            close(context, "A2DP connected")
        }
    }

    fun closeForA2dpDisconnect(context: Context) {
        close(context, "A2DP disconnect")
    }

    fun closeForReset(context: Context, reason: String) = close(context, reason)

    fun closeForCommandRetry(context: Context) {
        close(context, "stale session command retry")
    }

    fun closeForServiceStop(context: Context) {
        if (currentState() != SonySessionState.RECONNECT_WAIT) {
            close(context, "polling service stopped")
        } else {
            closeSocketOnly()
        }
    }

    @SuppressLint("MissingPermission")
    private fun getOrOpen(context: Context, device: BluetoothDevice): SonyBatteryClient.SonySession {
        ProtocolCapture.attach(context)
        val address = device.address
        val idle = synchronized(this) {
            val session = activeSession
            if (state == SonySessionState.CONNECTED && activeAddress == address && session != null) {
                if (System.currentTimeMillis() - session.lastHeard < IDLE_DROP_MS) return session
                // The LE channel reports a drop straight away, so a quiet one is still good: reuse it
                // instead of closing and reopening it at every check. If it has gone stale after
                // all, the command fails and the caller's retry opens a fresh one.
                if (activeSocket is GattLink && activeSocket?.isConnected == true) return session
                true
            } else false
        }
        // An idle link is usually already gone on the earbuds' side; reopening (~0.3 s) beats
        // waiting 3 s for a reply that never comes.
        if (idle) close(context, "idle over ${IDLE_DROP_MS / 1000} s, reopening")

        val generation = synchronized(this) {
            closeSocketOnly()
            connectionGeneration += 1L
            updateStateLocked(context, SonySessionState.CONNECTING)
            connectionGeneration
        }
        var lastError: Exception? = null
        // Debug builds can run against simulated earbuds (SimMode).
        SimMode.link(context)?.let { link ->
            val session = SonyBatteryClient.SonySession(link)
            session.initialize()
            synchronized(this) {
                connectingSocket = null
                activeSocket = link
                activeAddress = address
                activeSession = session
                updateStateLocked(context, SonySessionState.CONNECTED)
            }
            DiagnosticsStore.add(context, "Simulated earbuds session opened")
            return session
        }
        val targetModel = runCatching { EarbudModel.fromName(device.name) }.getOrNull()
            ?: SavedDevices.findMatching(context, address, null)?.model
        // In LE Audio mode there's no Classic link to open; go straight to the LE control channel.
        if (targetModel?.supportsLeAudio != false && LeAudio.anyConnected(context)) {
            if (classicOnly(context)) {
                // Set to Classic but the phone is still on LE: stay off the LE link so it can drop.
                synchronized(this) { if (connectionGeneration == generation) updateStateLocked(context, SonySessionState.DISCONNECTED) }
                throw SonyControlChannelUnavailableException(IOException("Earbuds are leaving LE Audio"))
            }
            openGatt(context, device, generation, targetModel)?.let { return it }
        }
        val cachedUuids = runCatching { device.uuids?.map { it.uuid } }.getOrNull()
        val attempts = buildRfcommAttemptOrder(cachedUuids, targetModel, lastGoodByAddress[address])
        var timeouts = 0
        val triedUuids = mutableSetOf<UUID>()
        for ((uuid, insecure) in attempts) {
            // Two real slow timeouts, after both protocols have had a turn, mean the earbuds aren't
            // answering at this address at all; stop instead of making the user wait another 10 s.
            if (shouldAbortRfcommLoop(timeouts, triedUuids)) break
            triedUuids += uuid
            var socket: SonyLink? = null
            val attemptStartMs = System.currentTimeMillis()
            try {
                val raw = if (insecure) device.createInsecureRfcommSocketToServiceRecord(uuid)
                else device.createRfcommSocketToServiceRecord(uuid)
                socket = RfcommLink(raw)
                synchronized(this) {
                    connectingSocket = socket
                }
                connectWithTimeout(raw)
                val session = SonyBatteryClient.SonySession(socket)
                session.initialize()
                synchronized(this) {
                    if (connectionGeneration != generation || state != SonySessionState.CONNECTING) {
                        throw IOException("Sony session connection was cancelled")
                    }
                    connectingSocket = null
                    activeSocket = socket
                    activeAddress = address
                    activeSession = session
                    lastGoodByAddress[address] = uuid to insecure
                    updateStateLocked(context, SonySessionState.CONNECTED)
                }
                DiagnosticsStore.add(
                    context,
                    "RFCOMM session opened using protocol ${if (uuid == UUID_V2) "v2" else "v1"}"
                )
                return session
            } catch (error: Exception) {
                val attemptElapsedMs = System.currentTimeMillis() - attemptStartMs
                lastError = error
                if (isSlowRfcommTimeout(error, attemptElapsedMs)) timeouts++
                DiagnosticsStore.add(
                    context,
                    "RFCOMM session failure (${if (uuid == UUID_V2) "v2" else "v1"}, ${if (insecure) "insecure" else "secure"}, …${address.takeLast(5)}, ${attemptElapsedMs}ms): " +
                        (error.message ?: error.javaClass.simpleName)
                )
            } finally {
                synchronized(this) {
                    if (connectingSocket === socket) connectingSocket = null
                }
                val socketIsActive = synchronized(this) { activeSocket === socket }
                if (!socketIsActive) {
                    try { socket?.close() } catch (_: Exception) {}
                }
            }
        }
        synchronized(this) {
            if (connectionGeneration == generation) {
                activeAddress = null
                activeSocket = null
                activeSession = null
                updateStateLocked(context, SonySessionState.DISCONNECTED)
            }
        }
        throw SonyControlChannelUnavailableException(lastError)
    }

    /** Tries the LE control channel on matching connected LE devices for this pair, then the paired device. */
    @SuppressLint("MissingPermission")
    private fun openGatt(
        context: Context,
        device: BluetoothDevice,
        generation: Long,
        targetModel: EarbudModel?
    ): SonyBatteryClient.SonySession? {
        val leMatched = LeAudio.connectedEarbuds(context).filter { le ->
            le.address == device.address ||
                (targetModel != null && runCatching { targetModel.matches(le.name) }.getOrDefault(false))
        }
        val candidates = (leMatched + device).distinctBy { it.address }
        for (candidate in candidates) {
            var link: SonyLink? = null
            try {
                link = GattLink.open(context, candidate) { DiagnosticsStore.add(context, it) }
                synchronized(this) { connectingSocket = link }
                val session = SonyBatteryClient.SonySession(link)
                session.initialize()
                synchronized(this) {
                    if (connectionGeneration != generation || state != SonySessionState.CONNECTING) throw IOException("cancelled")
                    connectingSocket = null
                    activeSocket = link
                    activeAddress = device.address
                    activeLeAddress = candidate.address
                    activeSession = session
                    updateStateLocked(context, SonySessionState.CONNECTED)
                }
                DiagnosticsStore.add(context, "LE session opened on ${candidate.address}")
                return session
            } catch (error: Exception) {
                DiagnosticsStore.add(context, "LE session failure on ${candidate.address}: ${error.message ?: error.javaClass.simpleName}")
                synchronized(this) { if (connectingSocket === link) connectingSocket = null }
                runCatching { link?.close() }
            }
        }
        return null
    }

    @Synchronized
    private fun closeSocketOnly() {
        val socket = activeSocket ?: connectingSocket
        activeSocket = null
        connectingSocket = null
        activeAddress = null
        activeSession = null
        try { socket?.close() } catch (_: Exception) {}
    }

    private fun close(context: Context, reason: String) {
        synchronized(this) {
            connectionGeneration += 1L
            closeSocketOnly()
            updateStateLocked(context, SonySessionState.DISCONNECTED)
        }
        DiagnosticsStore.add(context, "RFCOMM session closed: $reason")
    }

    private fun updateState(context: Context, nextState: SonySessionState) {
        synchronized(this) {
            updateStateLocked(context, nextState)
        }
    }

    private fun updateStateLocked(context: Context, nextState: SonySessionState) {
        if (state == nextState) return
        state = nextState
        DiagnosticsStore.add(context, "RFCOMM session state changed: $nextState")
    }

    private fun connectWithTimeout(socket: BluetoothSocket) {
        val executor = Executors.newSingleThreadExecutor()
        val future = executor.submit { socket.connect() }
        try {
            future.get(7, TimeUnit.SECONDS)
        } catch (error: Exception) {
            try { socket.close() } catch (_: Exception) {}
            future.cancel(true)
            throw IOException("Connection timed out", error)
        } finally {
            executor.shutdownNow()
        }
    }
}

class SonyBatteryClient(private val context: Context) {
    companion object {
        /** The earbuds whose name last set the model. */
        @Volatile private var notedAddress: String? = null
        @Volatile private var lastPick: String? = null
        @Volatile private var lastPickAt = 0L

        fun clearPickCache() {
            notedAddress = null
            lastPick = null
            lastPickAt = 0L
        }

        fun isTargetModel(name: String): Boolean = EarbudModel.isSupported(name)

        /** A paired entry of supported earbuds; false when Android won't give its name. */
        @SuppressLint("MissingPermission")
        fun isSupportedEntry(device: BluetoothDevice): Boolean = runCatching { EarbudModel.isSupported(device.name) }.getOrDefault(false)

        /**
         * Everything a refresh asks the earbuds, in order: battery, mode, then quiet hours and the
         * codec (the steps that need a Context are passed in, so tests can run the same sequence).
         */
        internal fun refreshOn(s: SonySession, quietHours: (SonySession) -> Unit, codec: (SonySession) -> Unit): Result {
            val result = s.readBattery()
            val mode = runCatching { s.readMode() }.getOrNull()
            runCatching { quietHours(s) }
            runCatching { codec(s) }
            return result.copy(mode = mode)
        }
    }

    data class Result(
        val left: Int?, val right: Int?, val case: Int?,
        val leftCharging: Boolean, val rightCharging: Boolean, val caseCharging: Boolean,
        /** The earbuds' own bytes, for diagnostics. */
        val raw: String = "",
        /** The listening mode the earbuds say they're in, or null if they didn't answer. */
        val mode: ModeReport? = null
    )

    /**
     * Noise control as the earbuds report it (reply 0x67 or notification 0x69). Type 0x17 (the
     * WF-1000XM5): [c 17 vcs on mode focus level]. Type 0x15 (the WF-1000XM4) has one more byte, the
     * noise cancelling variant, before focus: 02 dual (wind reduction off), 03 or 05 automatic wind
     * noise reduction (the app writes 03, the earbuds report 05). Type 0x19 (the WH-1000XM6) is type
     * 0x17 plus two bytes, Auto Ambient Sound: [c 19 vcs on mode focus level naOn naSens].
     */
    data class ModeReport(
        val mode: ListeningMode, val focusOnVoice: Boolean, val ambientLevel: Int, val raw: String,
        /** Type 0x15 only: the noise cancelling variant byte, sent back unchanged with every change. */
        val ncValue: Int? = null,
        /** Type 0x19 only: Auto Ambient Sound (00 off, 01 on) and its sensitivity, sent back with every change. */
        val naOn: Int? = null,
        val naSens: Int? = null,
        /** v1 headphones, in noise cancelling: true when Wind Noise Reduction is on in its place. */
        val wind: Boolean? = null,
        /** False when the level and focus are placeholders (v1 headphones report them only in Ambient Sound). */
        val ambientReported: Boolean = true
    ) {
        /** Wind noise reduction, on earbuds or headphones that have it; null otherwise. */
        val windAuto: Boolean? get() = wind ?: ncValue?.let { it == NC_WIND_AUTO || it == NC_WIND_AUTO_REPORTED }

        /** Auto Ambient Sound, on headphones that have it; null otherwise. */
        val autoAmbient: Boolean? get() = naOn?.let { it == 0x01 }

        companion object {
            const val NC_DUAL = 0x02
            const val NC_WIND_AUTO = 0x03
            const val NC_WIND_AUTO_REPORTED = 0x05

            /**
             * MDR v1, NCASM type 02 (the WH-1000XM4), reply 0x67 or notification 0x69:
             * [c 02 effect ncType ncValue asmType asmId asmValue]. effect 00 = all off; ncValue 02 noise
             * cancelling, 01 Wind Noise Reduction, 00 Ambient Sound; asmId 01 = Focus on Voice.
             */
            fun parseV1(p: ByteArray): ModeReport? {
                if (p.size < 8 || (p[0] != 0x67.toByte() && p[0] != 0x69.toByte()) || p[1] != 0x02.toByte()) return null
                val nc = p[4].toInt() and 0xff
                val mode = when {
                    p[2].toInt() == 0 -> ListeningMode.OFF
                    nc == 0x02 || nc == 0x01 -> ListeningMode.NOISE_CANCELLING
                    nc == 0x00 -> ListeningMode.AMBIENT
                    else -> return null
                }
                val level = p[7].toInt() and 0xff
                return ModeReport(
                    mode, p[6].toInt() == 1, level.coerceIn(1, 20),
                    p.joinToString(" ") { "%02x".format(it.toInt() and 0xff) },
                    wind = if (mode == ListeningMode.NOISE_CANCELLING) nc == 0x01 else null,
                    ambientReported = mode == ListeningMode.AMBIENT && level in 1..20
                )
            }

            fun parse(p: ByteArray): ModeReport? {
                if (p.size < 6 || (p[0] != 0x67.toByte() && p[0] != 0x69.toByte())) return null
                val raw = p.joinToString(" ") { "%02x".format(it.toInt() and 0xff) }
                return when (p[1].toInt() and 0xff) {
                    // Ambient-only seamless (FT 0x67, e.g. WF-C510 if firmware uses ASM_SEAMLESS): [cmd 22 vcs on asmMode level]
                    0x22 -> {
                        val mode = if (p[3].toInt() == 0) ListeningMode.OFF else ListeningMode.AMBIENT
                        ModeReport(mode, p[4].toInt() == 1, (p[5].toInt() and 0xff).coerceIn(1, 20), raw)
                    }
                    // Ambient-only on/off (FT 0x66): [cmd 21 vcs on asmMode asmOn]
                    0x21 -> {
                        val mode = if (p[3].toInt() == 0 || p[5].toInt() == 0) ListeningMode.OFF else ListeningMode.AMBIENT
                        ModeReport(mode, p[4].toInt() == 1, 20, raw, ambientReported = false)
                    }
                    // 7-byte NC+ASM seamless variants (FT 0x64/0x65): [cmd tt vcs on ncVal asmMode level]
                    0x13, 0x14 -> {
                        if (p.size < 7) return null
                        val nc = p[4].toInt() and 0xff
                        val mode = when {
                            p[3].toInt() == 0 -> ListeningMode.OFF
                            nc != 0 -> ListeningMode.NOISE_CANCELLING
                            else -> ListeningMode.AMBIENT
                        }
                        ModeReport(mode, p[5].toInt() == 1, (p[6].toInt() and 0xff).coerceIn(1, 20), raw, ncValue = nc)
                    }
                    // 8-byte MODE_NC_ASM with ncValue (FT 0x68 type 15, FT 0x6a type 16): [cmd tt vcs on ncAsm ncVal asmMode level]
                    0x15, 0x16 -> {
                        if (p.size < 8) return null
                        val mode = when {
                            p[3].toInt() == 0 -> ListeningMode.OFF
                            p[4].toInt() == 0 -> ListeningMode.NOISE_CANCELLING
                            p[4].toInt() == 1 -> ListeningMode.AMBIENT
                            else -> return null
                        }
                        ModeReport(mode, p[6].toInt() == 1, (p[7].toInt() and 0xff).coerceIn(1, 20), raw, ncValue = p[5].toInt() and 0xff)
                    }
                    // 7-byte MODE_NC_ASM dual (FT 0x6b type 17, FT 0x6c type 18): [cmd tt vcs on ncAsm asmMode level]
                    0x17, 0x18 -> {
                        if (p.size < 7) return null
                        val mode = when {
                            p[3].toInt() == 0 -> ListeningMode.OFF
                            p[4].toInt() == 0 -> ListeningMode.NOISE_CANCELLING
                            p[4].toInt() == 1 -> ListeningMode.AMBIENT
                            else -> return null
                        }
                        ModeReport(mode, p[5].toInt() == 1, (p[6].toInt() and 0xff).coerceIn(1, 20), raw)
                    }
                    // 9-byte MODE_NC_ASM with Noise Adaptation (FT 0x6d type 19): [cmd 19 vcs on ncAsm asmMode level naOn naSens]
                    0x19 -> {
                        if (p.size < 9) return null
                        val mode = when {
                            p[3].toInt() == 0 -> ListeningMode.OFF
                            p[4].toInt() == 0 -> ListeningMode.NOISE_CANCELLING
                            p[4].toInt() == 1 -> ListeningMode.AMBIENT
                            else -> return null
                        }
                        ModeReport(
                            mode, p[5].toInt() == 1, (p[6].toInt() and 0xff).coerceIn(1, 20), raw,
                            naOn = p[7].toInt() and 0xff, naSens = p[8].toInt() and 0xff
                        )
                    }
                    else -> null
                }
            }
        }
    }

    /**
     * The earbuds to talk to. Their Bluetooth name also tells which model they are, so the right
     * name and pictures show before the first full read of their settings.
     */
    @SuppressLint("MissingPermission")
    fun findEarbuds(): BluetoothDevice? {
        SimMode.device(context)?.let { device -> SimMode.model(context)?.let { EarbudModel.noteModelName(it.displayName) }; return device }
        val pick = pickEarbudsWithLive() ?: return null
        if (pick.isLive) {
            SavedDevices.activateMatching(context, pick.device.address, pick.name)
        }
        val chosen = EarbudModel.chosen(context)
        if (pick.device.address != notedAddress && (pick.isLive || chosen == null || pick.model == chosen)) {
            notedAddress = pick.device.address
            EarbudModel.noteModelName(pick.name)
        }
        return pick.device
    }

    private data class PickedEarbuds(
        val device: BluetoothDevice,
        val name: String,
        val model: EarbudModel,
        val isLive: Boolean,
    )

    @SuppressLint("MissingPermission")
    private fun pickEarbudsWithLive(): PickedEarbuds? {
        val adapter = BluetoothAdapter.getDefaultAdapter() ?: return null
        val bonded = adapter.bondedDevices.mapNotNull { device ->
            val name = runCatching { device.name }.getOrNull() ?: return@mapNotNull null
            val model = EarbudModel.fromName(name) ?: return@mapNotNull null
            Triple(device, name, model)
        }
        if (bonded.isEmpty()) return null
        // The entry actively connected on A2DP or LE Audio wins over anything remembered, then
        // the model picked during setup wins over unrelated bonded models.
        val a2dpLive = A2dpConnectionHelper.connectedNow().mapNotNull { runCatching { it.address }.getOrNull() }.toSet()
        val leDevices = if (LeAudio.anyConnected(context) &&
            android.os.Looper.myLooper() != android.os.Looper.getMainLooper()
        ) {
            LeAudio.connectedEarbuds(context)
        } else {
            emptyList()
        }
        val leLiveAddrs = leDevices.mapNotNull { runCatching { it.address }.getOrNull() }.toSet()
        val leLiveModels = leDevices.mapNotNull { EarbudModel.fromName(runCatching { it.name }.getOrNull()) }.toSet()
        val liveAddrs = a2dpLive + leLiveAddrs
        val anyAddrLive = bonded.any { (device, _, _) -> device.address in liveAddrs }
        val candidates = bonded.map { (device, _, model) ->
            val isLive = device.address in liveAddrs || (!anyAddrLive && model in leLiveModels)
            val isClassic = device.type != BluetoothDevice.DEVICE_TYPE_LE && !EarbudAddresses.isRandom(device.address)
            BondedDeviceInfo(device.address, model, isLive, isClassic)
        }
        val freshLastPick = lastPick?.takeIf { System.currentTimeMillis() - lastPickAt < 30_000 }
        val idx = selectBondedDeviceIndex(
            candidates = candidates,
            chosen = EarbudModel.chosen(context),
            lastPickAddress = freshLastPick,
            savedClassicAddress = EarbudAddresses.classic(context),
        )
        val (pick, pickName, pickModel) = bonded[idx]
        val pickInfo = candidates[idx]
        if (bonded.size > 1 && lastPick != pick.address) DiagnosticsStore.add(
            context,
            "Earbuds: ${bonded.size} paired entries, using ${if (pickInfo.isLive) "the one playing" else if (EarbudAddresses.isRandom(pick.address)) "an LE entry" else "the Classic entry"} (…${pick.address.takeLast(5)})"
        )
        lastPick = pick.address
        lastPickAt = System.currentTimeMillis()
        return PickedEarbuds(pick, pickName, pickModel, pickInfo.isLive)
    }

    @SuppressLint("MissingPermission")
    fun read(device: BluetoothDevice): Result =
        SonyControlSessionManager.withSession(context, device) { s ->
            refreshOn(s, quietHours = { QuietHours.enforce(context, it) }, codec = { SonyFeatures.refreshCodec(context, it) })
        }

    /** Levels, case and mode only, for live updates. Null if another command is using the link. */
    @SuppressLint("MissingPermission")
    /**
     * The quick check while the app is open. It waits a moment for the link rather than skipping,
     * because the now-playing read polls on the same beat and would otherwise win every time.
     */
    fun readLive(device: BluetoothDevice): Result? =
        SonyControlSessionManager.withSessionIfFree(context, device, waitMs = 1_500) { s ->
            s.readBattery().copy(mode = runCatching { s.readMode() }.getOrNull())
        }

    @SuppressLint("MissingPermission")
    fun setListeningMode(device: BluetoothDevice, mode: ListeningMode, ambientLevel: Int = 20, focusOnVoice: Boolean = false) {
        val note = SonyControlSessionManager.withBothEarbuds(context, device) {
            it.setAmbientSoundMode(mode, ambientLevel, focusOnVoice)
        }
        DiagnosticsStore.add(context, "Listening mode $mode: $note")
    }

    internal class SonySession(private val socket: SonyLink) {
        private val input = socket.input
        /** When the earbuds last sent anything; they quietly drop an idle link after a few minutes. */
        @Volatile var lastHeard = System.currentTimeMillis()
        private val output = socket.output
        private val decoder = SonyProtocol.Decoder()
        private var sequence = 0

        /**
         * MDR v1 (the WH-1000XM4): the handshake answered with the 4-byte reply. Set by [initialize];
         * on a v1 session only the messages [MdrV1.allowed] lists are ever sent.
         */
        @Volatile var v1 = false
            private set

        /** Messages the v1 gate refused, for tests and diagnostics. Always empty on v2. */
        val blocked = mutableListOf<Pair<Int, ByteArray>>()

        /** ACKs the earbuds still owe for data frames sent (each one gets exactly one). */
        @Volatile private var owed = 0

        /** False (and noted) for a message that must not reach a v1 headset. */
        private fun permitted(payload: ByteArray, type: Int): Boolean {
            if (!v1 || MdrV1.allowed(type, payload)) return true
            blocked += type to payload.copyOf()
            android.util.Log.w("SunPods", "Not sent to v1 headphones: table $type [${hex(payload)}]")
            return false
        }

        internal fun send(payload: ByteArray, type: Int = SonyProtocol.DATA_MDR) {
            if (!permitted(payload, type)) throw EarbudsUnavailableException("That isn't available on your ${EarbudModel.active.noun}.")
            output.write(SonyProtocol.encode(type, sequence, payload))
            output.flush()
            sequence = 1 - sequence
            owed++
        }

        /**
         * Frames already read but not yet looked at: one read can carry several (an ACK and the
         * alert after it, say), and the ones after a match belong to the next wait.
         */
        private val backlog = ArrayDeque<SonyFrame>()

        internal fun waitFor(timeoutMs: Long, match: (SonyFrame) -> Boolean): SonyFrame? {
            val deadline = System.currentTimeMillis() + timeoutMs
            val buffer = ByteArray(1024)
            while (true) {
                while (backlog.isNotEmpty()) {
                    val frame = backlog.removeFirst()
                    if (match(frame)) return frame
                }
                if (System.currentTimeMillis() >= deadline) return null
                val available = input.available()
                if (available > 0) {
                    val count = input.read(buffer, 0, minOf(buffer.size, available))
                    if (count < 0) throw EOFException("Sony control channel reached EOF")
                    if (count > 0) lastHeard = System.currentTimeMillis()
                    if (count > 0) for (frame in decoder.feed(buffer.copyOf(count))) {
                        if (frame.type == SonyProtocol.ACK) { sequence = frame.sequence; if (owed > 0) owed-- }
                        else {
                            if (BuildConfig.DEBUG) android.util.Log.d("SunPods", "rx ${frame.type}: ${hex(frame.payload)}")
                            ProtocolCapture.record(frame.type, frame.payload)
                        }
                        if (!socket.acksItself && (frame.type == SonyProtocol.DATA_MDR || frame.type == SonyProtocol.DATA_MDR_NO2)) {
                            output.write(SonyProtocol.encode(SonyProtocol.ACK, 1 - frame.sequence, byteArrayOf()))
                            output.flush()
                        }
                        // The earbuds announce mode changes they make themselves (touch, one earbud in or out).
                        if (frame.type == SonyProtocol.DATA_MDR) {
                            if (v1) ModeReport.parseV1(frame.payload)?.let { reportedMode = it; it.wind?.let { w -> v1Wind = w } }
                            else ModeReport.parse(frame.payload)?.let { reportedMode = it }
                            SpeakToChatGuard.onMdrFrame(frame.payload)
                        }
                        // A confirmation alert the earbuds want answered (see withConfirmation).
                        if (frame.type == SonyProtocol.DATA_MDR && frame.payload.size >= 3 && frame.payload[0] == ALERT_NOTIFY) lastAlert = frame.payload
                        backlog.addLast(frame)
                    }
                } else {
                    if (!socket.isConnected) throw EOFException("Sony control channel disconnected")
                    Thread.sleep(20)
                }
            }
        }

        @Volatile private var lastAlert: ByteArray? = null
        private var alertsOn = false

        /**
         * Runs a change the earbuds only apply after the app confirms it, such as Connect to Two
         * Devices or LE Audio. Sound Connect switches the earbuds' confirmation alerts on for every
         * connection (94 00 00); with them off, the earbuds acknowledge such a change and then drop
         * it. With them on, the earbuds send an alert (99 [kind, code, ...]) and wait for the answer
         * (98 [kind, code, 01] for OK). Returns the alert that was confirmed, or null if none came.
         */
        fun withConfirmation(timeoutMs: Long = 2_500, change: () -> Unit): ByteArray? {
            // Sent before every confirmed change, not once per session: a switch back to Classic
            // over LE Audio was seen to get no alert when this had been sent earlier on the link.
            // v1 headphones take alerts on as [94 01 00] (FIXED_MESSAGE, enable); the answer
            // echoes the alert's own kind byte, so it is right for both.
            command(byteArrayOf(0x94.toByte(), if (v1) 0x01 else 0x00, 0x00), 1_000)
            alertsOn = true
            lastAlert = null
            change()
            val alert = lastAlert ?: waitFor(timeoutMs) { lastAlert != null }?.let { lastAlert } ?: return null
            send(byteArrayOf(ALERT_ANSWER, alert[1], alert[2], 0x01))
            return alert
        }

        /**
         * The handshake, which also tells the protocol: v2 answers [01 00 v3 v2 v1 v0 t1 t2] (8 bytes),
         * v1 [01 00 vH vL] (4 bytes). v1 headphones sometimes ignore the first one, so it's sent up to
         * three times, a second apart (the same 3 seconds in all as one long wait).
         */
        fun initialize() {
            var reply: SonyFrame? = null
            for (attempt in 0 until 3) {
                send(byteArrayOf(0x00, 0x00))
                reply = waitFor(1_000) { it.type == SonyProtocol.DATA_MDR && it.payload.firstOrNull() == 0x01.toByte() }
                if (reply != null) break
            }
            if (reply == null) throw IOException("Sony handshake did not answer")
            v1 = reply.payload.size == 4
            if (v1) {
                // v1 sends a reply before its ACK: let the handshake's ACKs land, then start counting afresh.
                if (owed > 0) waitFor(300) { owed == 0 }
                owed = 0
                android.util.Log.i("SunPods", "MDR v1 headphones (protocol ${hex(reply.payload)})")
            }
        }

        /** What these earbuds support, asked once per connection (it can differ between Classic and LE). */
        private var supported: SupportedFunctions? = null
        private var supportedAsked = false

        fun functions(): SupportedFunctions? {
            if (!supportedAsked) { supportedAsked = true; supported = SupportedFunctions.read(this) }
            return supported
        }

        fun readBattery(): Result {
            if (v1) {
                // v1 headphones: one battery on COMMON 10 00 -> 11 00 [level, status], reported as "left".
                val p = request(byteArrayOf(0x10, 0x00), 3_000)?.takeIf { it.size >= 4 } ?: throw IOException("Battery was not reported")
                return Result(
                    left = percent(p[2]), right = null, case = null,
                    // Status: 00 not charging, 01 charging, f0 unknown (v1 has no "charged").
                    leftCharging = p[3].toInt() == 0x01, rightCharging = false, caseCharging = false,
                    raw = "battery=${hex(p)}"
                )
            }
            // Both earbuds and the case, on the inquired types these earbuds list: with thresholds
            // (0x09, 0x0a; the WF-1000XM5) or without (0x01, 0x02). Same fields either way.
            val f = functions()
            // Headphones: one battery and no case (22 00, or 22 08 with a threshold), reported as "left".
            val singleBattery = (f != null && !f.has1(Fn.LR_BATTERY, Fn.LR_BATTERY_THRESHOLD) && f.has1(Fn.BATTERY, Fn.BATTERY_THRESHOLD)) ||
                (f == null && EarbudModel.active.headphones)
            if (singleBattery) {
                val t: Byte = if (f?.has1(Fn.BATTERY_THRESHOLD) == true) 0x08 else 0x00
                val one = request(byteArrayOf(0x22, t), 3_000)?.takeIf { it.size >= 4 } ?: throw IOException("Battery was not reported")
                return Result(
                    left = percent(one[2]), right = null, case = null,
                    leftCharging = charging(one[3]), rightCharging = false, caseCharging = false,
                    raw = "battery=${hex(one)}"
                )
            }
            val budsType: Byte = if (f != null && !f.has1(Fn.LR_BATTERY_THRESHOLD) && f.has1(Fn.LR_BATTERY)) 0x01 else 0x09
            val caseType: Byte? = when {
                f == null || f.has1(Fn.CRADLE_BATTERY_THRESHOLD) -> 0x0a
                f.has1(Fn.CRADLE_BATTERY) -> 0x02
                else -> null
            }
            send(byteArrayOf(0x22, budsType))
            val buds = waitFor(3_000) { frame ->
                frame.type == SonyProtocol.DATA_MDR && frame.payload.size >= 6 &&
                    frame.payload[0] == 0x23.toByte() && frame.payload[1] == budsType
            } ?: throw IOException("Earbud battery was not reported")
            val caseFrame = caseType?.let { t ->
                send(byteArrayOf(0x22, t))
                waitFor(700) { frame ->
                    frame.type == SonyProtocol.DATA_MDR && frame.payload.size >= 4 &&
                        frame.payload[0] == 0x23.toByte() && frame.payload[1] == t
                }
            }
            return Result(
                left = percent(buds.payload[2]), right = percent(buds.payload[4]),
                case = caseFrame?.payload?.get(2)?.let(::percent),
                // Status byte: 0 not charging, 1 charging, 2 unknown, 3 charged (full, still on power).
                leftCharging = charging(buds.payload[3]), rightCharging = charging(buds.payload[5]),
                caseCharging = caseFrame?.payload?.get(3)?.let(::charging) == true,
                raw = "buds=${hex(buds.payload)} case=${caseFrame?.payload?.let(::hex) ?: "none"}"
            )
        }

        /** Latest mode the earbuds reported on this session, from a reply or a notification. */
        @Volatile var reportedMode: ModeReport? = null

        /** Asks the earbuds which listening mode they're actually in. */
        fun readMode(): ModeReport? {
            if (v1) {
                val p = request(byteArrayOf(0x66, 0x02), 800) ?: return reportedMode
                return ModeReport.parseV1(p)?.also { reportedMode = it; it.wind?.let { w -> v1Wind = w } } ?: reportedMode
            }
            // The type these earbuds list for noise control, else the last one that answered, else probe.
            // Open-ear models (e.g. LinkBuds Clip) explicitly omit NC/ASM from their supported functions.
            val f = functions()
            val listed = f?.ncAsmType?.toByte()
            if ((f != null && listed == null) || (f == null && !EarbudModel.active.hasNoiseControl)) return reportedMode
            val types = listed?.let { listOf(it) } ?: noiseType?.let { listOf(it) } ?: listOf<Byte>(0x17, 0x15, 0x19)
            for (t in types) {
                val p = request(byteArrayOf(0x66, t), 800) ?: continue
                android.util.Log.i("SunPods", "Noise control reply for type ${"%02x".format(t)}: ${hex(p)}")
                noiseType = t
                return ModeReport.parse(p)?.also { reportedMode = it } ?: reportedMode
            }
            return reportedMode
        }

        private fun charging(status: Byte) = status.toInt() == 1 || status.toInt() == 3
        private fun hex(b: ByteArray) = b.joinToString(" ") { "%02x".format(it.toInt() and 0xff) }

        /**
         * Sets noise control and checks the earbuds really applied it. Over LE Audio the XM5 has been
         * seen to acknowledge the change and then stay where it was, so after the ACK this reads the
         * mode back; if it didn't take, it retries once with confirmation alerts on (94 00 00) and
         * answers any alert, the way Sound Connect does. Returns a line for diagnostics.
         */
        fun setAmbientSoundMode(
            mode: ListeningMode, ambientLevel: Int, focusOnVoice: Boolean, windAuto: Boolean? = null,
            autoAmbient: Boolean? = null, autoAmbientSensitivity: Int? = null
        ): String {
            if (v1) return setModeV1(mode, ambientLevel, focusOnVoice, windAuto)
            val f = functions()
            val listed = f?.ncAsmType?.toByte()
            if ((f != null && listed == null) || (f == null && !EarbudModel.active.hasNoiseControl)) {
                throw EarbudsUnavailableException("Noise control isn't available on this model.")
            }
            val type = listed ?: noiseType ?: 0x17.toByte()
            val asmOnly = type == 0x21.toByte() || type == 0x22.toByte() || !EarbudModel.active.hasAnc
            val targetMode = if (asmOnly && mode == ListeningMode.NOISE_CANCELLING) ListeningMode.AMBIENT else mode
            val enabled = if (targetMode == ListeningMode.OFF) 0 else 1
            val ambient = if (targetMode == ListeningMode.AMBIENT) 1 else 0
            // Read current mode on a fresh session so preserved type-0x15 wind / type-0x19 Auto Ambient aren't wiped.
            val focus: Byte = if (focusOnVoice) 0x01 else 0x00
            val level = ambientLevel.coerceIn(1, 20).toByte()
            val payload = when (type) {
                0x22.toByte() -> byteArrayOf(0x68, type, 0x01, enabled.toByte(), focus, level)
                0x21.toByte() -> byteArrayOf(0x68, type, 0x01, enabled.toByte(), focus, enabled.toByte())
                0x13.toByte(), 0x14.toByte() -> {
                    val ncVal: Byte = when {
                        targetMode != ListeningMode.NOISE_CANCELLING -> 0x00
                        type == 0x13.toByte() -> 0x01
                        else -> ModeReport.NC_DUAL.toByte()
                    }
                    byteArrayOf(0x68, type, 0x01, enabled.toByte(), ncVal, focus, level)
                }
                0x15.toByte(), 0x16.toByte() -> {
                    if (windAuto == null && reportedMode == null) runCatching { readMode() }
                    val wind = when (windAuto) {
                        true -> ModeReport.NC_WIND_AUTO
                        false -> ModeReport.NC_DUAL
                        null -> (reportedMode?.ncValue ?: ModeReport.NC_DUAL)
                    }
                    byteArrayOf(0x68, type, 0x01, enabled.toByte(), ambient.toByte(), wind.toByte(), focus, level)
                }
                0x19.toByte() -> {
                    if (reportedMode?.naOn == null) runCatching { readMode() }
                    val naOn = autoAmbient?.let { if (it) 0x01 else 0x00 } ?: reportedMode?.naOn ?: 0x00
                    val naSens = autoAmbientSensitivity ?: reportedMode?.naSens ?: 0x00
                    byteArrayOf(0x68, type, 0x01, enabled.toByte(), ambient.toByte(), focus, level, naOn.toByte(), naSens.toByte())
                }
                else -> byteArrayOf(0x68, type, 0x01, enabled.toByte(), ambient.toByte(), focus, level)
            }
            val seen = StringBuilder()
            fun sendAndWatch() {
                send(payload)
                waitFor(2_500) { frame ->
                    if (frame.type != SonyProtocol.ACK) seen.append(" rx${frame.type}[${hex(frame.payload)}]")
                    frame.type == SonyProtocol.ACK ||
                        (frame.type == SonyProtocol.DATA_MDR && frame.payload.firstOrNull() in listOf(0x67.toByte(), 0x69.toByte()))
                } ?: throw IOException("Earbuds did not confirm the listening mode")
                // Give the earbuds a moment to announce the result (69 17) or an alert (99).
                waitFor(400) { frame ->
                    if (frame.type != SonyProtocol.ACK) seen.append(" rx${frame.type}[${hex(frame.payload)}]")
                    false
                }
            }
            fun applied(): ModeReport? = readMode()?.takeIf {
                it.mode == targetMode &&
                    (windAuto == null || it.windAuto == windAuto) &&
                    (autoAmbient == null || it.autoAmbient == autoAmbient) &&
                    (autoAmbientSensitivity == null || it.naSens == autoAmbientSensitivity)
            }

            sendAndWatch()
            applied()?.let { return "applied (sent ${hex(payload)};$seen)" }
            val first = "not applied, earbuds report ${reportedMode?.raw ?: "nothing"} (sent ${hex(payload)};$seen)"
            seen.setLength(0)
            val alert = withConfirmation(1_500) { sendAndWatch() }
            val after = applied()
            return "$first; retry with alerts${alert?.let { " answered ${hex(it)}" } ?: ""}:$seen -> " +
                if (after != null) "applied" else "still ${reportedMode?.raw ?: "unknown"}"
        }

        /**
         * v1 noise control, NCASM type 02, the way Gadgetbridge drives the WH-1000XM4:
         *   [68 02 effect 02 ncValue 01 asmId asmValue]
         * effect 11 for any mode on, 00 for off (the headphones report 01 back); ncValue 02 noise
         * cancelling, 01 Wind Noise Reduction, 00 Ambient Sound. Level and Voice Focus go only with
         * Ambient Sound (00 00 otherwise); off keeps the level. Values are not inverted (01 = on).
         */
        private fun setModeV1(mode: ListeningMode, ambientLevel: Int, focusOnVoice: Boolean, windAuto: Boolean?): String {
            val level = ambientLevel.coerceIn(1, 20)
            val wind = windAuto ?: v1Wind ?: false
            val payload = when (mode) {
                ListeningMode.NOISE_CANCELLING -> byteArrayOf(0x68, 0x02, 0x11, 0x02, if (wind) 0x01 else 0x02, 0x01, 0x00, 0x00)
                ListeningMode.AMBIENT -> byteArrayOf(0x68, 0x02, 0x11, 0x02, 0x00, 0x01, if (focusOnVoice) 0x01 else 0x00, level.toByte())
                ListeningMode.OFF -> byteArrayOf(0x68, 0x02, 0x00, 0x02, 0x00, 0x01, 0x00, level.toByte())
            }
            if (mode == ListeningMode.NOISE_CANCELLING) v1Wind = wind
            if (!command(payload, 2_500)) throw IOException("Headphones did not confirm the listening mode")
            val now = readMode()
            return if (now?.mode == mode) "applied (sent ${hex(payload)})"
                else "not applied, headphones report ${now?.raw ?: "nothing"} (sent ${hex(payload)})"
        }

        /** v1 headphones: the Wind Noise Reduction choice to use the next time noise cancelling is chosen. */
        fun keepWind(on: Boolean) { v1Wind = on }

        private fun percent(value: Byte): Int? = (value.toInt() and 0xff).takeIf { it in 0..100 }

        /**
         * Sends a GET (payload[0] = command) and returns the matching RET payload (command + 1, same
         * inquired type, and the same [sub] byte after it when given: v1's a6 01 dt and T2 46 01 dt).
         */
        fun request(payload: ByteArray, timeoutMs: Long = 1_500, type: Int = SonyProtocol.DATA_MDR, sub: Byte? = null): ByteArray? {
            if (!permitted(payload, type)) return null
            val retCode = ((payload[0].toInt() and 0xff) + 1).toByte()
            val inquired = payload.getOrNull(1)
            send(payload, type)
            return waitFor(timeoutMs) { frame ->
                frame.type == type && frame.payload.size >= 2 &&
                    frame.payload[0] == retCode && (inquired == null || frame.payload[1] == inquired) &&
                    (sub == null || frame.payload.getOrNull(2) == sub)
            }?.payload
        }

        /** Sends a SET and waits for the earbuds to acknowledge it. */
        fun command(payload: ByteArray, timeoutMs: Long = 2_000, type: Int = SonyProtocol.DATA_MDR): Boolean {
            if (!permitted(payload, type)) return false
            send(payload, type)
            if (!v1) return waitFor(timeoutMs) { it.type == SonyProtocol.ACK } != null
            // v1 headphones send a GET's reply before its ACK, so the ACK for an earlier request can
            // still be on its way: wait until every ACK owed has come, the last being this one's.
            val acked = waitFor(timeoutMs) { owed == 0 } != null
            if (!acked) owed = 0
            return acked
        }
    }
}

internal fun resetDeviceState(context: Context, reason: String, closeSession: Boolean = true) {
    SettingsStore.clear(context)
    BatteryStore.clearAll(context)
    SonyBatteryClient.clearPickCache()
    ServiceLinkManager.disconnect(context, reason)
    if (closeSession) SonyControlSessionManager.closeForReset(context, reason)
}

internal data class BondedDeviceInfo(
    val address: String,
    val model: EarbudModel?,
    val isLive: Boolean,
    val isClassic: Boolean,
)

/**
 * Picks among paired Sony entries: any entry actively connected on A2DP/LE wins (preferring
 * [chosen] when multiple models are live); when none are connected, [chosen] is preferred over
 * other models before falling back to [lastPickAddress], [savedClassicAddress], or Classic entries.
 */
internal fun selectBondedDeviceIndex(
    candidates: List<BondedDeviceInfo>,
    chosen: EarbudModel?,
    lastPickAddress: String?,
    savedClassicAddress: String?,
): Int {
    if (candidates.isEmpty()) return -1
    val indexed = candidates.withIndex().toList()
    val live = indexed.filter { it.value.isLive }
    val pool = when {
        live.isNotEmpty() -> {
            val liveChosen = chosen?.let { c -> live.filter { it.value.model == c } }.orEmpty()
            liveChosen.ifEmpty { live }
        }
        chosen != null -> {
            val chosenBonded = indexed.filter { it.value.model == chosen }
            chosenBonded.ifEmpty { indexed }
        }
        else -> indexed
    }
    val chosenMatch =
        savedClassicAddress?.let { addr -> pool.firstOrNull { it.value.address.equals(addr, true) } }
            ?: lastPickAddress?.let { addr -> pool.firstOrNull { it.value.address == addr } }
            ?: pool.firstOrNull { it.value.isClassic }
            ?: pool.first()
    return chosenMatch.index
}
