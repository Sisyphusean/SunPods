package com.peyi.sonypodsbattery

/**
 * Simulated Sony LinkBuds S (WF-LS900N / YY2950), reconstructed from
 * docs/protocol/linkbuds_s_profile.md section 7 (Sound Connect 13.2.1 enums + Sony specs).
 * No physical capture is available yet; replace once a live capture arrives.
 *
 * Closest recorded sibling is WF-1000XM5:
 *  - MDR v2 with L/R/case battery with thresholds (22 09 / 22 0a).
 *  - NC/Ambient type 0x17 (0x6b), Adaptive Sound Control (0x70), Speak-to-Chat type 0x0c (0xfc).
 *  - 5-band EQ + Clear Bass (0x50), 21 steps, 12 presets.
 *  - DSEE Extreme (0xe2), LE Audio switching (0x42, 0xe7 type 05), Safe Listening TWS (T2 0x53, 0x54).
 *  - Touch controls (0xf3), Fit test (0xf6), Quick Access (0xfd), Service Link (0xb2).
 *  - Multipoint in slot d1 (no sidetone assumed); no Head Gestures (0xff).
 */
internal object LinkBudsSProfile {
    /**
     * [color]: Sony's colour code (0x01 Black, 0x02 White, 0x0b Ecru / CREAM,
     * 0x05 Earth Blue / BLUE, 0x0e Violet).
     */
    fun build(color: Int = 0x01): SimProfile = SimProfile(
        EarbudModel.LINKBUDS_S,
        recorded = """
            12 01 00 03 00 30 18 00 00
            12 03 00 05 11 30 32 3a 30 30 3a 30 30 3a 30 30 3a 30 30 3a 35 30
            12 05 01 0a 4c 69 6e 6b 42 75 64 73 20 53
            12 05 02 05 34 2e 33 2e 31
            12 05 03 60 ${"%02x".format(color)}
            12 05 04 05 10 01 40 80 60
            12 07 00 27 10 ff 11 ff 12 ff 13 ff 14 ff 15 ff 16 ff 17 ff 23 ff 25 36 27 ff 29 ff 2a ff 34 3f 40 2e 42 3a 50 11 6b 08 70 01 90 ff 92 ff 93 ff 94 ff a1 12 b0 42 b2 43 c1 ff c2 ff d1 3b e2 1b e7 1a f1 38 f3 26 f4 23 f5 24 f6 33 f9 41 fc 0d fd 2b
            14 07 00 07 32 ff 42 3d 53 ff 54 ff 60 ff 61 ff f2 ff
            12 13 01 01 01
            12 13 02 10
            12 13 03 02 01
            12 23 09 5a 00 58 00 64 64
            12 23 0a 4b 00 1e
            12 21 05 02 10 11
            12 23 05 00
            12 27 05 10 00
            12 61 17 02 00 01 14 01 01 01 14 01
            12 63 17 00
            12 67 17 01 01 00 00 14
            12 71 00 03 06 10 20
            12 51 00 06 15 0c 00 00 10 00 11 00 12 00 13 00 14 00 15 00 16 00 17 00 a0 00 a1 00 a2 00
            12 5b 00 06 10 00 01 01 01 90 01 03 e8 01 09 c4 01 18 9c 01 3e 80
            12 53 00 00
            12 57 00 00 06 0a 0a 0a 0a 0a 0a
            12 e1 01 02
            12 e3 01 00
            12 e7 01 01
            12 e3 05 00 00
            12 e7 05 00
            12 41 00 30 32 3a 30 30 3a 30 30 3a 30 30 3a 30 30 3a 30 31 30 32 3a 30 30 3a 30 30 3a 30 30 3a 30 30 3a 31 31 30 32 3a 30 30 3a 30 30 3a 30 30 3a 30 30 3a 32 31
            12 43 0c 00
            12 47 0c 01
            12 f3 01 00
            12 f7 01 00
            12 f1 0c 01 05 0f 1e
            12 f3 0c 00 00
            12 f7 0c 01 01
            12 fb 0c 00 01
            12 f1 03 02 00 00 35 03 35 04 01 01 43 02 44 22 10 03 24 00 02 04 01 02 03 04 20 05 00 00 20 01 21 02 22 21 30 03 24 ff 01 00 00 00 01 00 20 03 35 04 01 01 43 02 44 22 10 03 23 00 02 04 01 02 03 04 20 05 00 00 20 01 21 02 22 21 30 03 23 ff 01 00 00 00
            12 f3 03 02 00 00
            12 f7 03 02 00 20
            12 fb 03 01 00 01 00 01
            12 f1 0d 00 00 02 01 00 00 02 00 00
            12 f7 0d 02 00 00
            12 b1 10 01 00
            12 b3 10 00
            12 b7 10 01
            12 f1 04 03 04 30 31 32 ff
            12 f3 04 00
            12 f7 04 ff
            12 f1 06 07 01 01 03 01 02 03
            12 f3 06 00 00 00 00
            12 f7 06 00 00 00 00 ff ff
            12 f9 09 00
            12 a1 01 1f 10
            12 a3 01 00 02 00
            12 a7 20 0f
            12 a7 21 06
            12 93 03 00
            12 d1 d1 00 01 12 4d 55 4c 54 49 50 4f 49 4e 54 5f 53 45 54 54 49 4e 47 00
            12 d3 d1 00
            12 d7 d1 00 00
            14 41 01 03 00 00 00 01 0f 01 02 03 04 05 06 07 08 09 0a 0b 0d 0f 10 f0
            14 43 01 00 00
            14 47 01 00 01
            14 47 20 00
            14 31 02 08 02 00
            14 33 02 00 00
            14 37 02 01 41 41 3a 42 42 3a 43 43 3a 44 44 3a 45 45 3a 30 31 01 5a 02 0c 05 50 69 78 65 6c 01
        """,
        confirm = { state, table, p ->
            when {
                table != SonyProtocol.DATA_MDR || p.size < 2 -> null
                SimProfiles.u(p[0]) == 0x48 && SimProfiles.u(p[1]) == 0x0c -> if (p.size > 2 && SimProfiles.u(p[2]) == 0) 0x09 else 0x2e
                SimProfiles.u(p[0]) == 0xd8 && SimProfiles.u(p[1]) == 0xd1 -> 0x07
                SimProfiles.u(p[0]) == 0xf8 && SimProfiles.u(p[1]) == 0x03 && p.size >= 5 ->
                    0x0f.takeIf { SimProfiles.movesPlayback(state, p) }
                else -> null
            }
        },
        dropsAfter = SimProfiles::dropsAfterLe,
        onSet = { state, table, p ->
            SimProfiles.eqSet(state, table, p) || SimProfiles.touchSetNoVolume(state, table, p)
        }
    )
}
