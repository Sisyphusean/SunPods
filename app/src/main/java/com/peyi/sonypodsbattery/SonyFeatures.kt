package com.peyi.sonypodsbattery

import android.content.Context
import org.json.JSONObject
import java.io.IOException

/*
 * WF-1000XM5 settings over Sony's MDR v2 ("table 1") protocol.
 *
 * Command bytes come from Sony's own command table (Command / *InquiredType enums in
 * Sound Connect 13.2.1). Every feature follows the same shape:
 *   GET_PARAM = c, RET_PARAM = c + 1, SET_PARAM = c + 2, NTFY_PARAM = c + 3
 *   payload  = [command, inquiredType, fields...]
 * Setters echo the layout the earbuds reported (when we have it) so unknown
 * fields are preserved, then read the value back so the UI always shows what
 * the earbuds actually applied.
 */

enum class EqPreset(val code: Int, val label: String) {
    OFF(0x00, "Off"),
    BRIGHT(0x10, "Bright"),
    EXCITED(0x11, "Excited"),
    MELLOW(0x12, "Mellow"),
    RELAXED(0x13, "Relaxed"),
    VOCAL(0x14, "Vocal"),
    TREBLE(0x15, "Treble Boost"),
    BASS(0x16, "Bass Boost"),
    SPEECH(0x17, "Speech"),
    MANUAL(0xa0, "Manual"),
    CUSTOM_1(0xa1, "Custom 1"),
    CUSTOM_2(0xa2, "Custom 2");

    val isCustomisable: Boolean get() = code >= 0xa0

    companion object {
        fun from(code: Int?): EqPreset? = entries.firstOrNull { it.code == code }
    }
}

/**
 * What the equaliser offers on this pair. The classic layout (WF-1000XM5, WF-C710N, WF-1000XM4,
 * WH-1000XM5): CLEAR BASS and five bands, 21 steps (flat 0x0a), Sony's classic presets ([EqPreset]).
 * Headphones that list PRESET_EQ_AND_ERRORCODE (0x57, the WH-1000XM6) describe their own:
 *   capability  50 04 01 -> 51 04 [bands steps n {id L name}*n]
 *   band info   5a 00    -> 5b 00 [n {type hi lo}*n]   type 01 Hz, 02 kHz, 10 special (1 = CLEAR BASS)
 * Values go on the wire as 0..steps-1, flat in the middle: dB = wire - (steps - 1) / 2.
 */
data class EqLayout(
    /** Values on the wire, CLEAR BASS included when there is one. */
    val count: Int,
    val steps: Int,
    /** The first value is CLEAR BASS. */
    val clearBass: Boolean,
    /** One label per value: "Bass", "400", "1k"... */
    val labels: List<String>,
    /** The presets offered, in the order given, with their names. */
    val presets: List<Pair<Int, String>>,
    /** The headphones' own layout (PRESET_EQ_AND_ERRORCODE) rather than the classic one. */
    val described: Boolean
) {
    val offset: Int get() = (steps - 1) / 2
    val min: Int get() = -offset
    val max: Int get() = steps - 1 - offset
    /** Bands besides CLEAR BASS. */
    val bandCount: Int get() = if (clearBass) count - 1 else count

    fun label(code: Int?): String =
        code?.let { c -> presets.firstOrNull { it.first == c }?.second ?: if (described) defaultName(c) else null } ?: "—"

    /** Custom (0xa0) and the user presets (0xa1 to 0xa5) can be edited; the rest are fixed. */
    fun isEditable(code: Int?): Boolean = code != null && code in EqPreset.MANUAL.code..0xa5

    /** The presets to offer. The classic Manual preset only shows while it's the one in use. */
    fun shown(current: Int?): List<Pair<Int, String>> =
        if (described) presets else presets.filter { it.first != EqPreset.MANUAL.code || current == EqPreset.MANUAL.code }

    /** Where Customise goes from a fixed preset: Custom 1 on the classic layout, else Custom. */
    val customise: Int? get() =
        if (!described) EqPreset.CUSTOM_1.code
        else presets.firstOrNull { it.first == EqPreset.MANUAL.code }?.first ?: presets.firstOrNull { isEditable(it.first) }?.first

    companion object {
        val CLASSIC = EqLayout(
            6, 21, true, listOf("Bass", "400", "1k", "2.5k", "6.3k", "16k"),
            EqPreset.entries.map { it.code to it.label }, described = false
        )
        private val TEN_BANDS = listOf("31", "63", "125", "250", "500", "1k", "2k", "4k", "8k", "16k")
        /** The WH-1000XM6's presets if its own list hasn't come yet (it ignores the classic ones). */
        private val OWN_PRESETS = listOf(0x30, 0x31, 0x32, 0x33, 0xa0)

        /** Sony's names for presets the headphones list without a name. */
        fun defaultName(code: Int): String = when (code) {
            0x30 -> "Heavy"; 0x31 -> "Clear"; 0x32 -> "Hard"; 0x33 -> "Soft"
            0xa0 -> "Custom"; in 0xa1..0xa5 -> "User ${code - 0xa0}"
            else -> EqPreset.from(code)?.label ?: "Preset %02X".format(code)
        }

        /** The layout for these settings: the headphones' own when they list it (or LinkBuds Clip 10-band EQ), else the classic one. */
        internal fun of(s: DeviceSettings): EqLayout {
            val isClip = EarbudModel.fromName(s.modelName, includeBeta = true) == EarbudModel.LINKBUDS_CLIP
            if (!s.listed(Feature.EQ_DESCRIBED) && !isClip) return CLASSIC
            val cap = s.eqCap?.let(::fromHex)?.let(::parseCapability)
            val info = s.eqInfo?.let(::fromHex)?.let(::parseBands)
            val count = cap?.first ?: 10
            val labels = info?.takeIf { it.size == count }?.map { it.first }
                ?: if (count == TEN_BANDS.size) TEN_BANDS else (1..count).map { "$it" }
            return EqLayout(
                count, cap?.second ?: 13, clearBass = info?.firstOrNull()?.second == true, labels,
                cap?.third?.map { (id, name) -> id to name.ifBlank { defaultName(id) } } ?: OWN_PRESETS.map { it to defaultName(it) },
                described = true
            )
        }

        /** [51 tt bands steps n {id L name}*n] to (bands, steps, presets); null if it isn't one. */
        fun parseCapability(p: ByteArray): Triple<Int, Int, List<Pair<Int, String>>>? = runCatching {
            fun u(i: Int) = p[i].toInt() and 0xff
            if (u(0) != 0x51 || p.size < 5) return null
            var i = 5
            val presets = (0 until u(4)).map {
                val id = u(i); val len = u(i + 1)
                val name = String(p, i + 2, len, Charsets.UTF_8).trim()
                require(i + 2 + len <= p.size)
                i += 2 + len
                id to name
            }
            Triple(u(2), u(3), presets).takeIf { it.first in 1..20 && it.second >= 3 }
        }.getOrNull()

        /** [5b tt n {type hi lo}*n] to one (label, is CLEAR BASS) per band; null if it isn't one. */
        fun parseBands(p: ByteArray): List<Pair<String, Boolean>>? = runCatching {
            fun u(i: Int) = p[i].toInt() and 0xff
            if (u(0) != 0x5b || p.size < 3 || p.size < 3 + 3 * u(2)) return null
            (0 until u(2)).map {
                val type = u(3 + it * 3); val v = (u(4 + it * 3) shl 8) or u(5 + it * 3)
                when {
                    type == 0x10 && v == 1 -> "Bass" to true
                    type == 0x01 && v >= 1000 -> (if (v % 1000 == 0) "${v / 1000}k" else "${v / 1000}.${v % 1000 / 100}k") to false
                    type == 0x01 -> "$v" to false
                    type == 0x02 -> "${v}k" to false
                    else -> "" to false
                }
            }
        }.getOrNull()

        private fun fromHex(hex: String) = ByteArray(hex.length / 2) { hex.substring(it * 2, it * 2 + 2).toInt(16).toByte() }
    }
}

/** The equaliser on this pair; see [EqLayout]. */
val DeviceSettings.eqLayout: EqLayout get() = EqLayout.of(this)

enum class TouchFunction(val code: Int, val label: String, val short: String, val alsoReadAs: Int? = null) {
    // The XM5 reports and expects 0x35 here; older Sony earbuds used 0x00.
    AMBIENT_SOUND_CONTROL(0x35, "Noise Control", "Ambient", alsoReadAs = 0x00),
    // LinkBuds Clip reports 0x46 for its open-ear Listening Mode preset (Standard / Voice Boost / Sound Leakage Reduction).
    LISTENING_MODE(0x46, "Listening Mode", "Listening"),
    PLAYBACK_CONTROL(0x20, "Playback Control", "Playback"),
    VOLUME_CONTROL(0x10, "Volume Control", "Volume"),
    NONE(0xff, "Not Assigned", "None");

    companion object {
        fun from(code: Int?): TouchFunction? = entries.firstOrNull { it.code == code || (code != null && it.alsoReadAs == code) }
    }
}

/** One function the earbuds offer for a touch sensor, with what each gesture then does (action to function codes). */
data class TouchOption(val function: TouchFunction, val actions: List<Pair<Int, Int>>, val code: Int = function.code)

/**
 * The earbuds' own list of what each touch sensor can do (Sony's "capability", GET 0xf0 0x03), the
 * list Sound Connect builds its menu from. Layout, as Sound Connect parses it:
 *   [f1 03 nKeys {key type defaultPreset nPresets {preset nActions nCustom
 *       {action function}*nActions {action defaultFunction n function*n}*nCustom}*}*]
 * The XM5 offers Noise Control, Playback Control and Not Assigned per side; volume is part of both
 * (tap repeatedly: left down, right up), not a function of its own.
 */
/** Touch options per side (0 left, 1 right) as the earbuds list them; null if they haven't said. */
val DeviceSettings.touchOptions: Map<Int, List<TouchOption>>?
    get() = touchCap?.let { hex -> TouchCapability.parse(ByteArray(hex.length / 2) { hex.substring(it * 2, it * 2 + 2).toInt(16).toByte() }) }

object TouchCapability {
    fun parse(p: ByteArray): Map<Int, List<TouchOption>>? = runCatching {
        fun u(i: Int) = p[i].toInt() and 0xff
        var i = 2
        val out = mutableMapOf<Int, List<TouchOption>>()
        repeat(u(i++)) {
            val key = u(i)
            i += 3 // key, key type, default preset
            val options = mutableListOf<TouchOption>()
            repeat(u(i++)) {
                val preset = u(i); val nActions = u(i + 1); val nCustom = u(i + 2)
                i += 3
                val actions = mutableListOf<Pair<Int, Int>>()
                repeat(nActions) { actions += u(i) to u(i + 1); i += 2 }
                repeat(nCustom) { actions += u(i) to u(i + 1); i += 3 + u(i + 2) }
                TouchFunction.from(preset)?.let { f -> if (options.none { it.function == f }) options += TouchOption(f, actions, preset) }
            }
            out[key] = options
        }
        out.takeIf { it.isNotEmpty() }
    }.getOrNull()

    private fun gesture(action: Int, physical: Boolean = false) = when (action) {
        0x00 -> if (physical) "Press" else "Tap"
        0x01 -> if (physical) "Double-press" else "Double-tap"
        0x02 -> if (physical) "Triple-press" else "Triple-tap"
        0x03 -> if (physical) "Press repeatedly" else "Tap repeatedly"
        0x10 -> if (physical) "Press and hold" else "Tap and hold"
        0x11 -> if (physical) "Double-press and hold" else "Double-tap and hold"
        0x21, 0x22 -> "Hold"
        else -> null
    }

    private fun result(function: Int) = when (function) {
        in 0x01..0x04, in 0x50..0x56 -> "change noise mode"
        0x58, 0x59 -> "switch listening mode"
        0x10 -> "Quick Attention"; 0x11 -> "optimise noise cancelling"
        0x20 -> "play or pause"; 0x21 -> "next track"; 0x22 -> "previous track"
        0x23 -> "volume up"; 0x24 -> "volume down"
        in 0x30..0x3b -> "voice assistant"
        0x70 -> "mute your mic"
        else -> null
    }

    private fun glyph(action: Int, physical: Boolean = false) = when (action) {
        0x00 -> "1×"; 0x01 -> "2×"; 0x02 -> "3×"
        0x03 -> if (physical) "Presses" else "Taps"
        0x10 -> "1× hold"; 0x11 -> "2× hold"; 0x21, 0x22 -> "Hold"
        else -> null
    }

    private fun short(function: Int) = when (function) {
        in 0x01..0x04, in 0x50..0x56 -> "Noise mode"
        0x58, 0x59 -> "Listening mode"
        0x10 -> "Attention"; 0x11 -> "Optimise"
        0x20 -> "Play/Pause"; 0x21 -> "Next"; 0x22 -> "Previous"
        0x23 -> "Volume up"; 0x24 -> "Volume down"
        in 0x30..0x3b -> "Assistant"
        0x70 -> "Mute"
        else -> null
    }

    /** The gestures as a short key: ("1×", "Play/Pause"), ("2×", "Next"), ... */
    fun legend(option: TouchOption, physical: Boolean = false): List<Pair<String, String>> =
        option.actions.sortedBy { it.first }.mapNotNull { (a, f) -> val g = glyph(a, physical); val r = short(f); if (g != null && r != null) g to r else null }

    /** "Tap: play or pause. Double-tap: next track. Tap repeatedly: volume down." */
    fun describe(option: TouchOption, physical: Boolean = false): String {
        val parts = option.actions.sortedBy { it.first }.mapNotNull { (a, f) -> val g = gesture(a, physical); val r = result(f); if (g != null && r != null) "$g: $r" else null }
        return if (parts.isEmpty()) (if (physical) "Button controls are off on this side." else "Touch controls are off on this side.") else parts.joinToString(". ", postfix = ".")
    }
}

enum class SpeakToChatSensitivity(val code: Int, val label: String) {
    AUTO(0x00, "Auto"), HIGH(0x01, "High"), LOW(0x02, "Low");

    companion object {
        fun from(code: Int?): SpeakToChatSensitivity? = entries.firstOrNull { it.code == code }
    }
}

enum class SpeakToChatTimeout(
    val code: Int, val label: String, val short: String,
    /** The WH-1000XM4 (MDR v1) waits longer: about 15, 30 and 60 seconds. */
    private val v1Label: String, private val v1Short: String
) {
    SHORT(0x00, "Short (about 5 seconds)", "5 sec", "Short (about 15 seconds)", "15 sec"),
    STANDARD(0x01, "Standard (about 15 seconds)", "15 sec", "Standard (about 30 seconds)", "30 sec"),
    LONG(0x02, "Long (about 30 seconds)", "30 sec", "Long (about 1 minute)", "1 min"),
    NEVER(0x03, "Never", "Never", "Never", "Never");

    fun labelFor(v1: Boolean): String = if (v1) v1Label else label
    fun shortFor(v1: Boolean): String = if (v1) v1Short else short

    companion object {
        fun from(code: Int?): SpeakToChatTimeout? = entries.firstOrNull { it.code == code }
    }
}

enum class ConnectionPriority(val code: Int, val label: String, val detail: String, val short: String) {
    SOUND_QUALITY(0x00, "Prioritise Sound Quality", "Uses LDAC when your phone supports it", "Sound Quality"),
    STABLE_CONNECTION(0x01, "Prioritise Stable Connection", "Uses SBC or AAC for a steadier connection in crowded places", "Stability"),
    /** Type 05 only (the WH-1000XM6): LE Audio. Shown when the headphones are in it, not offered. */
    LOW_LATENCY(0x02, "Low Latency", "Uses LE Audio for less delay in games and video", "Low Latency");

    /** Models without LDAC: sound quality means AAC there. */
    fun detailFor(model: EarbudModel): String {
        val noLdac = !model.supportsLdac
        return when {
            noLdac && this == SOUND_QUALITY -> "Uses AAC when your phone supports it"
            noLdac -> "Uses SBC for a steadier connection in crowded places"
            else -> detail
        }
    }

    companion object {
        fun from(code: Int?): ConnectionPriority? = entries.firstOrNull { it.code == code }
    }
}

/** How readily Auto Ambient Sound reacts (noise control type 0x19, last byte). */
enum class AutoAmbientSensitivity(val code: Int, val label: String) {
    STANDARD(0x00, "Standard"), HIGH(0x01, "High"), LOW(0x02, "Low");

    companion object {
        fun from(code: Int?): AutoAmbientSensitivity? = entries.firstOrNull { it.code == code }
    }
}

enum class NoiseCycle(val code: Int, val label: String, val short: String) {
    NC_AMBIENT_OFF(0x01, "Noise Cancelling, Ambient Sound, Off", "All Three"),
    NC_AMBIENT(0x02, "Noise Cancelling, Ambient Sound", "Cancelling, Ambient"),
    NC_OFF(0x03, "Noise Cancelling, Off", "Cancelling, Off"),
    AMBIENT_OFF(0x04, "Ambient Sound, Off", "Ambient, Off");

    companion object {
        fun from(code: Int?): NoiseCycle? = entries.firstOrNull { it.code == code }
    }
}

/** What a double or triple press of the NC/AMB button does, delivered over Sony's Service Link. */
enum class QuickAccessAction(val label: String, val shortLabel: String = label) {
    NONE("Off", "Off"),
    ANNOUNCE_BATTERY("Announce Battery Level", "Battery"),
    TOGGLE_CONNECTION_PRIORITY("Connection Priority", "Priority"),
    SWITCH_TO_LE_AUDIO("Switch to LE Audio", "LE Audio"),
    CYCLE_NOISE_CONTROL("Cycle Noise Control", "Noise Control"),
    ANNOUNCE_TIME("Announce Time", "Time"),
    TOGGLE_SPEAK_TO_CHAT("Speak-to-Chat", "Speak-to-Chat"),
    TOGGLE_MULTIPOINT("Multipoint", "Multipoint"),
    FIND_MY_PHONE("Find My Phone", "Find Phone"),
    LAUNCH_APP("Open an App…", "Open App");

    companion object {
        fun fromName(value: String?): QuickAccessAction = entries.firstOrNull { it.name == value } ?: NONE

        /** The choices to offer for [model] and its [settings]: hide unsupported LE Audio, Noise Control, and Speak-to-Chat actions. */
        fun options(model: EarbudModel, settings: DeviceSettings? = null): List<QuickAccessAction> =
            entries.filter { action ->
                when (action) {
                    SWITCH_TO_LE_AUDIO -> model.supportsLeAudio
                    CYCLE_NOISE_CONTROL -> model.hasNoiseControl && (settings == null || settings.has(Feature.NOISE_CONTROL))
                    TOGGLE_SPEAK_TO_CHAT -> model.hasSpeakToChat && (settings == null || settings.has(Feature.SPEAK_TO_CHAT))
                    else -> true
                }
            }
    }
}

/**
 * A "general setting": an on/off switch the earbuds describe themselves (Sony's GS slots 1 to 4).
 * On the XM5 these carry things like multipoint and hearing your own voice on calls.
 */
data class GeneralSetting(val slot: Int, val key: String, val on: Boolean?) {
    val title: String get() = GS_TITLES[key]?.first ?: pretty(key)
    val subtitle: String get() = subtitle(EarbudModel.active)
    fun subtitle(model: EarbudModel): String = GS_TITLES[key]?.second?.replace("{noun}", model.noun) ?: ""

    companion object {
        private val GS_TITLES = mapOf(
            "MULTIPOINT_SETTING" to ("Connect to Two Devices" to "Stay connected to your phone and another device at the same time"),
            "SIDETONE_SETTING" to ("Hear Your Voice on Calls" to "Hear yourself in your {noun} while you talk"),
            "TOUCH_PANEL_SETTING" to ("Touch Controls" to "Tap and swipe on the right ear cup to control playback and volume"),
            "TWS_ONE_SIDE_USE_NCASM_SETTING" to ("Noise Control with One Earbud" to "Keeps noise control on when you wear one earbud"),
            "FACETAP_SETTING" to ("Face Tap" to "Tap near your ear instead of on the earbud")
        )

        private fun pretty(key: String) = key.removeSuffix("_SETTING").lowercase().replace('_', ' ')
            .replaceFirstChar { it.uppercase() }
    }
}

data class DeviceSettings(
    val modelName: String? = null,
    val firmware: String? = null,
    val codec: String? = null,
    val eqPresetCode: Int? = null,
    val clearBass: Int? = null,
    val bands: List<Int>? = null,
    val dseeOn: Boolean? = null,
    val dseeType: Int = 0,
    val priority: ConnectionPriority? = null,
    val speakToChat: Boolean? = null,
    val speakToChatSensitivity: SpeakToChatSensitivity? = null,
    val speakToChatTimeout: SpeakToChatTimeout? = null,
    /** Automatic wind noise reduction (WF-1000XM4); null when the earbuds don't have the switch. */
    val windAuto: Boolean? = null,
    /** Auto Ambient Sound and its sensitivity (WH-1000XM6); null when the headphones don't have it. */
    val autoAmbient: Boolean? = null,
    val autoAmbientSensitivity: AutoAmbientSensitivity? = null,
    /** The headphones' own EQ capability and band information replies, as hex; see [EqLayout]. */
    val eqCap: String? = null,
    val eqInfo: String? = null,
    val pauseWhenRemoved: Boolean? = null,
    val autoOffWhenRemoved: Boolean? = null,
    /** Auto power off as the earbuds hold it: the option in force and the time last chosen ([AutoOff] codes). */
    val autoOffCode: Int? = null,
    val autoOffTime: Int? = null,
    /** The options these earbuds offer, from their capability reply; null until read. */
    val autoOffOptions: List<Int>? = null,
    val touchLeft: TouchFunction? = null,
    val touchRight: TouchFunction? = null,
    /** The earbuds' touch capability reply, as hex; see [TouchCapability]. */
    val touchCap: String? = null,
    /** Nod to answer a call, shake your head to decline. null if the earbuds don't offer it. */
    val headGestures: Boolean? = null,
    /** The earbuds switch between connected devices by themselves. null if they don't offer it. */
    val autoSwitch: Boolean? = null,
    val noiseCycle: NoiseCycle? = null,
    /** Quick Access shortcuts sent over BLE Service Link when the NC/AMB button is double/triple tapped. */
    val quickAccessDouble: QuickAccessAction = QuickAccessAction.NONE,
    val quickAccessTriple: QuickAccessAction = QuickAccessAction.NONE,
    /** Target package name per slot when assigned to [QuickAccessAction.LAUNCH_APP]. */
    val quickAccessDoubleApp: String? = null,
    val quickAccessTripleApp: String? = null,
    /** The Quick Access function byte assigned to each tap slot, from `f7 0d` (e.g. 0x07 maps to 0x0007 events). */
    val quickAccessDoubleId: Int? = null,
    val quickAccessTripleId: Int? = null,
    /** Service Link (`b7 10`): true = on (inverted OnOffSettingValue: 00 on, 01 off). */
    val serviceLinkOn: Boolean? = null,
    /** null until the slots have been probed once; empty means the earbuds offer none. */
    val general: List<GeneralSetting>? = null,
    val promptsOn: Boolean? = null,
    /** Sony's colour code: 0x01 Black, 0x03 Platinum Silver, 0x06 Smoky Pink. */
    val colorCode: Int? = null,
    /** The earbuds can switch between Classic and LE Audio. */
    val leModeSupported: Boolean? = null,
    /** The earbuds' own LE Audio setting is on. */
    val leOn: Boolean? = null,
    /** -2 (quietest) to +2 (loudest). */
    val promptVolume: Int? = null,
    val promptTail: Int? = null,
    /** The earbuds' own list of supported functions, table 1 and table 2, as hex (see [SupportedFunctions]). */
    val functions1: String? = null,
    val functions2: String? = null,
    /** MDR v1 headphones (the WH-1000XM4): [functions1] holds v1 codes ([FnV1]). */
    val mdrV1: Boolean = false,
    /** WH-1000XM4: what the CUSTOM button does (an index into [customButtonOptions], Sony's keys), and its general setting slot. */
    val customButton: Int? = null,
    val customButtonOptions: List<String>? = null,
    val customButtonSlot: Int = 0xd1,
    /** ULT WEAR (WH-ULT900N): last read ULT mode byte (0x00 Off, 0x01 ULT1, 0x02 ULT2) from `57 03`, preserved across EQ writes. */
    val ultMode: Int? = null,
    /** LinkBuds Clip: open-ear Listening Mode (Standard / Voice Boost / Sound Leakage Reduction). */
    val clipListeningMode: ClipListeningMode? = null,
    val readAt: Long = 0L
) {
    val eqPreset: EqPreset? get() = EqPreset.from(eqPresetCode)

    /** What the earbuds said they support; null until they've been asked. */
    internal val functions: SupportedFunctions? by lazy(LazyThreadSafetyMode.PUBLICATION) {
        SupportedFunctions.decode(functions1)?.let { SupportedFunctions(it, SupportedFunctions.decode(functions2), v1 = mdrV1) }
    }

    /** Sony's name for the upscaler: DSEE Extreme or plain DSEE. */
    val dseeName: String get() = when (EarbudModel.fromName(modelName, includeBeta = true)) {
        EarbudModel.WF_C710N,
        EarbudModel.WF_C700N,
        EarbudModel.WF_C510,
        EarbudModel.LINKBUDS_CLIP,
        EarbudModel.WF_L900,
        EarbudModel.WH_ULT900N,
        EarbudModel.WH_CH720N -> "DSEE"
        EarbudModel.WH_H910N,
        EarbudModel.WI_1000XM2 -> "DSEE HX"
        else -> "DSEE Extreme"
    }

    /**
     * True unless the earbuds' own list says they lack it (so earbuds not yet asked keep everything).
     * Open-ear models without noise control never report NOISE_CONTROL even before 06 00 arrives.
     * v1 headphones not yet asked keep only what v1 can do.
     */
    internal fun has(feature: Feature): Boolean {
        val f = functions
        if (f != null) return f.has(feature)
        if (feature == Feature.NOISE_CONTROL) {
            val m = EarbudModel.fromName(modelName, includeBeta = true)
            if (m != null && !m.hasNoiseControl) return false
        }
        return !mdrV1 || feature.v1(FnV1.ALL)
    }

    /** True only when the earbuds' own list says they have it. */
    internal fun listed(feature: Feature): Boolean = functions?.has(feature) == true

    /** True when the connected device supports Sony's Classic / LE Audio switch (`0x42`). */
    val leSwitchOffered: Boolean get() = leModeSupported == true
}

/**
 * Features SunPods shows only when the earbuds list them (Sound Connect does the same). [test] reads
 * a v2 list; [v1] a v1 one ([FnV1] codes), and is false for what v1 headphones can't do.
 */
internal enum class Feature(val test: (SupportedFunctions) -> Boolean, val v1: (Set<Int>) -> Boolean = { false }) {
    SPEAK_TO_CHAT({ it.has1(Fn.SPEAK_TO_CHAT_1, Fn.SPEAK_TO_CHAT_2) }, { FnV1.SMART_TALKING_MODE in it }),
    /**
     * Wind noise reduction: part of noise control type 0x15 (the WF-1000XM4, automatic), or v1
     * NCASM type 02 (the WH-1000XM4, in place of noise cancelling).
     */
    WIND_REDUCTION({ it.ncAsmType == 0x15 }, { FnV1.NC_ASM in it }),
    /** Auto Ambient Sound: part of noise control type 0x19 (the WH-1000XM6). */
    AUTO_AMBIENT({ it.ncAsmType == 0x19 }),
    /** Whether the model exposes any Noise Cancelling or Ambient Sound control. */
    NOISE_CONTROL({ it.ncAsmType != null }, { FnV1.NC_ASM in it }),
    /** Equaliser + ULT mode on EQEBB type 03 (ULT WEAR / WH-ULT900N). */
    EQ_ULT({ it.has1(Fn.PRESET_EQ_AND_ULT) }),
    /** LinkBuds Clip: open-ear Listening Mode (Voice Boost 0xe8 + Sound Leakage Reduction 0xe9). */
    CLIP_LISTENING_MODE({ it.has1(Fn.VOICE_CONTENTS) && it.has1(Fn.SOUND_LEAKAGE_REDUCTION) }),
    /** An equaliser that describes its own bands and presets (the WH-1000XM6's 10 bands); see [EqLayout]. */
    EQ_DESCRIBED({ it.has1(Fn.PRESET_EQ_AND_ERRORCODE) }),
    CODEC({ it.has1(Fn.CODEC_INDICATOR) }, { FnV1.CODEC_INDICATOR in it }),
    DSEE({ it.has1(Fn.UPSCALING, Fn.UPSCALING_AUTO_OFF, Fn.UPSCALING_WITH_REASON) }, { FnV1.UPSCALING in it }),
    TOUCH({ it.has1(Fn.ASSIGNABLE, Fn.ASSIGNABLE_LIMITED) }),
    // Automatic switching lives in table 2; the WF-1000XM5 lists only "not over LE Audio" (0x6f) on LE.
    AUTO_SWITCH({ it.has2(Fn.T2_LINK_AUTO_SWITCH, Fn.T2_LINK_AUTO_SWITCH_SPEAKER, Fn.T2_LINK_AUTO_SWITCH_NOT_LE) }),
    PAUSE_WHEN_REMOVED({ it.has1(Fn.PLAYBACK_BY_WEARING) }, { FnV1.CONTROL_BY_WEARING in it }),
    AUTO_OFF_WHEN_REMOVED({ it.has1(Fn.AUTO_POWER_OFF_WEARING, Fn.AUTO_POWER_OFF) }, { FnV1.AUTO_POWER_OFF in it }),
    WEARING({ it.has1(Fn.PLAYBACK_BY_WEARING, Fn.AUTO_POWER_OFF_WEARING, Fn.AUTO_POWER_OFF) }, { FnV1.CONTROL_BY_WEARING in it || FnV1.AUTO_POWER_OFF in it }),
    HEAD_GESTURES({ it.has1(Fn.HEAD_GESTURE) }),
    FIT_TEST({ it.has1(Fn.WEARING_STATUS) }),
    VOICE_ASSISTANT({ it.has1(Fn.VOICE_ASSISTANT) }),
    RESET({ it.has1(Fn.RESET) }),
    POWER_OFF({ it.has1(Fn.POWER_OFF) }, { FnV1.POWER_OFF in it }),
    LE_AUDIO_SWITCH({ it.has1(Fn.CLASSIC_LE_SETTING) }),
    VOICE_PROMPTS({ it.has2Any(Fn.T2_VOICE_GUIDANCE) }, { FnV1.VOICE_GUIDANCE in it }),
    SAFE_LISTENING({ it.has2Any(Fn.T2_SAFE_LISTENING) }),
    /** Headphones: the NC/AMB button's cycle (instead of a touch control's). v1 has no such setting. */
    NC_AMB_BUTTON({ it.has1(Fn.NC_AMB_SELECT) }),
    VOLUME_PROTECTION({ it.has2(Fn.T2_SAFE_VOLUME) }),
    /** Quick Access shortcuts (FT 0xfd) and the BLE Service Link that delivers their taps. */
    QUICK_ACCESS({ it.has1(Fn.QUICK_ACCESS) }),
}

/**
 * Automatic power off (POWER inquired type 05 "with wearing detection", or 04 by time only).
 * RET 27 tt [active, last chosen time]; SET 28 tt [active, last chosen time]; options from
 * capability 21 tt [n, option...]. The WF-1000XM5 offers only "when removed" and off; the
 * WF-C710N is expected to offer times as well.
 */
internal object AutoOff {
    const val MIN_5 = 0x00
    const val MIN_30 = 0x01
    const val MIN_60 = 0x02
    const val MIN_180 = 0x03
    const val MIN_15 = 0x04
    const val WHEN_REMOVED = 0x10
    const val DISABLED = 0x11

    val TIMES = listOf(MIN_5, MIN_15, MIN_30, MIN_60, MIN_180)

    fun label(code: Int): String = when (code) {
        MIN_5 -> "After 5 minutes"; MIN_15 -> "After 15 minutes"; MIN_30 -> "After 30 minutes"
        MIN_60 -> "After 1 hour"; MIN_180 -> "After 3 hours"
        WHEN_REMOVED -> "When removed"; DISABLED -> "Never"
        else -> "Option %02x".format(code)
    }

    fun short(code: Int): String = when (code) {
        MIN_5 -> "5 min"; MIN_15 -> "15 min"; MIN_30 -> "30 min"; MIN_60 -> "1 hour"; MIN_180 -> "3 hours"
        WHEN_REMOVED -> "When removed"; DISABLED -> "Never"
        else -> "—"
    }

    /** Options in the order to show them: times shortest first, then "when removed", then never. */
    fun ordered(options: List<Int>): List<Int> =
        TIMES.filter { it in options } + listOf(WHEN_REMOVED, DISABLED).filter { it in options }

    /** True when the earbuds offer a choice of times, not just on or off. */
    fun hasTimes(options: List<Int>?): Boolean = options != null && options.any { it in TIMES }
}

internal object SonyFeatures {
    // Command table (Sound Connect table1/Command)
    private const val CONNECT_GET_DEVICE_INFO = 0x04
    private const val COMMON_GET_STATUS = 0x12
    private const val POWER_GET_PARAM = 0x26
    private const val EQEBB_GET_PARAM = 0x56
    private const val AUDIO_GET_PARAM = 0xe6
    private const val SYSTEM_GET_CAPABILITY = 0xf0
    private const val SYSTEM_GET_PARAM = 0xf6
    private const val SYSTEM_GET_EXT_PARAM = 0xfa
    private const val GS_GET_CAPABILITY = 0xd0
    private const val GS_GET_PARAM = 0xd6
    private val GS_SLOTS = 0xd1..0xd4
    private const val GS_BOOLEAN = 0x00
    private const val GS_ON = 0x00
    private const val GS_OFF = 0x01
    private const val LANGUAGE_ENGLISH = 0x01
    /** General settings the earbuds only change after the app confirms an alert. */
    private val GS_CONFIRMED = setOf("MULTIPOINT_SETTING")

    // Inquired types
    private const val INFO_MODEL = 0x01
    private const val INFO_FIRMWARE = 0x02
    private const val COMMON_AUDIO_CODEC = 0x02
    private const val POWER_AUTO_OFF_WEARING = 0x05
    private const val POWER_AUTO_OFF = 0x04
    private const val POWER_GET_CAPABILITY = 0x20
    private const val EQ_PRESET = 0x00
    private const val EQ_PRESET_ULT = 0x03
    private const val AUDIO_CONNECTION_MODE = 0x00
    private const val AUDIO_UPSCALING = 0x01
    private const val AUDIO_CONNECTION_MODE_ALT = 0x02
    private const val AUDIO_CONNECTION_MODE_LE = 0x05
    private const val AUDIO_VOICE_CONTENTS = 0x06
    private const val AUDIO_SOUND_LEAKAGE = 0x07
    private const val EQEBB_GET_CAPABILITY = 0x50
    private const val EQEBB_GET_EXT_INFO = 0x5a
    private const val EQ_PRESET_WITH_ERRORS = 0x04
    private const val DSEE_SHORT_LAYOUT = -1

    @Volatile private var prioritySub: Int? = null
    private const val SYSTEM_PLAYBACK_BY_WEARING = 0x01
    private const val SYSTEM_ASSIGNABLE = 0x03
    private const val NCASM_GET_PARAM = 0x66
    private const val NCASM_BUTTON = 0x30
    private const val SYSTEM_SPEAK_TO_CHAT = 0x0c
    private const val SYSTEM_SPEAK_TO_CHAT_1 = 0x02
    private const val SYSTEM_HEAD_GESTURE = 0x0f
    private const val SYSTEM_T2_AUTO_SWITCH = 0x0a

    private const val AUTO_OFF_WHEN_REMOVED = 0x10
    private const val AUTO_OFF_DISABLED = 0x11

    /*
     * On a v1 session (the WH-1000XM4) every reader and setter goes to [SonyFeaturesV1] instead, and
     * what v1 headphones don't have does nothing: no v2 message may reach them.
     */

    fun readAll(s: SonyBatteryClient.SonySession, previous: DeviceSettings): DeviceSettings {
        if (s.v1) return SonyFeaturesV1.readAll(s, previous)
        val model = readString(s, INFO_MODEL)
        // Another pair of earbuds (another model, or v1 headphones before): nothing saved for the last pair applies.
        var r = if ((model != null && previous.modelName != null && model != previous.modelName) || previous.mdrV1) DeviceSettings() else previous
        val prevFirmware = previous.firmware
        val prevFunctions1 = previous.functions1
        r = r.copy(modelName = model ?: r.modelName)
        // Their own list of what they support, read every time: it changes with the connection.
        s.functions()?.let { f -> r = r.copy(functions1 = f.encode1(), functions2 = f.encode2() ?: r.functions2) }
        r = r.copy(firmware = readString(s, INFO_FIRMWARE) ?: r.firmware)
        if ((prevFirmware != null && prevFirmware != r.firmware) || (prevFunctions1 != null && prevFunctions1 != r.functions1)) {
            r = r.copy(general = null)
        }
        // Read every time (it's one short request), so it's right from the first connection in
        // setup and follows a different pair of earbuds. The app shows black until it's known.
        r = r.copy(colorCode = readColor(s) ?: r.colorCode)
        if (r.has(Feature.CODEC)) r = readCodec(s, r)
        if (r.listed(Feature.EQ_DESCRIBED) || EarbudModel.fromName(r.modelName, includeBeta = true) == EarbudModel.LINKBUDS_CLIP) {
            r = readEqLayout(s, r)
        }
        r = readEq(s, r)
        if (r.has(Feature.DSEE)) r = readDsee(s, r)
        if (r.listed(Feature.CLIP_LISTENING_MODE)) r = readClipListeningMode(s, r)
        r = readPriority(s, r)
        if (r.has(Feature.SPEAK_TO_CHAT)) r = readSpeakToChat(s, r)
        if (r.listed(Feature.WIND_REDUCTION)) r = r.copy(windAuto = (s.reportedMode?.windAuto ?: s.readMode()?.windAuto) ?: r.windAuto)
        if (r.listed(Feature.AUTO_AMBIENT)) r = withAutoAmbient(r, s.reportedMode ?: s.readMode())
        if (r.has(Feature.PAUSE_WHEN_REMOVED)) r = readPause(s, r)
        if (r.has(Feature.AUTO_OFF_WHEN_REMOVED)) r = readAutoOff(s, r)
        if (r.has(Feature.TOUCH)) r = readTouch(s, r)
        if (r.has(Feature.TOUCH)) r = readTouchCap(s, r)
        if (r.has(Feature.HEAD_GESTURES)) r = readHeadGestures(s, r)
        if (r.has(Feature.AUTO_SWITCH)) r = readAutoSwitch(s, r)
        if (r.has(Feature.TOUCH) || r.has(Feature.NC_AMB_BUTTON)) r = readNoiseCycle(s, r)
        if (r.has(Feature.QUICK_ACCESS)) r = readQuickAccess(s, r)
        r = readGeneral(s, r)
        if (r.has(Feature.VOICE_PROMPTS)) r = readPrompts(s, r)
        r = if (r.has(Feature.LE_AUDIO_SWITCH)) readLeMode(s, r) else r.copy(leModeSupported = false)
        return r.copy(readAt = System.currentTimeMillis())
    }

    private fun readPrompts(s: SonyBatteryClient.SonySession, r: DeviceSettings, patient: Boolean = false): DeviceSettings {
        val v = VoicePrompts.read(s, patient)
        return r.copy(promptsOn = v.on ?: r.promptsOn, promptVolume = v.volume ?: r.promptVolume, promptTail = v.tail ?: r.promptTail)
    }

    /*
     * Classic or LE Audio, the way Sound Connect does it (LEA table 1,
     * LEAInquiredType.CLASSIC_ONLY_LE_CLASSIC_SETTING = 0x0c):
     *   GET 0x46 [0x0c]                 -> RET 0x47 [0x0c, 0 = LE Audio on / 1 = off]
     *   SET 0x48 [0x0c, on/off, 0x00]   0x00 = change the setting and the connection method
     *   GET_CAPABILITY 0x40 [0x00]      -> RET 0x41 [0x00, 3 x 17 char addresses]: the earbuds'
     *                                      addresses, including the LE ones Android may need to pair
     */
    private const val LEA_GET_CAPABILITY = 0x40
    private const val LEA_GET_PARAM = 0x46
    private const val LEA_CLASSIC_LE = 0x0c

    private fun readLeMode(s: SonyBatteryClient.SonySession, r: DeviceSettings): DeviceSettings {
        if (r.leModeSupported == false) return r
        val p = s.request(bytes(LEA_GET_PARAM, LEA_CLASSIC_LE), timeoutMs = 700) ?: return r.copy(leModeSupported = r.leModeSupported ?: false)
        return r.copy(leModeSupported = true, leOn = if (p.size >= 3) u(p[2]) == 0 else r.leOn)
    }

    /** The earbuds' own connection setting: true = LE Audio, false = Classic only, null = no answer. */
    fun readLeOn(s: SonyBatteryClient.SonySession): Boolean? {
        if (s.v1) return null // no LE Audio on v1 headphones
        val p = s.request(bytes(LEA_GET_PARAM, LEA_CLASSIC_LE), timeoutMs = 1_500) ?: return null
        return if (p.size >= 3) u(p[2]) == 0 else null
    }

    /** The device's Bluetooth addresses (Classic and LE), parsing 2-address headphones and 3-address earbuds. */
    fun leAddresses(s: SonyBatteryClient.SonySession): List<String> {
        if (s.v1) return emptyList()
        val p = s.request(bytes(LEA_GET_CAPABILITY, 0x00), timeoutMs = 1_000) ?: return emptyList()
        if (p.size < 19) return emptyList()
        return (2..p.size - 17 step 17).map { String(p, it, 17, Charsets.US_ASCII) }.filter { Regex("([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}").matches(it) }
    }

    /**
     * Turns the earbuds' LE Audio Priority on or off the way Sound Connect does: SET with "change the
     * setting and the connection method" when this phone can use LE Audio (the setting only
     * otherwise), then confirm the alert the earbuds send. Returns true once the earbuds have taken
     * the change; they then disconnect and come back in the new mode.
     */
    fun setLeAudio(s: SonyBatteryClient.SonySession, r: DeviceSettings, on: Boolean, phoneSupportsLe: Boolean = true): Boolean {
        if (s.v1) return false
        // Going to Classic the earbuds answer with alert 0x2e (they'll drop the link and wait in
        // Classic pairing mode); going to LE with 0x09. Either way nothing happens until it's
        // confirmed, so try twice before giving up.
        repeat(2) { attempt ->
            val alert = s.withConfirmation(timeoutMs = 3_500) {
                s.command(bytes(LEA_GET_PARAM + 2, LEA_CLASSIC_LE, if (on) 0x00 else 0x01, if (phoneSupportsLe) 0x00 else 0x01))
            }
            if (alert != null) return true
            // No alert seen, yet the earbuds can still be holding the change until it's confirmed
            // (seen over both LE and Classic). Answering the alert they'd have sent applies it:
            // they report the new setting (0x49 0x0c), then drop the link to switch.
            android.util.Log.i("SunPods", "LE Audio switch attempt ${attempt + 1}: no alert, confirming anyway")
            val applied = runCatching {
                s.send(bytes(0x98, 0x00, if (on) 0x09 else 0x2e, 0x01))
                s.waitFor(1_500) { it.type == SonyProtocol.DATA_MDR && it.payload.size >= 3 && u(it.payload[0]) == LEA_GET_PARAM + 3 && u(it.payload[1]) == LEA_CLASSIC_LE }
                    ?.let { (u(it.payload[2]) == 0) == on }
            }.getOrElse { true } // the link dropping right away means it switched
            if (applied == true) return true
            // Still nothing: the earbuds either applied it straight away or dropped it, so ask.
            val p = runCatching { s.request(bytes(LEA_GET_PARAM, LEA_CLASSIC_LE), timeoutMs = 800) }.getOrNull()
            if (p != null && p.size >= 3 && (u(p[2]) == 0) == on) return true
            android.util.Log.i("SunPods", "LE Audio switch attempt ${attempt + 1}: no alert, earbuds report ${p?.joinToString(" ") { "%02x".format(it.toInt() and 0xff) }}")
        }
        return false
    }

    fun setPrompts(s: SonyBatteryClient.SonySession, r: DeviceSettings, on: Boolean): DeviceSettings {
        // VoicePrompts writes the v1 form itself ([48 01 01 v], 01 = on).
        val sent = VoicePrompts.setOn(s, on)
        // If the read-back doesn't come, the earbuds acknowledged the change: show what was set.
        return readPrompts(s, if (sent) r.copy(promptsOn = on) else r, patient = true)
    }

    fun setPromptVolume(s: SonyBatteryClient.SonySession, r: DeviceSettings, volume: Int): DeviceSettings {
        if (s.v1) return r // no prompt volume on v1 headphones
        val ok = VoicePrompts.setVolume(s, volume, r.promptTail)
        return readPrompts(s, if (ok) r.copy(promptVolume = volume) else r, patient = true)
    }

    /**
     * Asks each slot what it is once (unused slots stay silent, so that probe is kept short and
     * remembered), then reads the current value of the ones that are on/off switches.
     */
    private fun readGeneral(s: SonyBatteryClient.SonySession, r: DeviceSettings): DeviceSettings {
        val known = r.general ?: GS_SLOTS.mapNotNull { slot ->
            val p = s.request(bytes(GS_GET_CAPABILITY, slot, LANGUAGE_ENGLISH), timeoutMs = 600) ?: return@mapNotNull null
            // [ret, slot, type, format, titleLen, title...]
            if (p.size < 5 || u(p[2]) != GS_BOOLEAN) return@mapNotNull null
            val len = u(p[4]).coerceAtMost(p.size - 5)
            val key = String(p, 5, len, Charsets.US_ASCII).trim()
            if (key.isBlank()) null else GeneralSetting(slot, key, null)
        }
        return r.copy(general = known.map { g -> g.copy(on = readGeneralValue(s, g.slot) ?: g.on) })
    }

    private fun readGeneralValue(s: SonyBatteryClient.SonySession, slot: Int): Boolean? {
        val p = s.request(bytes(GS_GET_PARAM, slot)) ?: return null
        // [ret, slot, type, value] with 0 = on, 1 = off
        if (p.size < 4 || u(p[2]) != GS_BOOLEAN) return null
        return when (u(p[3])) { GS_ON -> true; GS_OFF -> false; else -> null }
    }

    fun setGeneral(s: SonyBatteryClient.SonySession, r: DeviceSettings, slot: Int, on: Boolean): DeviceSettings {
        if (s.v1) return SonyFeaturesV1.setGeneral(s, r, slot, on)
        val write ={ s.command(bytes(GS_GET_PARAM + 2, slot, GS_BOOLEAN, if (on) GS_ON else GS_OFF)); Unit }
        // Settings that make the earbuds reconnect, like Connect to Two Devices, wait for the app to confirm.
        if (r.general?.firstOrNull { it.slot == slot }?.key in GS_CONFIRMED) s.withConfirmation { write() } else write()
        // The earbuds may drop the link to apply it, so a failed read keeps the value just set.
        val value = runCatching { readGeneralValue(s, slot) }.getOrNull()
        return r.copy(general = r.general?.map { if (it.slot == slot) it.copy(on = value ?: on) else it })
    }

    // ---- readers ----

    /** Colour, model and firmware: the same CONNECT messages (04 tt) on v1 and v2. */
    internal fun readColor(s: SonyBatteryClient.SonySession): Int? {
        val p = s.request(bytes(CONNECT_GET_DEVICE_INFO, 0x03), timeoutMs = 700) ?: return null
        return if (p.size >= 4) u(p[3]) else null
    }

    internal fun readString(s: SonyBatteryClient.SonySession, type: Int): String? {
        val p = s.request(bytes(CONNECT_GET_DEVICE_INFO, type)) ?: return null
        if (p.size < 4) return null
        val length = u(p[2]).coerceAtMost(p.size - 3)
        return String(p, 3, length, Charsets.US_ASCII).trim().ifBlank { null }
    }

    /** Re-reads just the codec now and then during background refreshes (battery health uses it). */
    fun refreshCodec(context: android.content.Context, s: SonyBatteryClient.SonySession) {
        val p = context.getSharedPreferences("battery_health", android.content.Context.MODE_PRIVATE)
        val now = System.currentTimeMillis()
        if (now - p.getLong("codec_at", 0L) < 30 * 60_000L) return
        p.edit().putLong("codec_at", now).apply()
        val stored = SettingsStore.load(context)
        val next = readCodec(s, stored)
        if (next.codec != stored.codec) SettingsStore.save(context, next)
    }

    internal fun readCodec(s: SonyBatteryClient.SonySession, r: DeviceSettings): DeviceSettings {
        if (s.v1) return SonyFeaturesV1.readCodec(s, r)
        val p = s.request(bytes(COMMON_GET_STATUS, COMMON_AUDIO_CODEC)) ?: return r
        if (p.size < 3) return r
        return r.copy(codec = codecName(u(p[2])))
    }

    /** Sony's codec codes, the same on v1 and v2. */
    internal fun codecName(code: Int): String? = when (code) {
        0x01 -> "SBC"
        0x02 -> "AAC"
        0x10 -> "LDAC"
        0x20 -> "aptX"
        0x21 -> "aptX HD"
        0x30 -> "LC3"
        0x00 -> null
        else -> "Other"
    }

    /**
     * The headphones' own EQ (see [EqLayout]): the presets and their names every time (user presets
     * can be renamed), the band frequencies once, since they never change.
     */
    private fun readEqLayout(s: SonyBatteryClient.SonySession, r: DeviceSettings): DeviceSettings {
        val cap = (
            (if (r.listed(Feature.EQ_DESCRIBED)) {
                s.request(bytes(EQEBB_GET_CAPABILITY, EQ_PRESET_WITH_ERRORS, LANGUAGE_ENGLISH), timeoutMs = 1_000)
                    ?.takeIf { EqLayout.parseCapability(it) != null }
            } else null)
                ?: s.request(bytes(EQEBB_GET_CAPABILITY, EQ_PRESET, LANGUAGE_ENGLISH), timeoutMs = 1_000)
                    ?.takeIf { EqLayout.parseCapability(it) != null }
            )
        val info = r.eqInfo ?: s.request(bytes(EQEBB_GET_EXT_INFO, EQ_PRESET), timeoutMs = 1_000)
            ?.takeIf { EqLayout.parseBands(it) != null }?.let(::hex)
        return r.copy(eqCap = cap?.let(::hex) ?: r.eqCap, eqInfo = info)
    }

    private fun readEq(s: SonyBatteryClient.SonySession, r: DeviceSettings): DeviceSettings {
        val ult = r.listed(Feature.EQ_ULT)
        val p = s.request(bytes(EQEBB_GET_PARAM, if (ult) EQ_PRESET_ULT else EQ_PRESET)) ?: return r
        val countIdx = if (ult) 4 else 3
        if (p.size < countIdx) return r
        val preset = u(p[2])
        val ultMode = if (ult) u(p[3]) else r.ultMode
        val count = if (p.size > countIdx) u(p[countIdx]) else 0
        val layout = r.eqLayout
        val validCount = if (layout.described) count == layout.count else count >= layout.count
        if (!validCount || p.size < countIdx + 1 + layout.count) return r.copy(eqPresetCode = preset, ultMode = ultMode)
        val values = (0 until layout.count).map { (u(p[countIdx + 1 + it]) - layout.offset).coerceIn(layout.min, layout.max) }
        return if (layout.clearBass) r.copy(eqPresetCode = preset, clearBass = values[0], bands = values.drop(1), ultMode = ultMode)
        else r.copy(eqPresetCode = preset, clearBass = null, bands = values, ultMode = ultMode)
    }

    private fun readUltMode(s: SonyBatteryClient.SonySession): Int? =
        s.request(bytes(EQEBB_GET_PARAM, EQ_PRESET_ULT), timeoutMs = 700)
            ?.takeIf { it.size >= 4 }?.let { u(it[3]) }

    private fun readClipListeningMode(s: SonyBatteryClient.SonySession, r: DeviceSettings): DeviceSettings {
        // Sound Connect OnOffSettingValue: 0x00 = ON, 0x01 = OFF.
        val voice = s.request(bytes(AUDIO_GET_PARAM, AUDIO_VOICE_CONTENTS), timeoutMs = 700)
            ?.takeIf { it.size >= 3 }?.let { u(it[2]) == 0x00 }
        val leakage = s.request(bytes(AUDIO_GET_PARAM, AUDIO_SOUND_LEAKAGE), timeoutMs = 700)
            ?.takeIf { it.size >= 3 }?.let { u(it[2]) == 0x00 }
        val mode = when {
            voice == true -> ClipListeningMode.VOICE_BOOST
            leakage == true -> ClipListeningMode.SOUND_LEAKAGE
            voice == false || leakage == false -> ClipListeningMode.STANDARD
            else -> r.clipListeningMode
        }
        return r.copy(clipListeningMode = mode)
    }

    fun setClipListeningMode(s: SonyBatteryClient.SonySession, r: DeviceSettings, mode: ClipListeningMode): DeviceSettings {
        if (s.v1 || !r.listed(Feature.CLIP_LISTENING_MODE)) return r
        val ok = when (mode) {
            ClipListeningMode.STANDARD -> {
                val a = s.command(bytes(AUDIO_GET_PARAM + 2, AUDIO_VOICE_CONTENTS, 0x01))
                val b = s.command(bytes(AUDIO_GET_PARAM + 2, AUDIO_SOUND_LEAKAGE, 0x01))
                a || b
            }
            ClipListeningMode.VOICE_BOOST -> {
                if (r.clipListeningMode == ClipListeningMode.SOUND_LEAKAGE) {
                    s.command(bytes(AUDIO_GET_PARAM + 2, AUDIO_SOUND_LEAKAGE, 0x01))
                }
                s.command(bytes(AUDIO_GET_PARAM + 2, AUDIO_VOICE_CONTENTS, 0x00))
            }
            ClipListeningMode.SOUND_LEAKAGE -> {
                if (r.clipListeningMode == ClipListeningMode.VOICE_BOOST) {
                    s.command(bytes(AUDIO_GET_PARAM + 2, AUDIO_VOICE_CONTENTS, 0x01))
                }
                s.command(bytes(AUDIO_GET_PARAM + 2, AUDIO_SOUND_LEAKAGE, 0x00))
            }
        }
        return readClipListeningMode(s, if (ok) r.copy(clipListeningMode = mode) else r)
    }

    /** ULT WEAR (WH-ULT900N): sets ULT bass boost (0x00 Off, 0x01 ULT1, 0x02 ULT2) without changing EQ preset/bands. */
    fun setUltMode(s: SonyBatteryClient.SonySession, r: DeviceSettings, ultMode: Int): DeviceSettings {
        if (s.v1 || !r.listed(Feature.EQ_ULT)) return r
        val clamped = ultMode.coerceIn(0, 2)
        val preset = r.eqPresetCode ?: readEq(s, r).eqPresetCode ?: return r
        val ok = s.command(bytes(EQEBB_GET_PARAM + 2, EQ_PRESET_ULT, preset, clamped, 0x00))
        return readEq(s, if (ok) r.copy(ultMode = clamped) else r)
    }

    private fun readDsee(s: SonyBatteryClient.SonySession, r: DeviceSettings): DeviceSettings {
        val p = s.request(bytes(AUDIO_GET_PARAM, AUDIO_UPSCALING)) ?: return r
        // Two layouts exist in the wild: [cmd, 01, on] and [cmd, 01, type, on].
        return when {
            p.size == 3 -> r.copy(dseeType = DSEE_SHORT_LAYOUT, dseeOn = u(p[2]) == 1)
            p.size >= 4 -> r.copy(dseeType = u(p[2]), dseeOn = u(p[3]) == 1)
            else -> r
        }
    }

    /**
     * Sound quality mode on type 05 (CONNECTION_MODE_CLASSIC_AUDIO_LE_AUDIO, listed as 0xe7), as Sound
     * Connect drives it: [e7 05 mode], SET [e8 05 mode 00]; 00 sound quality, 01 stable, 02 low latency
     * (LE Audio). The WF-1000XM5 lists 0xe7 too, but keeps the probe below, the way it was tested,
     * until its type 05 has been checked on real earbuds.
     */
    private fun priorityOnType05(r: DeviceSettings): Boolean =
        r.functions?.has1(Fn.CONNECTION_MODE_CLASSIC_LE) == true &&
            (EarbudModel.fromName(r.modelName) ?: EarbudModel.active) != EarbudModel.WF_1000XM5

    private fun readPriority(s: SonyBatteryClient.SonySession, r: DeviceSettings): DeviceSettings {
        if (priorityOnType05(r)) {
            val p = s.request(bytes(AUDIO_GET_PARAM, AUDIO_CONNECTION_MODE_LE), 1_000) ?: return r
            return if (p.size >= 3) r.copy(priority = ConnectionPriority.from(u(p[2])) ?: r.priority) else r
        }
        // Sony's table names this CONNECTION_MODE (0x00); Gadgetbridge drives it as 0x02.
        // Use whichever the earbuds answer and remember it for writes.
        val candidates = prioritySub?.let { listOf(it) } ?: listOf(AUDIO_CONNECTION_MODE, AUDIO_CONNECTION_MODE_ALT)
        for (sub in candidates) {
            val p = s.request(bytes(AUDIO_GET_PARAM, sub), 1_000) ?: continue
            // Low latency exists only on type 05; here 02 is a value these types don't define.
            val value = ConnectionPriority.from(u(p[p.size - 1]))?.takeIf { it != ConnectionPriority.LOW_LATENCY } ?: continue
            if (p.size < 3) continue
            prioritySub = sub
            return r.copy(priority = value)
        }
        return r
    }

    /** Speak-to-Chat's type: 0x02 on earbuds that list only the older function (the WF-1000XM4), else 0x0c. */
    private fun stcType(r: DeviceSettings): Int =
        if (r.functions?.let { it.has1(Fn.SPEAK_TO_CHAT_1) && !it.has1(Fn.SPEAK_TO_CHAT_2) } == true) SYSTEM_SPEAK_TO_CHAT_1 else SYSTEM_SPEAK_TO_CHAT

    private fun readSpeakToChat(s: SonyBatteryClient.SonySession, r: DeviceSettings): DeviceSettings {
        var next = r
        val type = stcType(r)
        s.request(bytes(SYSTEM_GET_PARAM, type))?.let { p ->
            if (p.size >= 3) next = next.copy(speakToChat = u(p[2]) == 0)
        }
        s.request(bytes(SYSTEM_GET_EXT_PARAM, type))?.let { p ->
            // Type 02 has voice focus between sensitivity and time: [c 02 sens voiceFocus time].
            if (type == SYSTEM_SPEAK_TO_CHAT_1 && p.size >= 5) next = next.copy(
                speakToChatSensitivity = SpeakToChatSensitivity.from(u(p[2])),
                speakToChatTimeout = SpeakToChatTimeout.from(u(p[4]))
            ) else if (p.size >= 4) next = next.copy(
                speakToChatSensitivity = SpeakToChatSensitivity.from(u(p[p.size - 2])),
                speakToChatTimeout = SpeakToChatTimeout.from(u(p[p.size - 1]))
            )
        }
        return next
    }

    private fun readPause(s: SonyBatteryClient.SonySession, r: DeviceSettings): DeviceSettings {
        val p = s.request(bytes(SYSTEM_GET_PARAM, SYSTEM_PLAYBACK_BY_WEARING)) ?: return r
        if (p.size < 3) return r
        return r.copy(pauseWhenRemoved = u(p[2]) == 0)
    }

    /** Type 05 (with wearing detection) when listed, else 04 (time only). */
    private fun autoOffType(r: DeviceSettings): Int =
        r.functions?.let { if (!it.has1(Fn.AUTO_POWER_OFF_WEARING) && it.has1(Fn.AUTO_POWER_OFF)) POWER_AUTO_OFF else null } ?: POWER_AUTO_OFF_WEARING

    private fun readAutoOff(s: SonyBatteryClient.SonySession, r: DeviceSettings): DeviceSettings {
        val type = autoOffType(r)
        // The options never change for a pair, so ask once: [21, type, n, option...].
        val options = r.autoOffOptions ?: s.request(bytes(POWER_GET_CAPABILITY, type), timeoutMs = 700)
            ?.takeIf { it.size >= 3 && it.size >= 3 + u(it[2]) }?.let { c -> (0 until u(c[2])).map { u(c[3 + it]) } }
        val p = s.request(bytes(POWER_GET_PARAM, type)) ?: return r.copy(autoOffOptions = options)
        if (p.size < 3) return r.copy(autoOffOptions = options)
        val active = u(p[2])
        return r.copy(
            autoOffWhenRemoved = active == AUTO_OFF_WHEN_REMOVED,
            autoOffCode = active,
            autoOffTime = if (p.size >= 4) u(p[3]) else r.autoOffTime,
            autoOffOptions = options
        )
    }

    private fun readTouch(s: SonyBatteryClient.SonySession, r: DeviceSettings): DeviceSettings {
        val p = s.request(bytes(SYSTEM_GET_PARAM, SYSTEM_ASSIGNABLE)) ?: return r
        android.util.Log.i("SunPods", "Touch controls reported: " + p.joinToString(" ") { "%02x".format(it.toInt() and 0xff) })
        if (p.size < 5) return r
        // A side the earbuds report with a code we don't know keeps its last known value.
        return r.copy(
            touchLeft = TouchFunction.from(u(p[3])) ?: r.touchLeft,
            touchRight = TouchFunction.from(u(p[4])) ?: r.touchRight
        )
    }

    // Head gestures for calls: [f7, 0f, 0 on / 1 off]
    private fun readHeadGestures(s: SonyBatteryClient.SonySession, r: DeviceSettings, patient: Boolean = false): DeviceSettings {
        val p = s.request(bytes(SYSTEM_GET_PARAM, SYSTEM_HEAD_GESTURE), timeoutMs = if (patient) 2_000 else 700) ?: return r
        return if (p.size >= 3) r.copy(headGestures = u(p[2]) == 0x00) else r
    }

    fun setHeadGestures(s: SonyBatteryClient.SonySession, r: DeviceSettings, on: Boolean): DeviceSettings {
        if (s.v1) return r
        val ok = s.command(bytes(SYSTEM_GET_PARAM + 2, SYSTEM_HEAD_GESTURE, if (on) 0x00 else 0x01))
        return readHeadGestures(s, if (ok) r.copy(headGestures = on) else r, patient = true)
    }

    // Automatic device switching, table 2: GET f6 0a -> [f7, 0a, 0 on / 1 off, 0, 0, address text]
    private fun readAutoSwitch(s: SonyBatteryClient.SonySession, r: DeviceSettings, patient: Boolean = false): DeviceSettings {
        val p = s.request(bytes(SYSTEM_GET_PARAM, SYSTEM_T2_AUTO_SWITCH), timeoutMs = if (patient) 2_000 else 700, type = SonyProtocol.DATA_MDR_NO2) ?: return r
        return if (p.size >= 3) r.copy(autoSwitch = u(p[2]) == 0x00) else r
    }

    fun setAutoSwitch(s: SonyBatteryClient.SonySession, r: DeviceSettings, on: Boolean): DeviceSettings {
        if (s.v1) return r
        val ok = s.command(bytes(SYSTEM_GET_PARAM + 2, SYSTEM_T2_AUTO_SWITCH, if (on) 0x00 else 0x01, 0x00, 0x00), type = SonyProtocol.DATA_MDR_NO2)
        return readAutoSwitch(s, if (ok) r.copy(autoSwitch = on) else r, patient = true)
    }

    /** Turns the earbuds off, like holding both sensors: POWER_SET_STATUS [03 power off, 01 by the user]. */
    fun powerOff(s: SonyBatteryClient.SonySession) {
        if (s.v1) return SonyFeaturesV1.powerOff(s)
        s.send(bytes(0x24, 0x03, 0x01))
    }

    private fun readTouchCap(s: SonyBatteryClient.SonySession, r: DeviceSettings): DeviceSettings {
        val p = s.request(bytes(SYSTEM_GET_CAPABILITY, SYSTEM_ASSIGNABLE), timeoutMs = 700) ?: return r
        if (TouchCapability.parse(p) == null) return r
        return r.copy(touchCap = hex(p))
    }

    // Which modes a tap on a "noise control" earbud cycles through: [fb, 03, 01, 00, 01, 00, mode]
    private fun readNoiseCycle(s: SonyBatteryClient.SonySession, r: DeviceSettings): DeviceSettings {
        if (r.has(Feature.NC_AMB_BUTTON)) {
            // Headphones: the NC/AMB button's cycle, 66 30 -> 67 30 [cycle].
            val p = s.request(bytes(NCASM_GET_PARAM, NCASM_BUTTON)) ?: return r
            return if (p.size >= 3) r.copy(noiseCycle = NoiseCycle.from(u(p[2])) ?: r.noiseCycle) else r
        }
        val p = s.request(bytes(SYSTEM_GET_EXT_PARAM, SYSTEM_ASSIGNABLE)) ?: return r
        if (p.size != 7) return r
        return r.copy(noiseCycle = NoiseCycle.from(u(p[6])) ?: r.noiseCycle)
    }

    fun setNoiseCycle(s: SonyBatteryClient.SonySession, r: DeviceSettings, cycle: NoiseCycle): DeviceSettings {
        if (s.v1) return r // the CUSTOM button's cycle is fixed on v1 headphones
        val ok = if (r.has(Feature.NC_AMB_BUTTON)) s.command(bytes(NCASM_GET_PARAM + 2, NCASM_BUTTON, cycle.code)) else {
            // Send back the preset byte the earbuds report here (the WF-1000XM5 reports 00), as Sound Connect does.
            val preset = s.request(bytes(SYSTEM_GET_EXT_PARAM, SYSTEM_ASSIGNABLE))?.takeIf { it.size == 7 }?.let { u(it[3]) }
                ?: TouchFunction.AMBIENT_SOUND_CONTROL.code
            s.command(bytes(SYSTEM_GET_EXT_PARAM + 2, SYSTEM_ASSIGNABLE, 0x01, preset, 0x01, 0x00, cycle.code))
        }
        return readNoiseCycle(s, if (ok) r.copy(noiseCycle = cycle) else r)
    }

    // Quick Access (FT 0xfd, type 0d) and Service Link (FT 0xb2, type 10):
    //   capability f0 0d -> f1 0d key type n {action default m b1..bm}*n
    //   slots      f6 0d -> f7 0d n b1..bn; SET f8 0d n b1..bn (one function byte per tap slot)
    //   Service Link b6 10 -> b7 10 onoff; SET b8 10 onoff (OnOffSettingValue is inverted: 00 on, 01 off)
    private fun readQuickAccess(s: SonyBatteryClient.SonySession, r: DeviceSettings): DeviceSettings {
        var next = r
        val slots = QuickAccessMdr.readSlots(s)
        if (slots != null) {
            if (slots.size >= 2) next = next.copy(quickAccessDoubleId = slots[0], quickAccessTripleId = slots[1])
            else if (slots.size == 1) next = next.copy(quickAccessDoubleId = slots[0])
        }
        QuickAccessMdr.readServiceLink(s)?.let { next = next.copy(serviceLinkOn = it) }
        return next
    }

    // ---- writers (each returns settings re-read from the earbuds) ----

    fun setEqPreset(s: SonyBatteryClient.SonySession, r: DeviceSettings, preset: EqPreset): DeviceSettings =
        setEqPreset(s, r, preset.code)

    /** A preset by its code, from [EqLayout.presets]: [58 00 preset 00] keeps the preset's own bands. */
    fun setEqPreset(s: SonyBatteryClient.SonySession, r: DeviceSettings, code: Int): DeviceSettings {
        if (s.v1) return SonyFeaturesV1.setEqPreset(s, r, EqPreset.from(code) ?: EqPreset.MANUAL)
        val payload = if (r.listed(Feature.EQ_ULT)) {
            val ult = r.ultMode ?: readUltMode(s) ?: return r
            bytes(EQEBB_GET_PARAM + 2, EQ_PRESET_ULT, code, ult, 0x00)
        } else {
            bytes(EQEBB_GET_PARAM + 2, EQ_PRESET, code, 0x00)
        }
        val ok = s.command(payload)
        return readEq(s, if (ok) r.copy(eqPresetCode = code) else r)
    }

    /**
     * Sets the bands of the editable preset in use (else Custom / Manual, 0xa0), in dB. [clearBass]
     * only on layouts that have it; [bands] are the rest, as many as [EqLayout.bandCount].
     */
    fun setEqBands(s: SonyBatteryClient.SonySession, r: DeviceSettings, clearBass: Int?, bands: List<Int>): DeviceSettings {
        if (s.v1) return SonyFeaturesV1.setEqBands(s, r, clearBass ?: 0, bands)
        val layout = r.eqLayout
        require(bands.size == layout.bandCount) {
            "This model has ${layout.bandCount} EQ bands"
        }
        val target = r.eqPresetCode?.takeIf(layout::isEditable) ?: EqPreset.MANUAL.code
        val dbs = (if (layout.clearBass) listOf(clearBass ?: 0) else emptyList()) + bands
        val values = dbs.map { it.coerceIn(layout.min, layout.max) + layout.offset }
        val payload = if (r.listed(Feature.EQ_ULT)) {
            val ult = r.ultMode ?: readUltMode(s) ?: return r
            bytes(EQEBB_GET_PARAM + 2, EQ_PRESET_ULT, target, ult, values.size, *values.toIntArray())
        } else {
            bytes(EQEBB_GET_PARAM + 2, EQ_PRESET, target, values.size, *values.toIntArray())
        }
        val ok = s.command(payload)
        val updated = if (ok) r.copy(
            eqPresetCode = target,
            clearBass = if (layout.clearBass) clearBass ?: 0 else null,
            bands = bands
        ) else r
        return readEq(s, updated)
    }

    fun setDsee(s: SonyBatteryClient.SonySession, r: DeviceSettings, on: Boolean): DeviceSettings {
        if (s.v1) return SonyFeaturesV1.setDsee(s, r, on)
        val value = if (on) 1 else 0
        val ok = s.command(
            if (r.dseeType == DSEE_SHORT_LAYOUT) bytes(AUDIO_GET_PARAM + 2, AUDIO_UPSCALING, value)
            else bytes(AUDIO_GET_PARAM + 2, AUDIO_UPSCALING, r.dseeType, value)
        )
        return readDsee(s, if (ok) r.copy(dseeOn = on) else r)
    }

    fun setPriority(s: SonyBatteryClient.SonySession, r: DeviceSettings, priority: ConnectionPriority): DeviceSettings {
        if (s.v1) return SonyFeaturesV1.setPriority(s, r, priority)
        // With Connect to Two Devices on, a change of codec priority can need confirming too.
        s.withConfirmation(timeoutMs = 1_200) {
            // Type 05 has one more byte, which Sound Connect always sends as 00.
            if (priorityOnType05(r)) s.command(bytes(AUDIO_GET_PARAM + 2, AUDIO_CONNECTION_MODE_LE, priority.code, 0x00))
            else s.command(bytes(AUDIO_GET_PARAM + 2, prioritySub ?: AUDIO_CONNECTION_MODE_ALT, priority.code))
        }
        return runCatching { readPriority(s, r) }.getOrDefault(r.copy(priority = priority))
    }

    fun setSpeakToChat(s: SonyBatteryClient.SonySession, r: DeviceSettings, on: Boolean): DeviceSettings {
        if (s.v1) return SonyFeaturesV1.setSpeakToChat(s, r, on)
        val ok = s.command(bytes(SYSTEM_GET_PARAM + 2, stcType(r), if (on) 0x00 else 0x01, 0x01))
        return readSpeakToChat(s, if (ok) r.copy(speakToChat = on) else r)
    }

    fun setSpeakToChatConfig(
        s: SonyBatteryClient.SonySession,
        r: DeviceSettings,
        sensitivity: SpeakToChatSensitivity,
        timeout: SpeakToChatTimeout
    ): DeviceSettings {
        if (s.v1) return SonyFeaturesV1.setSpeakToChatConfig(s, r, sensitivity, timeout)
        val type = stcType(r)
        val current = s.request(bytes(SYSTEM_GET_EXT_PARAM, type))
        // Type 02: [fc 02 sens voiceFocus time], voice focus sent back as the earbuds report it (01 off).
        val payload = if (type == SYSTEM_SPEAK_TO_CHAT_1) bytes(
            SYSTEM_GET_EXT_PARAM + 2, type, sensitivity.code, current?.takeIf { it.size >= 5 }?.let { u(it[3]) } ?: 0x01, timeout.code
        // Echo whatever prefix the earbuds report and replace the two trailing fields.
        ) else if (current != null && current.size >= 4) current.copyOf().also {
            it[0] = (SYSTEM_GET_EXT_PARAM + 2).toByte()
            it[it.size - 2] = sensitivity.code.toByte()
            it[it.size - 1] = timeout.code.toByte()
        } else bytes(SYSTEM_GET_EXT_PARAM + 2, SYSTEM_SPEAK_TO_CHAT, sensitivity.code, timeout.code)
        val ok = s.command(payload)
        return readSpeakToChat(s, if (ok) r.copy(speakToChatSensitivity = sensitivity, speakToChatTimeout = timeout) else r)
    }

    fun setWindReduction(s: SonyBatteryClient.SonySession, r: DeviceSettings, on: Boolean): DeviceSettings {
        if (s.v1) return SonyFeaturesV1.setWindReduction(s, r, on)
        val now = s.readMode() ?: throw EarbudsUnavailableException("Couldn't read noise control. Make sure your ${EarbudModel.active.noun} are connected and try again.")
        s.setAmbientSoundMode(now.mode, now.ambientLevel, now.focusOnVoice, windAuto = on)
        return r.copy(windAuto = s.reportedMode?.windAuto ?: on)
    }

    private fun withAutoAmbient(r: DeviceSettings, m: SonyBatteryClient.ModeReport?): DeviceSettings = r.copy(
        autoAmbient = m?.autoAmbient ?: r.autoAmbient,
        autoAmbientSensitivity = AutoAmbientSensitivity.from(m?.naSens) ?: r.autoAmbientSensitivity
    )

    private inline fun updateAutoAmbient(
        s: SonyBatteryClient.SonySession,
        update: DeviceSettings,
        change: (SonyBatteryClient.ModeReport) -> Unit
    ): DeviceSettings {
        val now = s.readMode() ?: throw EarbudsUnavailableException("Couldn't read noise control. Make sure your ${EarbudModel.active.noun} are connected and try again.")
        change(now)
        return withAutoAmbient(update, s.reportedMode ?: s.readMode())
    }

    /** Auto Ambient Sound on or off; the mode, level and focus go back as the headphones report them. */
    fun setAutoAmbient(s: SonyBatteryClient.SonySession, r: DeviceSettings, on: Boolean): DeviceSettings =
        updateAutoAmbient(s, r.copy(autoAmbient = on)) { now ->
            s.setAmbientSoundMode(now.mode, now.ambientLevel, now.focusOnVoice, autoAmbient = on)
        }

    fun setAutoAmbientSensitivity(s: SonyBatteryClient.SonySession, r: DeviceSettings, sensitivity: AutoAmbientSensitivity): DeviceSettings =
        updateAutoAmbient(s, r.copy(autoAmbientSensitivity = sensitivity)) { now ->
            s.setAmbientSoundMode(now.mode, now.ambientLevel, now.focusOnVoice, autoAmbientSensitivity = sensitivity.code)
        }

    fun setPauseWhenRemoved(s: SonyBatteryClient.SonySession, r: DeviceSettings, on: Boolean): DeviceSettings {
        if (s.v1) return SonyFeaturesV1.setPauseWhenRemoved(s, r, on)
        val ok = s.command(bytes(SYSTEM_GET_PARAM + 2, SYSTEM_PLAYBACK_BY_WEARING, if (on) 0x00 else 0x01))
        return readPause(s, if (ok) r.copy(pauseWhenRemoved = on) else r)
    }

    fun setAutoOff(s: SonyBatteryClient.SonySession, r: DeviceSettings, whenRemoved: Boolean): DeviceSettings =
        setAutoOffOption(s, r, if (whenRemoved) AUTO_OFF_WHEN_REMOVED else AUTO_OFF_DISABLED)

    /** Sets the option in force; the time last chosen goes back too, as Sound Connect sends it. */
    fun setAutoOffOption(s: SonyBatteryClient.SonySession, r: DeviceSettings, code: Int): DeviceSettings {
        if (s.v1) return SonyFeaturesV1.setAutoOffOption(s, r, code)
        val time = if (code in AutoOff.TIMES) code else r.autoOffTime ?: 0x00
        val ok = s.command(bytes(POWER_GET_PARAM + 2, autoOffType(r), code, time))
        return readAutoOff(s, if (ok) r.copy(autoOffCode = code, autoOffTime = time, autoOffWhenRemoved = code == AUTO_OFF_WHEN_REMOVED) else r)
    }

    /**
     * Changes one side's touch control (pass null for the side to leave alone). The other side is
     * sent back exactly as the earbuds report it, so it never needs to have been read beforehand.
     */
    fun setTouch(s: SonyBatteryClient.SonySession, r: DeviceSettings, left: TouchFunction?, right: TouchFunction?): DeviceSettings {
        if (s.v1) return r // no per-side touch on v1 headphones
        val now = s.request(bytes(SYSTEM_GET_PARAM, SYSTEM_ASSIGNABLE))?.takeIf { it.size >= 5 }
        // Noise control has two codes (0x00 and 0x35); write it back in the form these earbuds report.
        val ambientCode = listOfNotNull(now?.let { u(it[3]) }, now?.let { u(it[4]) })
            .firstOrNull { TouchFunction.from(it) == TouchFunction.AMBIENT_SOUND_CONTROL }
            // Neither side has it now: the code the earbuds list for it (0x00 on the WF-1000XM4, 0x35 on the XM5).
            ?: r.touchOptions?.values?.flatten()?.firstOrNull { it.function == TouchFunction.AMBIENT_SOUND_CONTROL }?.code
            ?: TouchFunction.AMBIENT_SOUND_CONTROL.code
        fun code(f: TouchFunction) = if (f == TouchFunction.AMBIENT_SOUND_CONTROL) ambientCode else f.code
        val l = left?.let(::code) ?: now?.let { u(it[3]) } ?: r.touchLeft?.let(::code)
        val rt = right?.let(::code) ?: now?.let { u(it[4]) } ?: r.touchRight?.let(::code)
        if (l == null || rt == null) throw EarbudsUnavailableException("Couldn't load your touch controls. Make sure your ${EarbudModel.active.noun} are connected and try again.")
        // Moving Playback Control (it carries the voice assistant) makes the earbuds ask for a
        // confirmation first (alert 99 00 0f); without an answer they keep the old setting.
        s.withConfirmation(timeoutMs = 1_200) { s.command(bytes(SYSTEM_GET_PARAM + 2, SYSTEM_ASSIGNABLE, 0x02, l, rt)) }
        val after = readTouch(s, r)
        val side = if (left != null) "left" else "right"
        if ((left != null && after.touchLeft != left) || (right != null && after.touchRight != right)) {
            // The earbuds turn a function they don't accept into "not assigned"; put the old one back.
            if (now != null) runCatching { s.withConfirmation(timeoutMs = 1_200) { s.command(bytes(SYSTEM_GET_PARAM + 2, SYSTEM_ASSIGNABLE, 0x02, u(now[3]), u(now[4]))) } }
            val name = (left ?: right)?.label ?: "That control"
            throw EarbudsUnavailableException("$name isn't available on the $side earbud. Nothing was changed.")
        }
        return after
    }

    private fun bytes(vararg values: Int) = ByteArray(values.size) { values[it].toByte() }
    private fun u(value: Byte) = value.toInt() and 0xff
    private fun hex(p: ByteArray) = p.joinToString("") { "%02x".format(it.toInt() and 0xff) }
}

/**
 * MDR side of Quick Access and Service Link (see docs/protocol/nc_button_service_link_ble.md):
 * MDR configures the two Quick Access slots (FT 0xfd, type 0d) and switches Service Link on
 * (FT 0xb2, type 10). The primary slot uses `0x01` (Spotify Tap) and the secondary slot prefers
 * `0x0C` (YouTube Music) so both Double and Triple Tap run over Classic RFCOMM with zero BLE
 * pairing; other IDs fall back to BLE Service Link.
 */
internal object QuickAccessMdr {
    const val SPOTIFY = 0x01
    const val AMAZON_MUSIC = 0x03
    const val QQ_MUSIC = 0x07
    const val YOUTUBE_MUSIC = 0x0C
    const val NONE = 0x00

    /** Picked from the device's `f1 0d` supported bytes, or this list if it offers none. */
    val FALLBACK_FUNCTIONS = listOf(SPOTIFY, YOUTUBE_MUSIC, QQ_MUSIC, AMAZON_MUSIC, 0x06, 0x04, 0x02)

    /** Secondary service IDs preferred when both tap slots are assigned (`0x0C` RFCOMM before GATT IDs). */
    private val PREFERRED_SECONDARY = listOf(YOUTUBE_MUSIC, QQ_MUSIC, AMAZON_MUSIC, 0x06, 0x04, 0x02)

    fun capabilityFrame(): ByteArray = byteArrayOf(0xf0.toByte(), 0x0d)
    fun slotsGetFrame(): ByteArray = byteArrayOf(0xf6.toByte(), 0x0d)
    fun quickAccessSetFrame(doubleId: Int, tripleId: Int): ByteArray =
        byteArrayOf(0xf8.toByte(), 0x0d, 0x02, doubleId.toByte(), tripleId.toByte())

    fun serviceLinkGetFrame(): ByteArray = byteArrayOf(0xb6.toByte(), 0x10)
    /** OnOffSettingValue is inverted: 00 = on, 01 = off. */
    fun serviceLinkSetFrame(on: Boolean): ByteArray =
        byteArrayOf(0xb8.toByte(), 0x10, if (on) 0x00 else 0x01)

    /** Parses `f1 0d key type n {action default m b1..bm}*n` into all offered function bytes. */
    fun parseCapability(p: ByteArray?): List<Int>? {
        if (p == null || p.size < 5) return null
        if ((p[0].toInt() and 0xff) != 0xf1 || (p[1].toInt() and 0xff) != 0x0d) return null
        val entries = p[4].toInt() and 0xff
        var i = 5
        val functions = mutableListOf<Int>()
        repeat(entries) {
            if (i + 3 > p.size) return null
            val count = p[i + 2].toInt() and 0xff
            i += 3
            if (i + count > p.size) return null
            repeat(count) {
                functions += p[i].toInt() and 0xff
                i++
            }
        }
        return functions.distinct()
    }

    /** Parses `f7 0d n b1..bn` (one function byte per tap slot). */
    fun parseSlots(p: ByteArray?): List<Int>? {
        if (p == null || p.size < 3) return null
        if ((p[0].toInt() and 0xff) != 0xf7 || (p[1].toInt() and 0xff) != 0x0d) return null
        val n = p[2].toInt() and 0xff
        if (p.size < 3 + n) return null
        return (0 until n).map { p[3 + it].toInt() and 0xff }
    }

    /** Parses `b7 10 onoff` into true = Service Link on (inverted 00 = on). */
    fun parseServiceLink(p: ByteArray?): Boolean? {
        if (p == null || p.size < 3) return null
        if ((p[0].toInt() and 0xff) != 0xb7 || (p[1].toInt() and 0xff) != 0x10) return null
        return when (p[2].toInt() and 0xff) {
            0x00 -> true
            0x01 -> false
            else -> null
        }
    }

    /**
     * Picks two distinct Quick Access function bytes preferring `0x01` (Spotify Tap, Classic RFCOMM)
     * for the primary active slot and `0x0C` (YouTube Music, Classic RFCOMM) for the secondary slot
     * so both Double and Triple Tap run over Classic RFCOMM with zero BLE pairing. If Double Tap is
     * assigned, Double Tap gets `0x01`; if only Triple Tap is assigned, Triple Tap gets `0x01`.
     * When `0x0C` is unavailable in the device capability list, falls back to GATT IDs (`0x07`,
     * `0x03`, `0x06`, `0x04`, `0x02`).
     */
    fun selectFunctionPair(
        supported: List<Int>?,
        current: List<Int> = emptyList(),
        doubleAssigned: Boolean = true,
        tripleAssigned: Boolean = true
    ): Pair<Int, Int> {
        val base = supported?.filter { it != NONE }?.distinct()?.takeIf { it.isNotEmpty() } ?: FALLBACK_FUNCTIONS
        val primary = if (SPOTIFY in base) SPOTIFY
        else (PREFERRED_SECONDARY.firstOrNull { it in base } ?: base.first())
        val secondaryCandidates = (
            PREFERRED_SECONDARY.filter { it in base } +
                base.filter { it != primary && it !in PREFERRED_SECONDARY } +
                FALLBACK_FUNCTIONS
            ).filter { it != primary }.distinct()
        val used = current.toSet()
        val secondary = if (YOUTUBE_MUSIC in secondaryCandidates && (YOUTUBE_MUSIC in base || YOUTUBE_MUSIC in used)) {
            YOUTUBE_MUSIC
        } else {
            secondaryCandidates.firstOrNull { it !in used }
                ?: secondaryCandidates.firstOrNull()
                ?: NONE
        }
        return if (!doubleAssigned && tripleAssigned) secondary to primary else primary to secondary
    }

    fun readCapability(s: SonyBatteryClient.SonySession): List<Int>? =
        s.request(capabilityFrame(), timeoutMs = 700)?.let(::parseCapability)?.takeIf { it.isNotEmpty() }

    fun readSlots(s: SonyBatteryClient.SonySession): List<Int>? =
        s.request(slotsGetFrame(), timeoutMs = 700)?.let(::parseSlots)

    fun readServiceLink(s: SonyBatteryClient.SonySession): Boolean? =
        s.request(serviceLinkGetFrame(), timeoutMs = 700)?.let(::parseServiceLink)

    /**
     * Applies the user's double/triple tap actions: chooses the two service IDs, writes both slots
     * with `f8 0d 02 <double> <triple>`, and turns Service Link on. With both actions Off it clears
     * the slots and turns Service Link off.
     */
    fun apply(
        s: SonyBatteryClient.SonySession,
        r: DeviceSettings,
        doubleAction: QuickAccessAction,
        tripleAction: QuickAccessAction
    ): DeviceSettings {
        if (s.v1) return r
        if (doubleAction == QuickAccessAction.NONE && tripleAction == QuickAccessAction.NONE) {
            if (!s.command(quickAccessSetFrame(NONE, NONE))) {
                throw EarbudsUnavailableException("Couldn't change Quick Access on your ${EarbudModel.active.noun}.")
            }
            s.command(serviceLinkSetFrame(false))
            return r.copy(
                quickAccessDouble = QuickAccessAction.NONE,
                quickAccessTriple = QuickAccessAction.NONE,
                quickAccessDoubleId = null,
                quickAccessTripleId = null,
                serviceLinkOn = readServiceLink(s) ?: false
            )
        }
        val current = readSlots(s).orEmpty()
        val supported = readCapability(s)
        val (doubleId, tripleId) = selectFunctionPair(
            supported = supported,
            current = current,
            doubleAssigned = doubleAction != QuickAccessAction.NONE,
            tripleAssigned = tripleAction != QuickAccessAction.NONE
        )
        if (!s.command(quickAccessSetFrame(doubleId, tripleId))) {
            throw EarbudsUnavailableException("Couldn't change Quick Access on your ${EarbudModel.active.noun}.")
        }
        val serviceLinkSet = s.command(serviceLinkSetFrame(true))
        val slots = readSlots(s)
        return r.copy(
            quickAccessDouble = doubleAction,
            quickAccessTriple = tripleAction,
            quickAccessDoubleId = slots?.getOrNull(0) ?: doubleId,
            quickAccessTripleId = slots?.getOrNull(1) ?: tripleId,
            serviceLinkOn = readServiceLink(s) ?: serviceLinkSet
        )
    }
}

object SettingsStore {
    private const val PREFS = "device_settings"
    private const val KEY = "json"

    internal fun quickAccessFields(s: DeviceSettings): Map<String, String> = buildMap {
        put("qaD", s.quickAccessDouble.name)
        put("qaT", s.quickAccessTriple.name)
        s.quickAccessDoubleApp?.takeIf { it.isNotBlank() }?.let { put("qaDApp", it) }
        s.quickAccessTripleApp?.takeIf { it.isNotBlank() }?.let { put("qaTApp", it) }
    }

    internal fun applyQuickAccessFields(base: DeviceSettings, fields: Map<String, String?>): DeviceSettings =
        base.copy(
            quickAccessDouble = QuickAccessAction.fromName(fields["qaD"]),
            quickAccessTriple = QuickAccessAction.fromName(fields["qaT"]),
            quickAccessDoubleApp = fields["qaDApp"]?.takeIf { it.isNotBlank() },
            quickAccessTripleApp = fields["qaTApp"]?.takeIf { it.isNotBlank() }
        )

    internal fun prefs(context: Context, deviceId: String? = null) =
        context.getSharedPreferences(SavedDevices.prefsName(context, PREFS, deviceId), Context.MODE_PRIVATE)

    fun clear(context: Context, commit: Boolean = false, deviceId: String? = null) {
        val editor = prefs(context, deviceId).edit().clear()
        if (commit) editor.commit() else editor.apply()
    }

    /** Just the saved model name, without building the whole settings. */
    fun modelName(context: Context, deviceId: String? = null): String? = prefs(context, deviceId).getString(KEY, null)
        ?.let { runCatching { org.json.JSONObject(it).optString("model").ifEmpty { null } }.getOrNull() }

    fun load(context: Context, deviceId: String? = null): DeviceSettings {
        val raw = prefs(context, deviceId).getString(KEY, null)
            ?: return DeviceSettings()
        return try {
            val o = JSONObject(raw)
            fun str(k: String) = if (o.has(k)) o.getString(k) else null
            fun int(k: String) = if (o.has(k)) o.getInt(k) else null
            fun bool(k: String) = if (o.has(k)) o.getBoolean(k) else null
            if (deviceId == null || deviceId == SavedDevices.activeId(context)) {
                EarbudModel.noteModelName(str("model"))
            }
            DeviceSettings(
                modelName = str("model"), firmware = str("fw"), codec = str("codec"),
                eqPresetCode = int("eq"), clearBass = int("cb"),
                bands = if (o.has("bands")) o.getJSONArray("bands").let { a -> (0 until a.length()).map(a::getInt) } else null,
                dseeOn = bool("dsee"), dseeType = int("dseeType") ?: 0,
                priority = ConnectionPriority.from(int("prio")),
                speakToChat = bool("s2c"),
                speakToChatSensitivity = SpeakToChatSensitivity.from(int("s2cSens")),
                speakToChatTimeout = SpeakToChatTimeout.from(int("s2cTime")),
                pauseWhenRemoved = bool("pause"), autoOffWhenRemoved = bool("autoOff"),
                autoOffCode = int("aoCode"), autoOffTime = int("aoTime"),
                autoOffOptions = if (o.has("aoOpts")) o.getJSONArray("aoOpts").let { a -> (0 until a.length()).map(a::getInt) } else null,
                touchLeft = TouchFunction.from(int("tl")), touchRight = TouchFunction.from(int("tr")), touchCap = str("tcap"), headGestures = bool("hg"), autoSwitch = bool("asw"),
                noiseCycle = NoiseCycle.from(int("cycle")),
                quickAccessDouble = QuickAccessAction.fromName(str("qaD")),
                quickAccessTriple = QuickAccessAction.fromName(str("qaT")),
                quickAccessDoubleApp = str("qaDApp")?.takeIf { it.isNotBlank() },
                quickAccessTripleApp = str("qaTApp")?.takeIf { it.isNotBlank() },
                quickAccessDoubleId = int("qaDid"),
                quickAccessTripleId = int("qaTid"),
                serviceLinkOn = bool("slOn"),
                general = if (o.has("gs")) o.getJSONArray("gs").let { a ->
                    (0 until a.length()).map { i ->
                        val g = a.getJSONObject(i)
                        GeneralSetting(g.getInt("slot"), g.getString("key"), if (g.has("on")) g.getBoolean("on") else null)
                    }
                } else null,
                promptsOn = bool("vg"), promptVolume = int("vgVol"), promptTail = int("vgTail"), colorCode = int("color"), windAuto = bool("wind"),
                autoAmbient = bool("aamb"), autoAmbientSensitivity = AutoAmbientSensitivity.from(int("aambSens")),
                eqCap = str("eqCap"), eqInfo = str("eqInfo"),
                leModeSupported = bool("leSup"), leOn = bool("leOn"),
                functions1 = str("fn1"), functions2 = str("fn2"),
                mdrV1 = bool("v1") ?: false, customButton = int("cbtn"), customButtonSlot = int("cbtnSlot") ?: 0xd1,
                customButtonOptions = if (o.has("cbtnOpts")) o.getJSONArray("cbtnOpts").let { a -> (0 until a.length()).map(a::getString) } else null,
                ultMode = int("ultMode"),
                clipListeningMode = ClipListeningMode.fromStored(str("clipMode")),
                readAt = if (o.has("at")) o.getLong("at") else 0L
            )
        } catch (_: Exception) {
            DeviceSettings()
        }
    }

    fun save(context: Context, s: DeviceSettings, deviceId: String? = null) {
        // Picks up a switch made in Sony's app or by hand, not only SunPods' own.
        // Only a first guess: after that the user's own switch decides. The earbuds can report LE
        // while the phone has them on Classic, and that mustn't turn the Classic repair off.
        if (!SonyControlSessionManager.classicOnlyKnown(context, deviceId)) {
            s.leOn?.let { SonyControlSessionManager.setClassicOnly(context, !it, deviceId) }
        }
        if (deviceId == null || deviceId == SavedDevices.activeId(context)) {
            EarbudModel.noteModelName(s.modelName)
        }
        val o = JSONObject()
        s.modelName?.let { o.put("model", it) }
        s.firmware?.let { o.put("fw", it) }
        s.codec?.let { o.put("codec", it) }
        s.eqPresetCode?.let { o.put("eq", it) }
        s.clearBass?.let { o.put("cb", it) }
        s.bands?.let { o.put("bands", org.json.JSONArray(it)) }
        s.dseeOn?.let { o.put("dsee", it) }
        o.put("dseeType", s.dseeType)
        s.priority?.let { o.put("prio", it.code) }
        s.speakToChat?.let { o.put("s2c", it) }
        s.speakToChatSensitivity?.let { o.put("s2cSens", it.code) }
        s.speakToChatTimeout?.let { o.put("s2cTime", it.code) }
        s.pauseWhenRemoved?.let { o.put("pause", it) }
        s.autoOffWhenRemoved?.let { o.put("autoOff", it) }
        s.autoOffCode?.let { o.put("aoCode", it) }
        s.autoOffTime?.let { o.put("aoTime", it) }
        s.autoOffOptions?.let { o.put("aoOpts", org.json.JSONArray(it)) }
        s.touchLeft?.let { o.put("tl", it.code) }
        s.touchRight?.let { o.put("tr", it.code) }
        s.touchCap?.let { o.put("tcap", it) }
        s.headGestures?.let { o.put("hg", it) }
        s.autoSwitch?.let { o.put("asw", it) }
        s.noiseCycle?.let { o.put("cycle", it.code) }
        quickAccessFields(s).forEach { (k, v) -> o.put(k, v) }
        s.quickAccessDoubleId?.let { o.put("qaDid", it) }
        s.quickAccessTripleId?.let { o.put("qaTid", it) }
        s.serviceLinkOn?.let { o.put("slOn", it) }
        s.general?.let { list ->
            o.put("gs", org.json.JSONArray().also { a ->
                list.forEach { g -> a.put(JSONObject().put("slot", g.slot).put("key", g.key).also { j -> g.on?.let { j.put("on", it) } }) }
            })
        }
        s.promptsOn?.let { o.put("vg", it) }
        s.windAuto?.let { o.put("wind", it) }
        s.autoAmbient?.let { o.put("aamb", it) }
        s.autoAmbientSensitivity?.let { o.put("aambSens", it.code) }
        s.eqCap?.let { o.put("eqCap", it) }
        s.eqInfo?.let { o.put("eqInfo", it) }
        s.colorCode?.let { o.put("color", it) }
        s.leModeSupported?.let { o.put("leSup", it) }
        s.leOn?.let { o.put("leOn", it) }
        s.promptVolume?.let { o.put("vgVol", it) }
        s.promptTail?.let { o.put("vgTail", it) }
        s.functions1?.let { o.put("fn1", it) }
        s.functions2?.let { o.put("fn2", it) }
        if (s.mdrV1) o.put("v1", true)
        s.customButton?.let { o.put("cbtn", it) }
        if (s.customButtonOptions != null) o.put("cbtnSlot", s.customButtonSlot)
        s.customButtonOptions?.let { o.put("cbtnOpts", org.json.JSONArray(it)) }
        s.ultMode?.let { o.put("ultMode", it) }
        s.clipListeningMode?.let { o.put("clipMode", it.name) }
        o.put("at", s.readAt)
        prefs(context, deviceId).edit().putString(KEY, o.toString()).apply()
    }
}

class EarbudsUnavailableException(message: String) : IOException(message)

/** Open-ear Listening Modes on LinkBuds Clip (Voice Boost 0xe8 / Sound Leakage Reduction 0xe9). */
enum class ClipListeningMode(val label: String, val short: String) {
    STANDARD("Standard", "Standard"),
    VOICE_BOOST("Voice Boost", "Voice Boost"),
    SOUND_LEAKAGE("Sound Leakage Reduction", "Sound Leakage");

    companion object {
        fun fromStored(value: String?): ClipListeningMode? = entries.firstOrNull { it.name == value }
    }
}
