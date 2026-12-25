package com.peyi.sonypodsbattery

/**
 * Simulated Sony WH-1000XM4C headphones (YY3013 / AK8YY3013, 2026 refresh), reconstructed from
 * docs/protocol/wh1000xm4c_profile.md. No physical capture is available yet; replace once a live
 * capture arrives.
 *
 * Key differences from the original MDR v1 WH-1000XM4:
 *  - Speaks MDR v2 (8-byte 00 00 reply, table 1 on 0x0c and table 2 on 0x0e).
 *  - 10-band EQ (0x57, PRESET_EQ_AND_ERRORCODE) with 13 steps and 9 presets.
 *  - NC/AMB button (0x69) + Quick Access double-press (0xfd) + Service Link (0xb2).
 *  - Connection mode type 05 (0xe7): Sound Quality, Stable, Low latency (no active LE Audio/LC3 at launch).
 *  - Single battery (0x20), wearing detection (0xf1, 0x25), Speak-to-Chat (0xfc, type 0c),
 *    DSEE Extreme (0xe2), Multipoint (d1) and Touch Panel switch (d2).
 *  - No BGM/Cinema/Listening Mode, no Head Gestures, no LE Audio table 2 functions.
 */
internal object Wh1000xm4cProfile {
    /** [color]: Sony's colour code (0x01 Black, 0x03 Platinum Silver, 0x0e Lavender / Violet). */
    fun build(color: Int = 0x01): SimProfile = SimProfile(
        EarbudModel.WH_1000XM4C,
        recorded = """
            12 01 00 03 00 30 13 00 00
            12 05 01 0b 57 48 2d 31 30 30 30 58 4d 34 43
            12 05 02 05 31 2e 31 2e 32
            12 05 03 30 ${"%02x".format(color)}
            12 07 00 18 12 ff 13 ff 20 ff 23 ff 25 36 57 11 69 ff 6b 08 70 01 90 ff 93 ff a1 12 b2 43 c1 ff c2 ff d1 3b d2 20 e2 1b e7 1a f1 38 f4 23 f9 41 fc 0d fd 2b
            14 07 00 03 32 ff 42 3d f0 ff
            12 13 02 10
            12 13 03 02 00
            12 23 00 55 00
            12 21 05 02 10 11
            12 23 05 00
            12 27 05 10 00
            12 61 17 02 00 00 14 01 01 00 14 01
            12 63 17 00
            12 67 17 01 01 00 00 14
            12 61 30 04
            12 67 30 02
            12 71 00 03 08 10 20
            12 51 04 0a 0d 09 00 00 30 00 31 00 32 00 33 00 a0 00 a1 00 a2 00 a3 00
            12 5b 00 0a 01 00 1f 01 00 3f 01 00 7d 01 00 fa 01 01 f4 01 03 e8 01 07 d0 01 0f a0 01 1f 40 01 3e 80
            12 53 00 00
            12 57 00 a0 0a 08 07 06 06 06 06 06 07 08 08
            12 e1 01 02
            12 e3 01 00
            12 e7 01 00
            12 e1 05 03 00 01 02 01 00
            12 e3 05 00 00
            12 e7 05 00
            12 f3 0c 00 00
            12 f7 0c 01 01
            12 fb 0c 00 01
            12 f3 01 00
            12 f7 01 00
            12 f1 04 01 03 30 31 34
            12 f3 04 00
            12 f7 04 30
            12 f1 0d 01 01 02 01 00 00 02 00 00
            12 f3 0d 00
            12 f7 0d 02 00 00
            12 f7 09 00
            12 b1 10 01 00
            12 b3 10 00
            12 b7 10 01
            12 d1 d1 00 01 12 4d 55 4c 54 49 50 4f 49 4e 54 5f 53 45 54 54 49 4e 47 00
            12 d1 d2 00 01 13 54 4f 55 43 48 5f 50 41 4e 45 4c 5f 53 45 54 54 49 4e 47 00
            12 d3 d1 00
            12 d3 d2 00
            12 d7 d1 00 00
            12 d7 d2 00 00
            12 a1 01 1f 10
            12 a3 01 00 01 00
            12 a7 20 0b
            12 a7 21 05
            14 41 01 03 00 00 00 01 0f 01 02 03 04 05 06 07 08 09 0a 0b 0d 0f 10 f0
            14 43 01 00 00
            14 47 01 00 01
            14 47 20 00
            14 31 02 08 02 00
            14 33 02 00 00
            14 37 02 01 41 41 3a 42 42 3a 43 43 3a 44 44 3a 45 45 3a 30 31 01 05 50 69 78 65 6c 01
        """,
        confirm = { _, table, p ->
            when {
                table != SonyProtocol.DATA_MDR || p.size < 2 -> null
                // Connect to Two Devices reconnects the headphones, so they ask first.
                SimProfiles.u(p[0]) == 0xd8 && SimProfiles.u(p[1]) == 0xd1 -> 0x07
                else -> null
            }
        },
        onSet = { state, table, p -> SimProfiles.eqSet(state, table, p, SimProfiles.EQ_10BAND_ACCEPTED) }
    )
}
