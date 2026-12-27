# Road & Track Presents: The Need for Speed (PS1)

| | |
|---|---|
| Platform | PlayStation, see [PS1 notes](../platforms/ps1.md) |
| Engine | EA ORIGAMI: [ea-origami-nfs1](../engines/ea-origami-nfs1.md) |
| Region / edition | USA, SLUS-00204 (Original and Greatest Hits), Redump disc 14125 |
| Built on | no game-specific upstream; own recompiler and runtime on Beetle PSX hardware and a PCSX-ReARMed-derived HLE BIOS (pins in the port's `docs/upstream-patches/`) |
| Public repo | [nfs-classics-ps1-recompile](https://github.com/sanyokkua/nfs-classics-ps1-recompile) (a multi-game PS1 repo; this is its first game, folder `games/nfs1/`) |
| Version | 0.2.0, 2026-12-27 (all five games: Metal renderer, menu and installer of the kit); 0.1.0, 2026-12-09, drew with SwanStation on Vulkan. Notes below that name SwanStation or MoltenVK are about 0.1.0 |
| Port type | static recompile of the one PS-X EXE (1,837 functions, 0 interpreted); one multi-game installer DMG (5.2 MB) |

## Disc and executable facts

- Image: 1 data track MODE2/2352, 272,170 sectors; SHA-1 and CRC32 match Redump exactly (2026-12-04).
- Executable `SLUS_002.04`: PS-X EXE, 839,680 B, load address `0x80010000`, size `0xCC800`, pc0 `0x80097268`, stack
  `0x801FFFF0`. SHA-1 `d8603521392560b763e03c2d1f77c276d14e3640` (the disc check: dumps of this release are bit-identical).
  Other boot names for other regions of the same game: `SLES_002.23`, `SLPS_003.27`, `SLPS_010.24` (not supported).
- `SYSTEM.CNF`: `BOOT = cdrom:\SLUS_002.04;1`, TCB 4, EVENT 10. 785 files (755 in root, 30 in `/MOVIES`); no overlays.
  Formats and file lists: [engine page](../engines/ea-origami-nfs1.md).
- Disc check in the port: SHA-1 of the boot executable, listed in `games/nfs1/game.json`.

## Recompile

Config `games/nfs1/recomp.json`: one extra seed (`8008f174`), hooks. First full run (2026-12-04): 1,835 functions,
141,841 instructions, 33 jump tables, 0 problems, 0.8 s; compile 5 files at -O1, 6.2 s. Dropped seeds: two as data
(`80010b60`, `800c0034`). After the second round of recompiler fixes (same day): 1,837 functions, 34 jump tables,
`80010160` recompiled, 0 functions interpreted in a race. Indirect jumps: 44 BIOS stubs, 1 computed
tail jump, the rest jump tables. Spike (recompiled vs interpreter): 1,373 identical, 0 different.

## Hooks and addresses

See the engine page's table: `0x800142a8` (loader), `0x8001819c` (race loop). Timing addresses are on the engine page.

## What works (2026-12-04, manual play tests and headless runs)

- Boot, menus, loading, races (cockpit view driven by script and by hand), sound, movies' path not separately verified.
  Memory card: Save Records then, in a second boot, Load Records ("RECORDS LOADED"); a blank card says "RECORDS NOT
  FOUND" (headless, 2026-12-04).
- 33.3 game frames/s at exact speed (the default, "Original"); about 119 fps headless at 4x internal resolution.
- Menu input latency: 33-58 ms press to present plus a 1-image queue.
- 110 s race at 4x + 60 fps + 16:9, full screen 3456x2168, built by the installer from the DMG: 0 audio underruns, 0
  drops (M1 Pro). Headless race at 4x + 60 fps: 169 fps with Beetle's GPU thread (65 without).
- Installer: clean install from the DMG in a throwaway HOME, 10.6 s; Rebuild without the disc keeps the card.
- Hardware renderer (2026-12-05, default): frames match the software renderer at 1x; 100 s race user CPU 18 s at 4x
  (software 58 s), 25 s at 8x + 60 fps + 16:9 at 61 fps, 0 underruns. Release 0.0.1 DMG: clean install 9 s, the
  disc's title picture as the app icon, race and quit (exit 0).
- The gate (`ctest`, 179 s): determinism (two headless runs of a scripted race start equal), window smoke on both
  renderers (race start not black, at most 2 underruns, exit 0), BIOS and hardware unit tests.

## Problems found and fixes

| Symptom | Cause | Fix |
|---|---|---|
| About 390 audio underruns, game slow at 8x internal resolution | software renderer: 34 fps headless | the software renderer stops at 4x; the GPU renderer draws up to 8x |
| Side strips in the picture (350 px lines) | whole scanout line shown | crop to the GP1(06h) display range: race 320x240, menus 512x240 |
| FPS counter showed 59.9 | counted fields | counts GP1(05h) flips (34 in a race) |
| 14 s race load | busy-wait on the drive | loader hook: drive at 2x only inside it: 10 s, 0 disc errors |
| Disc errors at 3x+ | `CdlGetlocL` finds a paused drive | 2x maximum |
| Press-to-picture 50-75 ms | frame handed over after pacing | hand over first, 2-image swapchain |
| Audio queue overflow (5 drops in 75 s) | pacing at 59.94 Hz | pace by 566,121 cycles per field |
| Dithering Off ignored at start | row applied only when changed in the menu | apply at start (`NFSC_DITHER`) |
| `interpreting 80010160` logged dozens of times | branch with `jr ra` in the delay slot | recompiled as an immediate return |
| Five functions interpreted (`800aac34`, `800aac90`, `800ab0e8`, `800ab850`, `800ab9b8`) | jump-table base loaded through a move | the recompiler follows the base through `addu` |
| 16:9: cars off the road or in the air at a distance, an oil derrick cut in half, roadside sliding when turning (play-test) | the GTE widescreen hack narrowed only RotTransPers objects; track, terrain and sprites are projected on the CPU | camera-space X x 3/4 in `0x80045cc0`, `0x800458ac`, `0x800453fc` (engine page) |
| 60 fps: near road and roadside objects jump, "disassemble" when approached | the track slice (car +0x48, camera +0x3C) was not interpolated: old position drawn on the new slice's road | slice from the nearer step; blend test 108 -> 0 geometry mismatches in 300 fields |
| A tear line in moving pictures | the game flips mid-field (also on hardware); a deferred flip showed half-drawn pictures | the field is read again at its end from the buffer shown last: 1 image per game picture |
| 60 fps: the player's car blinks, most in the near chase view (play-test recording) | car `+0x3A0` (distance along the slice, places the camera) not interpolated with the slice | blended too; car-less pictures 13/100 -> 0/400 |
| 9 underruns in 2 min at 4x + 60 fps; FPS counter 41-53 | Beetle's GPU thread compiled out; App Nap | `HAVE_THREADS` + band lanes; latency-critical activity: 0 underruns |
| 10 audio drops and a black screen at a windowed start | 58 fields end in a burst after the 1 s CD spin-up; pacing by the CPU clock | pace by each field's end: 0 drops |
| "RECORDS SAVED", but the card file unchanged | HLE BIOS writes did not raise Beetle's card dirty count; the unforced save skipped them | forced save, flush on quit |
| Texture warp on the road and cars; shaking vertices | integer screen coordinates; the track projected on the CPU, so GTE-only PGXP misses it | PGXP keyed by screen word, fed from the GTE and from hooks on six CPU projectors (engine page): warp gone on road and car |
| A live texture-filter change crashed (MoltenVK) | renderer settings applied mid-frame | applied at field end |
| Exit 139 on every quit with the hardware renderer | SwanStation's context freed by static destructors after the instance | explicit `swan_shutdown()` before the instance |
| At 60 and 120, walls or road stretched over the view for one picture | the counter at `gp+0x15A0` numbers the pieces into which the picture splits near road and wall; it was put back after an extra picture, so a later picture met the same number and took corners of the one before | only the splitter reads it (0x80043414, 0x80040554): let it run on (below) |
| At 60 and 120, a car beside the camera missing for one picture | a car is drawn only if its track slice is not behind the camera's; it counts for the slice behind while it is less than 2.6 m into its own (0x800517d4) | in extra pictures such a car stays in the camera's slice. Pictures without the car in a slow pass: 10 to 1 at 60, 6 to 1 at 120 (Original 13, the game's own rule). `NFSC_TRACE_CARS=1` lists them |
| Dashes of the background in the far road, bent guard rails, a line in the mirror's road | several exact points on one screen pixel; corners of split polygons beside the neighbour's edge | [platform page](../platforms/ps1.md#12-picture-faults-and-their-causes) |
| Saved Internal Resolution 4x ignored until changed in the menu | read before `settings.ini` was loaded: every start ran at 1x | read when the game thread starts |

## Settings overlay rows (settings audit, 2026-12-04)

Names of 0.1.0. In 0.2.0 Internal Resolution is Resolution Scale (1x to 8x, also 3x, 5x, 6x), Display is Display mode, Color is Picture Look, Skip
Intro Movies is Skip Logo Movies, and Warmth, Mute, Trigger Dead Zone and Original Look are new.

Only rows proven in this game ship. Keys are in `settings.ini`. Method: same game frame, equal settings give
byte-identical shots, mean absolute difference per channel (0-255) at menu frame 850 / loading 1600 / race 4700.

| Page | Row | Proof | Status |
|---|---|---|---|
| Display | Display (window/full screen) | full screen at start: swapchain the screen's size | proven |
| Display | Aspect Ratio (4:3, stretch, integer) | 2000x1120 window: 1493x1120, 2000x1120, 1280x960 (4 x 240) | proven |
| Display | Filter (nearest, bilinear, sharp bilinear) | sharp vs bilinear 0.30 menu, 5.07 race | proven |
| Display | Sharpening | High 0.23 menu, 0.75 race | proven |
| Display | Bloom (3 levels) | 3.68 / 6.61 / 10.29 in the race | proven |
| Display | Color (Vivid) | 3.98 menu, 4.77 race | proven |
| Display | CRT Effect | 10.31 / 14.90 race | proven |
| Display | VSync | off: immediate-mode swapchain (log); press to present 48-59 ms vs 33-58 on | proven |
| Display | Show FPS | 34 in a race, matching the 33.3 Hz sim | proven |
| Audio | Master Volume | audio tap: RMS 4826 at 100 %, 2413 at 50 % | proven |
| Graphics | Renderer (hardware / software) | frame-for-frame match at 1x; CPU 18 s vs 58 s per 100 s race at 4x | proven (switch through the menu's restart not run) |
| Graphics | Internal Resolution (1x, 2x, 4x, 8x hardware) | hardware 8x vs 4x race 2.35; software 4x vs 1x race 7.60; live sweep in a race, no crash | proven |
| Graphics | Dithering | off: race 1.49, menu 0.0 | proven |
| Graphics | Precise Vertices (hardware) | off vs on race 6.50 / 5.61, menu 0.00 | proven (shake reduction not measured) |
| Graphics | Texture Filtering (hardware) | bilinear 2.35, xBR 7.09 race | proven |
| Graphics | Anti-Aliasing (hardware) | 4x: 6.63 race | proven |
| Graphics | Widescreen (races only) | menu 0.0; every 3D primitive of a race field changes (GPU packet diff), HUD does not; road, cars, shadow and scenery line up; sim state equal | proven (chase and cockpit views); HUD and dashboard stretched |
| Graphics | Frame Rate (Original 33 / 60 interpolated) | 60 pictures per 60 fields (Original 33-34); RAM after sim steps 300-2100 of an 8-car race identical outside the render's copies | proven (single view) |
| Advanced | Fast Loading | race load 14 s -> 10 s, 0 disc errors | proven |
| Advanced | Logs | opens the logs folder in Finder | proven |

Removed: Internal Resolution 8x for the software renderer.

## 60 fps by interpolation (2026-12-04)

The sim stays at its fixed 33.3 Hz step. Hooks on the step (0x80017ff4) snapshot what the render reads (per car:
position, 24-bit angles, steer, matrix, body roll/pitch, bounce; camera position and angles); the render hook
(0x80048574) renders once per emulated field until the next step is due, each time writing the blend of the last two
snapshots (alpha from the step's tick), rendering, and restoring the true values. Which of the picture's own counters are put back:
[below](#60-and-120-fps-counters-and-pause). The game's render does its own buffer swap and flip and never waits for vblank,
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

- Very faint lines between parts of the sky with Precise Vertices on.
- Hardware renderer: split screen not checked.
- 60 fps: split screen, traffic/cops and replays not checked.
- Widescreen: split screen and other tracks not checked. HUD, mirror and dashboard keep their shape since 0.1.0 and 0.2.0.
- The other reports, judged original PS1 behaviour, not changed: objects switching level of detail as they
  come closer, polygons cut at the near plane. (Texture warp and vertex jitter: precise vertices, above.)
- Link-cable 2P and movies not verified in this port.
- The other discs of the family (NFS II, III, High Stakes, Porsche Unleashed) have their own pages and ports in the same repository.

## 60 and 120 fps: counters and pause

The picture function changes words of its own. They need three kinds of treatment:

| Word | Who reads it | After an extra picture |
|---|---|---|
| `gp+0x858`, a counter of the view change | the simulation's step | each extra picture starts with the value the step's first picture started with; afterwards the value from before the extra picture is put back. So a step advances it once; else the cars' paths change |
| eleven words of each car (+0x344 to +0x364, +0x394, +0x398): smoothed values for the wheel and the dash | the picture, which alone writes them | the same, so that the wheel is drawn as in the step's one picture |
| seven words that count pictures or test the wheel (`gp+0x1578`, `0x1608`, `0x410`, `0x928`, `0x90c`, `0x910`; 0x80105210) | not recorded | the value from before the extra picture is put back |
| `gp+0x15A0`, numbers of split road and wall pieces | only the splitter inside the picture | **never put back.** The pieces of a picture are stored by this number |

Found by giving each picture one number, how much it differs from the two beside it, and looking at the worst picture of a race:

| | Original | 60, counter put back | 60, now | 120, before | 120, now |
|---|---|---|---|---|---|
| one car | 454 | 2331 | 387 | 1213 | 383 |
| eight cars | 726 | 2560 | 517 | 2248 | 517 |

The race is unchanged: every car's record is equal at 26 steps of a race with eight cars, but for two words that pick the wheels' textures.

**The mirror** is a view of its own with its own centre: 0x8001a484 sets x 160 for the road, 38 for the mirror. Only the road's view is widened, so
the mirror is right at 16:9.

**Speed on the screen** (M1 Pro, 4x, 16:9, 25 s of a race): 60.0 pictures a second at 60, 1,500 of 1,500 evenly spaced; 119.9 at 120, 2,993 of 2,996
evenly spaced, the longest gap 29.2 ms. A real 60 from half steps: [engine page](../engines/ea-origami-nfs1.md#a-real-60-from-half-steps).

## Dashboard vents and the mid-race frame-rate switch (2026-12-09)

- **Vents.** Edge fill kept the middle 60 % of each half at 4:3 scale and stretched the outer 40 %; the Diablo's two
  round vents (dash tiles at x about 230-260 of 320) lie in the outer part and became ovals (width/height 2.6 at 16:9).
  The runtime now takes kept ranges from the game (`hw_set_hud_keep`, pairs of x from the centre) and cuts each
  axis-aligned textured quad at a range edge. NFS1 sets `{-96, 64}, {88, 176}` while the player's car word
  `0x8010d1fc` is 1 (Diablo); pieces over the kept middle that are not 32-wide tiles (the steering wheel) are narrowed
  whole. Vents 1.55 at 16:9 (4:3: 1.5); 4:3, the other seven cars and NFS II-Porsche Unleashed HUD/menu shots
  byte-identical to before. The other cars' vents not checked one by one.
- **Switch Original -> 60/120 in a race.** The render hook's Original branch timed the picture on screen by the newest
  snapshot, but the game's picture shows the step after it; the first in-between picture after a switch was older than
  the one on screen (step 881, then 880.05). Fixed in the render hook (0x80048574). Proof, windowed, overlay apply path
  at field 5300: 1 back picture before, 0 back / 0 ahead after at 60 and 120; step dumps equal; step-written words equal
  to Original except those the 60/120 runs from the start also change. The same proof found nothing to fix in the other
  four PS1 games.
