# Original Xbox (x86 Pentium III + NV2A GPU): the xboxrecomp / Metal stack

Hardware in one paragraph: a 733 MHz Pentium III (x86 with x87 FPU and SSE), 64 MB unified RAM, an NV2A GPU (a GeForce 3
class chip driven through a push buffer, with vertex programs, register combiners and a fixed-function path), an APU
(DSOUND DSP) for sound, a Win32-like kernel plus the XDK libraries (D3D, DSOUND, XAPI, XInput) statically linked into
each title's XBE.

**Where to look:** a new game: sections 1 to 5. The picture is wrong: [Picture faults and their causes](#picture-faults-and-their-causes).
The game is slow or uneven: [Make it fast](#make-it-fast). Sound, a hang or a movie that stops: section 5. Switches: section 8.

Games ported on this stack: see [../games/README.md](../games/README.md) (NFS Underground 1 and 2, FlatOut 1 and 2, Harry Potter 1 to 4,
Futurama).
**Engine audit** (what is implemented, tested and checked against documentation; the work list for every next Xbox
port): [../audits/xbox-engine-2026-12/](../audits/xbox-engine-2026-12/README.md).
Engine notes: [../engines/nfs-blackbox.md](../engines/nfs-blackbox.md), [../engines/bugbear-flatout.md](../engines/bugbear-flatout.md),
[../engines/warthog-hp1.md](../engines/warthog-hp1.md), [../engines/eurocom-hp2.md](../engines/eurocom-hp2.md),
[../engines/ea-uk-tb-hp3.md](../engines/ea-uk-tb-hp3.md), [../engines/renderware-studio-hp4.md](../engines/renderware-studio-hp4.md),
[../engines/netimmerse-futurama.md](../engines/netimmerse-futurama.md). Related: [../process.md](../process.md),
[../testing-and-debugging.md](../testing-and-debugging.md), [../pitfalls.md](../pitfalls.md),
[../settings-overlay.md](../settings-overlay.md), [../release-and-installer.md](../release-and-installer.md).

**"In the shared code"** below means: the fix is in `shared/xbox` and every port that takes the current kit has it. A port then only does
what the text names (a hook address, a seed, a row, a test).

## 1. What the stack is

All Xbox ports carry one engine, overlay and installer, byte-identical copies of the kit's `shared/common`
and `shared/xbox` ([shared-code.md](../shared-code.md)).

| Part | What | Where (in each port repo) |
|---|---|---|
| Lifter | [sp00nznet/xboxrecomp](https://github.com/sp00nznet/xboxrecomp) (MIT): Python + capstone, turns the x86 XBE into C (`sub_XXXXXXXX` functions, ~250 per generated file) | `engine/xboxrecomp/tools/recomp/lifter.py` |
| Guest memory | at the Xbox's own addresses, little-endian: no byte swapping, compiles natively for arm64 | `xbox_memory_layout.c` |
| Kernel / XAPI | HLE kernel bridge (threads, events, files, timers, DPCs), Win32 compat | `engine/xboxrecomp/src/...`, `kernel_bridge.c`, `win32_compat.c` |
| GPU | NV2A push-buffer executor → Metal backend (`nv2a_metal`, MSL generated per vertex program / combiner) | `src/kernel/nv2a_pb_exec.c`, `src/nv2a_metal/` |
| Audio | xemu APU (LGPL), relinked on the player's Mac | `apu*` |
| Input | emulated USB pad fed from SDL (sdl2-compat on SDL3); keyboard; scripted pad | `src/input/xinput_device.c` |
| Host | own code: window, menu, player folder | `engine/src/apple/` |
| Game layer | hand-written per game: `hooks.c` (overrides by address), `game.c`, `options.cpp`, seeds | `games/<id>/` |

Until 2026-12 the engine tree came from other ports. Their code was written again; xboxrecomp and the xemu APU stayed. See
[../references.md](../references.md).

**Fix once, in the kit.** Every engine-level fix found in one game (lifter, kernel, renderer, input) applies to the
others: it goes into `shared/` first, then to the ports ([shared-code.md](../shared-code.md)). List it in each repo's
CHANGELOG. By design, some engine code serves few titles: the W-buffer/AO linear mode, the fog unit, the InsertCallback hold and the
viewport constants 58/59 came from one older-XDK title.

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
   (capstone). XDK builds seen so far: 5028, 5233 (its hooked functions equal 5028's
   after address masking), 5558, 5659, 5849 (several titles share 5849 and the
   same glue matches by signature).
4. **Lift and link** (`engine/tools/regen.sh`; `LIFT_ONLY=1` to only lift; the repo's `.venv/bin` first in `PATH` for
   capstone). Lift takes about 1 minute.
5. **Seed missing functions** until the logs and the stub audit are clean (section 3).
6. **Boot blockers one at a time**, then renderer gaps (section 6), then input (section 7), then real play with a controller.

How it went in finished ports (calibration):
- **NFS Underground:** the lift took 82 s (12,899 functions, 52 C files) and the first build booted and raced at 60 fps.
  Everything in the other game's hook file and `main.c` that writes its addresses (frame clock, draw distance, LOD, HUD)
  needed new reverse engineering.
- **HP1 Sorcerer's Stone:** lift 59 s, linked first try after two weak no-op definitions; then about twenty bring-up bugs,
  each a black screen or a hang, in a public-recomp-guided order. XDK glue matched by masked signatures from two ports.
- **Chamber of Secrets:** seven long sessions of play to release; each found about one class (80-bit float lift, border colour,
  empty stub on a shared exit).
- **PAL references for an NTSC disc:** in HP1 the library sections after `.text` were NTSC = PAL + 0x20 and `.text`
  functions shifted by -0x5E0 to +0x8E0: map with the reference's rules or by matching bytes.

## 3. Missing and broken functions: seeds and stubs (the most common bug class)

A seed is a function start given to the lifter by hand, in `games/<id>/seed_functions.json`. The order of work: see
[what is missing](#what-a-missed-function-looks-like), find [the real start](#where-functions-start), check that it is not
[a place that must not be seeded](#when-not-to-seed), and run [the audit](#the-audit-after-every-lift) after every lift.

### What a missed function looks like

The static pass misses functions that follow a jump table, follow data or padding, are reached only through a data table
or a DPC object, or are tail-jump targets. A missed function shows up in one of two ways:

- **`[ICALL] Failed to resolve VA 0x...`** in the log: an indirect call into code the dispatch table lacks. Grep every run's log for it and seed
  each address that is a real start. It can be silent for the player: in Prisoner of Azkaban a search loop never ended (2,464 misses, 8 functions
  that only an immediate names).
- **An empty stub in `gen/recomp_stubs_unresolved.c`:** a direct call or jump target the lifter didn't lift. These are silent and far worse: a
  stub on a shared function exit (`pop esi; pop ebp; pop edi; ret`) returns with esp 12 bytes short and wrong registers, and the caller crashes or
  freezes much later (a door crash in Chamber of Secrets). A stub on a real function makes a feature silently do nothing (its save scrolls).

Signs that need a second look:

- **A skipped unresolved ICALL can unbalance the stack:** `recomp_icall_skip_esp` only knows `add esp, N` at the return address; a caller that pops
  its arguments later (`pop ecx; pop ecx`) is left with esp 8 high, and a saved register one or two frames up is wrong. Treat an `[ICALL] Failed`
  just before a crash as the lead. Such call sites go into the game's `icall_caller_pop.json`, each one checked, for the shared lifter.
- **An ICALL target right after a `ret` inside a function,** listed in a jump table (search the XBE for its dword), is a switch arm, not a missed
  function: see [when not to seed](#when-not-to-seed).
- **No first picture, `irq 3 -> ISR not connected` and a GPU trap `still pending after 2 s`** (Futurama, XDK 5233): functions named only inside the
  D3D section, see below.
- **Some lifted functions branch on their caller's flags.** The shared lifter hands the flags over; Chamber of Secrets 0.1.x patched them after the
  lift with a script (`patch_gen.py`, not in the shared tools).

### Where functions start

**The rule:** seed only a real function **start**, which is always the start of an instruction: after `int3`/`nop` padding, after `ret`/`ret N`,
data-referenced or immediate-referenced (`immscan.py`), or observed at runtime (`tools/seed_icalls.sh`). A seed in the middle of an instruction (found
once by an int3-gap scan, inside a `push imm32`) cuts a function in two and breaks its jump tables. Check each with `tools/seedcheck.py` (byte before,
enclosing function, first instructions).

**Padding and prologues** (the shared lifter keeps these rules; the first three were found with FlatOut):

- `mov edi, edi` before a switch table is no start: it is the table's data or its padding. `ret; mov edi,edi` was decoded as a function about 100 times
  in NFSU2.
- A lone `int3` is padding only when the next function then starts on a 16-byte border (34 wrong splits fewer in FlatOut).
- `push ecx` followed by a register save is a prologue.
- **Compare the function list before and after every such rule,** and search the XBE's data for each removed address: of 106 starts two rules removed in
  NFSU2, one was real (CRT `sinh`). CRT math descriptors (sinh/cosh/tanh) point at code after an unaligned `int3`.

**Scans that find starts:**

- 16-aligned starts after `int3`/`nop` padding or after `ret`/`jmp` with real prologues.
- Every `.data`/`.rdata` dword that points into `.text` at an unknown, prologue-like start.
- **Immediates.** Callbacks and tables filled by static initialisers are invisible to both the call graph and the data-pointer scan. They come in
  three forms: `push imm32`, `mov r32, imm32` and `mov [mem], imm32` (static initialisers that fill collision or state tables use the last one).
  `tools/immscan.py <repo>` reads all three; run it on every new lift and check each hit with `seedcheck.py`. Futurama needed 34 seeds from it.
  Remaining hits can be data (int3 runs inside immediates, strings, SEH labels).
- When a public recomp of the same game exists, compare its seed and function lists first (`icall_seeds.json`, `ntsc_functions.json`), mapping PAL and
  NTSC addresses when needed.

**Special cases:**

- **Seeds a new XDK build needs before the first picture.** The GPU interrupt routine, its DPC and a D3D static initialiser are named only by immediates or
  tables **inside the D3D section**. The lifter does not take immediates of that section as function addresses on purpose: D3D writes GPU
  command words as immediates, and some equal a code address. Find the three by signature against a port with a near XDK, then seed them.
- **A start inside a table that the sweep decoded as code** lies in the middle of a decoded instruction, so a normal seed is refused. Check it by
  hand and mark the seed `"force"` in the seed file (shared lifter; the mark is part of the analysis cache key).
- **Length says nothing about code or data.** A virtual function with more than 64 instructions before its first `ret` was refused by a probe
  with that cap: an ICALL miss, then a stack pointer in code space (Futurama). `TABLE_ENTRY_OWN_BODY=1` in `games/<id>/lift.env` takes the cap away
  for entries that data names. It is off by default, so without it look for such functions with `stubcheck.py` and in the ICALL misses.
- **An alias made for a table-only function should end at its own body** (the same setting). Without it each alias runs to the end of the gap: about
  10,000 static initialisers in one gap gave 2.4 GB of C and an analysis that did not finish (Futurama, the only game that sets it). In HP1 and Chamber
  of Secrets it gives the same functions but shorter alias ends, so their C changes: replay a game after turning it on.

### When not to seed

**Do NOT seed every BOUNDARY stub.** A BOUNDARY stub is often a jump into the *interior* of a function (a loop head after a `lea esp,[esp]` pad, a shared
exit). Seeding it splits that function; the first half's jumps into the second half become new stubs, and a stub standing in for `ret N` code returns with
esp wrong. In Goblet of Fire, 118 of 123 audit seeds split a body; one left esp 16 bytes off and a saved register became an event-handler pointer
`0xFFFFFFFD`. The fixes, all in the shared engine (paths below `engine/xboxrecomp/`):

- `tools/disasm/functions.py` `_pass_cond_branch_orphans`: a **jcc** into another function's body becomes an alias entry, as the tail-jump pass
  already did for jmp (test `tools/disasm/test_cond_branch_alias.py`).
- `tools/disasm/disasm.py`: a trusted (observed) seed whose address an earlier pass had already decoded was rejected as "mid-instruction" (`decode_at`
  answers 0 there).
- The kit's `tools/stubcheck.py` counts "ret N" stubs and classes jumps from an alias back into its own function as "alias".

**A seed inside a function's body truncates its switches.** The lifter ends a jump table at the first arm outside the current function, so a split that
leaves any arm in the other piece drops every arm after it to an indirect tail jump. HP1 (0.1.6): seeds at `0x41D48`, `0x41D5A`, `0x41DD3` left 11 of
27 arms; arm `0x42082` crashed the game after a cutscene as `[ICALL] Failed to resolve VA`. Remove the seed that split the owner, do not seed the arm.

**Do not mass-delete old seeds either.** An audit of three older ports found 52, 38 and 28 body-splitting seeds, yet a relift without them raised
real-code stubs (2 to 12, 0 to 16, 1 to 9: the splits stood in for missing alias handling). Drop a seed only when the relift shows its stub is not real
code.

### The audit after every lift

1. **Stubs:** `tools/stubcheck.py` classes each stub as BOUNDARY / code / mid-insn / data; `relift.sh` fails while a stub sits on real code. The first round
   (2026-11-24) added 47, 38, 79 and 272 seeds in the four ports of that time (Chamber of Secrets, HP1, NFSU1, NFSU2).
2. **Its ranges:** a hard-coded `.text` end silently skipped code in another port. It must cover `.text` **plus the XDK code sections** (D3D, D3DX, XGRPH,
   DSOUND, XPP) and treat bytes past a section's raw size as data. Check the range in every port.
3. **Reviewed exceptions:** a stub left behind only by a dead alias copy (no caller, only in the dispatch table) goes into `games/<id>/stubcheck.json`
   (address and reason) after a look at the disassembly; `stubcheck.py` reads it.
4. **Switches:** `tools/switchaudit.py`.
5. **Final numbers:** dispatch count == `functions.json`; no table jump left except data function tables.

Tools: `tools/seedcheck.py`, `tools/seed_icalls.sh`, `tools/relift.sh`, `tools/stubcheck.py`, `tools/switchaudit.py`, `tools/sigmatch.py`,
`tools/immscan.py`.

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
  per-game option (`SSE_FZ=1` in `lift.env`). The fix changes the lift of FlatOut 1 and 2 and NFSU2. The shared lifter has it.
- **Switch tables were cut at 256 entries**; now read as far as the title's range check allows.
- Not yet ported from a public Windows recomp: `RECOMP_FP_PC` precision control.

**Differential testing** (a script of the Chamber of Secrets and Azkaban 0.1.x ports; not in the shared tools today): dump
registers, x87 and guest memory before and after one lifted call, run the original x86 in Unicorn from the "pre" dump
and compare with the lifted "post". It found the m80 bug in one run. Use it before reading lifted code by hand.
The low 64 KB of guest memory must be mapped in the emulator, or code that reads `fs:[0]` faults. It can also clear the lifter: Azkaban's
wrong "(" on the options rows came from the game's own arithmetic, the lifted function was equal to the original.

- **Flag join (xboxrecomp-derived lifter, `translator.py` `_merge_flag_states` / `_make_condition`; found 2026-12-16/17).**
  When the paths into one conditional jump set the flags with different instructions or widths (`cmp cl, 5` and
  `cmp edi, eax`; `sub` and `cmp`; `test` and `cmp`; `inc` and `add`), the lifter emitted the branch on a `_flags`
  variable that nothing assigns. The branch was never taken. NFSU2: part categories (Spinners, Split Hoods;
  `sub_00146150`) were unlocked, and `sub_001CB460` never skipped a streamed section. Fix: a join of compares of different
  widths keeps a width-free marker; any other join gets per-path flag values written at the end of each path; anything
  still unresolved is a loud lift-time warning (`WARNING flag join: ...`). Runtime test: lifted joins compiled against the
  runtime header and checked against a model of the x86 flags (27 setter and condition cases, 324 register sets each).
  41 functions changed (10 + 31). **Check the lift of every new title for this fallback** (grep the lifted C for
  `_flags` used as a condition, and read the lifter's warning count). NFS Underground (Xbox), relifted 2026-12-17: 3 of
  13,016 functions change (no warning left); none of them runs on its Quick Race and garage routes, and its races are
  identical step for step, so the number of joins a title has says nothing about their effect: probe each changed join
  at run time before judging it. Race replays recorded before the fix may not replay the same race afterwards, because
  the game now follows its own code.
- **Zero-flag join re-reads the register (same lifter, `_make_condition` `__zf_from_dest`; found 2026-12-18).** A join
  of different result-setters on one register (`and ecx, 7` / `inc ecx`) answered `je`/`jne` from the register at the
  branch, not from the result saved at the setter (`_fa`). A load into the register between them decided the branch.
  FlatOut 2's bit reader `0x1C6414` lost a byte of each 16-bit value and stunts hung. Fix: read `_fa`; test
  `test_flag_join_dest_reload.py`. Races of both FlatOut games unchanged by the relift. The Underground ports took it with
  0.2.2 and 0.2.1.
- **x87:** `fprem`/`fprem1` must write C2/C0/C3/C1 (CRT `fmod` loop); `fxtract` was dropped; `fscale` cast NaN to int.
  Fixed with tests 2026-12-18 (shared lifter).
- **Joins with a dead path or an x87 path:** a block nothing enters (padding after an unconditional `jmp`) was counted as a
  path into the next block, so its unknown flags sent the branch to the never-set `_flags` fallback (never taken); and
  an `fcomi`/`fucomi`/`sahf` path could not hand CF/ZF/PF to a join whose other paths were `comiss`. FlatOut 2 had one
  of each in game code (`0x15FE94`, `0x1BD60`). Fixed 2026-12-18 with tests. After a relift, sort the remaining
  `WARNING flag join` lines by section: those left in D3DX/.rdata data decoded as code (no callers) do not matter.
- **KPCR fields are per-thread state, not memory:** `fs:[0x24]` (Irql) and `fs:[0x58]` (KPRCB.DpcRoutineActive) were
  lifted as plain memory. The DirectSound lock reads the IRQL to decide whether to raise; reading 0 inside an interrupt
  routine it dropped the routine's level to 2 and "lowered" it back (`[IRQLBUG] KfLowerIrql(16) while at 2`, every run
  of both FlatOut games). Lift them to the runtime's per-thread values (2026-12-18). `fs:[0x20]` (PRCB) and `fs:[0x28]`
  (current thread) are still shared stand-ins (open).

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
  This change needed ten review rounds; each round found a real edge case. Cap the scope: what is not
  certain keeps the old behaviour with a warning.
- **Review a lifter change with a second, independent reader.** The first version of both fixes above passed the game's audits and a
  smoke run; an independent review constructed five inputs that broke it (an extra data word read as an arm, a nested
  table in `.rdata`, a reached `nop`, a real pointer-only callee starting with `adc` after the caller's `clc`, an arm
  with a hook). All five were real; two occurred in real lifts. Write one failing test per case before fixing.

## 5. Kernel / XAPI pitfalls

### Threads, locks and events

On the console the thread with the higher priority runs until it waits. Here guest threads take turns, also in the middle of a function,
and disc reads finish at once. Most faults below come from these two differences.

- **Per-thread KTHREAD and thread ids:** XAPI keys per-thread tables by `GetCurrentThreadId()` (`fs:[0x28]` → KTHREAD +
  0x12C). Each thread needs its own KTHREAD copy with its own id (main 0x100).
- **I/O completes instantly here** but takes milliseconds on the DVD. Guest code that is racy only in theory becomes
  racy in practice: a file cache worker reaped a request before the main thread hooked its callback, and loader callbacks
  set "state" before storing "data". Fix by restoring the console's ordering (hold the worker while a request is being
  set up; rewrite callbacks store-first), not by more locking. **"State flag then data" in guest code is a race on this
  runtime.**
- **A library that relies on thread priority** (Azkaban, 2026-12-27). Seen: the picture stood still for good 0.2 s after New Game, in 1 of 13
  starts and 1 of about 60 repeats, with calls to addresses outside the program in the log. Cause: the music library counts who is inside it,
  and a second caller returns and does nothing. On the console its timer function runs at the higher priority, so the game never finds it
  inside. Here the game's release of the music met it, did nothing, the game freed the memory, and the stream played what was written there next.
  Fix: a call into the library waits until the timer function is through (1 s at most); the timer function skips its turn while a call runs.
  Proof: with the meeting forced, 9 of 9 starts failed without the fix and 0 of 18 with it; 42 more plain starts, no failure. It lives in that
  port (`music_gate.c`), because the addresses are the game's. **In a new title look for functions that begin "increment a counter; if it is
  not 1, leave"** and let the game's call wait.
- **Event wake hand-off** (`gil_wake_handoff`, `w32_event_wakes`; in the shared code, `RECOMP_WAKE_HANDOFF=0` off). After `NtSetEvent` the setter
  lets a woken waiter take the guest lock first, 2 ms at most: the console's pre-emption. Rules that took four tries: watch a count of satisfied
  waits, not the number of waiters (a thread that waits again at once leaves that number equal, and each set then spun 2 to 3 ms: 70 % of HP1's
  loader thread in a 150 ms load frame); read the counts inside the set, under the event's lock; count only a wait that really blocked; hold a
  reference on the event while polling.
- **Never wait for a load while the game holds a lock** (HP1). Seen: two replays froze at the same tick at a door; play was not affected. Cause:
  the proof run's load sync made every "is it loaded?" poll block, and one poll happens inside an engine critical section that the loader
  needs. Fix: `xbox_cs_held()` (shared kernel) says how many guest critical sections the calling thread holds; with one held, the poll answers
  "not loaded" and the wait comes at the next point without a lock. The replay then passes the door, identical over 7,548 ticks. Every
  game hook that makes a guest thread wait must ask it first.
- **XAPI fibers need a C stack each** (Futurama). Seen: a crash in DirectSound's voice list soon after boot, at the same indirect call in every
  run. `SwitchToFiber` changes the guest stack pointer, but lifted code keeps its frames on the C stack, so the switch returned into the other
  fiber's frames. The shared module `host_fiber.c` gives each guest fiber its own stack. The port names the addresses of `SwitchToFiber` and
  `DeleteFiber` in its XDK hooks and seeds the fiber routine (only an immediate to `CreateFiber`).
- **setjmp slots** (`jmp_slots.h`, shared): a script engine calls setjmp at every protected call. Slots of frames that had returned filled
  the table; the first Lua error then found none and jumped into the middle of a function (FlatOut). Buffers below the current esp are dropped.
- **`PulseEvent`** is in the shared `win32_compat.c`: a pulse hands tokens to the threads waiting at that moment and leaves the event reset.
- **Locks of the title in crossed order:** strict thread priorities hid it on the console; our guest lock hands over first come, first
  served. Read both threads' stacks for the lock each holds and wants, then make one order in a hook (Underground 2, `sub_002535AC`).
  With the file thread held at that place 5 of 72 starts stopped without the hook, 0 of 48 with it.
- **Handles:** held during reads, writes and waits; close once; a read on a handle closed within 2 s returns
  END_OF_FILE (a skipped movie's reader thread otherwise shows "disc is dirty").

### Timers and clocks

- **Timers:** signal inside the lock, before the DPC (a lost wake-up otherwise).
- **`NtSetTimerEx` was an empty stub** in the vendored kernel, and the compat `SetWaitableTimer` ignored the period. A
  100 Hz tick thread (XAPI waitable timer, re-armed -10 ms after each wake) never ticked: the movie clock stood still,
  every logo movie waited for a timeout, and the title came after about 60 s. Fixed in `kernel_bridge.c` and
  `win32_compat.c` (periodic timers, `NtCreateTimer`'s NotificationTimer/SynchronizationTimer type). Turning a kernel
  feature on runs code that never ran: expect missed seeds next.
- **Busy-wait stopwatches:** games hold some screens a minimum time on a TSC stopwatch (storage checks of 500/750 ms).
  The emulated TSC runs at the console rate, so the console pauses too: not a bug (can be offered as a tweak).
- **KeTickCount is written forward only.** Two writers (the tick thread and the ack pass) each stored a sampled host
  tick, and a preempted one moved the guest clock back. Publish with "newer only". A never-written slot (0) must accept
  the **first** sample whatever the host clock says: judged against the zero, a host millisecond clock past 2^31 looked
  "behind" and refused every tick (HP1: past 24.8 days up), and in the last minute before the 32-bit wrap (49.7 days) the
  guest clock stayed 0 until the wrap (Chamber of Secrets). Refuse only samples up to a minute behind. Unit test
  `test_kernel_parts`.
- **A look at an auto-reset timer eats its signal.** Testing a synchronization timer's event consumes it: give the signal back after a look, and
  test "is the timer thread running" after a slow look-up, not before it. Found by reading; in the shared kernel.
- **A self-re-armed one-shot timer is no clock.** Goblet of Fire's 100 Hz thread re-arms a relative 10 ms timer after each wake, so every wake
  delay adds up: about 88 Hz on the Mac. Measure the rate before trusting it as a clock. Normal play keeps it; the step lock moves the
  counters itself.
- **Read the return address before the lifted body.** A hook that answers only some callers of `GetTickCount` read `[esp]` after the body had
  returned: no caller ever matched and the game stayed on host time (Goblet of Fire). Log which call sites match.
- **The video standard:** `ExQueryNonVolatileSetting` index 0x103 (`XC_FACTORY_AV_REGION`) must answer NTSC-M (0x00400100) for an NTSC disc.
  Unanswered, Azkaban ran its PAL step of 40 ms instead of 33. The shared kernel answers it; a PAL disc would need the other value.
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

### Memory

- **4 KB commits on 16 KB host pages:** `MEM_COMMIT` is widened to host pages before `mprotect` (shared, `test_commit_small_page`). Without it
  FlatOut's heap above RAM got no memory ("failed to commit").
- **The host's memory query knows only what the shim mapped.** For any other address it answers `MEM_FREE` with `RegionSize` 0. That means
  "unknown": a scan for a free run that adds the size never ends (NFS Underground's boot with extended memory). Let the fixed-address
  reservation decide; it fails safely if the range is taken.
- **Physical addresses:** `MmGetPhysicalAddress` returns heap VAs unchanged; a device that takes physical addresses (APU,
  GPU) must not read the contiguous arena at that number. The GPU had the rule (`dma_resolve`); the APU needed it too
  (heap addresses tagged with bit 26 for DSOUND callers). **Every device that takes physical addresses needs it.**

### Sound (APU and DirectSound)

- **Stereo downmix of the APU's mix bins** (XDK DirectSound DSP code; the GP executive and the stereo EP overlay
  matched in FlatOut's XBE, 2026-12-19): FL/FR at 1.0, C at -3 dB to both sides, **LFE dropped**, back L/R folded at
  -3 dB, **bin 10 (I3DL2 send) never dry**, 3D bins 6..9 through the crosstalk canceller (unity direct path, opposite
  channel filtered and subtracted; about 0.565 for a sound the same on both sides) and their back pair at -3 dB. A
  stand-in that runs no DSP program needs these gains; per-voice routes and bin levels: `RECOMP_APU_BIN_STATS=1`.
- **The front-end trap must be raised once** (Futurama; shared, `test_apu_fe_trap`). Seen: a crash on the timer thread about 310 to 320 s into the
  first level, in 2 of 3 runs, with the same registers. The APU model derived the interrupt bit again from the trap state at each update. The
  handler acknowledges before it clears that state, so it ran twice and freed voice 0 a second time. Fix: raise the bit when the trap comes, and
  take no second trap while one is open; 3 of 3 long runs then passed. Printing the events hid the crash; an event ring in memory, written out by
  the crash handler, found it.
- **A looping voice includes its last sample** (shared, `test_apu_loop_end`): the loop ended on `cbo >= ebo`, so a loop of 32k+1 samples lost
  one sample each lap, and a stream segment its last one. Now `cbo > ebo`, as xemu does. Found by reading, not by ear.
- **The APU's idle thread looks again every 10 ms** (shared). The register write that resumes the chip signals without the chip's lock, so a signal
  between the thread's check and its wait was lost. Found by reading; the general rule: a condition signalled without its mutex needs a time limit.
- **DirectSound polls until the voice processor confirms a stop.** If the APU advances only at presents, nothing comes while the game thread polls,
  and DirectSound's own 0.5 s watchdog ends the wait: 65 stalls of 0.5 s in a Futurama replay. So in proof runs give the APU 1 ms at a time inside
  the voice poll and take it back from the next presents: longest wait 507 ms to 1.6 and 1.9 ms, forced turn-offs 65 to 0. Normal play did not
  stall (longest 11.4 ms). The register write 0x104 (sync notify) that looked like the cause was the watchdog's own halt.
- **After a fast-forward empty the sound queue** (`apu_xaudio2.c`): a skip makes blocks about five times faster than the device plays them; 29 to
  31 of 32 blocks waited, so all sound came 0.1 s late. After the flush 4 to 7 (Azkaban, Chamber of Secrets).
- **A movie that stands still for ever (2026-12-27, all titles with DirectSound streams):** a waiting stream voice must not write DONE for
  its empty list; see `test_apu_stream_wait.c`. To provoke it, pause the process (SIGSTOP) for 60 s in a movie: 2 of 12 starts of
  FlatOut stopped before the fix, 0 of 12 after it.
- **An idle report that comes too late (2026-12-27, all titles with DirectSound):** the mixer walks the voice list on its own thread and
  reports an idle voice (trap `0x8000`, FEDECMETH/FEDECPARAM). DirectSound's handler does not look whether the voice is on: it takes it
  out of the list and links it to itself. So look at the voice again, in one step with the report, guarded against the title's methods.
  A method of the title after the report overwrites FEDECMETH and the handler drops it. Sign in a memory dump: a voice that is on, at
  offset 0, linked to itself, not in the list. Underground: 1 of 60 plain starts stopped; with delays 9 of 12, after the fix 0 of 12.
  See `test_apu_idle_report.c`.
- **To provoke a rare stop of this kind,** delay the side that loses the race in a test build: one list refill in six late by 0.5 s stopped 6 of
  8 starts of Chamber of Secrets without the fix, 0 of 8 with it.

### Dashboard, network and kernel details

- **A dashboard-launch refusal is safe only if the title does not tear down first** (NFSU2, 2026-12-19): NFSU2 stops
  its worker threads and frees its buffers before asking for the dashboard; refused, it made wild indirect calls.
  Look for thread ends and frees before `HalReturnToFirmware` and keep a per-game switch
  (`RECOMP_DASHBOARD_LAUNCH=exit`). Mark a refused launch page type 0xFFFFFFFF ("no launch data"): XGetLaunchInfo
  reads a zeroed page as a title launch.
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

## 6. Renderer (NV2A on Metal)

The NFS titles draw with vertex programs and almost no fixed-function state; the Harry Potter titles used much more.
Check these for any new title (a one-time `[metal]` log line reports border addressing, W-buffer depth and fog use):

- **Fixed-function lighting** (per vertex), including **emission from the vertex
  colour** for pre-lit rooms (`SET_COLOR_MATERIAL`).
- **Texgen** (eye/object-linear) and the **texture matrix** in the fixed-function vertex shader; projective lookups with
  q <= 0 must sample outside the texture (else mirrored shadow wedges behind the projector). Reflection, normal and
  sphere maps (0x8512, 0x8511, 0x2402) are generated too.
- **Texture border colour:** Metal samplers have only black/white borders. One title's shadow map uses grey `0x808080`.
  Fix: clamp-to-edge sampler, and the fragment shader returns `SET_TEXTURE_BORDER_COLOR` outside [0,1] (`nv2a_samp()`).
- **W-buffer:** `SET_CONTROL0` bit 16 (Z_PERSPECTIVE) means depth is w. Storing z/w makes distant decals z-fight, and
  post effects reading depth must treat it as linear. Check `control0` in the first draw logs (`0x0011xxxx`).
- **Fog unit** (xemu's formula). Linear fog with params 1, 1 (factor = coordinate) is already right; other titles need
  the full unit (shared, `RECOMP_MTL_FOG=0` for the raw coordinate).
- **Viewport constants:** `SET_VIEWPORT_SCALE` / `OFFSET` also load transform constants 58/59. XDK 5028 sets them only
  through those methods (newer XDKs also write the constants). **Check that a mirror actually runs: log it.**
- **No-alpha formats** sampled from render targets read alpha 1; 16-bit clear colours are packed (R5G6B5).
- **Surfaces:** a narrower UI clip must reuse the frame's surface, not create a new cleared one (black menus); surfaces
  at reused addresses whose guest bytes changed are stale.
- **Feedback copies:** make no copy for a stage the combiners never read ([Make it fast](#make-it-fast), step 6).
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
  (about 62 units a metre) needs `RECOMP_AO_NEAR` / `RECOMP_AO_FAR` per game; correct units darken the picture, so it is a
  taste call. In NFSU2 the pass shaded long flat road in hard bands and was removed from the
  menu; NFS Underground showed the same bands in its AO view (under an overpass, along the road) and lost the choice
  too (2026-12-17). Treat screen-space AO as a risk on racing games with long grazing surfaces.
- Post effects keyed on "3D scene" draw counts need per-game thresholds.
- **First frames in the top-left when going full screen:** `present()` read `drawableSize` before `nextDrawable`, and SDL
  resizes the layer on the main thread meanwhile. Lay the frame out in the drawable texture's own size (only visible on a
  real display).
- **Movies that freeze and jump:** the renderer's texture hash samples 256 dwords; a CPU-written linear texture (a VP6
  frame, 512x512) changed between the samples for up to a second in dark scenes. Hash linear textures in full. Check
  with screenshots every 0.2 s against the movie decoded by ffmpeg, not by eye.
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
  stale textures stayed (their size was never measured). Empty such a cache at each flip.
- **Texture formats without a decoder** upload as one flat colour, and a bump stage then reads that colour as data. The fill colour is magenta.
  Seen in HP1: the lake had no ripples but a constant offset. Cause: format 0x3A (swizzled A8B8G8R8, `Q8W8V8U8` in D3D) had no decoder. Shared
  now (`nv2a_texel.h`): 0x3A, 0x3B, 0x3C take the linear twins 0x3F, 0x40, 0x41; V8U8 (0x28) and L6V5U5 (0x27) too. For a new title run once with
  `RECOMP_TEX_STATS=1` (it names every decoded format) before reading shader code.
- **`D3DDevice_CopyRects` is a 2D blit in the push buffer** (classes NV062 for the surfaces, NV09F for the copy). An executor without them leaves
  every screen black that shows a copy of the last picture behind its menu (HP1's item and save screens). In the shared code (`nv2a_2d.c`): a
  source that is a render target is copied on the GPU and also goes back to guest memory. Clip one to one, make a target of the destination only
  for a copy of the whole surface, check guest spans in 64 bits.
- **Seams between 2D tiles:** a screen quad with coordinates 0 to 1 and WRAP addressing filters in the opposite edge. The game switch
  `nv2a_mtl_quad_clamp` clamps stage 0 of such a quad (Chamber of Secrets). It is a heuristic, so it is off unless a game turns it on.
- **Open: fog that the game writes to another component.** NFSU2's road program writes its fog value to `oFog.w`; the translator hands on `oFog.x`
  (`mtl_translate.c`), so the final combiner's fog value is 0 there. The emulator xemu takes the most significant component that is written.
  Reading `w` changed the road only slightly. **Not compared with a console and not changed**; it needs a check of every scene. It can touch
  every port with vertex-program fog.
- **The shared bloom starts at the first draw without depth test**, which it takes for the HUD. A game that draws its HUD with depth test never
  starts it: Futurama had 0 such draws in 272 sampled frames, so its Bloom row changed no pixel and was removed. Another threshold does not help;
  the renderer would need another mark for the end of the scene. In FlatOut 2 and Goblet of Fire bloom ran on a surface that is not
  shown. Prove a Bloom row by a picture with and without it.
- **HDR** (`nv2a_post.m`, `RECOMP_HDR=1`, a row that is off; not judged by eye on an HDR screen). Order: the main thread asks the screen and sets
  an extended colour space on the layer; only then the render thread changes to RGBA16Float. Without an extended space nothing may go above
  white. Highlights go up to twice white and stay 7 % under the screen's headroom (3 % was tried first: a 2.2 against a 2.4 curve cut them), and
  the headroom is read again every 30 pictures, because it follows the brightness. Warmth comes before the gamma look, saturation after it. The
  menu's shaders for both layer formats are built at start. All extra effects sit behind a function constant, so the default picture stays
  byte for byte the old one (`tests/post/run.sh` prints checksums).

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

## Picture faults and their causes

"Shared" = fixed in the shared code; look there first only if the port has an older kit. Rows without it are per game or open.

| Seen | Cause | Fix | More |
|---|---|---|---|
| Road, floor or a rug missing near the camera, or cut along a straight line | depth clamped per vertex, or the clip-range cull on an interpolated z/w | clamp per pixel; interpolate z*w and w (shared) | section 6, Depth |
| Distant decals flicker, posters fight with the wall | W-buffer stored as z/w; polygon offset not scaled with the render size | w / zmax; offset slope x scale (shared) | section 6 |
| Skinned characters invisible, 3D scene one flat colour | viewport scale and offset also load constants 58/59 | shared | section 6, Viewport constants |
| Black menus or message boxes | a narrower UI clip made a new, cleared surface | reuse the frame's surface (shared) | section 6, Surfaces |
| Black behind a menu that should show the last picture | 2D blit (`CopyRects`) not decoded | shared | section 6 |
| Black or teal ground, or a black mirror | render target read through a format without alpha; clear colour not in the surface's own format | alpha reads 1; decode the clear (shared) | section 6 |
| A menu shows white or grey blocks after another mode was played | a render target outlived its memory | drop it when the bytes under it change (shared) | section 6 |
| A magenta surface, water without ripples | texture format without a decoder | shared; log the formats | section 6 |
| Grey noise on water | PROJECT3D without the divide by q | shared | section 6, Texture shader modes |
| The same shadow on every plank; shadow wedges behind objects | texgen or texture matrix missing; projective lookup with q <= 0 | shared | section 6, Texgen |
| Dark squares under floor shadows; a shadow that slides with the camera | texture border colour (Metal has only black and white) | shared: clamp sampler, colour in the shader | section 6, Texture border colour |
| Shadows on walls and ceilings, no lock-on ring, light shafts as smears | immediate-mode batches taken as screen positions, or dropped | shared | section 6 |
| White walls, or pre-lit rooms dark | fixed-function lighting; emission from the vertex colour | shared | section 6 |
| Skin and robes blink | one image on two stages is squared by the title's own combiners | `nv2a_mtl_set_repeat_layer_fix(1)` per game | [HP3](../games/hp3-prisoner-of-azkaban-xbox.md) |
| An old subtitle stays, or a movie picture jumps back | sampled texture hash | hash P8 and linear textures in full (shared) | section 6 |
| Thin lines between 2D tiles | WRAP filters in the opposite edge | `nv2a_mtl_quad_clamp` per game | section 6 |
| Straight dark and light bands on flat road | the port's own ambient occlusion | row removed in the racing games | section 6 |
| Over-bright, "like HDR" | the title's scan-out gamma ramp was not applied | shared hook on the DAC palette load | [FlatOut 2](../games/flatout-2-xbox.md) |
| Sides beside a 4:3 page blink between old pictures (wide shapes) | the game draws the page without a clear | the first 4:3 page of a frame clears both strips | [Futurama](../games/futurama-xbox.md) |
| Sky beside a dark front end (wide shapes) | the game stacks 4:3 layers over a 3D sky | draw the front end 4:3 with bars | [CoS](../games/hp2-chamber-of-secrets-xbox.md) |
| HUD stays in the middle after a live shape change | the game calls its HUD shift only while its wide flag is set | keep the flag set, record the package at 4:3 | [NFSU2](../games/nfs-underground-2-xbox.md) |
| Objects light up or change shape as you come near | the game's own level of detail | a Detail Distance row where it can be proven | [NFSU](../games/nfs-underground-xbox.md) |
| An effect row changes no pixel | the pass runs on a surface that is not shown, never starts, or the shot was taken before it | see bloom above; `RECOMP_SHOT_PRESENTED=1` | section 6 |
| "Missing outlines", a hard light edge | often the game's own look | compare with a console video or an emulator **before** changing the renderer | [Futurama](../games/futurama-xbox.md) |

Before tracing the game's data, switch off every effect the port added, with the settings of the report. In NFSU2 the bands above were first
traced draw by draw to the road's baked vertex light, which is really in the data but was not the fault.

## Make it fast

**First measure, then change.** All numbers: M1 Pro unless stated.

1. **What limits it?** Run the same recorded scene at 1x and at the high scale, with nothing else running, and read frames, GPU ms and the busy
   threads (`RECOMP_FPS_LOG=1`, `RECOMP_FRAME_CSV`, `sample`).
   - Low at every scale, 1x too, GPU ms small: the CPU, mostly the push-buffer thread (step 5).
   - Falls with the scale: the GPU (steps 6 and 7). "Stuck at 30 fps" was this once: 60 flips a second at 3x, 43 at 4x with ambient occlusion on
     an M1 Max, and the uneven 60/30 pacing felt like 30. Measure with the player's own settings before looking for a frame cap.
   - The rate is right but it does not look smooth: pacing (step 3).
   - Single long frames: shaders on a first run (step 4), then waits in the kernel (step 8).
   - The game itself is slow while frames are even: a logic fault. A wrong flag join tripped FlatOut's quarter-speed mode and the game ran at 78 %.
2. **One game step for each picture (step lock).** Without it every other number moves from run to run. Section
   [Game clock and presentation](#game-clock-and-presentation). NFS Underground: 600 of 600 frames two vblanks apart at 30, one apart at 60.
3. **Even pictures on the screen (pacing, shared).** A steady 30 fps still came out as 3, 4 or 5 refreshes a picture on a 120 Hz panel. After: 4
   refreshes in 5,365 of 5,366. Same section.
4. **No skipped draws, no shader stalls (shared).** A draw waits for its shader inside one budget of 200 ms a frame that all draws share
   (`mtl_pipes.h`, given back at the flip). Programs and pipelines compile off the render thread, go into a record file and are all built before
   the game starts. Compile with MSL 3.0: 540 ms to 43 ms a shader. Underground, 95 s route, empty cache: 0 draws skipped, 71 waits, longest 152 ms;
   later runs 100 and 1 ms. A warm start builds 25 programs and 52 pipelines first. **Still open: the very first race on a new Mac.**
   Underground 2 had 4 frames over 40 ms in 40 s, the longest 213 ms, and none over 34 ms from the second start on; only shaders built
   at install would remove it. Test it with `RECOMP_MTL_COLD=1`, because macOS keeps its own shader cache.
5. **Less work for each vertex and draw (shared, `nv2a_pb_exec.c`, `mtl_render.m`).**
   - *Per vertex:* Chamber of Secrets' level 7 has about 640 batches of about 830 vertices a frame. The executor tested all 16 attributes of every
     vertex and copied each position with a variable-size `memcpy`. Now a mask of the attributes to convert is made once per batch, and
     positions are read by a constant size. Level 7 at 1x 30.5-33.5 to 59.8-59.9 fps, at 4x 29.8-43.9 to 59.1-59.7; level 10 31-55 to 58.6-59.9;
     the off-screen test 6.6 to 3.1 us a draw. Replay and pictures identical. Turning the W-buffer off did not help. Sign to look for: `sample`
     shows the game thread waiting for the push buffer (93 %) and the push-buffer thread in `send_raw` (70 %), with 9 % in the Metal draw.
   - *Per draw:* draws that differ only in constants are held and merged into instances (not when a draw samples its own target). Underground:
     2,507-2,630 draws become 1,379-1,498 calls a frame. No frame time gain was measured. When the 32 MB of
     staging memory of a frame are full, a spare of 72 MB made off the render thread takes over; with none ready the renderer flushes and waits, so
     no draw is lost (a `dropped` counter shows the exceptions).
   - *Culling:* batches that are fully off screen are dropped by running only the position part of the vertex program (`RECOMP_CULL`, checked with
     `RECOMP_CULL_CHECK=1`: 0 mismatches over three routes). Only 4 to 8 batches a frame go, **no time gain is measured**: do not count on it.
6. **Fewer passes and cheaper pixels (shared).**
   - *No feedback copy for a stage the combiners never read.* A render target left bound on an unread stage split Chamber of Secrets' frame into 136
     passes (6.8 GB of tile traffic): 24 to 60 fps with 4 passes.
   - *Pixel shader text chosen per draw* (`mtl_translate.c`, `draw_one`). One text per combiner state tested at run time what the draw's
     registers already say. Metal's safe math keeps every divide and test, and a shader with `discard` stops the GPU from skipping hidden pixels.
     So the CPU picks the text: no discard when no test can drop a pixel; with the full clip range compare z with w instead of dividing; no
     border test without border addressing; no divide by q when the vertex program never writes it; no clamp on the last combiner stage. The
     choice is part of the program key. Layer benchmark: opaque 3.52 to 0.66 ms, one blended 1920x1440 layer 0.198 to 0.060 ms. Goblet of Fire at
     3x: menu 12.6 to 6.4 ms, campfire 17.3 to 6.7 ms; the same recording at 4x 51-52 and at 5x 41-44 fps before, 60 at 3x to 5x after (4:3).
     Pictures bit for bit equal (`test_mtl_translate`). A run-time `if` around the divide did not help; depth clip mode and alpha mask made no
     difference in the benchmark. Other GPUs were not checked. `RECOMP_DRAW_STATS=1` counts the draws that can drop a pixel;
     `RECOMP_MTL_PLAIN_PIXEL=1` is the old text. It pays wherever screen-sized blended layers pile up (GoF's menu draws 55 screens a frame, the
     campfire 37).
7. **Measured scale caps.** After the steps above, time each Resolution Scale step in the heaviest recorded scene and offer as default only what
   holds. Say in the help what lies above: under a step lock a GPU that is late slows the whole game.

   | Game | Holds | Above it |
   |---|---|---|
   | NFS Underground, 30 fps | 7x (p99 33.5 / 33.7 ms) | 8x: 28 fps, 969 MB |
   | NFS Underground, 60 fps | 2x is the best measured, not clean | 4x dips to about 50 fps |
   | NFS Underground 2, 30 fps | 6x | 8x: about 29.4 fps, 1.2 GB |
   | FlatOut, FlatOut 2, 30 fps | 8x | 60 fps: 4x runs at 99 % speed, 8x at 86-97 % |
   | Chamber of Secrets, 60 fps | 7x | |
   | HP1, 60 fps | 3x | |
   | Goblet of Fire, 60 fps, 4:3 | 5x (default stops at 4x) | 6x and up not timed |
   | Futurama, 60 fps | 8x, provisional (single bad frames in 2 of 6 steps) | |

8. **Waits in the kernel (shared).** DPCs right after the ISR, USB passes when the driver asks, the wake hand-off, no `pthread_setcancelstate` per
   kernel call, guest registers in one thread-local block: section 5, "DPCs, OHCI and stutter". HP1: frames of 100 ms or more 54 to 10.
9. **App Nap.** macOS slowed installed games to 35-47 fps when nobody saw the window. The host holds an activity while the game runs (shared).

**How the two Underground games got their speed**, in this order: step lock; pacing; every draw waits for its shader; the per-vertex fix; then the
scale ladder with caps. Details: [Underground](../games/nfs-underground-xbox.md#how-it-got-its-speed) and
[Underground 2](../games/nfs-underground-2-xbox.md#speed).

**No measurable gain, so do not start here:**
- the stutter fixes of step 8 in the racing games: Underground had 5 to 15 flips of 50 ms or more before and 5 to 6 after, p99 33.5-33.9 ms both
  (five in each run were the test's own pictures); Underground 2 equal; Chamber of Secrets p95 0.7 ms better;
- instancing and off-screen culling (step 5), measured in calls only;
- in Underground 2 the whole step from version 0.2.4 to 0.2.5: 30.00 and 29.99 fps, 99 % within 33.7 ms;
- `-ftls-model=...` on macOS.

**Traps when timing:**
- `RECOMP_PB_EXEC`, which the host always sets, still turns the push-buffer trace on: one log line with `fflush` for each new put value it sees.
  Set `RECOMP_QUIET=1` in timed runs. (Its cost was not measured; in one 95 s run 10,243 of 14,981 log lines came from it.)
- A frame dump costs 370 to 430 ms. Never dump or take pictures in a timed run.
- A run in a throwaway `HOME` starts with an empty shader record: say whether a run was cold or warm.
- GPU time per command buffer overlaps once the GPU is the limit. Count each from the later of its own start and the previous one's end.

## Game clock and presentation

**Step lock** (`engine/src/common/steplock.c`, shared). A title that makes its game step from the measured frame time (`dt`) follows the Mac: the
physics differ from run to run and with every hitch. The pattern: hook the step function's `dt`, give every step the console's own frame
time (the title's flip interval in NTSC vblanks of 1001/60000 s), keep the title's own arithmetic for ticks, and pace the
flips to the vblanks the steps owe (late: one vblank until caught up; more than 4 steps behind: give up and pause, never
burst). Zero the title's rounding carries before a race so every race starts in the same phase. In the title's race, also
route the few counter reads that feed game state (effect seeds, frame deltas) to a counter driven by the steps, as an
**allow-list** found by tracing; all other reads keep the real counter. A constant-`dt` variant (60 fps) can be offered
as a tweak that changes physics (NFSU: 1-3 %). Prove it with a fixed random seed, a step-indexed pad script and logs of
every car compared word by word, including a run with host stalls
([games/nfs-underground-xbox.md](../games/nfs-underground-xbox.md#game-clock-the-xbox-step-lock-2026-12-15)).

What each port still had to find out for itself:
- **What moves the counter.** FlatOut: moving it at each present let a host-dependent number of presents fall between two reads of the race
  loop's stopwatch; the race at 4x was 10 ms ahead at batch 23. Counting at the GPU trap and at Swap both failed. Each read by the loop's **own**
  frame clocks now adds one present interval, and presents only serve the 2 s rule. After that 1x, 4x and a 400 ms stall are identical over 3,019
  batches. Check which function really presents: the hooked Swap was not on this title's path.
- **A title without a frame site** passes address 0, which means "none" (shared, `test_steplock_site`). Before, every timer read counted as a
  frame and Futurama ran at three times its speed.
- **A read of a wait loop** gets time too (`sl_lock_wait_read`), or the wait never ends.
- **Proof runs only:** `sl_lock_follow_real(0)` from the origin on. The rule "2 s without a present: follow real time" turned a 4.8 s load into 286
  vblanks of game time on a busy Mac. `sl_lock_set_tsc` gives the counter the same value at the origin in every run. Move the APU with the
  passes too (section 5, Sound).

**Even pictures (`mtl_pace.c`, shared).** Seen: a steady 30 fps came out as 3, 4 or 5 refreshes a picture on a 120 Hz panel. `RECOMP_PRESENT_LOG`
(time handed over, vblank, target, shown) showed two causes:
1. The flip reaches Metal just after the emulated vblank. "Show as soon as possible" puts the picture at the first refresh after its GPU work,
   and that work varies.
2. The phase lock took its error **modulo the 60 Hz vblank**, while pictures land on both phases of a 120 Hz panel. It read 4 to 8 ms that never
   settled and kept moving the vblank.

Fix: show each picture `lead` refreshes after its **own** vblank with `presentDrawable:atTime:`; round the time to the panel's grid, counted from the
last `presentedTime`; take the phase error modulo the **refresh** period, from the screen's highest rate. `lead` starts at 2, grows by one at the
third late picture within 60, goes to 4 at most, and shrinks after 90 pictures that were ready a refresh early. A ProMotion panel shows a
picture at its own next step after the time asked for (0.6 ms early to 3.4 ms late), so a time off its grid comes out early or late by turns.

| M1 Pro, 120 Hz, seeded Underground race | Before | After |
|---|---|---|
| 30 fps: refreshes a picture | 3: 654, 4: 4,244, 5: 396 | 4: 5,365 of 5,366 |
| 30 fps: p95 / longest | 37.5 / 79.2 ms | 33.3 / 33.3 ms |
| 60 fps: refreshes a picture | 1: 485, 2: 10,176, 3: 242 | 2: 10,903 of 10,905 |
| Phase error, mean | 6.0-6.3 ms | 0.01 ms |
| Vblank to screen, p50: 30 / 60 fps | 15.4 / 24.0 ms | 24.8 / 32.7 ms (the price) |

Whole refreshes without rounding to the grid did not help (30 fps: 3: 528, 5: 305). A lead that only grows adds delay for good: Azkaban's went from
41.4 to 24.8 ms once it could shrink. Flips, step count and game are unchanged. Not measured: a 60 Hz panel, an external display.

**Movies.** An XMV picture is due by D3D's vblank count while the sound follows real time: use `games/common/movie_clock.h` (section 6). A movie also
waits for the even TV field. The field pin turns with each vblank, but at a steady 30 fps every read can fall on an odd one: an even vblank
**between** two reads counts too (Futurama; found by reading, not seen).

## 7. Input

- **LB = White, RB = Black** (as xemu does); keyboard Q = White, E = Black.
- **Stick range:** a fixed 0.65 range made a 65 % push read as full (92 % of moving stick readings at full in one log, the walk band squeezed into a
  small part of the travel). The shared pad code can learn the travel instead, for each of 8 directions and never below 0.60
  (`overlay/input/input_map.h`). Each game chooses it with `int game_stick_range(void)` in `games/<id>/game.c` (required). Chamber of Secrets turns
  it on (its run needs the stick at the edge); the others get the stick as the pad reports it. `RECOMP_STICK_RANGE=0/1` overrides it for an A/B test.
- Controller events latch presses until the next read, and a press is held for at least 2 game reads
  (`RECOMP_PAD_MIN_READS`): 17 ms taps were lost.
- **No dead zone of ours:** the games have their own, so the shared code sets it to 0. (The 0.1.x engines had a radial one of about 11 %.)
- **Only the event-pumping (main) thread may enumerate, open or close pads.** sdl2-compat rebuilds one unlocked global pad
  list; a game-thread rescan double-freed it when a pad went to sleep (SIGABRT seen only in a clean-install run).
  `xbox_input_rescan()` runs on the main thread; stress with `RECOMP_PAD_HOTPLUG_TEST=<ms>`.
- **XInput:** some titles never call XInputOpen on the emulated USB pad; replace XInitDevices / XInputOpen / Close /
  GetCapabilities / GetState / SetState with a direct design fed from `usb_gamepad_report`. SetState completes at once.

**USB done queue.** If the guest's USB driver uses a host-controller model (OHCI), keep the done queue as the real
controller does: completed descriptors are pushed to a held list, `HcDoneHead` survives the guest's WDH acknowledge, and
the list is published to the HCCA only while WDH is clear. The guest's write-1-to-clear of `HcInterruptStatus` and the
controller thread's sets race: use atomic set and clear. A short IN transfer without bufferRounding completes with DATA
UNDERRUN (9); the descriptor read during enumeration shows it once, which is normal. Run the interrupt service routine
under the guest lock and pin its thread as an interrupt thread.

**`RECOMP_PAD_SCRIPT` takes up to 1024 steps** (since 2026-12-22; a longer or malformed script is refused, older trees cut
it after 64 without a word). Check the log's "script with N step(s)" line against the steps you meant.

## 8. Tools and switches

The engine reads `RECOMP_*`; the game layer and the menu read `<PREFIX>_*`, where `<PREFIX>` is the game's own (`NFSU2`, `HP1`, `FO1`, ...).

| Switch / tool | What |
|---|---|
| `tools/play.sh`, `tools/record_play.sh`, `tools/record_race.sh` | dev build in a window; play once and record, then replay |
| `tools/smoke.sh` | 75 s boot, START presses, last frame not black |
| `tools/seedcheck.py`, `immscan.py`, `ptrscan.py`, `stubcheck.py`, `switchaudit.py`, `sigmatch.py`, `seed_icalls.sh`, `relift.sh` | sections 2 to 4 |
| `RECOMP_PAD_SCRIPT`, `RECOMP_PAD2_SCRIPT` | scripted pad, `<ms>:<button>:<hold>`; sticks `lsl lsr lsu lsd rsl rsr rsu rsd` (they also drive title menus) |
| `RECOMP_PAD_PRESS=0x10,2500,200` | repeated press (smoke test) |
| `<PREFIX>_PAD_RECORD=<file>` / `<PREFIX>_PAD_REPLAY=<file>` | pad input by game step: played once, replayed in tests. A replay counts only when its step log matches the recording's. A lifter fix that changes game logic invalidates older recordings |
| `RECOMP_GL_DUMP=<prefix>,<n>`, `RECOMP_GL_DUMP_AT` | frame dumps (`RECOMP_FB_DUMP` is black under Metal); sparse only, 11 to 20 MB each at 3-4x |
| `RECOMP_GL_DUMP_SURF=<va>,...` | dump render targets (shadow maps) |
| `RECOMP_SHOT_DIR` + `RECOMP_SHOT_EVERY=<s>`; `RECOMP_SHOT_PRESENTED=1` | pictures of the shown frame; with `PRESENTED` after anti-aliasing, gamma and effects. Needed to prove any picture row: FlatOut's Anti-Aliasing "changed no pixel" in shots of the render target |
| `RECOMP_PB_EXEC_VERBOSE` + `RECOMP_TRACE_FLIP=<n>`; `RECOMP_FFP_TRACE` | batches from flip n; matrix and first vertices of fixed-function batches |
| `RECOMP_MTL_TRACE=<n>`, `RECOMP_PASS_TRACE=<frame>`, `RECOMP_SURF_LOG=1`, `RECOMP_GL_TRACE` | draws, passes, surfaces and creations in the Metal renderer |
| `RECOMP_MTL_SKIP_FILE=<path>` | leave draws out while the game runs, to find the one that paints a wrong area |
| `RECOMP_TEX_STATS=1`, `RECOMP_TEX_DUMP`, `RECOMP_TEX_CHANGES=1`, `RECOMP_MTL_BUMP_LOG=1`, `RECOMP_MTL_PROBE=1` | decoded formats; decoded textures; textures that change; bump and dot stages; writes under a render target |
| `RECOMP_DRAW_STATS=1` | draws and layers, and how many can drop a pixel |
| `RECOMP_FPS_LOG=1`, `RECOMP_FRAME_CSV=<file>`, `RECOMP_PRESENT_LOG` | frame-time histograms, one line a frame, the way of each picture to the screen |
| `RECOMP_HITCH_PROF=<file>` | every thread's stack each millisecond of a late frame. It starts at 1.5 picture periods and reports from 3 (25 and 50 ms at 60 fps, 50 and 100 ms at 30) |
| `RECOMP_MTL_COLD=1`, `RECOMP_MTL_COMPILE_WAIT=<ms>` | compile as on a new Mac; the per-frame wait budget (200) |
| `RECOMP_WATCHDOG_SECS=<s>`, `RECOMP_EVT_TRACE` | the main thread's guest stack mid-run (find the wait loop); every NtSetEvent and wait |
| `RECOMP_PEEK`, `RECOMP_POKE=<va>:<value>`, `RECOMP_KERNEL_WATCH=<va>` | print or set guest words; a word before and after every kernel call |
| `RECOMP_WATCH` | **does not work on the Mac** (it needs the Windows exception handler and says "not armed"). See below |
| `RECOMP_AUDIO_DUMP=<file>,<start>,<secs>`, `RECOMP_APU_VOICE_LOG` | exact output PCM; one line per voice event (on, off, pause, packets, end) |
| `RECOMP_APU_BIN_STATS=1` | every 5 s the busy mix bins' RMS and the folded level; each voice's routes; voices past full scale |
| `<PREFIX>_OVERLAY_SCRIPT`, `<PREFIX>_OVERLAY_SHOT` | drive the settings menu, take its picture (works with the menu closed and the display asleep) |
| `RECOMP_PAD_HOTPLUG_TEST=<ms>`, `RECOMP_TIMER_DROP_TEST=<s>` | a virtual pad comes and goes; one lost timer signal |
| wild-call log | prints the guest return address, registers and the last 16 indirect targets: names the culprit |

Switches of the 0.1.x engine that no longer exist (`RECOMP_DRAW_LOG`, `RECOMP_DRAW_TRACE`, `RECOMP_MTL_SKIP`, `RECOMP_STAGE_TRACE`,
`RECOMP_LIGHT_TRACE`, `RECOMP_VS_DUMP`, `RECOMP_DL_CONST`, `RECOMP_PATH_STACK`, `RECOMP_SPLIT_WHO`, `RECOMP_BLIT_LOG`, `RECOMP_SUBCH_TRACE`)
still stand in older notes. What they did is worth writing again when a fault needs it: one line per draw, a filter by draw number, and the
render-pass splits by return address.

**Watching a memory page.** Apple Silicon protects whole 16 KB host pages. A watch that works (Azkaban 0.1.x, a test tool that is no longer in
the port): `mprotect` the host page that holds the value, take SIGBUS **and** SIGSEGV with an own `sigaction` handler, name the lifted function
by `dladdr` of the host pc, open the page, and protect it again at the next vblank. Three other guest pages share the host page, so filter by
address; hand other faults to the previous handler. It misses writes made while the page is open.

**Freeze and tweak** (a test tool NFS Underground 2 had during its migration; not in the shared code). With a replay, the game thread stops after a
race step and the renderer runs the last frame's methods again on its own thread. A control file, read again whenever it changes, hides, isolates or
picks draws, shows one combiner input instead of the result (`view=v0|v1|t0..t3|fog|a|white`),
forces blend, depth test, depth write or fog, sets a vertex constant, pokes guest memory, writes a shot and steps one
step. It finds a draw-level cause without a restart per try, and the step log stays the same. A poke to vertex data may not show while it is cached.

## 9. Pitfalls (each cost a run)

- `RECOMP_FB_DUMP` is black under Metal (reads guest memory); use `RECOMP_GL_DUMP`.
- zsh doesn't word-split `$VAR` commands; `$t:a` in a script loop is a modifier (write `${t}`); `env -i` PATH lacks
  `/usr/sbin` (sysctl).
- Files written by some tools aren't executable (installer app "Permission denied"): `chmod +x`.
- Empty disc files collide by SHA-1 with empty `__init__.py` (no-game-code test).
- Lifted chunks have only about 250 functions each: thresholds in tests must be low.
- `git apply` aborts everything on a binary hunk without `--binary`.
- A record patch containing Dear ImGui is 3.6 MB (publish check: 2 MB): leave vendored third-party code out of the record.
- SDL's app menu already has a dead Settings... item: take it over (`apple_menu.m`).
- **No screenshots with the display asleep:** `CAMetalLayer nextDrawable` returns nil. `present()` composes into an offscreen texture when
  `RECOMP_OVERLAY_SHOT` is set (the host sets it with `<PREFIX>_OVERLAY_SHOT`).
- **Compare pictures only from runs made alone on the Mac:** reflections and light glows followed host load (up to
  0.37 % of pixels) in races whose step logs were identical (NFSU2).
- Stale upstream clones kept for reference can hold older code: grep `engine/` only.
- Frame dumps fill the disk fast; a full disk makes later dumps black and truncated. Delete `build/t/*` and
  `build/cleaninst` after use.
- Running 6 instances in parallel is a good way to shake out races (and slows each one).

**Fixed in the shared code; check them in a port on a plain xboxrecomp** (found 2026-12-15): the endless loop at boot with `RECOMP_EXT_VMA=1`
([Memory](#5-kernel--xapi-pitfalls), the host's memory query), and AC'97 plain mode, which unmapped the APU's 512 KB registers (meant for the Windows
fault trap) so that the lifter's block copies crashed on them.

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
