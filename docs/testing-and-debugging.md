# Testing and debugging methods

Methods that found real bugs in recompiled ports. Switch names are examples from existing ports; keep the habit of one
env switch per suspect so a tester can A/B quickly. Process rules: [process.md](process.md). Speed work:
[performance.md](performance.md).

## Gates and tests

- **Smoke / determinism gate in `ctest`.** A scripted test that must pass on every change: replay recorded attract demos
  and require 0 differing world checksums, or boot, press Start on a schedule and require a non-black last frame. Pin the
  gate's settings: a gate measured in presents changes when default settings change. Run headless where the gate needs
  it (in a real window, scripted Enter presses land in different menus).
- **Instruction tests with an independent model.** For every recompiler patch or new opcode, write tests whose expected
  values come from a separate Python model (not from the recompiler's own logic). Mind quirks such as a reversed vector
  layout. Grep generated code for **every operand form** an instruction gets: an unhandled size or form can fall through
  silently.
- **Source-text tests** that pin `#ifdef` lines and addresses must be updated with the code.
- **Shipped-content test:** prove the installer image holds no game code, and prove the test **fails** on an image with
  a slice of the executable ([release-and-installer.md](release-and-installer.md)).

## Differential testing against the original bytes

Dump registers, FPU state and guest memory before and after one lifted call, run the original machine code in Unicorn
from the "pre" dump, and compare with the lifted "post". One run found a lifter bug (80-bit x87 loads lifted as 4-byte
floats) that reading lifted code had missed. Use it before reading lifted code by hand. For game logic that "half works"
(input arrives, then the maths goes wrong), also compare instruction semantics with the reference emulator's
interpreter.

## Record a drive, replay it in tests

Play the reported place once with a pad recorder on (NFSU2: `NFSU2_PAD_RECORD`). Tests replay the exact
inputs by race step (`NFSU2_PAD_REPLAY`), so the reported spot is reached the same way every time. Count a replay only
when its step log equals the recording's. A change to game logic (a lifter fix) makes older recordings replay another race.

A replay that has left the recording does not stop by itself: the game keeps stepping with input meant for another
place, writes step lines, shows a window, and sits in some menu. A growing step log or an open window is no sign of
progress. Rules (HP1 Xbox, 2026-12-19, where a split replay ran on for 25 minutes and was reported as "running"):
- Compare the replay's step log with the recording **while it runs** and stop at the first difference (the kit's
  `record_play.sh` checks every 5 s and prints `DIFFER at line N`). Report progress as "identical up to tick N", never
  as a tick count alone.
- Before saying where a replay is, compare its last state line with the recording's line at the same tick.
- A title whose menus Start presses cannot drive sets `"record_whole_session": true` in its `game.json`: the Xbox
  `record_play.sh` then records and replays pad 1 from the first read, menus included.
- Record the settings with the pad (`settings.ini` next to `pad.rec`) and start the replay with them; Tweaks change the
  world.
- A fix to anything that changes world steps under a setting (a tweak that repeats ticks, a lifter fix, a load-timing
  fix) invalidates every recording made with that setting on. Say so when the fix lands; prove the fix with a
  proof-only switch that keeps the old behaviour up to a tick (`HP1_FF_OLD_UNTIL`, `HP1_SYNC_LOADS_UNTIL`), then
  ask for a new recording.
- A recording's own VAR=value switches come back in every replay, its time limit too (`RECOMP_SMOKE_SECONDS`):
  on a loaded machine the replay is slower in wall time and the limit stops it before the end ("stopped after N of M,
  no difference"). Pass a larger limit after the recording's switches (later ones win) before calling it a split
  (Chamber of Secrets Xbox, 2026-12-20).
- A lifter fix with no difference over a replay proves only that the route did not reach the changed code. Say which
  changed functions the route ran (a probe, a hit count) before calling the fix proven.
A freeze-and-tweak mode (`NFSU2_FREEZE` with a control file, [platforms/xbox.md](platforms/xbox.md#8-tools-and-switches))
holds one moment and lets you hide, pick and override draws and show single inputs without restarting.

## Races without a person

Most racing games hold an AI driver that can take any car, for opponents, attract mode or scripted scenes. Handed the player's car
behind a test switch, it gives whole races for measuring speed, stutter and stability with nobody at the pad.

- **Find the driver:** look for a script command or debug function that puts a car under AI control. Most Wanted (Xbox 360) has a table
  of script functions with their names; `Game.ForceAIControl` takes the player's number. The hook calls it once a second in the
  main loop, with a copy of the register context (`games/nfsmw/autopilot.cpp` in its port).
- **Hook the events too:** race start, lap and finish, and the car's position every n world steps, each a line in the log.
- **Get to the race with a timed button script** (`X360_PAD` on Xbox 360).
- **Check the run before using it.** Loading times shift the menus, and the script can end in another one. A run counts only when its log has
  the race start and the car moves.
- **It is not a replay.** Two runs differ, so it says nothing about unchanged physics; for that, compare step logs of recorded input.
- Test switch only: off by default, never a row of the settings menu.

Proven in Most Wanted on Xbox 360 only (2026-12-24). In another game, look for its driver first.

## Emulator as oracle

Emulators double as debuggers and trace sources (details and options: [reverse-engineering.md](reverse-engineering.md) section 3).

| Emulator | Tool |
|---|---|
| xemu | GDB stub (`-s` / `-S`) |
| PCSX2 | built-in debugger (advanced settings) |
| Xenia (Windows/Linux only; not macOS) | instruction tracing (ITRACE/DTRACE), `--break_on_instruction`, `--dump_shaders`, GPU trace viewer |

**Trace diff to the first mismatch.** Log an ordered stream (device accesses, calls, or register checkpoints) from the
reference and from the recompiled run, then diff to the first difference. Small public projects do this (an ordered
device-access log from an interpreter and from the recomp, [sp00nznet/model3recomp](https://github.com/sp00nznet/model3recomp);
a co-simulation with deterministic checkpoints, [tamcdonald42/snesrecomp](https://github.com/tamcdonald42/snesrecomp)). We treat it as
good practice, **not** a community standard: the N64Recomp and XenonRecomp READMEs do not document it.

## Finding who touches a value

- **Read/write watches** on guest addresses (compile-time or env switches) print the writer's guest address. Use them to
  find who writes a bad value or who reads a setting.
- **Page-protection watches fail on Apple Silicon** when the guest page is 4 KB and the host page 16 KB, and the
  xboxrecomp runtime's vectored exception handler is a stub. Use a **value probe** instead: a check in the lifted call
  macro and at each function entry that reads the watched fields and prints the first call after which they went bad,
  with the guest stack. Walk back one function at a time with probes at the writer's entry (FlatOut 2: NaN body →
  quaternion blend → keyframe → decoder → bit reader, in five runs).
- **Wild-call and crash logs** print the guest return address, registers and the last ~16 indirect-call targets. That
  names the culprit at once.
- **Watchdog:** dump the main thread's guest stack after N seconds to find the wait loop of a hang. `sample <pid>` also
  shows it on the host side.
- **Call-chain log of a file open** (a path-substring switch) shows who requested a file.

## Rendering bugs

| Method | Use |
|---|---|
| **Draw bisect** | Skip draws (or pixel shaders by hash) in ranges and see what disappears. Finds which draw paints a region |
| **Render-target and texture dumps** | Dump shadow maps, post buffers and decoded textures before guessing at a picture bug. Keep dumps sparse |
| **Count draws before blaming culling** | Count a mesh's draws per frame by attribute set. A rug drawn in all 899 frames meant the renderer was wrong, not portals |
| **Black screen** | All draws present = the renderer lost them (a surface rebuilt or cleared mid-frame). One or two draws with zero vertices = the game drew nothing (game logic) |
| **Flat grey or pale patch with straight edges** | Usually missing geometry showing something behind it (sky dome through a missing tree), not a texture or water bug. Find the draw by skipping pixel shaders; ask why the draws that should cover it are gone |
| **Drop every draw that samples one texture** | A switch that takes a texture address (an Xbox port's `RECOMP_MTL_SKIP_TEX=<addr>`) shows what a shadow map or effect texture is responsible for in one A/B |
| **Paint a suspect state red** | A debug run that paints the border colour red showed which stages sampled with border addressing. A "shadow" that moves with the camera: check stages that sample render targets with border addressing |
| **Log rare features once per run** | Border addressing, depth mode, fog, tiling masks: a new title's first log shows what it uses |

## Same-frame split-screen A/B

For flicker and cuts, two separate runs never line up camera positions. Build a temporary debug variant that draws the
**left half of the screen with the old rule and the right half with the new one**, and take a shot only on frames where
a log condition holds (for example a triangle with a vertex in the near slab is on screen). It shows the defect and the
fix in one image. Keep the patch as evidence, do not commit it.

## Same-frame A/B of a setting or effect

For a picture row (filter, bloom, widescreen, resolution): shoot the same game frame (a frame number, a scripted pad, a
fixed window size, a throwaway HOME) with the row on and off. **First run twice with equal settings: the two shots must
be byte-identical**; if not, the run is not deterministic and no difference means anything. Then the difference is the
row alone; record the mean absolute difference per channel (0-255) at a menu frame, a loading screen and a race frame,
and look at the picture. A row whose effect cannot be seen or measured does not ship.

## RAM diff to prove a hack leaves gameplay alone

A projection or GTE hack (widescreen) must not change game state. Gate it to the gameplay function with a recompiler
hook so menus keep their layout, then dump RAM at fixed frames of the same scripted drive with the hack on and off.
Only the render buffers (GPU packet lists: vertex positions, packet links) may differ; car, AI and timer state must be
equal. Report the number of differing words and their address ranges.

## Determinism gate for a host-timed game

A PC game whose world tick runs on its own timer thread decides on the host how many ticks fall between frames. The
NFS5 PC gate (2026-12-09) became bit-exact with test-only aids, the game unchanged without them:

- **Lockstep:** the timer thread runs n ticks per race frame at the frame's top, and the frame waits until they have
  run to their end.
- **Clock phase:** runs reach the race at any phase of the game's clocks; run them on to the same phase (the tick before
  a control sample) before the first frame. Aligning at the first step was one step too late.
- **Randomness:** `srand(time)` from a fixed clock, `GetTickCount` fixed for its known callers, and the C library's
  `rand` from a test seed during the race set-up (its state depends on menu particles drawn before).
- **Hash identified state** (each car's position and orientation through the game's car table), never an unchecked
  range; log it per tick, freeze at a tick and compare every pixel too.
- Run each pair alone and record the load: runs at load 100-116 lost scripted menu clicks and never reached the race.

Result: 5 of 5 pairs equal in every logged hash and every pixel; one pair each on two other builds of the game equal,
with the same hash at the same tick.

## A deterministic cutscene fast-forward

A skip that runs the game's passes faster than the display (several passes per flip, hidden ones not presented) is
still a frame-locked world: each pass is one step. It stays replayable only if nothing a pass waits on comes from host
time. CoS Xbox (2026-12-20) had two such inputs:

- **Loads between a cut's parts:** the loader moves one state per pass, set by read callbacks on a worker thread, so
  the gap's length in steps was the disk's wall time in frames (2 of 20 replays split by one step; a simulated slow
  disk split every time). During the skip, each pass waits until the loader's tracked callbacks have run (counted out
  before the read is issued, back in after the callback; a missing one costs one logged timeout).
- **Sound blocks** stayed on the wall clock of the moment the skip started; restart them on the skip's own clock.

Prove it with a slow-disk switch and stalls inside the skip, not only plain replays. A recording made before the fix
can split for reasons a replay never shows (a sound state of the live run): say "identical up to tick N".

## Proving a frame-rate mode equal to Original

How NFS5 PS1's 60/120 lost its "experimental" mark (2026-12-09):

1. Dump RAM at equal race steps (not frames) at Original, 60 and 120 over a whole race (here 34,000 race-clock units:
   the opponents' 3 laps and a 4th).
2. Leave out the words a picture writes, then classify every remaining differing word.
3. A control run with only the emulation speed-up and no extra pictures: words it changes with the same values are
   timing (sound voice allocation, CD/GPU queue positions), not leaks.
4. For the rest, a read-trace build lists the words the race step reads before writing that differ from Original
   (the step's inputs), and the words an extra picture writes that the true picture then reads. A temporary write
   watch names the writer.
5. Fix each leak, repeat until no word is unclassified; check the cars' matrices at every dump and the lap records'
   change steps and values.

The leaks found: a field number the pacing noted only at 60/120 (after a switch every step ran one field early), and the
chase camera running inside each picture (extra pictures moved its follow state and halved its motion, which the step
reads for the cars' sounds). Restoring only the camera's motion words mid-step was not enough; the whole controller and
camera struct had to be saved and restored.

## A/B with one binary each

Let the test script take the binary from an env variable (for example `GAME_BIN=<path>`), same script, same HOME, old
versus new. For "it feels slower" reports, first diff the two settings files; a launcher may start with default settings.

## Races

- **Run many instances in parallel** (about 6 at a time; each runs slower) to shake out races. Count failures over 50+
  boots before calling a race fixed.
- Stress input hotplug with a virtual pad that attaches and detaches every N ms.
- Randomly appearing one-frame glitches in busy scenes only: A/B with guest memory-ordering on (acquire/release
  loads and stores) first; it is the cheapest discriminator ([macos.md](macos.md)).

## Crashes and hangs

- After any abort (rc 134) or crash, read `~/Library/Logs/DiagnosticReports/<binary>-*.ips`.
- Silent exits on unimplemented imports look like crashes to the player: grep the log case-insensitively and prefer a
  loud, named failure plus an opt-in "continue anyway" switch.
- Treat an unresolved-indirect-call line just before a crash as the lead (a skipped call can unbalance the stack).

## Reference emulators and their limits

Xenia (Xbox 360; needs Windows or Linux, does not run on macOS; active fork [xenia-canary/xenia-canary](https://github.com/xenia-canary/xenia-canary)), xemu (Xbox) and PCSX2 (PS2) (both run natively on macOS): read their source for every missing kernel or GPU behaviour, and compare
frames of the same scene.

- They have their own bugs (a face garbled in an xemu cutscene; PCSX2's own blending can over-brighten). A reference
  frame is evidence, not truth.
- Do not assume a defect is "probably fine" without a console or emulator reference.
- A read-only agent that audits the renderer against the emulator's source, area by area but **only for the states the
  game actually uses** (count them in draw logs first), found a root cause (a per-vertex depth clamp) that the fix agents had missed.
- xemu's GDB stub can be scripted, but emulators cannot be driven headless by an agent for pad input or frame capture, so
  the tester records reference runs.

## Graphics and profiling tools on macOS

| Tool | Use |
|---|---|
| **Xcode Metal frame capture** | The GPU debugger on the Mac. RenderDoc has no macOS/Metal support; use Xcode Metal frame capture |
| **Vulkan SDK validation layer** | The macOS Vulkan SDK bundles the loader and the Khronos validation layer. GPU-assisted validation and DebugPrintf are not available there *(from search results; unverified)* |
| **MoltenVK capture variables** | `MVK_CONFIG_AUTO_GPU_CAPTURE_SCOPE` and `MVK_CONFIG_AUTO_GPU_CAPTURE_OUTPUT_FILE` start a Metal capture; `MVK_CONFIG_DEBUG` adds checks. Names and values vary by MoltenVK version: read the version's `MoltenVK_Runtime_UserGuide` |
| **Instruments, Metal System Trace** | Per-frame CPU/GPU timeline (the Game Performance template) for [performance.md](performance.md) |
| **ASan and TSan** | Run them in **separate builds and runs**; they cannot be combined. TSan finds guest-thread races, ASan the host runtime's memory errors (guest memory itself is one big mapping) |

## Reading recordings (ffmpeg)

- **Contact sheets:** 1 fps overview first, then 3-6 fps around a suspect moment; crop regions. A recording may be
  2880x1550 or similar; downscale for the sheet.
- **Locate the tester's screenshots** inside the recording (1 fps frames, small thumbnails, least absolute difference),
  then look at 4-6 fps around it. A defect that comes and goes with an almost still camera points at precision or
  depth, not at missing geometry.
- **Correlate video time with log timestamps** (hitch lines, movie lines, monotonic seconds) before blaming a cause.
  An FPS overlay of "fps / worst frame ms" shows host stalls.
- **Grade by looking first, then by numbers.** A "differs from both neighbours" flash count over a whole recording flags
  every particle burst and motion blur (thousands of hits, almost all intended effects). Use counts only to choose
  candidate times, then view frame triplets. Before believing "frames alternate", measure the frame-to-frame shift
  (phase correlation of a horizon band).
- For 1-2 frame brightness spikes use `signalstats` (YAVG).
- **Movies:** compare screenshots every 0.2 s (md5) against the source decoded by ffmpeg, not by eye.
- **Audio:** dump exact output PCM and classify 10 ms windows by high-frequency/RMS ratio (music about 0.1-0.3, noise
  about 0.9) to find screeching or a wrong source address.

## Windowed pacing

Method used on 2026-12-09 for ten games (five PC, five PS1) at Original, 60 and 120 in a real window on a 120 Hz screen:

- Script the installed app to a race; record 15 s of its window with ScreenCaptureKit by process id. A shown picture is
  a complete frame whose hash differs from the one before; late = interval over the target interval plus 8.4 ms (one 120 Hz refresh);
  hitch = 50 ms or more.
- ScreenCaptureKit delivers at most about 111 frames a second and drops frames (gaps of 1-4 s) under load, so above
  about 110 it gives a floor. The runtime's own present trace (each shown picture with its present time) is the
  reference; the PS1 runtime has one, the PC host only in one game.
- Log the game's FPS counter beside it: a counter far above the capture (133 vs about 95) means pictures are made and
  not shown.
- Record the 1-minute load average with every row. Parallel sessions kept it at 5-115; rows at high load were re-run.
- Install all the DMGs into one throwaway HOME: that is how the PC/PS1 name clash of one game was found.

## Finding the cause of a hitch per thread

A frame of 100 ms is a symptom with many possible causes. Sample, do not guess (HP1 Xbox, 2026-12-20):
- `RECOMP_HITCH_PROF=<file>` (off by default; `mac_perf.m`) takes every thread's stack once a millisecond while a flip is
  25 ms late and writes them for each frame of 50 ms or more. The profiler reads the threads' stack frames with `vm_read_overwrite`.
- `tools/hitch_report.py <binary> <file>` symbolises them per thread: leaf, first own frame, guest function, kernel call.
  Rank the causes by the share of hitch frames they explain, fix the top one, run again.
- Take frame intervals from `RECOMP_FRAME_CSV` after the boot's first 300 flips; report frames over 33.4 ms, 50 ms and
  100 ms, time in frames of 50 ms or more, p95 / p99 / p99.9, and the game thread's share of a core. Alternate the builds
  (A B A B), at least two or three runs each, hold the game lock, and say what else was running.
- Frames the game makes long on purpose (a hidden cutscene fast-forward pass, a front-end sleep) show up in the profile
  as waits in the game's own code: do not count them as a regression.
- Separate "GPU-bound" from "stutter": at 8x the GPU took 10-12 ms a frame, and 123-168 ms in the heaviest room.

## Counting a proof

- A replay check counts only at **full length** ("IDENTICAL: N ticks" with N the recording's length). A run cut short
  by a time limit, a pause for memory sampling (`heap`, `vmmap`, `leaks`: the replay leaves the recording about 20 ticks
  later) says "identical up to tick N", not "identical". Say which bounded runs are bounded.
- Shots at fixed steps that differ between two builds are not yet a regression. Compare them also with **two runs of the
  old build**: if the old build differs from itself at the same steps, the difference is a host-timed effect (a ghost's
  translucent effect, a cutscene's camera and fades) and not the change. Mask the FPS counter out first.
- Write down which shots differ and where (here: only where water is). "123 shots, 100 differ only in the FPS counter,
  23 only at the lake" is a proof; "looks the same" is not.
- A fix that no recording reaches (HP1's 35 `imul` sites are data; Chamber of Secrets' replays draw only texture modes 0
  and 1) is proven by unit tests only; say that.

## Keep a "ruled out" list

Write down every suspect a run or tester A/B ruled out, per game, with the switch used (for example: dynamic texture
copies, vertex copies, occlusion, untiled rendering, upscaling, each still flickering). Later sessions then do not
repeat them. Mark a suspect as ruled out only for the symptom and scene it was tested on.

## Measure before claiming

- Put timestamps on both events before calling them related (a "movie pause" was a busy-wait stopwatch after the movie).
- Compare game time with wall time before saying a fast-forward works.
- Compare the same frame before and after a renderer fix.
- Log flips per second before looking for a frame cap.

## Test harness habits

- Scripted pad input with button and stick tokens (sticks also drive title menus where a scripted D-pad does nothing);
  load saves that way, on an APFS clone of the game folder, never the tester's saves.
- Dev warps (start level plus start point) to reach a scene. Without a start point the player can land outside every
  room and only objects draw: not a renderer bug.
- A scripted run whose settings file lacks a "last seen version" field may open a "What's new" screen that eats input.
- Two game instances at once slow both; scripted timings slip. Measure GPU time on an otherwise idle Mac.
- Frame dumps fill the disk; later dumps then come out black. Delete test clones after use.
- Screen-capture tools need Screen Recording permission and grab the desktop: use the runtime's own frame dumps
  ([macos.md](macos.md)).
- A frame dump slows the game, which can hide timing bugs: for flicker, use a recording.
