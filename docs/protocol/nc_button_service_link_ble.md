# NC/AMB button Quick Access over Service Link (BLE)

What a double or triple press of the NC/AMB button sends to the phone, reverse engineered from
Sound Connect 13.2.1 (`classes5.dex`: `jp.co.sony.hes.autoplay.*`, `op0.*`, `mq0.*`, `iq0.*`,
`jq0.*`). Not yet checked against a real WH-1000XM6 capture.

## Short version

- The tap itself is **not an MDR message**. MDR only configures Quick Access (FT `0xfd`, type `0d`)
  and switches Service Link on (FT `0xb2`, type `10`).
- The tap goes over the BLE **Service Link / AutoPlay GATT service**.
- The phone receives one notification on the event characteristic:
  `12 <clientId 2> <qaServiceId 2>`.
- The event carries only the selected service ID, never the tap count. Double and triple are
  distinguishable only because the two slots were assigned different function bytes.

## GATT

| Item | UUID |
|---|---|
| Service | `F76ACB00-7CAB-495F-BB1A-E664598FD77F` |
| Command (write) | `F76ACB01-7CAB-495F-BB1A-E664598FD77F` |
| Response (notify) | `F76ACB02-7CAB-495F-BB1A-E664598FD77F` |
| Event (notify) | `F76ACB03-7CAB-495F-BB1A-E664598FD77F` |

The headphone is the GATT server; the phone app is the GATT client. `F76ACB02` notifications are
parsed as `jq0.*` (responses), `F76ACB03` notifications as `iq0.*` (events).

## Frames

Every frame starts with an opcode byte then the client ID (2 bytes). Sound Connect uses
`clientId = 00 7C` (`core/bluetoothle/m.java`). Incoming frames are accepted only when the client
ID matches the connected client or is `FF FF` (`op0/e.java`).

### The button event

| Byte | Value |
|---|---|
| 0 | `12` |
| 1..2 | client ID (Sound Connect: `00 7C`) |
| 3..4 | Quick Access service ID, e.g. `00 01` |

Example, Spotify on the tapped slot, Sound Connect as client: `12 00 7C 00 01`.

In the SDK callback this is `lq0.b.l(byte[] qaServiceId)`. Sound Connect's own handler for it is an
empty method (`BleConnectionManagerImpl.b.l`): it ignores the event because the partner app that
owns the service ID is expected to react to it.

### Service IDs

| ID | App | Source |
|---|---|---|
| `00 01` | Spotify | `partnerapps/n` |
| `00 02` | Endel | `partnerapps/c` |
| `00 03` | Amazon Music | `el0/a` |
| `00 06` | Kugou Music | `partnerapps/d` |
| `00 07` | QQ Music | `partnerapps/k` |
| `00 09` | NetEase Cloud Music | `partnerapps/h` |
| `00 0C` | YouTube Music | `partnerapps/o` |

The known IDs match the MDR Quick Access function byte as the second byte: `01` Spotify Tap,
`07` QQ Music. So `qaServiceId = 00 <QuickAccessFunction>` (inferred for the server-supplied
functions such as Amazon `03`); the ID is what the event sends, independent of the raw function
byte.

### Handshake / useful commands

Written to `F76ACB01`:

| Hex | Meaning |
|---|---|
| `14 <cid>` | connection established (first frame sent on connect) |
| `01 <cid>` | get capabilities |
| `09 <cid>` | get Quick Access state |
| `13 <cid> <targetId 2> <len> <data>` | custom playback command for a service ID |
| `04 <cid> <payload>` | app-linkage mediation command |
| `06 <cid>` | get overall headphone status |
| `20 <cid> <4 bytes>` | set current time |

Notable responses / events:

| Hex | Direction | Meaning |
|---|---|---|
| `12 <cid> <serviceId 2>` | headphone -> phone, event char | Quick Access service ID triggered (the NC/AMB double/triple tap) |
| `09 <cid> <count> <serviceId*count>` | response char | Quick Access state: connected service IDs (2 bytes each) |
| `03 <cid> <type>` | event char | interaction event (touch / head gesture positive or negative), not the NC button |
| `04 <cid> ...` | event char | app-linkage mediation command |

## MDR side

Service Link (FT `0xb2`, type `10`), `OnOffSettingValue` is inverted (`00` on, `01` off):

- read `b6 10` -> `b7 10 onoff`
- set `b8 10 00` (on), notify `b9 10 00`
- capability `b0 10` -> `b1 10 n f..`

Quick Access (FT `0xfd`, type `0d`):

- capability `f0 0d` -> `f1 0d key type n {action default m b1..bm}*n`
  (XM6 expected: key `01` NC_AMB_KEY, type `01` BUTTON)
- read `f6 0d` -> `f7 0d n b1..bn` (one function byte per tap slot)
- set `f8 0d n b1..bn` (values only, no key/type)
- notify `f9 0d n b1..bn`

Function bytes: `00` none, `01` Spotify Tap, `04` Tencent Xiaowei, `07` QQ Music; others come from
Sony's server list. LE Audio disables both Quick Access and Service Link.

## What this means for SunPods

- To receive the taps, SunPods needs a BLE GATT client connection to the headphone's Service Link
  service, alongside its existing RFCOMM MDR session, and must enable Service Link over MDR
  (`b8 10 00`).
- Two custom actions need two different function bytes on the two slots (e.g. `01` and `07`); the
  event tells which service fired. Assigning both slots the same function makes double and triple
  indistinguishable.
- Whether an app that is not Sound Connect can hold the BLE connection (or whether the headphone
  sends `12` to any connected client) still needs one capture on a real WH-1000XM6.

## Sound Connect 13.2.1 local decompile check (2026-12-24)

Checked the local `Sound Connect_com,sony,songpal,mdr_13,2,1.apks` in `Downloads` offline (no
network download): extracted `base.apk` / `classes5.dex` and decompiled with jadx. The
`%TEMP%\jadx-instance-*` directories were empty, but the apks package provided the full
`jp.co.sony.hes.autoplay.*` and obfuscated `op0`/`mq0`/`iq0`/`jq0` sources.

- `pp0/a.java` holds the four Service Link UUIDs (`F76ACB00`..`F76ACB03`).
- `op0/b.java` writes every command frame through `mq0` builders on `F76ACB01`. Outbound opcodes
  found: `01` get capabilities, `02` interaction mode, `04` app-linkage mediation
  (`04 <cid 2> <type> <command> ...`), `06` overall status, `08` speech detection, `09` get Quick
  Access state, `13` custom playback (`13 <cid 2> <targetId 2> <len> <data>`), `14` connection
  established (`14 <cid 2>`), `16` scenario fired, `19` speaker status, `1A` routine target
  address, `1B`/`1C` get/set alarm, `1D`/`1E` get/clear ringing alarm, `20` set time, `21` power
  off.
- `09 <cid 2>` response is parsed by `jq0/l.java` as `09 <cid 2> <count> <2-byte serviceId>*count`.
  `09 00 7C 00` therefore means the headphone currently reports zero connected Quick Access
  services. `QuickAccessHelper` reads this list as `connectedQaServices`; its own `0x04` writes are
  AutoPlay mediation payloads (`zi0/b.java`: type `01` AUTO_TRIGGER or `02` MEDIATION), not a
  service-ID registration frame.
- Sound Connect itself connects with client ID `00 7C` (`bluetoothle/m.java` `a()`); `m.b()`
  (`00 9A`) is only used as a source app ID in the NetEase Cloud Music playback command. Its
  connection-established handshake is `14 00 7C`. Partner app constants (`partnerapps/*`) map
  service IDs `00 01` Spotify, `00 02` Endel, `00 06` Kugou, `00 07` QQ Music, `00 09` NetEase,
  `00 0C` YouTube Music; their custom playback commands use the target service ID with opcode `13`.
- **No separate "register Quick Access service ID" opcode/payload was found** in Sound Connect or
  the partner-app code. The `14 <serviceId>` frames SunPods sends after `14 00 7C` are echoed by the
  headphone (`14 ff ff 00 <serviceId>`) but do not add those IDs to the `09` connected-service list.
  The headphone appears to populate that list from QA clients connected with their own client ID,
  not from Sound Connect's connection; this still needs hardware verification. No guessed opcode
  was added to `ServiceLinkBleClient`.

## BLE pairing dialog anti-spam

When Quick Access is assigned, `ServiceLinkBleClient` now checks the target bond state before
`connectGatt`: connected GATT devices and already-bonded LE addresses are probed first, and while
`BOND_BONDING` the probe timeout is extended from 10 s to 25 s so the OS pairing dialog is not killed
mid-pairing. A failure at notification/CCCD setup with GATT status `5`/`15`
(`INSUFFICIENT_AUTHENTICATION` / `INSUFFICIENT_ENCRYPTION`) or an unbonded timeout records a
per-Classic-MAC "needs BLE pairing" backoff. Automatic reconnect syncs skip probing until the device
is bonded, the Quick Access assignment changes, or the user explicitly retries (`retryNow`).

## Classic Bluetooth RFCOMM: Spotify Tap (`0x01`)

Verified against Spotify `9.2.10.3040` and Sound Connect `13.2.1` `service_spec_for_debug.json`:

- **UUID:** `9B26D8C0-A8ED-440B-95B0-C4714A518BCC` (Classic Bluetooth insecure RFCOMM via
  `createInsecureRfcommSocketToServiceRecord`).
- **Session behavior:** **send zero bytes**. Holding the RFCOMM socket open tells the earbuds that
  the Quick Access partner app is launched (eliminating the "Quick Access is not launched on the
  mobile device" prompt and avoiding any `LE_WF-1000XM5` BLE pairing popup).
- **Read buffer:** 257 bytes.
- **Incoming frame format:**
  - Byte `0`: `0x01`
  - Byte `1`: `payloadLen` (`1..127`)
  - Bytes `2 .. 2+payloadLen-1`: three NUL-terminated UTF-8/ASCII strings:
    `<clientId>\0<model>\0<brand>\0`
- **Known Sony client IDs:**
  - `3e3c91ea35fd41f8925d7bb68f07d3da` — Spotify Tap
  - `212b005bde914f2c97ab6f310c28ad98` — Sony Auto Play

## Classic Bluetooth RFCOMM: YouTube Music (`0x0C`)

Verified against `com.google.android.apps.youtube.music` `9.51.51`:

- **UUID:** `2573f2dd-a2f8-486c-8476-a63734909acb` (Classic Bluetooth secure RFCOMM via
  `createRfcommSocketToServiceRecord`; fallback to `createInsecureRfcommSocketToServiceRecord` only
  if secure socket creation or connect fails).
- **Session behavior:** **send zero bytes on connect**. Hold the socket open and read into a
  1024-byte buffer.
- **Incoming frame (earbud -> phone):** inspect `buf[0] & 0xff`:
  - `0x00` (`QUICKACCESS_INPUT`): write 4-byte ACK `80 00 01 00` (flush) and fire Quick Access tap
    for `0x000C`.
  - `0x01` (`AUTOPLAY_INPUT`): write 4-byte ACK `81 00 01 00` (flush); log only, do not fire Quick
    Access tap.
  - `0x02` (`AUTOPLAY_PLAYLIST_INPUT`): write 4-byte ACK `82 00 01 00` (flush); log only, do not
    fire Quick Access tap.
  - Any other opcode: log raw hex and ignore (send no ACK).

### `service_spec_for_debug.json` transport summary

| Function ID | Partner | `needGATTConnection` | Transport in SunPods |
|---|---|---|---|
| `0x01` | Spotify Tap | `false` | Classic insecure RFCOMM (`9B26D8C0-A8ED-440B-95B0-C4714A518BCC`) |
| `0x0C` | YouTube Music | `false` (RFCOMM verified) | Classic secure RFCOMM (`2573f2dd-a2f8-486c-8476-a63734909acb`, insecure fallback) |
| `0x07` / `0x03` / other | Fallback secondary slots | `true` (GATT Service Link) | BLE GATT (`F76ACB00`) with pairing backoff |

SunPods assigns `0x01` to the primary active Quick Access slot (Double Tap when assigned, otherwise
Triple Tap when only Triple Tap is assigned) and prefers `0x0C` for the secondary slot ahead of
GATT IDs (`0x07`, `0x03`, `0x06`, `0x04`, `0x02`). When Double=`0x01` and Triple=`0x0C`
(`f8 0d 02 01 0c`), `resolveServiceLinkTransports` leaves `gattServiceIds` empty so
`ServiceLinkManager` runs only the two RFCOMM listeners and never starts BLE `F76ACB00` scanning or
triggers `LE_WF-1000XM5` pairing popups.
