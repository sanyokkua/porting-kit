# Harry Potter and the Deathly Hallows, Part 1 (Xbox 360)

| | |
|---|---|
| Platform | Xbox 360, see [Xbox 360 notes](../platforms/xbox360.md) |
| Engine | EA Bright Light (not the engine of films 5 and 6): [ea-bright-light-hp7](../engines/ea-bright-light-hp7.md) |
| Region / edition | USA (En/Fr/De/Es/It), XGD2 |
| Built on | the kit's own Xbox 360 runtime (`shared/xbox360`, Metal) since 0.2.0; [before that](#the-old-port) on SpeedBreaker |
| Public repo | github.com/sanyokkua/hp7-dh-part1-x360-port |
| Status, 2026-12-27 | the first minutes of the story played; 17 later chapters started and watched; 60 at 2x; 0.2.0 released |

## Disc and XEX facts

- ISO: 242 files, 6,856,739,857 bytes, XGD2 (game partition at 0xFD90000). Extract with `extract-xiso -x <iso> -d <dir>` (options before the image
  name), then rename the folder to `files`.
- `default.xex`: 4,923,392 bytes, SHA-256 `6501874d...b335471e` (truncated), title **454108F9**, media 17BE1865, version 4, encrypted, **basic**
  compression. Compiler VS2010 (16.0.10224), XDK 2.0.11775.
- Image 0x82000000-0x825B0000, entry 0x82279740; `.rdata` 0x82000400-0x820A38AC, `.pdata` 0x820A3A00-0x820B5008, `.text` 0x820C0000-0x823B4244,
  `.data` 0x823C0000-0x82500138.
- Audio: `Deathly_Hallows.pck`, `DH1_Streamed.pck`, `DH1_<Language>.pck`. Kinect: `kinect.xex`, `kinect/` (not ported, but in the install manifest so
  the disc check covers the whole disc). PIRS packages: `AvatarAssetPack`, `database.xmplr`, `nuiidentity.bin.be`, `nxeart`.
- 174 imports. The later ones that this XDK needs (deferred calls, `MmMapIoSpace`, symbolic links) are in the runtime. `MmMapIoSpace` is used: it
  gives the physical window for XMA contexts.
- Install manifest: 240 files, 6,845,974,125 bytes (`$SystemUpdate` left out).
- CRT helpers: savegprlr 0x82355860, restgprlr 0x823558B0, savefpr 0x82355EE0, restfpr 0x82355F2C, savevmx 0x8235AD40/0x8235ADD4, restvmx
  0x8235AFD8/0x8235B06C.

## Places in the program (USA)

| What | Address |
|---|---|
| D3D `SetRenderState_PresentInterval` (device +13808) | `sub_82280BD0`; called once at device creation (`sub_820DE618`, 0x820DE7D4) with TWO |
| `SynchronizeToPresentationInterval` -> `sub_822853B0(device, 0)` | `sub_822857D8`. **The present hook point** |
| Swap (only `VdSwap` caller); game present | `sub_822857E0`; `sub_820DBE88` (0x820DBF9C) |
| Flip handler / vblank handler | `sub_82285158` / `sub_82285038` (via `VdSetGraphicsInterruptCallback` -> `sub_8228A938`) |
| Real-time clock / game clock; update; stopwatch | 0x824A9A10 (main loop `sub_8226F7F8`) / 0x824A9A60 (`sub_82268C50`); `sub_821504A8`; `sub_820FE538` (dt at +72 s, total ms +48) |
| VP6 player frame / movie stop | `sub_8225D190` (player `[0x823E7FCC]`; +496 open stream, +644 frames decoded) / `sub_8225CEC8` (`lr 8226BBF8` = natural end) |
| Fatal halt (loops `Sleep(1)`) | `sub_8226F758` |
| Out of memory | `sub_820FA1D0`; heap manager 0x82455DB0 (object at `+8+4*index`: +0xC size, +0x10 base, +0x14 used) |
| Heaps | 0 virtual (remainder), 1 the 288 MB physical arena, 5 64 MB, 9 Wwise's physical |
| Wwise init / worker / thread wrapper | `sub_822B4D38` (from `sub_8213F2D8`) / `sub_822C7DD0` / `sub_822C3138` |
| Wwise allocator: Malloc / Malign / Free; pool table; audio frame | `sub_8231C5C8` / `sub_8231C668` / `sub_8231C6F8`; `[0x824F655C]` (80 B per pool, TLSF at +64); `sub_822C1570` |
| Wwise random container info / bit-array accessors / pick | `sub_82318CC0` / `sub_82318A90`, `AC8`, `B00`, `B40`, `B90`, `BC8`, `C00` / `sub_822F5590` |
| Save loader | `sub_8215A1C0` |
| Region check | `sub_8226F378` / `sub_8226F4D0` |
| D3D `GetData`; light query ring (count +640, index +644, 20-byte entries) | `sub_82287550`; `sub_820E25B0` (reads via 0x820DCF70) |
| XInput pad read / SetState <- vibrator vtable 0x8207F7FC slot 0 | `sub_82278998` / `sub_822789A8` <- `sub_823510C8` <- `SetVibration` `sub_82350BE8` <- pattern player `sub_82350F48` |
| XAudio XMA: kick / read-back / clear / context array / `0x606` reader | `sub_8236D8B0` / `sub_8236D740` / `sub_8236CF18` / `sub_8236CEB8` / `sub_823AE370` |
| Render worker / scene pass | `sub_82144DA8` (main waits `sub_82144CC8`, 0x8226B138) / `sub_820C2010` |
| Start of every thread | 0x8227B2F8 |
| Dynamic vertex ring | three 1 MB buffers 0x0AC20780 / 0x0AE30880 / 0x0B040980, written by `sub_82355910` (memcpy) from render worker `g13` |
| Shadow cascades | 3 x 1024x1024 in one D24S8, resolved to a 3072x1024 `k_24_8` texture at 09B27000 (+0x20000 per cascade); EDRAM base 0x4C0, 1x, pitch 1040 |
| Lens-flare occlusion | 17 one-point draws a frame, reports at 0x076B3xxx; flare sprites `vs_8ecf0dd8bfef6e10`, test draws `vs_12047e14007765e9` |
| Strings | audio event `Skip_Cutscene` 0x82027998; debug flag `SkipSelectStart` 0x82028438 |
| World camera's projection, status display, shadow coverage | by comparison with [Part 2](hp7-deathly-hallows-2-x360.md#places-in-the-program-usa) |
| Film state; the game's own "stop film and sound" | 0x8226BBB0; 0x8225CEC8 |
| The program's own shaders: table of 62 pointers | 0x823C8950 |

## Speed on an M1 Pro (60 chosen)

| Place | 3x | 2x |
|---|---|---|
| The wedding | 46.9 to 47.7 pictures a second | 60 |
| The café in London | 47.7 to 48.0 | 60 |
| Grimmauld Place | 56.7 to 57.1 | 60 |

- The graphics chip is the limit. A picture of the wedding at 3x, 21.6 ms: scene 13.7 (8 passes), 20 colour copies 3.0, full-screen passes 2.6, shadow
  maps 1.7, depth copies 1.65, showing the picture 0.4.
- In use: shadow maps at most 2x (`shadow_pitch`), no writing of full-size copies (`large_copies_unread`). Not known: why the colour copies take the
  slow way and what breaks the scene into 8 passes.
- Joining the nine lens-flare pairs (55 to 37 passes) gave at most 0.3 ms: not done.
- 4,590 pipelines in 206 s on a busy Mac. Making every state of the first six level files gave 11,952; by what each technique draws 3,693.

## Problems found and fixes

| Symptom | Cause | Fix |
|---|---|---|
| Bus error at guest 0x4C, 1.8 s in | `NtResumeThread` did not write the previous count, so a wrapper closed Wwise's worker | runtime |
| No picture; the main thread waits in the sound engine | Wwise waits on a notification listener | a listener can be waited on |
| "Out of Memory ... heap 0" while loading | heap 0 is sized from `MmQueryStatistics` | the runtime's own memory is not counted |
| Crash after 3 to 4 minutes of fighting | the CRT's `memset` (0x82355E40) left 1 or 2 bytes unset; Wwise wrote behind its block | [recompiler](../platforms/xbox360.md#8-recompiler) |
| "Load Failed. The save file appears to be damaged" | the loader takes any answer but 997 (pending) as failure | 997 |
| Speech and music of XMA silent | XAudio drives the XMA registers itself | runtime |
| Picture 10 % too narrow | a buffer of 1152x720 that the console's scaler stretches to 1280x720 | shown at that shape |
| British text on a USA disc | `XGetGameRegion` answered "all" | 0xFF |
| Glows of lamps through walls and people, at 60 and a high scale | each lamp is asked once, two pictures later; "not ready" counts as visible | `gpu_options.last_counts_first`, in this port's copy of the runtime ([why](../platforms/xbox360.md#73-occlusion-queries-read-too-early)). It came back with the change of runtime |
| Hard-edged shapes slide with the camera at night | shadow cascades kept each other's depth: a clear in two parts was refused because the alpha test was on | a depth-only rectangle is a clear |
| Films at double speed at 60 | the player shows one film picture for each picture of the game | the game's interval and the window's pace change together while a film plays, its first picture included |
| The settings menu let the game run on | no pause was asked for | the console's own message ([how](../platforms/xbox360.md#10-kernel-xam-and-input)) |

**The game's own looks:** the "(A) Talk" note in the chase, yellow bands in the tunnel's walls, the bright wedding.

## Testing without a person

- **Any chapter from a copy of a save:** the mission's name is at 0x18 and 0x218, the level file at 0x118, no checksum. Mission and level must fit:
  with the wrong level the game shows an empty plain, which was 4 of the first 17 tries and no fault of the port.
- Test switches use the developers' variables `ForceMissionComplete` and `DeGodMode`: eight missions in a row, 383 pipelines drawn, none compiled.
  Some goals want an action, so this does not play them.
- The look lesson wants right, left, up and down **held** for seconds; short pulses cancel out.

## Open

- 60 at 3x.
- Fine dark stripes now and then on coats and sleeves ([engine page](../engines/ea-bright-light-hp7.md#open-picture-faults)).
- Chapters played to their end. Kinect is not ported. No Language row: the game reads only the console's setting.
- XMA: the bits of a loop's end differ between two descriptions of the format; no sound that loops in hardware was met.

## The old port

Reference only. The first releases (0.1.x) ran on SpeedBreaker and Vulkan; their hooks, settings rows and speeds do not apply any more. What its speed
work taught (ordered loads in leaf functions) is in the [platform page](../platforms/xbox360.md#13-the-old-stack-speedbreaker-vulkan). Before the
`memset` was found, these were ruled out: threads on one core, memory order, the XMA path, GPU writes into the sound's memory.
