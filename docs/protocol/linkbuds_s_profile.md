# LinkBuds S (WF-LS900N) profile (reconstructed)

What the Sony LinkBuds S (`WF-LS900N` / factory code `YY2950`) announces and answers, for adding it to SunPods and simulating it in a `LinkBudsSProfile`. This file combines **verified facts from Sound Connect 13.2.1** (decompiled from `Sound Connect_com,sony,songpal,mdr_13,2,1.apks`) with **Sony official documentation** and **reconstructed MDR v2 layouts** from `variants.md` and the recorded WF-1000XM4/XM5 captures. No physical LinkBuds S btsnoop capture is in this repo yet, so wire-level support-function lists and capability replies below must be confirmed against a real unit.

Evidence used:

| Code | Source | What it gives |
|---|---|---|
| SC | Sound Connect 13.2.1 (`Sound Connect_com,sony,songpal,mdr_13,2,1.apks`): `classes3.dex`, `classes5.dex` | Exact Bluetooth/LE names, `SupportedModel.D0632`, AutoMagic ID `1300112`, `ModelSeries`, `ModelColor`, AutoPlay/Service Link (`ej0.b`), UUIDs |
| V | `docs/protocol/variants.md` | MDR v2 byte-level message layouts and validators from Sound Connect |
| HG | Sony LinkBuds S Help Guide, https://helpguide.sony.net/mdr/linkbudss/v1/en/ | Features, Bluetooth 5.2, codecs (SBC, AAC, LDAC, LC3), touch defaults, pairing, reset, initialization, Safe Listening, Quick Access |
| SJ | Sony Japan / global specs & firmware notes (`WF-LS900N`, fw 2.0.2 / 3.0.5 / 4.0.0 / 4.1.0 / 4.2.1 / 4.3.1) | Official colorways & SKU suffixes, battery ratings, quick charge, no Qi wireless charging, Multipoint, LE Audio |
| X4 | `docs/protocol/wf1000xm4_profile.md` (recorded fw 1.4.2) | Same-generation earbuds comparison (Speak-to-Chat, wind noise, voice guidance) |
| X5 | `docs/protocol/c710n_profile.md` section 5 (`SimProfiles.XM5`, recorded fw 6.1.0) | Closest recorded MDR v2 earbud list with LE Audio, Quick Access, Service Link, and Safe Listening |

Confidence: **Verified (SC)** = read directly from Sound Connect 13.2.1 DEX bytecode. **High** = two independent sources agree (or Sony official spec/help guide). **Medium** = inferred cleanly from SC layouts + HG features + X5/X4. **Low / guess** = reconstructed placeholder awaiting a real capture.

## 1. Identity, Bluetooth names, and colorways

### 1.1 Model identity and names

| Item | Value | Confidence | Source |
|---|---|---|---|
| Commercial name / Classic BT name | `LinkBuds S` | Verified (SC) | `com.sony.songpal.automagic.a` (`str3.equals("LinkBuds S")`), `KnownDeviceNames.LINKBUDS_S` |
| LE Audio advertising name | `LE_LinkBuds S` | Verified (SC) | `jp.co.sony.hes.autoplay.core.devices.KnownDeviceNames`: `LINKBUDS_S("LE_LinkBuds S")` |
| Model code / SKU base | `WF-LS900N` | High | HG, SJ |
| Regulatory / factory code | `YY2950` | High | Sony spare parts / regulatory labels (not present in SC 13.2.1) |
| Sound Connect `SupportedModel` | `D0632` (`number = "0x06"`, `id = "0x32"`) | Verified (SC) | `jp.co.sony.hes.autoplay.core.devices.SupportedModel`, `devices.f` |
| Sound Connect `ModelId` | `0x32` (`MDR_WF`, 50 dec) | Verified (SC) | `com.sony.songpal.ble.central.param.audio.ModelId` |
| AutoMagic FW lookup ID | `1300112` | Verified (SC) | `com.sony.songpal.automagic.a` (`else if (str3.equals("LinkBuds S")) str7 = "1300112"`) |
| `ModelSeries` (`RET_DEVICE_INFO 03` byte 2) | `0x60` (`LINK_BUDS`, 96 dec) | Medium | `ModelSeries.java` (Verified enum value in SC; actual byte reported by hardware not recorded) |
| SunPods Classic match regex | `(?<!LE_)LinkBuds S(?! (?:Open|Fit|Speaker|UC|Clip))` (case-insensitive) | High | Prevents matching `LE_LinkBuds S` or other `LinkBuds *` entries listed in `KnownDeviceNames` |

> **Sound Connect 13.2.1 note:** Neither `WF-LS900N` nor `YY2950` appears in `Sound Connect 13.2.1` DEXes, assets, `resources.arsc`, `split_config.en.apk`, or `split_config.arm64_v8a.apk`. Sound Connect matches this model strictly by its advertised name (`LinkBuds S` / `LE_LinkBuds S`) and cloud model pair (`model_id = 0x32`, `model_number = 0x06`).

### 1.2 Official colorways and `ModelColor` bytes

`ModelColor` byte values are **verified directly** from `com.sony.songpal.util.modelinfo.ModelColor` (`classes5.dex`). The mapping from Sony retail SKU color names to `ModelColor` enum entries is **Medium** (not hardcoded per model in the APK; cloud `model_info` supplies them at runtime, and no hardware capture is recorded here).

| Official colorway | Retail SKU suffix | `ModelColor` enum (SC 13.2.1) | Color byte | Notes |
|---|---|---|---|---|
| **Black** | `WF-LS900N/B` | `BLACK` | `0x01` | Standard matte recycled-resin finish |
| **White** | `WF-LS900N/W` | `WHITE` | `0x02` | Standard matte finish |
| **Ecru** (Beige / Cream) | `WF-LS900N/C` | `CREAM` | `0x0b` | Closest `ModelColor` entry (no `ECRU` or `BEIGE` enum exists) |
| **Earth Blue** | `WF-LS900N/L` | `BLUE` | `0x05` | Marbled recycled water-bottle finish |
| **Violet** (Olivia Rodrigo Edition) | `WF-LS900N/V` | `VIOLET` | `0x0e` | Special edition purple colorway (custom EQ presets in Sony app) |

Other `ModelColor` codes in SC 13.2.1 (unused by LinkBuds S): `00` Default, `03` Silver, `04` Red, `06` Pink, `07` Yellow, `08` Green, `09` Gray, `0a` Gold, `0c` Orange, `0d` Brown, and `11..1e` (`-I` variants).

## 2. Protocol version and transport

| Question | Answer | Confidence | Source |
|---|---|---|---|
| v1 or v2 | **MDR v2** (same table 1 `0x0c` / table 2 `0x0e` framing as WF-1000XM4/XM5 and WF-C710N) | High | SC `KnownDeviceNames`, `SupportedModel.D0632`, `ModelSeries.LINK_BUDS`, Gadgetbridge |
| Protocol version (`00 00`) | 8-byte reply `01 00 v3 v2 v1 v0 00 00` (both tables enabled). Exact `v` on LinkBuds S fw 4.x is not recorded; SC accepts `0x01000000..0x03003032` (`variants.md` 1.1). Simulator reuses `0x03003018` from XM5 | Medium (guess on exact word) | V 1.1, X5 |
| RFCOMM UUID (MDR v2) | `956c7b26-d49a-4ba8-b03f-b17d393cb6e2` | Verified (SC) / High | Present in `classes3.dex` & `classes5.dex` (alongside legacy v1 `96CC203E-...` in `classes3.dex`); same UUID used by all MDR v2 earbuds |
| Service Link / AutoPlay BLE GATT | Service `F76ACB00-7CAB-495F-BB1A-E664598FD77F` (write `CB01`, notify resp `CB02`, notify event `CB03`) | Verified (SC) | `nc_button_service_link_ble.md`, `ej0.b` |
| AutoPlay / Quick Access metadata (SC) | `ButtonTap.DOUBLE`, `ButtonTap.LONG`; minimum protocol version `"0x0150"` for `AMAZON_MUSIC`, `QQ_MUSIC`, `NET_EASE_CLOUD_MUSIC`, `KUGOU_MUSIC` (`true`); `YOUTUBE_MUSIC` `"0x9999"` (`false`) | Verified (SC) | `ej0.b.java` (`classes5.dex`) |
| `devices.f0` flag | `f0.a("LinkBuds S")` returns `false` (same exclusion group as `LINKBUDS` and `LINKBUDS_UC`; distinct from XM5/XM6/LinkBuds Open/Fit) | Verified (SC) | `jp.co.sony.hes.autoplay.core.devices.f0.java` |
| Bluetooth / codecs | Bluetooth 5.2 (Power Class 1): SBC, AAC, LDAC, plus **LC3 (LE Audio)** from fw 3.0.5+ (expanded in fw 4.1.0) | High | HG, Sony firmware notes |

## 3. Facts that decide variants

| Feature | Detail | Confidence | Source |
|---|---|---|---|
| ANC + Ambient + Focus on Voice | Yes. Noise Canceling, Ambient Sound Mode (20 levels expected), Focus on Voice ("Voice focus"), Off. No automatic wind-noise-reduction toggle like WF-1000XM4 | High | HG, SJ |
| Adaptive Sound Control | Yes, app-side activity logic driving `0x70` | High | HG |
| 5-band EQ + Clear Bass | Yes, same 6-value layout (`CLEAR BASS`, 400 Hz, 1 kHz, 2.5 kHz, 6.3 kHz, 16 kHz), 21 steps (`0x0a` flat), presets + custom slots | High | HG, X4/X5 |
| DSEE Extreme | Yes (Edge-AI upscaling, capability `0x02` `DSEE_HX_AI`) | High | HG |
| LDAC & Sound Quality mode | Yes (SBC, AAC, LDAC, plus LC3 over LE Audio) | High | HG |
| Multipoint | Yes (2 devices simultaneously), added in fw 2.0.2 | High | HG, Sony firmware notes |
| Speak-to-Chat | Yes (auto-pauses and switches to Ambient when speaking; tap either bud to end early; off by default) | High | HG |
| Touch Controls | Customizable per side (left default: Noise Control / Quick Attention / Quick Access; right default: Playback / volume via repeated taps / Voice Assistant) | High | HG |
| Quick Access | Yes (Spotify Tap, Endel, Amazon Music, QQ Music, NetEase, Kugou verified in SC `ej0.b` / `service_spec`) | Verified (SC) / High | SC, HG |
| Wearing Detection | Yes, IR sensor in each bud; auto-pause on removal / resume on insertion | High | HG |
| Earbud tip fit test | Yes ("Determine Optimal Earbud Tips") | High | HG |
| LE Audio | Yes, LC3 (introduced fw 3.0.5, expanded fw 4.1.0). Classic/LE switching (`0x42`, `0xe7`) expected when running fw 3.0.5+ | High | HG, Sony fw notes |
| Auto Power Off | Yes, wearing-detection auto power off (`0x25`: when removed / do not turn off) | High | HG |
| Voice Prompts (Guidance) | Yes: on/off, language switch (transfer), and **volume** (HG mentions adjusting volume) | High | HG |
| Safe Listening | Yes (WHO-guideline sound pressure exposure logging in Sound Connect) | High | HG |
| Voice Assistant choice | Yes (phone assistant, Google Assistant, Amazon Alexa + wake word) | High | HG |
| Qi wireless charging | **No** (USB-C wired only) | High | Sony specs |
| Call-answer head gestures (`0xff`) | Uncertain: fw 4.0.0 added spatial audio **head tracking**, not confirmed to expose MDR `0xff` call-answer head gestures | Low / guess | Sony fw 4.0.0 notes |

Touch defaults (HG):

| Gesture | Left | Right |
|---|---|---|
| Single tap | NC / Ambient / Off cycle | Play / pause |
| Double tap | Quick Access / Answer or end call | Next track / Answer or end call |
| Triple tap | Quick Access | Previous track |
| 4+ taps | Volume down | Volume up |
| Hold | Quick Attention | Voice assistant |

This matches the `0x35` / `0x20` preset layout recorded on the WF-1000XM5 (with `0x24`/`0x23` repeat-tap volume and `0x43`/`0x44` Quick Access slots), so `f1 03` below uses that layout as the reconstructed default.

## 4. Reconstructed support-function lists

### 4.1 Table 1 (frame `0x0c`)

| FT | Name (SC / V) | Confidence | Why |
|---|---|---|---|
| 0x10, 0x14, 0x15, 0x16, 0x17, 0x27 | App-platform functions (concierge, BLE setup, tutorial, connection time, auto-reconnect, keep-alive) | Low / guess | Same generation as X5 |
| 0x11 | `CONNECTION_STATUS` | High | L/R connection state; X4, X5 |
| 0x12 | `CODEC_INDICATOR` | High | SBC `01`, AAC `02`, LDAC `10`, LC3 `30` |
| 0x13 | `UPSCALING_INDICATOR` | High | DSEE Extreme (`02`) |
| 0x23 | `POWER_OFF` | High | App power-off (`24 03 01`) |
| 0x25 | `AUTO_POWER_OFF_WITH_WEARING_DETECTION` | High | IR sensors + wearing-based auto power off |
| 0x29, 0x2a | `LR_BATTERY_LEVEL_WITH_THRESHOLD`, `CRADLE_BATTERY_LEVEL_WITH_THRESHOLD` | Medium-high | X4 and X5 both use `22 09` and `22 0a` |
| 0x34 | `FW_UPDATE_MTK_TRANSFER_WITHOUT_DISCONNECTION_AUTO_UPDATE` | Low / guess | X5 uses `0x34` (X4 fw 1.4.2 used `0x32`) |
| 0x40, 0x42 | `LEA_TWS`, `LEA_CLASSIC_ONLY_LE_CLASSIC_SETTING` | Medium | LE Audio added in fw 3.0.5+ / 4.x |
| 0x50 | `PRESET_EQ` | High | 5 bands + Clear Bass, 21 steps, 12 presets |
| 0x6b | `MODE_NC_ASM_NC_DUAL_ASM_LEVEL` (type `0x17`) | Medium-high | NC + Ambient 20 levels + Focus on Voice, no wind-auto toggle (verify vs `0x68` on real unit) |
| 0x70 | `AUTO_NCASM` | High | Adaptive Sound Control |
| 0x90, 0x92, 0x93, 0x94 | `FIXED_MESSAGE`, `..._WITH_LR_SELECTION`, `VOICE_ASSISTANT_ALERT`, `LE_AUDIO_ALERT` | Medium | Needed for multipoint, VA, and LE Audio switch prompts |
| 0xa1 | `PLAYBACK_CONTROLLER_WITH_CALL_VOLUME_ADJUSTMENT` | High | Play/pause/skip + music/call volume |
| 0xb2 | `GATT_CONNECTABLE` (Service Link) | High | Required for Quick Access / AutoPlay (verified in SC `ej0.b`) |
| 0xc1, 0xc2 | `ACTION_LOG_NOTIFIER`, `TIME_SERIES_OPERATIONLOG_NOTIFIER` | Low / guess | X5 lists both |
| 0xd1 | `GENERAL_SETTING_1` (`MULTIPOINT_SETTING`) | Medium (slot is a guess) | Multipoint on/off; verify whether slot is `d1` or `d2` (if sidetone exists on `d1`, multipoint moves to `d2` like X5) |
| 0xe2 | `UPSCALING_AUTO_OFF` | High | DSEE Extreme (`e1 01 02`) |
| 0xe7 | `CONNECTION_MODE_CLASSIC_AUDIO_LE_AUDIO` (type `0x05`) | Medium | Expected on fw 3.0.5+/4.x (pre-3.0.5 fw likely lists `0xe1` type `00`) |
| 0xf1 | `PLAYBACK_CONTROL_BY_WEARING_REMOVING` | High | Pause when removed |
| 0xf3 | `ASSIGNABLE_SETTING` | High | Touch controls + noise cycle (`fa 03`) |
| 0xf4 | `VOICE_ASSISTANT_SETTINGS` | Medium-high | Phone, Google, Alexa, None |
| 0xf5 | `VOICE_ASSISTANT_WAKE_WORD_ON_OFF` | Medium | Alexa wake word |
| 0xf6 | `WEARING_STATUS_DETECTOR` | High | Optimal earbud tip fit test |
| 0xf9 | `RESET_SETTINGS` | High | App settings reset |
| 0xfc | `SMART_TALKING_MODE_TYPE2` (Speak-to-Chat) | Medium | Verify whether fw 4.x uses `0xfc` (type `0c`, 4-byte ext) like X5 or `0xf2` (type `02`, 5-byte ext) like X4 |
| 0xfd | `QUICK_ACCESS` | High | Verified in SC `ej0.b` and HG |

### 4.2 Table 2 (frame `0x0e`)

| FT | Name (SC / V) | Confidence | Why |
|---|---|---|---|
| 0x32 | `PAIRING_DEVICE_MANAGEMENT_WITH_CLASS_OF_DEVICE` | Medium | Paired-device management for Multipoint |
| 0x42 | `VOICE_GUIDANCE_SETTING_MTK_TRANSFER_..._LANGUAGE_SWITCH_AND_VOLUME_ADJUSTMENT` | Medium-high | HG documents on/off, language switch, and volume (if volume is absent on older fw, it would be `0x41` like X4) |
| 0x53 | `SAFE_LISTENING_TWS_2` | Medium | Safe Listening exposure logs (reconstructed from X5) |
| 0x54 | `SAFE_VOLUME_CONTROL` | Low-medium | Do NOT list `0x55` alongside `0x54` (SC rejects both together, V 1.1) |
| 0x60, 0x61 | LE Audio T2 functions | Low-medium | Reconstructed from X5 for fw 3.0.5+/4.x |
| 0xf2 | `QUICK_ACCESS_EASY_SETTING` | Medium | Paired with T1 `0xfd` Quick Access |

## 5. Variant comparison: LinkBuds S vs WF-1000XM5 (what SunPods handles)

| Feature | WF-1000XM5 (`SimProfiles.XM5`, recorded) | LinkBuds S (`WF-LS900N`, expected) | SunPods note |
|---|---|---|---|
| Model regex | `WF[- ]?1000XM5` | `(?<!LE_)LinkBuds S(?! (?:Open\|Fit\|Speaker\|UC\|Clip))` | Use `series = "LinkBuds"`, `supportsLeAudio = true` |
| Battery ratings | 8.0 / 12.0 h, 2.0 case charges | **6.0 / 9.0 h, 2.3 case charges** (20 / 30 h total) | Exact ratio: 14 / 6 = 21 / 9 = 2.333 |
| Earbud / case battery | `22 09` / `22 0a` | `22 09` / `22 0a` (expected) | Same as X5/X4 |
| Noise control | `0x6b` (type `0x17`, 7 bytes) | `0x6b` (type `0x17`, expected) | Confirm `0x6b` vs `0x68` on real unit |
| Speak-to-Chat | `0xfc` (type `0c`, 4-byte ext) | `0xfc` (type `0c`, expected) | Confirm `0xfc` vs `0xf2` (type `02`, voice focus) |
| EQ + Clear Bass | `56 00`, 6 values, 21 steps | Same | Same code |
| DSEE Extreme | `e6 01`, cap `02` | Same | Same code |
| Sound quality mode | `0xe7` (type `05`, LE Audio) | `0xe7` (fw 3.0.5+/4.x) or `0xe1` (older fw) | Pick from listed FT |
| Touch + Noise cycle | `0xf3`, presets `35 / 20 / ff` | `0xf3`, presets `35 / 20 / ff` (expected) | Build menu dynamically from `f1 03` |
| Quick Access + Service Link | `0xfd` + `0xb2` | `0xfd` + `0xb2` (verified in SC `ej0.b`) | Same code |
| Multipoint | `d2` (after sidetone `d1`) | `d1` (guess; verify slot by key name) | SunPods already matches key string `MULTIPOINT_SETTING` |
| Voice prompts | T2 `0x42` (on/off, language, volume) | T2 `0x42` (expected) | Confirm `0x42` vs `0x41` |
| Safe Listening | T2 `0x53`, `0x54` | T2 `0x53`, `0x54` (expected) | Same code |
| Fit test | `0xf6` | `0xf6` | Tip count (3 or 4) from `f1 06` |
| Head gestures (`0xff`) | Yes | Unconfirmed (hide unless listed) | List-driven already |
| Wireless charging | Qi | None (USB-C only) | Spec copy only |

## 6. Battery ratings, pairing, reset

| Item | Value | Source |
|---|---|---|
| Earbuds, NC on / off | Max **6 h / 9 h** (AAC, DSEE Extreme off) | SJ specs |
| Total with case | Max **20 h** NC on / **30 h** NC off | SJ specs |
| Case charges for `EarbudModel` | **2.3** (`(20 − 6) / 6 = (30 − 9) / 9 = 2.333`) | Computed |
| Continuous call time | Max **3.5 h** (NC on or off) | SJ specs |
| Quick charge | 5 min → ~60 min playback | SJ specs |
| Charge time | Earbuds ~1.5–2 h; case ~3 h; **USB-C only** (no Qi) | SJ specs |
| Pairing (manual) | Put both earbuds in the open case, hold the rear pairing button ~5 s until the indicator flashes blue twice | HG |
| Reset (keeps pairings) | One earbud in the open case, hold the case button ~15 s until orange flashes slowly ~5 s and turns off; repeat for the other unit | HG |
| Initialize (factory) | Both earbuds in the open case, hold the case button ~15 s; when indicator flashes blue twice then orange, release within 5 s; green flashes 4 times | HG |
| Latest firmware noted | `4.3.1` (Oct 2025: voice command quality and security updates) | Sony support notes |

## 7. Simulated replies for a `LinkBudsSProfile` (`SimProfile`)

Reconstructed in the exact `12` (table 1) / `14` (table 2) format of `C710nProfile.kt` and `Wf1000xm4Profile.kt`. Address, firmware, battery levels, and device list entries are illustrative placeholders.

```
# Connect (01 00 version word and 05 03 series byte are reconstructed)
12 01 00 03 00 30 18 00 00
12 03 00 05 11 30 32 3a 30 30 3a 30 30 3a 30 30 3a 30 30 3a 35 30
12 05 01 0a 4c 69 6e 6b 42 75 64 73 20 53
12 05 02 05 34 2e 33 2e 31
12 05 03 60 ${color}
12 05 04 05 10 01 40 80 60
# Table 1: 39 (0x27) functions (reconstructed)
12 07 00 27 10 ff 11 ff 12 ff 13 ff 14 ff 15 ff 16 ff 17 ff 23 ff 25 36 27 ff 29 ff 2a ff 34 3f 40 2e 42 3a 50 11 6b 08 70 01 90 ff 92 ff 93 ff 94 ff a1 12 b0 42 b2 43 c1 ff c2 ff d1 3b e2 1b e7 1a f1 38 f3 26 f4 23 f5 24 f6 33 f9 41 fc 0d fd 2b
# Table 2: 7 (0x07) functions (reconstructed)
14 07 00 07 32 ff 42 3d 53 ff 54 ff 60 ff 61 ff f2 ff
# Status & battery
12 13 01 01 01
12 13 02 10
12 13 03 02 01
12 23 09 5a 00 58 00 64 64
12 23 0a 4b 00 1e
12 21 05 02 10 11
12 23 05 00
12 27 05 10 00
# Noise control (type 0x17) & Adaptive Sound Control
12 61 17 02 00 01 14 01 01 01 14 01
12 63 17 00
12 67 17 01 01 00 00 14
12 71 00 03 06 10 20
# EQ (5 bands + Clear Bass, 21 steps, 12 presets)
12 51 00 06 15 0c 00 00 10 00 11 00 12 00 13 00 14 00 15 00 16 00 17 00 a0 00 a1 00 a2 00
12 5b 00 06 10 00 01 01 01 90 01 03 e8 01 09 c4 01 18 9c 01 3e 80
12 53 00 00
12 57 00 00 06 0a 0a 0a 0a 0a 0a
# DSEE Extreme & Sound Quality / LE Audio mode (type 05)
12 e1 01 02
12 e3 01 00
12 e7 01 01
12 e3 05 00 00
12 e7 05 00
# Wearing detection & Speak-to-Chat (type 0c)
12 f3 01 00
12 f7 01 00
12 f1 0c 01 05 0f 1e
12 f3 0c 00 00
12 f7 0c 01 01
12 fb 0c 00 01
# Touch controls, noise cycle, Quick Access, Service Link
12 f1 03 02 00 00 35 03 35 04 01 01 43 02 44 22 10 03 24 00 02 04 01 02 03 04 20 05 00 00 20 01 21 02 22 21 30 03 24 ff 01 00 00 00 01 00 20 03 35 04 01 01 43 02 44 22 10 03 23 00 02 04 01 02 03 04 20 05 00 00 20 01 21 02 22 21 30 03 23 ff 01 00 00 00
12 f3 03 02 00 00
12 f7 03 02 00 20
12 fb 03 01 00 01 00 01
12 f1 0d 00 00 02 01 00 00 02 00 00
12 f7 0d 02 00 00
12 b1 10 01 00
12 b3 10 00
12 b7 10 01
# Voice assistant, fit test, reset
12 f1 04 03 04 30 31 32 ff
12 f3 04 00
12 f7 04 ff
12 f1 06 07 01 01 03 01 02 03
12 f3 06 00 00 00 00
12 f7 06 00 00 00 00 ff ff
12 f9 09 00
# Playback & volume
12 a1 01 1f 10
12 a3 01 00 02 00
12 a7 20 0f
12 a7 21 06
12 93 03 00
# Multipoint (general setting d1, slot guessed)
12 d1 d1 00 01 12 4d 55 4c 54 49 50 4f 49 4e 54 5f 53 45 54 54 49 4e 47 00
12 d3 d1 00
12 d7 d1 00 00
# Voice guidance (table 2, FT 0x42 with volume)
14 41 01 03 00 00 00 01 0f 01 02 03 04 05 06 07 08 09 0a 0b 0d 0f 10 f0
14 43 01 00 00
14 47 01 00 01
14 47 20 00
# Paired devices (table 2, FT 0x32)
14 31 02 08 02 00
14 33 02 00 00
14 37 02 01 41 41 3a 42 42 3a 43 43 3a 44 44 3a 45 45 3a 30 31 01 5a 02 0c 05 50 69 78 65 6c 01
```

`${color}`: `01` Black, `02` White, `0b` Ecru (`CREAM`), `05` Earth Blue (`BLUE`), `0e` Violet (`VIOLET`). Note: `12 07 00` includes `b0 42` copied from the XM5 recording (undocumented in `variants.md` section 1.2); drop it if testing strict `variants.md`-only parsing.

## 8. Open points to settle on a real LinkBuds S capture

| Priority | Probe | Settles |
|---|---|---|
| 1 | `00 00`, `04 01`, `04 02`, `04 03`, and `06 00` on both tables | Exact protocol version word, `ModelSeries` (`0x60`?), actual color bytes for Ecru/Earth Blue/Violet, and true T1/T2 function lists |
| 2 | `60 17` vs `60 15` | Confirm NC/ASM type (`0x6b` / `0x17` vs `0x68` / `0x15`) and ambient range |
| 3 | `f0 0c` vs `f0 02` | Confirm Speak-to-Chat variant (type `0c` vs type `02` with voice focus) |
| 4 | `d0 d1 01` .. `d0 d4 01` | Confirm which general-setting slot holds `MULTIPOINT_SETTING` and whether sidetone exists |
| 5 | `f0 03`, `f6 03`, `fa 03` | Confirm touch presets (`35 / 20 / ff` vs `00 / 20 / 10 / ff`) and noise-cycle preset byte |
| 6 | T2 `40 01`, `46 20` | Confirm voice guidance variant (`0x42` with volume vs `0x41` without volume) |
| 7 | T2 `50 03`, `52 03` | Confirm Safe Listening variant (`0x53` / `0x54`) |
| 8 | `e0 05`, `e6 05`, `46 0c` | Confirm LE Audio connection mode and Classic/LE switch on fw 4.x |
| 9 | Check whether `0xff` appears | Confirm whether fw 4.x exposes call-answer head gestures or only spatial audio head tracking |
