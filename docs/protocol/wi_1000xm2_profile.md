# WI-1000XM2 profile (reconstructed)

Best evidence-based picture of what the Sony **WI-1000XM2** flexible silicone neckband ANC earphones (2019, regulatory code **YY2928**, FCC ID **AK8WI1000XM2**, dev code **HDX-2928**) speak and expose over Sony's MDR protocol, for adding them to SunPods and simulating them. Nobody here has a pair, so the byte layouts below are **inferred, not recorded** from a raw packet capture. They are assembled from the official WI-1000XM2 Help Guide, Sony Japan product/spec pages, firmware 2.0.2 release notes, 52Audio & Walkman Blog teardowns, Gadgetbridge feature notes, and SunPods' verified MDR v1 reference (`docs/protocol/wh1000xm4_profile.md`, `Wh1000xm4Profile.kt`).

**Headline: the WI-1000XM2 speaks MDR v1, NOT v2.** It uses the exact same 2019 hardware generation as the WH-H910N and WH-1000XM3 (**Sony QN1 CXD90050 + MediaTek MT2811**, Bluetooth 5.0), exposes **single-battery** status (`10 00`, NO L/R battery, NO smart case battery — its zippered fabric case is passive!), includes **NC Optimizer** (personal + atmospheric/barometric pressure!), **5-band EQ + CLEAR BASS**, **DSEE HX**, **Adaptive Sound Control**, **2-mode connection quality**, and an assignable **`C` (Custom)** button on the in-line cable remote. It **lacks** Speak-to-Chat, wearing detection, touch panel, Quick Access, Service Link, and LE Audio. Always branch on the `00 00` reply length (`len 4 = v1`, `len 8 = v2`).

Evidence used:

| Code | Source | What it gives |
|---|---|---|
| HG | Sony Help Guide, WI-1000XM2, `helpguide.sony.net/mdr/wi1000xm2/v1/en/` (topic IDs cited inline as `TP...`) | Exact parts & in-line remote layout, pairing (`7 s` hold), reset/init, NC Optimizer (`TP0002402891`), battery matrix (`TP0002402889`), codecs, DSEE HX, magnetic buds (`TP0002404807`), carry case stowage (`TP0002402838`) |
| SONY-JP | `sony.jp/headphone/products/WI-1000XM2/` (`spec.html`, `y_WI-1000XM2_001..011.jpg`) | Specs (`58 g` total / `44 g` main, BT 5.0, hybrid 9 mm + BA, 10h/12h/15h, 3.5h charge, 10 min = 80 min), carry case photos |
| FW | Sony official firmware **2.0.2** release notes (30 Sep 2020) | Simultaneous **DSEE HX + Equalizer** support; latest official firmware |
| TD | 52Audio teardown & Walkman Blog (`AK8WI1000XM2` / `YY2928` / `HDX-2928`) | QN1 (`CXD90050`), MediaTek `MT2811`, `290 mAh` Li-Po (`561150`), TI `BQ27421` fuel gauge, NFC in right arm |
| GB | Gadgetbridge WI-1000XM2 feature documentation | Confirms NC Optimizer trigger, EQ custom presets + CLEAR BASS, Ambient Sound Control, DSEE HX |
| X3/X4 | `docs/protocol/wh1000xm4_profile.md` & `Wh1000xm4Profile.kt` | Verified MDR v1 command tables, framing, `ModelSeries`/`ModelColor` enums, and real WH-1000XM3 capture |

Confidence: **High** = confirmed by official Sony Help Guide, official Sony JP spec, teardown, or two independent sources. **Medium** = strongly implied by Sony docs matching exact v1 definitions. **Low / guess** = inferred from WH-1000XM3/XM4 v1 templates without a raw WI-1000XM2 snoop.

## 1. Protocol version and transport

| Question | Answer | Confidence | Source |
|---|---|---|---|
| Protocol family | **MDR v1** (`01 00 vH vL`, 4-byte reply) | High | 2019 QN1/MT2811 generation; same v1 protocol as WH-1000XM3 / WH-H910N |
| `RET_PROTOCOL_INFO` | `01 00 vH vL` (len 4, Int16BE; expected ~`01 00 40 10`..`01 00 60 00`) | Low / guess | Same era as WH-1000XM3 (`0x4010`) |
| Detection rule | **Always** branch on `00 00` reply length (`len 4 = v1`, `len 8 = v2`) | High | X4 section 1.1 |
| RFCOMM UUID | `96CC203E-5068-46AD-B32D-E316F5E069BA` (Sony V1) | High | X4 section 1 (`RFCOMM_V1_ONLY_MODELS`) |
| Framing | Identical to v2: `3e type seq len32BE payload checksum 3c`, escape `3d` + `(b & 0xef)`, ACK `0x01`, Table 1 `0x0c`, Table 2 `0x0e` | High | X4 section 1 |
| Classic Bluetooth name | `WI-1000XM2` | High | HG `TP0002402854` |
| BLE helper name | `LE_WI-1000XM2` (Fast Pair / Swift Pair only; no LE Audio, no GATT MDR) | High | HG `TP0002402854` |
| Name matching regex | `(?<!LE_)WI[- ]?1000XM2` | High | HG |
| Regulatory code / Firmware | `YY2928` (`AK8WI1000XM2`, `HDX-2928`); latest official FW **`2.0.2`** (30 Sep 2020) | High | FCC, FW |
| Chipset | MediaTek **MT2811** (BT 5.0, Power Class 1) + Sony **QN1** (CXD90050) + TI **BQ27421** fuel gauge | High | TD |
| Model series / name | `05 01 0a "WI-1000XM2"`; `ModelSeries` **`0x70` (`NECKBAND`)** | High | `variants.md` 1.1 (`0x70 NECKBAND`), GitHub MDR docs |

## 2. Features & hardware facts that decide variants

| Area | WI-1000XM2 detail | Source |
|---|---|---|
| Battery | Single rechargeable Li-ion polymer (`290 mAh / 3.7 V`), **passive zippered case only** (`caseCharges = 0`) | TD, SONY-JP |
| Battery life (music, DSEE HX OFF) | **Max 10 h** (NC ON), **Max 12 h** (Ambient ON), **Max 15 h** (NC OFF) on AAC/SBC; LDAC: **7.5 h** NC ON / **8.5 h** Ambient / **10 h** NC OFF | HG `TP0002402889` |
| Battery life (music, DSEE HX AUTO) | AAC/SBC: **7.5 h** NC ON / **8.5 h** Ambient / **10 h** NC OFF; LDAC: **7 h** NC ON / **8 h** Ambient / **9.5 h** NC OFF | HG `TP0002402889` |
| Calls / Standby / Wired NC | Calls: **9 h** NC ON / **10 h** Ambient / **13 h** NC OFF; Standby: **11 h** NC ON / **13 h** Ambient / **100 h** NC OFF; Wired + Power ON: **8.5 h** NC / **9.5 h** Ambient / **11 h** OFF | HG `TP0002402889` |
| Charging | **~3.5 h** full charge; **10 min = 80 min** playback | SONY-JP, HG `TP0002402889` |
| Power on / Pairing / Reset | **Power ON:** hold Power ~**2 s** (`TP0002402902`). **Pairing:** hold Power ~**7 s** until blue LED double-flashes (`TP0002402854`). **Reset:** Power + C while charging (`TP0002402823`). **Factory init:** Power + **Play/Call** ≥**7 s** while off & unplugged, blue flashes 4× (`TP0002402826`). *(Note difference vs WH-H910N which uses Power + C!)* | HG |
| Noise control | **OFF / Noise Cancelling / Wind Noise Reduction / Ambient Sound (level 1–20) + Focus on Voice** | HG `TP0002402820`/`2909`, GB |
| **NC Optimizer** | **YES** — Personal + Barometric Pressure optimization (`TP0002402891`; triggered via app or holding `C` button ~2 s!) | HG `TP0002402891`, GB |
| Adaptive Sound Control | Supported (app-side `AUTO_NC_ASM`) | HG `TP0002402852` |
| Equalizer | **5-band + CLEAR BASS** (`400 Hz, 1 kHz, 2.5 kHz, 6.3 kHz, 16 kHz`, steps `-10..+10`, presets + Manual/Custom 1–2) | HG `TP0002402852`, GB |
| DSEE | **DSEE HX** (`Off` / `Auto`), simultaneous with EQ since **FW 2.0.2** | HG `TP0002402904`, FW |
| Codecs & Sound Quality Mode | **SBC, AAC, LDAC** (`990 kbps`). 2 modes: `Priority on sound quality` (`0x00`) / `Priority on stable connection` (`0x01`) | HG `TP0002402882`, `TP0002402920` |
| Controls | **In-line remote (LEFT wire):** `+` (dot), Play/Call, `–`, `C` (Custom), call mic. **LEFT pod:** Power, 3.5 mm jack, USB-C under rubber flap, LED. **RIGHT pod:** NFC N-Mark. **NO touch panel.** | HG `i0100` |
| Magnetic earbuds | Built-in magnets on flat earbud backs snap L & R together (`TP0002404807`); **passive magnet only** (does NOT auto-pause or power off like some competitors) | HG `TP0002404807` |
| Multipoint | Classic 2-device split (A2DP + HFP/HSP, `TP0002402858`) | HG |
| Voice guidance & Auto Power Off | Both supported via Headphones Connect | HG `TP0002402852` |
| **Absent vs WH-1000XM4** | **NO Speak-to-Chat**, **NO wearing detection**, **NO touch panel / Quick Attention**, **NO DSEE Extreme** (HX only), **NO LE Audio / LC3 / Service Link / Quick Access** | HG `TP0002402852` |

## 3. Reconstructed MDR v1 Table 1 support list (`0x0c`)

One-byte-per-function v1 list (`07 00 n fn1..fnn`). Reconstructed from WH-1000XM3/XM4 v1 definitions, **keeping `0x81` NC Optimizer** and dropping `0xd2` (no touch panel), `0xf3` (no wearing detection), `0xf5` (no Speak-to-Chat):

| FT | Name | Expected | Confidence | Evidence |
|---|---|---|---|---|
| `0x11` | `BATTERY_LEVEL` (`10 00` → `11 00 lvl st`) | yes | High | Single battery (TI BQ27421); NOT L/R |
| `0xc1` | `ACTION_LOG_NOTIFIER` | yes | Medium | Standard v1 (X3) |
| `0x12` | `UPSCALING_INDICATOR` (`14 00`) | yes | Medium | DSEE HX |
| `0x13` | `CODEC_INDICATOR` (`18 00`) | yes | High | HG `TP0002402852` |
| `0x14` | `BLE_SETUP` (`1c 00`/`1c 01`) | yes | Medium | Has `LE_WI-1000XM2` |
| `0x21` | `POWER_OFF` (`22 00 01`) | yes | High | HG `TP0002402852` |
| `0x30` | `FW_UPDATE` | yes | High | HG, FW 2.0.2 |
| `0x71` | `AUTO_NC_ASM` (Adaptive Sound Control) | yes | High | HG `TP0002402852` |
| `0x62` | `NC_AND_ASM` (`66 02` / `68 02`, **type `0x02`**, `ncType=02` WNR + `asmType=01` 20 steps + Voice Focus) | yes | High | HG, GB |
| `0x81` | `NC_OPTIMIZER` (`80 01` / `84 01 00 01` / `86 01`, personal + barometric pressure!) | yes | High | HG `TP0002402891`, GB |
| `0x51` | `PRESET_EQ` (`56 01` / `58 01`, **type `0x01`**, 5 bands + CB, 21 steps, 12 presets) | yes | High | HG `TP0002402852`, GB |
| `0xa1` | `PLAYBACK_CONTROLLER` (`a6 01 20`, `a4 01 00`) | yes | High | HG `TP0002402852` |
| `0xe1` | `CONNECTION_MODE` (`e6 01 00 v`: 00 Quality / 01 Stable) | yes | High | HG `TP0002402882` |
| `0xe2` | `UPSCALING` (`e6 02 00 v`, `e1 02 00 00` = **DSEE HX**, AUTO_OFF) | yes | High | HG `TP0002402904`, FW 2.0.2 |
| `0xd1` | `GENERAL_SETTING_1` (`ASSIGNABLE_KEY_SETTING`, `C` button) | yes | Medium-High | HG `TP0002402852` |
| `0xf4` | `AUTO_POWER_OFF` (`f6 04`) | yes | High | HG `TP0002402852` |
| `0x39` | `VOICE_GUIDANCE` (T2 `46 01 01`/`02`) | yes | High | HG `TP0002402852` |
| `0xd2`, `0xf3`, `0xf5` | Touch panel, Control by Wearing, Speak-to-Chat | **absent** | High | Physical inline remote; no proximity sensor or STC |
| `0x15`, `0x17`, `0x18` | L/R battery/link, cradle battery | **absent** | High | Single neckband battery, passive zipper case |

Draft reconstructed support list (17 functions): `07 00 11 11 c1 12 13 14 21 30 71 62 81 51 a1 e1 e2 d1 f4 39`.

> **MDR v1 safety reminder:** NEVER send v2 `22 00` (v2 battery GET) to WI-1000XM2 — on v1, `0x22` is **`SET_POWER_OFF`**! Battery is **`10 00` → `11 00 lvl status`**, and v1 booleans are **not inverted** (`00` = OFF, `01` = ON).

## 4. Official colorways, `ModelColor` bytes & UI swatch hexes

`04 03` (`SERIES_AND_COLOR_INFO`) expected reply: `05 03 70 cc` (`0x70` = `ModelSeries.NECKBAND`). Official `ModelColor` enum bytes match Sony's shared enum (`variants.md` 1.1 & `ModelColor.java`), paired with **RGB hexes sampled from official Sony studio renders (`hc_wi1000xm2_1.jpg`, `hc_wi1000xm2_2.jpg`, `hc_wi1000xm2_9.jpg`)**:

| Colorway | Sony SKU | `ModelColor` Byte (`05 03 70 cc`) | Sampled Body Hex | Accent Hex | Notes |
|---|---|---|---|---|---|
| **Black** | `WI-1000XM2/B` (`WI1000XM2B`) | `0x01` `BLACK` | `#2E2E2E` (band), `#282827` (pod) | Copper/bronze `#715142` (`SONY` + mic bezels) | Smoke-grey silicone tips; charcoal fabric case w/ copper zipper pull |
| **Silver** *(Platinum Silver)* | `WI-1000XM2/S` (`WI1000XM2S`) | `0x03` `SILVER` | `#C1B8AD` (band), `#BFB6AB` (pod) | Warm champagne gold | Cream-grey silicone tips |

*(Always read `04 03` from real hardware and fall back to `0x01` Black if unknown.)*

## 5. SunPods integration notes
- Add `WI_1000XM2` to `EarbudModel` (neckband ANC, single battery, `caseCharges = 0`, rated **10 h NC on / 15 h NC off**), regex `(?<!LE_)WI[- ]?1000XM2`.
- Add `WI_1000XM2` to `RFCOMM_V1_ONLY_MODELS` alongside `WH_1000XM4` and `WH_H910N`.
- Pairing copy: *"Hold the Power button on the left neckband arm for about 7 seconds until the blue light double-flashes and you hear \"Bluetooth pairing\"."*
- Factory reset copy uses **Power + Play/Call** (NOT Power + C!).
- Render **both** open/unpacked neckband state and stowed-inside-zippered-fabric-case state (passive clamshell — **no** charging LED or case battery ring!).
- Keep `Wh1000xm4Profile.kt` as template for `Wi1000xm2Profile.kt` (change `05 01` to `"WI-1000XM2"`, `05 02` FW `2.0.2`, `05 03 70 cc`, keep `0x81` NC Optimizer, drop `0xd2`/`0xd3`/`0xf3`/`0xf5`, set `e1 02 00 00` for DSEE HX).

## 6. Open probes to settle on a real WI-1000XM2
1. `00 00` → exact 2-byte v1 protocol version.
2. `06 00` → exact support-function byte list (confirm `0x21`, `0x81`, `0xd1`, `0x14`, `0xc1`, whether `0x41`/`0x42` VPT exists).
3. `04 01`, `04 02`, `04 03` → confirm `"WI-1000XM2"`, FW `2.0.2`, `series = 0x70`, `color = 0x01` / `0x03`.
4. `60 02` / `66 02` → confirm `ncType = 0x02` (WNR) vs `0x00` and Voice Focus byte.
5. `80 01` / `86 01` → confirm personal + barometric pressure optimizer fields.
6. `e0 02` → confirm `upscalingType = 0x00` (`DSEE HX`).

## Sources
- Sony Help Guide WI-1000XM2 (`YY2928`): https://helpguide.sony.net/mdr/wi1000xm2/v1/en/
- Sony Japan product & spec pages: https://www.sony.jp/headphone/products/WI-1000XM2/
- Sony Firmware 2.0.2 release notes (30 Sep 2020)
- 52Audio WI-1000XM2 teardown & FCC ID `AK8WI1000XM2` / The Walkman Blog
- Gadgetbridge WI-1000XM2 documentation
- Local docs: `docs/protocol/wh1000xm4_profile.md`, `docs/protocol/variants.md`, `Wh1000xm4Profile.kt`
