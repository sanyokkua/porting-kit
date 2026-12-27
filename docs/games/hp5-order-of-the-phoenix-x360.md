# Harry Potter and the Order of the Phoenix (Xbox 360)

| | |
|---|---|
| Platform | Xbox 360, see [Xbox 360 notes](../platforms/xbox360.md) |
| Engine | EA UK (eauk_* + rw::core): [ea-uk-x360-hp5-hp6](../engines/ea-uk-x360-hp5-hp6.md) |
| Region / edition | USA |
| Built on | the [Undercover](nfs-undercover-x360.md) tree (SpeedBreaker runtime + XenonRecomp), `SB_GAME=hp5`, started 2026-11-26. **First Xbox 360 port on the installer-kit model** |
| Public repo | github.com/sanyokkua/hp5-ootp-x360-port |
| Latest release | v0.1.3, 2026-11-28 (Deathly Hallows Part 2 backports, overlay audit). 0.1.0 2026-11-26; 0.1.1 2026-11-27 (HBP backports: wait order, rect lists); 0.1.2 2026-11-28 (DH1 backports: no side bars, memset patch 0015, bounded pipeline waits) |
| Program | `Contents/MacOS/hpootp` (CMake `OUTPUT_NAME`; target stays `SpeedBreaker`) |

## Move to the kit's own layer (0.2.0, in progress since 2026-12-25)

The sections below describe the released 0.1.x on the earlier runtime. The next version starts again on `shared/xbox360`; not released. Hooks that stay: `sub_82594318`
(present interval) and `sub_8236A1D0` (picture step at `0x828E7460`, refreshes at `0x827F40FC`). Not needed any more: the `GetExitCodeThread` hook, the exception ranges, the
three hand tables and the recompiler patches. Saves, game profile and settings of 0.1.x are copied once at the first start (`host/import_old.cpp`; tested with made-up
files, not yet with a real save).

State on 2026-12-25: films, menus, a new game, the park and the first fight in the underpass; Continue; 60 pictures a second; 3x with 4 samples. Not played: everything after it.

- The scene is drawn with one sample, 1280 wide in memory: `gpu_options.scene_pitch = 1280` lets the Anti-Aliasing row reach it.
- 4 vertex and 211 pixel shaders, all in the program: 905 pairs, 31,024 pipelines with all ways of blending. Flat pictures use the models' vertex shaders without a depth surface.
- Direct3D's own clear is outside every shader container: vertex code at `0x8200D140` (27 words), pixel code at `0x8200D118` (9 words), rectangle list.

## Disc and XEX facts

- Title `45410819`; `default.xex` SHA-256 `9c59b114...` (truncated), 7.7 MB, **basic** compression (NFS discs: normal/LZX).
- Image 0x82000000, size 0xBA0000; `.text` 0x82110000-0x826EB9C4 (6 MB); entry 0x8258A060; 312 imports; no setjmp/longjmp.
- Files: `data.big`, `data2.big`, `data3.big` (BIGF: `.rpk`, `.sdt`; `en-us` only), `movies.big` + `movies2.big` (55 VP6),
  `music.big`. The game probes `data4/5.big`, `movies3.big` and a language-select `.rpk` that are not on the disc (harmless).
- PDB path `z:\phoenix\code\release_x360\game\built\x360\hp_unity_f.pdb`.

## Recompile

661 `.pdata` entries with the ExceptionFlag bit decoded as code gave 528 "switch case jumps outside its function" fatals;
an EH-range script makes them `data_ranges`. `0x000000CC` inside the varargs stub `sub_825D2170`: XenonRecomp patch 0012.
3 hand tables (byte/halfword offset) at 0x8252027C, 0x825AE224 (9 entries + 3 zero pad bytes, then floats), 0x82632604.
Patches 0013 (basic-compressed image buffer size) and 0014 (tail call into a leaf becomes FATAL). 0.1.2 adds 0015
(DH1's `bdzlr`/`bdnzlr` fix): the CRT `memset` `sub_82564170` (454 call sites) was cut after its first `bdzlr`. Result: 0
fatal, 151 MB C++ in 176 files, compiled in 50 s on 8 jobs.

## Hooks and addresses (in `runtime/game/hp5/`)

| What | Address |
|---|---|
| `GetExitCodeThread` (XAPI) | `sub_8258AEB0` (`xapi_threads.cpp`) |
| D3D `SetRenderState_PresentInterval` | `sub_82594318` (device +13444) |
| Frame scheduler | `sub_8236A1D0` |
| Vblanks per picture / refresh | `0x827F40FC` / `0x8278A318` |
| Picture step / world step / clocks | `0x828E7460` / `0x828E7468` (50 ms, 20 Hz) / `0x828E7470` |
| Present | `sub_824040D0` |
| Tail call fixed by patch 0014 | `sub_825380C8` into `0x825201C8` |
| CRT `memset` (patch 0015) | `sub_82564170` |

## Problems found and fixes

| Symptom | Cause | Fix |
|---|---|---|
| `memcpy` overrun in `main` on first run | image buffer sized from `imageSize` not the blocks | patch 0013 |
| Main thread spins in `SwitchToThread` after the title | `GetExitCodeThread` reads KTHREAD+0x140 | hook |
| AV region case fell into the user category | `ExGetXConfigSetting`; `USER_COUNTRY` is one byte | fixed |
| Deterministic SIGSEGV 106.5 s into a new game | tail call `b 0x825201C8` into a leaf with no function start silently dropped | patch 0014 + secondary entry points |
| Progressive white/yellow/red overexposure (Little Whinging, Patronus tutorial) | scene (1x, pitch 1280, 8_8_8_8) cleared each frame by a 4x MSAA pitch-640 rectangle: EDRAM aliasing | EDRAM aliasing rules (see Xbox 360 notes) |
| One-frame vertex "explosions" at 60 fps | write watch opened a whole 16 KB host page while a neighbouring page had a GPU read pending | wait for neighbour pages |
| 1-px light line on top/left edges at 2x/3x | D3D9 half-pixel full-screen quads | edge snap |
| 30 fps lock | present interval TWO from picture step 2 | 60 fps option: interval ONE, one-vblank picture step; speed unchanged |
| Thin side bars (28 px) | the 1280x736 front buffer was shown whole | 0.1.2: shown at the display scaler's shape the game programs (1280x736 -> 1280x720) |
| 650 ms pause after a loading screen (first visit) | full wait for pipeline compiles | 0.1.2: bounded pipeline waits (longest frame 117 ms; some objects appear a moment later) |
| Overlay help showed only the Controls page's descriptions | found by the overlay audit | every row's description (up to 3 lines) above the state line |

## Settings overlay rows shipped

Shared by all Xbox 360 HP ports (see [settings overlay](../settings-overlay.md)). **Display:** Fullscreen, V-Sync, Frame
Rate (Auto / 60 / 30), Gameplay Frame Rate (30 original / 60; needs Frame Rate 60), Brightness, Xbox 360 Display Gamma,
HDR Output, HDR Strength. **Graphics:** Anti-Aliasing (FXAA-style), Upscaling (Bicubic / Bilinear / FSR 1), Sharpening,
Anisotropic Filtering, Mipmaps, Internal Resolution (Auto up to 2x on a built-in GPU). **Audio:** Master Volume, Mute,
Mute in Background. **Input:** Stick/Trigger Deadzone, Vibration. **Controls:** 24 key rows. **Advanced:** Performance
Overlay, Save Bug Report, Check for Updates. 47 rows (Display 8, Graphics 6, Audio 3, Input 3, Controls 24, Advanced 3).
Hidden here (no effect or needs NFS hooks): Language, Smooth Motion, Cooler Colors, Shadow Resolution, Aspect Ratio, HDR
Format, HDR Paper White, Asynchronous Shaders, Screen Resolution (iOS only), the Wheel page. Every row shows its
description.

Audit method (2026-11-28): one row changed per run (live through `NFSMW_UI_KEYS`, or one env var at launch) in a
throwaway HOME; picture rows compared over the game's pause menu, where the 3D scene stands still, using a mask of the
pixels identical in all baseline shots; log lines as evidence (`[audio] gain`, `present mode`, `[upscaling]`). Result:
every row works; kept unproven: HDR Strength (no EDR headroom that day), Vibration (OotP sent no rumble), Controls (not
run live; unit tested).

## Release notes (0.1.0)

- Icon from the disc: the XEX2 resource list (optional header `0x000002FF`) gives the XDBF resource in the decrypted image;
  namespace 2 id `0x8000` is the 64x64 title PNG. Decrypt with AES-128-ECB (session key) then AES-128-CBC and basic
  decompression; the system `openssl` is enough. NFS XEXs use LZX, so reuse needs an LZX step.
- LGPL source archive per release (FFmpeg 7.1.1 tarball + patch + build script, libmspack).
- Check for Updates: `SB_HAS_RELEASES` is compiled into the runtime objects in the kit, so enabling it after the repo exists
  needs a new DMG. Set it before the final DMG build.
- Trap: `swapchain_use_test` is a timing stress test that fails under `ctest -j6`+ load.
- DMG 12.5 MB.

## Verified

Played from a new game: logos and VP6 movies, Little Whinging, the dementors, the Patronus lesson, Grimmauld Place, the
Hogwarts courtyard and the Gryffindor common room; saving and Continue. 30 and 60 fps with game speed unchanged (the same
fades at the same wall time in a scripted A/B run). 0.1.2: the picture fills 16:9.

## How the bugs were found

- **60 fps:** found statically first (world steps at a fixed 20 Hz, Havok on the same step, pictures interpolated),
  then measured with a scripted save and fade timing at 30 and 60. A first 60 fps run stuck at the title: the scripted
  START came too early (script timing, not the change).
- **Vertex explosions:** a tester's 9-minute recording, scanned with ffmpeg at 160x100 for one frame that differs from
  both neighbours while they agree (score 23 against 2-8 for movie flashes).

## Open

- Later chapters (lessons, Dumbledore's Army, the Ministry) not played; duels, lip sync and camera at 60 fps unchecked.
- Vibration: `XamInputSetState` is passed on; no tested OotP scene sent rumble (the same path works in HBP and DH1).
