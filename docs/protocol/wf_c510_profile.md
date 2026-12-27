# WF-C510 (YY2982) profile (reconstructed)

What the Sony WF-C510 (`WF-C510` / factory code `YY2982`) announces and answers, for adding it to SunPods and simulating it in a `WfC510Profile`. This file combines **Sony official Help Guide facts**, **official Sony firmware notes**, **Gadgetbridge v0.82+ support documentation** (PR #4428), and **reconstructed MDR v2 layouts** from `docs/protocol/variants.md` and `linkbuds_s_profile.md` / `c710n_profile.md`. No physical WF-C510 btsnoop capture is in this repo yet, so wire-level support-function lists below must be confirmed against a real unit.

> **Factory Code Correction:** WF-C510's factory/regulatory code is **`YY2982`** (per Sony Help Guide `mdr/2982/v1/en/` and FCC filings). `YY2984` belongs to WH-1000XM6.

Evidence used:

| Code | Source | What it gives |
|---|---|---|
| HG | Sony WF-C510 Help Guide, https://helpguide.sony.net/mdr/2982/v1/en/ | Parts, specs (BT 5.3, SBC/AAC, 4.6 g / 31 g), button defaults, Ambient Sound Mode (Voice focus, NO ANC), multipoint, pairing/reset/initialize, operating times |
| GB | Gadgetbridge docs (`gadgetbridge.org`, v0.82.0, PR #4428) | Verified supported feature set: L/R/case battery, EQ presets + custom bands, DSEE upsampling, power off, Ambient Sound Control (Off / Ambient with level & Voice Focus), button modes |
| FW | Sony official firmware notes (fw `1.1.5`, Dec 2026) | Latest firmware version and security updates |
| V | `docs/protocol/variants.md` | MDR v2 byte-level message layouts and validators |
| LS | `docs/protocol/linkbuds_s_profile.md` | Verified Sound Connect 13.2.1 `ModelColor` byte enum and UUIDs |

Confidence: **High** = official Sony Help Guide / firmware notes / Gadgetbridge verified feature. **Medium** = inferred cleanly from MDR v2 layouts & sibling C710N/LinkBuds S profiles. **Low / guess** = reconstructed placeholder awaiting a real btsnoop capture.

## 1. Identity, Bluetooth names, and colorways

### 1.1 Model identity and names

| Item | Value | Confidence | Source |
|---|---|---|---|
| Commercial name / Classic BT name | `WF-C510` | High | HG (`[WF-C510]` in pairing guide) |
| LE Audio advertising name | **None** (no LE Audio / LC3 support) | High | HG, Sony specs |
| Model code / SKU base | `WF-C510` | High | HG |
| Regulatory / factory code | `YY2982` | High | HG URL (`mdr/2982/v1/en/`), FCC |
| SunPods Classic match regex | `WF[- ]?C510` (case-insensitive) | High | Matches `WF-C510` cleanly with zero overlap |
| `ModelSeries` (`RET_DEVICE_INFO 03` byte 2) | `0x50` (`WF_C` series guess) / unrecorded | Low / guess | Confirm against real unit |

### 1.2 Official colorways and `ModelColor` bytes

`ModelColor` byte codes come from Sound Connect 13.2.1 (`com.sony.songpal.util.modelinfo.ModelColor`, verified in `linkbuds_s_profile.md`). Hex swatches are **alpha-masked studio medians** sampled from official 1200×1050 Sony photos (`modeling/wf_c510/references/studio/`).

| Official colorway | Retail SKU suffix | `ModelColor` enum | Color byte | Studio body hex (lit median) | Notes |
|---|---|---|---|---|---|
| **Black** | `WF-C510/B` | `BLACK` | `0x01` | `#545454` (deep charcoal matte `#2c2e30` in render) | Smooth matte polymer, smoke-gray tips |
| **White** | `WF-C510/W` | `WHITE` | `0x02` | `#d5dbdc` | Smooth matte cool off-white, frosted white tips |
| **Blue** | `WF-C510/L` | `BLUE` | `0x05` | `#9ac0ca` | Smooth matte pastel powder/ice blue, frosted white tips |
| **Yellow** ("Butter Yellow") | `WF-C510/Y` | `YELLOW` | `0x07` | `#d9da92` | Smooth matte pastel butter-yellow, frosted white tips |

## 2. Protocol version and transport

| Question | Answer | Confidence | Source |
|---|---|---|---|
| v1 or v2 | **MDR v2** (table 1 `0x0c` / table 2 `0x0e` framing, same family as WF-C700N / WF-C710N) | High | GB (Sony v2 handler), V |
| Protocol version (`00 00`) | 8-byte reply `01 00 v3 v2 v1 v0 00 00` (exact `v` unrecorded; simulator reuses `0x03003018`) | Low / guess | V 1.1 |
| RFCOMM UUID (MDR v2) | `956c7b26-d49a-4ba8-b03f-b17d393cb6e2` | High | Standard MDR v2 UUID |
| Bluetooth / codecs | **Bluetooth 5.3** (Power Class 1), **SBC, AAC** only (NO LDAC, **NO LE Audio / LC3**) | High | HG (`TP1001614209.html`) |
| Compatible BT profiles | A2DP, AVRCP, HFP, HSP | High | HG |

## 3. Facts that decide variants

| Feature | Detail | Confidence | Source |
|---|---|---|---|
| **ANC (Noise Canceling)** | **NO ANC.** Hardware lacks noise-canceling feed-forward/feedback path | High | HG, GB, Sony specs |
| **Ambient Sound Mode** | **Yes** — Off / Ambient Sound ON (level 1–20) + **Voice focus** toggle | High | HG (`TP1001610326.html`), GB |
| 5-band EQ + Clear Bass | Yes (presets + custom bands, 21 steps, `0x0a` flat) | High | GB, HG |
| **DSEE tier** | **Plain `DSEE`** (`0x01`, NOT DSEE Extreme / `0x02`) | High | HG (`DSEE™`), GB |
| LDAC / Sound Quality mode | **No** (SBC/AAC only; no LE Audio) | High | HG |
| Multipoint | **Yes** (2 devices simultaneously, native out of the box) | High | HG (`TP1001617586.html`) |
| Speak-to-Chat | **No** | High | Sony specs / HG |
| Wearing Detection (IR sensor) | **No** (manual physical button controls only; no auto-pause on removal) | High | HG |
| Quick Access / Spotify Tap | **Yes** (Spotify Tap, Endel, Amazon Music; Service Link noted in HG battery disclaimers) | High | HG (`TP1001612417.html`), Sony UK product page |
| Physical Buttons | Customizable per side via Sound Connect (`0xf3`); **2 charging pins per bud** | High | HG (`TP1001617340.html`), GB |
| Adaptive Sound Control | App-side optional (check `0x70` on real unit) | Low / guess | Confirm on hardware |
| Qi wireless charging | **No** (USB-C wired only) | High | HG |

Button defaults (HG `TP1001617340.html`):

| Gesture | Left | Right |
|---|---|---|
| Press once | Toggle Ambient Sound Mode ON / OFF | Play / pause music |
| Press twice | Answer / end / cancel call | Next track / Answer / end / cancel call |
| Press 3 times | — | Previous track (or start of current track) |
| Press 4+ times | Decrease volume | Increase volume |
| Press and hold | Power on / reject call | Power on / reject call / Voice assistant (Google / Siri) |

## 4. Reconstructed support-function summary

| Table / FT | Name (SC / V) | Confidence | Notes |
|---|---|---|---|
| T1 `0x11`, `0x12`, `0x13` | `CONNECTION_STATUS`, `CODEC_INDICATOR` (SBC/AAC), `UPSCALING_INDICATOR` (`01` DSEE) | High | Confirmed by HG + GB |
| T1 `0x23` | `POWER_OFF` | High | GB confirms power off from phone |
| T1 `0x29`, `0x2a` | `LR_BATTERY_LEVEL_WITH_THRESHOLD`, `CRADLE_BATTERY_LEVEL_WITH_THRESHOLD` | High | GB confirms L/R/case battery |
| T1 `0x50` | `PRESET_EQ` | High | 5-band + Clear Bass |
| T1 `0x6b` / Ambient-only | Ambient Sound Mode (Off / Ambient + level + Voice Focus, **NO NC mode**) | Medium | Confirm exact NC/ASM type (`0x6b` with NC disabled or dedicated ASM-only FT) on real unit |
| T1 `0xa1` | `PLAYBACK_CONTROLLER_WITH_CALL_VOLUME_ADJUSTMENT` | High | Play/pause/skip/volume |
| T1 `0xb2` + `0xfd` | `GATT_CONNECTABLE` + `QUICK_ACCESS` | Medium-high | HG mentions Service Link; Spotify Tap marketed |
| T1 `0xd1` | `GENERAL_SETTING_1` (`MULTIPOINT_SETTING`) | Medium | Multipoint built in |
| T1 `0xe2` | `UPSCALING_AUTO_OFF` (cap `0x01` plain **DSEE**) | High | HG + GB |
| T1 `0xf3` | `ASSIGNABLE_SETTING` (buttons) | High | HG + GB button modes |
| T1 `0xf9` | `RESET_SETTINGS` | Medium | App settings reset |
| T2 `0x32` | `PAIRING_DEVICE_MANAGEMENT_WITH_CLASS_OF_DEVICE` | Medium | Needed for Multipoint |
| T2 `0x42` / `0x41` | Voice guidance language / on-off (HG confirms voice guidance) | Medium | Verify volume support |

**Explicitly absent:** `0x25` (wearing auto power off), `0x40`/`0x42`/`0xe7` (LE Audio), `0xf1` (wearing pause), `0xf2`/`0xfc` (Speak-to-Chat), `0xf6` (tip fit test), `0xff` (head gestures).

## 5. Battery ratings, pairing, reset, firmware

| Item | Value | Source |
|---|---|---|
| Earbuds, **Ambient Sound ON / OFF** (AAC) | Max **8.0 h / 11.0 h** (SBC: 7 h / 9 h) | HG `TP1001612417.html` |
| Total with charging case | Max **16 h** (ASM ON) / **22 h** (ASM OFF) | Sony official specs |
| Case charges for `EarbudModel` | **1.0** (`(22 − 11) / 11 = (16 − 8) / 8 = 1.000`) | Computed |
| Continuous call time | Max **5.0 h** (ASM ON or OFF) | HG |
| Quick charge | 5 min → ~60 min playback | HG |
| Charge time | Earbuds ~1.5 h; case ~3 h; **USB-C only** | HG `TP1001614209.html` |
| Pairing (first time) | Remove both earbuds from case → auto-enters pairing mode | HG `TP1001611704.html` |
| Pairing (manual, 2nd+ device) | Put both earbuds in the **open** charging case, hold the **rear pairing button ~5 s+** until indicator flashes **blue twice** repeatedly (up to 8 paired devices) | HG `TP1001611704.html` |
| Reset (keeps pairings) | Both earbuds in **open** case, hold rear button **~20 s+**; orange flashes ~5 s at 15 s mark, keep holding until light turns off | HG `TP1001614211.html` |
| Initialize (factory reset) | Both earbuds in **open** case, hold rear button **~15 s+**, **release within 5 s** once orange starts flashing; green flashes 4 times | HG `TP1001614210.html` |
| Latest firmware noted | `1.1.5` (Dec 16, 2026: Bluetooth security patch) | Sony support |

## 6. Open points to settle on a real WF-C510 capture
1. Capture `00 00`, `04 01..03`, and `06 00` on both tables to confirm exact `ModelSeries` byte, `ModelColor` bytes for Blue/Yellow, and T1/T2 function lists.
2. Confirm exact Ambient-only NC/ASM function type byte and whether Adaptive Sound Control (`0x70`) is advertised.
3. Confirm whether DSEE uses `0xe2` (`e6 01`) or `0xed` (`e2 0b`), and `MULTIPOINT_SETTING` slot (`d1` vs `d2`).
4. Confirm exact button preset bytes returned by `f1 03`.
