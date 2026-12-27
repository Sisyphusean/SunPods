# WH-H910N profile (reconstructed)

Best evidence-based picture of what the Sony **WH-H910N** (*h.ear on 3 Wireless NC*, 2019, regulatory code **YY2940**, FCC ID **AK8WHH910N**) speaks and exposes over Sony's MDR protocol, for adding it to SunPods and simulating it. Nobody here has a pair, so the byte layouts below are **inferred, not recorded** from a raw packet capture. They are assembled from the official WH-H910N Help Guide, Sony Japan product/spec pages (including official Headphones Connect screenshots), firmware 2.0.2 release notes, FCC/Walkman Blog teardown details, and SunPods' verified MDR v1 reference (`docs/protocol/wh1000xm4_profile.md`, `Wh1000xm4Profile.kt`).

**Headline: the WH-H910N speaks MDR v1, NOT v2.** It launched in late 2019 alongside the WH-1000XM3 / WI-1000XM2 generation (MediaTek MT2811 + Sony QN1 CXD90050, Bluetooth 5.0), uses the legacy `Sony | Headphones Connect` v1 feature set (5-band EQ + CLEAR BASS, NC/Wind Noise Reduction/Ambient 20 levels + Voice Focus, DSEE HX, 2-mode connection quality), and **lacks** v2-only features (no Speak-to-Chat, no 10-band EQ, no wearing detection, no Service Link, no Quick Access, no LE Audio). Even so, SunPods **must** still choose v1 vs v2 dynamically from the `00 00` reply length (`len 4 = v1`, `len 8 = v2`).

Evidence used:

| Code | Source | What it gives |
|---|---|---|
| HG | Sony Help Guide, WH-H910N, `helpguide.sony.net/mdr/whh910n/v1/en/` (topic IDs cited inline as `TP...`) | Exact L/R parts & controls, pairing (`7 s` hold), reset, battery matrix, codecs, DSEE HX, multipoint, voice guidance, box contents |
| SONY-JP | `sony.jp/headphone/products/WH-H910N/` (`spec.html`, `feature_1.html`, `products_picture_y_WH-H910N_*.jpg`) | Specs (`251 g`, `25 mm` driver, BT 5.0, 35h/45h), **5 official two-tone colorways**, official Headphones Connect screenshots confirming **5-band EQ + CLEAR BASS**, **Wind Noise Reduction**, **Ambient 1–20 + Voice Focus**, **Adaptive Sound Control** |
| FW | Sony official firmware **2.0.2** release notes (30 Sep 2020) | Simultaneous **DSEE HX + Equalizer** support; latest official firmware |
| FCC/WMB | FCC ID `AK8WHH910N` (`YY2940`) / The Walkman Blog | MediaTek MT2811SP (BT 5.0) + Sony QN1 (CXD90050) architecture |
| X3/X4 | `docs/protocol/wh1000xm4_profile.md` & `Wh1000xm4Profile.kt` | Verified MDR v1 command tables, framing, `ModelSeries`/`ModelColor` enums, and real WH-1000XM3 capture reference |

Confidence: **High** = confirmed by official Sony Help Guide, official Sony JP screenshot/spec, or two independent sources. **Medium** = strongly implied by Sony docs matching exact v1 definitions. **Low / guess** = inferred from WH-1000XM3/XM4 v1 templates without a raw WH-H910N snoop.

## 1. Protocol version and transport

| Question | Answer | Confidence | Source |
|---|---|---|---|
| Protocol family | **MDR v1** (`01 00 vH vL`, 4-byte reply) | High | 2019 QN1/MT2811 generation; same Headphones Connect UI & feature set as XM3/XM4; `variants.md`/GB v1 docs |
| `RET_PROTOCOL_INFO` | `01 00 vH vL` (len 4, Int16BE; expected ~`01 00 40 10`..`01 00 60 00`) | Low / guess | Same era as WH-1000XM3 (`0x4010`) and WF-SP800N (`0x7000`) |
| Detection rule | **Always** branch on `00 00` reply length (`len 4 = v1`, `len 8 = v2`) | High | X4 section 1.1 |
| RFCOMM UUID | `96CC203E-5068-46AD-B32D-E316F5E069BA` (Sony V1) | High | X4 section 1 (`RFCOMM_V1_ONLY_MODELS`) |
| Framing | Identical to v2: `3e type seq len32BE payload checksum 3c`, escape `3d` + `(b & 0xef)`, ACK `0x01`, Table 1 `0x0c`, Table 2 `0x0e` | High | X4 section 1 |
| Classic Bluetooth name | `WH-H910N (h.ear)` (Help Guide `TP0002402854`!) | High | HG `TP0002402854` |
| BLE helper name | `LE_WH-H910N (h.ear)` (Fast Pair / Swift Pair only; no LE Audio, no GATT MDR) | High | HG `TP0002402854` |
| Name matching regex | `(?<!LE_)WH[- ]?H910N` (handles both `WH-H910N` and `WH-H910N (h.ear)`) | High | HG `TP0002402854` |
| Regulatory code / Firmware | `YY2940` (`AK8WHH910N`); latest official FW **`2.0.2`** (30 Sep 2020) | High | FCC, FW |
| Chipset | MediaTek **MT2811SP** (BT 5.0, Power Class 1) + Sony **QN1** (CXD90050) | High | WMB, SONY-JP |
| Model series / name | `05 01 10 "WH-H910N (h.ear)"` (or `"WH-H910N"`); `ModelSeries` **`0x20` (`HEAR`)** | Medium-High | `variants.md` 1.1 (`0x20 HEAR`), HG |

## 2. Features & hardware facts that decide variants

| Area | WH-H910N detail | Source |
|---|---|---|
| Battery | Single rechargeable Li-ion (3.7 V), **no case** (`caseCharges = 0`) | SONY-JP, HG |
| Battery life (music, DSEE HX OFF) | **Max 35 h** (NC ON / Ambient ON, AAC/SBC), **Max 45 h** (NC OFF, AAC/SBC); LDAC: **25 h** NC ON / **35 h** NC OFF | HG `TP0002402889` |
| Battery life (music, DSEE HX AUTO) | AAC/SBC: **25 h** NC ON / **35 h** NC OFF; LDAC: **22 h** NC ON / **32 h** NC OFF | HG `TP0002402889` |
| Calls / Standby / Charge | Calls: **30 h** NC ON / **40 h** NC OFF; Standby: **40 h** NC ON / **200 h** NC OFF; **~5 h** full charge; **10 min = 2.5 h (150 min)** quick charge | SONY-JP, HG `TP0002402889` |
| Power on / Pairing / Reset | **Power ON:** hold Power ~**2 s** (`TP0002402902`). **Pairing:** hold Power ~**7 s** until blue LED double-flashes (`TP0002402854`). **Reset:** Power + C while charging (`TP0002402823`). **Factory init:** Power + C ≥**7 s** while off & unplugged, blue flashes 4× (`TP0002402826`). | HG |
| Noise control | **OFF / Noise Cancelling / Wind Noise Reduction / Ambient Sound (level 1–20) + Focus on Voice** (confirmed in official screenshot `y_WH-H910N_007.jpg`!) | SONY-JP, HG |
| Adaptive Sound Control | Supported (Still / Walking / Running / Transport + Location learning, `y_WH-H910N_019/020.jpg`) | SONY-JP, HG `TP0002402852` |
| Equalizer | **5-band + CLEAR BASS**: `400 Hz, 1 kHz, 2.5 kHz, 6.3 kHz, 16 kHz`, steps `-10..+10` (21 steps), 11 modes (`Off`, `Bright`, `Excited`, `Mellow`, `Relaxed`, `Vocal`, `Treble Boost`, `Bass Boost`, `Speech`, `Manual`, `Custom 1`, `Custom 2`) — confirmed in `y_WH-H910N_005.jpg`! | SONY-JP |
| DSEE | **DSEE HX** (`Off` / `Auto`), simultaneous with EQ since **FW 2.0.2** | HG `TP0002402904`, FW |
| Codecs & Sound Quality Mode | **SBC, AAC, LDAC** (`990 kbps` max). 2 modes: `Priority on sound quality` (`0x00`) / `Priority on stable connection` (`0x01`) | HG `TP0002402882`, `TP0002402920` |
| Controls & Touch Panel | **Left cup:** Power, `C` (Custom), LED, 3.5 mm jack, exposed USB-C, NFC N-Mark. **Right cup:** Touch sensor panel (fixed gestures + Quick Attention palm cover). | HG `i0100`/`i0110` |
| Custom `C` button | Assignable in app (`NC/ASM`, Google Assistant, Amazon Alexa) | HG `TP0002402852` |
| Multipoint | 2 devices (one A2DP + one HFP/HSP classic split; `TP0002402858`) | HG |
| Voice guidance | On/Off + Language switch | HG `TP0002402852` |
| Auto Power Off | Supported in app (`TP0002402852`) | HG |
| **Absent vs WH-1000XM4** | **NO Speak-to-Chat**, **NO wearing detection / auto-pause**, **NO NC Optimizer** (personal/barometric — unlike WI-1000XM2 and WH-1000XM4!), **NO VPT/Surround** (unlisted in HG), **NO DSEE Extreme** (HX only), **NO LE Audio / LC3 / Quick Access / Service Link** | HG `TP0002402852` |

## 3. Reconstructed MDR v1 Table 1 support list (`0x0c`)

One-byte-per-function v1 list (`07 00 n fn1..fnn`). Reconstructed from WH-1000XM3/XM4 v1 definitions minus features absent on WH-H910N (`0x81` NC Optimizer, `0xf3` wearing detection, `0xf5` Speak-to-Chat):

| FT | Name | Expected | Confidence | Evidence |
|---|---|---|---|---|
| `0x11` | `BATTERY_LEVEL` (`10 00` → `11 00 lvl st`) | yes | High | Single battery; X3/X4 |
| `0xc1` | `ACTION_LOG_NOTIFIER` | yes | Medium | Standard v1 (X3) |
| `0x12` | `UPSCALING_INDICATOR` (`14 00`) | yes | Medium | DSEE HX |
| `0x13` | `CODEC_INDICATOR` (`18 00`) | yes | High | HG `TP0002402852` ("Display Bluetooth connection codec") |
| `0x14` | `BLE_SETUP` (`1c 00`/`1c 01`) | yes | Medium | Has `LE_WH-H910N (h.ear)` |
| `0x21` | `POWER_OFF` (`22 00 01`) | yes | High | HG `TP0002402852` ("Turn off the headset") |
| `0x30` | `FW_UPDATE` | yes | High | HG `TP0002402852`, FW 2.0.2 |
| `0x71` | `AUTO_NC_ASM` (Adaptive Sound Control) | yes | High | SONY-JP `y_WH-H910N_019/020.jpg` |
| `0x62` | `NC_AND_ASM` (`66 02` / `68 02`, **type `0x02`**, `ncType=02` WNR + `asmType=01` 20 steps + Voice Focus) | yes | High | SONY-JP `y_WH-H910N_007.jpg` literally shows OFF / NC / Wind Noise Reduction / Ambient 1–20 / Voice Focus! |
| `0x51` | `PRESET_EQ` (`56 01` / `58 01`, **type `0x01`**, 5 bands + CB, 21 steps, 12 presets incl. Off/Manual/Custom 1–2) | yes | High | SONY-JP `y_WH-H910N_005.jpg` |
| `0xa1` | `PLAYBACK_CONTROLLER` (`a6 01 20`, `a4 01 00`) | yes | High | HG `TP0002402852` (volume, play/pause, skip) |
| `0xe1` | `CONNECTION_MODE` (`e6 01 00 v`: 00 Quality / 01 Stable) | yes | High | HG `TP0002402882` |
| `0xe2` | `UPSCALING` (`e6 02 00 v`, `e1 02 00 00` = **DSEE HX**, AUTO_OFF) | yes | High | HG `TP0002402904`, FW 2.0.2 |
| `0xd1` | `GENERAL_SETTING_1` (`ASSIGNABLE_KEY_SETTING`, `C` button) | yes | Medium-High | HG `TP0002402852` ("Change function of C button") |
| `0xd2` | `GENERAL_SETTING_2` (`TOUCH_PANEL_SETTING` — if toggleable; verify on real HW) | Low-Medium | Check `d0 d2` | HG does not explicitly list disabling touch panel |
| `0xf4` | `AUTO_POWER_OFF` (`f6 04`) | yes | High | HG `TP0002402852` |
| `0x39` | `VOICE_GUIDANCE` (T2 `46 01 01`/`02`) | yes | High | HG `TP0002402852` |
| `0x81`, `0xf3`, `0xf5` | NC Optimizer, Control by Wearing, Speak-to-Chat | **absent** | High | Not in HG feature list |
| `0x15`, `0x17`, `0x18`, `0xd3` | L/R battery/link, case, multipoint toggle | **absent** | High (L/R/case) / Medium (`d3`) | Over-ear headphones; classic HFP/A2DP multipoint without toggle in HG |

Draft reconstructed support list (17 functions): `07 00 11 11 c1 12 13 14 21 30 71 62 51 a1 e1 e2 d1 f4 39` (plus optional `d2` if real unit exposes touch panel on/off).

> **MDR v1 safety reminder:** NEVER send v2 `22 00` (v2 battery GET) to WH-H910N — on v1, `0x22` is **`SET_POWER_OFF`**! Battery is **`10 00` → `11 00 lvl status`** (status: `00` not charging, `01` charging, `f0` unknown), and on/off booleans in v1 are **not inverted** (`00` = OFF, `01` = ON).

## 4. Official colorways, `ModelColor` bytes & UI swatch hexes

`04 03` (`SERIES_AND_COLOR_INFO`) expected reply: `05 03 20 cc` (`0x20` = `ModelSeries.HEAR`). Official `ModelColor` enum bytes match Sony's shared enum (`variants.md` 1.1 & `ModelColor.java`), paired with **RGB hexes sampled directly from Sony JP's official studio photo (`products_picture_WH-H910N.jpg`)**:

| Colorway | Sony JP / Global SKU | `ModelColor` Byte (`05 03 20 cc`) | Sampled Shell Hex | Sampled Earpad Hex | Notes |
|---|---|---|---|---|---|
| **Black** | `WH-H910N/BM` (`/B`) | `0x01` `BLACK` | `#2D2D2E` | `#2C2C2C` | Embossed geometric pattern earpads; silver/white `SONY` |
| **Red** | `WH-H910N/RM` (`/R`) | `0x04` `RED` | `#AF1525` | `#353233` | Smooth matte black earpads; black `SONY` |
| **Blue** | `WH-H910N/LM` (`/L`) | `0x05` `BLUE` | `#425664` | `#929E9B` | Smooth muted sage-grey earpads; silver `SONY` |
| **Green** *(Ash Green)* | `WH-H910N/GM` (`/G`) | `0x08` `GREEN` | `#767863` | `#E2C3AE` | Smooth pale peach/blush earpads; silver `SONY` |
| **Orange** | `WH-H910N/DM` (`/D`) | `0x0C` `ORANGE` | `#F27D53` | `#CDB8AD` | Speckled terrazzo earpads (mint-grey + orange flecks); silver `SONY` |

*(Always read `04 03` from real hardware and fall back to `0x01` Black if unknown.)*

## 5. SunPods integration notes
- Add `WH_H910N` to `EarbudModel` (over-ear, single battery, `caseCharges = 0`, rated **35 h NC on / 45 h NC off**), regex `(?<!LE_)WH[- ]?H910N`.
- Add `WH_H910N` to `RFCOMM_V1_ONLY_MODELS` alongside `WH_1000XM4`.
- Pairing copy: *"Hold the Power button for about 7 seconds until the blue light double-flashes and you hear \"Bluetooth pairing\"."*
- Soft black drawstring pouch only — **do not** render a hard charging/zipper case for WH-H910N.
- Keep `Wh1000xm4Profile.kt` as template for `WhH910nProfile.kt` (change `05 01` model name, `05 02` FW `2.0.2`, `05 03 20 cc`, drop `0x81`/`0xf3`/`0xf5`/`0xd3`, set `e1 02 00 00` for DSEE HX).

## 6. Open probes to settle on a real WH-H910N
1. `00 00` → exact 2-byte v1 protocol version.
2. `06 00` → exact support-function byte list (confirm `0x21`, `0xd1`, `0xd2`, `0x14`, `0xc1`).
3. `04 01`, `04 02`, `04 03` → exact model string (`"WH-H910N"` vs `"WH-H910N (h.ear)"`), series byte (`0x20`), and all 5 `ModelColor` bytes (`0x01`/`0x04`/`0x05`/`0x08`/`0x0C`).
4. `60 02` / `66 02` → confirm `ncType = 0x02` (WNR) and sticky Voice Focus byte.
5. `50 01 01` / `5a 01` → confirm exact 12 preset IDs and `400 Hz..16 kHz` bands.
6. `e0 02` → confirm `upscalingType = 0x00` (`DSEE HX`).

## Sources
- Sony Help Guide WH-H910N (`YY2940`): https://helpguide.sony.net/mdr/whh910n/v1/en/
- Sony Japan product & spec pages: https://www.sony.jp/headphone/products/WH-H910N/
- Sony Firmware 2.0.2 release notes (30 Sep 2020)
- FCC ID `AK8WHH910N` / The Walkman Blog
- Local docs: `docs/protocol/wh1000xm4_profile.md`, `docs/protocol/variants.md`, `Wh1000xm4Profile.kt`
