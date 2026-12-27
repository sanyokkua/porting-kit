# Need for Speed: Underground 2 (Xbox)

| | |
|---|---|
| Platform | Xbox, see [Xbox notes](../platforms/xbox.md) |
| Engine | EA Black Box: [nfs-blackbox](../engines/nfs-blackbox.md) |
| Region / edition | USA, title id `0x4541005A`. PAL would need its own lift; the port has none |
| Built on | the kit's shared Xbox code since v0.2.4. Version 0.1.x: myUdav4iik/nfsu2-ios `85d2cbf` (nfsu2-sw v0.5.13 by antoxa2584x + Apple host `src/apple/` + `nv2a_metal`) and the xboxrecomp lifter; engine patches from another NFSU2 port |
| Public repo | github.com/sanyokkua/nfsu2-xbox-port |
| Latest release | v0.2.5, 2026-12-27 (picture and sound settings, experimental HDR, a rare stop before the opening movie fixed). Before: v0.2.4, 2026-12-24 (the shared code of the kit). v0.2.3, 2026-12-21 (HP1 sync). v0.2.2 2026-12-20 (CoS speed fix). v0.2.1 2026-12-19 (FlatOut backport: lifter, kernel, renderer, sound, the three-zone menu; Xbox Live account creation still quits by design, `RECOMP_DASHBOARD_LAUNCH=exit`). v0.2.0 2026-12-17 (the kit migration). v0.1.5 2026-11-28 (Frame Rate help text). 0.1.0 2026-11-19, 0.1.1 11-23, 0.1.2 11-24, 0.1.3 11-25, 0.1.4 11-26 |
| Migration to the kit's installer, overlay and own code | done (2026-12-15 to 2026-12-16), released as v0.2.0 on 2026-12-17. Method: [migration.md](../migration.md#removing-other-ports-code-the-clean-room-rewrite), model: [NFSU1](nfs-underground-xbox.md#the-migration-to-the-kit-in-short-v020-2026-12-14-to-2026-12-15) |
| Role | one of the eight Xbox ports on the kit's shared code (`shared/`, named in each `kit.lock`). Until 2026-12 the others copied from here |

## The migration to the kit, in short (2026-12-15 to 2026-12-16)

The second port moved after the NFSU1 pilot, in the same order. Released as v0.2.0 on 2026-12-17.

1. **Installer and overlay:** the kit's SwiftUI installer and ImGui overlay replaced the bash/JXA installer and the
   Settings window; the game's saves moved out of `game/` (`UDATA`/`TDATA` of title id `4541005a`). Two template
   installer bugs surfaced here and were fixed in the kit ([release-and-installer.md](../release-and-installer.md)).
2. **Own code:** the Mac host, the Metal renderer and effects, the kernel and timing, the pushbuffer executor, USB and the
   hooks were rewritten clean-room; the recompiler (xboxrecomp) and the audio chip code stayed.
3. **Lift:** one extra seed was needed (`0x150106`), and a byte table after the jump table of `sub_002571EC` decodes as
   code: stubcheck gained a reviewed `TABLE_MISDECODE` class (generic lesson in [pitfalls.md](../pitfalls.md)).
4. **Game clock:** the Xbox step lock (30 Hz races, the Xbox's own tick sequence), proof tools, 60 fps as a Tweak
   (sections below).
5. **Picture and rows:** Picture shape, a Wide view row, Detail Distance, Motion Blur and Car Reflections rows
   (Every frame), game-side Options > Video rows, hold-A movie skip, volumes kept across starts.

## Speed

The same shared steps as in [Underground](nfs-underground-xbox.md#how-it-got-its-speed): step lock, even pictures, draws that wait for their
shader, less work per vertex. What was measured in this game (M1 Pro):

- **Scale:** at 30 fps 6x is the highest step that held; 8x gives about 29.4 fps with about 1.2 GB, and the game runs about 2 % slower with it.
  With the 60 fps tweak: see "Longer play" below.
- **The first race on a new Mac still stops for shaders** (open): with nothing stored 4 frames over 40 ms in 40 s, the longest 213 ms; from the
  second start on none over 34 ms, because the recorded programs are built before the game begins. Only shaders built at install would remove it.
- **Car Reflections "Every frame"** costs little: 5.06 to 6.88 cube faces a frame, GPU 3.79 to 3.95 ms at 1x; step logs identical.
- **No gain:** the HP1 stutter fixes (0.2.2 against 0.2.3 equal, 30 fps, no late frames) and the lock order fix (0.2.4 against 0.2.5: 30.00 and
  29.99 fps, 99 % within 33.7 ms).

## Hooks and addresses (NTSC-U `default.xbe`; addresses are for this XBE only)

Marks: **[code]** read in the disassembly, **[log]** seen in a run, **[inferred]** concluded, not proven.

| What | Address | Note |
|---|---|---|
| main loop (front end and races) | `sub_0018A8C0` | one pass per presented frame; `dt` is the CPU counter's time of the previous pass [code] |
| step | `sub_001890C0` | takes `dt` in seconds, makes ticks (1/3600 s) and the carry [code] |
| title's counter | `sub_0004ADA0` | `rdtsc` shifted right by the value at `0x3E434C` (5 here) [code] |
| game clock | `0x428A20` | 1/4000 s, advanced in `sub_00184150` after the world update [code] |
| step floor | float at `0x428EE8` | 1/60 s; 1/30 s during scripted camera sequences (the race intro) [code, log] |
| video standard flag | `0x3A4C50` | non-zero = NTSC (the first fact sheet had it backwards) [code] |
| random state | `0x38E094` | one xorshift state; seeded once at boot in `sub_00189220` (counter plus `0x12345678`); never re-seeded per race [code] |
| opponents and grid | `sub_0014AED0` | draws from the shared state at the end of the front end [log] |
| race setup | `sub_001FA720` | draws the race's own seed, places cars and traffic [log] |
| pad read | `XInputGetState` = `sub_00337EEC` | one caller (`sub_001C2270`) [code] |
| game flow | `0x428E34` | 3 front end, 4-5 loading, 6 racing, 7 leaving [log] |
| world clock | `0x3A4C74` | world steps; stops in the game's pause menu; stands in for a race timer, which was not found [log] |
| scenery LOD size | `sub_001C6900` | only caller `sub_001C69C0` [code] |
| car LOD tables | `0x35EBA4`, `0x35EBB4`, `0x35EBC4` | read by `sub_0020BC50` and `sub_00204D60` only [code] |
| projection | `sub_000A33F0` | reads video flag bit 0 (`0x3EA5DC`) every frame, so the picture shape can change live [code] |
| HUD side shift | `sub_0013A3C0` | moves each object of a HUD package by -106.67 / +106.67 at 16:9 [code] |
| saves | `UDATA` / `TDATA`, title id `4541005a` | |

## Game clock (what the step does)

- **Model:** one variable step per presented frame, from the CPU counter, in the front end and in races. Same family as NFSU1 ([engine
  page](../engines/nfs-blackbox.md#the-two-game-clocks-underground-and-underground-2-xbox)), but there is no 1.0167 factor: a rounding carry ties
  the 1/4000 s game clock to `dt` exactly. Ticks are `(int)(t x 3600 + 0.5)` with the floor 1/60 s (1/30 s in camera sequences) and a cap of 3
  units.
- **Xbox reference [inferred]:** a race flips every 2 NTSC vblanks, so `dt` is 1001/30000 s and the replayed tick
  sequence is 120/121 ticks a step (mean 120.4667; the front end steps 60 ticks). On a console that never misses a
  vblank the game clock runs at 1.0000 x wall time and the simulation at 1.0029 x. A Mac's 60.00 Hz vblank gives a
  locked race 30.00 steps a second, simulation 1.0039 x (0.1 % faster than an Xbox, as NFSU1).
- **The lock (default):** `dt` is the title's last flip interval in NTSC vblanks, the title's own code makes ticks and
  carry, flips are paced to the vblanks the steps owe (a pause, never a burst). The carry and the 60 Hz remainder are
  zeroed at the first race step so every race starts in the same phase. Seen in logs: every race step's ticks equal the
  replay (23,459 steps in five runs).
- **A step clock** gives the counter readers that feed game state a counter driven by the steps (on the step thread, in
  a race): the collision support search's tag (`0x1BA1C7`) and a car sound object's timers (`sub_0006D910`). All other
  readers (profiling, streaming, statistics, audio stamps) keep real time. The readers were classified by tracing; the
  `rdtsc` sites inside libraries (D3D and others) were not probed.
- **Pause:** test the **world clock**, not the race intro's camera words: those stay set until about 3 s after the green light, so a menu opened
  in the countdown did not pause. Start is sent whenever the clock runs, and pressed again during the intro, which ignores it. The overlay opens
  the game's own pause with Start when the world clock moves; NFSU1's pure decision function is reused unchanged. The timer watchdog of NFSU1 was
  not ported (no reference found in this XBE); the race end, split screen and career were not checked.

## Determinism (proof tools, off for players)

- **Result [log]:** with a fixed seed and a race-step-keyed pad script, two Quick Race runs are bit-identical over 7,554
  race steps (all 16 cars, the random state, the clocks), also with a 250 ms host stall and at resolution scale 4x
  against 1x. Every racer completed at least one lap in the compared range. One track, one car, one input script.
- **Two host-timed inputs had to be removed:** (a) the sound code (about 19 draw sites) and one car-render particle
  emitter (`sub_00203150`) draw from the game's one random state on real-time moments, so a race's random sequence
  depended on audio and render timing; (b) the length of the race load (how many steps stage 6 waits). The proof mode
  gives sound and the emitter a random state of their own, sets the game clock (`0x100000`) and the 60 Hz counter at the
  race setup, seeds the state where the opponents are picked and again at the race setup, and waits a fixed time at
  the setup. The emitter's cause (why it draws a host-dependent number of times) was not found.
- The separate random state and the fixed race start are **proof-only** (`NFSU2_SEED`). Players run the title's own code: their race seed comes
  from the boot counter, so every race differs anyway. Whether the absolute game clock changes a race when left free was not tested.
- Settings meant to be "drawing only" gave identical step logs [log]: resolution scale 1x against 4x (7,553 steps),
  Motion Blur On/Off and Car Reflections On/Every frame (4,500 or more steps, at 1x and 4x). Picture shape and
  Detail Distance were not compared by step logs in the notes read here [unverified].

## Frame rate

- **30 (default):** the Xbox's own step sequence.
- **60 fps** is a Tweak marked "changes game", off by default. One vblank per step gives 60 ticks every step; the intro
  keeps 2 vblanks (floor 1/30 s), otherwise it would play at double speed. Measured against the 30 lock [log, one
  track, one car, one script]: 60 steps a second, simulation 1.0000 x wall time on a 60 Hz display, so the game runs
  **0.39 % slower in wall time** than the lock; the one racer that hit nobody in either run (an AI car) reaches 100 km/h about 2.6 % later
  (8.341 s against 8.131 s) and 60 km/h 5.9 % later; its first lap takes 0.46 % less time. A
  collision happened at 60 and not at 30 (about 14.5 s in), after which the race diverges completely (the player's first
  lap 125 s against 111 s). That divergence is chaos after a different contact, not a steady physics bias, and the
  wording of the Tweak says so with the measured numbers. 60 mode is itself deterministic (identical over 15,149 steps).
  Not measured: a clean straight line (top speed, braking), other cars, the manual gearbox.
- **120 fps is not offered.** The title floors each step at 1/60 s: a 1/120 s `dt` is raised to 1/60, which runs the
  game at 2x [sim]. A 120 mode would have to override a floor the title rewrites at every camera sequence and race
  setup, and the 60 Hz counter (at least 1 a step) would run at twice its rate; its readers were not traced. Possible
  in the arithmetic, not prototyped, not run.

## Picture shape

- **The title's own widescreen is Vert-** [code, frames]: at 16:9 the horizontal angle is the 4:3 one and the vertical
  angle shrinks (a 4:3 picture shows the same width with more height). Its 2D is drawn 853 wide and squeezed into 640; the
  HUD's side objects move to the 16:9 edges.
- The device reads the video flags once at creation, but `sub_000A33F0` reads bit 0 every frame, so the shape changes
  live; the HUD packages already loaded are shifted again by the difference. The game calls its HUD shift (`sub_0013A3C0`) only while its
  widescreen byte is set, so a race loaded at 4:3 and then switched kept its HUD in the middle: the port keeps the byte set, and at 4:3 only
  records the package.
- Rows: **Picture** (4:3, 16:9, Screen) and **Wide view** ("Game's own", "Hor+"). The default is the game's own view (since 2026-12-16). Hor+
  scales the camera's angle word so the vertical angle stays the 4:3 one and the horizontal one grows; the car LOD
  focal length widens with it. Checked: projection words at three shapes, frames; not checked under Hor+: culling at the
  picture edges while driving, cut scenes. Shapes other than 1.547 (display here), 4:3 and 16:9 were not run; split
  screen and the front end at `Screen` not checked by frame.

## Other findings

- **Detail Distance** (scenery size from `sub_001C6900`, car tables divided by the factor): live and exact (x1 equals
  the title's own values); at x8 about 650 more scenery sizes a frame pass the top cut-off; no visible pop-in was found
  to compare, so the effect on a frame is not shown. Whether the two car functions that read the tables feed anything but
  the model choice is not settled [unverified].
- **Motion Blur:** the title's speed blur is one blend draw per frame from a 320x240 target, starting near 58 mph with a
  weight growing with speed (at most 31/255 up to 90 mph). The 0.1.5 skip matched other targets and never fired
  [inferred]. The new row drops exactly that composite, found by its blend mode (constant alpha) and its 320x240 source, not by an address.
- **Car Reflections:** the title redraws cube faces 1-3 every frame and 0, 4, 5 every other frame; "Every frame" sets all
  flags. 0.09-0.26 % of pixels differ, on the car only.
- **Movies:** the lifted VP6 decoder is fast enough (FMVOpening 2.8-3.2 ms a frame); holding A for 1.5 s skips a movie.
- **Volumes:** the six levels are floats in a block at `0x406CE8`, handed to the audio manager by `sub_00076A70`;
  saved in the port's options file and put back once at start. The profile-load hand-over is written, not seen run.

## Disc facts

- `default.xbe` SHA-1 `428b5a70b9400f19cc5be7679db6c72a6f80a1c9`, 4,038,656 bytes (USA). Disc check: title id and section digests
  (`games/nfsu2/game.json`, `mac/xbe_check.py`), as in the other Xbox ports. Lift: 20,634 functions, 83 C files, 129 MB, 2 min 23 s (capstone
  5.0.7, `capstone<6`); stub check 27 stubs, no real code.
- Player folder `NFS Underground 2/{game,player,saves,cache,logs}`, made by the host (`apple_player.c`), no launcher
  binary; cwd = `player/`.
- No newer upstream commit exists anywhere (another fork is older, iOS-only).

## Engine patches of version 0.1.x ("clean" = original assets only, any engine tweak fine)

History: removed in v0.2.0, with the folder `docs/upstream-patches/`.

26 patches of another NFSU2 port, minus the asset ones. Dropped: 0005's HD texture loader file, 0010's texture hunks, 0024/0025
(Ukrainian strings and Ukrainian fonts). Kept: 0005's Metal hunks (0016/0017 depend on them). `git am --3way --exclude=<path>` applied 24;
the record in `docs/upstream-patches/` holds 27 patches (the port's own included; the last makes F1 open Settings).

## Problems found and fixes

| Symptom | Cause | Fix |
|---|---|---|
| x87 80-bit loads wrong | lifter | m80 fix, 16 loads (0.1.1) |
| Chamber of Secrets engine fixes | backport | border colour, LB/RB, press latch, handle lock, read-after-close EOF, wake hand-off, feedback copy; stub check (272 seeds); pad hotplug abort (0.1.2) |
| (no visible change on a menu-to-race route) | PoA/CoS backports | MSL 3.0 shaders (3 programs 194 -> 57 ms); round-5 renderer fixes (depth clamp per pixel, clip-range cull, stencil op 0 = ZERO, rounded alpha test, no fixed-function normal flip), each with an off switch; P8 textures hashed in full; video standard NTSC-M (0.1.3) |
| EA logo fade-in frames missed (8 in a row, ~0.25 s) | sampled texture hash on linear textures (VP6 frames) | hash linear textures in full; 0.21 ms a movie frame (0.1.4, from Goblet of Fire) |
| (none seen here) | GoF's first full-screen frames filled only the top-left part | `present()` lays each frame out in the drawable's own size after `nextDrawable`; a probe never saw a mismatch in NFSU2 (0.1.4, taken as shared code) |
| Goblet-of-Fire lifter/kernel additions | | left unmerged: no SSE op they add is reached, no timer import |

- **Stop before the opening movie (2026-12-27, 0.2.5; rare, old):** the main thread takes the streaming lock `0x42876C` and then a file queue's
  lock (`sub_00186D00`); the file thread takes them the other way round, because `sub_002535AC` runs a callback at once, inside the
  queue's lock, when the operation is done already. The hook takes the streaming lock first for the callbacks `0x185A10` and `0x183B70`.
  With the file thread held at that place: 5 of 72 starts stopped without the hook, 0 of 48 with it.

## Found in real play (2026-12-16/17)

- **Lifter flag join** (the largest find): Spinners and Split Hoods were open in the shop (`sub_00146150`) and `sub_001CB460` never skipped
  streamed sections, because the lifter branched on a never-set `_flags` variable. 41 functions changed (10 + 31). Details and the fix: [xbox.md
  section 4](../platforms/xbox.md#4-lifter-bugs-found-so-far-check-every-new-title-for-the-same-class). How it was found: a part category was
  open that the old 0.1.5 build kept locked with the same save; comparing with the old build on the same save pointed to the code, not to the
  renderer. After the fix the seeded proof race starts 4 game steps (534 clock units) earlier; races recorded before no longer replay the same
  race. The NFS Underground (Xbox) port got the fix in its version 0.2.1.
- **Pad record and replay** (`NFSU2_PAD_RECORD` / `NFSU2_PAD_REPLAY`): a race is played once, tests replay its inputs by
  race step to reach the reported spot ([xbox.md section 8](../platforms/xbox.md#8-tools-and-switches)).
- **Freeze and tweak:** a render debug tool for draw-level causes without restarts (no longer in the port;
  [what it did](../platforms/xbox.md#8-tools-and-switches)).
- **Road light and shadow edges:** the game's own drawing was proven equal to 0.1.5 (shader math, combiner
  words, vertex program, constants, the headlight cone texture bytes at all 4 levels, sampler state). Round 3 found the
  cause: the port's own **screen-space ambient occlusion** (Effects: Bloom + AO), not the game. Switching Bloom +
  AO to Bloom at the same spot removed the bands. The AO pass predicts the surface around each pixel from one-pixel depth
  steps with a guessed near/far (0.5 / 10000); on long, flat, grazing road the prediction is off, so clean road counts as
  hidden, in patches that follow the road's triangles. A plane prediction in stored z/w left a grey band, so AO was
  **removed** (Effects: Off / Bloom; a saved `ssao` becomes `bloom`). The long way round (draws traced to baked vertex colours, instancing off, two
  renderers read side by side) would have been saved by switching the port's own effects off first.
- **Comparing with a build that has no step lock:** the same replay ran 0.8 to 7 m off there, so steps did not match. Pair pictures by the
  camera's eye position instead.
- **Pictures of one step can differ for a reason of the game:** it draws only some faces of the car's reflection each frame, and how many frames come
  before a race varies. With all faces drawn every frame 6 pictures in 2 runs of each build had no differing pixel.
- **Hor+ changes races slightly** (the game handles traffic it can see differently). Physics are unchanged;
  the default is the game's own view and Hor+ is an option marked as such.
- **60 fps:** cars take about 3 to 6 % longer to reach 60 and 100 km/h in the benchmark race; physics steps are half-length.
- **Race start moves with load timing** (a fraction of a moment earlier or later), so traffic can differ run to run even
  with the same seed; the player car and physics are not affected. Proof runs must check that the race starts at the same
  step (the clock at race step 0 differed by 67 or 134 units between runs).
- **Menu pause through the overlay is exact:** identical race to the pad Start pause, at 30 and 60 fps.

## Longer play (2026-12-17)

- No glitches in about 15 minutes of free roam, shops, a drift race and Career races (frames checked every 6-20 s).
- With AO removed the road bands are gone.
- **60 fps on an M1 Pro** (full screen, Screen, Hor+, Bloom): 3x a steady 60; 4x 60 except in thick tyre smoke (burnout),
  where it falls to about 30 for a moment; 5x and 7x fall below 60 more often. Read during play, not a bench.

## Settings overlay rows of version 0.1.x

Today's rows are in the port's player guide and in `games/nfsu2/options.cpp`. History:

**Display:** Display, Resolution Scale, Frame Rate (restart). **Graphics:** Anti-Aliasing, Anisotropic Filtering, Square
Pixels, Car Reflections, Draw Distance, Gamma, Effects, Motion Blur. **Audio:** Master Volume. **Input:** Vibration,
Keyboard as Controller (restart). **Advanced:** Performance Overlay, Logs. 120 fps needs Resolution Scale 2x or less.
NFSU1/NFSU2 draw real 16:9, so the game is told it has a 16:9 TV (`RECOMP_WIDESCREEN` stays 1 here; with 0 the picture is
stretched 4:3). Overlay audit 2026-11-28: all 16 rows reach the game; Motion Blur is kept but unproven (a scripted race
never passes 64 mph, so the skipped composite never fired); 120 fps is not reachable at 4x because the GPU alone takes
13-14 ms a frame, so the Frame Rate help now says 2x or less. See [settings overlay](../settings-overlay.md).

## Verified

Races at 60 fps, stable (0.1.0). 0.1.5: DMG 5.2 MB, `dmg_no_game_code` PASS, headless clean install 225 s on a loaded
machine (3 min 42 s at 0.1.0), app 29 MB.

## Lessons and pitfalls

- Frame dumps: `RECOMP_FB_DUMP` reads guest memory and is black under Metal; use `RECOMP_GL_DUMP=<prefix>,<every n>`.
- Gate every change with `tools/smoke.sh` (75 s in a throwaway HOME on an APFS clone of the disc, START every 2.5 s; checks
  a clean exit and a non-black last frame).
- zsh does not split `$VAR` into words (`AM="git am -q"; $AM p` fails): use a function.
- `env -i PATH=/usr/bin:/bin` has no `/usr/sbin`: `sysctl` was missing and `xargs -P ""` compiled nothing.
- Empty disc files share one SHA-1, so the no-game-code test ignores disc files under 64 bytes.
- sdl2-compat loads `libSDL3.dylib`: the deps folder needs that symlink, or the dev build aborts with an empty log.
- `publish_check.sh | tail` hid a failed check: run checks unpiped.
- A file made by an editor tool is not executable: `make_dmg.sh` sets 755 itself.

## Open

- Not proven: whether the Xbox draws the same hard road-light edges (no console capture).
- **Fog:** the road program writes its fog value to `oFog.w`, the shared translator reads `oFog.x`, so the final combiner gets 0. Reading `w`
  changed the road only slightly. Not compared with a console, not changed ([Xbox renderer](../platforms/xbox.md#6-renderer-nv2a-on-metal)).
- One stop in the first movie, apart from the lock order above, is not explained.
- Not proven: the emitter's cause, the PAL branch of the clock (never run), the pause at the race end, split screen,
  a career race, other tracks for every number above.
