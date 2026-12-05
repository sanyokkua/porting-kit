# Top issues: symptom lookup

Symptoms seen across ports, with the usual cause and how it was found. "Seen in" names an example game, not a limit.
Background: [pitfalls.md](pitfalls.md), [testing-and-debugging.md](testing-and-debugging.md). Game pages:
[games/README.md](games/README.md).

| # | Symptom | Likely cause | Fix / how to find it | Seen in (game) |
|---|---|---|---|---|
| 1 | Feature silently does nothing (save scrolls, a search that never ends) | A real function lifted as an empty stub, or called only through an immediate or table | Audit every stub; immediate scan; seed real starts only | Harry Potter 2 and 3 (Xbox) |
| 2 | Crash or freeze far from the cause, stack off by 12-16 bytes | Empty stub on a shared exit (`pop; pop; ret`), or a seed that split a function | Classify stubs; read the wild-call log (return address, last 16 targets) | Harry Potter 2 (Xbox: 12 bytes, empty stub); Harry Potter 4 (Xbox: 16 bytes, a seed that split a body) |
| 3 | 90 s black screen after a cutscene | A seed inside an instruction cut a per-cut handler | Remove the seed; seeds must be instruction starts | Harry Potter 1 (Xbox) |
| 4 | Character turns 90 degrees on straight stick input | 80-bit x87 loads lifted as 4-byte floats (asin of 1 gave 0) | Differential test in Unicorn; grep every operand size | Harry Potter 2 (Xbox) |
| 5 | A scene is drawn or left black wrongly after float compares | Flags read by `lahf` not set by the compare | Make compares set the flags the next instruction reads | Harry Potter 1 (Xbox) |
| 6 | Pure left/right stick input does nothing; aiming works only sometimes | Square root read the wrong register (confirmed); float-to-int rounded instead of truncating (suspected for the aiming, not confirmed) | Diff each FPU/VU instruction against the reference interpreter | Harry Potter 1 (PS2) |
| 7 | Deterministic crash about 2 minutes (106 s) into a new game | A branch to a non-function address silently dropped by the recompiler | Make it fatal; add secondary entries; scan generated code for error markers | Harry Potter 5 (Xbox 360) |
| 8 | Crash or hang 3-4 minutes into combat; audio middleware heap corrupted | A count-branch return form did not end a function; the CRT `memset` was cut short | Fix function bounds; compare function by function in every port of the platform | Harry Potter 7 part 1 (Xbox 360) |
| 9 | Hundreds of "switch jumps outside function" errors | C++-exception functions carry data bytes before them | Declare those bytes as data ranges | Harry Potter 5 (Xbox 360) |
| 10 | Load hang about 1 boot in 8 | A guest file-cache worker finished a request before the main thread hooked its callback (instant I/O) | Hold the worker during request setup; restore the console's ordering; trace events | Harry Potter 2 (Xbox) |
| 11 | Boot stalls at frame 2 | A waiter took its own semaphore release back | Ticketed wait queue: satisfy the oldest waiters first | Harry Potter 6 (Xbox 360) |
| 12 | Logos wait for their timeout; the clock stands still | Periodic timer API was an empty stub | Implement periodic timers; expect missed seeds next | Harry Potter 4 (Xbox) |
| 13 | "Load Failed" on every save | An overlapped call completed with the wrong return value | Complete the overlapped and return the pending status | Harry Potter 7 part 1 (Xbox 360) |
| 14 | Abort only on a clean install, with a pad that went to sleep | Two threads touched SDL's device list | Only the main thread enumerates pads; stress with a hotplug switch | Harry Potter 2 (Xbox) |
| 15 | Distant decals z-fight | Depth is w (W-buffer) but z/w was stored | Honour the control bit; treat depth reads as linear | Harry Potter 2 (Xbox) |
| 16 | Decals or a rug vanish along a straight edge, flickering with camera sway | Depth clamped per vertex tilts triangles | Clamp per pixel; near-plane pixel cull | Harry Potter 3 (Xbox) |
| 17 | Mirrored shadow wedges behind objects | Projective lookup with q at or below 0 was sampled | Cull q at or below 0 | Harry Potter 1 (Xbox) |
| 18 | Dark squares under floor shadows | Border colour not honoured (Metal has only black and white borders) | Clamp sampler plus border colour in the shader | Harry Potter 1 (Xbox) |
| 19 | Black menu with all draws present | A surface rebuilt and cleared mid-frame by a narrower UI clip | Reuse the frame's surface; check the draw list first | Harry Potter 1 (Xbox) |
| 20 | Subtitles or movie frames freeze, then jump | Sampled texture hash missed CPU-written palette or linear textures | Hash every byte | Harry Potter 3 and 4 (Xbox) |
| 21 | Slowly building white or red overexposure | A 4x clear never reached the aliased 1x layout | Propagate drawn clears to every layout at the same base | Harry Potter 5 (Xbox 360) |
| 22 | 3D only in a slanted band, the rest old frames | Rectangle list with the right angle at the other corner | Right angle opposite the longest edge | Harry Potter 6 (Xbox 360) |
| 23 | Models blink or vanish; a grey patch where water or a tree should be | Per-tile bin masks skipped by an untiled renderer; sky showing through | Run predicated draws when the mask selects any bin; skip-by-hash bisect | Harry Potter 6 (Xbox 360) |
| 24 | Smoke or opponents drawn through walls; no particles near the player | Pixel-shader depth export not written; particle depth never cleared in overlapped tiles | Write the depth export; clear overlapped depth | NFS ProStreet (Xbox 360) |
| 25 | Lights and shadows slide with the camera at night | Per-pixel position/face parameter generation missing, and separately shadow cascades keeping each other's casters (a depth-only clear refused because alpha test was on) | Implement the parameters; classify depth-only draws as clears. Fixing the first did not fix the second | Harry Potter 7 part 1 (Xbox 360) |
| 26 | Lens flares through walls, only at 60 fps and high scale | Occlusion query read once, result ignored, real count arrived late | Provisional last-count answer, overwritten when the real one lands | Harry Potter 7 part 1 (Xbox 360) |
| 27 | Side bars; picture too narrow | Game renders a smaller buffer and relies on the console scaler | Show a buffer equal to the scaler's source at the output's shape | Harry Potter 5 and 7 (Xbox 360) |
| 28 | One-frame vertex explosions at 60 fps | Write watch opened a whole host page while a neighbouring guest page had a GPU read pending | Wait for pending reads of neighbour pages | Harry Potter 5 (Xbox 360) |
| 29 | Random one-frame glitches in busy scenes only | ARM64 store reordering of lock-free handoffs | A/B with guest memory ordering on | NFS ProStreet (Xbox 360) |
| 30 | Frame hitches of 170-600 ms; worst frame seconds long on a first run | Shader compile at the OS-default language version; pipeline waits after loading | Compile at MSL 3.0; bounded pipeline waits; warm-up list | Harry Potter 3 (Xbox), Harry Potter 7 part 1 (Xbox 360) |
| 31 | Black screen for 12-22 s at boot, sometimes | Pipeline cache loaded on the command thread after the OS cache was evicted | Load the cache on its own thread | Harry Potter 7 part 1 (Xbox 360) |
| 32 | 60 fps option only reaches 44-52 | Dispatcher woke every thread on every release; TSO loads in leaf math | Per-wait condition variable; exempt leaf functions from TSO | Harry Potter 7 part 1 (Xbox 360) |
| 33 | Skipped cutscene leaves the level stuck | A forced end skipped timeline events | Fast-forward the game clock until the scene ends naturally, or use the game's own skip | Harry Potter 3 (Xbox) |
| 34 | Loading screen hangs after skipping a movie | The skip ran the player's teardown and the owning object tore it down again | Set the same flags and return value as the natural end | Harry Potter 4 (Xbox) |
| 35 | "Stuck at 30 fps" or slow pad | A heavy setting (4x plus ambient occlusion) gave 43 fps with uneven pacing (the present interval was 1, as it should be) | Log flips per second with the tester's settings; read the present interval before looking for a cap | Harry Potter 4 (Xbox) |
| 36 | Movie sound screeches | Heap addresses read as physical addresses by the audio device | Every device that takes physical addresses must resolve them | Harry Potter 2 (Xbox) |
| 37 | Wrong-language text on a USA disc | Region query answered "all regions" | Answer the single region value | Harry Potter 7 part 1 (Xbox 360) |
| 38 | Game runs at PAL speed | Video-region query not answering NTSC | Answer NTSC for NTSC discs | Harry Potter 3 (Xbox) |
| 39 | App only runs on the build Mac | Homebrew libraries linked | Build dependencies from source for the minimum macOS | Several |
| 40 | dyld SIGKILL on a copied dylib | Broken signature after copy | `codesign -f -s -` | NFS Hot Pursuit 2 (PS2) |
| 41 | Game exits at boot | An import stub that exits loudly (achievement enumerator, speaker config) | One missing kernel/XAM behaviour per blocker; read Xenia's | NFS ProStreet (Xbox 360) |
| 42 | Black screen after the intro | The game reads kernel thread objects directly (`GetExitCodeThread`); runtime handles are host objects | Hook the game's own XAPI wrapper (same fingerprint in every EA Xbox 360 game seen) | NFS ProStreet (Xbox 360) |
| 43 | Job threads crash within seconds | Per-processor data at PCR+0x10C; `KeSetAffinityThread` did not set the processor | Set the PCR processor on affinity | NFS Undercover (Xbox 360) |
| 44 | Cars and road missing | Unimplemented shader fetch opcode (`getWeights`, 19) | Implement it in the shader translator | NFS Undercover (Xbox 360) |
| 45 | Single over-exposed or dark frames | A snapshot of a GPU resolve target taken before the resolve landed | Never snapshot memory with a GPU write pending; count 1-2-frame spikes with `signalstats` (0.66 to 0.01 a second) | NFS Undercover (Xbox 360) |
| 46 | XMA voices silent | XAudio programs XMA contexts through MMIO registers, not the XMA API | Route the MMIO stores to the XMA decoder | Harry Potter 7 part 1 (Xbox 360) |
| 47 | "Out of Memory" while loading | Last heap sized from `MmQueryStatistics`, which counted the runtime's own heap as the title's | Leave the runtime heap out of the title's pages | Harry Potter 7 part 1 (Xbox 360) |
| 48 | After a skip the cutscene's sound plays on, or the screen stays black (140 s) | The skip ended only the movie file; the level waits for the cutscene's timeline | Use the game's own skip | Harry Potter 7 part 2 (Xbox 360) |
| 49 | Game quits on a message box or keyboard prompt | XAM dialog imports were stubs that called `_Exit` | Answer them (default text, complete the overlapped) | Harry Potter 7 part 2 (Xbox 360) |
| 50 | Cutscene narration crawls (one frame per 10 s) | No SPU2 model; cutscene time follows the voices' play position | Model the SPU2 voices on the IOP clock | Harry Potter 1 (PS2) |
| 51 | Sound and vblanks at half speed | Guest time not tied to the host clock | EE time follows the host clock | Harry Potter 1 (PS2) |
| 52 | Exit doesn't save | The upstream's quit did `_exit`; Windows saved on window close | Save before quitting | NFS Hot Pursuit 2 (PS2) |
| 53 | "Mist" and "sliding shadows" in a scene | The port's own ambient-occlusion pass linearised a W-buffer depth with the wrong near/far | Linear mode for W-depth; check the port's post effects before the game | Harry Potter 2 (Xbox) |
| 54 | Crash in about 1 of 6 boots under load | A GPU callback's latched registers overwritten by a later clear before the deferred handler read them | Hold the pair until the trap is taken | Harry Potter 2 (Xbox) |
| 55 | Crash right after one cutscene, `[ICALL] Failed` on an address inside a function | A seed split the function; its switch kept only the arms before one in the other piece | Remove the splitting seed; compare each switch's arm count with its bound | Harry Potter 1 (Xbox) |
| 56 | A skipped cutscene's speech plays on for seconds over the game | The fast-forward ran the logic far faster than the audio clock; one-shot voices it started were still part-played at its end | End the sounds a fast-forward started when it ends (streams and loops stay) | Harry Potter 2 (Xbox) |
| 57 | Exit code 139 on every quit, the log ends cleanly | A vendored renderer's Vulkan context freed by a static destructor after the presenter destroyed the instance | Free it explicitly before the instance; the smoke gate checks the exit code | NFS 1 (PS1) |
| 58 | Textures warp and vertices shake although PGXP is on | The engine projects most geometry on the CPU; GTE-only PGXP sees the cars only | Hook the CPU projectors and key precise values by the screen word | NFS 1 (PS1) |
| 59 | Menus jump into zeros or crash at a fixed low address after boot (PS1) | A code overlay loaded from disc over a zero region of the exe, not in the recompiled image | Find the overlay's base from its `jal` targets, merge it into the image before function discovery, check it by SHA-1 at install | NFS II (PS1) |
| 60 | 16:9 race with empty bands at both sides (PS1) | GTE post-projection widescreen hack; the game culls against 4:3 in camera space | Scale the X row of the game's own camera matrix by 3/4 for the picture (GTE-matrix hooks alone miss the game's section culling: #65) | NFS II (PS1) |
| 61 | Hardware renderer only: menu text missing or blinking (PS1) | SwanStation's last batch of primitives not drawn before the field is shown | `FlushRender()` before `UpdateDisplay()` at each field end | NFS II (PS1) |
| 62 | 16:9 race: wedges of the clear colour at the edges, sky turning against the world (PS1) | Near-plane clip corners and the sky ring projected on the CPU, outside the GTE matrix narrowing | Narrow X in the CPU projector too; compare its input with 16:9 on and off | NFS II (PS1) |
| 63 | 60 fps still judders though the game draws 64 pictures per second | Sim steps outrun the 59.94 Hz fields; about four fields a second show two steps | One picture per field, state blended between steps | NFS II (PS1) |
| 64 | Frame drops with audio underruns in heavy scenes at high GPU settings | Host GPU fill-rate bound; the emulation waits on the renderer's fence | Leave pictures out when late; deeper command-buffer ring; measure per setting | NFS II (PS1) |
| 65 | 16:9: side buildings or a patch of the middle distance missing though GTE matrices are widened (PS1) | The game picks sections and objects with its camera matrix before GTE work | Scale the camera matrix X row for the picture, restore after | NFS II (PS1) |
| 66 | Game hangs when settings change quickly during play (hardware renderer) | Lock-order inversion: presenter applies rows under the queue lock; game thread holds the config lock and takes the queue lock | Copy config under its lock, apply after releasing it | NFS II (PS1) |
| 67 | Stutter at 60 fps on a 120 Hz screen though every field has a new picture | Clock pacing at 59.83 Hz drifts against the refreshes; pictures shown for 1 or 3 refreshes | Start fields on display refreshes, timed presents (`VK_GOOGLE_display_timing`), sound speed follows its queue | NFS II (PS1) |
| 68 | Sound drops only with display-locked pacing on a ProMotion Mac | `videoTime / videoRefreshPeriod` counts up to 4.5 % too many refreshes | Number refreshes by host time / period | NFS II (PS1) |
