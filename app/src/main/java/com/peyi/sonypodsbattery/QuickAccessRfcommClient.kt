package com.peyi.sonypodsbattery

import android.annotation.SuppressLint
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothSocket
import android.content.Context
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.CoroutineStart
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import java.io.IOException
import java.util.UUID

/** Decoded payload of an incoming Classic RFCOMM Quick Access (Spotify Tap) frame. */
internal data class SpotifyTapEvent(
    val clientId: String,
    val model: String,
    val brand: String
)

/** Decoded incoming Classic RFCOMM frame for YouTube Music (`0x0C`). */
internal data class YouTubeMusicEvent(
    val opcode: Int,
    val triggersQuickAccess: Boolean,
    val ack: ByteArray,
    val name: String
) {
    override fun equals(other: Any?): Boolean {
        if (this === other) return true
        if (other !is YouTubeMusicEvent) return false
        return opcode == other.opcode &&
            triggersQuickAccess == other.triggersQuickAccess &&
            name == other.name &&
            ack.contentEquals(other.ack)
    }

    override fun hashCode(): Int {
        var result = opcode
        result = 31 * result + triggersQuickAccess.hashCode()
        result = 31 * result + ack.contentHashCode()
        result = 31 * result + name.hashCode()
        return result
    }
}

/**
 * Pure constants and frame parsers for Sony's Classic Bluetooth RFCOMM Quick Access protocols:
 * - Spotify Tap (`0x01`, insecure RFCOMM): zero outbound bytes; taps arrive as
 *   `01 <payloadLen> <clientId>\0<model>\0<brand>\0`.
 * - YouTube Music (`0x0C`, secure RFCOMM with insecure fallback): zero outbound bytes on connect;
 *   incoming byte `0x00`/`0x01`/`0x02` is ACKed with `<opcode | 0x80> 00 01 00`, and only `0x00`
 *   triggers Quick Access.
 */
internal object QuickAccessRfcomm {
    val SPOTIFY_TAP_UUID: UUID = UUID.fromString("9B26D8C0-A8ED-440B-95B0-C4714A518BCC")
    const val SPOTIFY_TAP_SERVICE_ID = 0x0001
    const val SPOTIFY_TAP_CLIENT_ID = "3e3c91ea35fd41f8925d7bb68f07d3da"
    const val AUTO_PLAY_CLIENT_ID = "212b005bde914f2c97ab6f310c28ad98"
    const val READ_BUFFER_SIZE = 257

    val YOUTUBE_MUSIC_UUID: UUID = UUID.fromString("2573f2dd-a2f8-486c-8476-a63734909acb")
    const val YOUTUBE_MUSIC_SERVICE_ID = 0x000C
    const val YOUTUBE_MUSIC_READ_BUFFER_SIZE = 1024
    const val YTM_QUICKACCESS_INPUT = 0x00
    const val YTM_AUTOPLAY_INPUT = 0x01
    const val YTM_AUTOPLAY_PLAYLIST_INPUT = 0x02

    const val FIRST_RETRY_DELAY_MS = 3_000L
    const val MAX_RETRY_DELAY_MS = 10_000L
    const val MAX_LINK_LOSS_RETRIES = 3

    fun isRfcommServiceId(serviceId: Int): Boolean {
        val id = serviceId and 0xffff
        return id == SPOTIFY_TAP_SERVICE_ID || id == YOUTUBE_MUSIC_SERVICE_ID
    }

    /**
     * Parses a Spotify Tap RFCOMM frame:
     * - byte `0`: `0x01`
     * - byte `1`: `payloadLen` (`1..127`)
     * - bytes `2 .. 2+payloadLen-1`: `<clientId>\0<model>\0<brand>\0` (UTF-8/ASCII)
     *
     * Returns null if the buffer is too short, malformed, truncated, or has an empty client ID.
     */
    fun parseSpotifyTapFrame(bytes: ByteArray, length: Int = bytes.size): SpotifyTapEvent? {
        if (length < 3 || length > bytes.size) return null
        if ((bytes[0].toInt() and 0xff) != 0x01) return null
        val payloadLen = bytes[1].toInt() and 0xff
        if (payloadLen !in 1..127) return null
        val end = 2 + payloadLen
        if (end > length) return null

        var pos = 2
        val fields = Array(3) { "" }
        for (i in 0 until 3) {
            var nul = -1
            for (idx in pos until end) {
                if (bytes[idx] == 0.toByte()) {
                    nul = idx
                    break
                }
            }
            if (nul == -1) return null
            fields[i] = String(bytes, pos, nul - pos, Charsets.UTF_8)
            pos = nul + 1
        }
        val clientId = fields[0]
        if (clientId.isEmpty()) return null
        return SpotifyTapEvent(
            clientId = clientId,
            model = fields[1],
            brand = fields[2]
        )
    }

    /**
     * Parses a YouTube Music (`0x0C`) RFCOMM frame by inspecting `bytes[0] and 0xff`:
     * - `0x00` -> `QUICKACCESS_INPUT` (triggers Quick Access, ACK `80 00 01 00`)
     * - `0x01` -> `AUTOPLAY_INPUT` (no tap trigger, ACK `81 00 01 00`)
     * - `0x02` -> `AUTOPLAY_PLAYLIST_INPUT` (no tap trigger, ACK `82 00 01 00`)
     *
     * Returns null for empty/invalid lengths or any other opcode (caller sends no ACK).
     */
    fun parseYouTubeMusicFrame(bytes: ByteArray, length: Int = bytes.size): YouTubeMusicEvent? {
        if (length <= 0 || length > bytes.size) return null
        val opcode = bytes[0].toInt() and 0xff
        val name = when (opcode) {
            YTM_QUICKACCESS_INPUT -> "QUICKACCESS_INPUT"
            YTM_AUTOPLAY_INPUT -> "AUTOPLAY_INPUT"
            YTM_AUTOPLAY_PLAYLIST_INPUT -> "AUTOPLAY_PLAYLIST_INPUT"
            else -> return null
        }
        return YouTubeMusicEvent(
            opcode = opcode,
            triggersQuickAccess = opcode == YTM_QUICKACCESS_INPUT,
            ack = byteArrayOf((opcode or 0x80).toByte(), 0x00, 0x01, 0x00),
            name = name
        )
    }
}

/** Partitioned Quick Access transports so RFCOMM-only slots never trigger BLE GATT pairing popups. */
internal data class ServiceLinkTransports(
    val rfcommServiceIds: List<Int>,
    val gattServiceIds: List<Int>
) {
    val useRfcomm: Boolean get() = rfcommServiceIds.isNotEmpty()
    val useBle: Boolean get() = gattServiceIds.isNotEmpty()
}

internal fun resolveServiceLinkTransports(serviceIds: List<Int>): ServiceLinkTransports {
    val distinct = serviceIds.map { it and 0xffff }.filter { it != 0 }.distinct()
    val rfcomm = distinct.filter(QuickAccessRfcomm::isRfcommServiceId)
    val gatt = distinct.filterNot(QuickAccessRfcomm::isRfcommServiceId)
    return ServiceLinkTransports(rfcommServiceIds = rfcomm, gattServiceIds = gatt)
}

/**
 * Classic Bluetooth RFCOMM client for Sony's Quick Access slots (`0x01` Spotify Tap via insecure
 * RFCOMM and `0x0C` YouTube Music via secure RFCOMM with insecure fallback).
 * Sends zero bytes on connect, logs advertised UUIDs once on connect, and loops reading frames
 * until disconnected or closed.
 */
@SuppressLint("MissingPermission")
internal class QuickAccessRfcommClient(
    context: Context,
    private val device: BluetoothDevice,
    private val serviceId: Int = QuickAccessRfcomm.SPOTIFY_TAP_SERVICE_ID,
    private val onTap: (Int) -> Unit,
    private val onReady: () -> Unit = {},
    private val onUnavailable: (String) -> Unit = {},
    private val onLost: (String) -> Unit = {}
) {
    private val app: Context = context.applicationContext
    private val normalizedServiceId = serviceId and 0xffff
    private val serviceHex = "0x%04x".format(normalizedServiceId)
    private val lock = Any()
    private val address = runCatching { ServiceLinkCandidates.normalize(device.address) }.getOrDefault("")
    private val label = address.takeLast(5).ifEmpty { "?" }
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    @Volatile private var closed = false
    private var job: Job? = null
    private var socket: BluetoothSocket? = null

    fun connect(): Boolean {
        synchronized(lock) {
            if (closed) {
                log("connect refused for …$label")
                return false
            }
            if (job != null) return true
        }
        val newJob = scope.launch(start = CoroutineStart.LAZY) {
            runSession()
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

    /** Intentional close: sends neither [onLost] nor [onUnavailable]. */
    fun close(reason: String = "closed") {
        val toClose: BluetoothSocket?
        val wasOpen: Boolean
        synchronized(lock) {
            if (closed) return
            closed = true
            wasOpen = job != null || socket != null
            job?.cancel()
            job = null
            toClose = socket
            socket = null
        }
        runCatching { toClose?.close() }
        if (wasOpen) log("disconnected from …$label ($reason)")
    }

    private fun log(message: String) = DiagnosticsStore.add(app, "Quick Access RFCOMM ($serviceHex): $message")

    private fun openSocket(uuid: UUID, secure: Boolean): BluetoothSocket? {
        val mode = if (secure) "secure" else "insecure"
        val created = try {
            if (secure) device.createRfcommSocketToServiceRecord(uuid)
            else device.createInsecureRfcommSocketToServiceRecord(uuid)
        } catch (e: Exception) {
            if (!closed) {
                log("$mode socket create failed for …$label (${e.javaClass.simpleName}: ${e.message})")
            }
            return null
        }
        synchronized(lock) {
            if (closed) {
                runCatching { created.close() }
                return null
            }
            socket = created
        }
        try {
            log("connecting ($mode) to …$label ($uuid)")
            created.connect()
        } catch (ce: CancellationException) {
            closeSocket(created)
            throw ce
        } catch (e: Exception) {
            closeSocket(created)
            if (!closed) {
                log("$mode connect failed for …$label (${e.javaClass.simpleName}: ${e.message})")
            }
            return null
        }
        if (closed) {
            closeSocket(created)
            return null
        }
        return created
    }

    private fun runSession() {
        val connected = when (normalizedServiceId) {
            QuickAccessRfcomm.SPOTIFY_TAP_SERVICE_ID -> {
                openSocket(QuickAccessRfcomm.SPOTIFY_TAP_UUID, secure = false)
            }
            QuickAccessRfcomm.YOUTUBE_MUSIC_SERVICE_ID -> {
                openSocket(QuickAccessRfcomm.YOUTUBE_MUSIC_UUID, secure = true)
                    ?: if (!closed) {
                        log("secure RFCOMM unavailable for …$label; falling back to insecure RFCOMM")
                        openSocket(QuickAccessRfcomm.YOUTUBE_MUSIC_UUID, secure = false)
                    } else null
            }
            else -> {
                if (!closed) {
                    val reason = "unsupported RFCOMM service ID $serviceHex"
                    log(reason)
                    runCatching { onUnavailable(reason) }
                }
                return
            }
        }
        if (connected == null) {
            if (!closed) {
                val reason = "RFCOMM connect failed for $serviceHex"
                runCatching { onUnavailable(reason) }
            }
            return
        }

        val uuids = runCatching {
            device.uuids?.mapNotNull { it?.uuid?.toString() }.orEmpty()
        }.getOrDefault(emptyList())
        log("advertised UUIDs (${uuids.size}): ${uuids.joinToString(", ").ifEmpty { "none" }}")
        log("connected to …$label; holding socket open (0 bytes tx)")
        runCatching { onReady() }.onFailure {
            log("ready callback failed: ${it.javaClass.simpleName}: ${it.message}")
        }

        val lostReason = readLoop(connected)
        closeSocket(connected)
        if (!closed) {
            log("link lost for …$label ($lostReason)")
            runCatching { onLost(lostReason) }
        }
    }

    private fun readLoop(rfcomm: BluetoothSocket): String {
        val bufferSize = if (normalizedServiceId == QuickAccessRfcomm.YOUTUBE_MUSIC_SERVICE_ID) {
            QuickAccessRfcomm.YOUTUBE_MUSIC_READ_BUFFER_SIZE
        } else {
            QuickAccessRfcomm.READ_BUFFER_SIZE
        }
        val buffer = ByteArray(bufferSize)
        val input = try {
            rfcomm.inputStream
        } catch (e: IOException) {
            return "input stream unavailable: ${e.message}"
        }
        val output = if (normalizedServiceId == QuickAccessRfcomm.YOUTUBE_MUSIC_SERVICE_ID) {
            try {
                rfcomm.outputStream
            } catch (e: IOException) {
                return "output stream unavailable: ${e.message}"
            }
        } else null
        while (!closed) {
            val read = try {
                input.read(buffer)
            } catch (e: IOException) {
                return "${e.javaClass.simpleName}: ${e.message ?: "stream closed"}"
            }
            if (read < 0) return "EOF"
            if (read == 0) continue
            val raw = buffer.copyOf(read)
            if (normalizedServiceId == QuickAccessRfcomm.YOUTUBE_MUSIC_SERVICE_ID) {
                val event = QuickAccessRfcomm.parseYouTubeMusicFrame(buffer, read)
                if (event != null) {
                    try {
                        output!!.write(event.ack)
                        output.flush()
                    } catch (e: IOException) {
                        return "ACK write failed: ${e.javaClass.simpleName}: ${e.message ?: "stream closed"}"
                    }
                    log("rx ${ServiceLinkBle.hex(raw)} -> ${event.name}; tx ${ServiceLinkBle.hex(event.ack)}")
                    if (event.triggersQuickAccess) {
                        runCatching { onTap(QuickAccessRfcomm.YOUTUBE_MUSIC_SERVICE_ID) }.onFailure {
                            log("tap handler failed: ${it.javaClass.simpleName}: ${it.message}")
                        }
                    }
                } else {
                    log("rx ${ServiceLinkBle.hex(raw)} (unparsed, no ACK)")
                }
            } else {
                val event = QuickAccessRfcomm.parseSpotifyTapFrame(buffer, read)
                if (event != null) {
                    log(
                        "rx ${ServiceLinkBle.hex(raw)} -> " +
                            "clientId=${event.clientId} model=${event.model} brand=${event.brand}"
                    )
                    runCatching { onTap(QuickAccessRfcomm.SPOTIFY_TAP_SERVICE_ID) }.onFailure {
                        log("tap handler failed: ${it.javaClass.simpleName}: ${it.message}")
                    }
                } else {
                    log("rx ${ServiceLinkBle.hex(raw)} (unparsed)")
                }
            }
        }
        return "closed"
    }

    private fun closeSocket(target: BluetoothSocket) {
        synchronized(lock) {
            if (socket === target) socket = null
        }
        runCatching { target.close() }
    }
}
