# Performance: find the first bottleneck

The order that worked in every port. The hooks, switches and all numbers of a console are on its page, under "Make it fast":
[Xbox 360](platforms/xbox360.md#3-make-it-fast), [Xbox](platforms/xbox.md#make-it-fast), [PS2](platforms/ps2.md#10-make-it-fast),
[PS1](platforms/ps1.md#11-make-it-fast), [PC](platforms/pc.md#make-it-fast). All numbers: Apple M1 Pro unless stated.

A console game should hold its full rate at 1x. A port that sits at 40 to 50 pictures a second there pays for something specific in the runtime or the
recompiler. What the finished ports reach: Xbox 360, about 60 at 3x in the four Black Box racing games, Kung Fu Panda, Half-Blood Prince and Order of the Phoenix, 60 at 2x
in both Deathly Hallows games and Mirror's Edge ([table](platforms/xbox360.md#32-the-steps-by-what-they-gave)); Xbox, 60 or the game's own 30, mostly at 3x to 8x
([caps](platforms/xbox.md#make-it-fast), step 7).

## Method

1. **Make it right first.** A fast wrong picture proves nothing, and each speed-up is checked by equal pictures and an equal game.
2. **Find out which side is the limit.** Set the scale to 1x. If the rate goes up, the graphics chip is the limit; if it stays, the processor is, and
   work on the renderer cannot help. Copies drawn by the chip brought Carbon at 3x from 47 to 60 pictures a second; the same change gave ProStreet
   nothing, because its chip had 10 to 14 of 16.7 ms to do and its processor was late.
3. **Measure a per-frame budget.** For one representative scene record:
   - the **CPU critical path** (the main game thread's CPU time per frame);
   - the **GPU's executing time** per frame and per named pass;
   - the **waits between them**: dispatcher/sync waits, guard stalls (CPU waiting for the GPU on vertex or texture
     memory), pipeline-compile waits;
   - what **loads every frame**: uploads, scaled resolves and loads, file reads, page faults.
4. **Look at the runtime's share before you blame the game's code.** Sample the busy thread for some seconds of the slow place and sort by who owns the
   code: the game, the runtime, the system. ProStreet's slow seconds were written down as "the game's own program is too slow"; 44 % of its main thread
   stood in a signal handler of our own ([accesses that trap](platforms/xbox360.md#33-accesses-that-trap)). In one older port "CPU-bound by game code" was
   wrong twice: first the runtime, then recompiler output. "Limited by the game" is a result only when the runtime's share is small.
5. **Fix the first limit only.** Measure again. Move to the next. Keep a table of before and after numbers, with the zeros: a fix that saves one game
   can give nothing in the next. HP1's stutter fixes (frames of 100 ms or more 54 to 10) changed nothing in both Underground games.
6. Port-side tweaks are fine where the game is wasteful, if what it shows and how it plays stay the same.

## Measure without disturbing the game

**What to count**

- **Late pictures, not the average.** Deathly Hallows Part 2 showed "60.0" at 3x while 668 of 3,077 pictures stood too long in motion. Take the times at which
  pictures reach the screen ([windowed pacing](testing-and-debugging.md#windowed-pacing)).
- **The movement, not only the pictures:** [lessons learned](lessons-learned.md#clocks-pacing-and-speed).
- **GPU time without overlap.** Command buffers overlap once the GPU is the limit. Start to end of each, added up, tripled from 3x to 4x for 1.8 times the
  pixels (Goblet of Fire). Count `end - max(start, end of the one before)`. Check: the cost should follow the pixel count.
- **Each named render pass** (Metal timestamp samples at the pass borders): one number a picture does not say which effect is dear.
- Never work out a GPU time from a picture rate: 14.5 ms worked out so was wrong.
- Per-thread CPU time (`proc_pidinfo`, `PROC_PIDTHREADINFO`). `sample` slows the game itself (30-45 fps while it runs) and makes the main thread look 99 %
  busy: read its shares, not the rate.

**The run**

- **Full screen, the game in front, screen unlocked,** with the worst particle scene (a stuck car with spinning wheels), not in a window on an easy
  road.
- **An idle Mac.** Another game running beside it doubled the measured GPU ms. Gate on idle CPU (75 % or more), not on the load average: an idle Mac kept
  a load average of 3 to 4.
- **One change at a time, old and new in turn, 3 to 4 runs each.** The same build was 21 % slower an hour later on the same Mac, which made a good change
  look 16 % worse. A merge can hide a gain: a frame of Mirror's Edge took 28.56 ms, after a merge of other ports' work 29.18, with the change under test
  28.17. On a shared Mac switch the feature in every other 120-frame window of one run and take the median over neighbouring windows.
- **The player's own settings.** A heavy setting (4x plus ambient occlusion) gave 43 fps with uneven 60/30 pacing that felt like 30 fps plus input lag: log
  pictures a second before looking for a frame cap.
- **Say cold or warm.** A run in a throwaway `HOME` starts with an empty shader store. macOS keeps a second cache of its own, so a "cold" run on the
  same Mac may still be half warm (`RECOMP_MTL_COLD=1` on Xbox avoids it).
- **Look at what the default switches print.** The Xbox executor's default switch also turned on a GPU trace with `fflush`: 10,243 of 14,981 log lines in
  95 s. Its cost was not measured. Set `RECOMP_QUIET=1`.
- **No frame dump in a timed run:** 370 to 430 ms each on Xbox, 67 to 150 ms on Xbox 360. A frozen race draws nothing and measures nothing.
- **A scale ladder: repeat a failed step before you lower the cap.** One frame can fail a step: 217 ms at 2x in Futurama was 187 ms of compiling 17
  shaders on the first run. Say in the result what stays unexplained (one 100 ms frame at 4x).
- **Pick the time window with one clock.** The step log used a clock that runs while the Mac sleeps, the frame file one that does not; they were 6.3 s
  apart, so the window was wrong.
- **Frame pacing:** before scaling timesteps for 60 fps, read the present interval and test 30 versus 60 on a moving
  camera. A "30 fps lock" can be a present interval with the world on its own fixed step (one engine already separated
  a fixed 20 Hz world step from picture rate: only the present interval needed a hook).

## Findings, with numbers

### Graphics chip

| Cost found | Evidence | Fix | Result |
|---|---|---|---|
| **Copies out of the console's picture memory** (Xbox 360, above 1x) | more than half of the frame in Carbon and Mirror's Edge at 3x | share the texture, or draw the copy; write to console memory only when it is read ([3.5](platforms/xbox360.md#35-copies-out-of-edram)) | Carbon 47 to 60, Mirror's Edge 18.7 to 34 pictures a second at 3x |
| **One general shader for a fixed-function API** (High Stakes PC, Glide) | 4.5 ms plus 3.4 ms for each full screen of transparent pixels; dust: 6.8 to 12.7 screens | the same function compiled for each of the game's settings with function constants, before the menu | 29.9 to 58.3 and 29.8 to 54.8 pictures a second in two falls at 4x, 0 pixels differ |
| **Pixel shader chosen by state, not by draw** (Goblet of Fire, Xbox) | one text per state tested at run time what the CPU knows at the draw: discard, clip range, border, divide. A shader that can discard keeps the GPU from skipping hidden pixels | choose the text for each draw ([Xbox](platforms/xbox.md#make-it-fast), step 6). A run-time `if` around the divide did not help | opaque layers 3.52 to 0.66 ms; campfire at 3x 17.3 to 6.7 ms; pictures bit for bit equal |
| **Effects that end the render pass, with MSAA** (Hot Pursuit 2 PS2) | GPU time per named pass | join passes, no unneeded store or resolve, per-sample work only at edges, `return` after discard | 67.7 to 17.8 ms (locked screen: the ratio counts) |
| **MoltenVK and a wait for each picture** (Hot Pursuit 2 PS2) | 21.8 pictures a second at maximum | a Metal renderer with two pictures under way and shaders made for each draw | 90.8, worst second 12 to 61 |
| **Palette textures read from an enlarged picture memory** (PS1) | recordings drawn again with a timer | an unscaled copy for indices and palettes | texture filters 20 to 32 % cheaper at 6x and 8x |
| **Repeated resolves and refills** (Xbox 360, old stack) | scene depth and colour copied out twice with nothing drawn between; a big shadow map's memory reused by post buffers | skip a resolve to the same address with nothing drawn between; do not refill a page a resolve covers whole | 0.75 ms and 2.6 ms of GPU at 2x; 1.7-3.9 ms across scales |
| **Feedback copies for unread stages** (Chamber of Secrets, Xbox) | 136 render passes a frame split by blits | no copy for a texture stage the combiners never read | 24 to 60 fps |
| **Software rasterizer at high scale** (NFS II SE PC, Glide) | CPU raster at 3x 16:9: 27.8 fps; 4x: 15.9 | replay the Glide display list on the GPU | 60 fps at 1x-3x, 57.6-59 at 4x 16:9 |
| **Software 8-bit drawing at high scale** (NFS SE PC, no 3D API) | CPU drawing at 4x: 13-18 ms a picture; at 4x 16:9 the 60 fps mode gave 53 median / 33 low, 120 fps mode 65 / 33.5 | record every writer of the 3D pass as pixel rows in drawing order; draw them on the GPU into an 8-bit index image, palette and 2D overlay in a compose pass (0.07 ms a frame to record) | 60 fps at 1x-4x (5% low 57.9-59); 120 fps mode 98-100 at 4x; same-frame shots pixel-identical |

### Processor and waits

| Cost found | Evidence | Fix | Result |
|---|---|---|---|
| **Accesses that trap** (Xbox 360) | `_sigtramp` high on a game thread | an unaligned eight-byte access goes as two of four ([3.3](platforms/xbox360.md#33-accesses-that-trap)) | ProStreet's race at 3x: mean 53.2 to 59.9, main thread 97 to 41 % busy |
| **Work per vertex** (Chamber of Secrets, Xbox) | low at 1x as well: 640 batches of 830 vertices, all 16 attributes tested for each vertex | a mask per batch ([Xbox](platforms/xbox.md#make-it-fast), step 5) | 30.5-33.5 to 59.8-59.9 fps |
| **Dispatcher wake-ups.** One condition variable for all waits broadcast to every guest thread on each release (Xbox 360, old stack) | 48% of main-thread samples in `psynch` (`cvbroad`, `mutexdrop`, `mutexwait`); dispatcher sync 9 of 19.2 ms a frame | a condition variable per wait; a change wakes only threads queued on that object | 52 to 60 fps at 1x; sync under 0.5 ms |
| **Ordered loads in hot leaf functions** (Xbox 360, old stack; the kit has no such list) | a 4x4 matrix multiply took 245 ns a call (66 ns without ordering) | plain loads and stores for a short list of leaf math and `memcpy` functions, ordering kept everywhere else; hidden symbol visibility removed dyld stubs; inlined register save/restore helpers; register caching in recompiled functions | main thread 9.1 to 5.2 ms a frame; process CPU 222% to 193% of a core |
| **Guard stalls on dynamic vertex data** (old stack) | 11-12 ms a frame stalled on two dynamic vertex buffers | copy "dynamic" ranges (up to 512 KB) into a ring, sticky for 300 frames | 43-47 to 60 fps |
| **Exact console floats** (PS2) | the whole multiplier for each product | leave early when a factor's low 16 bits are zero | such a product 14 times faster |
| **Textures loaded again and again** (Porsche PC) | 13,317 loads in 2 s | tell the game of 16 MB of texture memory, not 4 | 27 loads; worst picture 3.84 to 0.15 ms of CPU |
| **A music fade in the loading** (NFS III PC) | `sample` during the load: 1.25 of 1.58 s in one wait; files 0.1 s | shorten that fade | 0.70 s |

Guard stalls at a high scale can be back-pressure from a GPU that is the limit, not a bug. Rule out a cause by trying it (merging passes gained under
0.3 ms) before rewriting it.

### Stops: shaders, pipelines and first use

The Xbox 360 ports now prepare everything before the menu ([everything compiled ahead](platforms/xbox360.md#4-everything-compiled-ahead)). The
rows below are what it cost without that.

| Cost found | Evidence | Fix | Result |
|---|---|---|---|
| **Shader compile time** | 540 ms a fragment shader at the OS-default shader language versus 43 ms at an older language version | compile with MSL 3.0; on-disk program and pipeline cache | first-run worst frame 5.5 s to 176 ms |
| **Pipeline waits after a loading screen** | one 9.3 s frame: each new pipeline waited for in full, one at a time (cold MoltenVK, 100-600 ms each) | bounded wait (50 ms a frame, 100 ms total, rest queued, draws skipped until ready); warm-up list replayed at boot | worst wait 1521 ms to 51 ms; pop-in gone on a warm cache |
| **Pipeline cache load on the command thread** | black screen 12-22 s at boot when the OS shader cache had been evicted | load the cache on its own thread | boots without a frame 90 to 0 of 40 |

- **First-use costs outside the shaders.** Decoder tables, the first font, the settings menu's own pipeline and the renderer's own kernels each cost a stop
  when first needed. Do them before the first picture. List the pictures over 60 ms of a first run: each is one of these.

## The counter is high, yet it moves unevenly

1. **Log two things for each picture:** the time at which it reached the screen, and the place of a car (or figure) and of the camera. Then count for one
   second the different pictures and the changes of place. Take it at the game's own rate setting first. Xbox 360: `X360_PICTURE_LOG=1`,
   `X360_MOTION_LOG=1` with `tools/motion_report.py`; Xbox: `RECOMP_PRESENT_LOG`; PC: the car's place with
   `NFSPC_SIMLOG` (`games/<id>/simtest.c`); another port needs a log of its own, written where the world's step ends.
2. **The places change less often than the pictures:** the game's own steps are the limit, and work on the renderer cannot help (High Stakes: 64 pictures
   and more, 32 steps; [PC](platforms/pc.md#frame-rate)). Look for a step length in the data
   ([lessons learned](lessons-learned.md#clocks-pacing-and-speed), "A real 60"), or draw pictures blended between two steps
   ([top issues](top-issues.md) 63, 69, 70). Without either, say it in the known issues.
3. **Some pictures hold no step, others two:** the clock that turns time into steps beats against the pictures
   ([whole steps of the world](platforms/xbox360.md#52-whole-steps-of-the-world)).
4. **Steps are even, the times on the screen are not:** pacing ([Xbox](platforms/xbox.md#game-clock-and-presentation),
   [Xbox 360](platforms/xbox360.md#51-when-a-picture-reaches-the-screen), [PS1](platforms/ps1.md#5-timing-and-pacing)). Judge it in full screen
   ([windowed pacing](testing-and-debugging.md#windowed-pacing)).
5. **Both even, single long pictures:** [stops](#stops-shaders-pipelines-and-first-use).

## Checklist for a slow scene

1. Is it the GPU (GPU ms near frame time) or the CPU (main thread ms near frame time)? Does 1x change the rate?
2. If CPU: per-thread CPU time, then a profile of the main thread, split into game code, dispatcher/sync, signal handlers, memory
   ordering and kernel calls.
3. Sync waits: per-wait wake-ups, lock hand-offs, guard stalls.
4. If GPU: time per pass, then copies, passes that only load and store, layers of see-through things, samples of anti-aliasing, shadow maps.
5. Per-frame loads: uploads, scaled resolves, file reads, shader compiles.
6. Menus without a frame limit: count swaps per second (NFS II SE PC swapped 300 a second); pace them to the display.
7. Single long frames: [a profile per thread](testing-and-debugging.md#finding-the-cause-of-a-hitch-per-thread).
8. Re-measure with the player's real settings (internal resolution, effects) before trusting the number.
