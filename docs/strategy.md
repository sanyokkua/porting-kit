# Strategy: recompile, don't emulate

How to decide what a port is built on, and what the finished product looks like. Next: [process.md](process.md) for
the phases, [macos.md](macos.md) for host details, [release-and-installer.md](release-and-installer.md) for shipping.

## Static recompilation versus emulation

| | Emulation | Static recompilation (this kit) |
|---|---|---|
| What runs | An interpreter or JIT executes the console's machine code at run time | The game's executable is translated to C/C++ once, then compiled to a native binary |
| Speed on Apple Silicon | Pays the translation cost every frame | Native code; the Mac has large headroom over the console |
| Hooking and fixes | Patch guest memory or behave per instruction | Override any function by address in readable C/C++; fix bugs at the source |
| Cost | One emulator covers many games | A recompiler run and a game layer per title |
| Hard parts | Accuracy | Missed code (indirect calls, jump tables), ordering assumptions, and the GPU |

A recompiled game is still a guest program. Everything the console provided has to be supplied by a **runtime**.

## What the runtime replaces

| Console part | Runtime replacement |
|---|---|
| CPU | The recompiled C/C++ (big-endian guest memory for PowerPC, plain little-endian for x86 and MIPS) |
| Kernel / OS / system library | High-level re-implementation of the calls the game imports: threads, events, timers, files, memory, saves |
| GPU | A renderer that executes the console's command stream or display lists on Metal |
| Audio chip | A software model (or a ported emulator core) feeding an SDL audio stream |
| Pads | SDL3 gamepads and keyboard mapped to the console's report format |
| Disc | Files extracted from the player's own disc image into the player folder |
| Dashboard / menus | A settings overlay and a player folder, see [settings-overlay.md](settings-overlay.md) |

Platform detail: [platforms/ps1.md](platforms/ps1.md), [platforms/ps2.md](platforms/ps2.md), [platforms/xbox.md](platforms/xbox.md),
[platforms/xbox360.md](platforms/xbox360.md), [platforms/pc.md](platforms/pc.md).

## How this compares with other public recomp projects

Checked 2026-11-29 from their READMEs ([references.md](references.md)). Concepts: [recompiler-and-runtime.md](recompiler-and-runtime.md).

| Project | Target | Input | Notes |
|---|---|---|---|
| N64Recomp + N64ModernRuntime, Zelda64Recomp | N64 | ELF with symbols from a decomp, TOML | literal C, RT64 renderer, user supplies the ROM |
| XenonRecomp, UnleashedRecomp | Xbox 360 | XEX, TOML | shader recompilation (XenosRecomp); installer validates the user's files |
| PS2Recomp | PS2 | ELF, TOML (Ghidra export for stripped games) | generic, experimental |
| xboxrecomp | Xbox | XBE | lifter + kernel layer + D3D8 translation; the lifter under our Xbox ports |
| ReXGlue | Xbox 360 | XEX | built on Xenia, XenonRecomp approach; early, unstable API |
| ps3recomp | PS3 | | runtime and system stubs; internals unverified |

**Distribution.** Several of these ship or invite shipping recompiled code or generated output. This kit's model is
stricter: the release holds the recompiler and runtime only, and the player's Mac generates and compiles the game code
from their own disc. Reasons: a release then has no game-derived code (the DMG test proves it, see
[release-and-installer.md](release-and-installer.md)); nothing for a rights holder to point at beyond tools; and one release
serves every dump variant. The cost is install time (compile time of the generated C++) and a Command Line Tools
dependency. Zelda64Recomp and XenonRecomp users also follow a no-assets, user-supplies-copy norm.

Research method before choosing: [preparation.md](preparation.md).

## Picking a base (phase 0)

**The base is this kit:** the shared code of the platform ([shared-code.md](shared-code.md)), plus raw tools and maintained libraries. No port starts from
another person's port ([principles.md](principles.md#3-our-own-code)). The ports of November 2026 did; their borrowed code was replaced later, part by part
([migration.md](migration.md#removing-other-ports-code-the-clean-room-rewrite)).

What phase 0 ranks are the **references**, for facts and ideas, never for code. Best first:

1. **A recompilation of this exact game**, on any platform (for example a Windows recomp of the same title). It names the
   addresses, the hooks and the known faults.
2. **A port of the same game or engine** to another target. It shows what the window, input and a headless run need.
3. **A platform recompiler** (generic, for the console), only when the kit has no layer for it. You build most of the runtime
   yourself. Generic PS2 recompilers also emulate the GS and VU, and none of those surveyed targeted macOS (as of 2026-11).

Also rank **the same game on another console**: Harry Potter 1 was first ported from PS2 on a generic recompiler, then
from its Xbox version on the already proven Xbox stack in about two days, and the Xbox port became the main one. When no
recomp of the game exists at all (Goblet of Fire, 2026-11), recomps of other games on the same SDK or engine family are the
next references. The renderer is Metal in every port ([macos.md](macos.md#renderer-metal-directly)). Search for public recomps
with address lists (note PAL versus NTSC), runtime projects for the same engine family, and emulator source for the
console's behaviour. Do the reading with parallel read-only agents using `gh api`; do not clone what you only read (see
[agent-workflow.md](agent-workflow.md)).

## Reuse the nearest finished port

- **Same platform:** `new_port.sh` brings the shared code ([start-a-new-port.md](start-a-new-port.md)). From the nearest port (same console, ideally the
  same SDK/XDK era) take what is in `games/<id>/`: hooks to find again, the settings table, tests. Do not copy its tree.
- **A platform without a layer:** take the overlay, the installer and the host ideas of the nearest port, then put what knows no game into `shared/`.
- Mach-O cannot link an undefined weak reference, so give optional game hooks weak no-op *definitions*.

## Verify the engine claim before forking

"It is the same engine as the last one" is a hypothesis. Run a disc survey first (about an hour):

| Compare | Why |
|---|---|
| Linked executable name (in the image or debug strings) | A different name was the first sign of a different engine |
| File formats on the disc (archives, movies, audio banks) | Same studio and similar name are not evidence; formats are |
| Library path strings and middleware names | Reveals the real engine and audio middleware |
| SDK/XDK and compiler build | Decides whether platform glue matches by signature |
| Compression levels and loose versus packed files | Quick fingerprint of the build pipeline |

Example: a console sequel expected to share its predecessors' engine turned out to ship a different studio engine
with its own audio middleware. Only the platform stack carried over, and the old game's hooks were deleted at the
fork. The reverse also happens: a later game of the same engine on a newer SDK re-found every hook by fingerprinting
the previous port's functions.

Taking patches from a project whose code may be used (a recompiler, a library) without its assets: `git am --3way --exclude=<path>`. The first version
of NFS Underground 2 took 24 of 26 patches so.

**Fork the platform stack, not the game hooks.** Platform code (kernel, renderer, input, host, installer) transfers
between engines. Game hooks (addresses, per-title tweaks) do not. Find hooks again by fingerprint: constants, call
shapes, unique immediates.

## The release model in one paragraph

A release is a DMG that holds an installer app plus a kit (the recompiler, runtime sources or objects, and
dependencies built for the minimum macOS). It contains no game code and no game data. The player picks their own disc
image; the installer checks it by hash, extracts it, runs the recompiler, compiles the output with the Command Line
Tools clang, and assembles the app under `/Applications`. The repo is self-contained (upstream code vendored with
provenance), and nothing generated from a game is ever committed. Full detail: [release-and-installer.md](release-and-installer.md);
legal side: [licensing-and-credits.md](licensing-and-credits.md); repo layout: [project-structure.md](project-structure.md).
