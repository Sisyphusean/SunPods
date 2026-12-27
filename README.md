# SunPods

An unofficial, free, source-available companion app for the Sony WF-1000XM5, WF-1000XM6, WF-1000XM4, WF-C710N, WH-1000XM5, WH-1000XM6 and WH-1000XM4 on Android (plus 10 more Sony models in Beta).
Not made by or affiliated with Sony.

[![Build](https://github.com/Sisyphusean/SunPods/actions/workflows/android.yml/badge.svg)](https://github.com/Sisyphusean/SunPods/actions/workflows/android.yml)
[![Latest release](https://img.shields.io/github/v/release/Sisyphusean/SunPods)](https://github.com/Sisyphusean/SunPods/releases/latest)
[![License: MITNC-1.0](https://img.shields.io/badge/license-MITNC--1.0-blue.svg)](LICENSE)

<p align="center">
  <img src="docs/home.png" alt="Home: the earbuds, noise control and battery for each earbud and the case" width="240">
  &nbsp;
  <img src="docs/controls.png" alt="Controls: what each earbud's touch sensor does, with the gestures spelled out" width="240">
  &nbsp;
  <img src="docs/sound.png" alt="Sound: the equaliser with Sony's presets" width="240">
</p>

## Download

Get the stable APK from the [latest release](https://github.com/Sisyphusean/SunPods/releases/latest).
Android 10 or later.

Want to test upcoming Sony models early? Grab a **SunPods Beta** pre-release from [GitHub Releases](https://github.com/Sisyphusean/SunPods/releases). Beta builds install side by side as a separate app (`SunPods Beta`), leaving your regular SunPods app and data untouched. Beta versions are early test builds, so if anything misbehaves you can switch straight back to stable SunPods anytime.

Open SunPods, pick your device and follow the guided setup (it walks you through pairing or picks up an existing Bluetooth pairing). Have more than one Sony pair? Add extra devices from the Devices tab and switch anytime, or let SunPods follow whichever saved pair connects.
Close Sony Sound Connect while you use SunPods: Sony earbuds and headphones only talk to one control app at a time.

SunPods tells you when a new version is out, and updates install right over the existing app (no need to uninstall). To have updates installed for you, use
[Obtainium](https://obtainium.imranr.dev/): in Obtainium tap **Add App**, paste
`https://github.com/Sisyphusean/SunPods` and tap **Add**. On a phone with Obtainium installed, this
button does the same:

[<img src="https://raw.githubusercontent.com/ImranR98/Obtainium/main/assets/graphics/badge_obtainium.png" alt="Get it on Obtainium" height="50">](https://apps.obtainium.imranr.dev/redirect?r=obtainium://add/https://github.com/Sisyphusean/SunPods)

## What it does

- **Live 3D view**: your earbuds or headphones and carry case in their real colour, drag to spin
- **Battery** for each earbud and the case, or for headphones, in the app, a notification, home
  screen widgets and a Quick Settings tile, with an estimate of the listening time left
- **Noise control**: noise cancelling, ambient sound with level and focus on voice, or off
- **Equaliser**: Sony's presets, your own five-band curve and Clear Bass, or ten bands on the WF-1000XM6 and WH-1000XM6
- **LE Audio**: switch between Classic and LE Audio from the app on supported earbuds, for clearer calls
- **Touch controls, buttons and Quick Access shortcuts**: pick what each earbud or headphone button
  does, and map Double Tap and Triple Tap on supported models to hear battery or time, switch Noise
  Control, toggle Speak-to-Chat or Multipoint, ring a lost phone, or open any app
- **Your device's own settings**: Speak-to-Chat, pause when you take them off, DSEE / DSEE HX / DSEE Extreme,
  connection quality, voice guidance, automatic power off, plus **Now Playing** controls
- **Devices**: see, connect and switch between the devices yours remember
- **Safe Listening and Call mic test**: live listening level in dB with volume protection, plus a
  mic check to hear how calls sound
- **Automations**: Single Earbud ANC, call and walk rules, optional on-device **Spoken Notifications**
  (via a separate optional helper app so the main APK never asks for Notification Access), **battery
  health** over time, and where your device was **last seen**

Everything stays on your phone. The only thing SunPods does online is check GitHub for a
new version, and you can turn that off.

## Supported earbuds and headphones

| Model | Status | Notes |
| --- | --- | --- |
| **WF-1000XM5** | ✅ Works | Classic and LE Audio, firmware 6.1.0 tested |
| **WF-1000XM6** | ✅ Works | Earbuds, community tested on real hardware |
| **WF-C710N** | ✅ Works | Earbuds, community tested on real hardware |
| **WF-1000XM4** | ✅ Works | Earbuds, community tested on real hardware |
| **WH-1000XM5** | 🧪 Testing | Headphones. Built from Sony's own app and other projects' captures, tested on simulated headphones; needs a tester |
| **WH-1000XM6** | 🧪 Testing | Headphones. Built from other projects' captures and Sony's own app, tested on simulated headphones; needs a tester |
| **WH-1000XM4** | 🧪 Testing | Headphones on Sony's older protocol. Built from Sony's v1 command table and other projects' captures, tested on simulated headphones; needs a tester |
| **LinkBuds Clip** | 🧪 Beta | Open-ear clip-on earbuds with full 3D visuals. Available now in **SunPods Beta** (`3.8.0-beta.1`); needs a tester |
| **LinkBuds S** | 🧪 Beta | Earbuds with LE Audio and full 3D visuals. Available now in **SunPods Beta** (`3.8.0-beta.1`); needs a tester |
| **WH-1000XM4C** | 🧪 Beta | Headphones with full 3D visuals. Available now in **SunPods Beta** (`3.8.0-beta.1`); needs a tester |
| **WF-C510** | 🧪 Beta | Compact Ambient Sound earbuds with full 3D visuals. Available now in **SunPods Beta** (`3.8.0-beta.2`); needs a tester |
| **WF-C700N** | 🧪 Beta | Noise-cancelling earbuds with full 3D visuals. Available now in **SunPods Beta** (`3.8.0-beta.2`); needs a tester |
| **LinkBuds (WF-L900)** | 🧪 Beta | Open-ring earbuds with full 3D visuals. Available now in **SunPods Beta** (`3.8.0-beta.2`); needs a tester |
| **ULT WEAR (WH-ULT900N)** | 🧪 Beta | Over-ear ANC headphones with carry case and full 3D visuals. Available now in **SunPods Beta** (`3.8.0-beta.2`); needs a tester |
| **WH-CH720N** | 🧪 Beta | Lightweight over-ear ANC headphones with full 3D visuals. Available now in **SunPods Beta** (`3.8.0-beta.2`); needs a tester |
| **WH-H910N (h.ear on 3)** | 🧪 Beta | Two-tone over-ear ANC headphones (MDR v1) with full 3D visuals. Available now in **SunPods Beta** (`3.8.0-beta.2`); needs a tester |
| **WI-1000XM2** | 🧪 Beta | Neckband ANC earphones (MDR v1) with carry case and full 3D visuals. Available now in **SunPods Beta** (`3.8.0-beta.2`); needs a tester |
| LinkBuds Fit, LinkBuds Open | ⏳ Not yet | Rolling out in upcoming beta updates |
| Earbuds from other brands | ❌ Not supported | Sony only |

SunPods grows one model at a time. Sony's earbuds and headphones share most of their commands, but
each model has its own quirks, so a model is only marked as working once someone has tested it.
SunPods asks your device what it supports, the way Sony's app does, and shows only that. Send
Diagnostics (Device > Help and About) includes the device's replies, with nothing personal in them,
so a tester's report is enough to fix a model. Own one of the models above and want to help?
[Tell us](https://github.com/Sisyphusean/SunPods/issues/new?template=earbuds_request.yml).

## Switching between Classic and LE Audio

The switch means your phone has to pair with the earbuds again, which Android only lets apps do with
help. SunPods uses [Shizuku](https://shizuku.rikka.app/) for that, so it happens by itself. Without
Shizuku, SunPods doesn't switch and tells you why.

- LE Audio needs Android 13 or later and a phone that supports it. SunPods checks before switching.
- Shizuku stops when your phone restarts, and some phones close it in the background. Set Shizuku's
  battery use to **Unrestricted**.
- On LE Audio, Connect to Two Devices, the device list, Quick Access shortcuts and DSEE Extreme are
  off. Switch back to Classic to use them.

## Tips and troubleshooting

- **Xiaomi / MIUI / HyperOS widgets**: MIUI and HyperOS block widget pinning by default. Enable
  **Settings > Apps > SunPods > Other permissions > Home screen shortcuts**, or add the SunPods
  widget directly from your home screen's Widgets drawer.
- **Quick Access tap shortcuts**: Sony firmware binds Double Tap and Triple Tap shortcuts to
  whichever earbud is assigned to **Noise Control** (or the NC/AMB button on over-ear headphones),
  and only over Classic Bluetooth.
- **Spoken Notifications and Play Protect**: Notification Access is kept out of the main SunPods
  APK (and lives in an optional helper app) so Google Play Protect does not flag the main install.
- **Single-tap / hold volume remap on WF-1000XM5**: Sony locks single-tap and hold assignments
  inside earbud firmware, so only Sony's supported presets and Quick Access double/triple taps can
  be customised.

## More

- [Changelog](CHANGELOG.md)
- [Building, releasing and how it works](docs/development.md)
- [Security](SECURITY.md)

## Credits

The protocol work behind SunPods was checked against [Gadgetbridge](https://codeberg.org/Freeyourgadget/Gadgetbridge)
(AGPL-3.0-or-later) and SonyBridge (MIT); no code from either is included. LE Audio switching relies
on [Shizuku](https://github.com/RikkaApps/Shizuku). The earbud, headphone and case 3D models were built for this project.

Licensed under MIT + NO CLAUDE (MITNC-1.0); see [LICENSE](LICENSE). Sony, WF-1000XM5 and Sony's other product names are
trademarks of Sony Group Corporation, used here only to say what this software works with.
