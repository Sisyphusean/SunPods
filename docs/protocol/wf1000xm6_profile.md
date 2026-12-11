# Sony WF-1000XM6 — Protocol Profile

> **Status:** Reconstructed. All feature and support-function data below is derived from the WF-1000XM5 earbud topology combined with WH-1000XM6 XM6-generation firmware capabilities. This document must be updated once a physical WF-1000XM6 BLE capture is available.

---

## 1. Overview & Sources

| Attribute | Detail |
|-----------|--------|
| Product | Sony WF-1000XM6 true wireless earbuds |
| Release | 2026 flagship |
| Bluetooth | 5.3 (Classic Audio: SBC / AAC / LDAC · LE Audio: LC3) |
| IP Rating | IPX4 |
| Earbud weight | ~6.5 g per bud |
| Case weight | ~47 g |
| Case dimensions | ~61.6 × 41.1 × 26.5 mm |
| Battery (earbud) | 8 h (NC ON) / 12 h (NC OFF) |
| Battery (total w/ case) | ~24 h / ~36 h (2 full case charges) |
| Charging | USB-C + Qi wireless |
| Colors | Black (`0x01`), Platinum Silver (`0x03`) |
| Finish | Matte recycled-resin (no glossy plastic) |
| Form factor | Elongated pill / oval buds; vertical boxy flat-top/bottom case |
| Case indicators | Concealed front LED; rear pairing button |

### Sources

| Source | Role |
|--------|------|
| WF-1000XM5 BLE captures | Baseline earbud topology, support-function IDs, MDR UUIDs |
| WH-1000XM6 firmware analysis | XM6-generation feature additions (LE Audio LC3, 10-band EQ expansion, DSEE Extreme, Head Gestures) |
| Sony published specs | Battery, weight, dimensions, codec support, charging methods |

> ⚠️ **Until a physical WF-1000XM6 BLE capture arrives, all support-function values and byte sequences below are reconstructed and may contain inaccuracies.**

---

## 2. Transport & Pairing

### Transport Layer

| Parameter | Value |
|-----------|-------|
| MDR version | v2 |
| RFCOMM UUID | `956c7b26-d49a-4ba8-b03f-b17d393cb6e2` |
| LE Audio Tandem GATT UUID | `5b833e20-6bc7-4802-8e9a-723ceca4bd8f` |
| BLE advertising name | `LE_WF-1000XM6` |

### Pairing Procedure

1. **First-time pairing:** Remove buds from case to initiate pairing automatically.
2. **Manual pairing:** Place both buds in the open case and hold the rear pairing button for **≥ 5 seconds** until the front LED flashes **blue twice**.

---

## 3. Feature & Variant Table

| Feature | Support Function ID | Byte Sequence / Notes | Status |
|---------|-------------------|----------------------|--------|
| Battery — Left earbud | `0x29` | `22 09` / `23 09` (LEFT_RIGHT_BATTERY_LEVEL_WITH_THRESHOLD) | Reconstructed |
| Battery — Right earbud | `0x29` | `22 09` / `23 09` | Reconstructed |
| Battery — Cradle (case) | `0x2a` | `22 0a` / `23 0a` (CRADLE_BATTERY_LEVEL_WITH_THRESHOLD) | Reconstructed |
| L/R connection status | `0x11` | Connection state query | Reconstructed |
| L/R touch sensor assignment | `0xf3` / `0xf7` | `f1 03` / `f3 03` / `f7 03 02 35 20` (Left = Noise Control, Right = Playback Control) | Reconstructed |
| Wearing detection / Pause when removed | `0xf1` | Auto-pause on removal | Reconstructed |
| Auto Power Off When Removed | `0x27` | `21 05 02 10 11` capability, `27 05 10 00` active | Reconstructed |
| Ear-tip fit test | `0xf6` | `f6 33` fit-check routine | Reconstructed |
| Noise Control type | `0x19` (`0x6d`) | `6d 19 ...` (9-byte reply via `67 19`, includes Auto Ambient Sound) | Reconstructed |
| Safe Listening (TWS) | `0x53` | Table 2 `53 ff` -> `51 03` / `57 03` / `5b 03` (NO `69 ff` NC/AMB button on earbuds) | Verified in SC 13.2.1 |
| Adaptive Sound Control | `0x70` | Scene-based auto adjustment | Reconstructed |
| 10-band EQ | `0x57` | 13 steps; presets: `0x00`, `0x30..0x33`, `0xa0..0xa5`; classic presets accepted and ignored | Reconstructed |
| DSEE Extreme | `0xe2` | Upscaling engine | Reconstructed |
| Sound Quality modes | `0xe7` | `e7 05` — includes Low Latency LE Audio mode | Reconstructed |
| Speak-to-Chat | `0xfc` | `f5 0c` — auto-pause on speech | Reconstructed |
| Head Gestures | `0xff` | `f7 0f` — gesture control | Reconstructed |
| Sidetone | `0xd1` | Audio feedback adjustment | Reconstructed |
| Multipoint | `0xd2` | Multi-device connection | Reconstructed |
| LE Audio setting | `0x42` | LC3 configuration | Reconstructed |
| Single Earbud ANC client guard | — | Independent ANC control per bud | Reconstructed |

---

## 4. Support-Function Tables

### Table 1 — Battery & Connection

| ID | Function Name | Direction | Payload |
|----|-------------|-----------|---------|
| `0x29` | LEFT_RIGHT_BATTERY_LEVEL_WITH_THRESHOLD | Read / Notify | `22 09` (read), `23 09` (notify) |
| `0x2a` | CRADLE_BATTERY_LEVEL_WITH_THRESHOLD | Read / Notify | `22 0a` (read), `23 0a` (notify) |
| `0x11` | Connection status (L/R) | Read | Reports per-bud connection state |

### Table 2 — Audio & Control

| ID | Function Name | Direction | Payload / Notes |
|----|-------------|-----------|-----------------|
| `0x19` (`0x6d`) | Noise Control type | Read | `6d 19 ...` -> 9-byte reply via `67 19` (Auto Ambient Sound + sensitivity) |
| `0x27` | Auto Power Off (type `0x05`) | Read / Write | `21 05 02 10 11` capability, `27 05 10 00` active |
| `0x53` (T2) | Safe Listening (TWS type 3) | Read / Notify | `51 03` / `57 03` / `5b 03` (replaces headphone `52 ff` / `69 ff`) |
| `0x70` | Adaptive Sound Control | Read / Write | Scene-based adjustment |
| `0x57` | 10-band EQ | Read / Write | 13 steps; presets `0x00`, `0x30..0x33`, `0xa0..0xa5` |
| `0xe2` | DSEE Extreme | Read / Write | On/off toggle |
| `0xe7` | Sound Quality mode | Read / Write | `e7 05` — includes Low Latency LE Audio |
| `0xfc` | Speak-to-Chat | Read / Write | `f5 0c` — auto-pause trigger |
| `0xff` | Head Gestures | Read / Write | `f7 0f` — gesture recognition |
| `0xd1` | Sidetone | Read / Write | Audio feedback level |
| `0xd2` | Multipoint | Read / Write | Connection count |
| `0x42` | LE Audio setting | Read / Write | LC3 configuration |
| `0xf1` | Wearing detection | Read / Write | Pause when removed |
| `0xf7 03` | Touch sensor assignment (L/R) | Read / Write | `f7 03 02 35 20` (L = `0x35` Ambient Sound Control, R = `0x20` Playback Control) |
| `0xf6` | Ear-tip fit test | Read | Fit-check result |

---

## 5. Differences from WF-1000XM5 and WH-1000XM6

### vs. WF-1000XM5

| Area | WF-1000XM5 | WF-1000XM6 (reconstructed) |
|------|-----------|---------------------------|
| Bluetooth | 5.3 (SBC / AAC / LDAC / LC3) | 5.3 (SBC / AAC / LDAC + LE Audio LC3) |
| LE Audio | LC3 | LC3 with Tandem GATT support |
| EQ bands | 10-band (7 presets) | 10-band expanded to 13 steps with new presets (`0xa0..0xa5`) |
| DSEE Extreme | Not present | Added (`0xe2`) |
| Head Gestures | Not present | Added (`0xff`, `f7 0f`) |
| Low Latency mode | Standard | Dedicated LE Audio Low Latency mode via `0xe7` |
| Battery (ANC ON) | 8 h | 8 h (unchanged) |
| Battery (ANC OFF) | ~12 h | ~12 h (unchanged) |
| Case charging | USB-C only | USB-C + Qi wireless |
| BLE adv name | `LE_WF-1000XM5` | `LE_WF-1000XM6` |
| Color IDs | Black `0x01`, Silver `0x03` | Same IDs (Black `0x01`, Platinum Silver `0x03`) |

### vs. WH-1000XM6

| Area | WH-1000XM6 | WF-1000XM6 |
|------|-----------|-----------|
| Form factor | Over-ear headphones | True wireless earbuds |
| Bluetooth | 5.3 | 5.3 |
| LE Audio | LC3 | LC3 |
| IP rating | None (consumer) | IPX4 |
| Battery | ~30 h (ANC ON) | 8 h (ANC ON) + case |
| Charging | USB-C | USB-C + Qi wireless |
| ANC control | Single unit | Single Earbud ANC client guard (per-bud independent) |
| Touch sensor | Cup-level touch | Per-bud touch sensor assignment (`0xf3` / `0xf7`) |
| Wearing detection | N/A (headband sensor) | `0xf1` — auto-pause on removal |
| Ear-tip fit test | N/A | `0xf6` — fit-check routine |
| Case battery | N/A | Cradle battery (`0x2a`) |
| Pairing button | N/A | Rear button (≥ 5 s hold) |

---

*Document version: 0.1.0-reconstructed — awaiting physical WF-1000XM6 BLE capture for verification.*