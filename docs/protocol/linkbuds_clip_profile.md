# Sony LinkBuds Clip (`WF-LC900`) — Protocol Profile

> **Status:** Reconstructed from Sony | Sound Connect `13.2.1` (`classes5.dex` and `resources.arsc`), FCC/regulatory filings (`AK8YY2999`), and official Sony published specs. No physical `WF-LC900` capture is available yet. This document must be updated once a live Bluetooth/MDR capture from `ZJEVIN` (GitHub Issue #14) arrives.

---

## 1. Overview & Sources

| Attribute | Detail |
|-----------|--------|
| Product | Sony LinkBuds Clip (`WF-LC900`) open-ear ear-cuff true wireless earbuds |
| Regulatory / FCC model | `YY2999` (FCC ID: `AK8YY2999`) |
| Sound Connect internal ID | `KnownDeviceNames.LINKBUDS_CLIP`, `SupportedModel.D0F32("0x0F", "0x32")` |
| Form factor | Open-air, dynamic clip-on ear cuff with optional air-fitting cushions; no ear tips, no acoustic seal |
| Driver unit | 10 mm dynamic |
| Bluetooth | 5.3 — **Classic Audio only** (SBC / AAC). **No LDAC, no LE Audio / LC3** |
| IP Rating | IPX4 |
| Earbud weight | ~6.4 g per bud |
| Case weight | ~42 g |
| Case dimensions | ~50.4 × 50.4 × 32.6 mm |
| Battery (earbud) | Up to 9 h music playback / 4 h calling |
| Battery (total w/ case) | Up to 37 h (9 h buds + 28 h case) |
| Charging | USB-C only (no Qi wireless charging) |
| Sensors | Acceleration sensors (Wide Area Tap), bone conduction voice-pickup sensor + dual mics. **No IR / proximity wearing sensor** |
| Official colorways | Black (`WF-LC900/B`), Greige (`WF-LC900/C`), Green, Lavender |
| `ModelSeries` / `ModelColor` | Series `0x60` (`LINK_BUDS`, inferred). Colors: Black `0x01`, Green `0x08`, Greige (unverified: `0x09` `GRAY` or `0x0b` `CREAM`), Lavender (unverified: `0x0e` `VIOLET` or `0x06` `PINK`) |
| Case indicators | Status LED + rear pairing button |

> **Disambiguation:** `a_ws_top_image_yy2964.png` / `a_ws_correctimage_yy2964.png` inside Sound Connect `13.2.1` belong to **LinkBuds Open (`WF-L910` / `YY2964`)**, not LinkBuds Clip (`WF-LC900` / `YY2999`).

### Sources

| Code | Source | What it gives |
|------|--------|---------------|
| SC | Sony \| Sound Connect `13.2.1` (`classes5.dex`, `resources.arsc`) | `KnownDeviceNames.LINKBUDS_CLIP`, `SupportedModel.D0F32`, AutoPlay descriptor `ej0/k.java`, MDR v2 `AudioInquiredType` / `FunctionType` / `Preset` / `Function` / `ModelColor` / `ModelSeries` enums and message validators (`cf0/*`) |
| V | `docs/protocol/variants.md` | Shared MDR v2 byte layouts already verified from SC `13.2.1` |
| HG | Sony official `WF-LC900` Help Guide & specs (`sony.net` / `sony.com` / `sony.co.uk` / `sony.co.th`) | Codec support (SBC/AAC only, no LE Audio), no IR/wearing sensor, Listening Modes, 10-band EQ, Wide Area Tap defaults, BGM effect (FW 2.0.1), pairing procedure, dimensions/weights |
| FCC | FCC ID `AK8YY2999` | Regulatory model `YY2999` |
| X5 | Recorded `WF-1000XM5` capture (`c710n_profile.md` §5) | Generation baseline for shared TWS MDR v2 platform functions |

Confidence: **High** = verified directly in SC `13.2.1` bytecode/resources or official Sony docs with only one matching protocol variant. **Medium** = confirmed feature, exact MDR variant/byte needs hardware confirmation. **Low / guess** = inferred from sibling models (`WF-C710N`, `LinkBuds Open`, `WF-1000XM5`).

---

## 2. Transport & Pairing

### Transport Layer

| Parameter | Value |
|-----------|-------|
| MDR version | **v2** (both Table 1 `0x0c` and Table 2 `0x0e`) |
| RFCOMM UUID | `956c7b26-d49a-4ba8-b03f-b17d393cb6e2` |
| Classic BT name pattern | `LinkBuds Clip` (SC strips `LE_` prefix; exact suffix/regex to verify on hardware) |
| BLE advertising name | **`LE_LinkBuds Clip`** (verified in `KnownDeviceNames.LINKBUDS_CLIP("LE_LinkBuds Clip")`) |
| LE Audio Tandem GATT | Not applicable (Classic Audio only; no LE Audio / LC3) |
| Android matching regex (proposed) | `(?!LE_).*LinkBuds Clip.*` (confirm exact Classic BT advertised name with `ZJEVIN`) |

### Pairing Procedure

1. **First-time pairing / after reset:** Remove buds from the charging case to enter pairing mode automatically.
2. **Manual pairing:** Place both buds inside the **open** charging case and press and hold the **rear pairing button** for **≥ 5 seconds** until the LED **flashes blue twice** repeatedly.

---

## 3. Feature & Variant Table

| Feature | Support Function ID | Byte Sequence / Notes | Confidence |
|---------|-------------------|----------------------|------------|
| **Active Noise Cancelling (ANC)** | — | **Absent.** Open-ear clip-on design; no acoustic seal, no NC / Ambient Sound modes (`0x61..0x6d` absent) | High |
| **Ambient Sound / Auto NC / Speak-to-Chat** | — | **Absent.** Natural open-ear awareness; no `0x6b`, `0x6d`, `0x70`, `0xf2`, `0xfc` | High |
| **Earbud battery (L/R)** | `0x21` or `0x29` | `22 01` (`23 01 Ll Lc Rl Rc`, 6 B) or `22 09` (8 B with thresholds); check `06 00` | Medium |
| **Cradle (case) battery** | `0x2a` (alt `0x22`) | `22 0a` (5 B with low-battery threshold) or `22 02` (4 B) | Medium |
| **L/R connection status** | `0x11` | `12 01` -> `13 01 L R` | High |
| **Codec indicator** | `0x12` | `12 02` -> `13 02 c` (`0x01` SBC / `0x02` AAC only) | High |
| **DSEE indicator / toggle** | `0x13`, `0xe2` (alt `0xed`) | Plain DSEE (`UpscalingType 0x01`); `e6 01` / `e8 01 v`. `0xed` adds `StatusErrorCodeType` incl. `0x0b LISTENING_MODE_IS_NOT_STANDARD` | Medium-high |
| **Sound Quality / Connection Mode** | `0xe1` | `e6 00` / `e8 00 pm` (`0x00` Sound Quality, `0x01` High Reliability). No LDAC (`0xe3`) and no LE Audio (`0xe7`) | Medium |
| **Listening Mode — Voice Boost** | **`0xe8`** (`AudioInquiredType 0x06`) | `VOICE_CONTENTS`: cap `e0 06` -> `e1 06 n {exclFn}*n` (`cf0/f0`); status `e3 06 ed` (`cf0/s0`); param `e6 06` -> `e7 06 onoff` (`cf0/p0`); set `e8 06 onoff` (`cf0/j1`); notify `e9 06 onoff` (`cf0/i`) | High (enum/wire verified in SC 13.2.1) |
| **Listening Mode — Sound Leakage Reduction** | **`0xe9`** (`AudioInquiredType 0x07`) | `SOUND_LEAKAGE_REDUCTION`: cap `e0 07` -> `e1 07 n {exclFn}*n` (`cf0/b0`); status `e3 07 ed` (`cf0/s0`); param `e6 07` -> `e7 07 onoff` (`cf0/l0`); set `e8 07 onoff` (`cf0/f1`); notify `e9 07 onoff` (`cf0/f`). Note: `OnOffSettingValue` (`0x00` = ON, `0x01` = OFF) | High (enum/wire verified in SC 13.2.1) |
| **Listening Mode — Customizable cycle** | `0xea` (`AudioInquiredType 0x08`) | `LISTENING_OPTION_ASSIGN_CUSTOMIZABLE`: cap `e0 08` -> `e1 08 flex n {item mandatory}*n` (`cf0/a0`); param `e7 08 n {item}*n`; set `e8 08 n {item}*n` (`cf0/e1`). Items: `0x00 STANDARD`, `0x01 BGM`, `0x02 UPMIX_CINEMA`, `0x03 UPMIX_GAME`, `0x04 UPMIX_MUSIC` | Medium (SC enum exists; confirm if Clip lists `0xea`) |
| **Background Music (BGM) Effect** | `0xe4` (alt `0xeb`) | Added in FW `Ver. 2.0.1` (`My Room` / `Living Room` / `Café`); `AudioInquiredType 0x03` (`BGM_MODE`) or `0x09` (`BGM_MODE_AND_ERRORCODE`) | Medium-high (HG FW 2.0.1) |
| **10-band EQ (+ Find Your Equalizer)** | `0x57` (alt `0x50`) | `PRESET_EQ_AND_ERRORCODE` (`50 04 lang`, `53 04 ed n {err}*n`, `56 04`, `58 04`). Likely `0x57` because `PresetEqErrorCodeType` includes `0x02 LISTENING_MODE` (EQ overridden when non-Standard listening mode active) | Medium-high |
| **Wide Area Tap / Tap assignment** | `0xf3` (T1) + `0xf1` (T2) | `ASSIGNABLE_SETTING` (`f0 03` / `f6 03` / `f8 03`). New SC presets: `0x46 LISTENING_MODE_QUICK_ACCESS`, `0x47 AMBIENT_SOUND_CONTROL_LISTENING_MODE`; functions: `0x58 STANDARD_VOICE_SOUND`, `0x59 LISTENING_MODE`. Table 2 `0xf1` = `REPEAT_TAP_TRAINING_MODE` | High (enums in SC 13.2.1) |
| **Quick Access** | `0xfd` (T1) + `0xf2` (T2) | `ej0/k.java` confirms `ButtonTap.DOUBLE` and `ButtonTap.TRIPLE` (same as LinkBuds Open; **not** `DOUBLE`/`LONG` like XM6). AutoPlay services from FW `0x0200`: Amazon Music, QQ Music, NetEase Cloud Music, Kugou Music (all `true`); YouTube Music `false` (`0x9999`) | High (verified in SC 13.2.1 `ej0/k.java`) |
| **Service Link** | `0xb2` | `GATT_CONNECTABLE` (`b6 10` / `b8 10`); required for Quick Access | Medium-high |
| **Multipoint** | `0xd1`..`0xd4` (T1) + `0x30`/`0x32` (T2) | Two simultaneous devices; general-setting slot (`MULTIPOINT_SETTING`) unknown (probe `d0 d1 01`..`d0 d4 01`) | High (feature), Low (slot) |
| **Playback & Volume** | `0xa1` | Classic Audio playback controller + music/call volume (`a0 01`, `a6 20` / `a6 21`) | High |
| **Power Off** | `0x23` | `24 03 01` | High |
| **Auto Power Off** | `0x24` (time-based) | **No wearing detection sensor**, so `0x25` (`AUTO_POWER_OFF_WITH_WEARING_DETECTION`) is expected **absent**; time-based `0x24` (`20 04` / `26 04`) is expected instead | Medium |
| **Wearing Detection / Auto-pause** | — | **Absent.** Official Sony docs confirm no IR/proximity sensor; buds do not auto-pause or auto-power-off when removed | High |
| **Ear-tip Fit Test** | — | **Absent (`0xf6`).** Open-ear clip-on design has no ear tips | High |
| **Head Gestures** | — | **Absent (`0xff`).** Not advertised in official specs | Medium-high |
| **Voice Guidance** | T2 `0x42` (alt `0x41`/`0x44`) | Built-in voice prompts for connection, battery, pairing | Medium |
| **LE Audio / LC3** | — | **Absent (`0x40..0x4f`, `0xe7`, T2 `0x60..0x6f`).** Classic Audio only | High |
| **Reset Settings** | `0xf9` | `f8 09 00` / `f8 09 01` | High |
| **Fixed Alerts** | `0x90` | `94 00 00` enable; `99 00 msg at` / `98 00 msg 01` | Medium |
| **360 Reality Audio** | — | Certified; spatial optimization handled in Sound Connect app | High |

### Default Tap Controls (Sony Help Guide)

| Gesture | Left Earbud | Right Earbud |
|---------|-------------|--------------|
| Double tap | Switch Listening Mode (Standard / Voice Boost / Sound Leakage Reduction) | Play / pause (or answer/end call) |
| Triple tap | Quick Access | Next track (or answer/end call) |
| Tap 5+ times | Volume down | Volume up |

*(Wide Area Tap uses built-in acceleration sensors so taps on the cheek/area around the ear register in addition to direct taps on the housing.)*

---

## 4. Support-Function Tables

### Table 1 (Frame `0x0c` — `DATA_MDR`)

| FT | FunctionType | Direction / Payload | Confidence |
|----|-------------|---------------------|------------|
| `0x11` | `CONNECTION_STATUS` | `12 01` -> `13 01 L R` | High |
| `0x12` | `CODEC_INDICATOR` | `12 02` -> `13 02 c` (`0x01` SBC, `0x02` AAC) | High |
| `0x13` | `UPSCALING_INDICATOR` | `12 03` -> `13 03 type status` | Medium-high |
| `0x21` / `0x29` | `LEFT_RIGHT_BATTERY_LEVEL_*` | `22 01` (6 B) or `22 09` (8 B w/ thresholds) | Medium |
| `0x2a` / `0x22` | `CRADLE_BATTERY_LEVEL_*` | `22 0a` (5 B w/ threshold) or `22 02` (4 B) | Medium |
| `0x23` | `POWER_OFF` | `24 03 01` | High |
| `0x24` | `AUTO_POWER_OFF` | `20 04` / `26 04` / `28 04` (time-based; no `0x25` wearing sensor) | Medium |
| `0x57` (alt `0x50`) | `PRESET_EQ_AND_ERRORCODE` | `50 04 lang`, `53 04 ed n err..`, `56 04`, `58 04` (10-band EQ; error `0x02 LISTENING_MODE`) | Medium-high |
| `0x90` | `FIXED_MESSAGE` | `94 00 00`; `99 00 msg at` / `98 00 msg 01` | Medium |
| `0xa1` | `PLAYBACK_CONTROLLER_WITH_CALL_VOLUME_ADJUSTMENT` | `a0 01`, `a2 01`, `a4 01`, `a6 20/21` | High |
| `0xb2` | `GATT_CONNECTABLE` (Service Link) | `b0 10`, `b6 10`, `b8 10` | Medium-high |
| `0xd1..0xd4` | `GENERAL_SETTING_1..4` (`MULTIPOINT_SETTING`) | `d0 gs 01`, `d6 gs`, `d8 gs 00 val` (slot TBD) | Medium |
| `0xe1` | `CONNECTION_MODE_SOUND_QUALITY_CONNECTION_QUALITY` | `e6 00`, `e8 00 pm` | Medium |
| `0xe2` (alt `0xed`) | `UPSCALING_AUTO_OFF` (+ disable reason) | `e0 01`, `e6 01`, `e8 01 v` (or type `0x0b` for `0xed`) | Medium-high |
| `0xe4` (alt `0xeb`) | `BGM_MODE_SMALL_MIDDLE_LARGE` (+ error code) | Added in FW `2.0.1` (`AudioInquiredType 0x03` / `0x09`) | Medium-high |
| **`0xe8`** | **`VOICE_CONTENTS`** (Voice Boost) | `e0 06`, `e2 06`, `e6 06` -> `e7 06 onoff`, `e8 06 onoff`, `e9 06 onoff` | High (SC 13.2.1) |
| **`0xe9`** | **`SOUND_LEAKAGE_REDUCTION`** | `e0 07`, `e2 07`, `e6 07` -> `e7 07 onoff`, `e8 07 onoff`, `e9 07 onoff` | High (SC 13.2.1) |
| `0xea` | `LISTENING_OPTION_ASSIGN_CUSTOMIZABLE` | `e0 08`, `e7 08`, `e8 08` (may be absent if fixed 3-mode cycle) | Low-medium |
| `0xf3` | `ASSIGNABLE_SETTING` | `f0 03`, `f6 03`, `f8 03` (presets `0x46`/`0x47`, functions `0x58`/`0x59`) | High |
| `0xf9` | `RESET_SETTINGS` | `f8 09 00` / `01` | High |
| `0xfd` | `QUICK_ACCESS` | `f0 0d`, `f6 0d`, `f8 0d` (DOUBLE / TRIPLE taps per `ej0/k.java`) | High |
| `0x61..0x6d`, `0x70`, `0xf1`, `0xf2`, `0xf6`, `0xfc`, `0xff`, `0x40..0x4f`, `0xe3`, `0xe7` | NC/ASM, ASC, Wearing, Speak-to-Chat, Fit Test, Head Gestures, LE Audio, LDAC | **Expected absent** | High |

### Table 2 (Frame `0x0e` — `DATA_MDR_NO2`)

| FT | FunctionType | Direction / Notes | Confidence |
|----|-------------|-------------------|------------|
| `0x30` / `0x32` | `PAIRING_DEVICE_MANAGEMENT_*` | `30 02`, `36 02` (multipoint device list) | Medium |
| `0x42` (alt `0x41`/`0x44`) | `VOICE_GUIDANCE_*` | `40 01` / `46 01` / `46 20` | Medium |
| `0xf1` | `REPEAT_TAP_TRAINING_MODE` | Wide Area Tap repeat-tap training UI in SC 13.2.1 | Medium-high |
| `0xf2` | `QUICK_ACCESS_EASY_SETTING` | `f8 02 ...` | Low-medium |
| `0x50..0x55` | `SAFE_LISTENING_*` | Unconfirmed on open-ear Clip (note `LimitPattern 01 OPEN_AIR_MDR` exists in SC for `0x55`) | Low |
| `0x60..0x6f` | LE Audio table 2 functions | **Expected absent** (Classic Audio only) | High |

### Verified `AudioInquiredType` / `AudioExclusiveFunctionType` / Error Codes (SC `13.2.1`)

- `AudioInquiredType` (`com.sony.songpal.tandemfamily.message.mdr.v2.table1.audio.param.AudioInquiredType`):
  - `0x06` = `VOICE_CONTENTS` (FT `0xe8`)
  - `0x07` = `SOUND_LEAKAGE_REDUCTION` (FT `0xe9`)
  - `0x08` = `LISTENING_OPTION_ASSIGN_CUSTOMIZABLE` (FT `0xea`)
- `AudioExclusiveFunctionType`: `0x0c` = `VOICE_CONTENTS`, `0x0d` = `SOUND_LEAKAGE_REDUCTION`
- `StatusErrorCodeType`: `0x0b` = `LISTENING_MODE_IS_NOT_STANDARD`
- `PresetEqErrorCodeType`: `0x02` = `LISTENING_MODE`
- `OnOffSettingValue` for `0xe8` and `0xe9`: `0x00` = ON, `0x01` = OFF (inverted, standard MDR v2 convention)

---

## 5. Differences from `WF-C710N` and `WF-1000XM6`

| Area | `WF-C710N` | `WF-1000XM6` | `LinkBuds Clip` (`WF-LC900`) |
|------|------------|--------------|------------------------------|
| Form factor | Sealed in-ear buds | Sealed flagship in-ear buds | **Open-ear ear-cuff clip** |
| FCC / internal model | `YY2986` (HG `/mdr/2986`) | `D0E32` | **`YY2999` / `AK8YY2999` / `D0F32`** |
| BLE advertising name | `LE_WF-C710N` | `LE_WF-1000XM6` | **`LE_LinkBuds Clip`** |
| Colors | C-series colorways | Black (`0x01`), Platinum Silver (`0x03`) | Black (`0x01`), Green (`0x08`), Greige (`?`), Lavender (`?`) |
| ANC / Ambient Sound | Yes (`0x6b`, type `0x17`, Voice focus) | Yes (`0x6d`, type `0x19`, Auto ASM) | **None** (open-ear) |
| Listening Modes | None | Listening Option (`0xe6` on WH-XM6) | **Voice Boost (`0xe8`) + Sound Leakage Reduction (`0xe9`) + BGM (`0xe4`/`0xeb`)** |
| Codecs / LE Audio | SBC / AAC (no LE Audio) | SBC / AAC / LDAC / LE Audio LC3 | **SBC / AAC only (no LDAC, no LE Audio)** |
| EQ | 5-band + Clear Bass (`0x50`) | 10-band (`0x57`) | **10-band (`0x57` likely; disabled error `0x02 LISTENING_MODE`)** |
| DSEE | Plain DSEE (`0xe2`) | DSEE Extreme (`0xe2`) | Plain DSEE (`0xe2` / `0xed`) |
| Tap / Control | On-bud touch (tap / 2x / 3x / 4x / hold) | On-bud touch | **Wide Area Tap** (`2x` / `3x` / `5x+`; `T2 0xf1` training) |
| Quick Access taps | Double + Triple | Double + Long (`ej0/j.java`) | **Double + Triple (`ej0/k.java`)** |
| Wearing detection | Yes (IR sensor, `0xf1`, `0x25`) | Yes (`0xf1`, `0x25`) | **No IR sensor** (no `0xf1`; time-based `0x24` expected) |
| Adaptive Sound / Speak-to-Chat | ASC yes / StC no | Both yes | **Both absent** |
| Head Gestures / Fit Test | Both absent | Both yes | **Both absent** |
| Case charging | USB-C only | USB-C + Qi wireless | **USB-C only** |
| Battery (buds / total) | — | 8 h (NC on) / 24 h (total) | **9 h / 37 h total** |

---

## 6. Open Questions & Hardware Probes for `ZJEVIN` (GitHub Issue #14)

Once `ZJEVIN` shares a SunPods diagnostic / raw MDR capture (or nRF/btsnoop log) from real `WF-LC900` hardware, prioritize these probes:

| Priority | Probe / Capture | Settles |
|----------|----------------|---------|
| 1 | Classic BT name + BLE scan advertisement | Confirm exact Classic BT name (is it literally `LinkBuds Clip`?) and `LE_LinkBuds Clip` |
| 2 | `00 00`, `04 01`, `04 02`, `04 03` | Protocol version bytes, exact model string, firmware version (`>= 2.0.1` for BGM?), **`ModelSeries` byte** and exact **`ModelColor` bytes** for Greige and Lavender |
| 3 | `06 00` on Table 1 (`0x0c`) and Table 2 (`0x0e`) | Ground-truth support-function lists (replaces all inferred rows in §4) |
| 4 | `e0 06`, `e6 06`, `e0 07`, `e6 07`, and `e0 08` / `e6 08` | Confirm `0xe8 VOICE_CONTENTS`, `0xe9 SOUND_LEAKAGE_REDUCTION` exclusive lists and toggling behavior, and whether `0xea` is present |
| 5 | `50 04 01`, `5a 04`, `52 04`, `56 04` (and `50 00 01` if `0x50`) | Confirm EQ FT (`0x57` vs `0x50`), exact 10-band count/frequencies/steps, preset IDs, and whether switching to Voice Boost or Sound Leakage Reduction reports `PresetEqErrorCodeType 0x02 LISTENING_MODE` |
| 6 | `e0 03` / `e6 03` (or `e0 09` / `e6 09`) | Confirm BGM Mode (`My Room` / `Living Room` / `Café`) FT and byte layout on FW 2.0.1+ |
| 7 | `f0 03`, `f6 03`, `fa 03`, and `f0 0d`, `f6 0d` | Exact Wide Area Tap capability block, whether presets `0x46` / `0x47` and functions `0x58` / `0x59` appear, and Quick Access action codes |
| 8 | `22 01` vs `22 09`, `22 0a` vs `22 02`, `20 04` vs `20 05` | Battery variant (with/without threshold) and confirm time-based Auto Power Off (`0x24`) vs absence of wearing detection (`0x25`) |
| 9 | `d0 d1 01` .. `d0 d4 01` and T2 `30 02` / `36 02` | Which general-setting slot holds `MULTIPOINT_SETTING` and whether Tap Sensitivity / Wide Area Tap toggle lives in another `d1..d4` slot |
| 10 | `e2 01` / `e6 01` (or `e2 0b`), T2 `40 01` / `40 02`, T2 `50 03` / `50 05` | DSEE variant (`0xe2` vs `0xed`), Voice Guidance language list, and whether Safe Listening is present (especially `0x55 OPEN_AIR_MDR`) |

*Document version: 0.1.0-reconstructed (Sound Connect 13.2.1 + official Sony specs + FCC `AK8YY2999`) — awaiting physical `WF-LC900` capture from `ZJEVIN` (Issue #14).*
