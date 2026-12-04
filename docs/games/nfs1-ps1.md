# Road & Track Presents: The Need for Speed (PS1)

| | |
|---|---|
| Platform | PlayStation, see [PS1 notes](../platforms/ps1.md) |
| Engine | EA ORIGAMI: [ea-origami-nfs1](../engines/ea-origami-nfs1.md) |
| Region / edition | USA, SLUS-00204 (Original and Greatest Hits), Redump disc 14125 |
| Built on | no game-specific upstream; own recompiler and runtime on Beetle PSX hardware and a PCSX-ReARMed-derived HLE BIOS (pins in the port's `docs/upstream-patches/`) |
| Public repo | `nfs-classics-ps1-ports` (a multi-game PS1 repo; this is its first game, folder `games/nfs1/`) |
| Latest release | none; version 0.0.1, in progress (2026-12-04) |
| Port type | static recompile of the one PS-X EXE (1,835 functions); installer model not built yet |

## Disc and executable facts

- Image: 1 data track MODE2/2352, 272,170 sectors, no LibCrypt; SHA-1 and CRC32 match Redump exactly (2026-12-04).
- Executable `SLUS_002.04`: PS-X EXE, 839,680 B, load address `0x80010000`, size `0xCC800`, pc0 `0x80097268`, stack
  `0x801FFFF0`. SHA-1 `d8603521392560b763e03c2d1f77c276d14e3640` (the disc check: dumps of this release are bit-identical).
  Other boot names for other regions of the same game: `SLES_002.23`, `SLPS_003.27`, `SLPS_010.24` (not supported).
- `SYSTEM.CNF`: `BOOT = cdrom:\SLUS_002.04;1`, TCB 4, EVENT 10. 785 files (755 in root, 30 in `/MOVIES`); no overlays.
  Formats and file lists: [engine page](../engines/ea-origami-nfs1.md).
- Disc check in the port: SHA-1 of the boot executable, listed in `games/nfs1/disc.json`.

## Recompile

Config `games/nfs1/recomp.json`: one extra seed (`8008f174`), two hooks. First full run (2026-12-04): 1,835 functions,
141,841 instructions, 33 jump tables, 0 problems, 0.8 s; compile 5 files at -O1, 6.2 s. Dropped seeds: two as data
(`80010b60`, `800c0034`), one unsupported (`80010160`, runs in the interpreter). Indirect jumps: 44 BIOS stubs, 1 computed
tail jump, the rest jump tables. Spike (recompiled vs interpreter): 1,373 identical, 0 different.

## Hooks and addresses

See the engine page's table: `0x800142a8` (loader), `0x8001819c` (race loop). Timing addresses are on the engine page.

## What works (2026-12-04, play-tests by the repo owner and headless runs)

- Boot, menus, loading, races (cockpit view driven by script and by hand), sound, movies' path not separately verified.
  The memory-card file system works through the HLE BIOS (unverified beyond boot use: no save/load round trip recorded).
- 33.3 game frames/s at exact speed (the default, "Original"); about 119 fps headless at 4x internal resolution.
- Menu input latency: 33-58 ms press to present plus a 1-image queue.
- 100 s race: 0 audio underruns.

## Problems found and fixes

| Symptom | Cause | Fix |
|---|---|---|
| About 390 audio underruns, game slow at 8x internal resolution | software renderer: 34 fps headless | 8x removed; saved 8 falls back to 2x |
| Side strips in the picture (350 px lines) | whole scanout line shown | crop to the GP1(06h) display range: race 320x240, menus 512x240 |
| FPS counter showed 59.9 | counted fields | counts GP1(05h) flips (34 in a race) |
| 14 s race load | busy-wait on the drive | loader hook: drive at 2x only inside it: 10 s, 0 disc errors |
| Disc errors at 3x+ | `CdlGetlocL` finds a paused drive | 2x maximum |
| Press-to-picture 50-75 ms | frame handed over after pacing | hand over first, 2-image swapchain |
| Audio queue overflow (5 drops in 75 s) | pacing at 59.94 Hz | pace by 566,121 cycles per field |
| Dithering Off ignored at start | row applied only when changed in the menu | apply at start (`NFSC_DITHER`) |
| `interpreting 80010160` logged dozens of times | branch with `jr ra` in the delay slot | logged once per address; recompiling it is open |
| 16:9: cars off the road or in the air at a distance, an oil derrick cut in half, roadside sliding when turning (owner's play-test) | the GTE widescreen hack narrowed only RotTransPers objects; track, terrain and sprites are projected on the CPU | camera-space X x 3/4 in `0x80045cc0`, `0x800458ac`, `0x800453fc` (engine page) |
| 60 fps: near road and roadside objects jump, "disassemble" when approached | the track slice (car +0x48, camera +0x3C) was not interpolated: old position drawn on the new slice's road | slice from the nearer step; blend test 108 -> 0 geometry mismatches in 300 fields |
| A tear line in moving pictures | the game flips mid-field (also on hardware); a deferred flip showed half-drawn pictures | the field is read again at its end from the buffer shown last: 1 image per game picture |

## Settings overlay rows (settings audit, 2026-12-04)

Only rows proven in this game ship. Keys are in `settings.ini`. Method: same game frame, equal settings give
byte-identical shots, mean absolute difference per channel (0-255) at menu frame 850 / loading 1600 / race 4700.

| Page | Row | Proof | Status |
|---|---|---|---|
| Display | Display (window/full screen) | not checked | not tried |
| Display | Aspect Ratio (4:3, stretch, integer) | 2000x1120 window: 1493x1120, 2000x1120, 1280x960 (4 x 240) | proven |
| Display | Filter (nearest, bilinear, sharp bilinear) | sharp vs bilinear 0.30 menu, 5.07 race | proven |
| Display | Sharpening | High 0.23 menu, 0.75 race | proven |
| Display | Bloom (3 levels) | 3.68 / 6.61 / 10.29 in the race | proven |
| Display | Color (Vivid) | 3.98 menu, 4.77 race | proven |
| Display | CRT Effect | 10.31 / 14.90 race | proven |
| Display | VSync | latency measured with it on; off not measured | partial |
| Display | Show FPS | 34 in a race, matching the 33.3 Hz sim | proven |
| Audio | Master Volume | not measured | not tried |
| Graphics | Internal Resolution (1x, 2x, 4x) | 4x vs 1x race 7.60, menu 0.32; 1 underrun at 4x with four instances; 119 fps headless | proven |
| Graphics | Dithering | off: race 1.49, menu 0.0 | proven |
| Graphics | Widescreen (races only) | menu 0.0; every 3D primitive of a race field changes (GPU packet diff), HUD does not; road, cars, shadow and scenery line up; sim state equal | proven (chase and cockpit views); HUD and dashboard stretched |
| Graphics | Frame Rate (Original 33 / 60 interpolated) | 60 pictures per 60 fields (Original 33-34); RAM after sim steps 300-2100 of an 8-car race identical outside the render's copies | proven (single view) |
| Advanced | Fast Loading | race load 14 s -> 10 s, 0 disc errors | proven |
| Advanced | Logs | not checked | not tried |

Removed: Internal Resolution 8x.

## 60 fps by interpolation (2026-12-04)

The sim stays at its fixed 33.3 Hz step. Hooks on the step (0x80017ff4) snapshot what the render reads (per car:
position, 24-bit angles, steer, matrix, body roll/pitch, bounce; camera position and angles); the render hook
(0x80048574) renders once per emulated field until the next step is due, each time writing the blend of the last two
snapshots (alpha from the step's tick), rendering, and restoring the true values. Render-rate HUD counters are saved
and restored around extra renders. The game's render does its own buffer swap and flip and never waits for vblank,
which is what makes extra renders possible. Extra renders need emulated time: at real GPU speed only about 50 of 60
fields got a picture, so the GPU draws 2x faster (and renders count a quarter of their CPU cycles) while it is on.

## Verified

- Recompiled code equals the interpreter on 1,373 functions from random state.
- Post effects: two equal runs byte-identical, so each difference is the effect; 0 underruns in 85 s runs with each on.
- Widescreen does not change gameplay: RAM after sim steps 600, 750 and 880 with it on and off: car struct, RNG and
  step counter identical; only vertex records, packet buffers, the shadow's screen corners, the near-plane slope and
  stack differ.
- 60 fps blend test (`NFSC_FPS60_ALPHA`): at alpha 1, 335 of 335 pictures equal Original ones (with and without 16:9).

## Open

- Installer, DMG and release: not started (2026-12-04).
- GPU (Vulkan) renderer: licence of Beetle's `rhi/` files must be confirmed first ([platform notes](../platforms/ps1.md) section 4).
- 60 fps: split screen, traffic/cops and replays not checked.
- Widescreen: split screen and other tracks not checked; cockpit, mirror frame, dashboard and HUD stay 2D stretched.
- The owner's other reports, judged original PS1 behaviour, not changed: affine texture warp, vertex jitter, objects
  switching level of detail as they come closer, polygons cut at the near plane. A GPU renderer with PGXP would address
  the first two.
- Why `CdlGetlocL` is called on a paused drive (real-drive behaviour unverified).
- 10 audio drops and a black screen in the first second of a windowed start.
- Display (window/full screen), Master Volume and Logs rows not yet checked; VSync off not measured.
- Link-cable 2P, memory-card save round trip and movies not verified in this port.
- Recompiling the `0x80010160` pattern.
- Other discs of the family (NFS II, III, High Stakes, Porsche Unleashed) need overlays and CD-DA in the runtime (survey only).
