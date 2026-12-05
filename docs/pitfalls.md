# Pitfalls

Grouped by area. Each item cost at least one run. Symptom lookup: [top-issues.md](top-issues.md). Methods:
[testing-and-debugging.md](testing-and-debugging.md). Platform-specific traps: [platforms/ps1.md](platforms/ps1.md), [platforms/ps2.md](platforms/ps2.md), [xbox.md](platforms/xbox.md), [xbox360.md](platforms/xbox360.md).

## Code coverage (recompilers miss code)

- Functions after jump tables, data or padding, or reached only through tables, deferred-call objects or tail jumps,
  are missed. Grep every log for unresolved indirect calls and **audit empty stubs after every lift**.
- A seed must be an **instruction start** (or a data-referenced function start). A seed inside an instruction cut a
  function in two and caused a 90 s black screen. A seed in the middle of a function creates new stubs.
- **Do not mass-seed every "boundary" stub.** Many are jumps into a function's interior (a loop head, a shared exit).
  Handle conditional branches into another function's body as alias entries. Do not mass-delete old seeds either: a
  relift without them may raise real-code stubs. Drop a seed only when its stub is shown not to be real code.
- **Functions referenced only by an immediate** (a `mov` of an address into a table, a pushed callback) are invisible
  to the call graph and to a data-pointer scan. They appear as silent unresolved-call loops when their state runs.
  Run an immediate scan on every new lift.
- False function starts: switch-table data that decodes as a plausible prologue; C++-exception functions with data
  bytes before them that decode as code ("switch jumps outside function" by the hundred): declare them as data ranges.
- Kernel import scans can read code bytes as imports: accept only small ordinals.
- Unknown opcodes, wrong operand sizes and wrong FPU semantics fall through silently. Test with an independent model.
- A recompiler that silently drops a branch to a non-function address produces a deterministic crash far later. Make it
  fatal and add mid-function targets as secondary entries.
- Count-controlled-branch return forms (`bdzlr`-style) may not end a function; a leaf was cut and a CRT `memset`
  stored too few bytes, corrupting memory minutes later. Check every port of a platform when one is found.
- Some lifted functions branch on their caller's flags: patch after every lift.
- A stub-audit tool with a hard-coded code range silently skips code in another port: check the ranges (code plus
  SDK library sections).
- Functions that read kernel objects directly (thread structures) break with host-object handles: hook the game's
  wrapper.

## Concurrency and timing

- I/O completes instantly here but takes milliseconds on the console; guest code racy "only in theory" becomes racy in
  practice. Restore the console's ordering rather than adding locks.
- Threads the console keeps on one hardware thread run in parallel on the Mac; probe which processor each thread asks
  for before blaming the renderer.
- ARM64 reorders stores that x86 and PowerPC kept ordered: A/B with guest memory-ordering on first.
- **Wait order matters.** A dispatcher where any thread can take a released semaphore lets a releaser take its own
  release back; NT satisfies threads already waiting. Boot stalled at frame 2 on this.
- Wake-ups: waking every thread on every release is a CPU cost ([performance.md](performance.md)).
- Timers: signal inside the lock before the DPC; periodic timers must really be periodic (an empty stub left every
  logo waiting for its timeout).
- Handles are held during reads, writes and waits and closed once; a read on a handle closed moments ago returns
  end-of-file.
- A kernel function that returns the previous suspend count must write it, or a game wrapper reads stack garbage.
- Overlapped completions: return the pending status the loader expects; any other value was read as failure
  ("Load Failed" on every save).
- A skipped unresolved call can unbalance the stack if the caller pops arguments later.
- Busy-wait stopwatches (minimum display times) pause on the console too: not a bug, offer as a tweak.
- **Time hacks:** repeat the game tick, skip render and present per pass; do not speed vblank (ceilings around 1.3x,
  over about 10x starves the timer thread). Real-time clocks (cut clocks, speech) are not sped by extra ticks. Never
  widen a hack to everything per frame without a test at the scene.
- Only the event-pumping main thread may enumerate, open or close pads.
- A write watch that opens a whole host page (16 KB) while neighbouring guest pages (4 KB) have GPU reads pending lets
  vertex data tear for one frame; wait for pending reads of neighbours.
- Settings applied live must also be undone (save the original values).
- A hold or hack that starves a thread (a file-cache hold starving menu music) must be limited to the thread it targets
  and released at its next call.

## Renderer

- PS1 widescreen by the GTE hack (screen X times 3/4) leaves both sides empty when the game culls in camera space
  against its 4:3 view (NFS II): scale the camera matrix's X row instead. Even then, check the edges next to the car:
  a game can drop near track pieces it never had to show at 4:3.
- Log rare GPU features once per run ([top-issues.md](top-issues.md) has the symptoms).
- Fixed-function lighting, texgen with texture matrices, reflection/normal/sphere maps; projective lookups with q at
  or below 0 must be culled (mirrored shadow wedges).
- Texture border colour: Metal samplers have only black and white borders; do other colours in the shader.
- W-buffer depth (depth is w): distant decals z-fight if z/w is stored; post effects reading depth must treat it as
  linear.
- Depth clamp per pixel, not per vertex; near-plane pixel cull when the hardware says cull.
- Stencil op 0 is ZERO; the alpha test compares the 8-bit rounded value; no normal flipping in fixed-function lighting
  unless the original did it.
- Change detection: hash every byte of palette (1 byte per texel) and linear textures.
- Polygon offset slope scales with render-target pixels per game pixel.
- No-alpha formats sampled from render targets read alpha 1; 16-bit clear colours are packed.
- A narrower UI clip must reuse the frame's surface; surfaces at reused addresses whose guest bytes changed are stale.
- Aliased render targets (tiled memory shared between layouts): one clear must reach every layout; a drawn clear can be
  a rectangle at another pitch; cut it to what the console's clear could reach.
- Rectangle lists can come in either corner order; the right angle is opposite the longest edge.
- Predicated tiling with per-tile bin masks: an untiled renderer that draws only tile 0 drops draws whose mask excludes
  it (blinking models). Log predicated packets for a frame to check a new game.
- Shader features parsed but never written (depth export) and unimplemented fetch opcodes make whole classes of
  objects vanish or draw through walls.
- Per-pixel position/face parameters (a hardware parameter-generation mode) missing: lights slide with the camera.
- Per-instruction texture filter overrides replace the fetch constant's filters.
- Occlusion queries read once, a fixed number of frames later and ignoring the return value, need a provisional
  "last count" when the real count lands late (lens flares through walls at high scale only).
- Display scaler: a game may render a buffer smaller than its display mode and let the console stretch it; show a
  buffer of exactly the scaler's source size at the output's shape (side bars otherwise).
- Full-screen quads drawn from pixel 0 can leave column or row 0 undrawn above 1x (half-pixel convention); snap them.
- No screenshots with the display asleep: `nextDrawable` returns nil; compose into an offscreen texture for shots.
- `present()` must lay out in the drawable it got, not a size read before `nextDrawable`.
- Compile shaders at an older shader language version if the default is far slower.
- Never snapshot memory with a GPU write pending.
- GLSL push constants: a `vec2` is 8-byte aligned; use two floats if the C++ struct packs them.
- Post effects keyed on a "3D scene" draw count need per-game thresholds.
- Picture defaults: copy the reference emulator's presentation, not a software renderer's (no field bob, anti-blur).
- Two renderers on one VkDevice and queue: every submit, present and idle wait goes under one lock, including the
  vendored renderer's own (patch it).
- Apply renderer settings at a frame boundary with no render pass open; a live filter change mid-frame crashed
  MoltenVK. A renderer that re-reads VRAM on a resolution change needs the exact VRAM handed to it.
- Free a vendored renderer's global Vulkan objects (context, shader cache) explicitly before `vkDestroyInstance`;
  static destructors run later and crash on every quit.

## Input

- Stick centre and dead zones (PS2 centre 0x7F; radial dead zone rescaled to full range). A fixed range
  compensation made a 65% push read as full; a per-direction learned range is better.
- Pressure and analog buttons (PS2 pressure order and mask bits).
- Shoulder mapping on Xbox: LB is White and RB is Black (it was swapped in every port until checked).
- Presses shorter than a game frame: latch until read, hold for at least two game reads.
- Pad code that a backend's `readState` shortcut never reaches (always returns true): bypass it.
- Some titles never open the emulated pad: replace the XInput layer with a direct report.
- SDL device lists from two threads abort (see Concurrency).
- Scripted input drifts by about 10 s between runs once movies play: let scenes end instead of skipping.
- A keyboard-script release that lands in a different menu: pin the headless build and settings.

## Host and build

- A windowed run and a headless run of the same pad script drift apart when only one has a memory card: the
  card check at boot cost NFS II about 400 frames. Give both the same card setup, or the gate shoots a menu.
- The host changes directory to the player folder: pass absolute disc and exe paths in tests.
- SDL3 owns the main thread (AppKit); the game runs on a pthread with a 64 MB stack.
- Use Command Line Tools tools for anything the player's Mac runs: system Python, clang with
  `-isysroot $(xcrun --show-sdk-path)`. See [macos.md](macos.md).
- Homebrew libraries only run on the build Mac's macOS: build dependencies from source for the minimum macOS and
  re-sign copied dylibs ad hoc.
- Never pass thousands of paths in one command (`ARG_MAX`); use `find | xargs`. BSD `find` has no `-exec ... {} dir +`;
  use `xargs -J %`.
- Under `set -o pipefail`, `ls *.o | wc` with no files kills the script.
- Paths with spaces and apostrophes (player folders, installer app): tab-separated job lines, `xargs -0`, double
  quotes; check AppleScript with `osacompile`.
- zsh does not word-split `$VAR` commands; `$t:a` is a modifier, write `${t}`. `env -i` PATH lacks `/usr/sbin`.
- Symlinked game folders are not followed by `recursive_directory_iterator`: use APFS clones (`cp -c -R`).
- Files made by an editor tool are not executable (installer app "Permission denied").
- Keep the build's `-O3` on the link line when the player's compiler links, and do not `strip -S` objects (it moves
  code).
- Generated code with few functions per chunk: thresholds in tests must be low.
- A rebuild that re-copies generated headers each time is slow: sync by checksum.
- Never copy build folders between repos: CMake caches point at the source repo.
- A checked `ctest` that is a thread-race stress test can fail under `-j8` on a loaded Mac and pass alone: know which.
- Settings that choose the renderer must load before the runtime object exists.
- Log only changes: a fixed once-a-second pad line floods the terminal.
- A frame counter must count game frames (vsync wait), not window refreshes.
- Headless runs must not open a window (a sleeping display crashes some window libraries).
- Quit must save (an upstream `_exit` skipped the save that a window close performed).
- **A setting applied only when changed in the menu is ignored at the next start.** The saved value is loaded but the
  game or renderer was already started with its default (Dithering Off was ignored this way). For every row: apply the
  saved value at start and check it in a run that starts from the saved ini.
- **Read what a row sets only after the settings file is loaded.** NFS1 PS1 read `NFSC_UPSCALE` while parsing arguments,
  before the overlay loaded `settings.ini` and set it: every start ran at 1x with 4x saved, and changing the row in the
  menu "fixed" it (2026-12-04). Log the value actually used at start ("internal resolution 4x").
- **A save the game reports done may not be on disk.** Check the save file after the game says "saved", then load it in a
  second boot, and flush pending saves when the game quits (NFS1 PS1: BIOS card writes were never written).
- **Pacing by the display's refresh rate drifts from the emulated clock** (59.94 Hz against a 59.826 Hz console field:
  0.19 % fast, the audio queue overflowed). Pace by the emulated cycles.
- **Speeding up an emulated drive breaks games that poll it** (reads at 3x or more made a status call find the drive
  paused). Speed it up only inside the loader and only as far as proven; see [platforms/ps1.md](platforms/ps1.md).

- A framework the runtime starts to use must also go on the installer's own link line (it links the player's game
  outside CMake): NFS II 0.0.4's first DMG passed every gate and the no-game-code test, and its clean install failed to
  link (`CVDisplayLink*` undefined, `-framework CoreVideo` missing). Do the clean install for every DMG.

## Git and repo hygiene

- Commit the pristine upstream import first, then your edits (`git archive` into a scratch dir, add, commit).
- Never commit game data, discs, executables or generated code. Check `.gitignore` for the game folder (an extractor that
  ignores `-d` drops a game folder in the repo root, one `git add -A` from a commit).
- A dev run in the repo root writes ini files and saves into git: run from a scratch cwd; ignore them.
- A `.gitignore` that excludes `/tools/` wholesale needs explicit exceptions for kit scripts.
- Prefix collisions: tag names that exist in a fork's upstream; use a per-game tag prefix.
- `git apply` aborts on a binary hunk without `--binary`; a record patch with vendored third-party code can exceed a
  publish size limit (leave vendored code out).
- Empty disc files collide by hash with empty `__init__.py`: hash only files of at least 64 bytes.
- A packaging script that refuses uncommitted `engine/` needs a copy run from inside `tools/` to test before commit.
- Parallel agents in one tree need their own build directories and commit only their own files
  ([agent-workflow.md](agent-workflow.md)).
- Stale upstream clones can hold older code: grep `engine/` only.
- Name-pattern renames can hit build flags: only per-game build variables are renamed; engine env var names keep their
  prefix.
- Clean up test installs and clones; a full disk breaks later dumps and installs.

## Screen capture

- `screencapture` needs Screen Recording permission and grabs the whole desktop. Use the runtime's own frame dumps or
  the overlay's shot (which includes the menu).
- Frame dumps under a software readback path may come out black on Metal; use the renderer's own dump.
- Dumps are large (11-20 MB each at 3-4x); keep them sparse.
- With the display asleep no drawable exists; compose offscreen.
- Scripted runs render offscreen and cannot show full-screen layout bugs.
- A debug "capture" key grabs the frame after the key press: useless for one-frame glitches; use logs.
- For flicker, ask the tester for a screen recording and count 1-2-frame brightness spikes; a dump run is slower and can
  hide timing.
