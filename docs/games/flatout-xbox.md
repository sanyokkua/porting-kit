# FlatOut (Xbox)

| | |
|---|---|
| Platform | Xbox, see [Xbox notes](../platforms/xbox.md) |
| Engine | Bugbear's own, [bugbear-flatout](../engines/bugbear-flatout.md) (FlatOut 1 and 2 share it: same debug path, own physics, Lua, FMOD 3.7x on DirectSound, XMV video) |
| Region / edition | USA, title id `0x454D0009` (`FlatOut`), region 0x3, `default.xbe` 2,973,696 bytes. Every section hash matches the header |
| XDK | 5849 (D3D8 QFE15, DSOUND, XMV, WMADEC, XONLINES): the same library versions as the NFS Underground ports, so their XDK hooks are shared by address table |
| Repo | github.com/sanyokkua/flatout-xbox-port (one repo for FlatOut and FlatOut 2) |
| Status | **v0.1.4 released 2026-12-27** (v0.1.0 2026-12-19, v0.1.1 12-20, v0.1.2 12-21, v0.1.3 12-24) (with FlatOut 2). Boots, movies, menus, Career races at the Xbox's speed, saves, settings menu with the game's own pause, Picture 16:9 (Hor+, edge HUD), 60 fps (changes the race, off by default), the engine sound fixed (Xbox stereo mix). Played six times with a pad (2026-12-17 to 2026-12-19), no open faults; cosmetic: the loading bar |

## Lift

10,098 functions with 21 seeds; 0 stubs into real code. Lifter bugs this game found (all in the shared lifter, all with
tests; every Xbox port has them with the kit's shared code):

| Bug | Effect in FlatOut |
|---|---|
| `cpuid` lifted as a no-op | feature checks read stale registers; now answers as the Xbox's Pentium III (SSE, no SSE2) |
| `fcmovcc` lifted as a comment | 22 FPU conditional moves never happened |
| an unordered x87 compare (NaN) read as "greater" after `fcomi`/`fucomi`/`sahf` | wrong branch on NaN |
| `lahf` after an EFLAGS-writing x87 compare lifted as a comment | Lua 5.0's `ipairs` broke, the menu track loaded 5 times and memory ran out |
| a flag join of `test eax,eax` and `test bl,bl` refused (different widths) | the race-over gate read an unset flag: every race ended after 5 s |
| a jump table whose slot 0 is 0 stopped the table reader | XNET's checksum arms never lifted |
| `lock xadd`: ZF/SF from the operands, not the atomic sum | (found by review) |
| the CRT's SSE `memcpy` jumps into its own `movsb` run by register | replaced by the shared memmove body |
| a flag join of two setters of different kinds (part 2 of the NFSU2 fix) | at 60 fps the race loop's frame-time average tripped the game's quarter-speed mode: the game ran at 78 % |
| the Lua Settings table's `__newindex` (`0x40530`, registered by pointer after a jump table) never lifted | every Options change failed as an ICALL miss: the volume sliders did not move |

## Runtime bugs this game found

Shared Xbox runtime, all with tests:

- `GetExitCodeThread` read the thread's TIB: every thread looked finished, so the movie code freed a running decoder.
  Threads now have a KTHREAD-shaped object (signal state +4, exit status +0x120).
- Movies use the NV2A **video overlay** (PVIDEO): the renderer draws it, and a STOP clears BUFFER as the hardware does.
- All sound was noise: the APU read heap addresses with the runtime's physical tag (bit 26) still on.
- The APU clock lost two thirds of its frames in DirectSound's short sample-counter-off gaps; XMV paces video by
  audio, so movies ran at a third of their speed.
- `SET_VIEWPORT_SCALE` / `OFFSET` must land in transform constants 58/59 (vertex programs read them): every picture was 0.
- The colour clear value must be converted from the surface's format (R5G6B5 shadow map cleared to 0xFFFF became cyan).
- File buffers in committed extended memory (`RECOMP_EXT_VMA`) were refused by the kernel bridge: saves had no data.
- setjmp slots of returned frames, 4 KB commits on 16 KB host pages, XNET with no cable (`PhyGetLinkState`).
- Looping voices skipped their last sample each lap (`test_apu_loop_end`; found by reading, probably not the harsh engine sound below).
- Engine too loud and harsh at high revs: the DSP stand-in added the 3D bins, LFE and the reverb send dry, a race reached full scale and a -6
  dBFS limiter squashed it. Fixed with the Xbox's stereo downmix gains, a limiter linear to 80 %, per-frame volume ramps and Hermite resampling
  (2026-12-19; seeded races identical; the listening test pending). FlatOut's mono effects route to C and LFE (two routes each); race engines are
  3D voices (HRTF submix bins 6 8 7 9, slot 4 to bin 10).

## Game clock and proof

- Physics: fixed 10 ms solver steps; the race loop runs whole steps per frame from a stopwatch over the CPU counter
  (`KeQueryPerformanceCounter` = `rdtsc` at 733,333,333 Hz); every present asks for 2 vblanks (30 fps).
- The step lock gives the game's three timer reads a virtual counter that moves by the present interval at each of the
  game loop's own frame reads (the GUI accumulator and the race stopwatch). Counting presents instead let a
  host-dependent number of presents fall between two stopwatch reads (4x scale: the race 10 ms ahead at batch 23).
- One MT19937 stream for the simulation, AI, damage, debris particles, sound and Lua, seeded from `time(0)` at boot;
  the race loader shuffles the entrants with it. `FO1_SEED` reseeds it at the race load for proofs.
- Evidence: two 1x runs identical over 3,018 race frames; 1x against 4x identical over 3,019; a 400 ms host stall
  identical; real speed 66.67 s of wall time for 66.73 s of race clock.

## Picture: a wider view changed the race

FlatOut draws 4:3 only. Widening the six seen frustums (Hor+) first changed the race: the particle culler picks
emitters from the camera's frustum, and the per-emitter budget decides whether debris, sparks, dirt and exhaust draw
from the shared random stream. With the wider view the stream was 3 numbers apart at race frame 311 and car positions
differed from frame 330. Giving the particle culler the stock 4:3 bounds made 16:9 identical to 4:3 (3,018 frames);
the cost is no particles from emitters seen only at the wide sides. Generic lesson in
[lessons-learned.md](../lessons-learned.md).

## Settings

Replay-proven identical: Resolution Scale, Anti-Aliasing, Anisotropic Filtering, Effects, Gamma, Master Volume, Show
FPS, Picture 16:9. Proven as "changes the race" and stated in its help, off by default: **60 fps** (the 10 ms physics steps
stay; random numbers drawn once a picture change crashes, debris and the AI; full speed at 1x-2x on an M1 Pro, 99.3 % at
4x). No Reflections row (car reflections are cube maps authored per track and loaded with it). Detail Distance:
scaling the object cull (`0x119B00` / `0x119820`) changed nothing visible (far plane and fog decide); the game's own
LOD distances in `data/settings/lods.ini` (static objects 10/20/30 m, dynamic 35/60/100 m) and the plant far clip in
`plants.ini` (150 m, fade from 100 m) were not tried on 2026-12-17.

**Detail Distance, 2026-12-18.** Every model's LOD list is built by one append (`0x15ECE0`, thiscall: a mesh and a
float distance on the stack, `ret 8`). Callers: cars (`0x30C3B..0x315C0`), track objects (`0x66969`, `0x117D1D`,
`0x11D1E1`) and the loose objects (`0x12390C`) with `lods.ini`'s dynamic ranges (0, 35, 60, 100 m; read at `0x120A9A`);
the file's static ranges and `plants.ini` are never read. A hook that multiplied every distance by 4 (2x and 4x tried)
left the seeded race identical over 2,994 race batches, and the presented frames differed by 0.71 % at batch 150 (the
music title box) and 0.00 % at batches 600, 1,200 and 2,000. Far barrels and tyre stacks look the same: the far plane
and fog decide what is seen. The row is not offered; the hook was removed. FlatOut 2 has the same append (`0x1E0710`)
and the same result ([flatout-2-xbox](flatout-2-xbox.md)).

**Square Pixels** became a row on 2026-12-18 (on by default, the renderer's behaviour before the row): races identical
with it off at 16:9.

FlatOut 2 (same repo): [flatout-2-xbox](flatout-2-xbox.md).

## Loading bar

Drawn at `0x7A200`: fill = `[obj+0x174] / [obj+0x170]`, `+0x174` grows by a step x 0.001 each frame up to `+0x170`.
It shows time towards an estimate, not data read: with instant loads it jumps and the screen closes before it fills;
a gap at its left end is not explained. Cosmetic, open.
