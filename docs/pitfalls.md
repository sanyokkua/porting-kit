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
- **C functions a script engine calls are registered by pointer** (`push func; push "name"; call register`, e.g. Lua's
  `__newindex` of a settings table). The game's own scripts are the only callers, so the call graph never reaches them,
  and the padding rule of an immediate scan misses one that follows a jump table. The symptom is quiet: a menu control
  that does nothing (FlatOut Xbox: every Options change, the volume sliders included, failed as one
  `[ICALL] Failed to resolve` line). List every registration pair after each lift and seed the ones that are no function
  start; grep every play-test log for unresolved indirect calls.
- False function starts: switch-table data that decodes as a plausible prologue; C++-exception functions with data
  bytes before them that decode as code ("switch jumps outside function" by the hundred): declare them as data ranges.
- **A byte table right after a jump table decodes as code** and shows up as a "code" stub (NFSU2: after `sub_002571EC`'s
  jump table). Seed the real function start found by disassembly, and give the stub check a reviewed class for table
  bytes (`TABLE_MISDECODE`) so a reviewed table is not counted as real code again. One seed (`0x150106`) was also
  needed in that lift.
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
- **A data word that points into the middle of a function** (behind a jump, no stack frame) can be a virtual function or a `switch` label: do not
  split there, make an extra entry with its own copy ([PS2](platforms/ps2.md#53-finding-where-functions-start)).
- **Test a recompiler with random programs against an interpreter.** A wrong value after `lwl` was in none of five games and only this test found
  it.
- **x86: bit 21 of EFLAGS** (has CPUID) is lost in lifted flags. **PE: a section without file data stays zero** ([PC](platforms/pc.md#lifting-x86)).
- **Capstone (5.0) x86 traps.** It drops an `F2` prefix before `movsd` (Watcom emits `F2 A5` for `rep movsd`: 169
  copies in NFS II SE PC moved 4 bytes and a track load ended in a divide error), and it gives wrong operands for
  `fxch st(i)` and the D8/DC/DE register forms of x87 arithmetic (an intro movie decoded to noise). Take repeat prefixes
  and x87 register operands from the bytes; diff every x87 form against Unicorn.
- **A lifter can emit a branch on a flag variable nothing sets** (xboxrecomp-derived lifter, NFSU2 2026-12-16/17): where
  the paths into a conditional jump set the flags with different instructions or widths, the branch was never taken. A
  game-logic difference from a reference build (something open that should be locked) can be this bug, not the game. Grep
  every lift for the fallback and read the lifter's join warnings; fix with per-path flag values and test the lifted
  joins against an x86 flag model ([platforms/xbox.md](platforms/xbox.md#4-lifter-bugs-found-so-far-check-every-new-title-for-the-same-class)).
  The NFS Underground (Xbox) port shares this lifter and is not yet relifted (open item). In FlatOut (Xbox) the same bug
  made 60 fps run at 78 % speed: the game's own slow-motion mode tripped on a wrong flag only at one vblank a frame. A
  frame rate that slows the game can be a lifter bug, not the host.
- **A flag join must answer from the value saved at the setter, not the register at the branch** (same lifter, FlatOut 2
  Xbox, 2026-12-18). Two paths set ZF with different instructions on one register (`and ecx, 0x80000007` and a fix-up
  ending in `inc ecx`); the merged condition re-read `ecx` at the `jne`, after a `mov ecx, [ebx+8]` between them.
  The game's bit-stream reader then took the unaligned path for byte-aligned reads and lost the last byte of every
  16-bit value; a replayed rotation decoded to NaN and the physics broadphase looped forever at every stunt launch. The
  symptom (a hang) was five functions away from the bug. Check that every join condition reads snapshots only.
- **Rarely used x87 instructions** (FlatOut 2 Xbox): `fprem`/`fprem1` must write the status word (C2 clear when done,
  C0/C3/C1 from the quotient): the C library's `fmod` loops on `fprem; fnstsw ax; sahf; jp`, and a status left from an
  unordered compare never ends it. `fxtract` was dropped without a warning, leaving the x87 stack one short. List every
  x87 mnemonic in a lift and test each one that has no lift test.

- **A lifter's rare-operand semantics (Xbox, 2026-12-20/21).** A lift that is right for the common form can be wrong or
  undefined C for a rare one: `div`/`idiv` that read the divisor after writing EAX, the 8/16-bit divide forms and divide
  by zero; shifts and rotates by a count of 32 or more, or by a count that masks to 0 (value and flags must stay);
  one-operand `mul`/`imul` at 8/16 bits; `movsx` from `bp`/`sp`; `rol`/`ror` carry; 16-bit `shld`/`shrd`. Scan the title's
  sites per form, write compiled sweeps under UBSan **without** `-fwrapv`, and have the fix reviewed by a second reader
  (the first version of the divide fix was itself wrong in two ways). Many such sites are data decoded as code: say how
  many a replay really ran. Details: [Xbox notes, section 4](platforms/xbox.md#4-lifter-bugs-found-so-far-check-every-new-title-for-the-same-class).

- **An x87 compare with a NaN sets C3, C2 and C0 together.** `fucompp; fnstsw ax; test ah, 44h; jp` is how that time's C library asks "is this a
  NaN". A lift that reports "equal" answers no each time, and every float classification takes the wrong branch. The shared Xbox lifter models it
  (`test_x87_compare_idioms.py`).
- **Do not catch a divide by zero for the game.** Some games divide by zero on purpose inside `__try` and go another way in `__except`. A runtime that
  skips the instruction and answers 0 hides that way. A handler of the runtime takes only faults that the runtime itself makes.

- **Compare two lists of functions or tables as sets** (distinct targets), and know what the old list holds: 21 "missing entries" were exception
  handlers.
- **A C library function once broken is proven alone** on many cases: `memset` with 9,632 pairs of length and alignment.

## Concurrency and timing

- I/O completes instantly here but takes milliseconds on the console; guest code racy "only in theory" becomes racy in
  practice. Restore the console's ordering rather than adding locks.
- Threads the console keeps on one hardware thread run in parallel on the Mac; probe which processor each thread asks
  for before blaming the renderer.
- ARM64 reorders stores that x86 and PowerPC kept ordered: A/B with guest memory-ordering on first.
- **Wait order matters.** A dispatcher where any thread can take a released semaphore lets a releaser take its own
  release back; NT satisfies threads already waiting. Boot stalled at frame 2 on this.
- **One shared random state is drawn by timers the host decides.** Sound code (on the sound hardware's and the music
  stream's own clocks) and a render-side particle emitter drew from NFSU2's one random state, so a race's sequence
  depended on audio timing. For a determinism proof, give those callers a state of their own (found by wrapping the draw
  function and printing return addresses); do not change it for players unless that is decided.
- **A game that floors each step at 1/60 s runs at 2x when asked for 120 steps a second.** Check the floor (and what
  rewrites it) before offering 120.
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
- **Repeat the game tick only in the mode the game itself calls it in.** HP1 Xbox's Skip Cutscenes ran the tick 8 times
  a frame; when the first repeat started a cut, the other 7 ran the level script inside the cut, reached a help
  message, and the message's end went straight back to play: the cut's fade-in never ran and the world stayed black
  (the renderer skips the world while the fade is fully out). Check the game's mode before every repeat, and test each
  tweak that repeats ticks across a scene-to-cut change (2026-12-19).
- **Games leak handles the console never runs out of.** HP1 Xbox creates an event for every rumble and never closes it;
  a 256-entry guest-object table filled after about 4 minutes, XInput then sent the rumble without its event, the wait
  returned at once, and the USB completion wrote into a dead stack frame (wild indirect calls, a hang an hour later in
  another level). Size kernel tables like the console's handle table and hash them; log "table full" loudly
  (2026-12-19).
- Only the event-pumping main thread may enumerate, open or close pads.
- A write watch that opens a whole host page (16 KB) while neighbouring guest pages (4 KB) have GPU reads pending lets
  vertex data tear for one frame; wait for pending reads of neighbours.
- Settings applied live must also be undone (save the original values).
- A hold or hack that starves a thread (a file-cache hold starving menu music) must be limited to the thread it targets
  and released at its next call.
- **A guest lock handed over at every loop back-edge** let two busy threads (a game thread and a sound thread mixing in
  a loop) swap it at every back-edge; NFS II SE PC raced at a fraction of its speed. Hand it over only when an
  interrupt-time callback waits or after a time slice (1 ms), and let threads that wait on several objects poll without it.
- **A game loop that drops simulation steps when its frames are slow** makes upscaling change the race (NFS II SE PC at
  3x/4x). Draw the frame on a worker thread so the game's swap returns at once; drop a frame that starts with a full clear
  while the worker is busy. Test it with a car log at every 100th step and race-timed input, at every resolution.
- **`PulseEvent` as set, sleep, reset** loses the pulse: the woken waiter checks the event after the reset and waits
  again (NFS III PC's movie thread hung). Hand the pulse to the threads waiting at that moment (all of them for a
  manual-reset event, one for auto-reset), then leave the event reset.
- **A world tick on the game's own timer thread** keeps a PC game host-timed even with every random source fixed: the
  step/tick pairing follows host frame timing (NFS5 PC: step one off at the same tick). A bit-exact gate needs the ticks
  in lockstep with the frames ([testing-and-debugging.md](testing-and-debugging.md#determinism-gate-for-a-host-timed-game)).
- **A gate hash over nothing** prints the same value in every run: FNV-1a over an empty range is `811c9dc5`. Check that
  the hash changes during a race before trusting "equal".
- A "read once at start" setting is usually only read once by our own code. Before keeping a restart, test whether the
  game itself needs the value at boot (shots and step logs with the value on and off); NFSU1's widescreen flag did not
  change a single pixel, so its Picture row became live. A frame-step mode can change live only between races, never in one.
- Under a step lock (game steps paced by presented frames), a GPU that cannot hold the frame rate slows the whole game, not
  just the picture. Say so in the help of every quality step that can get there (NFSU1: Resolution Scale 8x on an M1 Pro).

- **A timer-driven thread must not be the only thing that runs a DPC or a device pass (Xbox, 2026-12-20).** If an ISR
  queues a DPC and the DPC waits for the next vblank pass, or a USB controller thread polls every 4 ms, a title that waits
  for a device answer several times a frame loses a frame or more per wait (130-200 ms frames while a pad rumbled). Run
  the DPC when the ISR returns and make the controller pass when the driver writes its list-filled bits. Do not wake it
  from the queue call itself while the ISR is still inside a kernel call.
- **A wake-up hand-off that watches a waiter count can spin its full timeout.** If the woken thread waits again at once,
  the count reads the same as before the set. Watch a count of satisfied waits instead (HP1 Xbox: 70% of the loader
  thread in a 150 ms load frame).
- **Thread-cancellation toggles and thread-local registers cost real time on macOS.** `pthread_setcancelstate` on every
  kernel call was 14.6% of a game thread; one `__thread` variable per guest register makes `_tlv_get_addr` the top frame in
  loads: keep guest registers in one per-thread struct (one lookup per lifted function; `docs/platforms/xbox.md`). Profile the game thread's stack per millisecond before guessing (`RECOMP_HITCH_PROF`).
- **A clock slot that was never written is not "behind".** Compare a new tick against a zero slot and the host's ms
  clock past 2^31 (24.8 days up) or just before its 2^32 wrap (49.7 days) looks stale and every sample is refused. Take
  the first sample unconditionally; refuse only small backward steps. Short test runs never see it: use a unit test with a
  fake clock.

- **A proof-run load sync that covers only the read still splits.** A stream poll that answers "done" a step later,
  or a loader callback that runs a few steps late, reaches game state on a slow disk or a busy Mac (Chamber of Secrets,
  2026-12-21). Sync every completion the game thread observes; prove with a per-read delay switch and with `yes` load.
- **A scripted pad press counted in pad reads during a load is host-timed.** It can land before the screen that takes it
  (FlatOut 2 countdown, 2026-12-21). Time it from a game event.

- **A condition that is signalled without its mutex** can be lost between the check and the wait. If the signal cannot take the lock, wait with a
  time limit (the Xbox sound chip looks again every 10 ms).
- **Read the return address before the lifted body runs.** After its `ret` the stack word is another one; a hook that answers by caller then
  matches nobody and says nothing (Goblet of Fire).
- **Interrupt raised from state instead of an event:** derived again at each update, one trap is handled twice (Futurama: a voice freed twice, a
  crash 5 minutes later).
- **Skips.** One that calls the teardown releases the player twice, because the movie's owner calls it too: leave only the state of the last frame.
  A skip question answered "yes" on every ask restarts the fade each time, so the cut runs to its end: answer once per cut. Time a skip from the
  movie's decoder, not from the start of the cut or the "playing" flag: both can begin before the loading screen.
- **A translated wait loop sleeps only when it repeats.** A sleep on the first entry halved the menus' rate (Hot Pursuit 2: 30, not 60).
- **Short calls to a co-processor belong on the calling thread.** Two threads that wake each other cost 0.85 ms a frame, the same work in place 0.14
  ([PS2](platforms/ps2.md#10-make-it-fast)).
- **More simulation steps change what counts steps:** counters modulo N, a least value for each step, averages over a fixed number. Drive them by
  the world's time ([Hot Pursuit 2](games/nfs-hot-pursuit-2-ps2.md#logic-that-counts-steps)).
- **Every host thread that runs the game's code needs the console's float mode.**
- **Windows:** callbacks of timers ran to their end, `TerminateThread` ends the thread, a wait on a bad handle fails at once
  ([PC](platforms/pc.md#threads)).

## Renderer

- **Exactly 30 fps at every Resolution Scale is CPU, not GPU** (CoS Xbox, 2026-12-20): profile the pushbuffer thread
  before touching shaders. A per-vertex loop over all 16 attributes in the raw-draw path cost more than a vblank in
  a 600-draw level. GPU timings taken while other game instances share the Mac mislead: measure on a quiet machine.

- **A render target cached by address goes stale when the game reuses the memory.** Symptom: a menu or texture shows
  white, black or an old picture only after a certain mode was played (FlatOut 2, after a stunt). Drop a target when
  the game's CPU writes the memory under it (2026-12-18).

- **Model swaps that show at high resolution are the game's own level of detail, not a renderer bug.** Console games pick
  a model by its size on a 480-line screen; at 2000+ lines the swap to a coarser model (often lit differently, so it looks
  "highlighted") is easy to see. Check a 60 fps recording frame by frame: a whole object changes on one frame. Find the
  size function and the thresholds, then scale the size (a setting, Original first), and prove with a step log that the
  game itself is unchanged (NFS Underground Xbox, 2026-12-15).
- **Never fill a screen by cutting the picture.** A "Fill" that zooms a 16:9 picture onto a 16:10 screen cuts the sides,
  and the HUD, the pause menu and the menus' edges go with them (NFSU Xbox 0.2.0). Draw the game at the screen's shape
  instead: one aspect value for the view (Hor+), the 2D HUD positions, menu scaling and the present area, limited to the
  range that was tested (4:3..16:9), with bars outside it. Keep the old shape's factors bit-exact (work 1/x out in double).
- PS1 widescreen by the GTE hack (screen X times 3/4) leaves both sides empty when the game culls in camera space
  against its 4:3 view (NFS II): scale the camera matrix's X row instead. Even then, check the edges next to the car:
  a game can drop near track pieces it never had to show at 4:3.
- **A game's own widescreen may be Vert-** (NFSU2: the horizontal angle stays the 4:3 one, the vertical angle shrinks, so
  4:3 shows the same width with more height). Offer both, "Game's own" and Hor+, as a row; do not call one of them
  "the original" without checking the projection words.
- A game's own widescreen option may letterbox and skip parts of the scene (NFS III PC skips the sky). With the port's
  16:9 on top the picture gets bars on all four sides: let one switch drive both.
- A game's letterbox "wide screen" under the port's wide framebuffer may draw a second set of gauges at the sides (NFS5
  PC): hold its flag off while the port's aspect is wide.
- **Moving HUD pieces to the screen edges one 2D batch at a time splits widgets** (FlatOut 2 Xbox): the game flushes
  its 2D queue many times a frame, so a popup's text and its plate, or a health bar and its portrait, are placed
  apart, and a framed panel's thin sides look like separate art. Keep the frame's elements, join the pieces of one
  widget (drawn one right after the other and lying inside, or sharing a whole edge; overlap alone is not enough,
  widgets overlap on the 4:3 screen) and place the next frame's elements by their piece.
- **Hor+ when game logic reads what was drawn** (Chamber of Secrets Xbox, 2026-12-20): entity draws stamp "last drawn"
  when the frustum test passes, and AI/trigger code reads it. A wider frustum would change the game. Widen only inside
  the render call and run the visibility test a second time against the 4:3 view for the stamp; prove with the same
  replay at 4:3, 16:9, 16:10 and Screen (identical step logs; CoS: 12,000 steps).
- **HUD to the edges only in play, and whole strings:** move 2D to the screen edges only while the game is in play
  (menus and the game's pause stay a centred 4:3), and never split one text string between edge and centre (a
  subtitle line cut in two).
- **Movies drawn from the left edge at a wide shape:** the video overlay must be centred with side bars when the game's
  picture is 4:3 content (a per-game switch, `nv2a_mtl_overlay_43`).
- **60/120 extra pictures and the game's allocator:** writing back every page an extra picture changed undoes heap pages
  the game's pool allocator took during the picture (NFS5 PC: divide by zero, 3 of 4 runs). Restore identified records.
- **A FIFO present that takes the newest picture** loses pictures when two finish in one refresh (PC Glide host at 120:
  about 120 made, 82-88 shown). Give each picture its own refresh (lesson 43 in
  [lessons-learned.md](lessons-learned.md)).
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
- **Glide 2.x on the CPU, widescreen:** shift only perspective vertices (1/w != 1) and leave 2D (1/w = 1) in the 4:3
  middle; look for screen-fixed models drawn with perspective vertices (NFS II SE's start lights). Vertex x/y carry the
  game's snap bias (786432.0); snap to 12.4 fixed point after removing it.
- **Screen-space drawing inside the 3D pass:** NFS III PC draws its HUD shapes, map route and sky backdrop with
  perspective vertices while the main view's projection is set, so a projection-centre shift moves them too. Group the
  pass's triangles by the game's return addresses on the guest stack (a Glide "callers" trace), then draw those callers
  unshifted (or give the sky a wider rectangle) and end the shift with the view's 3D part.
- **Widescreen 2D hooks that switch the shift off and back on:** when the wrapped draw calls nest, the inner return
  turns the shift back on halfway through the outer call (NFS III PC: map route left of its box, cockpit short of the
  right edge with a seam line). Count the depth or restore the entry value.
- **Screen-space cull limits** written as pixel literals (NFS SE PC: +-0x800) cull more at 2x-4x pictures; scale them
  with the picture and keep the original margins.
- **Per-column re-layout of a cockpit bitmap:** check every car's art. Rims and gauges differ per car, and an edge band
  that is safe for one car smears another's wheel (NFS SE PC Diablo, Viper).
- Screen-space values in a homogeneous pipeline: Metal and Vulkan interpolate every varying with perspective correction.
  A value the guest GPU interpolates linearly in screen space (window depth for a depth-range cull or W-buffer test, or
  anything already divided by w) must be passed as `value*w` together with `w` and divided per pixel. Passed plainly, the
  near corners of big triangles that reach past the near plane outweigh the rest, and in-range pixels are culled across the
  whole triangle: road or floor near the camera missing with straight edges, showing the clear colour or an earlier
  reflection pass (NFSU Xbox, 2026-12-15). Find it by turning each per-pixel cull off in turn on a frame with the hole;
  guard it with a GPU unit test of a near/far triangle whose range must cut it between rows.

- **Hard-edged bands on a road can come from your own post effect** (NFSU2, 2026-12-16/17): two rounds blamed the game's
  baked road light, because the game's drawing was proven equal to the older build. The cause was the port's own
  screen-space ambient occlusion: it predicts the surface from one-pixel depth steps with a guessed near/far, which fails
  on long, flat, grazing road and shades clean road in triangle-shaped patches. Toggle each **added** effect at the
  reported spot first; it was found by switching Bloom + AO to Bloom. AO was removed. Compare two builds only at the same car position: an old build with no step lock cannot replay a lap, so
  side-by-side frames at "the same place" mislead. Measure (PSNR per setting), do not judge by eye; but
  check again when a play test disagrees with the numbers.
- **A title may set a scan-out gamma ramp** (FlatOut 2 Xbox, 2026-12-17): D3D `SetGammaRamp` (the video DAC's palette on
  the Xbox; a gamma ramp or a palette on other consoles) maps every pixel on its way to the TV. A port that shows the
  frame buffer as it is looks brighter and colder, like "HDR" (FlatOut 2's race: about 10 levels darker in green and
  blue, whites stop at 245). Hook the ramp, apply it at present, and let the Gamma row's Original mean "the game's own
  curve". Prove it on presented pixels.
- **A post effect can pick a surface the title never shows** (FlatOut 2, 2026-12-18): the port's bloom ran in every
  frame, but the presented frame was identical to the last level, because the game draws its own bloom and the pass read
  another target. Compare presented shots (as the player sees them), not render-surface shots, before offering an effect.
- **A "Detail Distance" lever must change the presented frame** (FlatOut and FlatOut 2, 2026-12-18): scaling every LOD
  distance by 4 (the shared append function hooked and the calls seen) changed 0.00 to 0.02 % of the presented bytes;
  fog and the far plane already hid the difference. Measure the presented-frame difference at several race steps; a
  hook that only runs is not a feature. Not offered, hook removed.

- **"PROJECT3D ignores q" was a wrong test (HP1 Xbox, 2026-12-21).** NV2A texture mode PROJECT3D divides by q like
  PROJECT2D; sampling at (s, t) gave grey noise and streaks on a lake. A unit test that pins a wrong belief keeps it
  alive: check a test's expected value against a second source (here an emulator's behaviour and a longplay of the
  console) before trusting it. Also: BUMPENVMAP matrix words are in the order m00, m01, m11, m10, and signed texture
  channels come from `SET_TEXTURE_FILTER` bits 28-31. See [Xbox notes](platforms/xbox.md#6-renderer-nv2a-on-metal).
- **A cache keyed weakly on a texture does not free it if its value retains the texture.** A view onto a texture retains
  its parent, so the entry never cleared; stale render-target textures piled up (their size was never measured). Empty such a cache at each flip and watch the process footprint across a replay.

- **`discard_fragment()` does not end a Metal shader:** `return` after it. With 4x MSAA every line behind it ran four times
  ([PS2](platforms/ps2.md#10-make-it-fast)).
- **A texture is ready when its command buffer is committed,** not when it is encoded. Hand it to the presenter after that, and let the presenter
  hold its own reference: the game's thread may free it when the size changes.
- **Filters with negative weights:** JINC2 at a texel's exact centre is 0/0. Test each filter with a 1:1 copy.
- **Effects that count lines** (CRT, integer scale, lens flare) need the console's line count, not the enlarged picture's.
- **Bloom threshold:** 0.55 lights the whole day sky; 0.8 with a soft knee (0.15) does not. Look at a bright day and a night.
- **A longer view distance** needs the arrays, the limits and the streaming window too ([PC](platforms/pc.md#wide-screen-and-larger-pictures),
  [PS2](games/nfs-hot-pursuit-2-ps2.md#memory-past-the-consoles)).
- **The game's own numbers for 640:** more pixels meet screen limits, tables sized by the width, and rings of sky with too few parts. Fill the
  picture with a marker colour first, and every pixel nobody drew is seen.
- **A narrowed 2D page without a clear** shows old frames at its sides in a wide picture. Clear both strips once a frame, a little (2/640) inside
  the page.
- **The game's own widescreen byte can gate the HUD code.** A race loaded at 4:3 and switched live kept its HUD in the middle, because the shift
  function runs only while the byte is set. Keep the byte set and shift by 0 at 4:3 (Underground 2).
- **A texture format without a decoder** becomes one flat colour, and a bump stage reads it as a constant offset. Log the formats a title uses.

- **More exact than the console can be a fault:** copies that kept finer values than the console's 16 bits let an exposure loop come to rest at
  another brightness ([Xbox 360](platforms/xbox360.md#7-picture-faults-and-their-causes)).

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
- Menus that read held keys when a screen opens: a normal press goes through the next screen when screens load
  instantly. Give the game a short tap instead, held until it has read it: a fixed 30 ms was missed at a low picture rate
  ([lessons learned](lessons-learned.md), 71; NFS SE PC).
- zsh does not split an unquoted variable into words: `env $ARGS game` passes one argument. List env arguments
  explicitly (or use an array) in test scripts.
- **DirectInput 5 games may read joysticks only through buffered data** (`GetDeviceData`) and probe axes and buttons
  with `GetObjectInfo`: an implementation of `GetDeviceState` alone shows no pad (NFS II SE PC).
- Overlay lists: the focused row must stay fully visible in every case (first item, focus moving to the footer, window
  resize), and the rows area ends where the help panel starts. Test it as a pure layout function over many window shapes.
- An overlay mode that captures the pad (the controller test) needs a way out on the pad itself that the test does not
  need to show (hold B for 1 s; a short press still shows B), plus Esc, and both said on screen.
- An action that opens a Finder window from a full-screen game must say so in the menu: the window opens behind the game.
- An FPS counter needs no opaque box (outline the digits), a corner and size choice, and help that says what each number
  is (NFSU: frames shown in the last second; the slowest frame of that second in ms). Check it against the frame log once.
- **A held direction in a settings menu must not repeat across a zone change** (FlatOut port overlay, 2026-12-17): with
  three zones (sections, rows, bottom bar), a stick or d-pad held while focus moved to the next zone kept repeating there
  and ran past the first row. Clear the repeat timer on every zone change and require a new press.
- **SDL2 on macOS hides the pointer only when the mouse moves** (HP1 Xbox play test, 2026-12-21): `SDL_ShowCursor(0)`
  works through cursor rects, which AppKit applies at the next mouse move, so a still mouse stayed visible over the game
  after the start, after a switch to full screen and after Cmd+Tab back. Fix: a host hook `overlay_host_cursor(shown)`
  called by the SDL adapter after `SDL_ShowCursor` (at the first tick, on menu open and close, and again after
  FOCUS_GAINED, SIZE_CHANGED and SHOWN), which on macOS calls `[NSCursor setHiddenUntilMouseMoves:YES]` (NO to show).
  The SDL3 adapter in the template has the same call. Test the adapter by recording the hook's calls in a headless test.
- **A controller can be opened twice and then never closes** (2026-12-21): SDL returns the same handle for a pad it
  already opened and counts the open, so an "already open: return" early exit leaks one reference and the pad stays
  held after unplug. Close the second handle on that path (`SDL_GameControllerClose`, SDL3 `SDL_CloseGamepad`).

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
- macOS `/bin/bash` is 3.2: under `set -u`, `"${ARR[@]}"` of an empty array is "unbound variable". A replay of a
  recording made with no extra switches (empty `env.txt`) stopped there (2026-12-20). Write `${ARR[@]+"${ARR[@]}"}`.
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
- **A save written by a build with a lifter bug can crash the fixed build** (NFS II SE PC: a config file from the buggy
  build led to "no lifted function at 0x10"). Start from a fresh save folder after every lifter change.

- DirectSound emulation: a write cursor only 10 ms ahead of the play cursor with 23 ms host pulls makes a streaming
  game (one looping buffer, writes just past the write cursor) play its old lap again. Keep the lead above one host
  pull and ask for a short device period (SDL: `SDL_HINT_AUDIO_DEVICE_SAMPLE_FRAMES`) (NFS5 PC, 2026-12-09).
- Emulation buffers sized for the default video mode (a Glide LFB of 2048 x 1024 bytes) overflow at the game's larger
  screen sizes; size them for the mode the game opens (NFS5 PC at 1600 x 1200, 2026-12-09).

- **A DSP stand-in that folds every mix bin into stereo dry is too loud** (FlatOut Xbox, 2026-12-19): the cars'
  engines (3D voices, bins 6..9 plus the I3DL2 send, bin 10) and the LFE bin were added straight into L/R, so a race
  filled the output to full scale and a -6 dBFS limiter squashed it: "engine too loud and harsh at high revs". The
  Xbox's stereo EP overlay drops LFE, bin 10 only feeds the reverb, and 3D bins pass the GP's crosstalk canceller
  (about 0.565 for a centred sound). Log the per-bin levels in a race (`RECOMP_APU_BIN_STATS`) before tuning a mix.
  **Dropping LFE is per game:** NFS Underground's EA mixer routes three voices of its intro movies to LFE alone, so
  NFSU keeps LFE at -3 dB on both sides (2026-12-19).
- **A limiter over the whole range changes every loud sound.** `c * tanh(x / c)` already takes 0.8 dB off a sample
  at half its ceiling; keep the output exactly linear below a knee (80 % of full scale) and bend only above it.
- **Resampler lookahead is guest-visible.** A wider interpolator (4-point Hermite) that fetches more samples ahead
  moves the voice's play cursor (CBO) and its end notifications a frame earlier; prime its window so it fetches one
  source sample per output, as before, and test the cursor, not only the samples.
- A DirectSound write lead sized for one game mode fails in another: NFS5 PC fills every 8 ms at 32 kHz but every
  50 ms at 16 kHz, each time only 5 ms past the write cursor. Let the game layer report its fill interval
  (2026-12-10).
- **Check the exit status of the command that lists files to publish:** a failing `git ls-files` gave "0 files,
  PASS" (NFSU backport, 2026-12-19).
- **A busy app can stall a benchmark for hours.** A music player's window held the CPU below the idle gate of the
  benchmark scripts (NFSU2, 2026-12-16). Check what runs, and report when a run waits on the gate.
- **A quarantined DMG breaks test runs.** Copy it with `cp -c` and clear its extended attributes (`xattr -c`) before
  mounting or running it in tests.

- **Saving every settings row at quit freezes computed defaults.** The first-run scale chosen for the display became a
  saved choice after one quit (all Xbox ports, fixed 2026-12-21). Store only rows that differ from the default the next
  start computes.
- **A migration marker written before the migration succeeds hides a failure for good.** Write a pending mark before the
  app swap and clear it after success (FlatOut, 2026-12-21).

- **A crash report can name the wrong thread.** While one thread writes the report, others that need the fault handler for normal work die in it. Go
  on serving them, and look for the handler in the other threads.
- **macOS's bash 3** misreads a `case` inside `> >( ... )`. A pipe to `tail` hides the exit code of a build: use `pipefail`.
- **`rsync -a` keeps old times,** so old object files count as new and stay in the build.

## Git and repo hygiene

- **A worktree cut before a fix runs the old bug.** Parallel agents each work on a branch from the base of their start;
  when the base gains a renderer fix, their proof runs (with real windows) still show the old picture, and a play test
  sees it (Chamber of Secrets, 2026-12-19: the flat fog haze after the fog unit had landed). Merge the base into each
  open branch after every shared fix, relift when the lifter or the seeds changed, and treat proofs made before the
  merge as void. Check with `git merge-base --is-ancestor <fix> HEAD` before reporting a picture.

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
- Symlinks in a worktree (`.venv`, `game`, `build/deps`) need `.gitignore` entries **without a trailing slash**
  (`/game`, not `/game/`): a slash pattern matches only directories, so git stages the link.
- **Lock hygiene.** A machine-wide lock folder (`mkdir` lock around every game run) left by a script that was SIGKILLed
  blocks every agent. Take the lock with `trap '...rmdir...' EXIT INT TERM` and never SIGKILL a lock holder; before
  removing a lock by hand, check that no process of yours holds it.
- Stale upstream clones can hold older code: grep `engine/` only.
- Name-pattern renames can hit build flags: only per-game build variables are renamed; engine env var names keep their
  prefix.
- Clean up test installs and clones; a full disk breaks later dumps and installs.
- Apple's `/usr/bin/python3` writes bytecode into `~/Library/Caches/com.apple.python` even with `-I`. Run every Python
  call and shebang as `-IB` (found 2026-12-14).
- A headless installer run with a throwaway `HOME` still defaults the app to `/Applications` unless
  `<PREFIX>_INSTALL_DIR` is set; a legacy install's recorded targets used to ignore the override (fixed in the template
  2026-12-14). Always pass the overrides and check `/Applications` afterwards.
- A release Swift binary keeps debug symbols with the builder's folders; `strip -S` it, sign again, and run `strings`
  on it before a DMG content check.
- A run length outside the game's smoke-timer range is ignored and the run never ends: it looks like a hang (NFSU1:
  1 to 600 s). Look for the timer's log line.
- Editing a bash script while it runs breaks the running copy; edit between runs or run a copy.
- Two game instances at once (parallel agents) distort timing and can share a shader cache or save: take a machine-wide
  lock around every game run, one game at a time.
- Old release DMGs carry the quarantine attribute, and running an old installer from a mounted DMG can stall while it
  loads its bundled capstone (NFSU2, 2026-12-16): test with the current installer. Clearing the attribute on a
  test copy (`xattr -cr`) is a likely workaround, not verified.
- Always run with a throwaway `HOME`; the real `~/Library/Application Support/<Game>/` holds real saves.
- Frame dump BMP headers can differ in `biSizeImage` (0 or filled by the writer's version): compare pixels with
  `cmp -i 54`, not the whole file.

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

- A tester's screen recording may cover only part of the window: edges that look cut off can be the capture region.
  Compare with a frame dump before calling it a bug.
- In windowed scripted runs the real mouse pointer over the window can move a game's menu cursor (hover) and break a
  key script; run menu scripts headless.
- ScreenCaptureKit delivers at most about 111 frames a second and drops frames (gaps of 1-4 s) when the machine is busy:
  it undercounts 120 fps pacing. Use the runtime's present trace as the reference
  ([testing-and-debugging.md](testing-and-debugging.md#windowed-pacing)).

## Game data written back

- A game run from a writable folder may behave differently from the CD: a write into a data folder that the CD would
  refuse now succeeds, and the game plays differently (NFS SE PC: the player's car became slow). When a runtime redirects writes of game files into a save
  folder, keep the folders that are on the disc read-only, and check the race (not only the menus) after any change to
  file handling.
- A disc image's folder name says nothing about which game or platform is inside: a folder named for NFS III PC held the
  PlayStation disc (`SLUS_006.20`). Check the image's top-level files or volume label before a test or an install.
- An installed PC game may read movies and music from its CD; a copied install folder lacks them and the game silently
  plays without (NFS5 PC). List the CD-only files per game and have the installer take them from a disc image.
- Two ports of one game (PC and PS1) with the same app name and player folder replace each other on install. Test
  installing both side by side ([project-structure.md](project-structure.md)).

- **Write a save file beside the old one, flush it, then rename.** A full disk or a crash during a rewrite in place loses the only copy (memory card
  of the PS1 ports; found in a review). When it fails, keep the card marked as changed and try again.
- **A test of saving uses the game's own menu:** Save, Load and Autosave. The save on quitting took another way and hid that every menu save failed.

- **A sparse or partial copy of the disc fakes faults:** a missing head, an endless loading screen (the loader sleeps without an error), a crash in an
  allocator after a film of zeros. Check the files first; log failed opens.
- **Python 3.14 reads ahead 128 KB by default** (2026-12-17): a disc reader opened with plain `open(path, "rb")` served
  bytes it had already buffered after the image file shrank, so a "short read" test passed on 3.13 and failed on 3.14.
  Open disc images with `buffering=0` (reads are large chunks anyway) and keep the shrink test.

- **"The app crashed" at an online menu can be the title asking to leave** (FlatOut 2 Xbox, 2026-12-19). The game's
  "go to the Xbox Dashboard to create an account?" YES rebooted into the dashboard, and the port's reboot call ended the
  process. Read the log's last kernel call (`HalReturnToFirmware` and its launch page) before looking for a fault, and
  never let a hand-off to a console page the port cannot show close the app: return to the game. Walk every online and
  LAN menu entry of each game with the network reported unplugged.

- **A decoder that gives more than it was asked** (Kung Fu Panda Xbox 360, 2026-12-25). Library code of the console may rely on a buffer that is only
  missing for a moment while a sound closes; macOS can pause a thread in that moment. A size then turns negative, and one clear wipes a whole heap.
  When macOS reports show the same clear or copy with a huge size, look for the read before it, and take its buffer away on purpose to prove it.
- **Name a settings row by what is seen, not by what the code looks like** (same game). A smear from one point was taken for motion blur; it was the sun's
  rays. Compare both settings in a scene where the effect's strength is not 0.
- **A comparison of settings is void when the game was paused**: another session's measurement stopped it and all pictures were equal. Wait for the
  game to take the setting and for new pictures, and let the last picture go back to the first setting: it has to be equal to the first.

- **A longer look-ahead needs a check at the end of the data** (NFS SE PC, 2026-12-30). A patched constant loaded 46 track slices ahead instead of 30; the
  files end 45 behind the finish line, so every race on an open road stopped there. The tests drove only the first minute. After a change of a view
  distance or a streaming window, test the last metres of the shortest level, and make a test switch that puts the player there.
