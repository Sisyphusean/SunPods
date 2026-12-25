# Building and how SunPods works

## Build

JDK 17 and Android SDK 35:

```sh
./gradlew test assembleDebug
```

Debug builds include an adb hook for protocol work (`DebugCommandReceiver`, reachable only from
`adb shell`). Release builds don't.

## Releasing

### Stable releases (`com.peyi.sonypodsbattery`)

1. Bump `versionCode` and `versionName` (without `-beta`) in `app/build.gradle.kts`.
2. Add the changes to `CHANGELOG.md`.
3. Verify the APK on a phone first, then push tag `v<version>` or run `.github/workflows/release.yml` manually (`workflow_dispatch`).

`.github/workflows/release.yml` runs tests, builds and signs the release APK and optional Notifications helper APK, and publishes the GitHub release as **Latest**. Every release is signed with the same key (see `SECURITY.md` for its fingerprint), because Android only installs an update signed like the app already installed.

### Beta pre-releases (`com.peyi.sonypodsbattery.beta`)

1. Work on the `beta` branch (keeping `main` on the latest stable version).
2. Bump `versionCode` and set `versionName` with a `-beta` suffix (for example `3.8.0-beta.1`) in `app/build.gradle.kts`.
3. Add the matching `## <version>` section to `CHANGELOG.md`.
4. Push to `beta` (or push tag `v*-beta*` / run `.github/workflows/beta.yml` manually).

`.github/workflows/beta.yml` checks if `v<version>` is new, builds `:app:assembleBeta` (signed with the same release key so side-by-side install and the Notifications helper work cleanly), attaches `SunPods-Beta-v<version>.apk` and `SunPods-Notifications-v<version>.apk`, and publishes a GitHub **Pre-release** (`make_latest: false`) without affecting stable users. When ready for stable, merge `beta` into `main`, remove the `-beta` suffix, and run the stable release workflow.

## Protocol

SunPods uses Sony's MDR v2 framing, over RFCOMM on Classic and over a GATT service on LE Audio. Command and value codes were checked against the command tables in Sony Sound Connect and against Gadgetbridge (AGPL-3.0-or-later) and SonyBridge (MIT). No code from any of them is included.

| Feature | GET / SET | Inquired type |
|---|---|---|
| Battery L/R, case | 0x22 | 0x09, 0x0a |
| Noise / ambient | 0x66 / 0x68 | 0x17 |
| Equaliser | 0x56 / 0x58 | 0x00 |
| DSEE, connection priority | 0xe6 / 0xe8 | 0x01, 0x00 |
| Pause when removed, touch, Speak-to-Chat | 0xf6 / 0xf8 | 0x01, 0x03, 0x0c |
| Touch options per earbud | 0xf0 | 0x03 |
| Speak-to-Chat settings, noise cycle | 0xfa / 0xfc | 0x0c, 0x03 |
| Auto power off | 0x26 / 0x28 | 0x05 |
| Classic / LE Audio | 0x46 / 0x48 | 0x0c |
| Model, firmware | 0x04 | 0x01, 0x02 |
| Codec | 0x12 | 0x02 |

Changes that make the earbuds reconnect are confirmed with an alert (0x99 / 0x98). Some firmware holds the change without sending the alert, so SunPods confirms it anyway and reads the result back.

