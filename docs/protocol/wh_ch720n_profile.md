# WH-CH720N profile (reconstructed)

Best evidence-based picture of what the Sony **WH-CH720N** lightweight over-ear headphones (model **WH-CH720N**, regulatory **YY2966**, FCC ID **AK8YY2966**) speak and expose over Sony's MDR protocol, for adding them to SunPods and simulating them. No raw `06 00` capture is committed in this repo yet, so wire layouts below are **inferred** from the official WH-CH720N Help Guide, Sony UK/US product and firmware pages, `SonyBridge` (which verifies live WH-CH720N v2 support), The Walkman Blog FCC teardown, and existing SunPods v2 docs (`variants.md`).

**Headline: the WH-CH720N is MDR v2 (`AAC`/`SBC` only, no LDAC, no LE Audio, no wearing sensor, no touch panel, no ULT button, no carry case).** Its Bluetooth Classic name is **`WH-CH720N`**. Always detect protocol version by `00 00` reply length (`len 8 = v2`).

Evidence used:

| Code | Source | What it gives |
|---|---|---|
| HG | Sony Help Guide, WH-CH720N (`YY2966`), `helpguide.sony.net/mdr/2966/v1/en/` | Controls, L/R part layout, pairing name (`WH-CH720N`), 5 s pairing, 10 s factory reset, DSEE, codecs (SBC/AAC only), battery (35 h / 50 h), no wearing sensor, no Quick Access |
| SONY | Sony UK / US product & spec pages (`WHCH720N/B, W, L, P`) + FW 1.1.6 page | SKUs, weight (192 g), 30 mm driver, BT 5.2, SBC/AAC, Pink colorway, latest FW **1.1.6** (Dec 2026) |
| SB | `AmitRajput-Dev/SonyBridge` (verified WH-CH720N v2 client) | Confirms MDR v2 RFCOMM support, NC/AMB (0–20 + Voice Focus), 5-band EQ + Clear Bass, DSEE, battery, codec, firmware |
| WMB | The Walkman Blog FCC teardown (`AK8YY2966` / `YY2966`) | MediaTek **MT2822M** (Sony Integrated Processor V1), BT 5.2, **520 mAh** 3.85 V battery, no native LE Audio |
| VAR | `docs/protocol/variants.md` | Exact MDR v2 message layouts & `ModelColor` enum bytes (`0x01`, `0x02`, `0x05`, `0x06`) |

Confidence: **High** = confirmed by official Sony docs, FCC teardown, or `SonyBridge`. **Medium** = strongly implied by Sony Help Guide + `variants.md`. **Low / guess** = inferred from v2 templates without a raw `06 00` capture.

## 1. Protocol version and transport

| Question | Answer | Confidence | Source |
|---|---|---|---|
| Protocol family | **MDR v2** (table 1 on `0x0c`, table 2 on `0x0e`) | **High** | SB, HG |
| Detection rule | Branch on `00 00` reply length (`4 = v1`, `8 = v2`), never on name alone | High | `variants.md` |
| RFCOMM UUID | `956c7b26-d49a-4ba8-b03f-b17d393cb6e2` (Sony v2) | High | SB, `variants.md` |
| Service Link BLE GATT | **Not present / unused** (no Quick Access feature in HG) | High | HG |
| LE Audio / LC3 / Auracast | **No** (BT 5.2 Classic only: **SBC, AAC**) | High | HG (`TP1000783326.html`), WMB |
| Classic Bluetooth name | **`WH-CH720N`** | High | HG |
| Name matching rule | Match `WH[- ]?CH720N` (case-insensitive) | High | HG |
| Regulatory / FCC / FW | `YY2966` (FCC `AK8YY2966`); latest observed FW **`1.1.6`** (Dec 2026) | High | WMB, SONY |
| `ModelSeries` byte | Likely `0x50` `CASUAL` or `0x00` `NO_SERIES` (probe `04 03` on real unit) | Low / guess | `variants.md` 1.1 |
| Chipset / Battery cell | MediaTek **MT2822M** (Integrated Processor V1), **520 mAh** 3.85 V Li-ion | High | WMB |

## 2. Facts that decide variants

| Area | WH-CH720N detail | Source |
|---|---|---|
| Battery | Single built-in Li-ion battery (520 mAh, 3.85 V), no charging case | WMB, HG |
| Battery life (music) | **AAC/SBC: 35 h** NC/AMB on, **50 h** off | HG (`TP1000776820.html`) |
| Battery life (calls) | **35 h** NC/AMB on, **40 h** off | HG |
| Charging | **~3.5 h** full charge (USB-C); **3 min = 60 min**, **10 min = 4.5 h** | HG |
| Wearing detection | **None** (no proximity sensor) | HG |
| Noise control | NC / Ambient Sound (0–20 + Focus on Voice) / Off via `NC/AMB` button | HG, SB |
| Physical controls (**Left cup**) | Blue/orange **LED**, **Power/BT button**, **USB-C**, **3.5 mm jack**, call mic | HG (`hg_parts_02.png`) |
| Physical controls (**Right cup**) | 3-button rocker (**`+`** with tactile dot, **Play/call**, **`–`**) + separate **`NC/AMB`** button (**NO touch panel**) | HG (`hg_parts_02.png`), `07_black_06.png` |
| Power / pairing / reset | Hold Power ~2 s to turn on; **hold Power button ~5 s+** to enter manual pairing mode (`"Pairing"` voice guidance); Reset = USB-C plugged + press Power & Play/call; Factory reset/initialize = unplugged, hold Power + Play/call **~10 s** (blue flashes 4×) | HG (`TP1000776852.html`, `TP1000783325.html`) |
| Equalizer | **5-band custom EQ + Clear Bass** + presets | HG, SB |
| DSEE | Standard **`DSEE`** (off/auto, NOT DSEE Extreme) | HG, SB |
| Sound quality mode | 2 modes: **`Priority on sound quality`** (default), **`Priority on stable connection`** | HG (`TP1000777246.html`) |
| Codecs | **SBC, AAC ONLY** (**NO LDAC**, **NO LC3 / LE Audio**) | HG (`TP1000783326.html`), SONY |
| Multipoint | **2 devices simultaneously** (SBC/AAC) | HG (`TP1000784093.html`) |
| 360 Reality Audio | App-side ear-photo optimization (no headset MDR command) | HG |
| Stowage / Case | **Swivels flat only** (does NOT fold inward); **NO carry case** included | HG (`TP1000776827.html`), `08_black_07.png` |
| Not present | LDAC, LE Audio/LC3, wearing sensor, touch panel, Quick Attention, Quick Access, Service Link, ULT button, Speak-to-Chat, Head gestures, BGM/Cinema, Low latency beta | HG, SONY, WMB |

## 3. Reconstructed MDR v2 support-function expectations

Treat every `FunctionType` below as an expectation to verify via `06 00` on a real WH-CH720N.

### 3.1 Table 1 (0x0c) — expected

| FT | Name | Confidence | Basis |
|---|---|---|---|
| `0x12` | `CODEC_INDICATOR` (`12 02`) | High | HG codec display (SBC/AAC) |
| `0x13` | `UPSCALING_INDICATOR` (`12 03`) | Medium | HG DSEE |
| `0x20` or `0x28` | `BATTERY_LEVEL_INDICATOR` (`22 00`) or `_WITH_THRESHOLD` (`22 08`) | High (single battery) / Medium (variant) | One battery, no case |
| `0x23` | `POWER_OFF` (`24 03 01`) | High | Remote power off in app |
| `0x24` | `AUTO_POWER_OFF` (`26 04`) — **NOT `0x25`!** | High | **No wearing sensor** on WH-CH720N |
| `0x50` + `0x51` | `PRESET_EQ` (`50 00`, 5 bands) + `EBB` / Clear Bass (`50 01`) | Medium-high | SB confirms 5-band + Clear Bass (no ULT `0x53`) |
| `0x6b` | `NCASM` type `0x17` (NC / Ambient 0–20 + Focus on Voice / Off) | Medium-high | SB verified on WH-CH720N |
| `0x70` | `AUTO_NCASM` (Adaptive Sound Control) | Medium | Standard v2 |
| `0x90`, `0x93` | Alerts | Medium | Standard v2 |
| `0xa1` | `PLAYBACK_CONTROLLER` | High | HG play/pause/skip/volume/call |
| `0xd1` (check slot!) | `GENERAL_SETTING` (`MULTIPOINT_SETTING`; NO touch panel!) | Medium | HG multipoint toggle |
| `0xe1` | `CONNECTION_MODE_SOUND_QUALITY_CONNECTION_QUALITY` (2 modes, no LDAC) | Medium | HG (`TP1000777246.html`) |
| `0xe2` or `0xed` | `UPSCALING_AUTO_OFF` (**DSEE**) | High (feature) / Medium (FT) | HG DSEE |
| `0xf4` | `VOICE_ASSISTANT_SETTINGS` | Medium | HG Google Assistant / Alexa / Siri |
| `0xf9` | `RESET_SETTINGS` | Medium | Standard v2 |
| `0x21`, `0x22`, `0x29`, `0x2a` | L/R & case battery | **Absent** (High) | Over-ear single battery |
| `0x53`, `0x57` | ULT EQ (`0x53`), 10-band EQ (`0x57`) | **Absent** (High) | No ULT; 5-band + Clear Bass |
| `0xb2`, `0xf1`, `0xfc`, `0xfd`, `0xff` | Service Link, wearing sensor, Speak-to-Chat, Quick Access, Head gestures | **Absent** (High) | Not in HG |
| `0xe3`, `0xe7` | LDAC status, LE Audio/Low latency mode | **Absent** (High) | SBC/AAC Classic only |

### 3.2 Table 2 (0x0e) — expected

| FT | Name | Confidence | Basis |
|---|---|---|---|
| `0x30` or `0x32` | Pairing device management | Medium | Multipoint (2 connected) |
| `0x40`..`0x42` | Voice guidance (on/off, language) | Medium | HG voice guidance |
| `0x60`..`0x6f` | LE Audio table 2 functions | **Absent** (High) | No LE Audio / LC3 |

## 4. Colours, SKUs and `ModelColor` bytes

Pixel-sampled directly from Sony's 1200×1200 transparent Scene7 primary PNGs; `ModelColor` bytes match `variants.md` / `libmdr` enum.

| Colour | Sony SKU suffix | EU SKU | Pixel-Sampled Hex (cup / slider) | `ModelColor` byte (`05 03 ss cc`) | Confidence (byte) |
|---|---|---|---|---|---|
| **Black** | `WHCH720N/B` | `WHCH720NB.CE7` | `#2A2D2D` / `#505353` | `0x01` `BLACK` | High |
| **White** | `WHCH720N/W` | `WHCH720NW.CE7` | `#A7ACAD` / `#D7DBDB` | `0x02` `WHITE` | High |
| **Blue** | `WHCH720N/L` | `WHCH720NL.CE7` | `#36424C` / `#4F6070` | `0x05` `BLUE` | High |
| **Pink** | `WHCH720N/P` | `WHCH720NP.CE7` | `#BFA7AC` / `#EBD3D9` | `0x06` `PINK` | High |

Always read `04 03` (`SERIES_AND_COLOR_INFO`) when connected and fall back to Black if unknown.

## 5. What SunPods must do for WH-CH720N

1. **Device match:** Match `WH[- ]?CH720N` (case-insensitive).
2. **Protocol & feature gating:** Use MDR v2 (`len 8` gate). **Never** advertise LDAC, LE Audio, wearing detection, Speak-to-Chat, Quick Access, or ULT controls on this model.
3. **Battery ratings:** Single battery (`caseCharges = 0`), **35 h NC on / 50 h off**.
4. **DSEE:** Display plain **`DSEE`** (not `DSEE Extreme`).
5. **EQ:** 5-band + Clear Bass (`0x50` / `0x51`), no ULT mode.
6. **3D Hero & Stowage:** Lightweight flat-swivel over-ear (**NO carry case**, **NO inward fold**!), **4 colorways** (Black, White, Blue, Pink), subtle tone-on-tone vertical `SONY` slider wordmark, curved C-arc outer earcup groove + top stadium-pill NC mic mesh, **left cup** Power/LED/USB-C/3.5mm, **right cup** 3-button rocker (`+` / play / `–`) + `NC/AMB` button.

## 6. Open probes to settle on a real WH-CH720N

| Priority | Probe | What it settles |
|---|---|---|
| 1 | `00 00`, then `06 00` on `0x0c` and `0x0e` | Exact protocol version bytes and real T1/T2 support lists |
| 2 | `04 01`, `04 02`, `04 03` | Exact model string, FW (`1.1.6`+), `ModelSeries` byte, and `ModelColor` bytes (confirm Pink `0x06`) |
| 3 | `22 00` vs `22 08` | Single-battery variant (`0x20` vs `0x28`) |
| 4 | `50 00` / `5a 00` / `56 00` + `50 01` | Exact EQ & Clear Bass variant |
| 5 | `60 17` / `66 17` | Exact NCASM subtype |
| 6 | `26 04` | Auto power off timer options (no wearing detection) |
| 7 | `d0 d1 01` | Multipoint slot confirmation (`d1` vs `d2`) |
| 8 | T2 `40 01` | Voice guidance language list |

## Sources

- Sony Help Guide WH-CH720N (`YY2966`): https://helpguide.sony.net/mdr/2966/v1/en/
- Sony UK product & specs (`WHCH720NB/W/L/P.CE7`): https://www.sony.co.uk/headphones/products/wh-ch720n
- Sony FW 1.1.6 release notes (Dec 2026)
- `AmitRajput-Dev/SonyBridge` (verified WH-CH720N v2 support): https://github.com/AmitRajput-Dev/SonyBridge
- The Walkman Blog FCC teardown (`AK8YY2966` / `YY2966`)
- Local docs: `docs/protocol/variants.md`, `docs/protocol/wh1000xm4c_profile.md`, `modeling/wh_ch720n/references/case_measurements.md`
