package com.peyi.sonypodsbattery

/**
 * Simulated Sony WF-C510 earbuds (YY2982), reconstructed from docs/protocol/wf_c510_profile.md.
 * No physical capture is available yet; replace once a live capture arrives.
 *
 * Key differences from WF-C710N / WF-C700N:
 *  - MDR v2 with Ambient Sound Mode ONLY (NO ANC hardware): rewrite keeps NC disabled.
 *  - Plain DSEE (0x01), SBC/AAC only (NO LDAC, NO LE Audio).
 *  - No IR wearing sensor (time-based Auto Power Off 0x24; no 0x25 or 0xf1).
 *  - No Speak-to-Chat (0xfc), no Fit Test (0xf6), no Head Gestures (0xff).
 *  - Physical buttons (0xf3), Multipoint (d1), Quick Access (0xfd) + Service Link (0xb2).
 */
internal object WfC510Profile {
    /** [color]: Sony's colour code (0x01 Black, 0x02 White, 0x05 Blue, 0x07 Yellow). */
    fun build(color: Int = 0x01): SimProfile = SimProfile(
        EarbudModel.WF_C510,
        recorded = """
            12 01 00 03 00 30 18 00 00
            12 05 01 07 57 46 2d 43 35 31 30
            12 05 02 05 31 2e 31 2e 35
            12 05 03 50 ${"%02x".format(color)}
            12 07 00 11 11 ff 12 ff 13 ff 23 ff 24 36 29 ff 2a ff 50 11 6b 08 a1 12 b2 43 d1 3b e1 1a e2 1b f3 26 f9 41 fd 2b
            14 07 00 02 32 ff 42 3d
            12 13 01 01 01
            12 13 02 02
            12 13 03 01 00
            12 23 09 55 00 50 00 64 64
            12 23 0a 46 00 1e
            12 21 04 04 00 04 01 11
            12 23 04 00
            12 27 04 04 04
            12 61 17 02 00 00 14 01 01 00 14 01
            12 63 17 00
            12 67 17 01 01 01 00 14
            12 57 00 10 06 0a 0a 0a 0a 0a 0a
            12 e1 01 01
            12 e3 01 00
            12 e7 01 00
            12 e3 00 00
            12 e7 00 00
            12 f1 03 02 00 01 35 03 35 02 00 00 04 03 24 20 05 00 00 20 01 21 02 22 21 30 03 24 ff 01 00 00 00 01 01 20 03 35 02 00 00 04 03 23 20 05 00 00 20 01 21 02 22 21 30 03 23 ff 01 00 00 00
            12 f3 03 02 00 00
            12 f7 03 02 35 20
            12 fb 03 01 00 01 00 04
            12 f1 0d 00 00 02 01 00 00 02 00 00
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
        rewrite = { _, table, p ->
            // WF-C510 has Ambient Sound Mode only (no ANC hardware): clamp NC requests to Ambient.
            if (table == SonyProtocol.DATA_MDR && p.size >= 7 &&
                SimProfiles.u(p[0]) == 0x68 && SimProfiles.u(p[1]) == 0x17 &&
                SimProfiles.u(p[3]) == 0x01 && SimProfiles.u(p[4]) == 0x00
            ) {
                p.copyOf().also { it[4] = 0x01 }
            } else p
        },
        onSet = { state, table, p ->
            SimProfiles.eqSet(state, table, p) || SimProfiles.touchSetNoVolume(state, table, p)
        }
    )
}
