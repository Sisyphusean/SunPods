package com.peyi.sonypodsbattery

/**
 * Simulated Sony ULT WEAR headphones (WH-ULT900N / YY2981), reconstructed from
 * docs/protocol/wh_ult900n_profile.md (partial captures via sony-ult-ctl & SonyBridge).
 *
 * Key traits:
 *  - MDR v2, commercial pairing name "ULT WEAR", ModelSeries 0x11 (ULT_POWER_SOUND).
 *  - Single battery (0x20: 22 00 -> 23 00 level charging).
 *  - NC/Ambient type 0x17 (0x6b) with level 0-20 + Voice Focus + Adaptive Sound Control (0x70).
 *  - EQ + ULT mode (0x53, type 0x03): GET 56 03 -> RET 57 03 preset ult_mode 06 b1..b6 (ULT1 default).
 *  - Plain DSEE (0x01), LDAC (SBC/AAC/LDAC), wearing sensor (0xf1, 0x25).
 *  - Multipoint on d1 (commit alert 0x06), Quick Access (0xfd) + Service Link (0xb2).
 *  - No Speak-to-Chat (0xfc), no 10-band EQ (0x57), no LE Audio (0xe7), no Head Gestures (0xff).
 */
internal object WhUlt900nProfile {
    /** [color]: Sony's colour code (0x01 Black, 0x0b Off White, 0x08 Forest Gray). */
    fun build(color: Int = 0x01): SimProfile = SimProfile(
        EarbudModel.WH_ULT900N,
        recorded = """
            12 01 00 03 00 30 18 00 00
            12 05 01 08 55 4c 54 20 57 45 41 52
            12 05 02 05 32 2e 31 2e 36
            12 05 03 11 ${"%02x".format(color)}
            12 07 00 13 12 ff 13 ff 20 ff 23 ff 25 36 53 03 6b 08 70 01 90 ff 93 ff a1 12 b2 43 d1 3b e1 1a e2 1b f1 38 f4 23 f9 41 fd 2b
            14 07 00 02 32 ff 42 3d
            12 13 02 10
            12 13 03 01 00
            12 23 00 55 00
            12 21 05 02 10 11
            12 23 05 00
            12 27 05 10 00
            12 61 17 02 00 00 14 01 01 00 14 01
            12 63 17 00
            12 67 17 01 01 00 00 14
            12 71 00 03 08 10 20
            12 57 03 00 01 06 0a 0a 0a 0a 0a 0a
            12 e1 01 01
            12 e3 01 00
            12 e7 01 00
            12 e3 00 00
            12 e7 00 00
            12 f3 01 00
            12 f7 01 00
            12 f1 04 03 04 30 31 32 ff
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
            12 d3 d1 00
            12 d7 d1 00 00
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
        """,
        confirm = { _, table, p ->
            when {
                table != SonyProtocol.DATA_MDR || p.size < 2 -> null
                // Verified in SonyBridge ult900n_v2_multipoint.golden: commit alert 98 00 06 01.
                SimProfiles.u(p[0]) == 0xd8 && SimProfiles.u(p[1]) == 0xd1 -> 0x06
                else -> null
            }
        },
        onSet = { state, table, p ->
            // EQ + ULT mode (type 0x03): preset-only SET (58 03 preset ult 00) keeps bands.
            if (table == SonyProtocol.DATA_MDR && p.size >= 5 &&
                SimProfiles.u(p[0]) == 0x58 && SimProfiles.u(p[1]) == 0x03 && SimProfiles.u(p[4]) == 0x00
            ) {
                val now = state[SonyProtocol.DATA_MDR, 0x57, 0x03]?.takeIf { it.size >= 4 } ?: return@SimProfile false
                state[SonyProtocol.DATA_MDR, 0x57, 0x03] = now.copyOf().also {
                    it[2] = p[2]
                    it[3] = p[3]
                }
                true
            } else {
                false
            }
        }
    )
}
