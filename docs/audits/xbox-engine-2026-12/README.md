# Xbox engine audit (2026-12-21)

What the shared Xbox engine implements, how each part is tested, and what was never checked against documentation.
It is a work list: an agent takes one row, researches it, writes the tests, fixes it, verifies it, and marks the row.
When an area is done in the reference engine, it is backported to every Xbox port
([§7](#7-backport-when-an-area-is-verified)).

Tables:
- [cpu.md](cpu.md): x86, x87, SSE and MMX instructions (334 rows);
- [kernel.md](kernel.md): Xbox kernel exports (371 rows);
- [hardware.md](hardware.md): NV2A GPU, Metal renderer, sound, USB, timers, memory, XDK hooks, Mac host.

## 1. Scope

The seven original-Xbox ports share one engine family (`engine/xboxrecomp/` with `engine/src/`), copied at different
times:

| Port | Version | Lifter (`lifter.py` lines) | Kernel bridge | Pushbuffer executor | Metal renderer | APU | Lifter test files | Runtime test sources (`test_*.c/.m/.cpp`) |
|---|---|--:|--:|--:|--:|--:|--:|--:|
| HP1 Sorcerer's Stone | 0.2.0 | 4,513 | 10,513 | 3,997 | 7,635 | 3,810 | 87 | 40 |
| HP2 Chamber of Secrets | 0.2.0 | 4,513 | 10,513 | 3,980 | 7,625 | 3,810 | 87 | 38 |
| NFS Underground | 0.2.3 | 4,301 | 10,394 | 3,965 | 6,759 | 3,743 | 81 | 33 |
| NFS Underground 2 | 0.2.2 | 4,301 | 10,407 | 3,965 | 6,932 | 3,735 | 81 | 33 |
| FlatOut 1 and 2 | 0.1.1 | 4,302 | 10,407 | 3,885 | 6,754 | 3,733 | 81 | 35 |
| HP4 Goblet of Fire | 0.1.0 | 4,096 | 10,817 | 5,116 | 5,446 | 3,588 | 81 | 28 |
| HP3 Prisoner of Azkaban | 0.1.2 | 4,040 | 10,796 | 5,098 | 5,420 | 3,588 | 80 | 28 |

- **Reference engine:** HP1 `main` (the newest; HP2 has the same files). Every table describes it, and says where the
  other ports differ.
- **Three generations:** HP1/HP2; NFSU/NFSU2/FlatOut; HP3/HP4 (the oldest, with a larger executor and a smaller Metal
  renderer).
- **Game use:** measured for HP1 and HP2 only, from their lifted code and their XBE import tables. The other games'
  files were not on this machine. Measure each port's game before working its rows.
- **XDK builds:** HP1 5659, HP2 5028 (from the XBE library table). The others are in their port docs.
- **Not covered:** the Xbox 360 ports (another engine) and the PS1/PS2/PC ports.

## 2. How it was measured, and what the numbers do not say

The counts come from scripts that read the repos. Three limits:
- **"Named in a test"** means the instruction or function name appears in a test file. It shows that a test exists, not
  that the edge cases are covered. 0 means "no literal match" (a test may still reach it through a shared handler or
  by ordinal); above 0 means "read the test to see what it covers".
- **"Stub/log only"** for kernel exports means the body only reads its arguments, logs, and returns a constant. It was
  found by pattern and checked by hand on a sample; confirm it per row.
- **"Checked vs docs"** is `no` everywhere. No row was checked item by item against official documentation, even where
  the code is correct. A comment that cites a source is a lead, not a check.

## 3. Summary per area

| Area | Implemented | Tested | Checked vs docs | Biggest gaps |
|---|---|---|---|---|
| **x86 integer** (lifter) | 311 instruction names (HP3/HP4: 319/324 with aliases) | 645 lifter tests on `main` (11 fail there; 656 pass on `fix/hp1-audit`); 182 of 334 rows named in a test | no | Fixed 2026-12-21: div/idiv, shift/rotate counts, mul/imul, rol/ror CF, 16-bit shld/shrd, movsx bp/sp (§4); open: PF and one-bit OF of shifts, CF of `shld`/`shrd`, no golden answers from real x86 |
| **x87** | 53 types used by HP1/HP2 | a few files (FPU stack, `fist` rounding, branches) | no | 64-bit `double` instead of 80-bit; precision control ignored; libm for transcendental functions |
| **SSE / MMX** | 67 types used by HP1/HP2 | very few | no | `addss`/`subss`/`divss`/`cvt*`/`p*` with no literal test match; NaN, ±0, out-of-range conversion, MXCSR |
| **Kernel exports** | 371: 347 routed to functions, 24 data slots; by a preliminary label about 275 implemented and 72 stubs | 49 named in a test file (48 in HP1/HP2) | no | 79 of HP1's 110 imports and 85 of HP2's 115 have no literal test match; both import no-ops (`KeSaveFloatingPointState`, `KeRestoreFloatingPointState`) |
| **NV2A executor** (`nv2a_pb_exec.c`, `nv2a_pb_scan.c`) | ring walker, register shadow, surfaces, clears, traps, vertex paths, 2D copies (HP1/HP2 only) | none for the executor itself; ~110 checks for `nv2a_vsh`/`nv2a_vtx`, 31 for `nv2a_2d` | no | unhandled-method counter over-reports; texture, palette, surface addresses not range-checked |
| **Metal renderer** | combiners, texture formats, surfaces, depth incl. W-buffer, fog, texgen, post effects | shader translation, cache file, pacing helpers | no | BRDF, dot-product modes and volume textures not emulated (PROJECT3D divide, bump-environment and signed channels added in HP1 on 2026-12-21); A8L8, AL8, depth and float texture formats show magenta |
| **Sound** (APU, DSound path) | voice processing, ADPCM, mixer, SDL output | ADPCM, mixer maths; the Mac SDL output path has no test | no | GP/EP DSP (reverb, I3DL2, EQ) not emulated |
| **USB / pad, timers, memory, XDK hooks, Mac host** | OHCI pad, vblank/timers/DPCs, 64 MB guest block, 7 XDK hooks | pad, vblank scheduler, steplock, paths, a few kernel parts | no | `KeQueryPerformanceFrequency` returns the host's rate; a bad guest pointer is a host crash; quit races |

Details per item: [hardware.md](hardware.md).

**Instructions the games use that no test names** (HP1 sites): `addss` 3,291, `subss` 2,964, `fcompi` 1,372,
`cvtsi2ss` 906, `divss` 340, `punpcklbw` 164, `cvttss2si` 162, `cdq` 157, `movd` 135, `punpckhbw` 130, `paddd` 129,
`idiv` 118, `psrad` 104, `pand` 92, `fchs` 91, `pxor` 83, and more MMX. HP1 has 66 such types at 11,367 sites; HP2 has
60 at 2,767.

## 4. Known defects (open on 2026-12-21)

Found by an audit (sanitizers, static checks, Codex review) on HP1 on 2026-12-20. Branch `fix/hp1-audit` in the HP1
repo held the first fixes; by 2026-12-21 they and the follow-up were merged in HP1 and in Chamber of Secrets (released as HP1
0.2.0 and Chamber of Secrets 0.2.1). "On the branch" below means that branch; "fixed 2026-12-21" is the state after the merge.

| # | Area | Defect | State |
|---|---|---|---|
| 1 | lifter | `movsx r32, bp/sp` zero-extended | fixed 2026-12-21 (unit tests; replay identical); on `main` in HP1 and HP2 only |
| 2 | lifter | one-operand `mul`/`imul` at 8/16 bits wrote the wrong width | fixed 2026-12-21 (unit tests; replay identical) |
| 3 | lifter | `idiv` dividend shift undefined for negative `edx` | fixed 2026-12-21 (unit tests) |
| 4 | lifter | shift count not masked to 5 bits; narrow `shl` carry read past the width | fixed 2026-12-21 (unit tests) |
| 5 | lifter | `div`/`idiv` read the divisor again after writing EAX: wrong when the divisor is EAX or an EAX-based address (EDX alone is safe); 8/16-bit divide forms; divide by zero and quotient overflow (#DE) not delivered to the guest | fixed 2026-12-21 (unit tests, UBSan); divide fault logged, not delivered to the guest (open) |
| 6 | lifter | a shift whose masked count is 0 still replaces the flag snapshot, and a rotate still writes the value back (x86 leaves value and flags alone); `shld`/`shrd` already guard 0 | fixed 2026-12-21 (unit tests, UBSan); one run-time-zero register-count site left (open) |
| 7 | lifter | `mul`/`imul` do not set CF/OF; `rol`/`ror` do not set CF/OF; 16-bit `shld`/`shrd` with count 16 | fixed 2026-12-21 (unit tests); PF, one-bit OF, `shld`/`shrd` CF open |
| 8 | lifter | some narrow left shifts are written on signed `int` and rely on `-fwrapv` (find each expression) | fixed 2026-12-21 (unit tests, UBSan without `-fwrapv`) |
| 9 | x87 | stack is `double` (not 80-bit); precision-control bits ignored; `fsin`/`fcos`/`fpatan`/`fyl2x`/`f2xm1`/`fprem`/`fscale` via libm | approximation, not documented per instruction |
| 10 | SSE | `minss`/`maxss` with NaN and ±0, out-of-range `cvt(t)ss2si` (x86 gives 0x80000000), NaN propagation, `rcpss`/`rsqrtss` precision, MXCSR rounding | not checked |
| 11 | kernel | the GPU DPC busy check could read idle between dequeue and run | fixed 2026-12-21: one count read without a lock (`dpc_busy.h`); the 500 ms wait is open |
| 12 | kernel | `KeTickCount` could move backwards (two writers) | fixed 2026-12-21 (forward-only publish, first sample accepted near the wrap; `test_kernel_parts`) |
| 13 | kernel | `GlobalMemoryStatusEx` leaked a Mach port reference per call | fixed 2026-12-21 (`test_win32_compat`) |
| 14 | executor | GPU semaphore address: data race, guest write not range-checked | fixed 2026-12-21 (atomic; written only where guest memory is mapped); no dedicated test noted |
| 15 | executor, Metal | texture, palette and semaphore addresses and the Metal colour digest read guest memory without a span check on `main` (vertex arrays and CPU blits check nominal spans; Metal `copy_rect` clips); a draw diagnostic reads a vertex before the batch guard | open |
| 16 | 2D / wide view | the wide-view 2D hook moves guest vertices on the game thread while the executor reads them (TSan) | open |
| 17 | APU | idle frame thread could miss its wake-up; `pause_requested` is a plain flag across threads | partly fixed on the branch |
| 18 | timing | a replay leaves the recording when the process is paused: something reads wall-clock time | open |
| 19 | quit | the timer thread is not joined; the executor may run while memory is unmapped | open |
| 20 | lifter | HP4's lifter handles `ldmxcsr`, `stmxcsr`, `movdqa`, `movdqu`, `pmulhuw`; the newer lifter does not | check before HP4 moves to the new engine |
| 21 | tests | 11 lifter test files failed to import on `main` (fixed on the branch; pytest needed: run them with `uvx --with capstone pytest`) | fixed on the branch |
| 22 | tests | HP1 has 28 `ctest` tests; the 19 suites under `engine/xboxrecomp/tests/` (17 with CMake) are not in `ctest`, and several build only on Windows or x86 (the MMX tests skip their arm64 branches) | open |
| 23 | tests | HP3 and HP4 have no engine `ctest` at all | open |
| 24 | renderer | texture-shader modes BUMPENVMAP(_LUM), BRDF and the dot-product modes are not emulated; signed texture formats are not decoded (a suspected cause of HP1's lake, unverified) | partly fixed 2026-12-21 in HP1: PROJECT3D q divide, BUMPENVMAP(_LUM) and signed channels (unit tests, replay identical, the lake matches an Xbox longplay); BRDF, dot-product and volume textures open; the lake was the cause of the grey noise |
| 25 | 2D | NFSU, NFSU2 and FlatOut have no NV062/NV09F 2D copies (HP1/HP2 do); HP3/HP4 hard-code the 2D subchannels with an unchecked copy | check per port |
| 26 | Mac host | `AddVectoredExceptionHandler` is a stub, so the Windows MMIO trap decoder, the APU MMIO hook and the AC97 write handler never run on the Mac; the Mac relies on lifted MMIO macros and polling | document, then remove or test the dead paths |
| 27 | timing | `KeQueryPerformanceFrequency` returns the host counter's rate, not the Xbox's; consistency with `rdtsc` and the step lock unverified | open |
| 28 | kernel | `KeSaveFloatingPointState` / `KeRestoreFloatingPointState` are no-ops, imported by HP1 and HP2: the x87/SSE state a thread saves is not kept | check what the games use them for |

## 5. How to work a row

1. **Facts first.** Read the official description of the item and write down its exact behaviour, including edge cases
   and hardware quirks:
   - x86/x87/SSE/MMX: Intel SDM Vol. 2 (instructions), Vol. 1 ch. 8 (x87) and ch. 10–12 (SSE, MMX); AMD APM as a second
     source;
   - kernel: XboxDevWiki, the Xbox kernel headers and the behaviour in xemu and Cxbx-Reloaded (behaviour only; no code
     copied), NT semantics from Microsoft's documentation for the same call;
   - NV2A: nouveau envytools (Kelvin), xemu `pgraph`, the XDK headers;
   - APU: xemu, the AC97 spec; USB: OHCI 1.0a, USB HID; Metal: Apple's documentation.
2. **Tests before the fix.** Expected values come from an independent source, never from our own code:
   - **x86 golden answers:** a generator runs each instruction on real x86 hardware in 32-bit mode (a cloud x86 Linux
     runner or any PC) for every operand size and edge case, and stores inputs, results and flags in a data file. The
     Mac tests compare the lifted C with that file. No game code is in it.
   - **Unicorn** (an x86 emulator that runs natively on Apple Silicon) is a second oracle for quick checks and for
     differential runs on a lifted function ([testing-and-debugging.md](../../testing-and-debugging.md)). It is a dev
     tool only, never shipped.
   - **Never Rosetta:** it is going away. No port, build step or test may need it.
   - Kernel and hardware: unit tests that call the function directly with good and bad arguments.
3. **Edge cases to cover** (per kind):
   - numbers: 0, ±1, min/max, sign bits, carry/overflow out, every operand size;
   - floats: ±0, ±infinity, NaN, denormals, out-of-range conversions, each rounding and precision mode;
   - booleans: 0, 1, other non-zero values;
   - pointers: NULL, unaligned, outside guest memory, crossing a region boundary, pointing at itself;
   - strings: empty, no terminator within the given length, length larger than the buffer, Length/MaximumLength rules;
   - arrays and buffers: index -1, the size, one past it, zero length, overlapping source and destination;
   - handles and objects: invalid, closed, of the wrong type, the table full;
   - threads: two callers at once, a waiter that arrives late, a timeout of 0 and of infinity.
4. **Fix**, then rerun everything: unit tests, lifter tests, `ctest`, a seeded replay compared with a recording
   ("identical up to tick N"), and screenshots at fixed steps. A fix that changes world steps makes recordings made
   before it invalid: say so and keep a proof-only switch.
5. **Mark the row:** `Checked vs docs` becomes the source (`SDM 2B MUL`, `xemu pgraph`, …) and `Status` becomes
   `verified` (tests from an independent source pass), `fixed` (a bug was found and fixed), or `approx` (a documented,
   intended difference). Write the reason in `Known issues`.

## 6. Top 10 actions

1. **x86 golden answers** from real 32-bit x86 for every instruction any port uses; compare the lifter with them.
2. **Fix the open lifter defects** (4: #5–#8), each with golden-answer tests, then merge `fix/hp1-audit`.
3. **x87 and SSE:** read the Xbox's start-up FPU control word and MXCSR from the XDK start-up code; fix the cheap
   differences (min/max, out-of-range conversions, `fist`, 24-bit precision if the Xbox uses it); document the rest as
   `approx`.
4. **Coverage report after every lift:** the instructions, kernel imports and GPU methods the game uses, each marked
   verified / untested / stub / missing. A new port starts from this list.
5. **Kernel exports:** edge-case tests for every export a port imports (about 110–150), starting with the
   threading, wait, file and memory calls; decide each of the 72 stubs (implement, or prove the games never call it).
6. **NV2A:** a method and mode table with the documented behaviour and a test per entry; a check that stops a new game
   when it sends something not in the table.
7. **One checked path for guest addresses** in the runtime (textures, palettes, surfaces, kernel buffers): a bad address
   is logged, not a crash or silent corruption.
8. **Threads and time:** atomics or locks for the races TSan found, no 500 ms wait, replays independent of wall-clock
   time, a clean shutdown.
9. **Sanitizers in the release checks:** an ASan+UBSan replay and a TSan replay of a short recording, plus Metal API
   validation, before each release.
10. **Performance:** attribute every hitch per thread and reach a steady 60 fps with headroom (about 5 ms a frame) in the
    reference port, then backport.

## 7. Backport when an area is verified

1. Work in the reference engine (HP1) on a feature branch per area.
2. When an area's rows are `verified`/`fixed`/`approx`, backport it to HP2, NFSU, NFSU2, FlatOut, HP3 and HP4 on a
   separate branch per repo. The engines differ (§1): carry the change, not the file.
3. In each port: re-lift, rerun its tests and its recorded replays, compare screenshots. Note there which recordings
   the change invalidates.
4. Update this audit: the per-port columns, and a dated line per backport below.

## 8. Reproducing the tables

The scripts that made [cpu.md](cpu.md) and [kernel.md](kernel.md) are in [tools/](tools/). They read the port repos
and the lifted code of a game (`build/gen/<id>/`) and the game's XBE for its imports. Run them from the folder that
holds the port repos; see the header of each script. [hardware.md](hardware.md) was written by reading the code (an
agent, then checked by Codex). Inputs on 2026-12-21: HP1 `main` `460c5c9` (lift from `fix/hp1-audit` `045c7bc`),
HP2 `main` `1a61bd0`, NFSU `81ae2a4`, NFSU2 `86ee33e`, FlatOut `922895f`, HP3 `74a8678`, HP4 `243d471`.

## 9. Log

- 2026-12-21: HP1 engine fixes (PORTING 3q, 3r, 3s) and the Chamber of Secrets port taking them: rows marked in cpu.md
  (movsx, div, idiv, mul, imul, shifts, rotates), hardware.md 1.23, 2.4, 2.5, 2.7, 2.12, 4.2, 5.6, 5.8, kernel.md
  `KeTickCount`, defects 1-8, 11-14, 24. Evidence is unit tests and full-length replays, all on HP1 and HP2 only; the
  other five ports have not taken them. Rows not listed stay open. No row has "checked vs docs" yet (no golden answers
  from real x86).

- 2026-12-21: first audit (this page). Fact-checked by Codex (gpt-6.2-sol): 13 corrections applied (kernel labels,
  test counts, defect wording, range-check scope, executor default, texture-shader scope).
