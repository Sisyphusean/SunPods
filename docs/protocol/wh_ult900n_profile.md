# ULT WEAR / WH-ULT900N profile (reconstructed + partial hardware captures)

Best evidence-based picture of what the Sony **ULT WEAR** over-ear headphones (commercial pairing name **`ULT WEAR`**, model **WH-ULT900N**, regulatory **YY2981**, FCC ID **AK8YY2981**; later service/regulatory revisions also reference `YY3015`) speak and expose over Sony's MDR protocol, for adding them to SunPods and simulating them. Core NC/AMB, ULT/EQ, battery, and multipoint frames **have been captured on real hardware** by open-source projects (`sony-ult-ctl`, Gadgetbridge, `SonyBridge`); remaining slots are inferred from Sony's Help Guide and MDR v2 templates (`variants.md`).

**Headline: the WH-ULT900N is MDR v2 (`ModelSeries = 0x11` `ULT_POWER_SOUND`) and pairs as `ULT WEAR`.** Unlike most Sony over-ears, its Bluetooth Classic device name does **not** contain `WH-ULT900N` — match `ULT WEAR|WH[- ]?ULT900N` (case-insensitive) and branch on the `00 00` reply length (`len 8 = v2`). Its standout protocol feature is **`0x53` `PRESET_EQ_AND_ULT_MODE` (type `0x03`)**, which multiplexes the physical **ULT** button (`OFF` / `ULT1` / `ULT2`) inside the EQ packet.

Evidence used:

| Code | Source | What it gives |
|---|---|---|
| HG | Sony Help Guide, ULT WEAR (`YY2981`), `helpguide.sony.net/mdr/2981/v1/en/` | Controls, L/R part layout, pairing name (`ULT WEAR`), 5 s pairing, 10 s factory reset, Quick Access (2x/3x `NC/AMB`), Service Link, ULT1/ULT2/OFF, DSEE, codecs, battery |
| SONY | Sony UK / US product & spec pages (`WHULT900N/B, W, H`) + FW 2.1.6 page | SKUs, weight (255 g), 40 mm driver, BT 5.2, SBC/AAC/LDAC, latest FW **2.1.6** (Dec 2026) |
| ULTCTL | `Leonard013/sony-ult-ctl` (live macOS RFCOMM capture on real WH-ULT900N) | Verified RFCOMM UUID & ch 18, `0x68`/`0x67`/`0x69` type `0x17` (NCASM), `0x58`/`0x57`/`0x59` type `0x03` (EQ + ULT mode), `0x22`/`0x23`/`0x25` (battery) |
| GB/SB | Gadgetbridge (`SonyWHULT900NCoordinator`) & `AmitRajput-Dev/SonyBridge` (`ult900n_v2_multipoint.golden`) | Verified multipoint toggle (`d6 d1` / `d7 d1` / `d8 d1` + commit `98 00 06 01`), `ModelSeries` `0x11` |
| WMB | The Walkman Blog FCC filings & teardown (`AK8YY2981` / `YY2981`) | Integrated Processor V1, capacitive wear sensor, ribbon-cabled MEMS feedback mics, `YY3015` revision note |
| VAR | `docs/protocol/variants.md` | Exact MDR v2 enums (`ModelSeries.ULT_POWER_SOUND = 0x11`, `ModelColor`, `PRESET_EQ_AND_ULT_MODE = 0x53`, `NCASM = 0x6b`) |

Confidence: **High** = confirmed by real hardware capture (`sony-ult-ctl` / Gadgetbridge / SonyBridge) or official Sony Help Guide. **Medium** = strongly implied by Sony Help Guide + `variants.md`. **Low / guess** = inferred from v2 templates without a full `06 00` dump.

## 1. Protocol version and transport

| Question | Answer | Confidence | Source |
|---|---|---|---|
| Protocol family | **MDR v2** (table 1 on `0x0c`, table 2 on `0x0e`) | **High** (hardware-verified) | ULTCTL, GB/SB |
| Detection rule | Branch on `00 00` reply length (`4 = v1`, `8 = v2`), never on name alone | High | `variants.md` |
| RFCOMM UUID | `956c7b26-d49a-4ba8-b03f-b17d393cb6e2` (channel 18 observed on macOS) | **High** (hardware-verified) | ULTCTL |
| Service Link BLE GATT | `F76ACB00-7CAB-495F-BB1A-E664598FD77F` for Quick Access (`NC/AMB` 2×/3×) | Medium-high | HG (`TP1001293749.html` explicitly names **Service Link** as battery consumer + `TP1001301745.html` Quick Access) |
| LE Audio / LC3 / Auracast | **No** (Classic BT 5.2 only: SBC, AAC, LDAC) | High | HG (`TP1001300235.html`), SONY |
| Classic Bluetooth name | **`ULT WEAR`** | **High** | HG (`TP1001293780.html`) |
| Name matching rule | Match `ULT\s*WEAR\|WH[- ]?ULT900N` (case-insensitive) | High | HG + SONY |
| Regulatory / FCC / FW | `YY2981` (FCC `AK8YY2981`; later service doc ref `YY3015`); latest observed FW **`2.1.6`** (Dec 2026) | High | WMB, SONY |
| `ModelSeries` byte | **`0x11`** (`ULT_POWER_SOUND`) | **High** | `variants.md`, `libmdr` |
| Chipset | Sony Integrated Processor V1 (MediaTek MT28-series BT 5.2 lineage) | Medium-high | WMB, SONY |

## 2. Facts that decide variants

| Area | WH-ULT900N (ULT WEAR) detail | Source |
|---|---|---|
| Battery | Single built-in Li-ion battery (DC 3.85 V), no charging case | HG |
| Battery life (music) | **AAC/SBC: 30 h** NC/AMB on, **50 h** off; **LDAC: 25 h** NC/AMB on, **40 h** off | HG (`TP1001293749.html`) |
| Battery life (calls) | **30 h** NC/AMB on, **40 h** off | HG |
| Charging | **~3.5 h** full charge (USB-C); **3 min = 90 min**, **10 min = 5 h** | HG |
| Wearing detection | Proximity / capacitive wear sensor in **left** earcup; pauses on removal, resumes on wear | HG (`TP1001298186.html`), WMB |
| Noise control | NC / Ambient Sound (**level 0–20**, **Voice Focus** on/off) / Off; no NC level slider | ULTCTL (verified!) |
| Physical controls (**Left cup**) | **`NC/AMB`** pill button, **`ULT`** circular button (iridescent letters), **`Power/BT`** button, orange/blue **LED**, **USB-C**, **3.5 mm jack** | HG (`hg_parts_02.png`), `07_black_button.png` |
| Touch panel (**Right cup**) | Fixed touch gestures + cover palm = **Quick Attention Mode**; **NO physical buttons** on right cup | HG (`TP1001293743.html`, `TP1001298186.html`) |
| Power / pairing / reset | Hold Power ~2 s to turn on; **hold BT button ~5 s+** to enter manual pairing mode (`"Pairing"` voice guidance); Reset = USB-C plugged + press Power + NC/AMB; Factory reset/initialize = unplugged, hold Power + NC/AMB **~10 s** (blue flashes 4×) | HG (`TP1001293780.html`, `TP1001300236.html`) |
| Quick Access | **`NC/AMB` button 2× and 3×** presses (e.g., Spotify, Amazon Music), via Service Link | HG (`TP1001301745.html`), SONY FW notes |
| ULT Bass Control | Dedicated **`ULT`** button cycles **`ULT1` → `ULT2` → `OFF`** (`ULT1` = deep bass, factory default; `ULT2` = stronger punch; retained across power off; disabled during calls) | HG (`TP1001375636.html`), ULTCTL |
| Equalizer | **5-band EQ + CLEAR BASS** (6 bytes total) multiplexed with **`ult_mode`** | ULTCTL (`num_bands=6`), HG notes CLEAR BASS interacts with ULT2 |
| DSEE | Standard **`DSEE`** (NOT DSEE Extreme); shortens battery life | HG |
| Sound quality mode | 2 modes: **`Priority on sound quality`** (default, enables LDAC), **`Priority on stable connection`** | HG (`TP1001293637.html`) |
| Codecs | **SBC, AAC, LDAC** (BT 5.2 Power Class 1). **No LC3 / LE Audio** | HG (`TP1001300235.html`) |
| Multipoint | **2 devices simultaneously** | HG (`TP1001300534.html`), GB/SB |
| 360 Reality Audio | App-side ear-photo optimization (no headset MDR command) | HG |
| Not present | Speak-to-Chat, Head Gestures, BGM/Cinema listening mode, LE Audio/Auracast, Low latency mode, DSEE Extreme | HG |

## 3. Verified & reconstructed MDR v2 commands / FunctionTypes

### 3.1 Real-device verified wire payloads (`sony-ult-ctl` & SonyBridge golden fixture)

| Feature | FT | Frame / Type | Exact Verified Payloads | Source |
|---|---|---|---|---|
| Battery (single) | `0x20` | `0x0c`, type `0x00` | GET `22 00` → RET `23 00 level charging` (notify `25 00 level charging`) | ULTCTL |
| NC / Ambient (0–20 + Voice Focus) | `0x6b` | `0x0c`, type **`0x17`** | GET `66 17` → RET `67 17 01 enabled ambient voice_focus level` (notify `69 17 ...`)<br>SET NC: `68 17 01 01 00 02 00 00`<br>SET Off: `68 17 01 00 00 02 00 00`<br>SET Ambient: `68 17 01 01 01 [00\|01] [00..14]` | ULTCTL |
| EQ + **ULT Mode** | **`0x53`** | `0x0c`, type **`0x03`** | GET `56 03` → RET `57 03 eq_preset ult_mode 06 b1 b2 b3 b4 b5 b6` (notify `59 03 ...`)<br>SET: `58 03 eq_preset ult_mode 06 b1..b6` (`ult_mode`: `00`=OFF, `01`=ULT1, `02`=ULT2; flat band = `0A` = 0) | ULTCTL |
| Multipoint toggle | `0xd1` (check slot!) | `0x0c`, type `0xd1` | GET `d6 d1` → RET `d7 d1 00 XX` (`00`=ON, `01`=OFF)<br>SET `d8 d1 00 XX`, then commit `98 00 06 01` | GB/SB (`ult900n_v2_multipoint.golden`) |

> **Important slot note:** In `SonyWHULT900NCoordinator` / `ult900n_v2_multipoint.golden`, multipoint is on **`d1`**. Always discover general settings by title string key (`MULTIPOINT_SETTING`, `TOUCH_PANEL_SETTING`) rather than hardcoding slot order.

### 3.2 Table 1 (0x0c) — additional expected FunctionTypes

| FT | Name | Confidence | Basis |
|---|---|---|---|
| `0x12` | `CODEC_INDICATOR` (`12 02`) | High | HG codec display (SBC/AAC/LDAC) |
| `0x13` | `UPSCALING_INDICATOR` (`12 03`) | Medium | HG DSEE |
| `0x23` | `POWER_OFF` (`24 03 01`) | High | Remote power off in app |
| `0x25` | `AUTO_POWER_OFF_WITH_WEARING_DETECTION` (`26 05`) | High | HG wearing detection + auto off |
| `0x69` | `AMBIENT_SOUND_CONTROL_MODE_SELECT` (`66 30`) | Low-medium | Check whether `NC/AMB` cycle is configurable |
| `0x70` | `AUTO_NCASM` (Adaptive Sound Control) | Medium-high | Sound Connect standard |
| `0x90`, `0x93` | Fixed message / voice assistant alerts | High (`0x98 00 06 01` verified for multipoint commit!) | GB/SB |
| `0xa1` | `PLAYBACK_CONTROLLER` | High | HG volume/playback/call |
| `0xb2` | `GATT_CONNECTABLE` (**Service Link**, `b6 10`) | High | HG explicitly names Service Link |
| `0xd1`..`0xd2` | `GENERAL_SETTING` (`d1` verified Multipoint; touch panel slot TBD) | High (`d1`) / Medium (touch) | GB/SB |
| `0xe1` or `0xe3` | `CONNECTION_MODE_...` (2 modes: Sound Quality / Stable) | Medium-high | HG (`TP1001293637.html`) |
| `0xe2` or `0xed` | `UPSCALING_AUTO_OFF` (**DSEE**) | High (feature) / Medium (FT) | HG DSEE |
| `0xf1` | `PLAYBACK_CONTROL_BY_WEARING_REMOVING` | High | HG wearing sensor |
| `0xf4` | `VOICE_ASSISTANT_SETTINGS` | Medium | HG Google Assistant / Alexa / Siri |
| `0xf9` | `RESET_SETTINGS` | Medium | Standard v2 |
| `0xfd` | `QUICK_ACCESS` (type `0d`, `NC/AMB` 2× and 3×) | High | HG (`TP1001301745.html`) |
| `0x21`, `0x22`, `0x29`, `0x2a` | L/R & case battery | **Absent** (High) | Over-ear single battery |
| `0x57`, `0xe7`, `0xfc`, `0xff` | 10-band EQ, LE/Low-latency, Speak-to-Chat, Head gestures | **Absent** (High) | Uses `0x53` 6-byte EQ+ULT; no LE Audio, no Speak-to-Chat |

### 3.3 Table 2 (0x0e) — expected

| FT | Name | Confidence | Basis |
|---|---|---|---|
| `0x30` or `0x32` | Pairing device management | Medium | Multipoint (2 connected) |
| `0x40`..`0x42` | Voice guidance (on/off, language) | Medium | HG voice guidance |
| `0x60`..`0x6f` | LE Audio table 2 functions | **Absent** (High) | No LE Audio / LC3 |

## 4. Colours, SKUs and `ModelColor` bytes

| Colour | Sony SKU suffix | EU SKU | Pixel-Sampled Hex (cup / slider) | `ModelColor` byte (`05 03 11 cc`) | Confidence (byte) |
|---|---|---|---|---|---|
| **Black** | `WHULT900N/B` | `WHULT900NB.CE7` | `#3C3E3E` / `#414444` | `0x01` `BLACK` | High |
| **Off White** | `WHULT900N/W` | `WHULT900NW.CE7` | `#C5C5C2` / `#DCDCD8` | `0x0b` `CREAM` *(or `0x02` `WHITE` — probe on real unit!)* | Low-medium |
| **Forest Gray** | `WHULT900N/H` | `WHULT900NH.CE7` | `#545C58` / `#616A65` | `0x08` `GREEN` *(or `0x09` `GRAY` — probe on real unit!)* | Low-medium |

Always read `04 03` (`SERIES_AND_COLOR_INFO`) when connected and fall back to Black if unknown.

## 5. What SunPods must do for WH-ULT900N (ULT WEAR)

1. **Device match:** Match Bluetooth name **`ULT WEAR`** (plus fallback `WH[- ]?ULT900N`), NOT only `WH-ULT900N`.
2. **Protocol & ULT mode:** Use MDR v2 (`len 8` gate). Support **`0x53` `PRESET_EQ_AND_ULT_MODE` (type `0x03`)** so reading/writing EQ preserves `ult_mode` (`0x00`/`0x01`/`0x02`) and exposes the **ULT Off / ULT1 / ULT2** control without wiping EQ bands.
3. **Battery ratings:** Single battery (`caseCharges = 0`), **30 h NC on / 50 h off** (AAC/SBC) and **25 h / 40 h** (LDAC).
4. **NC/AMB:** Use `0x6b` (type `0x17`) with 0–20 level and Voice Focus toggle.
5. **Multipoint:** Discover by title key; keep `98 00 06 01` commit behavior verified against real capture when toggling.
6. **Quick Access:** Support double- and triple-press `[NC/AMB]` Quick Access (`0xfd`) + Service Link (`0xb2`) when advertised.
7. **3D Hero & Stowage:** Folding over-ear with **semi-rigid zippered clamshell carry case** (exterior debossed `SONY`, interior Y-divider pocket), **vertical iridescent holographic `SONY` wordmark** on slider arms, **left earcup buttons** (iridescent `ULT`, `NC/AMB`, `Power/BT`, LED, USB-C, 3.5 mm), and smooth touch panel on right earcup.

## 6. Open probes to settle on a real WH-ULT900N

| Priority | Probe | What it settles |
|---|---|---|
| 1 | `06 00` on `0x0c` and `0x0e` | Full T1/T2 support lists |
| 2 | `04 01`, `04 02`, `04 03` | Exact model string, FW (`2.1.6`+), `ModelSeries` (`0x11`), and real `ModelColor` bytes for Off White & Forest Gray |
| 3 | `50 03 00` / `5a 00` / `56 03` | Exact 5-band + Clear Bass range, presets, and `ult_mode` byte layout across FW 2.1.6 |
| 4 | `d0 d1 01`..`d0 d2 01` | Exact slot for Touch Panel On/Off vs Multipoint |
| 5 | `e0 00` / `e0 02` / `e6 00` / `e6 02` | Whether Sound Quality mode uses `0xe1` or `0xe3` |
| 6 | `f0 0d`, `b0 10` | Quick Access 2×/3× options and Service Link capabilities |
| 7 | `20 05`, T2 `40 01` | Auto power off options and voice guidance language list |

## Sources

- Sony Help Guide ULT WEAR (`YY2981`): https://helpguide.sony.net/mdr/2981/v1/en/
- Sony UK product & specs (`WHULT900NB/W/H.CE7`): https://www.sony.co.uk/headphones/products/ult-wear
- Sony FW 2.1.6 release notes (Dec 2026)
- `Leonard013/sony-ult-ctl` (real-device RFCOMM captures): https://github.com/Leonard013/sony-ult-ctl
- `AmitRajput-Dev/SonyBridge` (`ult900n_v2_multipoint.golden`, `MULTIPOINT_RESEARCH.md`): https://github.com/AmitRajput-Dev/SonyBridge
- Gadgetbridge `SonyWHULT900NCoordinator`
- The Walkman Blog FCC teardown & coverage (`AK8YY2981` / `YY2981`)
- Local docs: `docs/protocol/variants.md`, `docs/protocol/wh1000xm4c_profile.md`, `modeling/wh_ult900n/references/case_measurements.md`
