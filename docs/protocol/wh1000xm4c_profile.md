# WH-1000XM4C profile (reconstructed)

Best evidence-based picture of what the Sony WH-1000XM4C over-ear headphones (September 2026 refresh, model/regulatory code **YY3013**, FCC ID **AK8YY3013**) speak and expose over Sony's MDR protocol, for adding them to SunPods and simulating them. Nobody here has a pair, and no raw packet capture has been published yet, so the wire layouts below are **inferred, not recorded**. They are assembled from the official WH-1000XM4C help guide, Sony UK/US product and firmware pages, FCC teardown findings, Sound Connect 13.2.1 enum checks, and the existing SunPods v1/v2 profiles (`wh1000xm4_profile.md`, `wh1000xm6_profile.md`, `variants.md`, `nc_button_service_link_ble.md`).

**Headline: the WH-1000XM4C is almost certainly MDR v2, unlike the v1 WH-1000XM4.** Its feature set (native Sound Connect 13.3.0+ requirement, 10-band EQ, `NC/AMB` Quick Access, Service Link, and a `Low latency` sound quality mode) belongs strictly to Sony's MDR v2 generation and does not exist on v1. Even so, SunPods **must** still branch on the `00 00` reply length (`len 4 = v1`, `len 8 = v2`), never on the Bluetooth name alone, and must match `WH-1000XM4C` separately from `WH-1000XM4`.

Evidence used:

| Code | Source | What it gives |
|---|---|---|
| HG | Sony help guide, WH-1000XM4C, `helpguide.sony.net/mdr/3013/v1/en/` | Controls, pairing name (`WH-1000XM4C`), Quick Access (`NC/AMB` x2), Service Link, Low latency, codecs, battery, auto power off |
| SONY | Sony UK / US product and spec pages, Sony Latin America firmware 1.1.2 page | SKUs, weight (253 g), 40 mm driver, battery (27 h / 34 h), 3 min quick charge, Sound Connect 13.3.0+ requirement |
| SC | Local `Sound Connect_com,sony,songpal,mdr_13,2,1.apks` (version `13.2.1`, code `130215029`, exported `2026-09-03`) | Shared v2 enums (`ModelColor.VIOLET`, `PRESET_EQ_AND_ERRORCODE`, `CONNECTION_MODE_CLASSIC_AUDIO_LE_AUDIO`, `PriorMode.LOW_LATENCY_PRIOR_BETA`), and confirms `WH-1000XM4C` / `YY3013` is absent prior to `13.3.0` |
| WMB | The Walkman Blog FCC teardown & leak analysis (`AK8YY3013` / `YY3013`) | MediaTek MT28-series BT 6.0 lineage, NFC PCB & logo removal, 3-contact battery connector, plastic battery cover, silver mic accents, stripped headband text |
| REV | RTINGS, SoundGuys, What Hi-Fi? WH-1000XM4C reviews (Sep 2026) | 10-band EQ confirmation, improved ANC seal & natural Ambient mode, easier-to-remove earpads, lack of active LE Audio/LC3 at launch |
| GH | `gst537/SonyHub`, `lzghzr/MDR_Proxy` (`mdrdownload.json`), `maniacx/BudsLink` #158 | `3013` -> `WH-1000XM4C` (`HP002`), firmware keys `MDRID301300`/`MDRID301302`, grouped with v2 flagship over-ears (capability level 3) |
| X4 / X6 | `docs/protocol/wh1000xm4_profile.md` (v1) and `wh1000xm6_profile.md` (v2) | Baseline comparisons and v2 layout templates |
| SL | `docs/protocol/nc_button_service_link_ble.md` | Service Link BLE GATT service (`F76ACB00-...`) used by `NC/AMB` Quick Access |

Confidence: **High** = confirmed by official Sony docs, FCC teardown, or two independent sources. **Medium** = strongly implied by Sony docs/reviews plus matching v2 definitions in `variants.md`. **Low / guess** = inferred from WH-1000XM6 / v2 templates without a real WH-1000XM4C capture.

### Why `WH-1000XM4C` is not in Sound Connect 13.2.1

`Sound Connect_com,sony,songpal,mdr_13,2,1.apks` was exported on **2026-09-03 13:16:24 UTC**, four days before the WH-1000XM4C launched (**7 September 2026**). Sony's firmware 1.1.2 page explicitly requires **Sound Connect 13.3.0 or later**. Searching all DEXes, XML/ARSC, native libs, and `assets/model_info_list_for_debug.json` inside `13.2.1` yields zero hits for `WH-1000XM4C`, `WH1000XM4C`, `YY3013`, or `MDRID3013`. Model strings present in `13.2.1` stop at `WH-1000XM3`, `WH-1000XM4`, `WH-1000XM5`, `WH-1000XM6`, and `WF-1000XM3`..`WF-1000XM6` (with `LE_WH-1000XM5` and `LE_WH-1000XM6` in `classes5.dex`).

`13.2.1` **does** still confirm the v2 protocol enums referenced below:
- `ModelColor`: `BLACK`, `WHITE`, `SILVER`, `VIOLET` (`0x0e`), plus `*_I` variants (`classes4.dex`, `classes5.dex`)
- `PRESET_EQ_AND_ERRORCODE` (`0x57`, 10-band EQ)
- `CONNECTION_MODE_CLASSIC_AUDIO_LE_AUDIO` (`0xe7`) and `PriorMode.LOW_LATENCY_PRIOR_BETA` (`0x02`) + `LOW_LATENCY_WITH_EQ_RESTRICTION` (`classes5.dex`)

To inspect WH-1000XM4C-specific cloud entries or strings from Sound Connect, a **13.3.0+** APK capture is needed.

## 1. Protocol version and transport

| Question | Answer | Confidence | Source |
|---|---|---|---|
| Protocol family | **MDR v2** (table 1 on `0x0c`, table 2 on `0x0e`). Unlike the original 2020 WH-1000XM4 (MDR v1) | High (inferred; no raw capture yet) | HG (Quick Access, Service Link, Low latency), REV (10-band EQ), SONY (Sound Connect 13.3.0+), GH (`SonyHub` groups it as v2 level 3) |
| `RET_PROTOCOL_INFO` | Expected 8-byte v2 reply `01 00 v3 v2 v1 v0 t1 t2` (version inside SC range `0x01000000`..`0x03003032`, likely `0x030030xx`) | Low / guess | `variants.md` 1.1; X6 sends `03 00 30 13 00 00` |
| Detection rule | Always choose by `00 00` reply length (`4 = v1`, `8 = v2`), never by Bluetooth name | High | X4, X6 |
| RFCOMM UUID | `956c7b26-d49a-4ba8-b03f-b17d393cb6e2` (Sony v2) | High | `variants.md`; SunPods already tries V2 first |
| Service Link BLE GATT | `F76ACB00-7CAB-495F-BB1A-E664598FD77F` (write `CB01`, response `CB02`, event `CB03`) for Quick Access double-press taps | Medium | SL; HG mentions Service Link + `NC/AMB` Quick Access |
| LE Audio / GATT MDR | **No active LE Audio / LC3 / Auracast** at launch, despite Bluetooth 6.0 hardware (future firmware unlock unconfirmed) | High | REV (SoundGuys, Crutchfield), SONY spec (SBC/AAC/LDAC only), HG supported codecs page |
| Classic Bluetooth name | `WH-1000XM4C` | High | HG pairing instructions |
| BLE helper name | Likely `LE_WH-1000XM4C` (Fast Pair / Swift Pair / Service Link), not yet observed in SC 13.2.1 DEX or HG | Low | Pattern from `LE_WH-1000XM5`, `LE_WH-1000XM6` |
| Name matching trap | Must match `WH[- ]?1000XM4C` **before** `WH[- ]?1000XM4`, and restrict the v1 XM4 regex to `WH[- ]?1000XM4(?!C)` | High | X4 section 8 (Gadgetbridge's `.*WH-1000XM4.*` collides) |
| Model code / Firmware | Regulatory `YY3013` (FCC `AK8YY3013`); proxy ID `3013` (`HP002`, `MDRID301300`/`MDRID301302`); latest observed FW **`1.1.2`** | High | SONY, GH (`MDR_Proxy`), FCC |
| Model name / series | `05 01 0b "WH-1000XM4C"`; series byte expected `0x30` `PREMIUM` | High (name) / Guess (series) | HG; `variants.md` 1.1 |
| Chipset | MediaTek MT28-series Bluetooth 6.0 lineage (updated from XM4's MT2811 BT 5.0) | Medium | WMB |

## 2. Facts that decide variants

| Area | WH-1000XM4C detail | Source |
|---|---|---|
| Battery | One battery, no case; **user-replaceable** (EU battery regulation compliance), plastic protective cover, **3-contact connector** (XM4 used 2-contact), SUB PCB thermistor removed | WMB, REV, SONY |
| Battery life | Up to **27 h** NC on, **34 h** NC off; **~3 h** full charge; **3 min charge = 60 min** playback | SONY, HG |
| Wearing detection | Proximity sensor in left unit; pauses on removal, resumes on wear | HG |
| Auto power off | **15 minutes** after removal (adjustable in Sound Connect; options expected `10` when removed / `11` off) | HG |
| Noise control | NC / Ambient (20 levels, Voice Focus) / Off; improved passive seal & more natural transparency vs XM4; Wind Noise Reduction / Adaptive Sound Control | HG, REV |
| NC/AMB button | Physical **`NC/AMB`** button on left earcup (replaces XM4's `CUSTOM` role); supports **Quick Access** on double-press (`[Press the [NC/AMB] button 2 times]`) via Service Link | HG, SL |
| Power / BLUETOOTH button | Left earcup: hold power ~2 s to turn on, hold BLUETOOTH ~7 s to enter pairing mode (5 min timeout); factory reset = hold power + NC/AMB ~7 s | HG |
| Touch panel | Right earcup outer surface, fixed gestures (double-tap play/pause/call, swipe F/B skip, swipe U/D volume, cover palm = Quick Attention); on/off switch in Sound Connect | HG |
| Equalizer | **10-band custom EQ** plus presets (upgraded from XM4's 5-band + CLEAR BASS) | REV, SONY |
| DSEE | **DSEE Extreme** (Off/Auto); disabled with LDAC or calls; shortens battery life | HG, SONY |
| Sound quality mode | 3 modes in Sound Connect: **`Prioritize Sound Quality`** (LDAC enabled), **`Prioritize Stable Connection`**, **`Low latency`** (LDAC unavailable in Stable and Low latency) | HG |
| Codecs | **SBC, AAC, LDAC** over Classic Bluetooth **6.0**. **No LC3 / LE Audio / Auracast** active at launch | HG, SONY, REV |
| Multipoint | **2 devices simultaneously**; LDAC unavailable while Multipoint is enabled | HG, REV |
| Speak-to-Chat | Supported (Precision Voice Pickup, pauses music when speaking, adjustable sensitivity/timeout) | HG, SONY |
| NC Optimizer | Personal NC Optimizer retained (unlike XM6's always-on Adaptive NC Optimizer) | SONY, HG |
| 360 Reality Audio | App-side ear-photo optimization handed to streaming services (no headset MDR command) | HG, X4 |
| NFC | **Removed** (internal NFC PCB/antenna and external N-Mark logo gone) | WMB, REV |
| Not present / unconfirmed | BGM Effect, 360 Upmix for Cinema, Head Gestures, Sony Voice Control ("Hey headphones"), GMAP, Auracast, play-while-charging (unconfirmed; XM4 powers off on USB) | HG, REV, SONY |

## 3. Reconstructed MDR v2 support-function expectations

Because no real WH-1000XM4C packet dump exists yet, treat every `FunctionType` below as an expectation to verify with `06 00` on both frame types.

### 3.1 Table 1 (0x0c) — expected

| FT | Name | Confidence | Basis |
|---|---|---|---|
| `0x12` | `CODEC_INDICATOR` (`12 02`) | High | HG codec display (SBC/AAC/LDAC) |
| `0x13` | `UPSCALING_INDICATOR` (`12 03`) | Medium | HG DSEE Extreme |
| `0x20` or `0x28` | `BATTERY_LEVEL_INDICATOR` (`22 00`) or `_WITH_THRESHOLD` (`22 08`) | High (single battery) / Medium (variant) | One battery, no case |
| `0x23` | `POWER_OFF` (`24 03 01`) | High | Sound Connect remote power off |
| `0x25` | `AUTO_POWER_OFF_WITH_WEARING_DETECTION` (`26 05`) | High | HG 15 min after removal |
| `0x57` | `PRESET_EQ_AND_ERRORCODE` (`50 04 01`, `56 00`, 10 bands) | Medium-high | REV 10-band EQ; SC 13.2.1 enum matches XM6 |
| `0x69` | `AMBIENT_SOUND_CONTROL_MODE_SELECT` (`66 30`) | Low-medium | `NC/AMB` button cycle options; verify vs fixed cycle |
| `0x6b` or `0x6d` | `NCASM` type `0x15` / `0x17` / `0x19` | Low (variant) | NC + 20-level Ambient + Voice Focus confirmed; Auto Ambient (`0x19`) unconfirmed |
| `0x70` | `AUTO_NCASM` (Adaptive Sound Control) | High | HG |
| `0x81` (v2 eqv.) | NC Optimizer | Low | Personal NC Optimizer advertised; verify whether v2 exposes an OPT block or runs automatically |
| `0x90`, `0x93`, `0x94` | Alerts | Medium | Needed for Multipoint (`0x06`/`0x07`) and connection mode changes |
| `0xa1` | `PLAYBACK_CONTROLLER` | High | HG volume, play/pause, skip |
| `0xb2` | `GATT_CONNECTABLE` (**Service Link**, `b6 10` / `b8 10`) | High | HG Service Link + battery note |
| `0xc1` / `0xc2` | Action / operation logs | Low | Standard on v2 |
| `0xd1`..`0xd3` | General settings (`MULTIPOINT_SETTING`, `TOUCH_PANEL_SETTING`, optional `SIDETONE_SETTING`) | Medium-high | Always discover by string key, never hard-code slot |
| `0xe2` (or `0xed`) | `UPSCALING_AUTO_OFF` (DSEE Extreme) | High (feature) / Medium (FT) | HG DSEE Extreme |
| `0xe7` | `CONNECTION_MODE_CLASSIC_AUDIO_LE_AUDIO` (`e6 05`, `pm` 00/01/02) | Medium-high | HG names all 3 modes: Sound Quality, Stable, **Low latency**; SC 13.2.1 has `PriorMode.LOW_LATENCY_PRIOR_BETA` (`02`) |
| `0xf1` | `PLAYBACK_CONTROL_BY_WEARING_REMOVING` | High | HG wearing detection |
| `0xf4` | `VOICE_ASSISTANT_SETTINGS` | Medium | Phone voice assistant support |
| `0xf9` | `RESET_SETTINGS` | Medium | Standard on v2 |
| `0xfc` | `SMART_TALKING_MODE_TYPE2` (Speak-to-Chat, type `0c`) | High | HG, SONY |
| `0xfd` | `QUICK_ACCESS` (type `0d`, `NC/AMB` double-press) | High | HG explicitly describes `[Press the [NC/AMB] button 2 times]` |
| `0x21`, `0x22`, `0x29`, `0x2a` | L/R and case battery | **Absent** (High) | Over-ear single battery |
| `0xe5`, `0xe6`, `0xeb`, `0xff` | Cinema, Listening Mode, BGM, Head gestures | **Absent** (Medium-high) | Not in HG or reviews |
| `0xf3`, `0xfe`, `0xf6` | Assignable touch, Fit test | **Absent** (High) | Fixed touch panel; over-ear |

### 3.2 Table 2 (0x0e) — expected

| FT | Name | Confidence | Basis |
|---|---|---|---|
| `0x30` or `0x32` | Pairing device management | Medium | Multipoint (2 connected); check exact slot |
| `0x42` (or `0x40`/`0x41`) | Voice guidance (on/off, language, optional volume) | Medium | HG voice guidance; language pack / volume unconfirmed |
| `0xf0` | `WEARING_STATUS_CHECKER` | Low | Possible on v2 over-ears (XM6 has it) |
| `0x60`..`0x6f` | LE Audio table 2 functions | **Absent at launch** (Medium-high) | No active LE Audio / LC3 |

## 4. Visual and hardware differences vs WH-1000XM4

Important for SunPods 3D renders, color swatches, and device identification:

| Item | WH-1000XM4 (2020) | WH-1000XM4C (2026) | Confidence |
|---|---|---|---|
| Silhouette & fold | Iconic folding over-ear, ~254 g | Same folding silhouette, **253 g** | High (SONY, REV) |
| Headband branding | Gold/copper `"WH-1000XM4"` text | **Text removed** (clean/blank sides) | High (WMB) |
| Microphone accents | Gold/copper surrounds | **Silver** surrounds on all 3 colorways | High (WMB) |
| Left earcup NFC logo | **N-Mark** embossed on left cup | **Removed** (internal NFC PCB also gone) | High (WMB, REV) |
| Colorways | Black (`/B`), Platinum Silver (`/S`), Midnight Blue (`/L`), limited Silent White | **Black (`/B`)**, **Platinum Silver (`/S`)**, **Lavender (`/V`)** | High (SONY) |
| Function button | **`CUSTOM`** (switches NC/AMB or assistant) | **`NC/AMB`** (switches NC/AMB + Quick Access x2 via Service Link) | High (HG) |
| Power / BT button | Single Power/BT button on left cup | Power/BLUETOOTH button on left cup *(note below)* | Medium-high (HG) |
| Earpads | Clipped, harder to pry off | **Easier to remove by hand** | High (REV, SoundGuys) |
| Battery assembly | 2-contact connector, non-removable, thermistor on SUB PCB | **User-replaceable**, plastic cover, **3-contact connector**, thermistor removed | High (WMB, REV) |
| Box / accessories | Case, USB-C, 3.5 mm, flight adapter | Retail listings vary (SoundGuys/RTINGS note stripped-back charging cable omission in some regions; verify per SKU) | Low-medium (REV) |

> **Note on button wording discrepancy:** `wh1000xm4_profile.md` section 8 mentioned "a separate BLUETOOTH button" on the WH-1000XM4C, whereas `helpguide.sony.net/mdr/3013/v1/en/` ("Location and function of parts") lists the left unit as having the **Power/BLUETOOTH button**, **NC/AMB button**, and **3.5 mm cable input jack** (and the right unit having the touch panel and USB-C port). Verify against a high-resolution side/bottom product photo before locking the 3D control mesh.

## 5. Comparison: WH-1000XM4 vs WH-1000XM4C vs WH-1000XM6

| Area | WH-1000XM4 (2020) | WH-1000XM4C (2026) | WH-1000XM6 (2025) |
|---|---|---|---|
| Regulatory code | `YY2948` (regionally `WH1000XM4`) | **`YY3013`** (`AK8YY3013`, proxy `3013`) | `YY2984` |
| MDR protocol | **v1** (`01 00 vH vL`, len 4) | **v2** (inferred, len 8) | **v2** (`01 00 03 00 30 13 00 00`) |
| Sound Connect app | Headphones Connect / legacy SC | **Sound Connect 13.3.0+ native** | Sound Connect native |
| Bluetooth | 5.0 | **6.0** (MediaTek MT28-series) | 5.3 / LE Audio |
| Classic codecs | SBC, AAC, LDAC | SBC, AAC, LDAC | SBC, AAC, LDAC |
| LE Audio / LC3 / Auracast | No | **No** (at launch) | **Yes** (LC3, Auracast, GMAP FW 3.1.5) |
| Sound quality modes | 2 (Sound Quality / Stable) | **3** (Sound Quality / Stable / **Low latency**) | 3 (Sound Quality / Stable / **Low latency**) |
| Equalizer | **5-band + CLEAR BASS** (`50 01`) | **10-band** (expected `50 04`, FT `0x57`) | **10-band**, 13 steps (`50 04`, FT `0x57`) |
| Multipoint + LDAC | No (LDAC disabled) | **No** (LDAC disabled) | **Yes** (LDAC available with Multipoint) |
| NC/AMB button | `CUSTOM` (no Quick Access) | **`NC/AMB`** + **Quick Access x2** + Service Link | `NC/AMB` + Quick Access x2/x3 + Service Link |
| NFC | Yes (N-Mark on left cup) | **No** | No |
| Driver / Weight | 40 mm / ~254 g | **40 mm / 253 g** | 30 mm / 254 g |
| Battery (NC on / off) | 30 h / 38 h | **27 h / 34 h** (user-replaceable) | 30 h / 40 h |
| Quick charge | 10 min = 5 h | **3 min = 60 min** | 3 min = 1 h (3 h USB-PD) |
| Listening mode (BGM/Cinema) | No | No | Yes (`0xeb`, `0xe5`) |
| Head gestures / Voice Ctrl | No | No | Yes (`0xff`, T2 `0xf5`) |
| Launch colors | Black, Silver (later Blue, White) | **Black, Platinum Silver, Lavender** | Black, Silver, Blue (+ Pink, Sandstone, Olive) |

## 6. Colours, SKUs and `ModelColor` bytes

| Colour | Sony SKU suffix | EU SKU | `ModelColor` byte (`05 03 30 cc`) | Confidence (byte) |
|---|---|---|---|---|
| Black | `WH1000XM4C/B` | `WH1000XM4CB.CE7` | `0x01` `BLACK` | High (matches XM4/XM5/XM6) |
| Platinum Silver | `WH1000XM4C/S` | `WH1000XM4CS.CE7` | `0x03` `SILVER` | Medium (matches XM5/XM6) |
| Lavender (Violet) | `WH1000XM4C/V` | `WH1000XM4CV.CE7` | `0x0e` `VIOLET` | Medium (verified enum in SC 13.2.1 & `variants.md` 1.1) |

Always read `04 03` (`SERIES_AND_COLOR_INFO`) from the headset when connected and fall back to Black if unknown.

## 7. What SunPods must do for WH-1000XM4C

1. **Regex ordering & separation:** Add a distinct `EarbudModel` entry for `WH-1000XM4C` matching `WH[- ]?1000XM4C`, and guard the original `WH-1000XM4` regex with `(?!C)` so the two never collide.
2. **Dynamic protocol & feature gating:** Rely on the existing `00 00` reply-length gate (`len 8 = v2`) and T1/T2 `06 00` support lists — **do not** force v1 or assume every XM6 feature is present.
3. **10-band EQ & dynamic presets:** Reuse the generalized `50 04 01` / `5a 00` / `56 00` path being added for WH-1000XM6 (build bands, steps, and preset list from the headset reply).
4. **NC/AMB & Quick Access:** Expose Quick Access (`0xfd`, type `0d`) and Service Link (`0xb2`, type `10`) when advertised; label double-press `[NC/AMB]` button actions.
5. **Connection modes:** Use `0xe7` (type `05`) when listed so **`Low latency`** appears alongside Sound Quality and Stable without falsely claiming LE Audio / LC3 codecs.
6. **General settings:** Discover `MULTIPOINT_SETTING`, `TOUCH_PANEL_SETTING`, and any `SIDETONE_SETTING` by title key, never by slot number (`d1`/`d2`/`d3`).
7. **Battery & model ratings:** Single battery (`caseCharges = 0`), rated **27 h NC on / 34 h off**.
8. **Artwork:** Reuse the WH-1000XM4 silhouette base with **no headband text**, **no NFC N-Mark**, **silver mic rings**, **`NC/AMB` button label**, and **Black / Platinum Silver / Lavender** swatches.

## 8. Open probes to settle on a real WH-1000XM4C (or SC 13.3.0+ APK)

| Priority | Probe | What it settles |
|---|---|---|
| 1 | `00 00`, then `06 00` on `0x0c` and `0x0e` | Confirms MDR v2, exact protocol version bytes, and real T1/T2 support lists |
| 2 | `04 01`, `04 02`, `04 03` | Exact model string, FW (`1.1.2`+), series byte, and actual `ModelColor` bytes (especially Lavender = `0x0e` vs `0x1e`?) |
| 3 | `22 00` vs `22 08` | Single-battery variant (`0x20` vs `0x28`) |
| 4 | `50 04 01`, `5a 00`, `56 00` | Exact 10-band EQ frequencies, step count (13?), and accepted preset IDs |
| 5 | `60 15` / `60 17` / `60 19`, `66 30` | Exact NCASM variant, Voice Focus, and whether `NC_AMB_TOGGLE` (`0x69`) is supported |
| 6 | `e0 05`, `e6 05` | Confirms `Low latency` wire value (`0x02`?) and whether `e9 05` reports Classic-only switching |
| 7 | `f0 0d`, `b0 10` | Quick Access action slots (double-press only, or double + triple?) and Service Link capability |
| 8 | `d0 d1 01`..`d0 d3 01` | Exact General Settings slots and multipoint summary key (`LDAC` unavailable) |
| 9 | `20 05`, T2 `40 01`, T2 `f2 00` | Auto power off options, voice guidance language/volume, and wearing status checker |
| 10 | Physical photo check | Confirm whether Power & BLUETOOTH share one button or are separate on `YY3013` |

## Sources

- Sony help guide WH-1000XM4C (`YY3013`): https://helpguide.sony.net/mdr/3013/v1/en/
- Sony UK product/spec pages (`WH1000XM4CB/CS/CV.CE7`): https://www.sony.co.uk/headphones/products/wh-1000xm4c
- Sony Latin America firmware 1.1.2 (Sound Connect 13.3.0+ requirement)
- FCC ID `AK8YY3013` / The Walkman Blog teardowns and leaks
- RTINGS, SoundGuys, What Hi-Fi? WH-1000XM4C reviews (September 2026)
- `lzghzr/MDR_Proxy` (`mdrdownload.json`), `gst537/SonyHub`, `maniacx/BudsLink` issue #158
- Local `Sound Connect_com,sony,songpal,mdr_13,2,1.apks` (exported `2026-09-03`)
- Local docs: `docs/protocol/wh1000xm4_profile.md`, `wh1000xm6_profile.md`, `variants.md`, `nc_button_service_link_ble.md`
