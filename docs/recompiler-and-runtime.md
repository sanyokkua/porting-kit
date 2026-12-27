# Recompiler and runtime: shared concepts

What every static-recompilation port shares, whatever the console. Concrete examples are in the platform files:
[platforms/ps2.md](platforms/ps2.md), [platforms/xbox.md](platforms/xbox.md), [platforms/xbox360.md](platforms/xbox360.md).
Comparison with other public projects: [strategy.md](strategy.md). Finding code: [reverse-engineering.md](reverse-engineering.md).

Checked 2026-11-29 against public READMEs and docs of N64Recomp, XenonRecomp, PS2Recomp, xboxrecomp and others
([references.md](references.md)). Claims about other projects' internals are as their docs state them; *(unverified)*
marks what we did not confirm.

## 1. The split

| Part | Does | Runs |
|---|---|---|
| **Recompiler** | Reads the executable plus a per-binary config and writes C/C++ (one function per guest function, one statement per guest instruction) | Once, at install time on the player's Mac |
| **Generated code** | The game's logic, literal translation | Native, compiled by clang |
| **Runtime** | Everything the console provided: memory, kernel/OS calls, threads, GPU, audio, input, disc, saves | Native, always |
| **Hooks and patches** | Game fixes and tweaks | Native, compiled with the runtime |

Only the CPU is replaced. Kernel behaviour and GPU emulation are usually **borrowed from emulators** (xemu's NV2A,
Xenia's kernel, PCSX2's instruction semantics): read their source for each missing behaviour.

## 2. Guest state and memory model

- **State:** registers in a struct passed as the first argument; the memory base pointer as the second (XenonRecomp's
  shape; N64Recomp passes a context pointer). The compiler keeps hot registers in host registers.
- **Memory:** one host region large enough for the guest address space; guest address + base = host address. Mac
  Apple Silicon: reserve with `mmap`, no 32-bit address trick.
- **Real aliased mirrors.** Consoles map the same RAM at several addresses (Xbox RAM wraps modulo 64 MB; PS2 RAM is
  also visible through the uncached and uncached-accelerated segments at 0x20000000 and 0x30000000; the PS2 scratchpad
  is a separate 16 KB memory, not an alias; the xboxrecomp docs say writes must alias). Copying is wrong: use real aliasing
  with file mapping or Mach `vm_remap` on macOS.
- **Byte order.** Xbox 360 is big-endian: byte-swap on every load and store, and keep vectors consistent as whole
  16-byte registers. Xbox (x86) and PS2 (MIPS little-endian) need no swap.
- **`volatile` for guest memory accesses** so the host compiler cannot reorder or merge them (XenonRecomp marks them so).
- **Memory ordering.** ARM64 is weakly ordered, and so is PowerPC; x86 (original Xbox) is the strongly ordered (TSO)
  case. On Xbox 360 the breakage we saw came from how barriers (`sync`, `lwsync`, `eieio`) are lowered (how XenonRecomp
  lowers them: *unverified*) and from threads the console kept on one hardware thread now running in parallel. Use
  acquire/release for guest memory as an A/B switch and keep it where needed ([macos.md](macos.md),
  [performance.md](performance.md)).
- **MMIO** (hardware registers, GPU FIFOs, XMA) is not plain memory: route it to the runtime. XenonRecomp lists MMIO as
  unsupported for XMA.

## 3. Control flow

| Guest construct | Recompiled form |
|---|---|
| Direct call (`call`, `bl`, `jal`) | A C function call |
| Tail call / jump to another function | A call followed by return |
| Delay slot (MIPS) | Duplicate the slot's instruction on both paths (N64Recomp) or move it before the branch where safe |
| Jump table (`switch`) | A C `switch`; the table's bounds come from the analyser or the config |
| Return address | Push the console's real one: `ret` never reads it, but guest code does (`__SEH_prolog`, `_alloca`, "who called me") |
| Indirect call (`jalr`, `bctrl`, `call reg`) | A lookup of guest address to host function: a sorted table, a **perfect hash** (XenonRecomp indexes by address*2 in the base mapping), or a runtime section table (N64Recomp `LOOKUP_FUNC`) |
| Unresolved target | A loud log with ring buffer and counter ([reverse-engineering.md](reverse-engineering.md) section 7); never silent |
| `setjmp` / `longjmp` | Redirect to native `setjmp`/`longjmp` or a runtime model; find the helpers by pattern and list them in the config |
| SEH / C++ exceptions | Per-title: detect the prolog/epilog helpers (x86 `__SEH_prolog`) and bridge the frame pointer: `ebp` is a local of each lifted function, so the helper hands its value over in a shared variable (`g_seh_ebp`). The chain at `fs:[0]` is kept only so that the stack looks right; nothing walks it. Leave faults alone that the game catches itself ([pitfalls.md](pitfalls.md#code-coverage-recompilers-miss-code)); C++/SEH exceptions (unsupported in XenonRecomp) |
| Callbacks from the runtime into guest code (APCs, DPCs, threads) | Save and restore the caller's registers around the guest call |
| Self-modifying code, overlays | Overlays: a loaded-section table and relocations (N64Recomp). Self-modifying code is out of scope |

Interior jump targets (a `jcc` into another function) are aliases or real function starts, not new functions
by default ([platforms/xbox.md](platforms/xbox.md) section 3).

## 4. Floating point and SIMD semantics

The most common source of "the maths goes wrong" bugs:

- **x87 (original Xbox):** 80-bit extended loads and stores must keep 80 bits (a lift that treated `fld tbyte` as a
  4-byte float broke `asin(±1)`). Transcendentals need a pinned model tested against real Intel results. Games set the x87
  control word to `0x23F`: precision control (bits 8-9) = 10b = 53-bit double precision, all exceptions masked,
  round to nearest; model it, do not assume single precision. Compares must set ZF/PF/CF for `lahf`, and C3, C2 and C0 together for a NaN.
- **Denormals:** the PowerPC FPU keeps them, VMX flushes them to zero. XenonRecomp toggles the flush per instruction
  class. ARM64 host: set the FP control register accordingly.
- **Saturating and rounding:** VMX saturating ops (`vaddsws`...), rounding modes, `NaN` and `inf` handling differ per CPU.
- **VMX128 / SSE / VU:** XenonRecomp maps VMX to x86 intrinsics, and to ARM64 through SIMDe; whole 16-byte registers are
  stored reversed on a little-endian host. PS2 VU0 macro mode and VU1 microcode are separate programs (generic PS2
  recompilers also emulate them).
- **Flags of the translated C++:** `-fwrapv`, `-ffp-contract=off`, `-fno-strict-aliasing`, on every console: the console's integers wrap and its results are
  rounded after each operation.
- **Fast enough and exact:** find the common case that needs no special rule before you give up exactness
  ([lessons learned](lessons-learned.md#measuring-performance-and-stutter)).
- **Test every instruction with an independent model** ([testing-and-debugging.md](testing-and-debugging.md)). Edge
  values: zero, -0, denormal, NaN, inf, max.

## 5. Per-binary configuration

Keep everything specific to one executable in a config file (TOML in N64Recomp, XenonRecomp and PS2Recomp; JSON in
our Xbox stack), not in the recompiler:

- function boundaries (from `.pdata`, Ghidra, the analyser) and manual additions
- **stubs** (return 0/1/arg, skip) and **skips** for functions the host replaces
- **instruction patches** (one instruction to another)
- jump-table descriptions
- register-helper addresses (`savegprlr` / `restgprlr`, `savevmx`)
- `setjmp`/`longjmp` addresses
- `invalid_instructions`: known non-code 32-bit words (exception-handler data, padding) and how many bytes to skip when
  one is met, e.g. `{ data = 0x831B1C90, size = 8 }`; jump tables have their own entries
- title-update (XEXP) application
- addresses are **not portable across regions or builds**: keep one config per build

## 6. Never hand-edit generated code

Never hand-edit generated output: it is regenerated every install. Last resort: a scripted post-lift patch kept in the
repo and re-run on every lift (Chamber of Secrets 0.1.x did; the shared lifter made it needless). Normal fixes live outside the output:

- **Hooks by weak symbol:** each recompiled function is a weak symbol with an `__imp__` alias, so a strong definition
  overrides it and can still call the original (XenonRecomp). On Mach-O an undefined weak reference cannot link: give
  optional hooks weak no-op *definitions* ([strategy.md](strategy.md)).
- **Mid-asm hooks:** call a native function at an instruction address (`[[midasm_hook]]` in XenonRecomp).
- **Patch libraries:** N64Recomp patches are C compiled to a MIPS ELF, recompiled in single-file mode and linked over
  the originals: fast iteration.
- **Instruction patches in the config**, with tests ([testing-and-debugging.md](testing-and-debugging.md)).
- **Post-lift patch scripts** (the last resort above) are part of the kit and run after each lift.

## 7. Optimisation: off until it works

Start with the literal translation. Later optimisations assume things (ABI compliance, no exceptions, link register and
non-volatile registers as locals) that break on odd code; XenonRecomp's Unleashed port saw about 20 MB smaller output
and several ms faster with them. Enable after the game works, and keep a switch to turn them off when hunting a bug.
Compile time on the player's Mac decides whether install-time compile is practical: measure
([platforms/xbox360.md](platforms/xbox360.md#9-compile-time)).

## 8. Runtime pieces

| Piece | Notes |
|---|---|
| **Kernel / OS HLE** | Re-implement the imports the game uses: threads, events, semaphores, timers, files, virtual memory, saves. Boot with stubs and fix one crash or log line at a time. Weak stand-ins for every imported call let a program link on the first day; each logs its name once |
| **Threads** | One host thread per guest thread. The console may have run several on one hardware thread: ordering assumptions break ([macos.md](macos.md), [pitfalls.md](pitfalls.md)) |
| **Timing and vsync** | Drive the game's frame clock from the host display; keep game time and wall time consistent; a forced frame rate can change physics ([performance.md](performance.md)) |
| **GPU** | See below |
| **Audio** | A software model or a ported emulator core feeding an SDL audio stream; compare PCM against the reference. For games that hand over packets: hold about 50 ms, at most 120, and correct the rate by at most 2 %. Pauses are no gaps |
| **Input** | SDL3 mapped to the console's pad report |
| **Disc and saves** | Files extracted from the user's image into the player folder; saves in the player folder |

### GPU strategies

| | Register-level GPU emulation on Metal | Shader recompilation + translation layer (XenosRecomp, RT64) | Engine-level renderer |
|---|---|---|---|
| What | Execute the console's command stream and state; generate host shaders from the console's shader state | Translate shaders ahead of time and map the game's draw calls onto a modern API | Draw the engine's own display lists on Metal, no GPU register emulation |
| Strength | Exact behaviour for odd state (NV2A combiners, Xenos resolves, render-to-texture tricks); one runtime covers many games on that GPU | Fast, simple host code; cleaner for a single game | No GS or VU emulation needed; simplest host code for one game |
| Weakness | Large per-GPU effort; many small state bugs | Per-game modification; unimplemented cases (dynamic register indexing, loop control flow, INF/NaN corner cases, vertex-data swaps) | Tied to one engine's display-list format; no reuse for other games |
| Used by | Our Xbox, Xbox 360 and HP1 PS2 ports | UnleashedRecomp (Xbox 360), Zelda64Recomp (N64, RT64) | Our NFS Hot Pursuit 2 (PS2) port ([platforms/ps2.md](platforms/ps2.md) section 1) |

Pick by what is proven for your GPU. Host API on macOS: Metal directly. Hot Pursuit 2 (PS2) went from 21.8 to 90.8 pictures a second at maximum settings when it
left MoltenVK, all changes of that step together ([PS2](platforms/ps2.md#10-make-it-fast)).

## 9. Starting a recompiler for a new CPU

Rarely needed. Check [preparation.md](preparation.md) section 5 first. If you must:

1. **Start literal.** One guest instruction = one C statement, with the context in a struct. No clever folding.
2. **Decode from a trusted description** (an emulator's table), not from memory.
3. **Test every instruction against an independent model** (a separate Python or emulator implementation), including edge
   values and flag results.
4. **Differential-test** whole functions against the original machine code in an emulator library such as Unicorn
   ([testing-and-debugging.md](testing-and-debugging.md)); dump state before and after one call.
5. **Emit loud markers** for anything unhandled and grep the output; fail the build on them.
6. Get **function boundaries** from the best source available ([reverse-engineering.md](reverse-engineering.md) section 7),
   then the indirect call table, then jump tables.
7. **Bring up the runtime incrementally** with stubs. Boot first, then fix.
8. **Optimise last.**
   Two designs that were looked at for the Xbox lifter and not taken: **one C function for each basic block** with a dispatcher loop (right by
   construction, but an indirect call for every 10 to 20 instructions), and **entry points at every block** (of 25 unresolved indirect targets in one title
   only 1 lay in a known function, at its first address; the rest were functions never found). Finding functions is the problem, not entering them in
   the middle.
9. Keep a **dynamic fallback in mind**: hybrid designs fall back to an interpreter or a JIT for code the static pass
   cannot resolve (BinRec; Macaw reports jump tables as a common pain). None of our ports has such a fallback; misses are
   found by the runtime log and seeded.
