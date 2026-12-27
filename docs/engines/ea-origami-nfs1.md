# Engine: EA ORIGAMI (Need for Speed 1, PlayStation, 1996)

One game on this engine: Road & Track Presents: The Need for Speed (PS1, SLUS-00204, Pioneer Productions with EA
Canada). Page for the game: [../games/nfs1-ps1.md](../games/nfs1-ps1.md). Platform: [../platforms/ps1.md](../platforms/ps1.md).
All facts measured or read on that disc on 2026-12-04; addresses are for that executable only.

## Identity and how to recognise it

- EA ORIGAMI 3D library: strings `oriload`, "Could not load ORIGAMI header file", material/morph/partition functions,
  `buildprimlist`. Simulation names: `simdata\tracks\`, `simdata\trackFam\`, `RoadSection`, `TrackSlices`, `RoadObjects`.
- Own memory manager (`initmemmanadr`), link-cable 2P (`gServer0/1`, `commcap.txt`), memory card (`CARD_*`).
- **Not the engine of the later NFS discs:** ORIGAMI strings are absent from NFS II to V (checked 2026-12-04). Engine hooks
  and addresses are not shared with them, only the PS1 runtime is. NFS III, High Stakes and Porsche Unleashed are other
  engines ([nfs-blackbox.md](nfs-blackbox.md) starts at Hot Pursuit 2).
- Early PsyQ SDK (library file stamps from 1995: `sys.c 1.83`, `intr.c 1.61`, `vsync.c 1.15`, pad driver 3.0; libcd,
  libgpu, libgte, libspu, libpress for MDEC). SDK release about 3.0-3.1 is an estimate, unverified.
- No overlays: the whole game is the one PS-X EXE. The `FRONT.CPE` on the disc is a development executable with the same
  code, no symbols.

## File formats (names from the disc and community notes; the byte layouts are in the notes, not copied here)

| Kind | Files |
|---|---|
| Textures and fonts | `.PSH` (452), `.PFN` (8) |
| Tracks | `.TRI` (15); per track and time of day `.INF`, `.LGS`, `.LGT`; names built as `z%s.tri`, `z%s%c.psh/inf/lgt/lgs` |
| Props | `.FAM` (28): `_POR` geometry, `_PSH` textures |
| Cars | `.VSM` (22), `.WSM` (9): BIGF archives |
| Sound | `.VH`/`.VB` (30; EA banks, not Sony VAB), `.VIV` speech archives, `.CNK` music streams (14) |
| Movies | `/MOVIES/*.XA` (30): really interleaved STR, Form-1 MDEC video and about 20 % Form-2 XA audio; the only files with Form-2 sectors |
| Padding | two `.PAD` files (11 and 21 MB) for seek time |

Byte-level format notes exist in public work on this game (`TNFS_PSX.md` of the tailslab project; the tnfs-1995 project for
physics, AI and camera, with PSX addresses that are unverified on this executable).

## Timing model (measured 2026-12-04)

The race is a **fixed-step simulation on a timer**. It is not uncapped and its speed does not depend on CPU or GPU.

- Root counter 2 interrupts at **200 Hz**; the game's handler (`0x800178e8`) counts them. Every second interrupt (100 Hz)
  it ticks a counter and runs a fractional divider (`gp+4792/4796`, reload values at `0x800dc520`/`0x800dc524`); when it
  expires, `0x80017838` increments the **sim tick** `0x800dc1c4`.
- **Divider mode table** (the pair comes from a rate table chosen by the word at `0x8010d2f0`, set up in
  `0x80017a44`/`0x80017b00`):

  | Mode | Divider | Sim rate | Used |
  |---|---|---|---|
  | 0 | 3,4 | 30 Hz | |
  | 1 | 3,3 | 33.3 Hz | races |
  | 2 | 3,2 | 37.5 Hz | when `0x8010d1c4 & 8` |
  | 3 | 2,3 | 42.9 Hz | |
  | 4 | 2,2 | 50 Hz | |
  | 5 | 2,1 | 60 Hz | |

  Nothing else reads the mode word: physics does not know the rate, so a faster mode only speeds the game up.
- **Race loop** `0x8001819c` (outer loop `0x8001838c`-`0x8001893c`): takes the target (`gp[0x44]` = sim tick), runs one sim
  step (`0x80017ff4`) until `gp[0x40]` catches up (more than 15 behind: it resets), then renders once (`0x80048574`).
  Between ticks it spins about 7,000 times a frame. Frame rate measured 33-34 per 60 vblanks with any emulated CPU cost or
  GPU speed.
- Profile (200 vblanks of a race): render 46 M cycles, sim step 2.1 M; about 40 % of the CPU in use.
- On a 60 Hz display the 33.3 fps shows as an uneven 2,2,2,2,1-vblank pattern.
- **Consequences:** a 30 fps lock slows the game 10 %. A real 60 is possible in part ([below](#a-real-60-from-half-steps)); the port's 60 fps is done
  by rendering blended car and camera state once per field between sim steps (see the game page). The render reads each car's and the camera's track
  slice (car +0x48, camera +0x3C) to pick the road pieces round it: a blend must take the slice from the nearer step, or the near road and roadside
  jump.
- Input facts for scripts: Square (`0x8000`) accelerates, Triangle (`0x1000`) changes the view, R1 (`0x0800`) shifts up
  from neutral. The game answers a press in 2 fields (headless); screen changes are its own 25-field animation.

## A real 60 from half steps

Tried 2026-12-25, not in the port. The player's physics keeps the length of its step as data in the car's record: `car+0x514` = 1/30 s and `car+0x518`
= 30 steps a second, written by `0x800319dc` in every call. One hook (after `0x8002f8dc`) can halve the first and double the second. Compared by step
with the same race at the game's own rate:

| | Speed | Way driven | Turns and gears |
|---|---|---|---|
| both words changed | -0.8 % at the start, -0.4 % at 35 m/s, -0.2 % at 50 m/s | 1.4 m behind after 280 m, 2.7 m after 716 m | the same |
| only the length halved | - | 5.8 m behind at the stop | touches a wall 10 steps earlier |

What stands against it: 15 places of the player's car do not use the two words and the opponents have fixed numbers (45 places in all); the result can
never be bit for bit the same; and the game's step runs at 33.3 Hz, so with an even 60 pictures the race is 10 % slower. A car that is wrong by one
unit of input is the same after a few steps, so the noise of the comparison is zero.

**For other games:** look for a step length stored per object before you decide that only pictures between steps are possible.

## Loading

- A race load is 14 s of static loading screen at real drive speed; 65 % of it is a busy-wait in `0x800142a8`: it starts
  one file read and spins on a flag (`0x800dbea8`) set by a callback (`0x8001427c`). That is the hook point for a faster
  drive (2x only: from 3x on the game sees disc errors; [PS1 notes](../platforms/ps1.md#loading)).

## Projection and widescreen (measured 2026-12-04)

- **The engine projects most of the world on the CPU.** The whole executable has 4 GTE command sites, all in library
  wrappers: RotTransPers (RTPS, `0x80094920`, `0x800951d0`), an MVMVA wrapper (`0x80095250`) and NCLIP. Cars, gantries
  and signs go through RotTransPers. Track, terrain and roadside sprites are transformed to camera space with MVMVA
  (`0x80045cc0`: matrix = 5th argument, 3x3 16.16 stored by columns; translation = 4th argument) and projected on the
  CPU by `0x80045568`: screen X = `*0x800dbec0` + (x * recip(z)) >> s, Y = `*0x800dbec4` - ..., reciprocal table at
  `*0x800dbdf4`, near plane `*0x800dbe80`, 32-byte vertex records (camera x/y/z at +0x0C/+0x10/+0x14,
  screen x/y shorts at +0x18/+0x1A). Other CPU projectors read the same centre: `0x800458ac` (one point: car shadow),
  `0x80045ab8`, `0x8003ef2c`, `0x8004512c`, `0x80045294`. `0x800453fc` leaves a camera-space slope dx/dz at
  `0x800f8658` for moving points behind the near plane onto it. Camera view matrices: camera struct +0x9C and +0xD8,
  translations +0xC0, +0xCC, +0xFC.
- **Consequence for widescreen:** a GTE widescreen hack alone narrows only the RotTransPers objects; the rest is
  stretched, so cars float off the road and composite objects split. Scaling camera-space X by 3/4 in the CPU paths
  (matrix X row and X translation for `0x80045cc0`, the point for `0x800458ac`, the slope after `0x800453fc`) matches the
  GTE hack; the game's own clipping then draws the wider view.
- Menus, loading screens and the car showroom are 4:3 layouts; the race function (`0x8001819c`) bounds the 3D view.
  The cockpit frame, mirror frame, dashboard and HUD are 2D: the port marks them in the graphics list and keeps their shape
  ([PS1 notes](../platforms/ps1.md), 4c).
- **The mirror is a second view** with its own projection centre (0x8001a484 sets x 160 for the road, 38 for the mirror). Widen only the first.
- **The picture picks cars by track slice.** A car is drawn if its slice is not behind the camera's; while it is less than 2.6 m into its slice it
  still counts for the one before (0x800517d4). A car beside the camera can so be missing for a picture, on the console too.
- **Display flips:** the race render flips (GP1(05h)) as soon as a picture is done, without waiting for vblank, and at
  once starts the next picture in the other buffer. On hardware this tears; deferring the flip to vblank shows a
  half-drawn picture instead.

## Hooks used by the port

| Address | What | Status |
|---|---|---|
| `0x800142a8` | file loader: faster CD inside it | proven |
| `0x8001819c` | race loop: GTE widescreen hack inside it | proven |
| `0x80045cc0`, `0x800458ac`, `0x800453fc` | camera-space X x 3/4 for the CPU projectors (widescreen) | proven (chase and cockpit views, time trial and 8-car start) |
| `0x80017ff4`, `0x80048574` | sim step snapshot and per-field blended renders (60 fps) | proven (single view) |
| `0x80045568`, `0x80045ab8`, `0x8004512c`, `0x80045294`, `0x8003ef2c`, `0x800458ac` | the CPU projectors redone in floats (reciprocal interpolated between table entries), result kept when within 2 px of the integer one, recorded for precise vertices by screen word | proven (road and car warp gone; about 66k of 84k vertices per 60 fields precise) |
| `0x80010160` | hand-written ctype routine (branch with `jr ra` in the delay slot) | recompiled (immediate return), `cpu_diff` 0 differences |

## Lessons for the next game on this engine (none exists)

1. Measure the loop before designing a frame-rate option: the "uncapped" claim in a review was wrong.
2. Find the loader wait and the race function first; two hooks gave Fast Loading and Widescreen.
3. 60 fps: the chase camera is placed from the car's distance along its slice (car `+0x3A0`, 16.16, wraps at a slice
   change) as well as the slice index; both must be interpolated together or the car leaves the view for one picture.
4. Precise vertices: GTE-only PGXP covers the cars only. Hook the six CPU projectors (table above) and key the precise
   values by the screen word the primitive carries; the near-plane vertices (`0x800dbe80`) are left integer.
