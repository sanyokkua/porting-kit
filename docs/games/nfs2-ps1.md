# Need for Speed II (PS1)

| | |
|---|---|
| Platform | PlayStation, see [PS1 notes](../platforms/ps1.md) |
| Engine | EA Seattle NFS II engine: [ea-seattle-nfs2](../engines/ea-seattle-nfs2.md) |
| Region / edition | USA, SLUS-00276 (image SHA-1 not cross-checked with Redump) |
| Built on | the NFS1 port's recompiler and runtime ([nfs1-ps1.md](nfs1-ps1.md)); no game-specific upstream |
| Public repo | [nfs-classics-ps1-recompile](https://github.com/sanyokkua/nfs-classics-ps1-recompile) (second game, folder `games/nfs2/`) |
| Version | 0.2.0, 2026-12-27 (all five games: Metal renderer, menu and installer of the kit); 0.1.0, 2026-12-09, drew with SwanStation on Vulkan. Notes below that name SwanStation or MoltenVK are about 0.1.0 |
| Port type | static recompile of the PS-X EXE plus its front-end overlay merged into one image (1,984 functions, 0 problems); the shared multi-game installer |

## Disc and executable facts

- Image: 1 data track MODE2/2352, **no CD audio**; 437 files.
- Executable `SLUS_002.76`: 813,056 B, load `0x80010000`, size `0xC6000`, pc0 `0x8008C964`. SHA-1
  `858fcbe5f4759bdab465020938267517e30a5c3a`.
- **Overlay** `FRONT.BIN` (front end: menus, records, movies), 154,688 B, SHA-1
  `56b749b516b714e242122f327f0b61865c749e76`, loaded at `0x80010008` into a region of the executable that is zeros on the
  disc. Load address found from its own `jal` targets: at `0x80010008` 1,561 of 1,563 internal calls land on function
  starts, the next best base 232. Both files are checked by SHA-1 at install.
- PsyQ `sys.c 1.129 1996/12/25`; memory card file `BASLUS-00276`.
- Music: `ZZSHOW.MUS`/`.MAP` in the front end; in a race the music is interleaved in the track's `.TRM` stream with a
  rock or techno `.MAP` (`ZTRnnROK.MAP`, `ZTRnnTEC.MAP`). Movies: 13 `/MOVIES/*.XA` (MDEC).

## Bring-up (2026-12-05, one day on the NFS1 stack)

| Blocker | Fix |
|---|---|
| Menus jump into zeros at `0x80010008` | recompiler merges overlays into the image (`recomp.json` `"overlays"`) before finding functions; only zeros may take one |
| Crash at `0x80000000` after the first logo | HLE BIOS calls NFS1 never made: A0 string/memory/stdio, `setjmp`, B0 `puts`, `GetC0Table`/`GetB0Table`, card `rename`/`delete`/`undelete` |
| A jump table run by the interpreter | the base register is the *other* operand of the `addu`: follow both |
| `setjmp` return point interpreted | seed `0x80091838` |

## Timing, 60 fps and 16:9

- Race loop `0x80077c18` runs the fixed step `0x80077848` until the processed tick (`0x800e5d38`) catches the timer tick
  (`0x800f0180`, about 64 Hz), then draws once. Pictures: 35-40 per 60 fields, CPU and GPU bound.
- **60 fps:** inside the race loop only, CPU at 1 cycle per instruction and GPU 8x faster, so the game could draw a
  picture per step. Steps run at 63.8 per second (two per timer tick), the display at 59.94 fields: one picture per step
  showed two steps of motion in about four fields a second (reported: "not smooth"). Now one picture per field with the cars
  and camera blended between two steps (section "Play-test round 1"). RAM at simulation steps 300 to 3,000: every word a
  step writes is equal to Original except stack words.
- **16:9:** the GTE widescreen hack leaves the sides empty because the game culls in camera space against 4:3. Round 1
  scaled row 0 of every GTE matrix (SetRotMatrix `0x80095e78`, SetTransMatrix `0x80095ea8`) and the CPU projector's
  input `0x800a87a8`; it still missed buildings at the sides and a patch of the middle distance, because the game picks
  track sections and objects with the camera matrix before any GTE work. Round 2: the render hook `0x80073574` scales
  the X row of the camera matrix `0x800bc324..2c` (3x3, 16.16) by 3/4 for the race picture only and restores it after;
  every later path (section choice, culling, GTE, CPU projector, sky ring) then sees the wider view. Same frame 16:9 vs
  4:3: everything in the 4:3 picture is in the 16:9 one, plus wider sides. The rear-view mirror becomes the 4:3 view
  stretched.
- Projection distance H at `0x800d59f4` (set through SetGeomScreen `0x80095ec8`). The CPU projector is not hooked for
  PGXP.

## Play-test round 1 (2026-12-05)

Play-test settings: hardware renderer 4x, xBR, MSAA 4x, precise vertices, 16:9, 60 fps, full screen with sharpen and
bloom high, M1 Pro.

| Report | Cause | Fix and evidence |
|---|---|---|
| Pop-up text missing or blinking (car showcase stats), hardware renderer only | SwanStation's batched primitives were not drawn before the field's picture was shown | flush the batch before the display update; same frame: text present ([../platforms/ps1.md](../platforms/ps1.md) 4b) |
| Models and textures missing at the 16:9 edges; sky turns with the camera | near-plane clip corners and the sky ring are projected on the CPU (`0x800a87a8`), outside the GTE matrix hooks | narrow its input X by 3/4; Mediterraneo start and Proving Grounds frames fill the edges; sky matches the 4:3 frame |
| Less smooth than NFS1 | 63.8 steps per second shown on 59.94 fields | one blended picture per field; uneven camera motion 186 -> 11 of 1,099 fields (the 11: race start, a view change) |
| Frame drops in crashes and smoke | host GPU fill-rate bound (4x + xBR + MSAA 4x: 22.7 ms per field) and the emulation waited for it | leave a picture out when the emulation or GPU is behind; SwanStation 3 command buffers. Underruns 185 -> 15, 76 % of fields get a new picture; 2x: 99.9 %, 0 underruns |

Read-trace method for the blend state: in a debug build every RAM read sets a bit in a map while the render runs; the
words a step changed (RAM before and after it) that the render read are the state to blend. Per car (8 blocks of
`0x678` from `0x8019a218`): position `+0x10..+0x18`, matrix `+0x38..+0x58`, last step's matrix `+0xfc..+0x11c` and a
few track words; camera position `0x800bc30c`, matrix `0x800bc324`. Six packed words at `0x800bc3a0` look like a GTE
matrix but change in jumps every few steps: blending them made the camera jump.

## Play-test round 2 (2026-12-05)

DMG 0.0.3; play-test settings as round 1 but JINC2 instead of xBR, integer scale, VSync on, 120 Hz ProMotion.

| Report | Cause | Fix and evidence |
|---|---|---|
| Buildings missing at the 16:9 sides, a hole in the middle distance | the game picks sections and objects with its camera matrix before GTE work | scale the camera matrix X row for the picture (section "Timing, 60 fps and 16:9"); frames 5200 and 7200: everything in the 4:3 frame is in the 16:9 one |
| Stutter all through the race | (1) a picture started late finished in the next field, which got none; (2) 59.83 Hz clock pacing against 120 Hz refreshes; (3) GPU load | place pictures by finishing field (four-refresh holds 99 -> 1); start fields on display refreshes with timed presents ([../platforms/ps1.md](../platforms/ps1.md) 5). New pictures two refreshes apart, on screen: 2x 85 % -> 100 %, play-test settings 61 % -> 81 % |
| Hang when changing to 8x + xBR + MSAA in a race | lock-order inversion between the presenter's queue lock and the renderer's config lock | apply outside the config lock; scripted changes with a slowed apply hung before, finish after (NFS1 too) |
| Fps drop in crash smoke | GPU fill rate at 4x + MSAA 4x + full-screen post | unchanged by design (pictures left out, sound intact): 3 one-second windows at 34-37 pictures; the same run at 2x has none below 55 |

## Play-test round 3 (2026-12-05)

"Moves back, then sharply forward" in 60 fps races at every setting (NFS1 smooth); the FPS counter showed 64. Cause: the
round 2 placement by predicted finish field (above): about 64 pictures in 60 fields, the sim position clamped to the
newest step, 856 of 1,256 pictures unblended, up to 2.1 steps of motion in one field. Fix: a picture that will not
finish in this field waits for the next one in emulated time; position counted by placed fields. After: 1 picture in
each of 1,200 race fields, 1.018-1.089 steps per field, 8 unblended, race RAM equal to Original at steps 400/700/1,000.

## Play-test round 4 (2026-12-05/06)

Still "back and forth", now also left/right, and stutters at hardware 4x + JINC2 + MSAA 4x. Three causes:
- Mixed-step picture state: only the listed words were blended, the rest of the step-written state stayed one step
  ahead; with 64 steps on 60 fields they disagreed about four times a second. Fix: stage every step-only RAM word to
  the older step, blend the listed words, restore after the picture; place by emulated time (shown time minus the step
  clock, period 529,200 cycles). Camera actually used, scripted race: yaw-rate jumps over 0.5° 7.0 % -> 3.2 %, lateral
  jerk over 5 % 5.0 % -> 1.9 %.
- The camera turns about 1° every 5-11 steps (track-section heading) and moves 11-12 cm sideways at those steps, in the
  original too. Smoothed for the picture in 60 fps mode (orientation two-stage filter, position alpha-beta filter,
  restart on cuts): lateral jerk 4.4 % -> 1.2 %, worst deviation 10.6 -> 3.9 cm.
- SwanStation VRAM read-copy refreshes about 20 a field (HUD draws inside the frame buffer). Per-primitive check: 0
  pictures left out (was 58), no GPU wait over 8 ms. It also fixed the rear-view mirrors (stale, grey or black); with
  JINC2 they stayed black until the shader's 0/0 was fixed. Host work stayed 6.6-7.2 ms a field.

## Settings, gate, release

Every settings row proven by same-frame A/B shots (port's `docs/settings-audit.md`). Gate per game
(`games/<id>/tests/gate.cmake`: frames, shot frame, seconds; NFS2 3,600 / 4,000 / 75): 5/5 for both games. DMG 0.0.2 with
both games passes the no-game-code test with code windows from the exe and the overlay; clean install of each disc in a
throwaway HOME about 9 s. Memory card round trip proven (save settings, reboot, setting restored).

## Since 0.2.0

- **A light line over the near road** (Precise Vertices): the game draws one picture over several fields and projects the next one meanwhile, and the
  table of exact places forgot a corner at the end of a field. One pixel then had two places (186.16, 365.26 and 186.87, 365.72). A place now holds
  until the game shows another part of the picture memory: no line in twelve pictures.
- **The car changed its size at 60 and 120:** eight blocks at fixed addresses were blended, which are not the drawn places of the cars. The area of
  the car changed by more than 15 % from one picture to the next in 35.4 % of the pictures at 120, now 1.1 % (15.6 to 1.5 % at 60).
- **Widescreen switched off during a race** changed the camera; fixed.
- **Faster loading:** 540 fields at 1x, 451 at 2x. From 3x on the game reads sectors again (43 repeated reads become 84 to 168), so only 2x is offered.
- **Speed:** about 117 pictures a second at 120 fps (3x, 16:9, full screen, M1 Pro); with xBR at 6x it falls to 60: choose 4x or lower.
- **Open:** the mirror is stretched at 16:9 in the cockpit view; a thin wedge at the picture's edge in some places at 16:9 (seen in 0.1.0, not looked
  at again).

Not checked: every track and car, tournament to the end, split screen, link cable, the 12 movies after the intro, a
play-test by hand.

## 60/120 fps and pause (2026-12-09)

- In-between pictures were proven by the car box (texture page + CLUT) against the true step picture at alpha 0, 0.5 and 1. Object records come from
  the game pointer table, not from addresses seen in one race; the cockpit view never draws the player car. Headless 120 fps check: 109-120 pictures
  per 60 fields with 367 repeats on a busy machine (not judged).
