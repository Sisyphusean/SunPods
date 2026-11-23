package com.peyi.sonypodsbattery

/*
 * Sony's older MDR v1 protocol (the WH-1000XM4; docs/protocol/wh1000xm4_profile.md). The framing is
 * the same as v2, the command table is not: many v2 opcodes mean something else on v1 (0x22 is
 * power off, e8 01 is the connection mode, T2 48 01 01 is "voice prompts on"). A session knows
 * which it speaks from the handshake reply (4 bytes = v1), and on a v1 session [MdrV1.allowed] is
 * the gate every message passes: only the v1 messages SunPods means to send get through.
 */

/**
 * v1 FunctionType codes, from the one-byte-per-function support list (RET 07 00 n fn*n). Kept apart
 * from [Fn]: the same numbers mean different functions on v2.
 */
internal object FnV1 {
    const val BATTERY = 0x11
    const val UPSCALING_INDICATOR = 0x12
    const val CODEC_INDICATOR = 0x13
    const val BLE_SETUP = 0x14
    const val LR_BATTERY = 0x15
    const val CRADLE_BATTERY = 0x18
    const val POWER_OFF = 0x21
    const val FW_UPDATE = 0x30
    const val VOICE_GUIDANCE = 0x39
    const val PRESET_EQ = 0x51
    const val NC = 0x61
    const val NC_ASM = 0x62
    const val ASM = 0x63
    const val AUTO_NC_ASM = 0x71
    const val NC_OPTIMIZER = 0x81
    const val PLAYBACK_CONTROLLER = 0xa1
    const val ACTION_LOG = 0xc1
    const val GENERAL_SETTING_1 = 0xd1
    const val GENERAL_SETTING_2 = 0xd2
    const val GENERAL_SETTING_3 = 0xd3
    const val CONNECTION_MODE = 0xe1
    const val UPSCALING = 0xe2
    const val CONTROL_BY_WEARING = 0xf3
    const val AUTO_POWER_OFF = 0xf4
    const val SMART_TALKING_MODE = 0xf5

    /** What a v1 headset is assumed to have before its own list is known. */
    val ALL = setOf(
        BATTERY, CODEC_INDICATOR, POWER_OFF, VOICE_GUIDANCE, PRESET_EQ, NC_ASM, PLAYBACK_CONTROLLER,
        GENERAL_SETTING_1, GENERAL_SETTING_2, GENERAL_SETTING_3, CONNECTION_MODE, UPSCALING,
        CONTROL_BY_WEARING, AUTO_POWER_OFF, SMART_TALKING_MODE
    )
    val GENERAL_SETTINGS = listOf(GENERAL_SETTING_1, GENERAL_SETTING_2, GENERAL_SETTING_3)

    /** Parses a v1 RET 07 00 n fn1..fnn (one byte per function); null if it isn't one. */
    fun parse(p: ByteArray?): Set<Int>? {
        if (p == null || p.size < 3 || (p[0].toInt() and 0xff) != 0x07 || p[1].toInt() != 0) return null
        val n = p[2].toInt() and 0xff
        if (p.size != n + 3) return null
        return (0 until n).map { p[3 + it].toInt() and 0xff }.filter { it != 0 }.toSet()
    }
}

internal object MdrV1 {
    private const val T1 = SonyProtocol.DATA_MDR
    private const val T2 = SonyProtocol.DATA_MDR_NO2

    /**
     * Every message SunPods may send a v1 headset, byte for byte ("??" is any value). The length
     * must match too, so a v2 layout on a shared opcode (f8 03 02 l r, d8 d2 00 v, 22 09) is refused.
     */
    private val T1_ALLOWED = patterns(
        "00 00", "02 00", "04 01", "04 02", "04 03", "06 00",
        // Battery, codec, power off
        "10 00", "14 00", "18 00", "22 00 01",
        // Equaliser (type 01): preset, then custom bands
        "50 01 01", "52 01", "56 01", "58 01 ?? 00", "58 01 ?? 06 ?? ?? ?? ?? ?? ??", "5a 01",
        // Noise cancelling and ambient sound (type 02)
        "60 02", "62 02", "66 02", "68 02 ?? 02 ?? 01 ?? ??",
        // Alerts: on, and the answer to one
        "94 01 00", "98 01 ?? ??",
        // Playback and volume
        "a0 01", "a2 01", "a4 01 00 ??", "a6 01 ??", "a8 01 20 ??",
        // General settings 1 to 3: title, status, value; 01 on/off, 02 list
        "d0 d1 01", "d0 d2 01", "d0 d3 01", "d2 d1", "d2 d2", "d2 d3", "d6 d1", "d6 d2", "d6 d3",
        "d8 d1 01 ??", "d8 d1 02 ??", "d8 d2 01 ??", "d8 d2 02 ??", "d8 d3 01 ??", "d8 d3 02 ??",
        // Connection priority (01) and DSEE (02)
        "e0 01", "e0 02", "e2 01", "e2 02", "e6 01", "e6 02", "e8 01 00 ??", "e8 02 00 ??",
        // Pause when removed (03), auto power off (04), Speak-to-Chat (05)
        "f0 03", "f0 04", "f0 05", "f2 03", "f2 04", "f2 05", "f6 03", "f6 04", "f6 05",
        "f8 03 00 ??", "f8 04 01 ?? ??", "f8 05 01 ??", "fa 05", "fc 05 00 ?? ?? ??",
    )

    /** Table 2 holds only voice guidance (and paired devices, which SunPods doesn't use on v1). */
    private val T2_ALLOWED = patterns("40 01", "42 01 01", "42 01 02", "46 01 01", "46 01 02", "48 01 01 ??")

    /** True when [payload] on frame [table] is a v1 message SunPods sends. */
    fun allowed(table: Int, payload: ByteArray): Boolean {
        val list = when (table) { T1 -> T1_ALLOWED; T2 -> T2_ALLOWED; else -> return false }
        return list.any { pattern -> pattern.size == payload.size && pattern.indices.all { pattern[it] < 0 || pattern[it] == (payload[it].toInt() and 0xff) } }
    }

    private fun patterns(vararg hex: String): List<IntArray> =
        hex.map { line -> line.split(' ').map { if (it == "??") -1 else it.toInt(16) }.toIntArray() }
}
