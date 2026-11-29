# Need for Speed: ProStreet (Xbox 360)

| | |
|---|---|
| Platform | Xbox 360, see [Xbox 360 notes](../platforms/xbox360.md) |
| Engine | EA Black Box: [nfs-blackbox](../engines/nfs-blackbox.md) |
| Region / edition | USA (En, Es) |
| Built on | project(u)'s SpeedBreaker: Carbon (XenonRecomp runtime). `SB_GAME=prostreet` defines both `SB_GAME_PROSTREET` and `SB_GAME_CARBON`, inheriting Carbon's engine paths |
| Public repo | github.com/sanyokkua/speedbreaker-prostreet |
| Latest release | prostreet-v0.1.3, 2026-11-28 (backports from the Deathly Hallows Part 2 port, AA help text fix). First release prostreet-v0.1.0, 2026-11-17 |
| Distribution | prebuilt binaries (not yet on the installer model; first step would be to measure the compile time of the generated C++ with Apple clang) |

## Disc and XEX facts

- Image 7.5 GB, 57 files. `default.xex` 4.6 MB, SHA-256 `4f8b623a...275c2` (truncated), title id `0x45410822`; no other
  modules. Image base 0x82000000, entry 0x82A679C8.
- Text 0x82140000-0x82ADCED4; pdata 0x820F1400-0x821344C0; longjmp 0x82A26C50, setjmp 0x82A28DB0.
- 84,148 functions, 789 switch tables, 6 secondary entry points, 173 MB of generated C++. Player folder
  `SpeedBreaker ProStreet`.
- Opening `NFS\ZDIR.BIN`, the game asks `NtQueryInformationFile` for class 27 (XCTD compression info); answered
  `STATUS_INVALID_PARAMETER`, so the file counts as not compressed (see Problems).

## Recompile

4,619 fatals to 0: leaf bounds (166), inline tables (39), 2 hand-added byte-offset jump tables (0x8286ECE4, 0x82898F34: `lbzx; add; bctr`, no bounds check), 2 `b +4` tail-call
stub sizes (0x823C37C8, 0x824BBC90; without a size XenonRecomp swallows the next function), and
XenonRecomp patch 0010 (`vcmpgtuw(.)`, `vpkuwus`, `vslo`, +41 instruction tests).

## Hooks (found by fingerprinting Carbon's, with parallel read-only agents)

| Hook | Address |
|---|---|
| Frame time: GameFrameTime / quantiser (return) / world step | 0x825B68A8 / sub_825CC498 (0x825B63B0) / sub_822A9E10 (WorldStepCount 0x822A9E98, WorldNoStep 0x822A9E64) |
| D3D GPU-wait back-off: hang check / fence wait / device offsets | sub_8286B308 / sub_82853E70 / +10896, +10908 (device 128 bytes bigger than Carbon's) |
| EA mixer CPU budget | sub_827F5860 (mixer 0x83073158) |
| Fill Screen (Hor+/Vert+) | UltrawideProjection 0x821DECCC (views 1, 2, 5, 6, 40); front end 0x82284124; matrix cache 0x82BFD5C4; mirror/PIP sub_82276488 |
| Language (15 text languages) | SetCurrentLanguage sub_824379D8 (lr 0x824372CC); speech lookup sub_8234D918 falls back to English (only bank on disc) |
| GetExitCodeThread override | sub_82A6C9B8 |

## Problems found and fixes

| Symptom | Cause | Fix |
|---|---|---|
| Abort opening `NFS\ZDIR.BIN` | `NtQueryInformationFile` class 27 (XCTD compression) | STATUS_INVALID_PARAMETER + zeroed buffer (class 26 too) |
| Exit at boot | `XamUserCreateAchievementEnumerator` stub | empty enumerator |
| Exit at boot | `XAudioGetSpeakerConfig` stub | XCONFIG audio flags |
| Black screen after intro | the game's `GetExitCodeThread` reads KTHREAD fields | record exit codes, override the XAPI function |
| No tyre smoke or dust near the player | quarter-res particle depth (EDRAM base 2000) inside the scene depth's tiles, never cleared | `ClearOverlappedDepth` |
| Smoke through cars, opponents through walls | pixel-shader depth export never written | `gl_FragDepth = clamp(o_depth.x, 0, 1)` |
| Single wrong frames in busy scenes | ARM64 reorders lock-free handoffs | `SB_GUEST_TSO` on by default |
| 43-47 fps, guard stalls 11-12 ms/frame | two dynamic vertex buffers rewritten each frame | copy "dynamic" ranges (up to 512 KB) into the ring, sticky 300 frames: 60 fps |

**Ruled out (do not redo):** tile skipping, scaled resolution, shadow-map lending, point sprites, memexport, front-buffer
1x fallback. **Not applicable:** HDR highlights (8-bit scene), nitrous trails, movie pacing (VP6).

**Backports from the Order of the Phoenix port (2026-11-27, released in prostreet-v0.1.1):** XenonRecomp 0011-0014 (27 dropped
branches: 25 in bogus EH-header functions, 2 in a split leaf; real code unaffected), `ExGetXConfigSetting` (no effect:
ProStreet reads only 0x0009 and 0x000A), write-watch neighbour wait (latent), drawn-clear propagation (fires every frame,
nothing visible changed; `NFSMW_DRAW_CLEAR=0` turns it off). Edge snap not taken (no line at 2x).

Later backport rounds (each A/B-tested in a new career's first race, a throwaway HOME, the disc extracted fresh):

| Release | From | Taken |
|---|---|---|
| prostreet-v0.1.1 (11-27) | Half-Blood Prince | kernel wait order (a release goes to the threads already waiting, oldest first); rectangle lists in both corner orders; predicated tiling with per-tile bin masks (latent here). Nothing visible changed |
| prostreet-v0.1.2 (11-28) | Deathly Hallows Part 1 | XenonRecomp 0019 (`bdzlr` ends no function): CRT `memset` `sub_82A28680` (1462 call sites) left 1-2 bytes unset; dispatcher with one condition variable per wait: race 50.1 -> 59.0 fps under load; repeated/whole-cover resolves skipped; provisional occlusion reports; bounded pipeline waits; pipeline warm-up. Not taken: `MmQueryStatistics` change, XMA register path (EA uses the `XMA*` imports) |
| prostreet-v0.1.3 (11-28) | Deathly Hallows Part 2 | `XamShowMessageBoxUIEx` / `XamShowKeyboardUI` answered instead of exiting; plain vertex shaders except rect lists (`NFSMW_VS_PLAIN`): GPU 11.5 -> 11.2 ms; Anti-Aliasing help fix |

## Settings overlay rows shipped

The SpeedBreaker menu, own accent colour and icon, no Carbon edition check. Audited row by row on 2026-11-28
(`docs/PROSTREET_SURVEY.md`):

- **Display/Graphics:** Fullscreen, V-Sync, Frame Rate (with Auto), Aspect Ratio (Fill Screen), Brightness, Xbox 360
  Display Gamma, HDR Output / Format / Strength / Paper White, Anti-Aliasing, Upscaling, Sharpening, Anisotropic
  Filtering, Mipmaps, Internal Resolution, Shadow Resolution (offered because MW's 1600x1600 shadow map exists here).
- **Audio:** Master Volume, Mute, Mute in Background. **Input:** Stick Deadzone, Trigger Deadzone, Vibration, Controls
  (24 rows). **Other:** Language (15 languages), Asynchronous Shaders, Performance Overlay, Save Bug Report.
- **Wheel page** (only with a wheel plugged in, 9 rows): Steering Range, Invert, Deadzone, Response, Force Feedback,
  Centering Force, Steering Wheel, Calibrate. Proven with `NFSMW_VIRTUAL_WHEEL` (an SDL virtual joystick reporting as a
  Logitech G29); Centering Force and Calibrate need a real force-feedback wheel.
- **Hidden:** Smooth Motion and Cooler Colors (Most Wanted's frame and grade), Check for Updates (`SB_HAS_RELEASES` 0:
  tags are `prostreet-v<version>`), Screen Resolution (iOS only). HDR Format and Paper White are kept (the HDR10
  swapchain and nits were proven), unlike in the DH2 port.
- **Audit fix:** the Anti-Aliasing help said "the 360 used 2x MSAA"; ProStreet draws its scene with 4x MSAA. The row is
  an FXAA-style pass; the help now names no MSAA level.

See [settings overlay](../settings-overlay.md). Good settings on an M1 Pro at 1728x1117: Internal Resolution 2x, Bicubic,
Shadow Resolution 1x.

## Verified

60 fps on an M1 Pro; race modes tried (grip, drift, drag, speed, time attack) play without known problems. Dev runs from a
fresh profile reach the first race in about 152 s with a scripted input sequence (START past the title; Right+A to continue
without an alias; START on the name keyboard).

## Open

- Never played start to finish; split screen not looked at.
- Known: with Fill Screen on 16:10, some full-screen menu overlays do not reach the edges.
- Move to the installer model.
