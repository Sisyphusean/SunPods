package com.peyi.sonypodsbattery

/**
 * Simulated Sony LinkBuds (WF-L900 / YY2953), reconstructed from docs/protocol/wf_l900_profile.md.
 * No physical capture is available yet; replace once a live capture arrives.
 *
 * Key traits:
 *  - Open-ring driver design: NO ANC / Ambient Sound Mode (0x61..0x6d absent).
 *  - MDR v2 with L/R/case battery with thresholds (22 09 / 22 0a).
 *  - IR wearing detection (0xf1, 0x25), Speak-to-Chat (0xfc type 0c), Wide Area Tap (0xf3 + T2 0xf1).
 *  - 5-band EQ + Clear Bass (0x50), plain DSEE (0x01), SBC/AAC only (NO LDAC, NO LE Audio).
 *  - Multipoint (d1), Quick Access (0xfd) + Service Link (0xb2), Voice Assistant (0xf4).
 *  - No Fit Test (0xf6), no Head Gestures (0xff).
 */
internal object WfL900Profile {
    /** [color]: Sony's colour code (0x09 Gray, 0x02 White). */
    fun build(color: Int = 0x09): SimProfile = SimProfile(
        EarbudModel.WF_L900,
        recorded = """
            12 01 00 03 00 30 18 00 00
            12 05 01 08 4c 69 6e 6b 42 75 64 73
            12 05 02 05 34 2e 32 2e 31
            12 05 03 60 ${"%02x".format(color)}
            12 07 00 13 11 ff 12 ff 13 ff 23 ff 25 36 29 ff 2a ff 50 11 a1 12 b2 43 d1 3b e1 1a e2 1b f1 38 f3 26 f4 23 f9 41 fc 0d fd 2b
            14 07 00 03 32 ff 42 3d f1 ff
            12 13 01 01 01
            12 13 02 02
            12 13 03 01 00
            12 23 09 50 00 4b 00 64 64
            12 23 0a 50 00 1e
            12 21 05 02 10 11
            12 23 05 00
            12 27 05 10 00
            12 57 00 00 06 0a 0a 0a 0a 0a 0a
            12 e1 01 01
            12 e3 01 00
            12 e7 01 00
            12 e3 00 00
            12 e7 00 00
            12 f3 01 00
            12 f7 01 00
            12 f1 0c 01 05 0f 1e
            12 f3 0c 00 00
            12 f7 0c 01 01
            12 fb 0c 00 01
            12 f1 03 02 00 02 20 02 20 03 00 01 20 02 21 03 24 ff 01 00 01 00 01 02 20 02 20 03 00 01 20 02 21 03 23 ff 01 00 01 00
            12 f3 03 02 00 00
            12 f7 03 02 20 20
            12 fb 03 00
            12 f1 0d 00 00 02 01 00 00 02 00 00
            12 f3 0d 00
            12 f7 0d 02 00 00
            12 f1 04 03 04 30 31 32 ff
            12 f3 04 00
            12 f7 04 ff
            12 f7 09 00
            12 b1 10 01 00
            12 b3 10 00
            12 b7 10 01
            12 d1 d1 00 01 12 4d 55 4c 54 49 50 4f 49 4e 54 5f 53 45 54 54 49 4e 47 00
            12 d3 d1 00
            12 d7 d1 00 00
            12 a1 01 1f 10
            12 a3 01 00 01 00
            12 a7 01 01 00
            12 a7 20 0b
            12 a7 21 05
            14 41 01 03 00 00 00 01 0f 01 02 03 04 05 06 07 08 09 0a 0b 0d 0f 10 f0
            14 43 01 00 00
            14 47 01 00 01
            14 47 20 00
            14 31 02 08 02 00
            14 33 02 00 00
        """,
        confirm = { state, table, p ->
            when {
                table != SonyProtocol.DATA_MDR || p.size < 2 -> null
                SimProfiles.u(p[0]) == 0xd8 && SimProfiles.u(p[1]) == 0xd1 -> 0x07
                SimProfiles.u(p[0]) == 0xf8 && SimProfiles.u(p[1]) == 0x03 && p.size >= 5 ->
                    0x0f.takeIf { SimProfiles.movesPlayback(state, p) }
                else -> null
            }
        },
        onSet = { state, table, p ->
            SimProfiles.eqSet(state, table, p) || SimProfiles.touchSetNoVolume(state, table, p)
        }
    )
}
