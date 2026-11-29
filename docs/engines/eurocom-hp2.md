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
| Movies | XMV through the Xbox video overlay (`UpdateOverlay` / `EnableOverlay`); replaced by YUY2 to XRGB on the CPU and a movie layer in the renderer |
| Modes | a mode stack with vtables (save mode, game mode, ...); handlers reached through object type tables, not direct calls |
| Saves | the retail game has no save menu: autosave to the New Game slot at story points; a scroll item pushes the save mode. Save signatures 8340 B + 20 B |
| XDK glue | memmove, vblank ISR, PGRAPH handler, DPC, DSOUND DSP post, AC'97 reset, `D3D_BlockOnTime` found by prologue pattern; XInput from a reference port |

## Engine-wide hook patterns

- Skip logo movies: the movie-open function returns at once for `warner.xmv` and `ea_logo_*.xmv`.
- Skip cutscenes: one press (hidden from the game); the real limit is the frame loop waiting on the GPU in the world
  render and in Swap. While skipping, run those only every 250 ms (about 30x). **For any title's fast-forward: skip render
  and Swap per pass, not just the vblank** (a vblank turbo alone gave 1.3x). Stop at the first pass out of camera mode 7.
  The audio clock can only run 6x, so the one-shot sounds the cutscene started are still playing when it ends: end them
  with the fast-forward (2026-11-29, 0.1.4), or the speech outlives the scene.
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
9. XDK 5028 leaves the transform constants to the chip: do not assume a newer XDK's behaviour.
10. **An empty stub is silent:** run the stub check after every lift and again after seeding.
11. A crash seen only in a play test was reproduced from that save by level warp plus pad-replay alignment (3/3 runs).

## Games on this engine

| Game | Page | Public repo |
|---|---|---|
| HP2 Chamber of Secrets (Xbox) | [page](../games/hp2-chamber-of-secrets-xbox.md) | github.com/sanyokkua/hpcos-xbox-port |
