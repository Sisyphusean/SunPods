package com.peyi.sonypodsbattery

/**
 * Simulated Sony LinkBuds Clip (WF-LC900 / YY2999), reconstructed from
 * docs/protocol/linkbuds_clip_profile.md (Sound Connect 13.2.1 enums + Sony specs + FCC AK8YY2999).
 * No physical capture is available yet; replace once a live capture arrives.
 *
 * Key differences from WF-C710N / WF-1000XM6:
 *  - Open-ear clip-on design: NO ANC, NO Ambient Sound (0x61..0x6d absent), NO ASC (0x70).
 *  - Listening Modes: Voice Boost (0xe8, type 06), Sound Leakage Reduction (0xe9, type 07),
 *    and BGM Effect (0xe4, type 03, FW 2.0.1+).
 *  - 10-band EQ (0x57, PRESET_EQ_AND_ERRORCODE) with classic presets ignored.
 *  - Classic Audio only (SBC / AAC); NO LDAC, NO LE Audio (0x40..0x4f, 0xe7 absent).
 *  - No IR wearing sensor (no 0xf1 or 0x25); time-based Auto Power Off (0x24) instead.
 *  - Wide Area Tap (0xf3 + T2 0xf1) and Quick Access (0xfd, DOUBLE/TRIPLE) with Service Link (0xb2).
 *  - No Speak-to-Chat (0xfc), no Fit Test (0xf6), no Head Gestures (0xff).
 */
internal object LinkBudsClipProfile {
    /**
     * [color]: Sony's colour code (0x01 Black, 0x08 Green; Greige/Lavender unverified:
     * 0x09 GRAY or 0x0b CREAM for Greige, 0x0e VIOLET or 0x06 PINK for Lavender).
     */
    fun build(color: Int = 0x01): SimProfile = SimProfile(
        EarbudModel.LINKBUDS_CLIP,
        recorded = """
            12 01 00 03 00 30 18 00 00
            12 05 01 0d 4c 69 6e 6b 42 75 64 73 20 43 6c 69 70
            12 05 02 05 32 2e 30 2e 31
            12 05 03 60 ${"%02x".format(color)}
            12 07 00 14 11 ff 12 ff 13 ff 21 ff 23 ff 24 36 2a ff 57 11 90 ff a1 12 b2 43 d1 3b e1 1a e2 1b e4 ff e8 ff e9 ff f3 26 f9 41 fd 2b
            14 07 00 04 32 ff 42 3d f1 ff f2 ff
            12 13 01 01 01
            12 13 02 02
            12 13 03 01 00
            12 23 01 55 00 50 00
            12 23 0a 46 00 1e
            12 21 04 04 00 04 01 11
            12 23 04 00
            12 27 04 04 04
            12 51 04 0a 0d 09 00 00 30 00 31 00 32 00 33 00 a0 00 a1 00 a2 00 a3 00
            12 5b 00 0a 01 00 1f 01 00 3f 01 00 7d 01 00 fa 01 01 f4 01 03 e8 01 07 d0 01 0f a0 01 1f 40 01 3e 80
            12 53 00 00
            12 57 00 a0 0a 06 06 06 06 06 06 06 06 06 06
            12 e1 01 01
            12 e3 01 00
            12 e7 01 00
            12 e3 00 00
            12 e7 00 00
            12 e1 03 01 03
            12 e3 03 00
            12 e7 03 01 00
            12 e1 06 00
            12 e3 06 00
            12 e7 06 01
            12 e1 07 00
            12 e3 07 00
            12 e7 07 01
            12 f1 03 02 00 00 35 03 35 04 01 01 43 02 44 22 10 03 24 00 02 04 01 02 03 04 20 05 00 00 20 01 21 02 22 21 30 03 24 ff 01 00 00 00 01 00 20 03 35 04 01 01 43 02 44 22 10 03 23 00 02 04 01 02 03 04 20 05 00 00 20 01 21 02 22 21 30 03 23 ff 01 00 00 00
            12 f3 03 02 00 00
            12 f7 03 02 35 20
            12 fb 03 01 00 01 00 01
            12 f1 0d 00 00 02 01 00 00 02 00 00
            12 f3 0d 00
            12 f7 0d 02 00 00
            12 b1 10 01 00
            12 b3 10 00
            12 b7 10 01
            12 f7 09 00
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
            14 37 02 01 41 41 3a 42 42 3a 43 43 3a 44 44 3a 45 45 3a 30 31 01 5a 02 0c 05 50 69 78 65 6c 01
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
            SimProfiles.eqSet(state, table, p, SimProfiles.EQ_10BAND_ACCEPTED) ||
                SimProfiles.touchSetNoVolume(state, table, p)
        }
    )
}
