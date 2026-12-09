# Performance: find the first bottleneck

60 fps was reached at 1x internal resolution in the ports where it was measured (Apple M1 Pro): NFS Underground 1 and
2, NFS ProStreet races after the guard-stall fix, Chamber of Secrets after the feedback-copy fix, HP1 on PS2, Harry Potter
7 parts 1 and 2. ProStreet's later 50 to 59 fps gain is unproven (a loaded machine). Higher scales are GPU-bound in the
heavier Xbox 360 games (part 1 at 2x: 38-50 fps; part 2: 1.5x 55-57, 2x 46-48). A port that sits at 40-50 fps at 1x is
paying for something specific in the runtime or recompiler. Find it with measurements.

## Method

1. **Measure a per-frame budget.** For one representative scene record:
   - the **CPU critical path** (the main game thread's CPU time per frame);
   - the **GPU's executing time** per frame;
   - the **waits between them**: dispatcher/sync waits, guard stalls (CPU waiting for the GPU on vertex or texture
     memory), pipeline-compile waits;
   - what **loads every frame**: uploads, scaled resolves and loads, file reads, page faults.
2. **Fix the first limit only.** Measure again. Move to the next. Keep a table of before and after numbers.
3. **Never accept "CPU-bound by game code" without a profile.** In one port that reading was wrong twice: the main
   thread's time was in the runtime, then in recompiler output.
4. Port-side tweaks are fine where the game is wasteful, if what it shows and how it plays stay the same.

## Measure without disturbing the game

- `sample` slows the game itself (30-45 fps while it runs) and makes the main thread look 99% busy. Use **per-thread CPU
  time** (`proc_pidinfo`, `PROC_PIDTHREADINFO`) and per-frame GPU timing and per-pass profiles from the runtime.
- Measure GPU time on an idle machine: another game running in a parallel session doubled the measured GPU ms.
- On a shared machine, **A/B inside one run**: a switch that turns features off in every other 120-frame window; the
  gain is the median over adjacent window pairs.
- Log flips per second with the tester's real settings before assuming a frame cap. A heavy setting (4x scale plus
  ambient occlusion) gave 43 fps with uneven 60/30 pacing that felt like 30 fps plus input lag.
- Frame pacing: before scaling timesteps for 60 fps, read the present interval and test 30 versus 60 on a moving
  camera. A "30 fps lock" can be a present interval with the world on its own fixed step (one engine already separated
  a fixed 20 Hz world step from picture rate: only the present interval needed a hook).

## Findings, with numbers (M1 Pro unless stated)

| Cost found | Evidence | Fix | Result |
|---|---|---|---|
| **Dispatcher wake-ups.** One condition variable for all waits broadcast to every guest thread on each release | 48% of main-thread samples in `psynch` (`cvbroad`, `mutexdrop`, `mutexwait`); dispatcher sync 9 of 19.2 ms a frame | A condition variable per wait; a change wakes only threads queued on that object | 52 to 60 fps at 1x; sync under 0.5 ms |
| **TSO loads in hot leaf functions.** Guest memory ordering made every load an acquire load (`ldapr`, about 3.5 ns, they serialise loads) | A 4x4 matrix multiply took 245 ns a call (66 ns without ordering); top CPU cost in the profile | Plain loads and stores for a short list of leaf math and `memcpy` functions, ordering kept everywhere else; hidden symbol visibility removed dyld stubs; inlined register save/restore helpers; register caching in recompiled functions | Main thread 9.1 to 5.2 ms a frame; process CPU 222% to 193% of a core |
| **Repeated resolves and refills** | The game copied scene depth and colour out twice with nothing drawn between; a big shadow map's memory reused by post buffers | Skip a resolve to the same address with nothing drawn between; do not refill a page a resolve covers whole | 0.75 ms and 2.6 ms of GPU at 2x; 1.7-3.9 ms across scales |
| **Feedback copies for unread stages** | 136 render passes a frame split by blits | No copy for a texture stage the combiners never read | 24 to 60 fps |
| **Guard stalls on dynamic vertex data** | 11-12 ms a frame stalled on two dynamic vertex buffers | Copy "dynamic" ranges (up to 512 KB) into a ring, sticky for 300 frames | 43-47 to 60 fps |
| **Shader compile time** | 540 ms a fragment shader at the OS-default shader language versus 43 ms at an older language version | Compile with MSL 3.0; on-disk program and pipeline cache | First-run worst frame 5.5 s to 176 ms |
| **Pipeline waits after a loading screen** | One 9.3 s frame: each new pipeline waited for in full, one at a time (cold MoltenVK, 100-600 ms each) | Bounded wait (50 ms a frame, 100 ms total, rest queued, draws skipped until ready); warm-up list replayed at boot | Worst wait 1521 ms to 51 ms; pop-in gone on a warm cache |
| **Pipeline cache load on the command thread** | Black screen 12-22 s at boot when the OS shader cache had been evicted | Load the cache on its own thread | Boots without a frame 90 to 0 of 40 |
| **Software rasterizer at high scale** (NFS II SE PC, Glide) | CPU raster at 3x 16:9: 27.8 fps; 4x: 15.9 | Replay the Glide display list as Vulkan draws on the host thread | 60 fps at 1x-3x, 57.6-59 at 4x 16:9 |
| **Software 8-bit drawing at high scale** (NFS SE PC, no 3D API) | CPU drawing at 4x: 13-18 ms a picture; at 4x 16:9 the 60 fps mode gave 53 median / 33 low, 120 fps mode 65 / 33.5 | Record every writer of the 3D pass as pixel rows in drawing order; draw them on the GPU into an 8-bit index image, palette and 2D overlay in a compose pass (0.07 ms a frame to record) | 60 fps at 1x-4x (5% low 57.9-59); 120 fps mode 98-100 at 4x; same-frame shots pixel-identical |
| **GPU-bound at high scale** | Idle 2x: 19-20 ms GPU; scene passes about 8.5 ms | Nothing to fix in the runtime; merging passes gained under 0.3 ms | Documented as the limit |

Notes on that last row: guard stalls at 1.5x/2x can be back-pressure from a GPU that is the limit, not a bug. Rule out
a cause by trying it (merging passes) before rewriting it.

## Checklist for a slow scene

1. Is it the GPU (GPU ms near frame time) or the CPU (main thread ms near frame time)?
2. If CPU: per-thread CPU time, then a profile of the main thread, split into game code, dispatcher/sync, memory
   ordering and kernel calls.
3. Sync waits: per-wait wake-ups, lock hand-offs, guard stalls.
4. Per-frame loads: uploads, scaled resolves, file reads, shader compiles.
5. Menus without a frame limit: count swaps per second (NFS II SE PC swapped 300 a second); pace them to the display.
6. Re-measure with the tester's real settings (internal resolution, effects) before trusting the number.
