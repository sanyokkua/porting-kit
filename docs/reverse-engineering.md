# Reverse engineering: tools and practice

What to use to read a console executable, name its functions, find a game variable, and make sure no code was missed.
Used from phase 2 of [process.md](process.md). Research before this: [preparation.md](preparation.md). Concepts of the
recompiled output: [recompiler-and-runtime.md](recompiler-and-runtime.md).

Checked 2026-11-29. *(unverified)* marks claims from search snippets, not read sources.

## 1. Disassemblers and loaders

| Target | Tool | Gives | Notes |
|---|---|---|---|
| Xbox (XBE) | [ghidra-xbe](https://github.com/XboxDev/ghidra-xbe) | XBE loader; recovers XDK library symbols by pattern matching against XbSymbolDatabase | no licence file in the repo |
| Xbox 360 (XEX) | [XEXLoaderWV](https://github.com/zeroKilo/XEXLoaderWV) | XEX loader; function entries from `.pdata`; reads PDB/XDB and MAP files; applies XEXP delta patches; optional RTTI | Ghidra-version compatibility is not guaranteed: **record the Ghidra version you tested** in `docs/RESEARCH.md` |
| PS2 (ELF) | [ghidra-emotionengine-reloaded](https://github.com/chaoticgd/ghidra-emotionengine-reloaded) (Apache-2.0; based on beardypig's loader) | R5900 instruction sets (MMI, VU0 macro mode), a STABS analyzer for `.mdebug` (types, functions, globals), PCSX2 save-state import, a constant-reference analyzer | VU1 microcode is not covered by the CPU model |

Ghidra versions used by our ports are not recorded here (not measured); pin and write down the version you use.
IDA Pro and Binary Ninja also work for these targets; this kit has no tested loader setup for them *(unverified)*. The
function lists the recompilers need can come from Ghidra exports (PS2Recomp has an export script; XenonRecomp reads
`.pdata`): see [platforms/ps2.md](platforms/ps2.md) and [platforms/xbox360.md](platforms/xbox360.md).

## 2. Naming SDK and library functions

Most code in a console game is SDK, CRT and middleware. Naming it first makes the game's own code stand out.

- **Signatures:** XbSymbolDatabase (OOVPA patterns for XDK libraries; used by ghidra-xbe), Ghidra Function ID databases
  built from libraries you have (`ghidra-fid-generator`, last updated 2020), IDA FLIRT, Ghidra BSim *(fuzzy matching;
  unverified here)*. Our own ports match XDK glue by **masked byte signatures** between two ports ([platforms/xbox.md](platforms/xbox.md)).
- **Library version table (Xbox):** the XBE header lists library names and versions, which tells you which signature
  set to load.
- **Type recovery from headers:** [xbox-includes](https://github.com/mborgerson/xbox-includes) (GPL-2.0) has Xbox
  kernel and XDK headers for Ghidra's parser; import them to get structs for kernel calls.
- **Strings and asserts:** assert messages and log text name functions.
- **Another game on the same SDK:** fingerprint constants, call shapes and unique immediates (see
  [strategy.md](strategy.md)).

## 3. Emulator debuggers as reverse-engineering tools

An emulator that runs the game is a free debugger, trace tool and oracle. Use them; they are read-only for your
purposes.

| Emulator | Feature | Use |
|---|---|---|
| PCSX2 (PS2) | Built-in debugger: disassembly, registers, memory, breakpoints (needs "Show Advanced Settings"); [docs](https://pcsx2.net/docs/advanced/debugger) | Find who touches a variable; watch IOP/EE state |
| xemu (Xbox) | GDB stub: `-s` opens it on localhost:1234, `-S` starts halted ([debug docs](https://xemu.app/docs/dev/debug/guest/)); QEMU trace backend (build with `--debug --enable-trace-backends=simple`, or use `trace-event` in the QEMU monitor) | Attach a debugger, break at an address, read memory |
| Xenia (Xbox 360; needs Windows or Linux, does not run on macOS; active fork [xenia-canary/xenia-canary](https://github.com/xenia-canary/xenia-canary)) | Instruction tracing: ITRACE and DTRACE compile-time defines, `--store_all_context_values`, TARGET_THREAD, `--break_on_instruction=0x...`; GPU: `--dump_shaders=<path>`, F4 capture with `--trace_gpu_prefix`, `--trace_gpu_stream`, `xe-gpu-trace-viewer` replays a captured frame | Compare a register trace against your runtime; look at one frame's draws and shaders |

Limits: emulators have their own bugs; xemu's GDB stub can be scripted, but an emulator cannot be driven headless for pad input or frame capture; a reference frame is evidence,
not truth ([testing-and-debugging.md](testing-and-debugging.md)).

## 4. Finding a game variable

Typical targets: a frame limiter, the camera, the aspect ratio, a cutscene flag, the draw distance.

1. **Cheat databases, trainers and mods** for the same game and region give candidate addresses. Verify in the binary:
   find the code that reads it, check the region and build match.
2. **Memory search in an emulator:** change the value in game, search for the changed/unchanged value, narrow, then set
   a write watch.
3. **Read/write watches in our runtime:** compile-time or env switches that print the guest address of the code that
   reads or writes an address ([testing-and-debugging.md](testing-and-debugging.md)). A write watch on a bad value names
   the culprit directly.
4. **Immediates and data references:** search the disassembly for the address as an immediate or a pointer; follow xrefs
   up to the function that owns it.
5. Record each address with region and build in `docs/games/<game>.md` once confirmed.

## 5. Matching-decomp tools (optional)

Matching decompilation projects (which recompile source to byte-identical output) are a **reference**, not our method.
They help understand code and give names. Useful tools: [splat](https://github.com/ethteck/splat) (split a binary into
asm and assets), [objdiff](https://github.com/encounter/objdiff) (compare object files), decomp.me (shared scratch
sheets), [m2c](https://github.com/matt-kempster/m2c) (asm to C, MIPS/PPC), decomp-permuter. decomp.dev is sunsetting:
do not rely on it. A decomp of the same game, if one exists, often has a symbol map you can port by address
([preparation.md](preparation.md)).

## 6. Code versus data

A recompiler turns every byte it believes is code into C. Data inside the code range (jump tables, literal pools,
padding, tables of function pointers) must be left alone.

- Mark jump-table data, literal pools and `invalid_instructions` (known non-code 32-bit words such as exception-handler
  data and padding, with how many bytes to skip when one is met; jump tables have their own entries) per binary
  (config file, see [recompiler-and-runtime.md](recompiler-and-runtime.md#5-per-binary-configuration)).
- Data that decodes as valid instructions is the common trap: switch-table data decoded as `mov edi, edi` produced a
  false function start ([platforms/xbox.md](platforms/xbox.md)). Padding (`int3`, `nop`) separates functions; do not
  seed inside it.
- Bytes past a section's raw size are data.
- Exception-handling data sits before functions on Xbox 360 (8 bytes before C++ exception functions;
  [platforms/xbox360.md](platforms/xbox360.md)).
- Static recompilation cannot follow an indirect jump without help and cannot reliably tell code pointers from data
  (a known limit; see the academic and hobby sources in [references.md](references.md)). That is why every port keeps a
  runtime check (section 7).

## 7. Finding used and unused code

A recompiled game fails silently when a function was never lifted: a stub does nothing, an indirect call into missing
code is skipped. "No code missed" is a measured property, not a belief.

### Static discovery sources

| Source | What it gives | Platforms |
|---|---|---|
| Entry point and **call graph** | Everything reachable by direct calls | all |
| **`.pdata` unwind info** | Exact function starts and sizes (the primary source) | Xbox 360 |
| **Call targets** (`call`, `bl`, `jal`) | Functions that are called directly | all |
| **Jump-table patterns** | Targets of `switch` code: `mtctr r0` ... `bctr` on PowerPC (XenonAnalyse), bounded index + table load + `jmp` on x86, `jr` through a table on MIPS | all |
| **Relocations** | Pointers in data and code | PS2 overlays, anything with relocs |
| **Ghidra export** | Function list and symbols to a TOML/CSV (PS2Recomp's preferred path for stripped retail games) | PS2, any |
| **Gap sweep** | Walk the code range past padding after each function end and look for prologue-like starts that nothing references | all |
| **Vtables and function-pointer tables** | Scan data for dwords that point into code at a plausible start (also `immscan`: functions referenced only by an immediate, such as callbacks and static initializers) | all |

Each source has false positives (data that decodes as code, interior jump targets). A candidate must be a real
**function start**: after padding or a return, referenced as data, or observed at run time. Seeding every candidate
splits functions ([platforms/xbox.md](platforms/xbox.md) section 3, which also lists our `seedcheck`, `stubcheck` and
`immscan` tools).

### Dynamic coverage

Static work is never complete. Add a run-time net:

- **Resolve indirect calls through a lookup table** and, on a miss, log the target and the caller. Keep a **ring buffer**
  of the last N targets (a crash log then names the culprit) and a **counter** of misses.
- **Log unhandled-instruction markers** when the recompiler cannot lift an instruction: emit a comment such as
  `/* mnemonic */` or a call to a loud function, and grep the generated output for it.
- **Emulator traces:** run the same scene in the reference emulator with tracing to collect executed addresses, then
  seed what you lack.
- **Guard bad pointers:** an early-out for obviously garbage targets (zero, unaligned, outside the code range) keeps one
  corrupt vtable from hiding the real bug.
- Beware the hardest bug of this class: a **stubbed constructor** leaving a corrupt vtable and a crash far away.

### Acceptance criterion

> **N seconds of scripted play, zero unexplained misses (unresolved indirect calls), zero unhandled-instruction markers
> in the generated output; every known miss (e.g. garbage-pointer early-outs) is listed in PORTING.md.**

Pick N per port (a public Xbox recomp used 90 s of running without faults) and script the same path every time
(boot, menu, a level, a cutscene). Wire it into the smoke gate ([testing-and-debugging.md](testing-and-debugging.md)).
Then add each scene a tester reports as broken: coverage is per scene played, not global. Run it again after every
re-lift, because a changed function list can move a stub onto real code.

How our Xbox ports do this: `seed_functions.json` seeds, `stubcheck.py` classing every stub (BOUNDARY, code, mid-insn,
data) and failing the relift while a stub sits on real code, `[ICALL] Failed to resolve` log lines, `immscan`, and
`tools/seed_icalls.sh` to seed from observed targets ([platforms/xbox.md](platforms/xbox.md)). Known pitfalls:
[pitfalls.md](pitfalls.md) (code coverage).
