# Original Xbox (x86 Pentium III + NV2A GPU): the xboxrecomp / Metal stack

Hardware in one paragraph: a 733 MHz Pentium III (x86 with x87 FPU and SSE), 64 MB unified RAM, an NV2A GPU (a GeForce 3
class chip driven through a push buffer, with vertex programs, register combiners and a fixed-function path), an APU
(DSOUND DSP) for sound, a Win32-like kernel plus the XDK libraries (D3D, DSOUND, XAPI, XInput) statically linked into
each title's XBE.

Games ported on this stack: see [../games/README.md](../games/README.md) (NFS Underground 1 and 2, FlatOut 1 and 2, Harry Potter 1 to 4).
**Engine audit** (what is implemented, tested and checked against documentation; the work list for every next Xbox
port): [../audits/xbox-engine-2026-12/](../audits/xbox-engine-2026-12/README.md).
Engine notes: [../engines/nfs-blackbox.md](../engines/nfs-blackbox.md), [../engines/warthog-hp1.md](../engines/warthog-hp1.md),
[../engines/eurocom-hp2.md](../engines/eurocom-hp2.md), [../engines/ea-uk-tb-hp3.md](../engines/ea-uk-tb-hp3.md),
[../engines/renderware-studio-hp4.md](../engines/renderware-studio-hp4.md). Related: [../process.md](../process.md),
[../testing-and-debugging.md](../testing-and-debugging.md), [../pitfalls.md](../pitfalls.md),
[../settings-overlay.md](../settings-overlay.md), [../release-and-installer.md](../release-and-installer.md).

## 1. What the stack is

All Xbox ports carry one engine, overlay and installer, byte-identical copies of the kit's `shared/common`,
`shared/vulkan` (not used by Xbox) and `shared/xbox` ([shared-code.md](../shared-code.md)).

| Part | What | Where (in each port repo) |
|---|---|---|
| Lifter | [sp00nznet/xboxrecomp](https://github.com/sp00nznet/xboxrecomp) (MIT): Python + capstone, turns the x86 XBE into C (`sub_XXXXXXXX` functions, ~250 per generated file) | `engine/xboxrecomp/tools/recomp/lifter.py` |
| Guest memory | at the Xbox's own addresses, little-endian: no byte swapping, compiles natively for arm64 | `xbox_memory_layout.c` |
| Kernel / XAPI | HLE kernel bridge (threads, events, files, timers, DPCs), Win32 compat | `engine/xboxrecomp/src/...`, `kernel_bridge.c`, `win32_compat.c` |
| GPU | NV2A push-buffer executor → Metal backend (`nv2a_metal`, MSL generated per vertex program / combiner) | `src/kernel/nv2a_pb_exec.c`, `src/nv2a_metal/` |
| Audio | xemu APU (LGPL), relinked on the player's Mac | `apu*` |
| Input | emulated USB pad fed from SDL (sdl2-compat on SDL3); keyboard; scripted pad | `src/input/xinput_device.c` |
| Host | Apple host from [myUdav4iik/nfsu2-ios](https://github.com/myUdav4iik/nfsu2-ios) (`src/apple/`): window, menu, player folder | `engine/src/apple/` |
| Game layer | hand-written per game: `hooks.c` (overrides by address), `game.c`, `options.cpp`, seeds | `games/<id>/` |

Lineage of the engine tree: antoxa2584x/nfsu2-sw → myUdav4iik/nfsu2-ios (Apple host + Metal) → the engine patches of
NFSU2Deadware minus the asset ones → the NFSU2 port's `engine/` → copied (git archive) into each later port, each with
its own game files. `docs/upstream-patches/` in each repo records how `engine/` was made. See
[../references.md](../references.md).

**Fix once, in the kit.** Every engine-level fix found in one game (lifter, kernel, renderer, input) applies to the
others: it goes into `shared/` first, then to the ports ([shared-code.md](../shared-code.md)). List it in each repo's
CHANGELOG. Known gaps and by-design differences:
- A PulseEvent fix (`ev_waiters`, pulse tokens in `win32_compat.c`) was made in one port before the shared code; the
  shared code holds nothing by that name (not verified whether the case is covered).
- Some engine code is title-specific by design: the W-buffer/AO linear mode, the fog unit, InsertCallback hold and the
  viewport constants 58/59 (older XDK only) came from one older-XDK title.

## 2. Bring-up order for a new Xbox game

1. **Disc:** copy the game files (`mac/copy_disc.py`, reads the image with `mac/xdvdfs.py`), note the
   `default.xbe` SHA-1, title id, XDK version, entry point and `.text` size. Different dumps differ in media-patched
   `.text` bytes, so plan a section-digest check (`mac/xbe_check.py`), not a whole-file hash.
2. **Start the port** ([start-a-new-port.md](../start-a-new-port.md)); take hooks to copy from the closest game's
   `games/<id>/` (same XDK era if possible). Give optional title hooks weak no-op *definitions* (Mach-O can't link an
   undefined weak reference).
3. **XDK glue by signature:** the runtime hooks a few XDK library functions by address (memmove, `D3D_BlockOnTime`,
   vblank ISR, PGRAPH ISR/handler, D3D DPC, DSOUND DSP post, AC'97 reset, D3D device pointer, XInput entry points). Find
   them with `tools/sigmatch.py` (capstone; masks 4-byte imm/disp and relative branches) against a port where they are
   known; confirm with two references. When the XDK differs, match by prologue pattern and disassemble side by side
   (capstone). XDK builds seen so far: 5028, 5558, 5659, 5849 (several titles share 5849 and the
   same glue matches by signature).
4. **Lift and link** (`engine/tools/regen.sh`; `LIFT_ONLY=1` to only lift; the repo's `.venv/bin` first in `PATH` for
   capstone). Lift takes about 1 minute.
5. **Seed missing functions** until the logs and the stub audit are clean (section 3).
6. **Boot blockers one at a time**, then renderer gaps (section 6), then input (section 7), then play tests.

How it went in finished ports (calibration):
- **NFS Underground:** the Apple host + Metal delta of the NFSU2 upstream applied straight onto the NFSU1 upstream (same
  backend interface); the lift took 82 s (12,899 functions, 52 C files) and the first build booted and raced at 60 fps.
  Everything in the other game's hook file and `main.c` that writes its addresses (frame clock, draw distance, LOD, HUD)
  needed new reverse engineering.
- **HP1 Sorcerer's Stone:** lift 59 s, linked first try after two weak no-op definitions; then about twenty bring-up bugs,
  each a black screen or a hang, in a public-recomp-guided order. XDK glue matched by masked signatures from two ports.
- **Chamber of Secrets:** seven play tests to release; each found about one class (80-bit float lift, border colour,
  empty stub on a shared exit).
- **PAL references for an NTSC disc:** in HP1 the library sections after `.text` were NTSC = PAL + 0x20 and `.text`
  functions shifted by -0x5E0 to +0x8E0: map with the reference's rules or by matching bytes.

## 3. Missing and broken functions: seeds and stubs (the most common bug class)

The static pass misses functions that follow a jump table, follow data or padding, are reached only through a data table
or a DPC object, or are tail-jump targets. A missed function shows up in one of two ways:

- **`[ICALL] Failed to resolve VA 0x...`** in the log (an indirect call into code the dispatch table lacks). Grep every
  run's log for it and seed each address in `games/<id>/seed_functions.json`.
- **An empty stub in `gen/recomp_stubs_unresolved.c`** (a direct call or jump target the lifter didn't lift). These are
  silent and far worse: a stub on a shared function exit (`pop esi; pop ebp; pop edi; ret`) returns with esp 12 bytes
  short and wrong registers, and the caller crashes or freezes much later (a door crash in Chamber of Secrets). A stub on
  a real function makes a feature silently do nothing (its save scrolls).

**Audit after every lift:** `tools/stubcheck.py` classes each stub as BOUNDARY / code / mid-insn / data; `relift.sh`
fails while a stub sits on real code. The first audit round (2026-11-24) added 47, 38, 79 and 272 seeds in the four ports of that time (Chamber of Secrets, HP1,
NFSU1, NFSU2).

**Do NOT seed every BOUNDARY stub.** A BOUNDARY stub is often a jump into the *interior* of a function (a loop head after
a `lea esp,[esp]` pad, a shared exit). Seeding it splits that function; the first half's jumps into the second half
become new stubs, and a stub standing in for `ret N` code returns with esp wrong. In Goblet of Fire, 118 of 123 audit
seeds split a body; one left esp 16 bytes off and a saved register became an event-handler pointer `0xFFFFFFFD`. The
fixes (all in the shared engine):
- `engine/xboxrecomp/tools/disasm/functions.py` `_pass_cond_branch_orphans`: a **jcc** into another function's body
  becomes an alias entry, as the tail-jump pass already did for jmp (test `tools/disasm/test_cond_branch_alias.py`).
- `tools/disasm/disasm.py`: a trusted (observed) seed whose address an earlier pass had already decoded was rejected as
  "mid-instruction" (`decode_at` answers 0 there).
- `tools/stubcheck.py` counts "ret N" stubs and classes jumps from an alias back into its own function as "alias".
- **Do not mass-delete old seeds.** An audit of three older ports found 52, 38 and 28 body-splitting seeds, yet a relift
  without them raised real-code stubs (2 to 12, 0 to 16, 1 to 9: the splits stood in for missing alias handling). Drop a seed only when the relift
  shows its stub is not real code. New seeds should be starts only.
- **A seed inside a function's body truncates its switches.** The lifter ends a jump table at the first arm outside the
  current function, so a split that leaves any arm in the other piece drops every arm after it to an indirect tail
  jump. HP1 (0.1.6): seeds at `0x41D48`, `0x41D5A`, `0x41DD3` left 11 of 27 arms; arm `0x42082` crashed the game after a
  cutscene as `[ICALL] Failed to resolve VA`. If an ICALL target sits right after a `ret` inside a function and is listed
  in a jump table (search the XBE for its dword), it is a switch arm: remove the seed that split the owner, do not seed
  the arm. A stub left behind only by a dead alias copy (no caller, only in the dispatch table) goes into
  `stub_not_code.json` with that reason.
- Seed only real function **starts**: after `int3`/`nop` padding, after `ret`/`ret N`, data-referenced or
  immediate-referenced (`immscan.py`), or observed at runtime (`tools/seed_icalls.sh`).
- Beware false function starts on switch-table data that decodes as `mov edi, edi`.

More rules:
- **`stubcheck.py` must cover the right ranges.** A hard-coded `.text` end silently skipped code in another port. It must
  cover `.text` **plus the XDK code sections** (D3D, D3DX, XGRPH, DSOUND, XPP) and treat bytes past a section's raw size
  as data. Check the range in every port's copy.
- **A seed must be an instruction start** (or a data-referenced function start). A seed in the middle of an instruction
  (found once by an int3-gap scan, inside a `push imm32`) cuts a function in two and breaks its jump tables.
- Useful scans: 16-aligned starts after `int3`/`nop` padding or after `ret`/`jmp` with real prologues; every
  `.data`/`.rdata` dword that points into `.text` at an unknown, prologue-like start.
- **Functions referenced only by an immediate** (`mov eax, imm32; mov [table], eax` in static initializers, `push imm32`
  callbacks) are invisible to both the call graph and the data-pointer scan. They show up as silent `[ICALL] Failed to
  resolve VA` loops when their state runs (Prisoner of Azkaban: a search loop never ended, 2,464 misses, 8 such
  functions). Run `tools/immscan.py <repo>` on every new lift and check each hit with `seedcheck.py` before seeding.
  Remaining hits can be data (int3 runs inside immediates, strings, SEH labels).
- Final audit: dispatch count == `functions.json`; no table jump left except data function tables.
- When a public recomp of the same game exists, compare its seed and function lists first (`icall_seeds.json`,
  `ntsc_functions.json`), mapping PAL and NTSC addresses when needed.
- Tools: `tools/seedcheck.py` (prev byte, enclosing function, first instructions), `tools/seed_icalls.sh`,
  `tools/relift.sh`, `tools/stubcheck.py`, `tools/switchaudit.py`, `tools/sigmatch.py`, `tools/immscan.py`.
- Some lifted functions branch on their caller's flags. The shared lifter hands the flags over; Chamber of Secrets 0.1.x
  patched them after the lift with a script (`patch_gen.py`, not in the shared tools).

## 4. Lifter bugs found so far (check every new title for the same class)

- **x87 m80 (tbyte) `fld`/`fstp`** were lifted as 4-byte floats / no-ops. `asin(±1)` loaded π/2 as about 0 (the player
  turned 90 degrees on straight stick input). Fixed with `recomp_ld_f80` / `recomp_st_f80`. **Grep generated code for
every memory operand size each x87 op gets:** an unhandled size falls through silently.
- **`lahf` after x87 compares** stayed a comment (AH stale): `fucompi; lahf; test ah,0x44; jp` decided "draw or black".
  x87 compares now set ZF/PF/CF (unordered) and SF = 0.
- **Kernel import scan** read code bytes before the thunk table as imports (ordinals around 10^9). Accept only ordinals
  below 512.
- Games set the x87 control word to `0x23F` (precision control bits 8-9 = 10b = 53-bit double precision, exceptions
  masked, round to nearest). Observed: values like a normalised stick land on exactly ±1, which exposes edge cases.
- **xmm `pxor`/`pand`/`pandn`/`por` were a comment, so they did nothing** (fixed 2026-12-22 in the HP1 tree, with all SSE
  compare predicates, `ldmxcsr`/`stmxcsr`, four-lane `sqrtps`/`rsqrtps`/`rcpps` and the SSE2 word forms). Flush-to-zero is a
  per-game option (`SSE_FZ=1` in `lift.env`). The fix changes the lift of FlatOut 1 and 2 and NFSU2. The shared lifter has it; FlatOut 0.1.2
  and NFSU2 0.2.3 predate it.
- **Switch tables were cut at 256 entries**; now read as far as the title's range check allows.
- Not yet ported from a public Windows recomp: `RECOMP_FP_PC` precision control.

**Differential testing** (`tools/difftest.py`, `HPCOS_DIFF_DIR` / `HPCOS_DIFF_AT`, names from Chamber of Secrets): dump
registers, x87 and guest memory before and after one lifted call, run the original x86 in Unicorn from the "pre" dump
and compare with the lifted "post". It found the m80 bug in one run. Use it before reading lifted code by hand.

- **Flag join (xboxrecomp-derived lifter, `translator.py` `_merge_flag_states` / `_make_condition`; found 2026-12-16/17).**
  When the paths into one conditional jump set the flags with different instructions or widths (`cmp cl, 5` and
  `cmp edi, eax`; `sub` and `cmp`; `test` and `cmp`; `inc` and `add`), the lifter emitted the branch on a `_flags`
  variable that nothing assigns. The branch was never taken. NFSU2: part categories (Spinners, Split Hoods;
  `sub_00146150`) were unlocked, and `sub_001CB460` never skipped a streamed section. Fix: a join of compares of different
  widths keeps a width-free marker; any other join gets per-path flag values written at the end of each path; anything
  still unresolved is a loud lift-time warning (`WARNING flag join: ...`). Runtime test: lifted joins compiled against the
  runtime header and checked against a model of the x86 flags (27 setter and condition cases, 324 register sets each).
  41 functions changed (10 + 31). **Check the lift of every Xbox port for this fallback** (grep the lifted C for
  `_flags` used as a condition, and read the lifter's warning count). NFS Underground (Xbox), relifted 2026-12-17: 3 of
  13,016 functions change (no warning left); none of them runs on its Quick Race and garage routes, and its races are
  identical step for step, so the number of joins a title has says nothing about their effect: probe each changed join
  at run time before judging it. Race replays recorded before the fix may not replay the same race afterwards, because
  the game now follows its own code.
- **Zero-flag join re-reads the register (same lifter, `_make_condition` `__zf_from_dest`; found 2026-12-18).** A join
  of different result-setters on one register (`and ecx, 7` / `inc ecx`) answered `je`/`jne` from the register at the
  branch, not from the result saved at the setter (`_fa`). A load into the register between them decided the branch.
  FlatOut 2's bit reader `0x1C6414` lost a byte of each 16-bit value and stunts hung. Fix: read `_fa`; test
  `test_flag_join_dest_reload.py`. Races of both FlatOut games unchanged by the relift. **NFS Underground / Underground 2
  (Xbox) share this lifter: not relifted with this fix yet (open).**
- **x87:** `fprem`/`fprem1` must write C2/C0/C3/C1 (CRT `fmod` loop); `fxtract` was dropped; `fscale` cast NaN to int.
  Fixed with tests 2026-12-18 in the FlatOut repo; same open item for the NFS Xbox ports.
- **Joins with a dead path or an x87 path:** a block nothing enters (padding after an unconditional `jmp`) was counted as a
  path into the next block, so its unknown flags sent the branch to the never-set `_flags` fallback (never taken); and
  an `fcomi`/`fucomi`/`sahf` path could not hand CF/ZF/PF to a join whose other paths were `comiss`. FlatOut 2 had one
  of each in game code (`0x15FE94`, `0x1BD60`). Fixed 2026-12-18 with tests. After a relift, sort the remaining
  `WARNING flag join` lines by section: those left in D3DX/.rdata data decoded as code (no callers) do not matter.
- **KPCR fields are per-thread state, not memory:** `fs:[0x24]` (Irql) and `fs:[0x58]` (KPRCB.DpcRoutineActive) were
  lifted as plain memory. The DirectSound lock reads the IRQL to decide whether to raise; reading 0 inside an interrupt
  routine it dropped the routine's level to 2 and "lowered" it back (`[IRQLBUG] KfLowerIrql(16) while at 2`, every run
  of both FlatOut games). Lift them to the runtime's per-thread values (2026-12-18). `fs:[0x20]` (PRCB) and `fs:[0x28]`
  (current thread) are still shared stand-ins (open). **NFS Xbox ports: same lifter, not relifted (open).**

- **Instruction semantics found by a code audit (HP1 and Chamber of Secrets, 2026-12-20/21; fixed with unit tests).** The
  class is "the lift is right for the common operand, wrong for the rare one". Check a new title's lift for each:
  - `div`/`idiv`: read the divisor **once, before** EAX is written (`div eax`, `idiv edx`, or a divisor addressed through
    EAX/EDX was wrong); the 8- and 16-bit forms divide AX or DX:AX, not 32 bits; a zero divisor or a quotient that does not
    fit is a #DE on the console. The lift cannot raise it, so it calls a logged fault routine (per site, at hits 1, 10,
    100, ...) and goes on with quotient 0 and the dividend's low part as remainder, without undefined C. The `idiv`
    dividend must not shift a negative `int`.
  - **Shift and rotate counts** are masked to 5 bits (a C shift by 32 or more is undefined); a count that masks to 0
    leaves the value **and the flags** alone (a register count needs a run-time guard, an immediate one is a no-op and no
    flag setter). `rol`/`ror` give CF. 16-bit `shld`/`shrd` take a count of 16. Narrow `shl` and `imul r, r/m` multiply
    unsigned, so no signed overflow is left to rely on `-fwrapv`.
  - One-operand `mul`/`imul` at 8 and 16 bits write AX or DX:AX, not EDX:EAX; every width sets CF = OF ("the product
    does not fit"). Compute the carry/overflow flags only at sites whose flags some path reads (follow fall-through and jump
    targets until a reader or a new setter; `inc`/`dec` keep CF).
  - `movsx r32, bp` and `movsx r32, sp` sign-extend the 16-bit register (they were zero-extended).
  - Test method: compile sweeps of the lifted C under UBSan **without** `-fwrapv`, per operand width and edge value; the
    first versions of these tests failed 9 of 11 and 59 subtests. Not done (open): PF and the one-bit OF of shifts and
    rotates, CF of `shld`/`shrd`, narrow `xadd`/`cmpxchg`, x87 precision control, SSE rounding. HP1 reaches few of these
    sites (209 divides, none with divisor EAX/EDX; 35 `imul`, all in data decoded as code), so most fixes changed no
    replay. Details: [audit, CPU rows](../audits/xbox-engine-2026-12/cpu.md).

## 5. Kernel / XAPI pitfalls

- **Per-thread KTHREAD and thread ids:** XAPI keys per-thread tables by `GetCurrentThreadId()` (`fs:[0x28]` → KTHREAD +
  0x12C). Each thread needs its own KTHREAD copy with its own id (main 0x100).
- **I/O completes instantly here** but takes milliseconds on the DVD. Guest code that is racy only in theory becomes
  racy in practice: a file cache worker reaped a request before the main thread hooked its callback, and loader callbacks
  set "state" before storing "data". Fix by restoring the console's ordering (hold the worker while a request is being
  set up; rewrite callbacks store-first), not by more locking. **"State flag then data" in guest code is a race on this
  runtime.**
- **NtSetEvent** lets a woken waiter take the guest lock first (`gil_wake_handoff`, the console's pre-emption).
- **Handles:** held during reads, writes and waits; close once; a read on a handle closed within 2 s returns
  END_OF_FILE (a skipped movie's reader thread otherwise shows "disc is dirty").
- **Timers:** signal inside the lock, before the DPC (a lost wake-up otherwise).
- **`NtSetTimerEx` was an empty stub** in the vendored kernel, and the compat `SetWaitableTimer` ignored the period. A
  100 Hz tick thread (XAPI waitable timer, re-armed -10 ms after each wake) never ticked: the movie clock stood still,
  every logo movie waited for a timeout, and the title came after about 60 s. Fixed in `kernel_bridge.c` and
  `win32_compat.c` (periodic timers, `NtCreateTimer`'s NotificationTimer/SynchronizationTimer type). Turning a kernel
  feature on runs code that never ran: expect missed seeds next.
- **A skipped unresolved ICALL can unbalance the stack:** `recomp_icall_skip_esp` only knows `add esp, N` at the return
  address; a caller that pops its arguments later (`pop ecx; pop ecx`) is left with esp 8 high, and a saved register one
  or two frames up is wrong. Treat an `[ICALL] Failed` just before a crash as the lead.
- **No screenshots with the display asleep:** `CAMetalLayer nextDrawable` returns nil, so `present()` returned before the
  overlay's shot. `present()` composes into an offscreen texture when `NFSU2_OVERLAY_SHOT` is set.
- **First frames in the top-left when going full screen:** `present()` read `drawableSize` before `nextDrawable`, and SDL
  resizes the layer on the main thread meanwhile. Lay the frame out in the drawable texture's own size (only visible on a
  real display).
- **Movies that freeze and jump:** the renderer's texture hash samples 256 dwords; a CPU-written linear texture (a VP6
  frame, 512x512) changed between the samples for up to a second in dark scenes. Hash linear textures in full. Check
  with screenshots every 0.2 s against the movie decoded by ffmpeg, not by eye.
- **"Stuck at 30 fps" can be the GPU:** log flips a second (a per-game `*_FLIP_LOG=1` switch) with the player's settings
  before looking for a frame cap. One title flipped 60/s at 3x and 43/s at 4x + Ambient Occlusion on an M1 Max; uneven
  60/30 pacing felt like 30 fps and input lag.
- **Physical addresses:** `MmGetPhysicalAddress` returns heap VAs unchanged; a device that takes physical addresses (APU,
  GPU) must not read the contiguous arena at that number. The GPU had the rule (`dma_resolve`); the APU needed it too
  (heap addresses tagged with bit 26 for DSOUND callers). **Every device that takes physical addresses needs it.**
- **Stereo downmix of the APU's mix bins** (XDK DirectSound DSP code; the GP executive and the stereo EP overlay
  matched in FlatOut's XBE, 2026-12-19): FL/FR at 1.0, C at -3 dB to both sides, **LFE dropped**, back L/R folded at
  -3 dB, **bin 10 (I3DL2 send) never dry**, 3D bins 6..9 through the crosstalk canceller (unity direct path, opposite
  channel filtered and subtracted; about 0.565 for a sound the same on both sides) and their back pair at -3 dB. A
  stand-in that runs no DSP program needs these gains; per-voice routes and bin levels: `RECOMP_APU_BIN_STATS=1`.
- **A dashboard-launch refusal is safe only if the title does not tear down first** (NFSU2, 2026-12-19): NFSU2 stops
  its worker threads and frees its buffers before asking for the dashboard; refused, it made wild indirect calls.
  Look for thread ends and frees before `HalReturnToFirmware` and keep a per-game switch
  (`RECOMP_DASHBOARD_LAUNCH=exit`). Mark a refused launch page type 0xFFFFFFFF ("no launch data"): XGetLaunchInfo
  reads a zeroed page as a title launch.
- **Function starts after the padding rules:** `ret; mov edi,edi` before a switch table was decoded as a function
  (about 100 in NFSU2); after dropping such starts, search the XBE's data for each removed address: CRT math
  descriptors (sinh/cosh/tanh) point at code after an unaligned int3.
- **Compare pictures only from runs made alone on the Mac:** reflections and light glows followed host load (up to
  0.37 % of pixels) in races whose step logs were identical (NFSU2).
- **Busy-wait stopwatches:** games hold some screens a minimum time on a TSC stopwatch (storage checks of 500/750 ms).
  The emulated TSC runs at the console rate, so the console pauses too: not a bug (can be offered as a tweak).
- **Offline by design, and a dashboard hand-off is not a quit** (FlatOut 2, 2026-12-19): the console must look
  unplugged (`PhyGetLinkState` = 0; reporting a link sent FlatOut's XNet into DHCP over a NIC that is not there). Xbox
  Live menus still reach the title's sign-in screen, and "create a new account, return to the Dashboard?" YES calls
  XLaunchNewImage -> XWriteTitleInfoAndReboot -> `HalReturnToFirmware(2)` with launch page type 1 (dashboard) and a
  reason (7 there). A runtime that ends the process on every `HalReturnToFirmware` closes the app: the player sees a
  crash. Read the launch page: type 1 with reason 0 (main menu) or 1 (error) is a quit; any other reason asks for a
  dashboard page that does not exist here, so return to the title with `STATUS_UNSUCCESSFUL` (XWriteTitleInfoAndReboot
  passes `RtlNtStatusToDosError` of it back up; map it to ERROR_GEN_FAILURE in the guest table) and blank the page
  (XGetLaunchInfo hands back a page whose title id is the running title's). FlatOut first asks for the disc's
  `dashupdate.xbe` with the same type and reason. Check every title: Xbox Live > sign in > New Account > YES, System
  Link, and any "network settings" offer.
- **XInput:** some titles never call XInputOpen on the emulated USB pad; replace XInitDevices / XInputOpen / Close /
  GetCapabilities / GetState / SetState with a direct design fed from `usb_gamepad_report`. SetState completes at once.

- **Switch arms lost when a function is cut before its jump table (found 2026-12-19, Chamber of Secrets on the kit
  lifter).** The function list ended a dispatcher early in three ways: a gap-prologue start right after an arm's `ret`,
  a seed placed on a shared epilogue, or an end at the first `ret` when a 2-entry table was too short to measure. The
  table reader then stopped at the first arm outside the range; with slot 0 outside, no switch was emitted at all (a
  plain indirect tail). Seeding the arms only hides it (they jump back into the middle of the dispatcher). Fix in the
  translator (`discover_switch_extents`): decode the code reachable from the table's arms up to the table, bounded by
  the dispatch's own `cmp`/`ja` (and byte map), and lift it in one body; an arm that is an entry of its own (seeded,
  hooked, another function's start) is not inlined, so a manual replacement still applies; a reached `nop` at the old
  end is code, not padding; a nested switch inside an arm gets its labels wherever its table is. **Check every lift:
  `tools/switchaudit.py` must show no SHORT switch outside alias copies** (an arm with its own body reached through
  dispatch shows as SHORT; read each one).
- **False entries from data words (same date).** The data-table pass made a function entry for every data word that
  equals an instruction boundary. `0x000C0001` is a common constant; `0xC0001` was the `je` right after a `test eax,
  eax`, so the lifted "function" began with a branch on a flag nothing set (`_flags`, always 0): a null check lost. An
  older port patched the generated C by hand after every lift. Fix: no alias entry where nothing reaches the address
  (no branch, call or immediate), its code reads a flag before setting one, and the code running straight into it
  sets flags. **Check:** count every `if (_flags` in the lifted C, not only at function openings (Chamber of
  Secrets, 2026-12-20: 0 openings, but about 145 conditions inside bodies, found by an independent audit; the lifter
  printed no warning for them). Each one is a branch that never goes the other way.
- **Where never-set flag reads come from, and the fix (kit lifter, 2026-12-20).** Of Chamber of Secrets' 148:
  131 were in blocks no path from the entry reaches (a body that runs past its last `ret` into the next function; the
  owner's body lifts that code): such blocks are no longer lifted. 6 were alias entries kept only because an
  immediate equalled their address (an NV2A method word, a bitmask). 2 were MSVC CRT x87 helpers whose entry `je`
  reads the ZF of the call before it, and 1 the pow helper's `je` after a call: flags now cross a call through
  per-thread slots tagged with the stack pointer, **only** when the callee sets every flag exactly on every path to
  its `ret`s (cmp/test/logic/32-bit add-sub; not neg, shifts by 0, SSE/x87 compares, sahf/popf, inc/dec carry);
  anything else keeps the old lift and warns. 1 was `jg` after `sbb` (adc/sbb had no OF). Found on the way: 8/16-bit
  add/sub/adc carry read the sign-extended source (`adc ax,-1` carried at bit 32). The rest (23) are alias entries
  kept on purpose (a mov/push immediate or a data word may be a pointer); each warns and logs if it ever runs.
  A flag-reading alias rule lives in the disassembler: a lift-only regen does not apply it.
  Codex needed ten review rounds on this change; each round found a real edge case. Cap the scope: what is not
  certain keeps the old behaviour with a warning.
- **Review a lifter change with a second model.** The first version of both fixes above passed the game's audits and a
  smoke run; an independent review constructed five inputs that broke it (an extra data word read as an arm, a nested
  table in `.rdata`, a reached `nop`, a real pointer-only callee starting with `adc` after the caller's `clc`, an arm
  with a hook). All five were real; two occurred in real lifts. Write one failing test per case before fixing.

- **DPCs, OHCI and stutter (HP1 Xbox, 2026-12-20; Chamber of Secrets took the same code 2026-12-21).** A title that sends a
  rumble report and waits for it to complete, several times a frame, turned each wait into one or two frames (130-200 ms
  frames every two or three frames while a rumble played). Causes: (1) the completion DPC queued by the USB ISR ran at the
  timer thread's next pass, up to a vblank later; on the console a DPC runs as soon as the processor drops below
  DISPATCH_LEVEL, so after the ISR returns, wake the thread that runs DPCs (not from `KeInsertQueueDpc`: the ISR is still
  running then); (2) the OHCI thread polled on its own 4 ms tick: make a pass at once when the driver sets
  ControlListFilled/BulkListFilled or acknowledges a done list, and retry an interrupt held back by the guest's IRQL after
  1 ms; keep the frame clock, the periodic list (pad reports) and every count per tick, and owe the periodic list per
  tick so control traffic cannot starve the pad reports. (3) A hand-off that spins until a woken waiter leaves its wait
  must watch a count that moves even when the waiter is back at once (the event's satisfied-wait count), not the number
  of waiters. (4) Do not toggle `pthread_setcancelstate` on every kernel call (a system call on macOS, 14.6% of the game
  thread). Numbers: [HP1 Xbox](../games/hp1-sorcerers-stone-xbox.md).
  (5) One `__thread` variable per guest register made `_tlv_get_addr` the top frame of the game thread in level loads
  (47% of busy samples, about 8 lookups per lifted function). Fixed 2026-12-21 in HP1: all guest registers in one
  per-thread struct (`recomp_cpu.h`, `g_recomp_cpu`), the old names are macros for its fields, so a lifted function does
  one thread-local lookup. `-ftls-model=initial-exec`/`local-exec` change nothing on macOS. Effect: lookups in the binary
  43,226 -> 8,051, game thread 10.0 -> 8.4% of a core, the boot's 600 ms frame gone; level starts still 2-3 frames of
  about 130 ms (file reads, kernel calls, the runtime's own thread-locals). Full replay identical. A game file that
  declares `extern RECOMP_TLS ... g_*` no longer compiles; a fresh lift is needed.
- **KeTickCount is written forward only.** Two writers (the tick thread and the ack pass) each stored a sampled host
  tick, and a preempted one moved the guest clock back. Publish with "newer only". A never-written slot (0) must accept
  the **first** sample whatever the host clock says: judged against the zero, a host millisecond clock past 2^31 looked
  "behind" and refused every tick (HP1: past 24.8 days up), and in the last minute before the 32-bit wrap (49.7 days) the
  guest clock stayed 0 until the wrap (Chamber of Secrets). Refuse only samples up to a minute behind. Unit test
  `test_kernel_parts`.

## 6. Renderer (NV2A on Metal)

The NFS titles draw with vertex programs and almost no fixed-function state; the Harry Potter titles used much more.
Check these for any new title (a one-time `[metal]` log line reports border addressing, W-buffer depth and fog use):

- **Fixed-function lighting** (CPU `lit_color` per vertex, `RECOMP_FF_LIGHT=0` off), including **emission from the vertex
  colour** for pre-lit rooms (`SET_COLOR_MATERIAL`).
- **Texgen** (eye/object-linear) and the **texture matrix** in the fixed-function vertex shader; projective lookups with
  q <= 0 must sample outside the texture (else mirrored shadow wedges behind the projector). Reflection, normal and
  sphere maps (0x8512, 0x8511, 0x2402) are generated too (`RECOMP_MTL_TEXGEN_MAPS=0` off).
- **Texture border colour:** Metal samplers have only black/white borders. One title's shadow map uses grey `0x808080`.
  Fix: clamp-to-edge sampler, and the fragment shader returns `SET_TEXTURE_BORDER_COLOR` outside [0,1] (`nv2a_samp()`).
- **W-buffer:** `SET_CONTROL0` bit 16 (Z_PERSPECTIVE) means depth is w. Storing z/w makes distant decals z-fight, and
  post effects reading depth must treat it as linear. Check `control0` in the first draw logs (`0x0011xxxx`).
- **Fog unit** (xemu's formula). Linear fog with params 1, 1 (factor = coordinate) is already right; other titles need
  the full unit.
- **Viewport constants:** `SET_VIEWPORT_SCALE` / `OFFSET` also load transform constants 58/59. XDK 5028 sets them only
  through those methods (newer XDKs also write the constants). **Check that a mirror actually runs: log it.**
- **No-alpha formats** sampled from render targets read alpha 1; 16-bit clear colours are packed (R5G6B5).
- **Surfaces:** a narrower UI clip must reuse the frame's surface, not create a new cleared one (black menus); surfaces
  at reused addresses whose guest bytes changed are stale.
- **Feedback copies:** make no copy for a stage the combiners never read (`nv2a_psh_reads_tex`): one title went from 24
  to 60 fps.
- **Movies through the video overlay (PVIDEO):** older titles play XMV through `UpdateOverlay` / `EnableOverlay`; draw
  them as a movie layer at present. XDK 5028 (Chamber of Secrets) writes the same register block as later XDKs
  (verified with `RECOMP_PVIDEO_TRACE=1`: BUFFER 1, YUY2 `FORMAT 0001xxxx`, two surfaces taking turns). **The title does
  not flip while a movie plays:** frame dumps taken at flips keep showing the last 3D frame and the frame counter stands
  still, so a working movie looked missing. Dumps now compose the overlay (`<stem><frame>_ov<n>.bmp`), and the log says
  `video overlay: showing WxH` when a movie starts.
- **XMV movie clock:** pictures are due by D3D's vblank count, sound by `rdtsc`, and our vblank drops late ticks, so
  after a slowdown a movie stays in slow motion. Wrap `GetDisplayFieldStatus` with `games/common/movie_clock.h`.
- **InsertCallback (XDK 5028):** callback and argument go through two clear-value registers that PGRAPH latches; hold
  them until the trap is taken (without it: a crash in about 1 of 6 boots under load, the pair overwritten by a later Z
  clear before the deferred DPC read it).
- **Compile shaders with MSL 3.0** (`MTLCompileOptions.languageVersion`; `RECOMP_MTL_LANG=<major>.<minor>` overrides, `0`
  = OS default). The OS default (4.1 on macOS 27) makes each fragment shader compile in about 540 ms against about 43 ms
  at 3.0, because of the texture `sample()` templates. The on-disk program/pipeline cache already removes the stalls on
  later runs. Check that the log says `shader language 3.0`.
- **NV2A executor, immediate mode** (`kernel/nv2a_pb_exec.c`): (a) inline and `SET_VERTEX` batches must be transformed
  in fixed-function mode (they were drawn as pixel coordinates); (b) `SET_VERTEX_DATA4F` slot 3 sets the diffuse colour;
  (c) keep 1-vertex point and 2-vertex line batches. Symptoms without it: projected shadows on walls and ceilings,
  missing lock-on ring, light-shaft quads as vertical smears. `RECOMP_INLINE_FF=0` restores the old rule.
- **Depth: clamp per pixel, never per vertex.** The old `clamp(z, 0, w)` in the vertex shader tilted every triangle with
  a vertex in front of the near plane (near is 10 units in one title: clip z reaches -1.7e8), so coplanar decals vanished
  behind the floor **along a straight triangle edge**, flickering with the camera's sway. Pass z unclamped; Metal's
  `MTLDepthClipModeClamp` clamps per pixel (`RECOMP_MTL_ZCLAMP_PIXEL=0` old, `=0ab` alternates every 2 s for A/B). With
  it: **near-plane pixel cull** when `SET_ZMIN_MAX_CONTROL` says CULL: pixels outside the clip range are dropped as on the
  NV2A (a mesh around the camera was drawn as a flat screen-filling surface; `RECOMP_MTL_ZCULL=0`; skipped for W-buffer
  draws).
- **Small NV2A semantics** (from an xemu audit, each with a switch): stencil op 0 is ZERO, not KEEP
  (`RECOMP_MTL_STENCIL_ZERO=0`); the alpha test compares `round(a*255)` (`RECOMP_ATEST_ROUND=0`); fixed-function
  lighting must **not** flip normals that face away from the eye (a hack inherited from an upstream; `RECOMP_FF_FLIP_NORMALS=1`
  brings it back).
- **Texture change detection:** P8 textures (1 byte a texel) must hash every byte: the sampled hash counted 4 bytes a
  texel and missed a subtitle rewritten in place on a text canvas. **Polygon offset slope** scales with render target px /
  game px (`RECOMP_MTL_ZSLOPE=0`).
- **Still different from the NV2A** (known gaps): no per-light specular in fixed-function lighting (V1 is a constant), LOD
  bias / min-LOD / nearest-mip filters dropped, depth written with the depth test off, alpha kill / colour key, spot
  cones, several unused texture formats. The combiners match xemu for everything the ported games use. For a new title,
  repeat the audit's method: measure which states it uses (draw logs, pipeline cache), then compare only those against
  xemu's source.
- **Ambient occlusion units:** the AO pass assumes near 0.5 / far 10000 (NFS). A title with near 10 / far about 10010
  (about 62 units a metre) needs `NFSU2_AO_NEAR` / `NFSU2_AO_FAR` per game; correct units darken the picture, so it is a
  taste call. In NFSU2 the pass shaded long flat road in hard bands (owner play test 2026-12-17) and was removed from the
  menu; NFS Underground showed the same bands in its AO view (under an overpass, along the road) and lost the choice
  too (2026-12-17). Treat screen-space AO as a risk on racing games with long grazing surfaces.
- Post effects keyed on "3D scene" draw counts need per-game thresholds (`NFSU2_POST_MIN_DRAWS`).
- **Render targets outlive their memory:** the renderer keeps targets by guest address. When the title frees a target
  and loads a texture there, the old target stands in for the texture (FlatOut 2: after a stunt the menu's backdrop and
  video showed the stunt's white-cleared targets). Drawing never reaches guest memory here, so a change in the bytes
  under a target means it was reused: drop it (once a frame, 2026-12-18). `RECOMP_MTL_PROBE=1` logs such writes.

- **Texture shader modes (HP1 Xbox lake, 2026-12-21; verified by replay and unit tests, not on the other ports).**
  PROJECT3D (mode 2) divides (s, t, r) by q, like PROJECT2D divides (s, t); sampling it at (s, t) without the divide put
  the lookups many tiles wide as q grows with distance: grey noise from the air, grey streaks at a low angle (a lake drawn
  with three PROJECT3D stages and a projective texture matrix). The renderer had a test that said "PROJECT3D ignores q";
  it was wrong. BUMPENVMAP and BUMPENVMAP_LUMINANCE: stage t samples at (s, t) + M (du, dv), with (du, dv) the source
  stage's blue and green, an unsigned source read as two's complement, and the matrix words in the order **m00, m01, m11,
  m10**; luminance = red x scale + offset clamped to [0, 1], on rgb. **Signed texture channels** follow
  `SET_TEXTURE_FILTER` bits 28-31 (A, R, G, B), not the format byte: upload as RGBA16Float (not DXT, not above 2048x1024,
  not render targets). A bump pass alone changed the lake by a few pixels; the divide fixed it. Still open: volume
  textures (mode 2 on a 3D texture samples 2D), the dot-product and BRDF modes, signed render-target reads. Find which
  modes a title draws with before reading shader code: a dev log of every draw set-up with a bump or dot stage
  (`RECOMP_MTL_BUMP_LOG=1`), or a temporary counter of stage modes per draw (Chamber of Secrets drew only modes 0 and 1
  in the places tested).
- **A view cache can keep its textures alive.** The alpha-1 view of a render target read through a format without alpha
  was cached with a weak key on the source texture; the view retains its parent, so the key never cleared and up to 16
  stale textures stayed (about 78 MB each at 8x Resolution Scale; these figures are unverified, the port docs only say "leak"). Empty such a cache at each flip.

### Typical render sizes (for Resolution Scale)

Typical, not measured per game:
- Most games: 640×480 at 4:3 (NFS Underground, HP3 measured in the kit: 1x = 640×480).
- Some: 720×480 (480p), often anamorphic 16:9 when the dashboard's widescreen option is on; PAL 640×576 or 720×576.
- A few: 1280×720 (720p) or 1080i output.
- From 640×480: 3x fills a 1440p monitor, 5x a 4K TV ([worked example](../settings-overlay.md#resolution-scale-2026-12-17)).

Measure each game's own base at 1x and record it with its scale table in the game page
([games/README.md](../games/README.md#resolution-scale-table),
[settings-overlay.md](../settings-overlay.md#resolution-scale-2026-12-17)). These are starting guesses, not facts about
a game.

## 7. Input

- **LB = White, RB = Black** (as xemu does); keyboard Q = White, E = Black.
- **Stick range compensation:** a fixed 0.65 range made a 65 % push read as full (92 % of moving stick readings at full in
  one log, the walk band squeezed into a small part of the travel). Use a per-direction learned range (8 directions, min
  0.60; `stick_range_at` in `stick_deadzone.h`; `RECOMP_STICK_RANGE=<fraction>` fixes it, `1` turns it off). In the shared pad code; a game turns it on with
  `game_stick_range()` (`games/<id>/game.c`).
- Controller events latch presses until the next read, and a press is held for at least 2 game reads
  (`RECOMP_PAD_MIN_READS`): 17 ms taps were lost.
- Radial stick dead zone (`engine/xboxrecomp/src/input/stick_deadzone.h`, about 11 %, rescaled to keep full range) on the
  SDL controller read; scripted input bypasses it.
- **Only the event-pumping (main) thread may enumerate, open or close pads.** sdl2-compat rebuilds one unlocked global pad
  list; a game-thread rescan double-freed it when a pad went to sleep (SIGABRT seen only in a clean-install run).
  `xbox_input_rescan()` runs on the main thread; stress with `NFSU2_PAD_HOTPLUG_TEST=<ms>`.

- **A game chooses the learned stick range** (`int game_stick_range(void)` in `games/<id>/game.c`, required;
  `RECOMP_STICK_RANGE=0/1` overrides for A/B). Chamber of Secrets turns it on (its run needs the stick at the edge);
  HP1 and the racing games keep their input as it was.

## 8. Tools and switches

Engine names keep the `NFSU2_` / `RECOMP_` prefix in every port.

| Switch / tool | What |
|---|---|
| `tools/play_dev.sh` | dev build in a window, log in the terminal and `build/play/last.log`, own HOME in `build/play` |
| `tools/run_test.sh <name> <secs> <shots>` | own HOME + APFS game clone in `build/t/<name>`, overlay shots |
| `tools/smoke.sh` | 75 s boot, START presses, last frame not black |
| `RECOMP_PAD_SCRIPT` | scripted pad, `<ms>:<button>:<hold>`; sticks `lsl lsr lsu lsd rsl rsr rsu rsd` (they also drive title menus) |
| `RECOMP_PAD_PRESS=0x10,2500,200` | repeated press (smoke test) |
| `RECOMP_GL_DUMP=<prefix>,<n>` | frame dumps (`RECOMP_FB_DUMP` is black under Metal); sparse only, 11 to 20 MB each at 3-4x |
| `RECOMP_GL_DUMP_SURF=<va>,...` | dump render targets (shadow maps) |
| `RECOMP_DRAW_LOG=<frame>` | a frame's draws and clears: stages, address modes, texgen, lighting, border colour |
| `RECOMP_DRAW_TRACE=<first>,<n>` (+`_VERTS=1`) | one line per draw; "1-2 draws with vertices (0,0,0)" = the game drew nothing |
| `RECOMP_MTL_SKIP=a-b` | drop draws to bisect |
| `RECOMP_STAGE_TRACE`, `RECOMP_LIGHT_TRACE`, `RECOMP_TEX_DUMP`, `RECOMP_VS_DUMP`, `RECOMP_DL_CONST` | texture binds, light setup, decoded textures, generated MSL, a draw's constants |
| `RECOMP_WATCHDOG_SECS=<s>` | the main thread's guest stack mid-run (find the wait loop) |
| `RECOMP_EVT_TRACE` | every NtSetEvent / wait |
| `RECOMP_AUDIO_DUMP=<file>,<start>,<secs>`, `RECOMP_APU_VOICE_LOG` | exact output PCM; per-voice samples |
| `RECOMP_APU_BIN_STATS=1` | every 5 s the busy mix bins' RMS and the folded level; each voice's routes; voices past full scale |
| `RECOMP_PATH_STACK=<substring>` | call chain of a file open |
| `RECOMP_SPLIT_WHO` | return-address histogram of render-pass splits |
| `NFSU2_OVERLAY_SCRIPT`, `NFSU2_OVERLAY_SHOT` | drive the overlay, screenshot the drawable (works with the menu closed) |
| `NFSU2_PAD_HOTPLUG_TEST=<ms>` | virtual pad attached/detached that often |
| `RECOMP_BLIT_LOG=1`, `RECOMP_SUBCH_TRACE=<n>` | `[blit]` per 2D blit; the first n 2D-class methods |
| `RECOMP_WATCHDOG_KEEP=1`, `RECOMP_MTL_UPLOAD_CB=1`, `NFSU2_BLUR_OFF=1` | keep running after the watchdog; upload path test; motion-blur skip |
| F12 in the window | main thread's guest stack + next frame's draws as `[dl]` lines |
| wild-call log | prints the guest return address, registers and the last 16 indirect targets: names the culprit |
| `NFSU2_PAD_RECORD=<file>` / `NFSU2_PAD_REPLAY=<file>` | record the owner's pad inputs by race step while he plays once; replay them in a test to reach the reported spot. A replay counts only when its step log matches the owner's. A lifter fix that changes game logic invalidates older recordings |
| `NFSU2_FREEZE=<race step>` + `NFSU2_DEBUG_CTL=<file>` | freeze-and-tweak render debug (below) |

Which scripts exist varies by port; copy them from the nearest one.

**Freeze and tweak (2026-12-16).** With a replay, the game thread stops after a race step and the renderer re-runs the
last frame's methods on its own thread. A control file, read again whenever it changes, hides, isolates or picks draws
(`hide`, `only`, `pick`, `match` by stage program word), shows one combiner input instead of the result (`view=v0|v1|t0..t3|fog|a|white`),
forces blend, depth test, depth write or fog, sets a vertex constant, pokes guest memory, writes a shot and steps one
step. It finds a draw-level cause without a restart per try. Off unless its variables are set; players see no change.

## 9. Pitfalls (each cost a run)

- `RECOMP_FB_DUMP` is black under Metal (reads guest memory); use `RECOMP_GL_DUMP`.
- zsh doesn't word-split `$VAR` commands; `$t:a` in a script loop is a modifier (write `${t}`); `env -i` PATH lacks
  `/usr/sbin` (sysctl).
- Files written by some tools aren't executable (installer app "Permission denied"): `chmod +x`.
- Empty disc files collide by SHA-1 with empty `__init__.py` (no-game-code test).
- Lifted chunks have only about 250 functions each: thresholds in tests must be low.
- `git apply` aborts everything on a binary hunk without `--binary`.
- Pattern-renaming `NFSU2_` to another prefix hit CMake's `-DNFSU2_GEN_DIR`: only regen's and the installer's variables are
  per game; engine env vars keep `NFSU2_*`.
- A record patch containing Dear ImGui is 3.6 MB (publish check: 2 MB): leave vendored third-party code out of the record.
- SDL's app menu already has a dead Settings... item: take it over (`apple_menu.m`).
- Stale upstream clones kept for reference can hold older code: grep `engine/` only.
- Frame dumps fill the disk fast; a full disk makes later dumps black and truncated. Delete `build/t/*` and
  `build/cleaninst` after use.
- Running 6 instances in parallel is a good way to shake out races (and slows each one).

## Game clock and presentation (from NFS Underground, 2026-12-15)

**Step lock.** A title that makes its game step from the measured frame time (`dt`) follows the Mac: the physics differ
from run to run and with every hitch. The pattern: hook the step function's `dt`, give every step the console's own frame
time (the title's flip interval in NTSC vblanks of 1001/60000 s), keep the title's own arithmetic for ticks, and pace the
flips to the vblanks the steps owe (late: one vblank until caught up; more than 4 steps behind: give up and pause, never
burst). Zero the title's rounding carries before a race so every race starts in the same phase. In the title's race, also
route the few counter reads that feed game state (effect seeds, frame deltas) to a counter driven by the steps, as an
**allow-list** found by tracing; all other reads keep the real counter. A constant-`dt` variant (60 fps) can be offered
as a tweak that changes physics (NFSU: 1-3 %). Prove it with a fixed random seed, a step-indexed pad script and logs of
every car compared word by word, including a run with host stalls
([games/nfs-underground-xbox.md](../games/nfs-underground-xbox.md#game-clock-the-xbox-step-lock-2026-12-15)).

**Present pacing.** The flip reaches Metal just after the emulated vblank. Showing it at the first refresh after the GPU
finished makes a 30 fps picture alternate 3 and 5 refreshes on a 120 Hz panel, and a phase lock that measures its error
modulo 60 Hz never settles. Pattern: show each frame `lead` refreshes after its own vblank (start 2, grows by one when
frames came unevenly late, at most 4, shorter again after 90 frames ready a refresh early) with
`presentDrawable:atTime:`, and **snap the time to the panel's refresh grid**: a whole number of refreshes after the last
frame actually shown (`presentedTime`). A ProMotion panel shows a frame at its own next step after the requested time
(seen 0.6 ms early to 3.4 ms late), so a request off its grid comes out a refresh early or late by turns. Take the
refresh period from the screen's highest rate. Measure with `presentedTime` intervals, not with the time the frame was
handed over. Result on an M1 Pro 120 Hz: 30 fps intervals 4 refreshes in 5365 of 5366 frames (before: 3/4/5 mixed);
about 9 ms more delay. Not measured: a 60 Hz panel, an external display.

**USB done queue.** If the guest's USB driver uses a host-controller model (OHCI), keep the done queue as the real
controller does: completed descriptors are pushed to a held list, `HcDoneHead` survives the guest's WDH acknowledge, and
the list is published to the HCCA only while WDH is clear. The guest's write-1-to-clear of `HcInterruptStatus` and the
controller thread's sets race: use atomic set and clear. A short IN transfer without bufferRounding completes with DATA
UNDERRUN (9); the descriptor read during enumeration shows it once, which is normal. Run the interrupt service routine
under the guest lock and pin its thread as an interrupt thread.

**`RECOMP_PAD_SCRIPT` takes up to 1024 steps** (since 2026-12-22; a longer or malformed script is refused, older trees cut
it after 64 without a word). Check the log's "script with N step(s)" line against the steps you meant.

**xboxrecomp (sp00nz) pitfalls found on the Mac** (2026-12-15, in kept upstream code; check each port on this base):
- `RECOMP_EXT_VMA=1` (extended VMA) hangs the boot on POSIX: `host_free_run` loops while the host reports free memory,
  and the POSIX shim reports free memory with size 0, so it never advances. Leave that case to the fixed-address
  reservation, which fails safely if the range is taken.
- AC'97 plain mode unmapped the APU's 512 KB registers (meant for the Windows fault trap); the lifter's block copies then
  crashed on them. Skip the unmap in plain mode.

## 10. Release model

Installer kit, no game code in the DMG ([../release-and-installer.md](../release-and-installer.md)): the kit holds the
lifter, engine objects or sources and dependencies built for macOS 15; the player picks their disc image; the installer
checks it by section digest, lifts it, compiles with the Command Line Tools clang and assembles the app. Xbox-specific
notes:

- The check is a digest of `default.xbe` sections (`mac/xbe_check.py`), because dumps differ in media-patched bytes.
- The lift takes about a minute and the generated chunks are small (about 250 functions each), so the installer model
  fits well.
- The audio relink of the xemu APU (LGPL) happens on the player's Mac; keep the object files and link list in the kit.
- `tests/dmg_no_game_code.sh` proves the DMG has no game code. Keep its thresholds low (small chunks) and mind the
  empty-file SHA-1 collision above.
