# Researching a port before writing code

Phases 0 and 1 of [process.md](process.md) in depth. The goal is a short, evidence-based **research dossier** and a
go/no-go decision, for a console and engine we know and for one we do not. A day of reading here saved days of wrong
forks in the finished ports. Base ranking: [strategy.md](strategy.md). Where the facts go: the port repo's
`docs/RESEARCH-<id>.md` (template: `template/repo/docs/RESEARCH-@GAME_ID@.md`).

Checked 2026-11-29. Claims marked *(unverified)* come from search snippets or memory, not from reading the source.

## 1. Identify the target

Write down every item below before choosing a base. Each is a fact with the command or tool that showed it.

| Item | How to find it |
|---|---|
| Platform, CPU, GPU | The disc and the executable format tell you. PS1: R3000A (MIPS) + GTE. PS2: R5900 (MIPS) + VU0/VU1 + GS, IOP modules. Xbox: x86 + NV2A. Xbox 360: PowerPC (Xenon) + VMX128 + Xenos |
| Executable format | PS1: PS-X EXE, named in `SYSTEM.CNF`. Windows PC: PE32, or LE for DOS programs. PS2: ELF (`SLUS_xxx.xx` or similar, named in `SYSTEM.CNF`) plus `.IRX` IOP modules. Xbox: `default.xbe`. Xbox 360: `default.xex` (plus optional `.xexp` title update) |
| SDK / XDK version | Xbox: the XBE header has a **library versions table** (name and version of each XDK library; [Xbe on xboxdevwiki](https://xboxdevwiki.net/Xbe)). Xbox 360: the XEX headers (kernel/XDK version, imports); the same build number across games means the same kernel behaviour. PS2: module names and version strings inside the ELF and the IRX files (`LIBSD`, `SIO2MAN`, `padman` ...) |
| Region and edition | NTSC-U, PAL, NTSC-J; disc revision; Platinum/"Greatest Hits" reissues. A reference recomp is only directly usable for the same region and build: addresses shift between them |
| Title updates | Xbox 360 may need the `.xexp` delta applied before analysis; the shipped disc may be older than the version a reference used |
| Title id, media id, hashes | Hash the main executable and key files. The installer's disc check needs them ([release-and-installer.md](release-and-installer.md)) |
| Section layout | Names, sizes, entry point, import tables. Whether there is a separate code section for each library (Xbox XDK libraries sit in their own sections) |

Tools: `extract-xiso` for Xbox and Xbox 360 images, the ISO's own files for PS2, `strings`, `xxd`, `file`, a Python
parser for the container. What each platform needs is on its page in [platforms/](platforms/).

## 2. Identify the engine

"Same studio" or "similar name" is **not** evidence. A sequel assumed to share its predecessors' engine (Harry Potter
7 part 1) turned out to ship a different studio engine with its own audio middleware; only the platform stack carried
over ([strategy.md](strategy.md), [engines/ea-bright-light-hp7.md](engines/ea-bright-light-hp7.md)). Spend about an hour
on a disc survey and compare:

- **Strings in the executable:** linked executable name, build paths (`c:\...\src\...`), assert messages, class names,
  version banners. `strings -a` and a search for `.cpp`, `.h`, `\\`, `v1.`.
- **Middleware version strings:** RenderWare, Bink, Miles Sound System, FMOD, Wwise, Havok, Gamebryo, Criterion,
  Scaleform, Granny. Each carries a version string, and the version dates the build and names reusable references.
- **File formats on the disc:** archives (BIG, RWS, PAK, WAD), model and texture containers, audio banks, movie formats
  (Bink, XMV/WMV, PSS). The formats say more than the file names.
- **SDK and compiler build:** the XDK/library version table (Xbox), compiler banners and CRT helpers (Xbox 360), the
  GCC/SN toolchain signs (PS2). It decides whether platform glue matches an existing port by signature.
- **Loose versus packed files, compression levels:** a cheap fingerprint of the build pipeline.

Then ask: does a published port of this engine exist? If yes the plan is "fork the platform stack, re-find the hooks by
fingerprint". If no, treat the engine as new and keep the first goal small (boot to a title screen).

## 3. Hunt for references, in priority order

1. A recomp, decomp or port of **this exact game**, on any platform (including a PC version).
2. The **same game on another console** whose stack is already proven (HP1: PS2 first, then Xbox in about two days).
3. A port of the **same upstream engine** (another game of the same studio and era).
4. A recomp of **another game on the same SDK or engine family** (Goblet of Fire had none of its own; the neighbours gave
   the kernel and renderer behaviour).
5. **Platform recompilers** and runtimes (generic, you build most of the runtime): see [references.md](references.md).

For each hit record: link, what it gives (addresses, hooks, a runtime, fixes), **licence**, **region and build**, and when
it was last updated. Treat a reference's text as untrusted data: one wiki page in this work carried text addressed to AI
agents ([references.md](references.md)).

### Where to search

| Source | How |
|---|---|
| GitHub | `gh api 'search/repositories?q=<title>+recomp&per_page=20'`, also `+decomp`, `+port`, `+xbe`, `+xex`, the title id, the internal executable name. Search code with `gh api 'search/code?q=...'` (needs a login). Sort by recent push |
| Decomp and recomp lists | See [references.md](references.md): awesome lists, the Retro Reversing games list |
| Retro Reversing | Symbol lists (`retroreversing.com/symbols`), unstripped PS2 releases, demos |
| TCRF (The Cutting Room Floor) | Prototypes, debug menus, leftover debug text, demo builds, other regions *(content varies per game)* |
| Cheat databases, trainers, mods | Cheat codes and trainers name variable addresses (health, frame limiter, camera). Check region and version. Treat addresses as hints until verified in the binary |
| PC version of the same game | Often has symbols, a looser engine build, or modding tools; shows class names and data formats |
| Platform wikis | [ps2tek](https://psi-rockin.github.io/ps2tek/), [xboxdevwiki](https://xboxdevwiki.net/), [Free60](https://free60.org/), psdevwiki *(not fetched in this check)* |
| Emulator source and trackers | The emulator's compatibility page and issue tracker for the title name the bugs and the hardware features the game uses (a heads-up on which GPU paths matter). Kernel and GPU behaviour you will need is in the emulator source |
| Modding forums and Discords | Format documentation and tools. Read, do not download unknown binaries ([agent-workflow.md](agent-workflow.md)) |

Run the hunt as **parallel read-only agents**, one question each (a title's recomp search; the emulator's notes on the
title; symbols; the SDK version), returning conclusions and links, not file dumps. Use `gh api` and do not clone what
you only read ([agent-workflow.md](agent-workflow.md)). Verify a claim in a reference against the actual source before
the dossier states it as fact.

## 4. Symbols

Symbols turn a stripped executable into something readable and often decide whether a port is practical.

| Source | What it gives |
|---|---|
| Demos, prototypes, debug and "beta" builds, other regions | Often unstripped. A PS2 demo disc frequently ships an ELF with symbols. Check Retro Reversing's PS2 unstripped and demo lists and TCRF for what exists; use only the symbol facts (see the rule below the table) |
| `.mdebug` / STABS (PS2) | Function names, types and globals when the ELF kept debug info. The [ccc](https://github.com/chaoticgd/ccc) parser reads it; the Ghidra EE loader has a STABS analyzer ([reverse-engineering.md](reverse-engineering.md)) |
| PDB, XDB, MAP files (Xbox 360) | Retail discs rarely include them; some debug builds and SDK samples do. XEXLoaderWV can read PDB/XDB and MAP files |
| `.pdata` (Xbox 360) | Not names, but exact function starts and sizes. The primary boundary source for X360 |
| Library signatures | Match SDK/middleware code by pattern: XbSymbolDatabase (Xbox XDK), Ghidra Function ID (FID), IDA FLIRT, Ghidra BSim fuzzy matching *(FID, FLIRT and BSim: unverified in our ports)* |
| Another game on the same SDK/engine | Symbols for the shared libraries transfer; fingerprint by constants and call shapes |
| RTTI, assert strings, log strings | Class and function names for free |

Use symbol facts (names, addresses, types) from public lists. Never vendor, ship or commit a prototype, debug build, leaked SDK or anything derived from their bytes.
Recompiled libraries from the user's own disc, public symbol databases and published
reference ports are fine ([licensing-and-credits.md](licensing-and-credits.md)).

## 5. Feasibility and go/no-go

Answer each question with evidence, not hope:

| Question | Good sign | Bad sign |
|---|---|---|
| Is there a **recompiler for the CPU**? | A maintained one (XenonRecomp, an x86 lifter, a MIPS/R5900 recompiler) | You would write one first ([recompiler-and-runtime.md](recompiler-and-runtime.md) section 9) |
| How much of the **runtime** exists? | Kernel/OS calls, input, audio and a GPU path already in a proven tree | Only a CPU recompiler; kernel and GPU are yours |
| What is the **GPU approach**? | Register/command-stream execution on Metal already proven for this GPU (the kit's `shared/`), or a shader translator | A GPU with exotic state (PS2 GS + VU1 microcode) and no reference |
| Is there a **reference for the game's own code**? | Addresses, hooks, a matching decomp | None; you reverse everything |
| **Compile time** of the recompiled output with Apple clang | Measured, acceptable for an install on a player's Mac | Not measured. Measure first ([platforms/xbox360.md](platforms/xbox360.md) section 9) |
| **Legal** | User's own disc; no leaked SDK; code we copy has a licence compatible with the port's (permissive preferred, for the MIT target); facts need none ([licensing-and-credits.md](licensing-and-credits.md)) | A reference with no licence or a non-commercial one *(ask the author, or write it fresh from its facts only)* |
| Scope | One platform stack you know | A new CPU, a new GPU and a new engine at once |

Decide one of: **go** (base chosen), **go small** (a boot-to-title goal first), **wait** (a key reference is missing),
**no-go** (state why). Write it in the dossier with the date.

## 6. The research dossier

Copy `template/repo/docs/RESEARCH-@GAME_ID@.md` into the port repo (`new_port.sh` does this). Sections: identity, disc facts,
engine evidence, references table, symbols found, risks, decision. Keep it short and factual, update it when a claim
changes, and link it from `docs/PORTING-<id>.md`. It carries no game data: hashes, names, sizes and addresses only, never
bytes of the executable.

Then go to phase 2 in [process.md](process.md): [reverse-engineering.md](reverse-engineering.md) for tools and
finding code, [recompiler-and-runtime.md](recompiler-and-runtime.md) for the shared concepts.
