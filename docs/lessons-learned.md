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

Symptom lookup: [top-issues.md](top-issues.md).
