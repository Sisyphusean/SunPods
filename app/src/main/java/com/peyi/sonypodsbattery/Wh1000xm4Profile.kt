package com.peyi.sonypodsbattery

/**
 * Simulated WH-1000XM4 headphones, reconstructed (docs/protocol/wh1000xm4_profile.md section 11.3):
 * lines copied from a real WH-1000XM3 capture where the XM4 has the same feature, the rest built
 * from Sony's v1 layouts and Gadgetbridge's working XM4 support. A tester's diagnostics report
 * (ProtocolCapture) has the same format and replaces this.
 *
 * These speak MDR v1, not v2: the 4-byte handshake reply, a one-byte-per-function support list,
 * battery on 10 00, noise control on NCASM type 02 with Wind Noise Reduction, EQ on type 01, the
 * connection mode on e6 01 and DSEE on e6 02 (swapped from v2), Speak-to-Chat on SYSTEM type 05,
 * general settings 1 to 3 (CUSTOM button, touch panel, multipoint), three-byte voice prompts on
 * table 2, and values that aren't inverted (01 = on).
 */
internal object Wh1000xm4Profile {
    private const val T1 = SonyProtocol.DATA_MDR

    /** [color]: Sony's colour code (0x01 Black, 0x02 Silent White, 0x03 Platinum Silver, 0x05 Midnight Blue). */
    fun build(color: Int = 0x01): SimProfile = SimProfile(
        EarbudModel.WH_1000XM4,
        recorded = """
            12 01 00 70 00
            12 03 00 01 11 41 41 3a 42 42 3a 43 43 3a 30 30 3a 30 30 3a 34 34
            12 05 01 0a 57 48 2d 31 30 30 30 58 4d 34
            12 05 02 05 32 2e 35 2e 30
            12 05 03 30 ${"%02x".format(color)}
            12 07 00 15 11 c1 12 13 14 21 30 71 62 81 51 a1 e1 e2 d1 d2 d3 f3 f4 f5 39
            12 11 00 46 00
            12 15 00 02 00
            12 19 00 02
            12 51 01 06 15 0c 00 00 10 00 11 00 12 00 13 00 14 00 15 00 16 00 17 00 a0 00 a1 00 a2 00
            12 53 01 00
            12 57 01 10 06 0a 0a 0a 0a 0a 0a
            12 5b 01 06 10 00 01 01 01 90 01 03 e8 01 09 c4 01 18 9c 01 3e 80
            12 61 02 02 00 01 02 00 14 01 14
            12 63 02 00
            12 67 02 01 02 02 01 00 00
            12 71 01 01
            12 81 01 02 01 09 01 02
            12 83 01 00 00
            12 87 01 01 01 01 0a
            12 a1 01 1f 01 01
            12 a3 01 00 01
            12 a7 01 20 0f
            12 e1 01 00
            12 e1 02 02 00
            12 e3 01 00
            12 e7 01 00 00
            12 e3 02 00
            12 e7 02 00 00
            12 f1 03 00
            12 f3 03 00
            12 f7 03 00 01
            12 f1 04 02 10 11
            12 f3 04 00
            12 f7 04 01 10 00
            12 f1 05 00 01 00 00 00 00 04 00 01 02 03
            12 f3 05 00 00
            12 f7 05 00 00
            12 fb 05 00 00 00 01
            12 d1 d1 02 16 41 53 53 49 47 4e 41 42 4c 45 5f 4b 45 59 5f 53 45 54 54 49 4e 47 00 02 03 02 19 41 53 53 49 47 4e 41 42 4c 45 5f 4b 45 59 5f 45 4c 45 4d 5f 4e 43 41 53 4d 00 02 24 41 53 53 49 47 4e 41 42 4c 45 5f 4b 45 59 5f 45 4c 45 4d 5f 47 4f 4f 47 4c 45 5f 41 53 53 49 53 54 41 4e 54 2c 41 53 53 49 47 4e 41 42 4c 45 5f 4b 45 59 5f 45 4c 45 4d 5f 47 4f 4f 47 4c 45 5f 41 53 53 49 53 54 41 4e 54 5f 53 55 4d 4d 41 52 59 02 20 41 53 53 49 47 4e 41 42 4c 45 5f 4b 45 59 5f 45 4c 45 4d 5f 41 4d 41 5a 4f 4e 5f 41 4c 45 58 41 28 41 53 53 49 47 4e 41 42 4c 45 5f 4b 45 59 5f 45 4c 45 4d 5f 41 4d 41 5a 4f 4e 5f 41 4c 45 58 41 5f 53 55 4d 4d 41 52 59
            12 d3 d1 00
            12 d7 d1 02 00
            12 d1 d2 02 13 54 4f 55 43 48 5f 50 41 4e 45 4c 5f 53 45 54 54 49 4e 47 00 01
            12 d3 d2 00
            12 d7 d2 01 01
            12 d1 d3 02 12 4d 55 4c 54 49 50 4f 49 4e 54 5f 53 45 54 54 49 4e 47 00 01
            12 d3 d3 00
            12 d7 d3 01 00
            14 41 01 01 01 0f 01 02 03 04 05 06 07 08 09 0a 0b 0d 0f 10 f0
            14 43 01 01 00
            14 47 01 01 01
        """,
        v1 = true,
        confirm = { _, table, p ->
            when {
                table != T1 || p.size < 4 || SimProfiles.u(p[0]) != 0xd8 -> null
                // The CUSTOM button: DISCONNECT_CAUSED_BY_CHANGING_KEY_ASSIGN (the headphones restart).
                SimProfiles.u(p[1]) == 0xd1 -> 0x02
                // Connect to Two Devices: ..._CHANGING_MULTIPOINT_TO_ON (06) or _TO_OFF (07).
                SimProfiles.u(p[1]) == 0xd3 -> if (SimProfiles.u(p[3]) == 0x01) 0x06 else 0x07
                else -> null
            }
        },
        dropsAfter = { table, p -> table == T1 && SimProfiles.u(p[0]) == 0xd8 && (SimProfiles.u(p[1]) == 0xd1 || SimProfiles.u(p[1]) == 0xd3) },
        rewrite = { state, table, p ->
            when {
                table != T1 || p.size < 4 -> p
                // Noise control: the app writes effect 11 (10 while a slider moves); the headphones keep 01.
                SimProfiles.u(p[0]) == 0x68 && SimProfiles.u(p[1]) == 0x02 && SimProfiles.u(p[2]) in 0x10..0x11 -> p.copyOf().also { it[2] = 0x01 }
                // Custom EQ bands for "the preset in use" (ff) keep that preset.
                SimProfiles.u(p[0]) == 0x58 && SimProfiles.u(p[1]) == 0x01 && SimProfiles.u(p[2]) == 0xff ->
                    p.copyOf().also { it[2] = state[T1, 0x57, 0x01]?.getOrNull(2) ?: 0xa0.toByte() }
                else -> p
            }
        },
        onSet = { state, table, p -> SimProfiles.eqSet(state, table, p) }
    )
}
