# WF-C700N (YY2968) profile (reconstructed)

What the Sony WF-C700N (`WF-C700N` / factory code `YY2968`) announces and answers, for adding it to SunPods and simulating it in a `WfC700nProfile`. This file combines **Sony official Help Guide facts**, **official Sony firmware notes**, **Gadgetbridge v0.82+ support documentation** (PR #4168), and **reconstructed MDR v2 layouts** from `docs/protocol/variants.md` and `c710n_profile.md`. No physical WF-C700N btsnoop capture is in this repo yet, so wire-level support-function lists below must be confirmed against a real unit.

Evidence used:

| Code | Source | What it gives |
|---|---|---|
| HG | Sony WF-C700N Help Guide, https://helpguide.sony.net/mdr/2968/v1/en/ | Parts, specs (BT 5.2, SBC/AAC, 4.6 g / 31 g), button defaults, ANC + Ambient Sound Mode (Voice focus), multipoint, pairing/reset/initialize, operating times |
| GB | Gadgetbridge docs (`gadgetbridge.org`, v0.82.0, PR #4168) | Verified supported feature set: L/R/case battery, EQ presets + custom bands, DSEE upsampling, power off, Ambient Sound Control (Off / NC / Ambient with level & Voice Focus), button modes + Ambient Sound button mode |
| FW | Sony official firmware notes (fw `2.0.7`, Feb 2026) | Latest firmware version, multipoint addition, volume adjustment, security updates |
| V | `docs/protocol/variants.md` | MDR v2 byte-level message layouts |
| LS | `docs/protocol/linkbuds_s_profile.md` | Verified Sound Connect 13.2.1 `ModelColor` byte enum |

Confidence: **High** = official Sony Help Guide / firmware notes / Gadgetbridge verified feature. **Medium** = inferred cleanly from MDR v2 layouts & sibling C710N/LinkBuds S profiles. **Low / guess** = reconstructed placeholder awaiting a real btsnoop capture.

## 1. Identity, Bluetooth names, and colorways

### 1.1 Model identity and names

| Item | Value | Confidence | Source |
|---|---|---|---|
| Commercial name / Classic BT name | `WF-C700N` | High | HG (`[WF-C700N]` in pairing guide) |
| LE Audio advertising name | **None** (no LE Audio / LC3 support) | High | HG, Sony specs |
| Model code / SKU base | `WF-C700N` | High | HG |
| Regulatory / factory code | `YY2968` | High | HG URL (`mdr/2968/v1/en/`), FCC |
| SunPods Classic match regex | `WF[- ]?C700N` (case-insensitive) | High | Unique match |
| `ModelSeries` (`RET_DEVICE_INFO 03` byte 2) | `0x50` (`WF_C` series guess) / unrecorded | Low / guess | Confirm against real unit |

### 1.2 Official colorways and `ModelColor` bytes

`ModelColor` byte codes come from Sound Connect 13.2.1 (`com.sony.songpal.util.modelinfo.ModelColor`, verified in `linkbuds_s_profile.md`). Hex swatches are **alpha-masked studio medians** sampled from official Sony assets (`modeling/wf_c700n/references/studio/`).

| Official colorway | Retail SKU suffix | `ModelColor` enum | Color byte | Studio body hex (lit median) | Notes |
|---|---|---|---|---|---|
| **Black** | `WF-C700N/B` | `BLACK` | `0x01` | `#434748` | Matte charcoal, black ANC mesh, smoke-gray tips |
| **White** | `WF-C700N/W` | `WHITE` | `0x02` | `#cdcecc` | Matte cool off-white, silver-gray ANC mesh, frosted white tips |
| **Lavender** | `WF-C700N/V` | `VIOLET` | `0x0e` | `#9eaccd` | Soft periwinkle-lavender matte, purple-translucent tips |
| **Sage Green** | `WF-C700N/G` | `GREEN` | `0x08` | `#b0cab0` | Pastel mint-sage with faint micro-speckles, sage-tinted tips (UK/global SKU) |

## 2. Protocol version and transport

| Question | Answer | Confidence | Source |
|---|---|---|---|
| v1 or v2 | **MDR v2** (table 1 `0x0c` / table 2 `0x0e` framing, direct predecessor of WF-C710N) | High | GB (Sony v2 handler), Sony Device Center, V |
| Protocol version (`00 00`) | 8-byte reply `01 00 v3 v2 v1 v0 00 00` (exact `v` unrecorded; simulator reuses `0x03003018`) | Low / guess | V 1.1 |
| RFCOMM UUID (MDR v2) | `956c7b26-d49a-4ba8-b03f-b17d393cb6e2` | High | Standard MDR v2 UUID |
| Bluetooth / codecs | **Bluetooth 5.2** (Power Class 1), **SBC, AAC** only (NO LDAC, **NO LE Audio / LC3**) | High | HG (`TP1000783926.html`) |
| Compatible BT profiles | A2DP, AVRCP, HFP, HSP | High | HG |

## 3. Facts that decide variants

| Feature | Detail | Confidence | Source |
|---|---|---|---|
| **ANC + Ambient + Focus on Voice** | **Yes** — Noise Canceling ON, Ambient Sound Mode ON (level 1–20 + **Voice focus**), Off. Physical button cycles user-selected 2- or 3-state combination | High | HG (`TP1000779995.html`), GB |
| Adaptive Sound Control | **Yes** (app-side activity detection driving `0x70`) | High | Sony specs / TechPowerUp |
| 5-band EQ + Clear Bass | Yes (presets + custom bands, 21 steps, `0x0a` flat) | High | GB, HG |
| **DSEE tier** | **Plain `DSEE`** (`0x01`, NOT DSEE Extreme / `0x02`) | High | HG (`DSEE™`), GB |
| LDAC / Sound Quality mode | **No** (SBC/AAC only; no LE Audio) | High | HG |
| Multipoint | **Yes** (2 devices simultaneously; added via fw update, toggleable in app) | High | HG (`TP1001106282.html`), FW |
| Speak-to-Chat | **No** | High | Sony specs |
| Wearing Detection (IR sensor) | **No** (no auto-pause on removal; manual physical click buttons) | High | Sony specs / TechRadar |
| Quick Access / Spotify Tap | **Yes** (Spotify Tap, Endel) | High | Sony specs |
| Physical Buttons | Customizable per side via Sound Connect (`0xf3`), incl. NC/ASM cycle mode; **3 charging pins per bud** | High | HG (`TP1000941040.html`), GB |
| Qi wireless charging | **No** (USB-C wired only) | High | HG |

Button defaults (HG `TP1000941040.html`):

| Gesture | Left | Right |
|---|---|---|
| Press once | Switch Noise Canceling / Ambient Sound Mode | Play / pause music |
| Press twice | Answer / end / cancel call | Next track / Answer / end / cancel call |
| Press 3 times | — | Previous track (or start of current track) |
| Press 4+ times | Decrease volume | Increase volume |
| Press and hold | Power on / reject call | Power on / reject call / Voice assistant (Google / Siri) |

## 4. Reconstructed support-function summary

| Table / FT | Name (SC / V) | Confidence | Notes |
|---|---|---|---|
| T1 `0x11`, `0x12`, `0x13` | `CONNECTION_STATUS`, `CODEC_INDICATOR` (SBC/AAC), `UPSCALING_INDICATOR` (`01` DSEE) | High | HG + GB |
| T1 `0x23` | `POWER_OFF` | High | GB confirms power off from phone |
| T1 `0x29`, `0x2a` | `LR_BATTERY_LEVEL_WITH_THRESHOLD`, `CRADLE_BATTERY_LEVEL_WITH_THRESHOLD` | High | GB confirms L/R/case battery |
| T1 `0x50` | `PRESET_EQ` | High | 5-band + Clear Bass |
| T1 `0x6b` | `MODE_NC_ASM_NC_DUAL_ASM_LEVEL` (type `0x17`) | High | NC / Ambient (1–20 + Voice focus) / Off — matches WF-C710N |
| T1 `0x70` | `AUTO_NCASM` | Medium-high | Adaptive Sound Control |
| T1 `0xa1` | `PLAYBACK_CONTROLLER_WITH_CALL_VOLUME_ADJUSTMENT` | High | Play/pause/skip/volume |
| T1 `0xb2` + `0xfd` | `GATT_CONNECTABLE` + `QUICK_ACCESS` | Medium | Spotify Tap / Endel |
| T1 `0xd1` | `GENERAL_SETTING_1` (`MULTIPOINT_SETTING`) | Medium | Multipoint added in 2023 fw |
| T1 `0xe2` | `UPSCALING_AUTO_OFF` (cap `0x01` plain **DSEE**) | High | HG + GB |
| T1 `0xf3` | `ASSIGNABLE_SETTING` (buttons + NC/ASM cycle `fa 03`) | High | HG + GB |
| T1 `0xf9` | `RESET_SETTINGS` | Medium | App settings reset |
| T2 `0x32` | `PAIRING_DEVICE_MANAGEMENT_WITH_CLASS_OF_DEVICE` | Medium | Needed for Multipoint |
| T2 `0x42` / `0x41` | Voice guidance language / on-off (HG notes voice guidance language persists on init) | Medium | Verify volume support |

**Explicitly absent:** `0x25` (wearing auto power off), `0x40`/`0x42`/`0xe7` (LE Audio), `0xf1` (wearing pause), `0xf2`/`0xfc` (Speak-to-Chat), `0xf6` (tip fit test), `0xff` (head gestures).

## 5. Battery ratings, pairing, reset, firmware

| Item | Value | Source |
|---|---|---|
| Earbuds, **NC or ASM ON / OFF** (AAC) | Max **7.5 h / 10.0 h** (SBC: 7 h / 9 h) | HG `TP1000781965.html` |
| Total with charging case | Max **15 h** (NC ON) / **20 h** (NC OFF) | Sony official specs |
| Case charges for `EarbudModel` | **1.0** (`(15 − 7.5) / 7.5 = (20 − 10) / 10 = 1.000`) | Computed |
| Continuous call time | Max **5.0 h** (NC/ASM ON or OFF) | HG |
| Quick charge | 10 min → ~60 min playback | HG |
| Charge time | Earbuds ~1.5 h; case ~3 h; **USB-C only** | HG `TP1000783926.html` |
| Pairing (first time) | Remove both earbuds from case → auto-enters pairing mode | HG `TP1000781425.html` |
| Pairing (manual, 2nd+ device) | Put both earbuds in the **open** charging case, hold the **rear pairing button ~5 s+** until indicator flashes **blue twice** repeatedly (up to 8 paired devices) | HG `TP1000781425.html` |
| Reset (keeps pairings) | **ONE earbud at a time** in the **open** case, hold rear button **~20 s+** until orange flashes ~5 s and turns off; repeat for the other unit | HG `TP1000783924.html` |
| Initialize (factory reset) | Both earbuds in **open** case, hold rear button **~15 s+**, **release within 5 s** once orange starts flashing; green flashes 4 times | HG `TP1000783925.html` |
| Latest firmware noted | `2.0.7` (Feb 5, 2026: system security patch) | Sony support |

## 6. Open points to settle on a real WF-C700N capture
1. Capture `00 00`, `04 01..03`, and `06 00` on both tables to confirm exact `ModelSeries`, `ModelColor` bytes for Lavender (`0x0e`?) / Sage Green (`0x08`?), and T1/T2 function lists.
2. Confirm NC/ASM type (`0x6b` / `0x17` vs `0x68` / `0x15`) and Wind Noise Reduction toggle presence (likely hardware grille only).
3. Confirm DSEE (`0xe2` vs `0xed`), `MULTIPOINT_SETTING` slot (`d1` vs `d2`), and button preset bytes (`f1 03`).
