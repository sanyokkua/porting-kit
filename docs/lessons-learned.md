# Lessons learned (cross-port)

One line each; the detail lives in the page linked.

**Choosing a base**
1. Verify an engine claim with a disc survey before forking: [strategy.md](strategy.md#verify-the-engine-claim-before-forking).
2. Reuse the nearest finished port, and backport shared-stack fixes: [strategy.md](strategy.md#reuse-the-nearest-finished-port).

**Recompiled code**
3. Missed code is the commonest bug class: [pitfalls.md](pitfalls.md#code-coverage-recompilers-miss-code).
4. A bad seed is worse than a missing one: [pitfalls.md](pitfalls.md#code-coverage-recompilers-miss-code) and [top-issues.md](top-issues.md).
5. Empty stubs on shared exits corrupt registers far from the cause: [pitfalls.md](pitfalls.md#code-coverage-recompilers-miss-code).
6. A recompiler that silently drops a branch is a time bomb: [pitfalls.md](pitfalls.md#code-coverage-recompilers-miss-code).
7. Unknown opcodes and wrong operand sizes fall through silently: test instructions against an independent model
   ([testing-and-debugging.md](testing-and-debugging.md#differential-testing-against-the-original-bytes)).
8. Differential testing against the original bytes beats reading lifted code: same section.

**Concurrency and ordering**
9. The console's ordering is part of the program; ARM64 reorders what x86 and PowerPC did not:
   [pitfalls.md](pitfalls.md#concurrency-and-timing), [macos.md](macos.md#memory-ordering).
10. "State flag then data" is a race here: [testing-and-debugging.md](testing-and-debugging.md#races).
11. Turning a kernel feature on runs code that never ran: [pitfalls.md](pitfalls.md#concurrency-and-timing).
12. Never widen a time hack, and skip cutscenes by fast-forward, not by ending them: [pitfalls.md](pitfalls.md#concurrency-and-timing).

**Renderer**
13. Every new title uses GPU features the last one did not; log rare ones once: [pitfalls.md](pitfalls.md#renderer).
14. Model what the hardware shares (aliased targets, tiles), and clamp depth per pixel: [pitfalls.md](pitfalls.md#renderer).
15. Missing geometry looks like a texture bug; count draws before blaming culling:
    [testing-and-debugging.md](testing-and-debugging.md#rendering-bugs).
16. Change detection must hash every byte of CPU-written textures: [pitfalls.md](pitfalls.md#renderer).
17. Same-frame split-screen A/B proves flicker fixes: [testing-and-debugging.md](testing-and-debugging.md#same-frame-split-screen-ab).

**Measuring and fixing**
18. Measure before claiming; reproduce before fixing: [testing-and-debugging.md](testing-and-debugging.md#measure-before-claiming).
19. Find the first bottleneck, fix it, measure again: [performance.md](performance.md).
20. The tester's symptom is not the cause; a fix that was not reproduced is not a fix: [process.md](process.md#rules-that-came-from-mistakes).

**Building and releasing**
21. Build for the player's Mac, not yours: [macos.md](macos.md#toolchain-for-anything-the-players-mac-runs),
    [release-and-installer.md](release-and-installer.md).
22. Prove the installer ships no game code, and prove the test can fail: [release-and-installer.md](release-and-installer.md).
23. Use the runtime's own frame dumps, not desktop capture: [macos.md](macos.md#diagnostics).
24. Write the lesson down in the same session: [process.md](process.md#after-each-session).

**From the first PS1 port**
25. Measure a game's loop before designing a frame-rate option; "uncapped" in a review was a fixed-step timer:
    [platforms/ps1.md](platforms/ps1.md#5-timing-and-pacing).
26. Prove a picture effect on the same game frame; two equal runs must be byte-identical first:
    [testing-and-debugging.md](testing-and-debugging.md#same-frame-ab-of-a-setting-or-effect).
27. Gate a GTE or projection hack to the gameplay function with a recompiler hook, and prove it changes no game state
    with RAM dumps: [testing-and-debugging.md](testing-and-debugging.md#ram-diff-to-prove-a-hack-leaves-gameplay-alone).
28. A setting applied only when changed in the menu is lost at the next start: [pitfalls.md](pitfalls.md#host-and-build).
29. Pace the host by the emulated clock's cycles, not the display's refresh rate:
    [platforms/ps1.md](platforms/ps1.md#5-timing-and-pacing).
30. A GTE widescreen hack reaches only RTPS/RTPT; count the game's GTE sites and diff the GPU packets with the hack on
    and off before calling widescreen done (NFS1 projects its track on the CPU):
    [platforms/ps1.md](platforms/ps1.md#4-hardware-beetle-psx).
31. Prove frame interpolation with a forced blend factor: at 1 (and 0) every picture must equal an original-rate
    picture; the rest names a missing render input: [platforms/ps1.md](platforms/ps1.md#9-test-hooks-and-methods).
32. A "proven" row can still be wrong where the proof did not look: the first widescreen proof checked gameplay state
    and the cockpit view, not whether the road and the cars were narrowed alike. Prove the visual claim itself.
33. A hardware renderer can run beside the software one as a "shadow GPU": the reference keeps timing and VRAM, the
    shadow draws. Determinism and old tests stay valid, and the software picture is the A/B reference:
    [platforms/ps1.md](platforms/ps1.md#4b-hardware-renderer-the-kits-own-on-metal-as-a-shadow-gpu-2026-12-25).
34. In a recompiled game, key precise-vertex (PGXP) data by the value written into the primitive, and feed it from the
    game's own CPU projection functions as well as the GTE. Several points can share one word (far road tiles): give the
    word one exact place for every polygon of the picture, and keep it until the picture is shown, not until the field
    ends. Check the depth too, by calling function: a game may project near polygons at four times the size: [platforms/ps1.md](platforms/ps1.md#4b-hardware-renderer-the-kits-own-on-metal-as-a-shadow-gpu-2026-12-25).
35. Make the smoke gate check the exit code: a crash on every quit hid behind a clean "leaving: 0 underruns" log line.
36. Before planning 60 fps, find what drives the simulation. A game whose steps run on a timer tick (NFS II) gets more
    pictures from a faster emulated CPU and GPU inside the race loop alone; a game whose steps follow the pictures (NFS1)
    needs interpolation. Prove either with RAM compares at equal simulation steps. Unless the step rate equals the
    display rate, a picture per step still judders (NFS II: 63.8 steps on 59.94 fields, two steps in one field four times
    a second, reported as "less smooth than NFS1"): draw one picture per field with blended state in both cases.
37. Widescreen by scaling the camera's X row (rotation row 0 and TRX by 3/4) where the game hands matrices to the GTE
    widens the game's own culling too; a post-projection X scale leaves the sides empty in games that cull in camera
    space against 4:3. Better still, scale the game's own camera matrix (lesson 41).
38. A disc survey's prediction for a sibling game is a guess: NFS II was said to need CD-DA and has none, and needed an
    overlay instead. Survey each disc before planning its runtime work.
39. Find interpolation state with a read-trace (the RAM a picture reads that a step changed), not by guessing; then
    check each candidate over several steps: words that move in jumps must not be blended.
40. When the host GPU cannot keep up with a setting, let the game leave out pictures rather than let the emulation wait
    for the GPU: lost pictures are visible, lost time is heard (audio underruns) and felt (slow motion). Decide "behind"
    from what the emulation actually lost (late fields, long waits), not from a fence query.
41. Widen the view where the game builds its camera, not where it hands matrices to the GTE: games pick track sections
    and objects with the camera matrix before any GTE work. NFS II: GTE-matrix and CPU-projector hooks still lost side
    buildings and a patch of the middle distance; scaling the camera matrix's X row for the picture (and restoring it)
    fixed every path at once. Check a 16:9 frame against the same 4:3 frame: everything in the 4:3 one must be there.
42. Settings applied from the presenter while it holds the queue lock, and a game thread that holds the config lock while
    taking the queue lock, deadlock (NFS II, hardware renderer, quick changes to 8x/xBR/MSAA in a race). Copy the config
    under its lock, release it, then apply. Reproduce with a scripted change list and an artificially slow apply.
43. "Even" is measured on the screen, not in the game: count refreshes between actually shown new pictures
    (Metal: `presentedTime`; on MoltenVK the past times of `VK_GOOGLE_display_timing`). A 59.83 Hz clock paced against a 120 Hz screen
    left 15 % of pictures on screen for one or three refreshes; starting each field on a display refresh and giving each
    picture its refresh as the time to show it (`presentDrawable:atTime:`) made it 100 % at moderate settings. Let the sound speed follow its queue
    (0.29 % faster at 60.00 Hz).
44. Number display refreshes by the display link's host time divided by the period, not by `videoTime /
    videoRefreshPeriod`: on a ProMotion display the latter ran up to 4.5 % faster than real time (123.5 a second), the
    locked game with it, and the sound queue overflowed.
45. A picture of a 60 fps mode belongs to the field it finishes in: one started late in a field and finished in the next
    leaves that next field without a picture (a four-refresh hold at 120 Hz). Place pictures by start + measured cost.
46. Lesson 45 was half right (NFS II round 3): placing a picture by a *predicted* finish field let a cheap picture finish
    a field early (two pictures in one field, none in the next), and advancing the sim position by fields counted from
    where pictures really finished made it run ahead and stick to the newest step: 856 of 1,256 pictures unblended, a
    two-step jump four times a second, "moves back, then sharply forward". Make placement exact instead: if a picture
    will not finish in this field, wait in emulated time for the next one (as NFS1's render does), and advance the
    position by placed fields. Log per shown field: the sim position step (even, never backwards), alpha (0-1), how many
    pictures were held at the newest step; one flip per field.
47. Screen-recording frame-difference metrics ("closer to N-2 than N-1") depend on scene content and capture rate: a
    scripted car scraping a wall scores like a juddering one, and a doubled step barely registers. Use them to compare
    the same scene only; prove smoothness from the game's own per-field output (dump every field) and state logs.
48. Blend the whole picture state, not a list of words. NFS II drew each 60 fps picture from the newest step with the
    camera and cars blended; every other word the steps write stayed one step ahead, and with 64 steps on 60 fields the
    two disagreed about four times a second ("back and forth", round 4). Learn which RAM words only steps write, set
    them all to the older step before the picture, blend the listed ones, and give back every word the picture did not
    write. Place the picture by emulated time (when it is shown minus the step clock), not by a pull toward a target
    lag: a rate term carries the beat of the two clocks.
49. Measure the camera the picture really used (log it from the picture hook), not the screen: a frame-difference
    metric on a recording mixes camera, scene and contact jitter. NFS II's camera turns in 1° steps when the track
    section changes, in the original game too; at 60 fps that reads as a twitch. Smoothing it for the picture only is an
    engine tweak the simulation never sees.
50. "A 30-year-old game can't be slow on this Mac": when pictures are lost, profile the host per field before blaming
    the game. NFS II used 7 of 16.7 ms; the stalls were the renderer refreshing its VRAM read copy about 20 times a
    field: [platforms/ps1.md](platforms/ps1.md#4b-hardware-renderer-the-kits-own-on-metal-as-a-shadow-gpu-2026-12-25).

51. Find out how the game reads its pad before adding analog input: the three NFS games poll the port, so the BIOS
    pad path was dead code and the analog record had to go into the emulated controller device. Test each pedal per
    game with one trigger held: the NeGcon accelerator was II in NFS1 but I in NFS II and NFS III.
52. Prove a post effect on one deterministic frame, not by eye: render the same race frame with the row off and on and
    compare (mean absolute difference), plus a repeat run that must give 0. It caught nothing broken this time, but it
    turns "looks warmer" into a number for the settings audit.
53. "Every field has a new picture" is not "smooth": measure when pictures reach the screen (VK_GOOGLE_display_timing's
    actual present times), not when they are made or presented. NFS II's 60 fps jerk at 120 Hz (2026-12-06) had a
    picture in every field and the present call 22 ms early; the GPU finished a third of them a refresh late. Then
    bisect the settings (here xBR) before blaming the game.

54. Blending found words: keep a byte that is the same at both steps. Old games pack fields one byte off their words;
    a word's unchanged low byte is often the top byte of the field before it, and blending the word gives that field
    huge values in pictures between steps (NFS SE PC: the player's car dropped by the drawing near wall scrapes,
    2026-12-07). Bisect such glitches with a "found but not written" address range and a fixed alpha, by pictures
    of one window that repeat exactly.
55. Between two blended pictures other guest threads run (timer and sound callbacks at the free lock). Writing the
    step's saved values in the next picture loses their changes: NFS SE PC crashed in 1 of 6 runs on a scheduler table
    the timer thread had changed. Blend or restore a word only if it still holds the step's value, and never blend any
    thread's stack (a thread's locals look smooth). Count the skipped words: about 3 per step there.
56. A one-shot timer re-armed inside its own callback must count from that callback's due time, not from when the
    late callback ran: NFS SE PC raced 11 % slow (29.7 instead of 33.3 steps/s) until winmm did that.
57. Make scripted test input follow the game's own clock (a step counter), not the wall clock: then a race repeats
    exactly, and the car's state every 100 steps proves a frame-rate or resolution mode leaves the simulation alone.

58. An auto-reset event that a thread waits on must hand a SetEvent to that thread at once and stay unsignaled, as on
    Windows. A runtime that keeps it signaled until the woken thread runs merges two quick signals into one: NFS II SE
    PC's timer thread lost race-clock ticks whenever timer callbacks came back to back (held during a 60 fps picture),
    and races ran 6-7 % slow. Count SetEvent calls on an already-set event to find it.
59. Before calling a car-log difference a divergence, check two things: that the logged word changes at all (NFS SE
    PC's 60 fps car log read the same constant at every step, so "identical" proved nothing; found 2026-12-07,
    unfixed), and whether each differing reading equals the reference's previous step. Under heavy load (NFS II SE PC at
    4x, also in Original) the log point sometimes read the car before its step updated it, and the next steps agreed
    again: the log's moment differed, not the simulation.
60. A pause screen is not a still picture (NFS II SE PC's pause camera keeps moving: two shots differ by 14 of 255). For
    a settings audit, stop the game thread at a fixed race step (a test switch) and compare two shots inside one run,
    the row changed between them; two shots without a change must differ by 0.00.
61. When two runs at the same setting give different car hashes, dump memory at the first differing step in both runs and
    diff the car before suspecting the port. NFS III PC's differences were a random shake (the shared C `rand()`) and
    the two words computed from it; with those left out, the hash matched at every step in every setting and in the
    installed app. Prove that the positions match first, then narrow the hash, and name the words in the test's comment.
62. A frozen-picture settings audit must take its shots after the freeze, at every resolution: at 4x the menus and
    loading are slower, and a shot at a fixed wall-clock time caught NFS III PC's race 5 s earlier than at 1x. Read the
    race clock in each shot before comparing pictures across runs.

63. Before adding a port-side widescreen mode, look for the game's own. NFS III PC has a Wide Screen option that
    letterboxes; with the port's 16:9 also on there were bars on all four sides. Make the game's option the
    switch (run its letterbox code with the flag read as off, let the overlay row read and write the game's flag)
    instead of two switches that fight.
64. A recording of real play finds what scripted runs miss: a 5-minute video of NFS III PC showed a settings
    clash, misplaced pause menus in 16:9 and the frame rate, none of them seen in headless tests. List every glitch with
    its time before changing anything, and check each one is not the recording itself (a cropped capture region looked
    like cut-off edges).
65. Raster worker threads at the highest QoS starve a game thread left at the default: NFS III PC at 4x presented 52.7
    instead of 60.6 game pictures a second, with 102 ms instead of 46 ms worst gaps (p99). Give the game thread and the
    guest's own threads the same class as the workers.

66. On MoltenVK, `vkCmdClearAttachments` draws with its own pipeline and leaves the bound pipeline, viewport, vertex
    buffer and descriptor sets undefined. Re-bind all of them after every clear and reset your state caches. NFS II SE
    PC lost the HUD, the mirror and the smoke (every draw after the mirror's clear) until that was done.
67. A software rasterizer that keeps 60 fps at 1x will not at 3x-4x; replaying the old API's draw list on the GPU is
    the fix, not more raster threads (NFS II SE PC: 27.8 to 60 fps at 3x 16:9). Check the car log is unchanged after.
68. A d-pad that "presses Enter" in menus is often a d-pad exposed as buttons where the game reads a POV hat. Expose it
    as the input type the game reads instead of remapping buttons.
69. Pace menus that have no frame limit: let the swap wait for the presenter (bounded), on in menus, off in races
    where the game times itself.
70. Screen-size globals cull drawing. When a game draws into a picture bigger than its own mode, look for the code that
    drops whole primitives against the old width (literal limits and screen-edge globals), not only for the fillers'
    clipping. NFS SE PC lost the right part of its sky at 2-4x and 16:9 until both were widened.
71. Instant screen loads change input. A game that reads held keys when a screen opens relied on slow loading: an
    ordinary press acted on two screens. Give the game a short tap instead of the real press rather than slowing loads,
    but **hold it until the game has read it** (hook the reader; give up after 1.5 s). A fixed tap of 30 ms was missed
    when the race looked at the keys once a picture and pictures were slow: pausing took several presses (NFS SE PC).
72. Script key times by a clock that keeps running: a race-step clock stops in pause, so later keys never fire and a
    button pressed as the pause opens stays held. Use launch time for anything that acts on a pause menu.
73. Fixed-time menu scripts drift with boot speed (movies, disk cache). Turn the intro movies off in the test config
    and leave margin between steps; check the run reached the race before reading its numbers.
74. Decide for each PC game which builds of its program the port supports (an official or community patch, an unpacked copy), recognise them by hash and
    refuse every other one with a clear message that says what is needed (2026-12-09; NFS High Stakes and Porsche Unleashed PC). What a public
    repository may hold: [principles.md](principles.md).
75. When a 16:9 hook moves a projection centre, screen-space parts placed through that centre move with it, even if
    their vertex shift is off. Log the order of one frame (views, projections, HUD calls) first; then put the centre
    back for the HUD instead of hooking its drawers one by one (NFS High Stakes PC: three wrong placements before the
    trace).
76. Win32 last-error values leak between calls. A function that succeeds must set the error the real one sets:
    `CreateMutexA` left an earlier `ERROR_ALREADY_EXISTS` (183), and the game's single-instance check quit every second
    start without a message. Also watch for parsers that return an uninitialised local: on Windows the stack under it
    held non-zero data, here zero.
77. Players bring patched builds (community "modern patches", relinked executables). Support them as variants of the
    same port instead of refusing them: map the hooked functions by their bytes with relocated and branch operands
    masked, read the data addresses from relocations at the same places in the matched functions, compare each
    hooked function's masked body, and keep both builds' addresses in one header chosen at compile time (NFS High
    Stakes PC: the retail CD and VEG's Modern Patch, one set of game code).
78. Bash exports no arrays: `export ARR` leaves child shells (xargs `bash -c` jobs) without it. A build that passes
    per-variant flags to parallel compile jobs must export a plain string; the NFS4 variant failed at the link.
79. A patched build can choose its defaults from the CPU it detects. VEG's NFS3 Modern Patch rates the machine by cpuid
    features; the runtime's plain CPU got the lowest class, and the game silently turned off the sky. Pick a top class
    in a hook, then check what else the class changes (here the screen mode, pinned back to 640 x 480).
80. Patched code may call functions only through tables inside its code section, which the lifter's scan reads as data.
    Add them by hand (a `seed` line per function in the hooks file) when a missing-function stop names one.
81. Time-scripted test races stop being reproducible when the Mac is busy (load average 20-40 from parallel sessions):
    retail builds left their own baselines too. Compare car logs at normal load, or use runs that do not depend on
    timing (gas only, the lifter's output, an API trace) and say so.

82. On MoltenVK a fragment shader that writes `gl_SampleMask` on some paths only leaves the mask undefined (zero) on the
    others, and every fragment of those paths is dropped (the NFS PC Glide path drew one flat colour). Write
    `gl_SampleMask[0] = -1` at the start of `main`, then narrow it where needed (2026-12-08).
83. For a remap or input proof under load, log the input the game receives, by race time, and compare those timelines;
    car logs of two runs of the same binary diverge after the first input when the game samples input on a wall-clock
    timer (the NFS PC games: 32 Hz). Add a negative control (the remapped key without the map) to show the log can
    tell the difference (2026-12-08).
84. Glide games cut out trees and fences mostly with the alpha test on 1-bit-alpha (ARGB1555) textures, not with the
    chroma key; count both before smoothing edges. **Smooth only what the test really cuts.** Work out the final alpha
    for a full texel and for a hole; smooth only when the game's test (greater, or greater or equal) keeps the first and
    drops the second, and only where the texture is magnified. The place between the two is (final alpha - a hole's) /
    (a full texel's - a hole's), and the outline lies at one half. Everything else keeps the game's own test. A fixed
    "final alpha above 0.5" also removed everything half transparent: pause menu texts, tyre smoke, a car's tinted glass
    (NFS II SE, High Stakes PC; fixed in 0.2.0). With MSAA turn the distance from the outline into sample coverage.
85. Skipping intro movies by failing the file open works only in games that tolerate a missing movie (NFS III and NFS
    High Stakes PC go to the menu). NFS SE PC uses its title movie as the CD check and stops on any missing movie; NFS
    II SE stops with "MOVIE FILE NOT FOUND". Those need a hook on the movie call. Test the skip on every game first.
86. A post-process lens flare fed by bloom turns a bright daylight sky into grey haze (NFS III PC: mean luma +25). Damp
    the flare by how much of the picture is bright, so it stays on small lights; check effects on a day and a night
    track for crushed blacks, grey blacks and washed-out colour before shipping a preset (2026-12-08).
87. Headless test runs must read the settings rows from the environment too, or a test variable such as
    `NFSPC_RUMBLE=0` is silently ignored and the test proves nothing; look for the row's effect in the log.
88. Test the installed app on the player's own folder, not only the dev build on a prepared copy. VEG's NFS3 Modern Patch
    needs an empty `fedata\save` folder that the installer (files only) did not copy; making it exposed two runtime
    bugs (`CreateDirectoryA` with a trailing backslash reported failure; a folder made in the save folder was not found
    under the game's own current folder `C:\NFS\`). The dev copy had the empty folder, so every dev run passed.

89. Compare race state between display modes at equal simulation steps, not at equal frames: the race timer at a
    given frame differs between frame-rate and widescreen modes in some games (NFS II, High Stakes and Porsche
    Unleashed on PS1), so a frame compare reports differences the mode did not cause. Dump RAM after step N
    (`NFSC_STEPDUMP`) and compare the car records.
90. A "the game ignores this controller" result is only as good as the input path behind it: on the PS1 runtime the
    DualShock sticks were sent swapped, and the earlier rejections of the analog pad in three games came from that.
    Check the bytes the game receives (its pad buffer) before concluding.
91. A skip button pressed for 2 fields may be too short: some games need the button held for 4 (NFS II on PS1). Measure
    the shortest hold that works in each game before choosing one rhythm for all.
92. A renderer change that flushes a batch must do it before the vertex space for the next command is mapped; flushing
    after unmaps the space and the next write crashes (seen only in widescreen races, where the new path ran).
93. Per-game agents that each need the same shared-code change should report it, not make it; one owner makes it once
    and re-checks every game (here: the HUD box narrowing, the intro skip rhythm and gap, the stick order).

94. 60/120 fps blending: interpolate only transforms you identified (a matrix, a position, a camera), never unknown RAM
    words, and restore every blended word unconditionally after the picture. Lerp matrix elements; do not
    orthonormalise matrices not proven to be rotations. Smooth the camera orientation only: filtering its position
    without the car changes the car's size. Take object records from the game's own pointer table, not from addresses
    seen in one race (NFS II, NFS5 on PS1, 2026-12-09).
95. The picture function can hold state of its own, and each word needs its own answer: **ask who reads it.**
    - A counter that the simulation reads (NFS1 PS1: the view change, `gp+0x858`): each extra picture starts with the
      value the step's first picture started with, and afterwards the value from before the extra picture is put back,
      so a step advances it once.
    - A counter that only numbers or keys what the picture stores (NFS1 PS1: pieces of split road, `gp+0x15A0`) must run
      on. Put back, a later picture met the same number and took corners of an older one, and walls stretched over the
      view for one picture.

    Prove both: step dumps of a race with many cars (at step 994 of a race with eight the player's car had left its
    path), and one number for each picture, how much it differs from the two beside it. Lower a game's timing byte only
    around the picture calls, because the simulation reads it too. [NFS1](games/nfs1-ps1.md#60-and-120-fps-counters-and-pause)
96. A game's picture function can carry game logic. NFS5 (PS1) runs the pause panel inside it, so every extra picture
    advanced the panel and the pause opened and closed at once (the race clock kept running; blending was not the
    cause). Draw no extra picture in a step that changes the game-state words, and gate extra pictures on the game's
    step counter advancing (2026-12-09).
97. At 60/120 fps a "same step again" branch that skips the game's own picture freezes the pause menu: while paused the
    step never moves, so the game's picture and pause handling never run (NFS III and High Stakes PC; NFS II SE was
    already right). After about 2-3 step lengths without a new step, let the game draw its own picture. Test a pause,
    a resume and the menu at 60 and 120, not only the race (2026-12-09; fixed that day in both games, headless proof
    only).
98. When a 60/120 mode runs late, repeat the last shown picture. Never show the newest step between lagged pictures,
    and never "hold until caught up" after falling back to the newest step: it keeps moving and the lag never
    closes. Ramp the lag back at reduced speed. One plan per field decides, and one lag per frame-rate row (switching
    it with the display lock moves the shown time back and forth).
99. A display lock needs hysteresis. Dropping and retaking it resets the present timing and gave a stutter about every
    10 s. Reset the interpolation history at every discontinuity (loop gap, load, race change, pause); hooks do not
    run between races. The hand-over of a second picture in a field must not wait for the presenter, and step down from
    120 to 60 while fields are late: 46 to 59.8 new pictures a second on a loaded Mac, 47.0 without the step down
    ([PS1](platforms/ps1.md#5-timing-and-pacing)).
100. Detect a camera cut from the camera's mode words, not from a distance or angle threshold. A game may compute the
    camera inside the picture from mode words. Snapshot those words and treat a change as a cut; a threshold misses
    it. Pictures at fixed times need a three-step history (the step that leaves counter k runs after tick k+1).
101. An FPS readout must count new pictures shown, not GPU flips: NFS III's pause menu redraws 7.5 times a field.
102. Sharpen before scaling, never after a non-whole scale: CAS turns the softer in-between rows into line grids.
103. The settings overlay must pause the game thread and the audio while open, then restart the pacing clock. A
    pacing reset that is missing shows as a catch-up burst on close.
104. A hook that calls a recompiled function again must restore a0-a3 first. A "returns at once" retry may really be a
    flag set by a wrong argument (NFS4 PS1). A libetc `VSync` timeout counts polling loops; at 1 cycle per
    instruction it trips on waits above about 0.8 field.
105. Headless 60/120 proofs must also run the late and lost-display-lock paths (test switches that force them), and
    must be looked at: the "2 pictures per field" proof passed while the pause panel was over every race picture.
    A frame-difference scanner misses a wrong view that lands at a cut, so also compare the order of views with
    Original. Record the load average with every pacing number and run windowed pacing proofs on an idle machine.
    Test attract/demo loops too: the AI drives whole tracks and passes loads that scripted pads do not.
106. Prove in-between pictures by the car's screen size and box against the true step picture at a fixed alpha of 0,
    0.5 and 1; camera smoothness alone does not prove them. The car box from the GPU list (texture page + CLUT) is
    renderer-independent and works headless. Before comparing alpha-0 pictures with true ones, check state the picture
    code keeps between pictures. Do the read-trace in the view being fixed (the cockpit view never draws the car).
    When the game reads the pad once per frame, compare modes under constant input, not scripted taps: input
    lands on different steps when frames run different numbers of steps (NFS SE PC, 2026-12-09).
107. Agent hygiene in shared scratch: one subfolder per session, never call another session's scripts. In zsh `$VAR` is
    not word-split, so `cmd $E` passes the whole env string as one value and runs silently use the wrong settings;
    write the list out or use `${=E}`. `pgrep -f` in a wait loop matches its own command line; wait on a file.

108. A PC game whose world tick runs on its own timer thread is not repeatable with its randomness fixed alone: how many
    ticks fall between frames follows the host. NFS5 PC became bit-exact with three test aids: n ticks per race frame
    with the frame waiting for them, the clocks run to the same phase before the first frame, and the C library's
    `rand` from a test seed for the race set-up. Run each pair alone (at load 100-116 scripted clicks were lost)
    ([testing-and-debugging.md](testing-and-debugging.md#determinism-gate-for-a-host-timed-game), 2026-12-09).
109. Check that a gate's hash covers something: NFS5 PC's log printed `811c9dc5`, the FNV-1a value of an empty range, in
    every run, and looked like a passing state check. Hash identified state through the game's own table (each car's
    position and orientation); a raw data range differed even between runs with identical pictures.
110. 60/120 on a Glide game (NFS5 PC): draw the step's own picture hidden, then 2 or 4 blended ones. Write the view's
    blend where the picture sets the view from its camera; written before the picture call it was overwritten. Cut on
    the camera-mode word or a camera jump; after 3 step lengths without a step (pause) show the game's own pictures.
111. Do not write back every page an extra picture changed when the game allocates inside the picture: NFS5 PC's pool
    allocator takes heap pages there, the write-back broke its lists and the next picture divided by zero (3 of 4
    runs). Save and restore whole identified records instead (car records, the view).
112. Hor+ in a Glide game: divide the projection's x scale by the widening and open the horizontal visibility plane in
    the game's camera function; the Glide layer stretches perspective vertices back about the centre, 2D stays 4:3.
    At scale 1 the Glide code path must stay the same (the other Glide games' pictures were unchanged). Hold off the
    game's own letterbox option under a wide aspect (NFS5 PC drew bars and a second set of gauges).
113. Keep each supported build (lesson 74) in the kit's variant list with its own address table and hash, and ship every variant's table: an install
    failed when only the base table was copied (2026-12-09).
114. An installed PC game may leave data on its CD (NFS5: movies, music, Porsche Chronicle pictures, 266 MB). Compare the
    disc with an installed folder file by file, list those files per game, trace what the game does without them,
    and let the installer name what is missing and take only those files from a disc image of the same game. Look for
    the game one or two folders down in the folder a player picks.
115. Edge fill (a cockpit stretched to the screen edge) must keep round details round: let the game give the x ranges
    kept at 4:3 scale and cut textured quads at each range edge, because a texture is interpolated between corners and
    a per-vertex map cannot bend inside a tile (NFS1 PS1 dash vents, `hw_set_hud_keep`; default bit-exact).
116. Prove a mid-race frame-rate switch through the overlay's own apply path at a fixed race field, against Original
    and against 60/120 from the start: 0 back / 0 ahead pictures in the present trace, and no step-written word that
    the from-start runs do not also change. It found NFS1 PS1's one picture back (the shown picture timed by the newest
    snapshot, one step behind what the game drew). State a pacing mode keeps (the last picture's field) must be noted
    at every rate, or every step after a switch runs one field early (NFS5 PS1).
117. A 60/120 mode is "equal to Original" only when every RAM word that differs at equal steps is classified. A control
    run with only the speed-up (no extra pictures) separates timing from leaks; a read-trace of the step's inputs
    finds the leaks (NFS5 PS1: the camera ran inside each extra picture and fed the cars' sounds)
    ([testing-and-debugging.md](testing-and-debugging.md#proving-a-frame-rate-mode-equal-to-original), 2026-12-09).
118. ScreenCaptureKit undercounts windowed pacing above about 110 pictures a second and drops frames (1-4 s gaps) under
    load; the runtime's present trace is the reference, the capture a cross-check
    ([testing-and-debugging.md](testing-and-debugging.md#windowed-pacing)).
119. A host that presents on FIFO and takes the newest finished picture loses pictures: two land in one refresh and one
    is never shown (PC Glide host, NFS III at 120: about 120 made, 82-83 shown). Lesson 43 was in the PS1 runtime
    only; a pacing fix in one runtime reaches another host only when it is ported there.
120. An FPS counter that counts pictures made overstates when the host drops pictures: NFS SE PC showed 133 at 120 while
    about 95 were shown. Count pictures shown (lesson 101) and check the counter against a capture.
121. Install every port of one game side by side in one throwaway HOME before a release: PC and PS1 Porsche Unleashed
    had one app name and player folder, and installing one silently replaced the other; each passed alone. Naming
    rule: [project-structure.md](project-structure.md).
122. Background subagents can be refused writing report files (the harness wants findings as text): let them return
    the report and the coordinator save it. When sessions cannot be started from an event-triggered turn, run the
    work as background agents ([agent-workflow.md](agent-workflow.md)).
123. Parallel sessions need one worktree and one build folder each. A shared change goes on its own branch, cherry-picked
    into the game branches that need it (it drops on rebase once merged); merge each branch after a rebuild and
    `ctest`; remove a worktree only when no agent still reads from it.

124. A repo that ports several games lists each on recomp.fyi with its own manifest: `.recomp.json` for the first game,
    `.recomp-2.json` … `.recomp-9.json` for the others (schema https://recomp.fyi/schema/v1.json; `game`, `system`,
    `type` needed; notes under 600 characters, no word about ROMs or disc images). Validate every file against the schema
    before publishing (2026-12-09, NFS Classics PC and PS1).
125. Going public from a private development repo: copy the tracked files (`git archive HEAD`) into a new repo with one
    commit, so no old commit carries notes or files that must not be public; keep the private repo as the archive. Docs
    that cite commit hashes or "the git history" must then be reworded, and the same check applies to unpushed kit
    commits (squash them before the push when one of them holds text that must not be published) (2026-12-09).
126. Before a first public release, grep for template leftovers (`TODO(port)`, `@Game@`) and fill NOTICE (credits,
    trademarks) by hand: the NFS Classics NOTICE files still held template placeholders after every functional check
    passed. Test `publish_check.sh` with a planted game file and a planted generated file: it must fail on both.
127. Build the release DMG from the exact commit that is published: a DMG built before the last amend names an older
    commit in its SOURCE.txt and ships older docs. Rebuild after every amend, then rerun the no-game-code test with the
    player folders of a throwaway HOME that installed every game (otherwise its disc-hash checks are skipped).
128. Right after a repo is switched to public, GitHub can refuse pushes for a moment ("Repository … is disabled") and
    `gh release create --verify-tag` can miss a tag that was just pushed. Check `gh api repos/<owner>/<repo>` and
    `git ls-remote --tags`, then retry (2026-12-09).
129. A screen-space cull test written for one resolution (a literal limit like +-0x800 in screen pixels) silently
    culls more when the same code draws a k-times larger picture. Search the draw path for screen-x/y range tests and
    scale them with the picture, keeping the original's margins on each side (NFS SE scenery, 2026-12-09).
130. When a 2D overlay is re-laid out per column for a wider screen, measure the art of every variant (every car's
    cockpit, every special screen such as start lights), not one sample: one car's wheel stayed clear of the stretched
    band, two others crossed it (2026-12-09).
131. Headless runs scripted on wall-clock times break when the machine is loaded (other builds): menus pick the wrong
    race. Check each run reached the intended race before comparing, and run a same-binary baseline before calling a
    pixel or hash difference a regression (2026-12-09).
132. A hook that switches a global drawing state for a call (a shift, a bias, a scale) and puts back a fixed value on
    return breaks when wrapped calls nest: the inner return turns the state back on in the middle of the outer call.
    Count the depth (or restore the value seen on entry), and grep the hooked functions for calls to each other
    (NFS III map route and cockpit, 2026-12-09).
133. When a 2D layer is drawn over a widened rectangle, read how each piece derives its scale: one scale from the width
    used for x and y (gauge needles) moves and grows pieces off their art, while pieces that scale x and y apart are
    right. Feed such a piece the 4:3 size and move only its anchor (NFS III, 2026-12-09).
134. Before patching draw or LOD distances, read the game's own detail rows and the defaults it picks per machine class:
    the top choice may already end the pop-in, and the default for a fast PC may not be the top choice (NFS III View
    Distance: Far, not Full, 2026-12-09).
135. An emulated DirectSound write cursor must stay ahead of the play cursor by more than one host mixer pull. A game
    that streams into one looping buffer and writes only just past the write cursor is overtaken by a large pull, and
    the old lap of the ring is played again (heard as echo or a repeating piece). Log, per buffer, how far each Lock
    reaches past the play cursor and how many stale frames were mixed; then size the device period and the lead from
    those numbers (NFS5 PC: 23 ms pulls, 10 ms lead, writes 20 ms ahead; fixed with 5.8 ms pulls and period + 15 ms,
    2026-12-09).
136. Reproduce a reported crash with the same settings: copy the save folder into a throwaway HOME. A fixed
    emulation buffer sized for the default mode (Glide LFB: 2048 x 1024 bytes) only overflows at the large screen size
    in use (NFS5 PC at 1600 x 1200, 2026-12-09).
137. Measure input latency from the key to a game word that the key changes (camera mode), then to the picture that
    carries it and to the screen; a picture-content heuristic (triangle counts) was not reliable. Measure smoothness
    by logging the game's step counter with every picture shown: steps per second on screen, spacing, steps never
    shown (NFS5 PC, 2026-12-09).
138. A looping sound in a recording: autocorrelate the audio. A peak at the length of the game's sound ring (400 ms)
    means the game stopped filling in time and the old lap played again; then read the game's fill loop (its sleep,
    which cursor it reads, how far past it fills) instead of tuning a lead by ear. A fixed write lead cannot fit a game
    whose fill interval changes by mode (NFS5 PC: 8 ms and 50 ms, 2026-12-10).
139. When a game's own option seems not to work, read every step its page needs: NFS5 PC's "default controller:
    Gamepad" binds nothing until "reset defaults"; the port's help named only the first step (2026-12-10).
140. Menus worked only with the mouse need a pad pointer (stick and d-pad move the game's pointer, A clicks), turned on
    by the game layer only where the mouse is the menu input (NFS5 PC, 2026-12-10). The race's pause menu can be such a
    menu too: switch the pointer on while the race's step counter has stood still for 250 ms.
141. To change a game's per-player setting for the player (once), call the game's own routine for it (here "reset
    defaults") rather than writing its save; keep the "done" mark in the port's own files, so a choice the player makes
    later in the game is never overridden (NFS5 PC, 2026-12-10).
142. A sound loop the game does not write: log what the game writes into each Lock (bytes changed, bytes not zero) and
    every buffer the mixer plays. NFS5 PC wrote only zeros while the output looped: an old buffer of a released
    DirectSound object still played. The last Release of the DirectSound object must end its buffers (2026-12-10).
143. Reproduce sound and timing reports in a real-time window with the play-test saves before trusting a headless
    measure: NFS5 PC's 400 ms loop and its movie crackle showed only there (2026-12-10).
144. Never wait for the GPU (readback, frame hand-over) with the guest lock held: a game that locks its frame buffer
    every picture (NFS5 PC's movies) then starves its sound thread. And skip the readback while the LFB copy is still
    the picture (only the game's own LFB writes since the last one) (2026-12-10).
145. Emulated critical sections must hand a released section to the waiting thread, as Windows does; a waiter that
    sleeps and retries loses to a busy owner every time (NFS5 PC movie loop vs its sound thread, 2026-12-10).
146. A "done once" marker for a change the game must save goes from pending to done only when the game's own save
    runs (hook it); match the names the load and the save use (NFS5 PC: "1KKK" and "KKK", 2026-12-10).

## Rules from the 2026-12 ports

Rules from the NFS Underground, NFS Underground 2, FlatOut, Harry Potter 1 to 4 and Futurama Xbox ports, 2026-12-14 to
2026-12-24. Port details are in each port's log (`docs/PORTING-<id>.md`). Symptom lookup: [top-issues.md](top-issues.md).

### Proving a change with replays

- **Record a race once, replay it in tests** (NFSU2: `NFSU2_PAD_RECORD` / `NFSU2_PAD_REPLAY`, by race step). A
  freeze-and-tweak render tool (a test tool since removed) found a draw-level cause without restarts. A race
  replay of a recorded race is the fastest proof that a lifter fix changes no race (FlatOut 2: 11,540 batches
  identical).
- **A recording proves something only in the same clock phase and the same heap order.** HP3 runs in another clock phase
  split from the released build's runs of other phases in both builds alike. Code that moves the guest heap, or a lifter
  fix that changes game logic, ends old recordings (NFSU2: a seeded race started 4 steps earlier after a flag-join fix).
  Record again; accept a replay only when its step log matches the recording.
- **Compare with several runs of the released build before you call a difference a fault.** Some differences appear
  between two released runs (NFSU2 car reflections, a blinking traffic light's phase; HP4 a 100 Hz counter). One HP4
  difference showed in 1 of 10 released runs and about 5 of 9 new ones, with unchanged generated code; cause not found.
- **An identical replay proves only what it reached.** Count the distinct player positions and rooms, and compare the
  replay with the recording it came from before calling it progress.
- **Equal in every gameplay field can still leave the recording.** FlatOut 2: all car positions equal, the car objects
  0x1000 bytes higher in guest memory, because something in the front end allocated differently. Step-log hashes that
  include object addresses catch it early.
- **Step logs that hold heap addresses differ with the Resolution Scale** (and with other settings that take memory).
  To prove a setting leaves the race unchanged, compare positions, race clock and object state, not addresses.
- **Replay a session that starts from a save with the save's menu input** (`RECOMP_PAD_SCRIPT`): the recording starts at
  the first world step, so the front-end presses are not in it.
- **A front end replayed by host time can miss a later race start** (FlatOut menus). A scripted press timed by a
  pad-read count can land before its screen when the load follows the host clock; time it from a game event.
- **Compare 60 fps runs at 1x Resolution Scale.** At 5x the released NFSU build dropped 960 vblanks in the menus, so a
  wall-timed press never reached the front end.
- **A present-driven step lock must not count the in-level loading screen** (HP1 presents and reads the pad there). Leave
  those presents untimed and uncounted in proof runs, or the replay drifts and frame-time tables get loading frames.
- **Equal code sections carry a replay proof over.** Build the release DMG from a commit and compare its code section with
  the replay-proven build's; when equal, the long replay need not run again. An installed game's code section need not
  equal the build tree's (the kit's pre-linked objects keep duplicate inline functions): compare by function, without
  link addresses.
- **Not every split is found; say so.** Chamber of Secrets' first play-test recording splits at tick 3857 on every build. The
  likely cause, unproven, is a hidden fast-forward that ran on the wall clock while recording. Record proof sessions with
  host-timed features off.

### Determinism under load

- **A proof replay must not depend on host speed.** Every host-timed input the game thread sees is a split on a busy Mac:
  an APU on the wall clock (proof-run APU lock, off during movies), a stream poll on a slow disk, boot loader callbacks.
  A proof-run load sync must cover every completion the game thread observes (poll answer, callback, event). Test each
  port (NFSU, NFSU2 and FlatOut replayed identically with every core busy).
- **A slow-disk switch reproduces a busy Mac every time** (CoS `HPCOS_FC_DELAY_US=20000`: the same split as the 1-in-5 one
  under CPU load). Then also prove under real load (`yes` per core).
- **A bit-identical race needs three things off the host:** the step length (the lock), the readers of counters and random
  numbers on real-time moments (sound, a particle emitter), and the load length (a fixed wait and clock value at race
  setup). Whether that is the default is an open decision (NFSU2 keeps it proof-only).
- **Guest heap order must not depend on host scheduling.** Give each runtime thread its TIB on the creating thread, and
  free a finished worker's stack under the guest lock before it signals its end. (Still open: a worker that sets its own
  done event and then ends can race the waiter's next allocation; never seen.)

### Clocks, pacing and speed

- **A fast-forward keeps every host clock the game reads in step with the game** (CoS): skipping the render changes random
  numbers, and a game running ahead of its sound picks "sound ended" at other steps. Skip only presentation (Swap, draws),
  advance the sound clock one console frame per pass and wait for it, and prove the state after the cut equals the state
  without the skip. 4x with identical state beats 30x with a different game.
- **Count a movie's vblanks from real time** (`shared/xbox/games/common/movie_clock.h`). The XMV library times sound by
  `rdtsc` and pictures by D3D's vblank count; the host drops late vblanks, so after one slowdown pictures stay slow and
  sound breaks. Proof runs keep a count that is the same in every run. Test each movie path with a forced slowdown before
  and during the movie.
- **A dropped hardware read can hang a movie:** without the TV encoder's field pin (port `0x80C0`) the field never turns.
  Dumping pictures hid it, because dropped flips turned the field: a proof tool must not change the pacing it observes.
- **A wrong speed at one frame rate: look for the game's own speed modes** (FlatOut at 60 fps ran at 78 %: the frame-time
  average tripped a quarter-speed mode through a lifter bug). Measure race clock against wall time at every offered rate.
- **Check the title's own step floor before a 120 fps mode:** a 1/60 s floor makes 120 steps a second run at 2x.
- **The same floor makes a 60 fps mode run fast** when the step is the last turn's own time: turns of 12 and 21 ms become 16.7 and 21
  (HP2 PS2: 3 to 8 % fast, by fits; it felt like "two steps forward, one back"). Step by the mean of the last turns and balance the sum
  of the steps against the time that passed. Look at the step the game made, not at the one it was given: it may scale and round it.
- **Even steps also need even pictures.** A picture given to the screen as it is ready stands for one refresh of a 120 Hz screen, or for
  three. A clock before the draw fixes it at every rate. A present time asked of the window system (`VK_GOOGLE_display_timing`) gained
  little more in HP2 PS2, for up to a refresh of delay.
- **Measure the rate of the movement, not only of the pictures, before you add or remove a frame rate option.** Count the different pictures a
  second at the game's own setting, and log the place of a car and of the camera for each picture and count its changes. Blended 60/120
  pictures were built for five PC games and taken out of four, because those already drew 64 or more pictures. In one of them (High Stakes)
  cars and camera still move only 32 times a second: the counter is high and the movement looks uneven. Only when both rates are high is the
  option needless; when only the pictures are fast, say so in the README's known issues. Table: [PC](platforms/pc.md#frame-rate).
- **A real 60 can be hidden in the data.** Before you decide that only pictures between steps are possible, look for a step length stored for each
  object. In NFS1 (PS1) one hook halves the player's step: same turns and gears, 1.4 m behind after 280 m. It can never be bit for bit the
  same, and the opponents use fixed numbers. [Details](engines/ea-origami-nfs1.md#a-real-60-from-half-steps)
- **"Unlimited" must never be slower than the highest number.** With VSync it gave 60 on a 120 Hz screen, and one late picture could leave the
  clock in the past for good (Hot Pursuit 2, [PS2](platforms/ps2.md#10-make-it-fast)).
- **Take the phase error modulo the refresh of the panel, not of the console.** On a 120 Hz panel an error taken modulo 60 Hz read 4 to 8 ms for
  ever and kept pushing the vblank: 30 fps came as 3, 4 or 5 refreshes. Show each picture a fixed number of refreshes after its own vblank, on
  the panel's grid, and let that number shrink again: 4 refreshes in 5,365 of 5,366, for 9 ms more delay
  ([Xbox](platforms/xbox.md#game-clock-and-presentation)).
- **Count game time where the game reads it.** Presents and GPU traps fall between two reads in a number the host decides; one interval for each
  read of the loop's own clock does not (FlatOut, same section).
- **A console's drive or a PC's disc is a clock.** Read faster only as fast as the game takes the data: the next sector comes when the last one
  was read and acknowledged (2,782 disc errors in 4,500 fields to 0 in 4,200 at 8 times the speed, [PS1](platforms/ps1.md#loading)). A faster
  load also meets sounds that are not finished: the game finds no free voice and stops
  ([PS2](platforms/ps2.md#sound-chip-io-processor-memory-card)). Wait and ask again.
- **Old libraries trust thread priority.** On a console the thread with the higher priority always finishes its turn first, so a guard "if somebody
  is inside, return" never fires for the game's call. On a Mac it does, silently, and the call is lost: Azkaban freed music that was still
  playing. Look for functions that begin "increment, if not 1 leave"; make the game's call wait
  ([Xbox, threads](platforms/xbox.md#threads-locks-and-events)).
- **Report a speed change as two numbers:** the steady size and the divergence. NFSU2 60 fps: 0.39 % slower, 100 km/h
  about 2.6 % later for an untouched car; after a collision seen only at 60 the race differed (a lap 13 % longer), which
  is chaos, not bias. FlatOut notes the same kind of deviation: 60 fps adds about 3 to 6 % to 60 and 100 km/h times, and
  Hor+ changes traffic handling slightly. Default to the game's own and label the option.

### Measuring performance and stutter

- **Take a stutter apart per thread first.** Sample every thread's stack each millisecond while a flip is 1.5
  picture periods late, write it out from 3 periods (25 and 50 ms at 60 fps), symbolise per thread. The largest HP1 cause was not the GPU: DPCs queued by an ISR
  waited for the next vblank, then the OHCI 4 ms poll, a spin in an NtSetEvent hand-off and a system call per kernel call.
  Result: frames of 100 ms or more on 13,000 ticks fell from 54 to 10 (8x: 53-56 to 10). See
  [testing-and-debugging.md](testing-and-debugging.md#finding-the-cause-of-a-hitch-per-thread) and
  [top-issues.md](top-issues.md) row 111.
- **A fix measured in one port can be a no-op in its sibling** (CoS had no stutter of that size): measure and say so.
- **A suspected cause stays marked unverified until measured.** One thread-local per guest register was 35-45 % of load
  samples; a register block removed the boot freeze and cut game thread time 16 %, load frames unchanged.
- **Compare two shaders on alternate frames of one run** (HP2 PS2): the same scene, load and GPU clock for both, where two runs differed
  by more than the change. Then compare the pixels of pairs of frames.
- **Read smoothness off the screen:** Metal's `presentedTime` (`addPresentedHandler`; in the old Vulkan versions `vkGetPastPresentationTimingGOOGLE`) says when each
  picture appeared; with the world's time
  in each, the spread of (shown - world) over 13 pictures is the unevenness in ms. Times off the refresh grid mean a covered window.
- **`discard_fragment()` does not end a Metal shader:** return after it ([pitfall](pitfalls.md), [the numbers](platforms/ps2.md#10-make-it-fast)).
- **A locked screen runs the GPU at low clocks and tells no present times:** ratios of two builds hold, frame rates do not.
- **Measure whether a rewrite is faster before promising it.** The replacement of a hand-tuned function can lose; keep both builds and run
  them by turns on the same replay.
- **Exact arithmetic first, hand-written speed last.** Hot Pursuit 2 (PS2) had hand-written versions of culling, strips and a sight test because the
  exact console floats were slow. A short way for the common case (a factor whose low 16 bits are zero, 14 times faster, proven for all 65,536
  cases) made the game's own functions fast enough, and 948 lines went away. Speed up the rule before you replace the caller.
- **A console's texture filter imitated in a pixel shader is the first suspect when smoke slows a game.** Layers of smoke multiply it.
- **A stutter profiler with a fixed limit makes its own hitches at 30 fps** (25 ms limit, 33 ms frames: it sampled every frame). The limits
  now follow the picture period. Still take frame times without it: sampling stops every thread.
- **Never pair swaps with presents by position around a stall:** count swaps minus presents or tag each frame. A forced
  stall can reach timeouts play never does (the 250 ms flip wait): check the log.
- **`CLOCK_MONOTONIC` and `CLOCK_UPTIME_RAW` differ by the time the Mac slept.**
- **macOS App Nap slows a game whose window nobody sees** (about 40 fps after half a minute). Only an installed app shows
  it: test it, once with the window covered.
- **Timed runs need a quiet Mac.** A game or build running alongside voids them; a busy app (a music player's window) can
  stall a benchmark for hours, so report it. An NFSU2 frame-time A/B got one run at load 15 in 6.5 hours and was
  stopped: A/Bs wait until no agent runs.
- **A smooth Resolution Scale cap is measured per game** at its busiest replay segment, or marked unmeasured; the first
  run takes the lower of that cap and the display's step. M1 Pro: HP1 3x, CoS 7x (60 fps), NFSU 7x, NFSU2 6x, FlatOut 1
  and 2 8x (30 fps) ([settings-overlay.md](settings-overlay.md#resolution-scale-2026-12-17)).

- **No timed run counts without its conditions:** full screen, idle Mac, old and new in turn, cold or warm. The rules with their numbers:
  [performance.md](performance.md#measure-without-disturbing-the-game).
- **Count the first start and the first run too.** The faults were often only there: 22 stops in a first run, pipelines missing from an empty cache,
  thousands of sound gaps right after an install.

### Lifter and code coverage

- **A game-logic difference from a reference build can be a lifter bug** (a branch on a flag variable nothing sets).
  Compare with the old build on the same save, fix it in the lifter, warn loudly at lift time on anything unresolved,
  and test lifted joins against an x86 flag model. Relift every port that shares the lifter.
- **An unhandled instruction must fail the lift, not become a comment** (`pxor`, `pand`, `pandn`, `por` on xmm were silent
  no-ops). Count changed sites per port and replay there before a backport.
- **A lifter fix needs a lift-only build:** new source with the old generated code, so "old lift against new lift"
  isolates the lifter. Temporary prints in each changed join (scratch only) show whether a test route runs it.
- **Read a switch table as far as its range check allows** (a script switch of 391 cases lost its tail at 256).
- **The jump-table audit (`switchaudit.py`) must not count an arm whose lift failed as kept,** even when the dispatch
  table names it. An arm that is its own function in the dispatch table is not lost.
- **A "code" stub right after a jump or byte table is a misdecode:** seed the real function start found by disassembly
  ([pitfalls.md](pitfalls.md#code-coverage-recompilers-miss-code)).
- **A lone `int3` is padding only before a 16-byte-aligned function start,** and `push ecx` followed by a register save is
  a prologue. Relift the sibling game when the lifter changes.
- **A dropped flag or byte shows far from its cause.** FlatOut 2's stunt freeze was in physics broadphase; the cause was a
  lifted bit-stream reader that lost a byte through a flag join that re-read a register after a load
  ([pitfalls](pitfalls.md#code-coverage-recompilers-miss-code)). Method: a value probe in the lifted call macro and at
  function entries (a page watch needs whole 16 KB host pages on Apple Silicon,
  [testing-and-debugging](testing-and-debugging.md#finding-who-touches-a-value)), one probe per run back to a value the
  writer provably never stores; check the writer (does it ever store the bad value?) before the reader; then a second
  reader compares the lifted C with x86. A fix that leaves the symptom is not the cause (two real x87 bugs, `fprem`
  status and `fxtract`, were found on the way).
- **The installer lifts with the developer's options:** per-game lift options reach `regen.sh` and the player's build, and
  a stamp over all lift inputs makes an old lift visible.
- **A code audit finds what play never reaches:** compiler warnings, clang-tidy, ASan+UBSan and TSan replays, Metal API
  validation, `leaks`, read-only second readers. It found lifter forms, a Mach port leak per call, races on a GPU
  semaphore and a DPC busy check, and a clock that could step back. Check each finding in the code, and review the fixes
  too (two first fixes were wrong).
- **Two independent audits after a migration** (same brief, merge by item, check each claim) found about 145 lifted
  conditions on a never-set flag and a default-on save hook that changed game logic in Chamber of Secrets.

- **A list made from runs is never complete.** A new career locks tracks, so test drives do not see their drawing settings. Complete the list
  along the values that change from level to level (four texture clamp modes: 38 to 108 settings, then one new one in three tracks), and let the
  log name what is missing ([PC](platforms/pc.md#the-picture)). Each new kind of play (duel, mini game, club) found one more shader pair in
  Half-Blood Prince.

### Finding faults

- **Before calling a fault ours, run it once with every test switch off.** Test drivers, logs, inserted libraries and scripted
  input change the game as well. Compare with a reference only under the same conditions. If the fault goes away, turn the
  switches back on one at a time.
- **Silent failures need a log grep, not a picture** (APU reading untagged heap addresses as noise; an unlifted
  script-registered function). Before each play-test round grep for `[ICALL] Failed`, and drive every menu control.
- **Read the game's own scripts to find what a menu calls** (FlatOut's menus are Lua files in its archive; extract to
  scratch, never commit).
- **A "crash" can be a quit.** A title that reboots to the dashboard (launch page type 1, reason 7) must get a failure and
  return to itself, not exit. The guest `RtlNtStatusToDosError` needs `STATUS_UNSUCCESSFUL` (317) and the refused launch
  page must not stay readable by XGetLaunchInfo. Decide per game (NFSU2 keeps the exit, `RECOMP_DASHBOARD_LAUNCH=exit`). Have a second reader check a kernel
  change against the XBE before calling it done.
- **Narrow a sound fault with the player's ears** (only at high revs? on fast changes?), then measure mix bins
  (`RECOMP_APU_BIN_STATS`) and output (RMS, peaks, share above the limiter's knee) before and after.
- **Report every finished voice to the game, each in turn** (APU idle-voice trap). When only the first idle voice traps,
  one the game keeps in the list starves the others (NFSU's music has three voices).
- **Trace a carried-over symptom fix to its cause before keeping it.** A default-on hook with no measured effect is a
  logic change waiting to happen.
- **A pad found before the title asks can stay closed** (the title relies on `XGetDeviceChanges`). A cold Metal shader
  cache changes boot order: test a first launch with an empty cache.
- **Every skip can lose what the scene was to do:** test each from New Game into play.
- **Exit Game can cut a save short:** quit waits for held-up writes and a continuing save (up to 15 s); test with a slow
  disk.
- **A kernel call can hand the guest to another thread.** "No switch" at function entry does not cover it: take temporary
  guest values out around every kernel call, or allow none there. Before putting temporary bytes back, check the memory
  still holds the same object.
- **Look a crash's bad value up in the game's files** (`0xBF363185` was a vertex normal), then plant faults and compare all
  registers with the report.
- **A held direction in a menu must not repeat across a zone change.**
- **A test load must show the loaded scene** (a press during logos exited 0 and loaded nothing). Check a run's exit reason
  (`smoke time limit reached`) before calling it a hang. Refuse a test option out of range: `RECOMP_SMOKE_SECONDS` takes
  1 to 600, and pad script steps past the limit were once cut off silently.
- **Play tests come before long proof series:** a play test finds in minutes what scripted routes miss.

- **Take the old port's list of fixed faults to the new base** and check each at its old place. Lamps through walls were fixed once, came back with
  the new runtime, and were found again by looking at 17 chapters.
- **A stopped program looks like a hang.** When runs are paused to let another one measure (`SIGSTOP`), timed presses are lost, a "picture" lasts
  149.9 s, starts are slow and the sound has gaps. Check the process state (T) and jumps in the log's clock first. A script's clock must stand while
  the program stands.

### Picture and settings

- **Compare builds only at the same car position and measure** (PSNR per setting). When a play test disagrees with a
  "drawing only" verdict, toggle each added effect at the spot (the difference was port-added AO).
- **Compare the presented picture with what the console shows.** "Looks like HDR" was a missing scan-out gamma ramp: read
  the title's display calls (`SetGammaRamp`, DAC palette) before adding a look.
- **A post effect or detail row needs a presented-shot check.** FlatOut 2's bloom picked a surface never shown; LOD
  distances x4 changed 0.00 to 0.02 % of the presented bytes. A row that shows nothing is not offered.
- **Prove a setting by picture in every port:** a swap hook that never runs makes a Picture change do nothing.
- **A wider view can change the race.** When effects draw from the simulation's random stream and run only for what the
  camera sees, Hor+, FOV or cull changes move AI and damage. Keep the original view for the gating cull, state what is not
  drawn at the new edges, and prove every picture setting with a seeded replay.
- **A water or look fix is verified against the console,** not our old frame. Compare frame dumps by pixels (`cmp -i 54`
  skips the BMP header, whose `biSizeImage` differs between writers), and only when both are the same distance from their
  step (HP1 lake: full replay identical, 100 of 123 shots differed only in the FPS counter, 23 only where water is,
  and a console longplay at the same places).
- **A full-screen 2D page over a wide buffer needs its own clear** (else the sides alternate between old pictures).
- **A 2D object that flies from the world to the HUD is blended between both placements.** Moving finished 2D vertices just
  before submit changes no game state; prove which thread writes them and that the range is the title's own buffer
  (GoF: 4:3, 16:9 and Screen replays equal over 1,383 steps).
- **A menu-to-game request is a number, not a flag:** each opening gets its own, 0 means closed.
- **A settings file stores only what the player changed** (a row equal to the next start's default is removed; dependent
  defaults are recomputed after load and Reset all). Otherwise a first-run Resolution Scale freezes. Test: two starts with
  nothing changed leave only the title line.
- **Labels come from the renderer's own sizing** (one shared `render_width(base, pct, shape, square)`).
- **A game that asks for the processor may choose its lowest details.** Look at the graphics settings of a new player in every PC port
  ([PC](platforms/pc.md#details-that-follow-the-processor)).
- **A loading bar that grows by time looks broken on a fast Mac:** record it as a known issue, do not slow loads.
- **Check a flag's polarity by the branching code and a run** (NFSU2 video standard: non-zero is NTSC).

### Installer and release

- **Every action that deletes has the same guards,** in the deleting function (Remove lacked the running-game check).
- **Never swap or migrate a running game; the last step is not stoppable.** Disc, App and Finish check for a process in the
  app being replaced (in a multi-game repo only that game's). A Stop during Finish once reported a rollback that did not
  happen: the button is greyed and the script ignores signals.
- **Mark a migration pending before the swap** (old version and hash of the old file), clear it after success, retry only
  while the file is still the marked one. Keep a copy of the old settings: the new app may rewrite them at quit.
- **Folder overrides win for every action** (`<PREFIX>_INSTALL_DIR` / `_DATA_DIR`); a run under another `HOME` with the
  default app folder is refused.
- **A copied player folder still points at the original:** `paths.ini` holds absolute paths. The shared installer refuses
  Rebuild and Remove that would touch the original; the game itself does not check, so change `paths.ini` in a copy used
  for tests.
- **"Unchanged" is also true for two empty files:** upgrade and Rebuild tests need a filled settings file.
- **A first install into a non-empty data folder** announces only paths that did not exist before.
- **A long step must not look frozen:** `PROGRESS` every 2 s, `LOG` lines from the tool, a step bar and elapsed time
  ([release-and-installer.md](release-and-installer.md#24-install-script-and-its-line-protocol)). Run the lifter's tools
  with `-v`: they are silent for about 35 s. NFSU1 on an M1 Pro, shared machine: translate 120 s, compile 12 s, whole
  install 135 s; show elapsed time, not an estimate.
- **Python on the player's Mac runs as `-IB`** (`/usr/bin/python3` writes bytecode to `~/Library/Caches` even with `-I`).
  `strip -S` the Swift binary and sign again (debug symbols hold the builder's folders). Make paths absolute before a
  script changes directory.
- **Installer window details:** the update screen's changelog list must not push the buttons off; wrapped items must not
  be cut or show `**`; "delete saves" removes the empty player folder; the text says how to get the Command Line Tools,
  not that the installer offers them.
- **A timing test of Stop** fires from a thread of its own (the shared Dispatch pool is busy in parallel suites); wait on
  the event rather than a fixed time.
- **Release the DMG that was play-tested.** The installer carries `CHANGELOG.md`, so date the release before the last DMG
  build and rerun `dmg_no_game_code` after it. A quarantined DMG needs `cp -c` and cleared extended attributes before
  tests run it.
- **Clear pre-release wording at release:** `git grep -nE 'release candidate|not released|not published|not tagged|not
  pushed|not yet heard|listening test|version not set'` over port docs and the kit's game pages and games table (README
  status and install step, CHANGELOG, AGENTS, `.recomp*.json`); validate `.recomp*.json` against the recomp.fyi schema.
  In sibling docs link the released repo and version, not a branch.
- **Overlay template faults a first port found:** a screenshot path read after it was freed (copy it); `overlay.cmake`
  must not overwrite a preset `OVERLAY_PORT_VERSION`; the core takes the port's game folder
  (`OverlayGameInfo.paths`, then `paths.ini`, then defaults); hint lines pick wording that fits; log every setting change
  as `[overlay] <label> = <value>`; `compile_check.sh` treats SDL and Vulkan headers as optional. Pads: a PS1 digital pad
  variant, host names in labels, glyphs by pad family.

### Sharing code between games

- **A shared fix goes into the kit first** ([shared-code.md](shared-code.md#the-rule)) and is decided per game: a mix or
  dashboard default right for one title can be wrong for another (FlatOut dropped the LFE bin; NFSU keeps it at -3 dB for
  three movie sounds). A fault found in one game: run the same path in the other at once.
- **Diff a sibling from the fork point** (`git diff <fork>..HEAD` of the shared folders), then check each game-layer fix
  against this game's code. Backports also find bugs back in the source (the carry for `fcmov` after `add`,
  `publish_check` passing when `git ls-files` failed, a held direction repeating after an LB/RB jump, a zeroed launch
  page read as a title launch): take them back and rerun its seeded races. "Not reached, not verified there" is a
  result.
- **Replace the parts of an emulator one at a time, behind a switch `old | both | own`.** Compare on random input, then on recorded traffic, then in
  the game, and set a speed limit beside the proof of equality: our own PS1 parts are equal but three times slower. Keep a difference of the
  old part that a player would hear or a proof would notice (a sound level of 3/4). [PS1](platforms/ps1.md#4d-the-kits-own-parts-instead-of-an-emulator-2026-12-25)
- **Test the game's own answer before porting a host behaviour** (NFSU2's countdown pause rests on a clock NFSU1 does not
  have before the green light).
- **Parallel backports use one worktree and agent per repo;** keep the build dir until the release.
- **Several games in one repo:** one installer and probe for N games (`installer.json` schema 2 with `games[]`; schema 1
  still reads as one game); a known but unfinished game answers `not_ready`; test Remove isolation by comparing every
  file of the other game before and after; keep the shared engine free of game names with a grep test; shared rows live in
  one include file, one table, binary and table test per game
  ([settings-overlay.md](settings-overlay.md#several-games-in-one-repo)).

### Proving settings (Hot Pursuit 2 PS2, 2026-12-24)

- Look at every row's picture, easter eggs too: two of 40 were broken and no test had said so. Motion Blur read the picture it was drawn into
  (lines along the GPU's tiles, only without MSAA or a later effect); Chrome Cars changes the blend of the reflections, which the renderer had
  as a constant. A state the game keeps in variables is read from them, not copied as the value it had in the race that was looked at.
- A clock for pictures that stays late after one late frame gives one picture for each frame for good. A frame the renderer had to wait for
  starts as it comes, not when it was due.
- Scripted races take a random track and weather: compare pictures on a recorded replay by its steps.

### Clean-room rewrite

Method: [migration.md](migration.md#removing-other-ports-code-the-clean-room-rewrite).

- A fact sheet that reads like a recipe (call order, log strings, fake return addresses, row recognition) carries the old
  design over. A second person marks title facts against the old design before the writer sees it.
- Measure with rare 6-gram containment against a baseline of unrelated files: plain containment is 0.69 to 0.84 for any C.

### An even picture rate can still move unevenly

- **Count the world's steps per picture shown, not only the time between pictures.** Most Wanted (Xbox 360) showed a picture every 16.7 ms and still felt
  uneven: a third of the pictures had no step and a third had two. A game that adds up time in its own small units can sit at the edge of a step for
  minutes. Keep the rest away from the edge; leave step length and speed alone.
- **A recording of the window shows it without a debugger:** a picture equal to the one before, then a jump.

### Several agents on one Mac

- **One lock, one game at a time.** Untimed runs also wait while it is held; a timed run first waits for running games to
  end. Trap on exit and never SIGKILL a holder; remove a stale lock only after checking no process of yours holds it.
  Timing from a shared run makes no claim.
- **Stop processes by id, never by name pattern.** `pkill -f PATTERN -u UID` on macOS reads the later options as more
  patterns and stops nearly everything; runs active then are void, not failed.
- `pgrep` compares only the first 16 characters of a name: use `ps -axo comm=`.
- Use a throwaway `HOME` for every run of a built game, never the real saves.
- Editing a running bash script breaks it: copy it first. Worktree symlinks need `.gitignore` entries without a slash.
