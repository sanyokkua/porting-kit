# @GAME_TITLE@ research dossier

Written before code (phases 0 and 1; method: the kit's docs/preparation.md). Facts only, each with its source and a date.
Mark what is unverified. No game data: hashes, names, sizes and addresses, never bytes of the executable.
Status: TODO(port) (open | go | go small | wait | no-go). Last updated: @DATE@.

## 1. Identity

| Item | Value | How found |
|---|---|---|
| Game, studio, year | TODO(port) | |
| Platform (@PLATFORM_NAME@), CPU, GPU | TODO(port) | |
| Region, disc revision, title id | TODO(port) | |
| Executable (name, format) | TODO(port) | |
| SDK / XDK / module versions | TODO(port) | XBE library table, XEX headers, PS2 module names |
| Title updates | TODO(port) | |

## 2. Disc facts

TODO(port): file list summary, archives and formats, movie and audio formats, executable sections, SHA-256 of the main
executable and key files, compiler/CRT evidence.

## 3. Engine evidence

TODO(port): strings, middleware version strings (RenderWare, Bink, Miles, FMOD, Wwise, Havok ...), file formats, linked
executable name. Conclusion: which engine, and what is evidence versus assumption ("same studio" is not evidence).

## 4. References

| Link | What it gives | Licence | Region / build | Last updated | Verified how |
|---|---|---|---|---|---|
| TODO(port) | recomp of this game / same game other console / same engine / same SDK / platform recompiler | | | | read source / README only |

### Searches run

One row per search, including "searched, none found". The five searches below are required before a decision.

| Query | Where | Date | Result |
|---|---|---|---|
| 1. Recomp, decomp or port of this exact game | TODO(port) | @DATE@ | TODO(port) |
| 2. The same game on another console or on PC | TODO(port) | @DATE@ | TODO(port) |
| 3. The same engine or the same SDK build | TODO(port) | @DATE@ | TODO(port) |
| 4. Symbols: demos, prototypes, debug builds, PDB/MAP/STABS, SDK signatures | TODO(port) | @DATE@ | TODO(port) |
| 5. Platform tooling: recompilers, emulator source, wikis, emulator issue tracker | TODO(port) | @DATE@ | TODO(port) |

Order of preference: this exact game, the same game on a proven stack, the same engine, the same SDK, a platform
recompiler. Also record: PC versions, cheat/trainer/mod address lists, emulator compatibility notes and issues for this title.

## 5. Symbols found

TODO(port): demos, prototypes, debug builds, other regions; `.mdebug`/STABS, PDB/XDB/MAP, `.pdata`; signature sources
used (XbSymbolDatabase, FID, FLIRT, BSim). Tools and versions tested (for example the Ghidra version).

## 6. Risks

| Risk | Evidence | Mitigation |
|---|---|---|
| CPU recompiler availability | TODO(port) | |
| Runtime and GPU coverage | TODO(port) | |
| Compile time of generated code with Apple clang | not measured | measure early |
| Legal: own disc only; symbol facts (names, addresses, types) from public lists, never vendor or commit a prototype, debug build, leaked SDK or anything derived from their bytes; reference licences | TODO(port) | |

## 7. Decision

TODO(port): go / go small / wait / no-go, the chosen base and why, the first goal (for example: boot to the title
screen), and the date.

- GPU approach: TODO(port) (register-level GPU emulation, shader recompilation plus translation layer, or an
  engine-level renderer; see the kit's docs/recompiler-and-runtime.md)
- Disc check: TODO(port) (whole-file hash or section digests, with the evidence for the choice)
