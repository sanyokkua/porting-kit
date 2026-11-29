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

Symptom lookup: [top-issues.md](top-issues.md).
