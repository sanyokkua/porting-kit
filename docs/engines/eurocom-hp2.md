# Engine: Eurocom (Harry Potter and the Chamber of Secrets, Xbox, 2002)

**Not HP1's engine.** Chamber of Secrets (CoS) on Xbox is by **Eurocom**; HP1 Xbox is Warthog (`.hog`). Only the
platform stack carries over from the HP1 port; HP1's game hooks do not apply. Any other Eurocom title of that era could
reuse this page's facts as a starting point, not its addresses.

Platform: [Xbox](../platforms/xbox.md). See also [top issues](../top-issues.md), [settings overlay](../settings-overlay.md),
[release and installer](../release-and-installer.md).

## How to recognise it

- Files `.geo`, `.gdt`, `.sdt`, `.snd`, `.mus` (under `EAMusic/`), `.mpf`, `.fxm`, `xbfat.fat`; movies `.xmv`.
- Xbox title id `0x4541000E`, XDK **5028** (older than HP1's 5659, NFSU1's 5558, NFSU2's 5849).
- Cutscene file prefixes name the level in logs: `cs_lvbor_*` Borgin & Burkes, `cs_lvda_*` Diagon Alley, `cs_lvlky_*`
  Leaky Cauldron, `cs_lvmen_*` Menagerie, `cs_lvwmp_*` Whomping Willow, `cs_nit*` night, `cs_dy101_*` day 1.

## Architecture and subsystems

| Subsystem | Notes |
|---|---|
| File cache and loader | a cache worker thread reaps finished requests; the main thread hooks a callback per request. On the console the DVD makes the hook come first. A race that depends on I/O latency needs the latency's ordering back, not more locking |
| Loader callbacks | 12 callbacks `cb(id, status, value)` set the next state, release the request (blocking on the cache lock), *then* store the result: the main thread used a stale file id. "State flag, then data" in guest code is a race on a fast host |
| Movies | XMV through the Xbox video overlay (`UpdateOverlay` / `EnableOverlay`). Since 0.2.0 (2026-12-19) the kit's PVIDEO model draws them unchanged: XDK 5028 writes the same register block as later XDKs (YUY2, two surfaces). The title does not flip while a movie plays |
| Modes | a mode stack with vtables (save mode, game mode, ...); handlers reached through object type tables, not direct calls |
| Saves | the retail game has no save menu: autosave to the New Game slot at story points; a scroll item pushes the save mode. Save signatures 8340 B + 20 B |
| XDK glue | memmove, vblank ISR, PGRAPH handler, DPC, DSOUND DSP post, AC'97 reset, `D3D_BlockOnTime` found by prologue pattern; XInput through the kit's pad code (0.2.0) |

## Clock and frame loop (measured 2026-12-19/20, CoS 0.2.0)

- **One world step per main-loop pass, at the vblank rate.** The pass runs input, logic, projection, world render, 2D
  flush, then Swap (presentation interval one vblank). There is no stopwatch or `QueryPerformanceCounter` in the step:
  the game assumes 60 Hz. So the step lock only paces flips to 59.94 Hz and counts one virtual vblank per Swap; nothing
  is virtualised inside the game (the EA 100 Hz sound timer did not need it: replays stayed identical).
- **Seed:** the engine keeps a two-word random pair (state and its initial value) plus the C runtime's `rand` state on
  the main thread; seeding both at the level start made replays repeatable.
- **Load sync is needed even with a fixed step:** a read completing one pass earlier on a fast host made a cutscene
  start one pass early (2 of 3 replays split at the same tick). Waiting in the game's read-status poll until the read is
  done, only when the game thread holds no guest lock, fixed it (no deadlock in 8 runs).
- **Game logic reads the renderer's output:** entity draws stamp "last drawn" with the pass counter when the frustum
  test passes, and AI/trigger code reads "passes since drawn". Hor+ or any wider frustum must be applied in the render
  call only and keep the stamp test at 4:3, or game logic changes.
- Step rate measured in play: 59.955-59.974 steps/s (+0.02-0.06 % vs 59.94) on a loaded machine; opening cuts 58.08/s
  from late host flips.

## Engine-wide hook patterns

- Skip logo movies: the movie-open function returns at once for `warner.xmv` and `ea_logo_*.xmv`.
- Skip cutscenes (0.2.0 design, 2026-12-20): one press of Start or Back in a cut (hidden from the game) runs the cut
  fast to its own end; every world step still runs, in the same order. **Do not skip the world render:** it draws from
  the game's random numbers (leaving it out changed the step log at step 3). Skip the main loop's Swap and drop that
  pass's draws in the executor instead, showing one picture every 0.1 s. **Keep host clocks the game reads in step with
  its passes:** sound emitters poll "has my sound ended" and then pick the next sound at random, so the APU clock moves
  one console frame of sound per pass and each pass waits for it (without it the game split from the normal run at
  step 3179); a hidden pass during a file read or a busy loader lasts one console frame with the guest lock released.
  Result: state identical through 4,500 steps with and without the skip, the Burrow's opening cut 15 s instead of 62-66 s
  (about 4x). In a cut means camera mode 7, or the player held by the scene once the cut has begun; never on a choice
  prompt, the pause, a save, a level change, the front end.
  **Tried before and not good:** a faster vblank alone gives 1.3x, because each pass waits for the GPU (`sample`: 93 % of the game thread in
  the world render, waiting for push-buffer and vertex space); a picture only every 250 ms 2.4x; leaving out render and Swap about 30x, but
  it changed the game and cut the speech; vblank or sound chip at 10x and more starve the timer thread.
- **Wide view:** the front end stacks full-screen 4:3 layers over a 3D sky: draw it 4:3 with bars. One routine draws both the HUD's button
  signs and the check boxes of the in-play scroll menu: decide "HUD or menu" by the caller's return address, not by the routine. The title's
  picture is made of tiles that need the quad clamp (`nv2a_mtl_quad_clamp`), or thin lines show between them.
- Level warp for dev: set the level and start point; a warp without a start point can drop the player outside every room.

## Lessons for the next port on this engine

1. **Differential testing** found a one-sided Climb/Grab/Pull bug in one run. The game dumps registers, x87 state and
   memory before and after one call of a lifted function (Harry's update); a script runs the *original x86 bytes* from the
   "pre" dump in Unicorn and compares with the lifted code's "post" dump. Cause: asin(±1) loads π/2 with an x87 `fld` of
   an 80-bit value, lifted as a 4-byte float (≈ 0), so the heading was 90° off along an axis. Fixed in the lifter for every
   port (m80 loads/stores: 19 loads and 4 stores in CoS; 21 and 4 in HP1).
2. **Stubs that are really code.** The lifter turns unreachable-looking functions into "wild call" no-op stubs. 99 were
   found at first, 50 real; later 45 stubs, 33 real. Audit with a stub-check tool; add seeds; iterate. A function reached
   only through data (a scroll handler tail-jumping into a save routine) shows up as an empty stub.
3. **Fog, W-buffer and render-target aliasing:** viewport scale/offset also load vertex constants 58/59; no-alpha formats
   read alpha 1; a W-buffer mode (`SET_CONTROL0` bit 16) needs depth = w/zmax from a perspective-correct varying.
4. **A "shadow" that moves with the camera:** check stages that sample render targets with border addressing (the
   character shadow map's border colour was white on Metal).
5. **APU physical addresses:** heap VAs from `MmGetPhysicalAddress` were read as arena addresses by the APU (screeching
   movie sound): tag DSOUND callers' addresses.
6. **A clean install finds crashes no dev run did** (controller sleeping: pad list rebuilt from two threads).
7. 4:3 game: tell it it has a 4:3 TV (`RECOMP_WIDESCREEN` default 0), or Fit stretches the picture.
8. **The console's timing is a hidden contract:** the slow DVD hid the file-cache race. Restore the ordering, not the delay.
9. XDK 5028 leaves the transform constants to the chip: do not assume a newer XDK's behaviour. Its
   `InsertCallback` passes callback and argument through two clear-value registers that must be latched (see
   [Xbox renderer](../platforms/xbox.md#6-renderer-nv2a-on-metal)).
10. **An empty stub is silent:** run the stub check after every lift and again after seeding.
11. A crash seen only in real play was reproduced from that save by level warp plus pad-replay alignment (3/3 runs).
12. **Many small vertices, not pixels, made it slow:** levels 7 and 10 send about 640 batches of about 830 vertices a frame; the cost was in the
    push-buffer executor ([Make it fast](../platforms/xbox.md#make-it-fast), step 5).
13. **A replay that splits only on a busy Mac** was the sound chip on the wall clock: a sound ended some passes earlier and the next one was drawn
    from the random numbers at another step. A log of every random draw with step, caller and thread showed four extra draws from the sound
    emitters. CPU load on purpose (12 busy processes, or two replays and 8) did not bring it back; a forced stall at a step did, every time.
    In proof runs the APU follows the game's passes (off while a movie plays).

## Games on this engine

| Game | Page | Public repo |
|---|---|---|
| HP2 Chamber of Secrets (Xbox) | [page](../games/hp2-chamber-of-secrets-xbox.md) | github.com/sanyokkua/hpcos-xbox-port |
