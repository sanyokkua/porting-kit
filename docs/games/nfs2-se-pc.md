# Need for Speed II: Special Edition (PC, Windows, 1997)

Port: the 3Dfx build `NFS2SEA.EXE` by static recompilation with an own x86-to-C lifter and an own Win32 runtime (shared with
the NFS SE PC port), Glide 2.x drawn on the CPU. Repo: [nfs-classics-pc-recompile](https://github.com/sanyokkua/nfs-classics-pc-recompile) (branch work, not published). Facts measured
2026-12-06/07 on the disc image (volume `NFSIISE`); addresses are for `NFS2SEA.EXE` SHA-1
`b71687d01966171bcdd5d653a9beaaf028fc1e2d` only. The PS1 game is another executable on a shared code base:
[nfs2-ps1.md](nfs2-ps1.md), [engine page](../engines/ea-seattle-nfs2.md).

## Disc and builds

- Two game builds on the disc, same Watcom toolchain and date: `NFS2SEA.EXE` (3D cards: Glide 2.x via `glide2x.dll`, NEC
  PowerVR via `sgl.dll`, both loaded at run time) and `NFS2SEN.EXE` (software rendering). The 3Dfx build is the one to lift:
  its renderer is a list of Glide calls a runtime can draw at any size.
- `EACSND.DLL` (9,216 B): the sound driver, six Watcom register-call exports over DirectSound. Its preferred base equals the
  executable's (0x400000), so it is lifted as a second module at 0x10800000 with its base relocations applied.
- The disc's `CONFIG.DAT` (676 B) is an older layout the game refuses; the game writes its own `config.dat` (684 B).
- **Supported:** executables without copy protection: the `NFS2SEA.EXE` builds listed in the port's `game.json` (picked by
  SHA-1 at install; checked 2026-12-08). The CD's copy-protected executable, if a copy has one, is not supported; the
  installer says so. Same addresses and hooks in the supported builds. Windows compatibility databases and dgVoodoo are
  not used. If a build has no intro movie, test scripts must not send the Esc taps that skip it, or they hit the menu.

## Hook points

| Address | What | Used for |
|---|---|---|
| `0x408720` | loads `FeData\pc\config\config.dat` (defaults when missing); the block lives at 0x510b70, player 1's ten controls at +0x6c | gamepad controls on the first run |
| `0x431e20` | sets the projection (stdcall: x0, y0, fov h, fov v, width, height, flip); writes focal lengths 0x4d30b0/b4 and the centre 0x4d30b8/bc | 16:9: centre moved right by the extra width |
| `0x431f50` | sets the clip rectangle (stdcall: x0, y0, x1, y1, near, far); any negative x is outside | 16:9: clip widened |
| `0x4d8a38` | integer projection centre (set by 0x49c110 / 0x49c138) | 16:9: same shift |
| `0x479de0` | start lights: three shaded spheres at fixed screen x 250, 320, 390 with perspective vertices | 16:9: drawn without the shift |
| `0x470070` | the race loop: one simulation step per tick of [0x51080c] (32.5 Hz), steps counted in [0x53ed1c] | test race clock |
| `0x45a060` | the 130 Hz timer samples the controls into a ring of 32 words at 0x510618 (slot tick + 1) | race-timed test keys |
| `0x459e90` | input check (action eax, player edx); action 0x0b is the first in a step | per-step test log |
| [0x508a60] | the player's car (position x, y, z 16.16 at +0x08) | simulation identity test |

## What is specific to this game

- **The race loop drops simulation steps when frames are slow.** At 3x/4x upscaling with drawing inside `grBufferSwap`
  (27 and 13 fps) the player's car took a different path from step 277; the game's loop stays at full speed when the picture
  is drawn on a worker thread and frames that start with a full clear are dropped while it is busy. Then every resolution
  and aspect gives the same car position at every 100th step.
- The simulation runs at 32.5 steps a second (race tick [0x51080c]: a winmm one-shot timer at about 128 callbacks a
  second wakes a timer thread, 0x481cf4, through an auto-reset event; its handler 0x45a060 samples the controls and
  advances the tick). A race shows 65 different pictures a second by itself, one for each half-step, so 60 and 120 fps were removed from the
  port in 0.2.0 (2026-12-27); what follows about them is a record of 0.1.x. The race loop (0x470070) draws each step about twice (a 65 Hz count, [0x50fc28]), so 60 and 120 fps
  need pictures blended between steps (hook on the race picture function 0x46dc90; the NFS SE design). Differences from
  NFS SE: no "drawn words" restore (it caught the loader threads' job pointers, 0x5a62d0, and a loader thread called a
  null pointer), and no other guest thread or callback may run during a blended picture (loader threads read structures
  that hold blended counters). Measured 2026-12-07: 60.2-60.3 fps at 1x and 2x, 120.3 at 1x; the player's car identical
  to Original at every 100th step at 1x-4x, 4:3 and 16:9.
- Races ran 6-7 % slow at 60 fps until the runtime's SetEvent released a waiting thread at once (see lessons 58).
- Controls are read only through DirectInput 5 buffered data (`GetDeviceData`); joystick objects are probed with
  `GetObjectInfo`. A pad works from the first run by filling the control block in memory before the game writes its file.
- Random numbers: Watcom `rand()` (0x499e1f) without `srand`; rivals differ between runs, probably because menus call
  it a time-dependent number of times (unverified). The player's car log of a scripted race was the same in repeated runs.
- **Frames are drawn on the GPU (Vulkan through MoltenVK).** The CPU rasterizer gave 27.8 fps at 3x 16:9 and 15.9 at 4x;
  the Glide display list replayed as Vulkan draws on the host's main thread (RGBA8 + D32 target, depth stored as
  1/(1+w), one pipeline per blend/mask/depth key, LFB writes as textured quads, a readback only for `grLfbLock`) holds
  60 fps at 1x-3x in 4:3 and 16:9 (3x 16:9 median 60.0, worst 56 on a loaded machine) and 57.6-59 at 4x 16:9. The car
  log is unchanged. Defaults are 3x and 16:9.
- **Menus are paced to the display.** Menus have no frame limit: unpaced they swapped 4198 times in 14 s. A switch
  (`glide_pace`) makes `grBufferSwap` wait for the presenter to take the previous frame (50 ms at most); the game turns
  it on in menus and off in races, whose timing the game keeps itself.
- **D-pad acted as Enter in menus.** The pad was exposed as plain buttons; the menu code reads directions from the POV
  hat. Exposing the d-pad as a POV hat (and 10 buttons) fixed the root cause.
- The game's own display options: brightness is Glide gamma (applied in the resolve pass on the GPU path); car detail
  (F2) changes the rivals. The F3/F4 effect keys showed no visible change where tested.

## Status

Races play (keyboard, pad, sound), Resolution 1x-4x, 16:9 and Race frame rate (Original, 60, 120) in the overlay, every
settings row proven in a race (the port's `docs/settings-audit-nfs2.md`), DMG install tested in a throwaway HOME, installer option (`game.json` with a
`modules` list for the DLL). GPU drawing, menu pacing and the d-pad fix are on branch `feature/nfs2-video-fixes` (not merged; 120 fps
reaches only 90-110 above 2x). Network/serial/modem play, force feedback and the PowerVR path are not ported.
