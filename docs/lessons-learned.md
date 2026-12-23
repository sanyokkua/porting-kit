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
    [platforms/ps1.md](platforms/ps1.md#4b-hardware-renderer-swanstation-as-a-shadow-gpu-2026-12-05).
34. In a recompiled game, key precise-vertex (PGXP) data by the value written into the primitive, and feed it from the
    game's own CPU projection functions as well as the GTE: [platforms/ps1.md](platforms/ps1.md#4b-hardware-renderer-swanstation-as-a-shadow-gpu-2026-12-05).
35. Make the smoke gate check the exit code: a crash on every quit hid behind a clean "leaving: 0 underruns" log line.
36. Before planning 60 fps, find what drives the simulation. A game whose steps run on a timer tick (NFS II) gets more
    pictures from a faster emulated CPU and GPU inside the race loop alone; a game whose steps follow the pictures (NFS1)
    needs interpolation. Prove either with RAM compares at equal simulation steps. Unless the step rate equals the
    display rate, a picture per step still judders (NFS II: 63.8 steps on 59.94 fields, two steps in one field four times
    a second, owner: "less smooth than NFS1"): draw one picture per field with blended state in both cases.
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
    (`VK_GOOGLE_display_timing` past presentation times on MoltenVK). A 59.83 Hz clock paced against a 120 Hz screen
    left 15 % of pictures on screen for one or three refreshes; starting each field on a display refresh and giving each
    picture its refresh as `desiredPresentTime` made it 100 % at moderate settings. Let the sound speed follow its queue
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
    field: [platforms/ps1.md](platforms/ps1.md#4b-hardware-renderer-swanstation-as-a-shadow-gpu-2026-12-05).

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
    letterboxes; the owner turned it on with the port's 16:9 and got bars on all four sides. Make the game's option the
    switch (run its letterbox code with the flag read as off, let the overlay row read and write the game's flag)
    instead of two switches that fight.
64. A recording of real play finds what scripted runs miss: the owner's 5-minute video of NFS III PC showed a settings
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
    ordinary press acted on two screens. Send confirm and back keys as short taps (20-60 ms) rather than slowing loads.
72. Script key times by a clock that keeps running: a race-step clock stops in pause, so later keys never fire and a
    button pressed as the pause opens stays held. Use launch time for anything that acts on a pause menu.
73. Fixed-time menu scripts drift with boot speed (movies, disk cache). Turn the intro movies off in the test config
    and leave margin between steps; check the run reached the race before reading its numbers.
74. When a game's original executable is copy-protected, support the unprotected builds players already have (official
    patches, unpacked copies) and refuse the protected one with a clear message; a public port does not ship protection
    removal (owner decision, 2026-12-09; NFS High Stakes and Porsche Unleashed PC).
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
    chroma key; count both before smoothing edges. Smooth edges: test the bilinear-filtered alpha at 0.5 on magnified
    textures, and with MSAA turn the result into sample coverage (NFS II SE, NFS III, NFS High Stakes PC, 2026-12-08).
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
95. The render can hold state the sim reads (NFS1 PS1: a view-toggle counter and an accumulator inside the render).
    An extra picture must see and leave the values of the step's one Original picture. Prove it with step dumps of a
    race with many cars. Lower a game's timing byte only around the picture calls, because the sim reads it too.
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
    run between races.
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
113. Same rule as lesson 74 (2026-12-09): no copy-protection removal in public repos. Keep each supported build in the
    kit's variant list with its own address table and hash, and ship every variant's table: an install failed when only
    the base table was copied.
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
136. Reproduce an owner's crash with the owner's own settings: copy their save folder into a throwaway HOME. A fixed
    emulation buffer sized for the default mode (Glide LFB: 2048 x 1024 bytes) only overflows at the large screen size
    the owner picked (NFS5 PC at 1600 x 1200, 2026-12-09).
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
    by the game layer only where the mouse is the menu input (NFS5 PC, 2026-12-10).
141. To change a game's per-player setting for the player (once), call the game's own routine for it (here "reset
    defaults") rather than writing its save; keep the "done" mark in the port's own files, so a choice the player makes
    later in the game is never overridden (NFS5 PC, 2026-12-10).
142. A sound loop the game does not write: log what the game writes into each Lock (bytes changed, bytes not zero) and
    every buffer the mixer plays. NFS5 PC wrote only zeros while the output looped: an old buffer of a released
    DirectSound object still played. The last Release of the DirectSound object must end its buffers (2026-12-10).
143. Reproduce sound and timing reports in a real-time window with the owner's saves before trusting a headless
    measure: NFS5 PC's 400 ms loop and its movie crackle showed only there (2026-12-10).
144. Never wait for the GPU (readback, frame hand-over) with the guest lock held: a game that locks its frame buffer
    every picture (NFS5 PC's movies) then starves its sound thread. And skip the readback while the LFB copy is still
    the picture (only the game's own LFB writes since the last one) (2026-12-10).
145. Emulated critical sections must hand a released section to the waiting thread, as Windows does; a waiter that
    sleeps and retries loses to a busy owner every time (NFS5 PC movie loop vs its sound thread, 2026-12-10).
146. A "done once" marker for a change the game must save goes from pending to done only when the game's own save
    runs (hook it); match the names the load and the save use (NFS5 PC: "1KKK" and "KKK", 2026-12-10).

## NFSU pilot 2026-12-14: template bugs found by the first real port

- Installer: a headless legacy Rebuild ignored `<PREFIX>_INSTALL_DIR` / `_DATA_DIR` and wrote into the real
  `/Applications`; the overrides now live in the session and win for every action. A run under another `HOME` with the
  default app folder is refused.
- `build_installer.sh` changed directory before using its arguments; paths are made absolute first.
- The Swift binary kept debug symbols with the builder's folders; the script runs `strip -S` and signs again.
- macOS `/usr/bin/python3` writes bytecode to `~/Library/Caches/com.apple.python` even with `-I`; every call and
  shebang uses `-IB`.
- A first install into a non-empty data folder: announce only paths that did not exist before, leave the rest alone.
- Overlay: the Metal screenshot handler read a caller's string after it was gone (every shot failed); the path is copied.
- `overlay.cmake` overwrote `OVERLAY_PORT_VERSION` and read the wrong `VERSION`; a preset wins, else the project root.
- The core ignored the port's own game-dir variable; `OverlayGameInfo.paths` hook, then `paths.ini`, then defaults.
- The bottom hint line was clipped ("Q/E sec"); it picks the longest wording that fits.
- No log line per setting change; `[overlay] <label> = <value>` now.
- `compile_check.sh` needed SDL3 and the Vulkan headers; each backend is optional and the paths come from env.
- Same day, from the owner's pad notes: a PS1 digital pad variant, host names in labels, glyphs by pad family.
- A timing test (`stopBeforeTheSpawnIsNotLost`, 5.08 s against 5 s) now waits on the event.

## NFSU Xbox migration 2026-12-15: test method

- A test run length outside the range the game's smoke timer accepts is ignored: the timer never fires and the run looks
  like a hang (NFSU1: `NFSU2_SMOKE_SECONDS` takes 1 to 600). Check a run's exit reason in the log (`smoke time limit
  reached`) before calling it a hang.
- Editing a bash script while it runs breaks the running copy (bash reads a script as it goes). Copy the script before a
  long run, or edit only between runs.
- Several agents testing one game need one machine-wide lock so only one game instance runs at a time; timing and
  determinism evidence from a run that shared the machine says "no timing claims".
- Every run of a built game uses a throwaway `HOME` and never the real saves.
- Compare frame dumps by pixels: BMP headers differ in `biSizeImage` between writer versions (0 or filled), so use
  `cmp -i 54` (skip the 54-byte header).
- Remove other ports' code by the clean-room method in [migration.md](migration.md#removing-other-ports-code-the-clean-room-rewrite).

## NFSU Xbox installer test 2026-12-15: a long step looked frozen

- The window showed "working…" and an overall bar stuck at 11 % for minutes during translate. Causes: the script printed
  one `PROGRESS 5` and the lifter's driver (`regen.sh`) sent all tool output to a file; the app showed no time and no
  step bar, and "Show details" listed only `LOG` lines, of which the script printed none. Fix: a long step prints
  `PROGRESS` every 2 s and `LOG` lines from the tool's output; the app shows the step bar, a ticking elapsed time and
  the log (rule in [release-and-installer.md](release-and-installer.md#24-install-script-and-its-line-protocol)).
- The lifter reports nothing between "Loading data files" and the first `[i/N]` line (about 35 s on an M1 Pro for NFSU1)
  unless run with `-v`; run its tools with `-v` and watch the output file instead of guessing a percent.
- Measured 2026-12-15 (NFSU1, headless install, 8 cores, machine shared with other builds): translate 120 s, compile
  12 s, whole install 135 s. The player's Mac may be several times slower: show elapsed time, not an estimate.
- A background `until mkdir lock` waiter that is killed after it won the lock leaves the lock behind and blocks every
  other agent: never `pkill` a waiter by a pattern; remove a stale lock only after checking no process of yours holds it.

## NFSU2 Xbox migration 2026-12-15/16: clock, determinism, clean room, installer

- **Report a speed change as two numbers.** A 60 fps mode for NFSU2 ran 0.39 % slower in wall time and reached 100 km/h
  about 2.6 % later for the one racer that touched nothing; after a collision that happened only at 60, the race was a
  different race (a lap 13 % longer). The second is chaos, not a physics bias: write the steady magnitude and the
  divergence apart in the Tweak's help. The owner found the stricter wording misleading.
- **Check the title's own step floor before a 120 fps mode.** A floor of 1/60 s makes 120 steps a second run the game at 2x.
- **A bit-identical race needs three things off the host:** the step length (the lock), the callers that read counters and
  draw random numbers on real-time moments (sound, one particle emitter), and the load length (a fixed wait at the race
  setup, a fixed clock value there). Whether to make that the default is the owner's call; it stayed proof-only for
  NFSU2 (2026-12-16) because players' races differ anyway by the boot seed.
- **Fact sheets that read like a recipe carry design across a clean-room rewrite** (call order, log strings, fake return
  addresses, the old author's row-recognition method). Have a second person mark title facts against the old author's
  design before the writer gets the sheet. Measure the rewrite with **rare 6-gram containment**: leave out the 6-grams
  that also occur in the generic runtime, and compare against a baseline of unrelated files. Plain containment is 0.69
  to 0.84 for any C, so it cannot separate copy from style ([migration.md](migration.md#removing-other-ports-code-the-clean-room-rewrite)).
- **Lifter seeds and misdecodes:** a "code" stub right after a jump or byte table is a misdecode; seed the real function
  start found by disassembly ([pitfalls.md](pitfalls.md#code-coverage-recompilers-miss-code)).
- **A fact sheet can have a flag backwards** (NFSU2's video-standard flag: non-zero is NTSC). Check a polarity by the code
  that branches on it, and by a run.
- **Template bugs seen in a second port:** the update screen's changelog list pushed the buttons off the window; wrapped
  changelog items were cut and `**bold**` showed asterisks; Remove with "delete saves" left an empty player folder. The
  Choose screen's footer said the installer "offers" the Command Line Tools while the script only says how to get them.
  All four are fixed in the template ([release-and-installer.md](release-and-installer.md)).
- **Process:** a lock folder left by a SIGKILLed script blocked every agent (use `trap` and never SIGKILL a holder);
  worktree symlinks need slashless `.gitignore` entries; a timing test of the installer's Stop (under 5 s) fails under
  load in the full parallel suite and passes alone. Cause (found 2026-12-18): the test fired Stop through the shared
  Dispatch pool, which the parallel tests' blocking runs kept busy for seconds. The template's tests now fire it from a
  thread of their own; the full suite passed 3 of 3 runs at a load average of 10.

## NFSU2 Xbox migration, round 2 (2026-12-16/17): a lifter bug, record and replay, measuring

- **A game-logic difference from a reference build can be a lifter bug.** Spinners were open in a shop where the old
  build kept them locked. Compare against the old build with the same save first. The cause was a branch on a flag
  variable nothing sets; fix it in the lifter, warn loudly at lift time for anything unresolved, and test the lifted joins
  against an x86 flag model. The sibling port that shares the lifter (NFS Underground, Xbox) must be relifted and
  checked: open item.
- **A lifter fix that changes game logic invalidates recorded replays.** After the flag-join fix a seeded race started 4
  steps earlier and no longer matched older step logs. Record again; accept a replay only when its step log matches the
  owner's.
- **Record the owner once, replay in tests.** `NFSU2_PAD_RECORD` / `NFSU2_PAD_REPLAY` reach the reported spot by race
  step. A freeze-and-tweak render tool (`NFSU2_FREEZE`, `NFSU2_DEBUG_CTL`) finds a draw-level cause without restarts.
- **Compare builds only at the same car position, and measure.** An old build with no step lock cannot replay a lap, so
  frames side by side differ in car position and traffic. Measure per setting (PSNR) instead of judging by eye. But the
  owner's eyes count: the owner saw smooth shade in the old build, and he was right. The difference was a port-added
  effect (AO), which two rounds of renderer comparison had ruled "drawing only" and passed over. When the owner disagrees,
  ask him to toggle each added effect at the spot before digging deeper.
- **A busy app can stall a benchmark for hours** (a music player's window held the CPU below the idle gate). Say so to the
  owner.
- **A quarantined DMG** needs `cp -c` and cleared extended attributes before tests run it.
- **Wide view and 60 fps are deviations; say how big.** Hor+ changes traffic handling slightly; 60 fps adds about 3 to 6 %
  to the time to 60 and 100 km/h. Default to the game's own, label the option.

## Backporting a sibling port's fixes (NFSU2 -> NFSU1, 2026-12-17)

- **Diff from the fork point, not from file names.** The sibling took this port's engine at one commit; `git diff
  <fork>..HEAD` of the shared folders applied cleanly. Then check each game-layer fix against this game's own code: two of
  NFSU2's fixes (HUD, About text) were for bugs NFSU1 never had.
- **A lifter fix needs a lift-only build.** Build the new source once with the old generated code: then "old lift vs new
  lift" isolates the lifter, and "old release vs new source + old lift" proves the other changes.
- **Probe the changed functions at run time.** Temporary prints in the lifted C of each changed join (scratch build only)
  showed that none ran on the test routes; without that, "races identical" does not say whether the fix was exercised.
- **Test the game's own answer before porting a host behaviour.** NFSU2's countdown pause rested on a clock that runs from
  the race load; NFSU1 has none before the green light, and its title also pauses in the intro. The port needs its own
  signal first.

## Several games in one repo (FlatOut, Xbox, into the template 2026-12-18)

- **One installer, one probe, N games.** The FlatOut repo ports two games on one engine. The template's installer reads
  `installer.json` schema 2 (`games[]`) and still reads schema 1 as one game, so single-game ports did not change. The
  probe names the game (`game_id`); a known game whose port is not finished answers `not_ready`, not "unknown game".
- **Prove Remove isolation with bytes.** A test installs two games, removes one with "delete saves", and compares every
  file of the other game's app and player folder before and after.
- **Keep the shared engine free of game names** with a test that greps it (title ids, game titles); game facts live in
  `games/<id>/`.
- **Shared settings rows in one include file,** one table and one binary per game, one table test run per game
  ([settings-overlay.md](settings-overlay.md#several-games-in-one-repo)).

Symptom lookup: [top-issues.md](top-issues.md).

## A wider view can change the race through what the renderer culls (FlatOut Xbox, 2026-12-17)

When a game's visual systems (particles, effects) take numbers from the same random stream as the simulation, and
they run only for what the camera sees, any change to the view (Hor+, a wider FOV, a farther cull) changes the stream
and so the AI and damage. Prove every picture setting with a seeded replay, not with shots alone. Fix by giving the
gating cull the original view while the renderer draws the wider one, and state what is not drawn at the new edges.

## FlatOut Xbox owner play tests (2026-12-17): three rounds, three silent failures

- **Silent failures need a log grep, not a picture.** All three findings left no crash: sound as noise (the APU read
  heap addresses without the physical tag), a missing 60 fps (not a bug: no row yet), and Options sliders that did not
  move (an unlifted, script-registered C function). Before each owner round, grep the scripted run logs for
  `[ICALL] Failed`, and drive every menu control the player can reach, not only the race route.
- **Read the game's own scripts to find what a menu calls.** FlatOut's menus are Lua files in its archive; extracted to
  scratch (never committed), they named the Settings table, and its registration led to the missing function in minutes.
  Disassembly alone had pointed at the wrong widget.
- **A wrong speed at one frame rate: look for the game's own speed modes.** 60 fps ran at 78 % because the race loop's
  frame-time average tripped its quarter-speed mode, through a lifter flag-join bug. Measure game speed (race clock
  against wall time) at every frame rate a setting offers.
- **Fake progress bars look broken on a fast Mac.** A loading bar that grows by time towards an estimated total jumps
  and closes early when loads take no time. It is cosmetic; record it as a known issue rather than slowing loads.

## FlatOut 2 Xbox: settings and picture round (2026-12-17 to 2026-12-18)

- **Compare the presented picture with what the console shows.** "Looks like HDR" had no HDR: the title set a scan-out
  gamma ramp that the port skipped. Read the title's own calls that touch the display (`SetGammaRamp`, DAC palette)
  before adding a look; apply the ramp at present and keep the Original gamma row as "the game's own curve".
- **A post effect needs a presented-shot check.** The port's bloom ran each frame and changed nothing the player sees,
  because the title draws its own bloom and the pass picked a surface never shown. Check presented shots, not
  render-surface shots, before a row ships.
- **Step logs that hold heap addresses differ with the Resolution Scale.** Car object addresses and hashes of memory
  holding pointers move when a setting takes more memory. Compare positions, the race clock and the twister, not
  addresses, when proving a setting leaves the race unchanged (same rule for the Picture row: one heap pointer word
  differed, nothing else).
- **Prove a "Detail Distance" lever by the presented-frame difference.** Hooking the LOD code and seeing it run proves
  nothing: all distances x4 changed 0.00 to 0.02 % of the presented bytes in FlatOut 2 and 0.00 % in FlatOut (fog and
  far plane hide it). A row that shows nothing is not offered.
- **A held direction in a settings menu must not repeat across a zone change.** Reset the repeat on every focus
  zone change.
- **Lifter rules from a second game of one engine:** a lone `int3` is padding only before a 16-byte-aligned function
  start, and `push ecx` followed by a register save is a prologue. Relift the first game when the lifter changes.

## FlatOut 2 Xbox owner play test 3 (2026-12-18): a hang five functions away from its cause

- **Symptom:** Single Stunt froze at the launch. The frozen loop was the physics broadphase; the cause was a lifted
  bit-stream reader that lost a byte of each replayed value, through a flag join that re-read a register after a load
  ([pitfalls](pitfalls.md#code-coverage-recompilers-miss-code)). Every link between them (a NaN body, a NaN keyframe
  rotation, a negative quantized value) looked like the bug in turn.
- **Method that found it:** a value probe in the lifted call macro and at each function entry (page watches do not
  work on Apple Silicon, see [testing-and-debugging](testing-and-debugging.md#finding-who-touches-a-value)), then one
  probe per run at the entry of the function that produced the bad value, until a value the writer provably never
  stores. Then a second opinion (Codex) read the reader's lifted C against x86 and named the line in minutes.
- **Check the writer before the reader:** a runtime probe that the game's own encoder never stores the bad value moved
  the search from game logic to the lift.
- Two more x87 lifts were wrong on the way (`fprem` status, `fxtract` dropped): real bugs, but not this one. A fix
  that does not make the symptom go away is not the cause; keep walking back.
- A race replay of an owner-recorded race is the fastest proof that a lifter fix changes no race (11,540 batches
  identical).

## FlatOut 2 Xbox owner play test 6 (2026-12-19): the "crash" was a quit

- The owner's recording ended with the app gone after Xbox Live > New Account > YES. No fault, no trap: the title asked
  the kernel to reboot into the dashboard (launch page type 1, reason 7), and the port treats every reboot as "exit".
  Reproduced in one scripted run, cause read from the log's launch-page dump and the guest stack (four lines).
- Fix at the root, in the shared kernel: a dashboard hand-off for anything but a quit or an error returns to the title
  with a failure. The title's own code already handles that return (XLaunchNewImage passes an error back); the game
  stayed on its sign-in screen, twice in a row. A pure policy function made the unit test trivial (fails with "always
  exit", passes with the policy).
- A second opinion (Codex, read-only, on the XBE) found two details a game run would not show: the guest
  `RtlNtStatusToDosError` table had no entry for `STATUS_UNSUCCESSFUL` (generic 317), and the refused launch page stayed
  readable by XGetLaunchInfo. Ask for that review before calling a kernel change done.
- The sibling game (FlatOut) had the same path and the same close (its first launch is the disc's `dashupdate.xbe`).
  A shared-engine bug found in one game: run the same menu path in the other at once.

## Three releases in one day: FlatOut 0.1.0, NFSU 0.2.2, NFSU2 0.2.1 (2026-12-19)

- **Narrow a sound fault with the player's ears.** "The engine sounds wrong" had four suspects (3D bins mixed dry, a
  full-range limiter, unramped volume, linear resampling). Asking the owner two questions (only at high revs or at every
  speed; crackle on fast rev changes or not) pointed at the mix level and the limiter before any code changed. Measure
  the mix bins (`RECOMP_APU_BIN_STATS`) and the output (RMS, peaks, share above the limiter's knee) before and after.
- **A shared fix goes to every sibling, decided per game.** The FlatOut sound fix dropped the LFE bin; NFSU sends three
  movie sounds to LFE only, so it kept LFE at -3 dB. The dashboard refusal kept FlatOut on its sign-in screen; NFSU2
  tears itself down before the hand-off, so it keeps the old exit (`RECOMP_DASHBOARD_LAUNCH=exit`). Read each game's
  routing and call path; do not copy the default blindly.
- **Backports bring fixes back.** Porting FlatOut's engine changes into NFSU and NFSU2 found four shared bugs FlatOut had
  never hit (the carry for `fcmov` after `add`, `publish_check` passing when `git ls-files` failed, a held direction
  repeating after an LB/RB zone jump, a zeroed refused launch page read as a title launch). Take them back into the
  source port and re-run its seeded races.
- **Parallel backports in worktrees.** One worktree and one agent per sibling repo (`backport/<source>-fixes`), each
  proving its own races identical step by step and its pictures identical, worked while sessions could not start in
  untrusted folders. Keep the build dir until the release: rebuilding a DMG after a docs-only change needs the whole
  lift again.
- **Release the DMG that was play-tested.** After the owner's last play test only docs changed; the NFS releases carry
  the exact play-tested DMGs (checksums checked), and the release notes say what changed in the docs. Finish docs before
  the last DMG when possible, since the installer shows the CHANGELOG.
- **Pre-release wording to clear at release.** `git grep -nE 'release candidate|not released|not published|not tagged|
  not pushed|not yet heard|listening test|version not set'` over the port's docs and the kit's game pages and games
  table found every stale line (README status and install step, CHANGELOG headings, AGENTS status, `.recomp*.json`
  status and notes, kit tables). Then validate `.recomp*.json` against the recomp.fyi schema.
- **Name the FlatOut branch by release, not by branch.** Sibling repos' docs had said "flatout-xbox-port, branch
  `stage1/engine`"; once released, link the repo and the version instead.
- **A fast-forward must keep every host clock the game reads in step with the game.** Chamber of Secrets (Xbox,
  2026-12-20): skipping the render changed random numbers (the render draws them), and running the game faster than
  its sound made emitters that wait for "sound ended" choose their next sound at other steps. Skip only presentation
  (Swap, the draws), advance the sound clock one console frame per pass and wait for it, and prove with the step log
  that the state after the cut is the same as without the skip. 4x with identical state beats 30x with a different game.
- **Two independent audits after the migration find what the builder's own checks miss.** Chamber of Secrets 0.2.0
  (2026-12-20): a Claude and a Codex reviewer, each with the tree and a 60-minute log, found about 145 lifted
  conditions on a never-set flag (the builder had checked only function openings) and a default-on save hook from
  0.1.x that changes the game's logic. They disagreed on how many sites are live; the lifter fix settles it. Give both
  the same brief, merge by item, and check each claim in the code before acting.
- **Trace a carried-over symptom fix to its cause before keeping it.** Chamber of Secrets 0.1.x kept the save slot
  through an init "in play" after a player saw saving off. A trace of the code (2026-12-20) found the init runs only at
  start-up and the symptom matched an empty stub fixed at the same time: the hook had never acted. Removed, with the
  replay identical. A default-on hook with no measured effect is a logic change waiting to happen.

## HP1 and Chamber of Secrets Xbox engine fixes (2026-12-20/21): stutter, lake, code audit

Local `main` of both ports, not released. Facts and numbers: the HP1 and Chamber of Secrets port docs (PORTING 3q-3s);
platform detail in [platforms/xbox.md](platforms/xbox.md); audit rows in
[audits/xbox-engine-2026-12/](audits/xbox-engine-2026-12/README.md).

- **Take a stutter apart per thread before touching anything.** A sampler that takes every thread's stack once a
  millisecond while a flip is 25 ms late, written out for each frame of 50 ms or more, then symbolised per thread (leaf,
  first own frame, guest function, kernel call), ranked the causes by cost. The biggest (30 of 54 frames of 100 ms or
  more) was not the GPU: DPCs queued by an ISR waited for the next vblank (rumble reports, USB completion), then the
  OHCI thread's 4 ms poll, then a spin in an NtSetEvent hand-off, then a system call on every kernel call. See
  [testing-and-debugging.md](testing-and-debugging.md#finding-the-cause-of-a-hitch-per-thread) and
  [top-issues.md](top-issues.md) row 111.
- **Frames of 100 ms or more on 13,000 ticks: 54 -> 10 (three runs each, replays identical); at 8x 53-56 -> 10.** The ten
  left are the boot, the first level load and a load at the end. What is left at 8x is the GPU. Chamber of Secrets had no
  stutter of that size to remove in its recordings (p95 -0.7 ms): a fix measured in one port can be a no-op in its
  sibling; measure there too and say so.
- **Unmeasured causes stay marked until measured.** One thread-local variable per guest register (`_tlv_get_addr` 35-45%
  of the game thread's samples in loads) was marked unverified until the register block was built and measured
  (2026-12-21: boot freeze gone, game thread -16%, load frames unchanged). A suspected cause can be real and still not
  the whole cause.
- **A replay of a session that starts from a save needs the save's menu input.** The recording starts at the first world
  step, so the front-end presses that loaded the save are not in it; replay with the same menu pad script
  (`RECOMP_PAD_SCRIPT`) or the replay starts in another level and leaves the recording at once.
- **A code audit finds what play never reaches.** Compiler warnings, clang-tidy, ASan+UBSan and TSan builds with
  replays, Metal API validation, `leaks`, and six read-only second-reader reviews found the lifter forms, a Mach port leak
  per call, races on a GPU semaphore and a DPC busy check, and a clock that could step back. Every finding was checked in
  the code before acting; the first versions of two fixes (the divide, the busy count) were wrong and found by the
  second review. Run a second review of the **fixes**, not only of the code.
- **A fix found in one port is checked in its sibling, and the sibling finds its own.** Chamber of Secrets took the HP1
  code commit by commit (engine and overlay byte-equal afterwards) and found the KeTickCount first-sample bug that HP1
  also had; it also checked whether its game draws what the renderer change touches (only texture modes 0 and 1 in the
  places tested) and said so: "not reached, not verified there" is a result.
- **A water look is verified against the console, not against our old frame.** The lake fix was judged by full replay
  (identical to the recording), shots at fixed steps (100 of 123 differed only in the FPS counter, 23 only where water
  is) and a longplay of the console at the same places.
- **A present-driven step lock must not count the in-level loading screen.** HP1's in-level loading screen presents
  frames and reads the pad while the game is not playing (PORTING 3u). Under a lock that steps the game per present,
  those presents and pad reads are not part of the recording: leave them untimed and uncounted in proof runs, or a replay
  drifts and a frame-time table gets loading frames in it.
- **`RECOMP_HITCH_PROF` makes its own hitches at 30 fps.** Its 25 ms threshold samples every frame of a 30 fps game
  (33 ms frames), so the profiler logs constantly and its logging adds the stalls it reports. Take frame times from runs
  without it; use it only to see which thread is slow in a run that is already known to hitch.
- **The first-run Resolution Scale follows the display but is capped by a measured number.** The step that fills the
  display (e.g. 5x on a 16" MacBook Pro) can be too heavy for the game's busiest scene; each port measures its own
  smooth-60 cap on the busiest replay segment (HP1: 3x on an M1 Pro) and the first run takes the lower of the two
  ([settings-overlay.md](settings-overlay.md#resolution-scale-2026-12-17)).

## Final round across the Xbox ports (2026-12-21): proof replays under load, settings that store only changes

Local `main` of HP1 0.2.0, Chamber of Secrets 0.2.1, NFSU 0.2.4, NFSU2 0.2.3 and FlatOut 0.1.2; not released yet.
Facts and evidence: each port's PORTING (HP1 3w/3x, CoS 3u/3v/3w/3x/3y, the NFSU/NFSU2/FlatOut backport sections).

- **A proof replay must not depend on how fast the host is.** Every input the game thread sees that the host times is
  a split waiting for a busy Mac. Found in Chamber of Secrets, one per round: the APU ran on the wall clock (fixed by a
  proof-run APU lock, off during movies), then a stream poll that finished one step later on a slow disk, then boot
  loader callbacks that ran a few steps late. A proof-run load sync must cover **every completion the game thread
  observes** (a poll's answer, a callback, an event), not only the main read. NFSU, NFSU2 and FlatOut replayed
  identically with every core busy, so each port is tested, not assumed.
- **A slow-disk switch reproduces a busy Mac every time.** A per-read delay (CoS `HPCOS_FC_DELAY_US=20000`) split the
  replay at the same tick and with the same fields as the rare split under CPU load (1 in 5). Use it to find and to
  prove a load-sync fix; then also prove under real load (`yes` per core).
- **A scripted press timed by pad reads can land before its screen.** FlatOut 2's rare countdown split was a scripted A
  press during the race load: the replay counts the game's pad reads, the load follows the host clock, and under load the
  read came before the screen that takes the press. Removing that press reproduced the split with no load. Time scripted
  presses from a game event (the race screen), not from a pad-read count during a load.
- **Not every split is found; say so.** Chamber of Secrets' first owner recording splits at tick 3857 on every build,
  quiet or loaded, even on the build it was recorded with. What was ruled out is written down; the likely cause is a
  hidden fast-forward that ran on the wall clock while recording. A recording made with a host-timed feature on may never
  replay; record proof sessions with such features off.
- **A settings file stores only what the player changed.** Writing every row at quit froze the first-run Resolution
  Scale (picked for the display) into a saved choice after the first quit, so it never followed another display. Now a
  row is stored only when it differs from the default the next start will compute; a row set back to its default is
  removed; defaults that follow another row (scale on the Picture shape) are recomputed after load and Reset all. Test:
  two starts with nothing changed leave the file with only its title line.
- **A migration marker is written only after success.** FlatOut's carry-over of 0.1.x settings keyed on the replaced
  app's version, and the swap put the new app in place first, so a failed carry-over was never retried. Write a pending
  mark (old version and a hash of the old file) before the swap, remove it after success, and retry only while the file
  is still the marked one (a file the new game has written since holds the player's new choices).
- **An installer must not swap or migrate a running game, and its last step is not stoppable.** A Stop during Finish
  could report a rollback that did not happen; Stop is now refused once Finish starts (button greyed, signals ignored
  in the script). Disc, App and Finish steps check for a process inside the app being replaced; in a multi-game repo
  only that game's app counts.
- **Square-pixel and shape-aware labels come from the renderer's own sizing.** A label that says "3x 3840×1440" while
  the renderer draws 2560×1440 is wrong; one shared `render_width(base, pct, shape, square)` copies the renderer's
  rounding and every label and help line uses it.
- **A smooth cap is measured per game on a quiet Mac, or marked.** Measured caps at the busiest replay segment, M1 Pro:
  HP1 3x, CoS 7x (60 fps), NFSU 7x (30 fps), NFSU2 6x (30 fps), FlatOut 1 and 2 8x (30 fps). A run with another game
  or build on the Mac is not a measurement: the NFSU2 frame-time A/B got one run at load 15 in 6.5 hours and was
  stopped; frame-time A/Bs wait until no agent runs.
- **The release-date commit changes the DMG.** The installer app carries `CHANGELOG.md`, so the commit that dates the
  release ("unreleased" → the date) must come before the last DMG build; rebuild and re-run `dmg_no_game_code` after it.
- **A replay can match every gameplay field and still leave the recording.** FlatOut 2's owner recording left at tick
  line 34 with every car's position equal: the cars' objects were 0x1000 bytes higher in guest memory, so something in
  the front end allocated differently. Step-log hashes that include object addresses catch that early; a front end
  replayed by host time (FlatOut's menus) can also miss a later race start. Both are tool gaps, recorded as open.

## Prisoner of Azkaban, Goblet of Fire and Futurama on the shared Xbox tree (2026-12-22/23)

Three ports at once on HP1's shared tree. The ports are in test, not released. Shared fixes were made and tested in the
HP1 repo first, then sent to the games as patch series with the same file bytes.

**Player-visible faults that scripted runs did not show**
- **Every action that deletes needs the same guards.** The installer refused Rebuild while the game ran, but Remove had no
  such check and deleted the files under it. Put the check in the function that deletes, not in its callers.
- **macOS App Nap slows a game whose window nobody sees** (about 40 fps, half a minute after the start). Only an
  installed app shows it, not a binary started from a shell. Test the installed app, once with its window covered.
- **A dropped hardware read can hang a movie.** The lift dropped D3D's read of the TV encoder's field pin (port
  `0x80C0`), so the field never turned and a movie waiting for the even field stayed black. Dumping pictures hid the
  fault, because the dropped flips turned the field: a proof tool must not change the pacing it observes.
- **A movie with two clocks drifts after a slowdown.** Futurama's movie sound ran by real time and its pictures by D3D's
  vblank count; the host drops late vblanks, so after one slowdown pictures stayed slow and the sound broke. Test each
  movie path with a forced slowdown before and during the movie.
- **A skipped scene can lose what it was to do.** Test every skip from New Game into play, not only the skip itself.
- **Exit Game can cut a save short.** Quit now waits for held-up writes and for a save that continues in a second file
  (up to 15 s). Test with a slow-disk switch.
- **A pad found before the title asks can stay closed.** A title may ignore `XGetDevices`'s result and rely on
  `XGetDeviceChanges`. A cold Metal shader cache changes the order at boot: test a first launch with an empty cache.

**Lifter and installer**
- **An unhandled instruction must fail the lift, not become a comment.** The xmm forms of `pxor`, `pand`, `pandn` and
  `por` were silent no-ops. A lifter change is counted per port (sites changed) and replayed there before a backport.
- **Switch tables can be longer than a fixed limit.** A script switch with 391 cases lost its tail at 256: read a table
  as far as its own range check allows.
- **The installer must lift with the developer's options.** Per-game lift options reach both `regen.sh` and the
  installer's build, and a stamp over all lift inputs makes an old lift visible.
- **Keep a copy of the old settings before the app swap.** The new app may rewrite them at quit, before a failed
  migration is retried.

**Measuring and proving**
- **Never pair swaps with presents by position around a stall.** A guessed pairing showed 25 to 100 ms of growing input
  delay that was not there. Count swaps minus presents, or tag each frame. A forced stall can also reach timeouts (the
  250 ms flip wait) that play never reaches: look for them in the log before believing the numbers.
- **The clocks of two logs may differ.** `CLOCK_MONOTONIC` and `CLOCK_UPTIME_RAW` differ by the time the Mac slept.
- **An identical replay proves only what it reached.** Count the distinct player positions and rooms, and compare the
  replay with the recording it came from before calling it progress.
- **Compare pictures only when both were taken at the same distance from their step** (the "[shot] frame" log line).
- **A test option out of range must be refused.** `RECOMP_SMOKE_SECONDS` takes 1 to 600; a larger value was ignored
  without a word and the run never ended. The pad script used to cut off steps after the 64th; it is refused now.

**Several sessions on one Mac**
- **A lock does not make the Mac quiet.** Untimed runs also wait while it is held, and a timed run first waits until
  the running games have ended.
- **Stop processes by id, never by name pattern.** On macOS `pkill -f PATTERN -u UID` reads the options after the
  pattern as more patterns and stops nearly everything the user runs. Runs active at that moment are void, not failed.
- **`pgrep` compares only the first 16 characters of a process name** on macOS: use `ps -axo comm=`.
- **Play tests come before long proof series.** The owner found in minutes what scripted routes had not reached.
- **A full-screen 2D page over a wide buffer needs a clear of its own.** The console's page covers the whole 4:3 screen, so
  the game clears nothing. Sign: sides that alternate between two old pictures (Futurama's movies).
- **A 2D object that flies from the world to the HUD must be blended between both placements**, or it jumps when the wide
  picture moves the HUD outwards (Goblet of Fire's beans).
- **Moving finished 2D vertices just before their submit changes no game state** (Goblet of Fire: 4:3, 16:9 and Screen
  replays equal over 1,383 steps). Prove which thread writes them and that the range is the title's own buffer.
- **Use a number, not a flag, for a request between the menu's thread and the game's thread.** Each opening gets its own
  number, 0 means closed. A flag cleared by the reader lost a close that came during the press.
- **Equal code sections carry a replay proof over.** Build the release DMG from a commit, then compare its code section with
  the replay-proven build's; when they are equal the long replay need not be run again.
- **A copied player folder still points at the original.** `paths.ini` holds absolute paths: change them in the copy before
  a test start, or the test reads and writes the original's saves and logs.
- **Open: the installer's window does not read `<PREFIX>_INSTALL_DIR`** (only the headless mode does). A window test with a
  throwaway home can therefore act on `/Applications`: test Remove headless, or choose the folder by hand.
- **A test that loads a save must show the loaded scene.** A scripted "load" that pressed Start during the logos ended with
  exit code 0 and had loaded nothing (Prisoner of Azkaban, 2026-12-23).
- **Putting temporary bytes back is a write too.** Check first that the memory still belongs to the same object: a level
  load may have given it to something else (the best explanation of Prisoner of Azkaban's crash).
- **A kernel call can hand the guest over to another thread.** Marking a stretch "no switch" stops only the switch at a
  function's entry. Take temporary guest values out around every kernel call, or allow none in the stretch.
- **Look the bad value of a crash up in the game's files.** `0xBF363185` turned out to be a vertex normal of the package
  just loaded, which named the kind of memory involved. Then plant faults and compare **all** registers with the report.
- **An installed game's code section need not equal the build tree's.** The kit's pre-linked objects keep duplicate inline
  functions that the build tree's link folds. Compare by function, with link addresses left out.
- **"Settings unchanged" is also true for two empty files.** An upgrade or Rebuild test needs a filled settings file.
