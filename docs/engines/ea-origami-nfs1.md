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

Byte-level format notes exist in public work on this game (AndyGura/tailslab `TNFS_PSX.md`; marcos2250/tnfs-1995 for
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
- **Consequences:** a 30 fps lock slows the game 10 %. A true 60 fps needs a rescaled sim (60 Hz step) or interpolated
  render states between sim steps (not built; it ships only if a replay shows equal lap times and car positions).
- Input facts for scripts: Square (`0x8000`) accelerates, Triangle (`0x1000`) changes the view, R1 (`0x0800`) shifts up
  from neutral. The game answers a press in 2 fields (headless); screen changes are its own 25-field animation.

## Loading

- A race load is 14 s of static loading screen at real drive speed; 65 % of it is a busy-wait in `0x800142a8`: it starts
  one file read and spins on a flag (`0x800dbea8`) set by a callback (`0x8001427c`). That is the hook point for a faster
  drive (2x only, see [../platforms/ps1.md](../platforms/ps1.md) section 8).

## Projection and widescreen

- Menus, loading screens and the car showroom are 4:3 layouts; the race function (`0x8001819c`) is the place to enable a
  GTE projection hack for the 3D view only. The cockpit frame, mirror, dashboard and HUD are 2D and stay stretched.

## Hooks used by the port

| Address | What | Status |
|---|---|---|
| `0x800142a8` | file loader: faster CD inside it | proven |
| `0x8001819c` | race loop: GTE widescreen hack inside it | proven (cockpit view) |
| `0x80010160` | hand-written ctype routine (branch with `jr ra` in the delay slot): runs in the interpreter | works, not recompiled |

## Lessons for the next game on this engine (none exists)

1. Measure the loop before designing a frame-rate option: the "uncapped" claim in a review was wrong.
2. Find the loader wait and the race function first; two hooks gave Fast Loading and Widescreen.
