# LinkBuds (WF-L900 / YY2953) profile (reconstructed)

What the original open-ring Sony LinkBuds (`WF-L900` / factory code `YY2953`) announce and answer, for adding them to SunPods and simulating them in a `WfL900Profile`. This file combines **Sony official Help Guide facts**, **official Sony firmware notes**, **Gadgetbridge "Highly supported" docs**, and **reconstructed MDR v2 layouts** from `docs/protocol/variants.md` and `linkbuds_s_profile.md`. No physical WF-L900 btsnoop capture is in this repo yet, so wire-level support-function lists below must be confirmed against a real unit.

Evidence used:

| Code | Source | What it gives |
|---|---|---|
| HG | Sony LinkBuds Help Guide, https://helpguide.sony.net/mdr/linkbuds/v1/en/ | Parts, specs (BT 5.2, SBC/AAC, 4.1 g / 34 g), Wide Area Tap, Speak-to-Chat, multipoint, pairing/reset/initialize, operating times |
| GB | Gadgetbridge docs (`gadgetbridge.org`, "Highly supported") | Verified no-vendor-app pairing, L/R/case battery, custom EQ, Ambient Sound Control (hardware note: open-ring has no ANC), audio upsampling, button modes, power off from phone (missing: spatial sound optimization & factory reset) |
| FW | Sony official firmware notes (fw `4.2.1`, Oct 2025) | Latest firmware version, multipoint, Amazon Music Quick Access, Head Tracking, security updates |
| V | `docs/protocol/variants.md` | MDR v2 byte-level message layouts |
| LS | `docs/protocol/linkbuds_s_profile.md` | Verified Sound Connect 13.2.1 `ModelColor` byte enum, `ModelSeries.LINK_BUDS` (`0x60`), and `KnownDeviceNames` |

Confidence: **High** = official Sony Help Guide / firmware notes / Gadgetbridge verified feature. **Medium** = inferred cleanly from MDR v2 layouts & sibling `linkbuds_s_profile.md`. **Low / guess** = reconstructed placeholder awaiting a real btsnoop capture.

## 1. Identity, Bluetooth names, and colorways

### 1.1 Model identity and names

| Item | Value | Confidence | Source |
|---|---|---|---|
| Commercial name / Classic BT name | `LinkBuds` | High | HG (`[LinkBuds]` in pairing guide) |
| LE Audio advertising name | **None** (classic BT 5.2 SBC/AAC only; no LE Audio / LC3) | High | HG, Sony firmware notes |
| Model code / SKU base | `WF-L900` | High | HG / Sony specs |
| Regulatory / factory code | `YY2953` | High | FCC `AK8YY2953`, visually verified printed on inner ring in `studio/gray_10_98687.webp` |
| SunPods Classic match regex | `(?<!LE_)LinkBuds(?! (?:S|Open|Fit|Speaker|UC|Clip))` (case-insensitive) | High | Avoids colliding with `LinkBuds S`, `Open`, `Fit`, `Clip`, `Speaker`, `UC` |
| `ModelSeries` (`RET_DEVICE_INFO 03` byte 2) | `0x60` (`LINK_BUDS`) | Medium | Same enum family as `linkbuds_s_profile.md` |

### 1.2 Official colorways and `ModelColor` bytes

`ModelColor` byte codes come from Sound Connect 13.2.1 (`com.sony.songpal.util.modelinfo.ModelColor`, verified in `linkbuds_s_profile.md`). Hex swatches are **alpha-masked studio medians** sampled from official 1200×1050 Sony photos (`modeling/wf_l900/references/studio/`).

| Official colorway | Retail SKU suffix | `ModelColor` enum | Color byte | Studio body hex (lit median) | Notes |
|---|---|---|---|---|---|
| **Gray** (Dark Gray / Charcoal) | `WF-L900/H` | `GRAY` | `0x09` | `#4b4b4b` | Heavily speckled matte recycled resin, gunmetal inner ring bezel, red `R` mark |
| **White** | `WF-L900/W` | `WHITE` | `0x02` | `#cfd0cd` | Heavily speckled matte off-white recycled resin, silver inner ring bezel |

## 2. Protocol version and transport

| Question | Answer | Confidence | Source |
|---|---|---|---|
| v1 or v2 | **MDR v2** (table 1 `0x0c` / table 2 `0x0e` framing; same generation as LinkBuds S) | High | GB, LS |
| Protocol version (`00 00`) | 8-byte reply `01 00 v3 v2 v1 v0 00 00` (exact `v` unrecorded; simulator reuses `0x03003018`) | Low / guess | V 1.1 |
| RFCOMM UUID (MDR v2) | `956c7b26-d49a-4ba8-b03f-b17d393cb6e2` | High | Standard MDR v2 UUID |
| Bluetooth / codecs | **Bluetooth 5.2** (Power Class 1), **SBC, AAC** only (NO LDAC, **NO LE Audio / LC3**) | High | HG (`TP1000449913.html`) |
| Compatible BT profiles | A2DP, AVRCP, HFP, HSP | High | HG |

## 3. Facts that decide variants

| Feature | Detail | Confidence | Source |
|---|---|---|---|
| **ANC / Ambient Sound Mode** | **NO ANC** (open-ring 12 mm donut driver provides permanent physical transparency; no NC/ASM toggle needed) | High | HG, Sony specs |
| **Adaptive Volume Control** | **Yes** — automatically raises/lowers playback volume based on ambient noise | High | HG (`TP1000447703.html`), Sony specs |
| 5-band EQ + Clear Bass | Yes (presets + custom bands, 21 steps, `0x0a` flat) | High | GB, Sony specs |
| **DSEE tier** | **Plain `DSEE`** (`0x01`, Integrated Processor V1 — NOT DSEE Extreme / `0x02`) | High | HG (`DSEE™`), Sony specs |
| LDAC / Sound Quality mode | **No** (SBC/AAC only; no LE Audio) | High | HG |
| Multipoint | **Yes** (2 devices simultaneously; added via fw update, toggleable in app) | High | HG (`TP1000941135.html`), FW |
| **Speak-to-Chat** | **Yes** (off by default, 15 s default timeout, configurable sensitivity) | High | HG (`TP1000449928.html`) |
| **Wide Area Tap** | **Yes** (accelerometer detects taps on tragus/cheek in front of ear; toggleable in app) | High | HG (`TP1000456614.html`) |
| **Wearing Detection** | **Yes** (IR proximity sensor inside each housing; auto-pause/play + auto power off) | High | HG, visually verified `gray_10_98687.webp` |
| Quick Access | **Yes** (Spotify Tap, Endel, Amazon Music; Service Link noted in HG) | High | HG, FW |
| Spatial Audio / Head Tracking | 360 Reality Audio + Head Tracking (added via fw update) | High | Sony specs, FW |
| Qi wireless charging | **No** (USB-C wired only) | High | HG |

Wide Area Tap defaults (HG `TP1000456614.html`):

| Gesture | Left | Right |
|---|---|---|
| Tap twice (~0.2 s gap) | Play / pause / Answer or end call | Play / pause / Answer or end call |
| Tap 3 times | Next track / Reject or transfer call | Next track / Reject or transfer call |
| Tap 5+ times | Decrease volume | Increase volume |

## 4. Reconstructed support-function summary

| Table / FT | Name (SC / V) | Confidence | Notes |
|---|---|---|---|
| T1 `0x11`, `0x12`, `0x13` | `CONNECTION_STATUS`, `CODEC_INDICATOR` (SBC/AAC), `UPSCALING_INDICATOR` (`01` DSEE) | High | HG + GB |
| T1 `0x23` | `POWER_OFF` | High | GB confirms power off from phone |
| T1 `0x25` | `AUTO_POWER_OFF_WITH_WEARING_DETECTION` | High | IR wearing sensor present |
| T1 `0x29`, `0x2a` | `LR_BATTERY_LEVEL_WITH_THRESHOLD`, `CRADLE_BATTERY_LEVEL_WITH_THRESHOLD` | High | GB confirms L/R/case battery |
| T1 `0x50` | `PRESET_EQ` | High | 5-band + Clear Bass |
| T1 `0xa1` | `PLAYBACK_CONTROLLER_WITH_CALL_VOLUME_ADJUSTMENT` | High | Play/pause/skip/volume |
| T1 `0xb2` + `0xfd` | `GATT_CONNECTABLE` + `QUICK_ACCESS` | High | HG mentions Service Link; Spotify Tap / Amazon Music |
| T1 `0xd1` | `GENERAL_SETTING_1` (`MULTIPOINT_SETTING`) | Medium | Multipoint added via fw update |
| T1 `0xe2` | `UPSCALING_AUTO_OFF` (cap `0x01` plain **DSEE**) | High | HG + GB |
| T1 `0xf1` | `PLAYBACK_CONTROL_BY_WEARING_REMOVING` | High | IR sensor pause/resume |
| T1 `0xf2` / `0xfc` | `SMART_TALKING_MODE` (Speak-to-Chat) | High | HG `TP1000449928.html`; verify type `02` vs `0c` on real unit |
| T1 `0xf3` | `ASSIGNABLE_SETTING` (tap controls / Wide Area Tap) | High | HG + GB |
| T1 `0xf4`, `0xf5` | `VOICE_ASSISTANT_SETTINGS`, `..._WAKE_WORD_ON_OFF` | Medium-high | HG notes voice launch |
| T1 `0xf9` | `RESET_SETTINGS` | Medium | App settings reset |
| T2 `0x32` | `PAIRING_DEVICE_MANAGEMENT_WITH_CLASS_OF_DEVICE` | Medium | Needed for Multipoint |
| T2 `0x42` / `0x41` | Voice guidance language / on-off | Medium | HG notes language resets on init |

**Explicitly absent:** ANC/NC mode (`0x6b` / `0x68` — open-ring design!), `0x40`/`0x42`/`0xe7` (LE Audio / LC3), `0xf6` (silicone tip fit test — open-ring uses fitting supporters, no sealed tips!).

## 5. Battery ratings, pairing, reset, firmware

| Item | Value | Source |
|---|---|---|
| Earbuds, continuous playback (AAC) | Max **5.5 h** (SBC: 5.0 h) | HG `TP1000447703.html` |
| Total with charging case | Max **17.5 h** (+12 h from case) | Sony official specs |
| Case charges for `EarbudModel` | **2.2** (`(17.5 − 5.5) / 5.5 = 2.182`) | Computed |
| Continuous call time | Max **2.5 h** (standby max 11 h) | HG |
| Quick charge | 10 min → ~90 min playback | HG |
| Charge time | Earbuds ~1.5 h; case ~3 h; **USB-C only** | HG `TP1000449913.html` |
| Pairing (first time) | Remove both earbuds from case → auto-enters pairing mode | HG `TP1000448414.html` |
| Pairing (manual, 2nd+ device) | Insert buds until they **click**, close lid once to lock, press **front lid-open button** to open lid, then hold **rear pairing button ~5 s** until indicator flashes **blue slowly twice** repeatedly (up to 8 devices) | HG `TP1000448414.html` |
| Reset (keeps pairings) | **ONE bud at a time**: click in, close lid, press lid-open button, hold rear button **~20 s** until orange flashes ~5 s and turns off; repeat for the other unit | HG `TP1000449911.html` |
| Initialize (factory reset) | Both buds clicked in, close lid, press lid-open button, hold rear button **~15 s**, **release within 5 s** once orange starts flashing; green flashes 4 times (also resets voice guidance language!) | HG `TP1000449912.html` |
| Latest firmware noted | `4.2.1` (Oct 21, 2025: system security patch) | Sony support |

## 6. Open points to settle on a real WF-L900 capture
1. Capture `00 00`, `04 01..03`, and `06 00` on both tables to confirm exact `ModelSeries` (`0x60`?), `ModelColor` bytes (`0x09` Gray / `0x02` White), and T1/T2 function lists.
2. Confirm Adaptive Volume Control FT code and Wide Area Tap toggle slot (`GENERAL_SETTING` vs `0xf3`).
3. Confirm Speak-to-Chat variant (`0xf2` type `02` vs `0xfc` type `0c`) and DSEE (`0xe2` vs `0xed`).
4. Confirm exact `MULTIPOINT_SETTING` slot (`d1` vs `d2`).
