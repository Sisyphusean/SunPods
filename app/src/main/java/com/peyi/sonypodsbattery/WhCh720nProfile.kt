package com.peyi.sonypodsbattery

/**
 * Simulated Sony WH-CH720N headphones (YY2966), reconstructed from
 * docs/protocol/wh_ch720n_profile.md. No raw 06 00 capture is in this repo yet.
 *
 * Key traits:
 *  - MDR v2, single battery (0x20: 22 00 -> 23 00 level charging), no carry case.
 *  - NC/Ambient type 0x17 (0x6b) with level 0-20 + Focus on Voice + ASC (0x70).
 *  - 5-band EQ + Clear Bass (0x50), plain DSEE (0x01), SBC/AAC only (NO LDAC, NO LE Audio).
 *  - No wearing sensor (time-based Auto Power Off 0x24; no 0x25 or 0xf1).
 *  - Multipoint on d1. No touch panel, no Speak-to-Chat, no Quick Access / Service Link, no ULT.
 */
internal object WhCh720nProfile {
    /** [color]: Sony's colour code (0x01 Black, 0x02 White, 0x05 Blue, 0x06 Pink). */
    fun build(color: Int = 0x01): SimProfile = SimProfile(
        EarbudModel.WH_CH720N,
        recorded = """
            12 01 00 03 00 30 18 00 00
            12 05 01 09 57 48 2d 43 48 37 32 30 4e
            12 05 02 05 31 2e 31 2e 36
            12 05 03 50 ${"%02x".format(color)}
            12 07 00 10 12 ff 13 ff 20 ff 23 ff 24 36 50 11 6b 08 70 01 90 ff 93 ff a1 12 d1 3b e1 1a e2 1b f4 23 f9 41
            14 07 00 02 32 ff 42 3d
            12 13 02 02
            12 13 03 01 00
            12 23 00 5a 00
            12 21 04 04 00 04 01 11
            12 23 04 00
            12 27 04 04 04
            12 61 17 02 00 00 14 01 01 00 14 01
            12 63 17 00
            12 67 17 01 01 00 00 14
            12 71 00 03 08 10 20
            12 57 00 10 06 0a 0a 0a 0a 0a 0a
            12 e1 01 01
            12 e3 01 00
            12 e7 01 00
            12 e3 00 00
            12 e7 00 00
            12 f1 04 03 04 30 31 32 ff
            12 f3 04 00
            12 f7 04 30
            12 f7 09 00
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
                SimProfiles.u(p[0]) == 0xd8 && SimProfiles.u(p[1]) == 0xd1 -> 0x07
                else -> null
            }
        },
        onSet = { state, table, p -> SimProfiles.eqSet(state, table, p) }
    )
}
