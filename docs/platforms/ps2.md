# PlayStation 2 (MIPS R5900 EE + VU0/VU1 + GS + IOP)

Hardware in one paragraph: the Emotion Engine (EE) is a 64-bit MIPS R5900 with 128-bit multimedia (MMI) registers, an
FPU that is not IEEE-exact, and two vector units (VU0 as a coprocessor, VU1 driven through the VIF1/GIF path). The
Graphics Synthesizer (GS) draws what the GIF feeds it. A separate I/O processor (IOP, a MIPS R3000) runs the disc,
pad, memory-card and sound drivers (IRX modules) and talks to the EE over SIF RPC. Sound is the SPU2.

Games ported this way: see [../games/README.md](../games/README.md) (NFS Hot Pursuit 2 on path A, Harry Potter and the
Philosopher's Stone on path B). Engine notes: [../engines/nfs-blackbox.md](../engines/nfs-blackbox.md),
[../engines/warthog-hp1.md](../engines/warthog-hp1.md). Related: [../process.md](../process.md),
[../testing-and-debugging.md](../testing-and-debugging.md), [../pitfalls.md](../pitfalls.md),
[../settings-overlay.md](../settings-overlay.md), [../release-and-installer.md](../release-and-installer.md).

## 1. Start here: choose the path

| | A: a game-specific upstream | B: a generic recompiler |
|---|---|---|
| Example | NFS Hot Pursuit 2 | Harry Potter and the Philosopher's Stone |
| Base | [ZloiKILLER/nfshp2-port-win](https://github.com/ZloiKILLER/nfshp2-port-win): a complete, playable Windows recomp of that one game | [ran-j/PS2Recomp](https://github.com/ran-j/PS2Recomp) (GPL-3.0) plus a game port for another platform ([Deokma/harry-potter-ps2-linux-port](https://github.com/Deokma/harry-potter-ps2-linux-port)) |
| CPU | its own Python recompiler (`gen.py`, `r5900.py`, `gen_iop.py`): EE functions as `F_<addr>(Ctx&)` C++ | PS2Recomp analyzer + `ps2_recomp`, then the reference port's `eegen` |
| VU | none needed: the renderer reads the game's own display lists | VU0/VU1 microprograms translated (`vu0gen`/`vu1gen`) |
| GPU | game-specific: the engine's display lists drawn on Vulkan (`native_vk.cpp`), no GS emulation | a GS emulator (the reference GLES GS ported to Vulkan) |
| Sound | `STREAM.IRX` recompiled + a software SPU2 | an own SPU2 model inside PS2Recomp's IOP |
| Work | porting a Windows program to macOS | building most of a PS2 runtime |

**Rule:** a game-specific upstream is far better than a generic recompiler. Generic PS2 recompilers (PS2Recomp,
burnout3's ps2-port-engine, gt4-staticrecomp, exoteric33 ps2-native-recomp) emulate the GS and VU, and none targets
macOS. Game-specific macOS PS2 examples found: celosia (Shadow of the Colossus, Metal) and chaikosh/azkaban-recomp
(Prisoner of Azkaban, wgpu). Check
[../references.md](../references.md) and the decompilation indexes there before starting.

**Since 2026-12-24 neither base is used for new work.** Hot Pursuit 2 0.3.0 has own code for all of it: `engine/ps2/` in
[nfs-hp2-ps2-port](https://github.com/sanyokkua/nfs-hp2-ps2-port) holds the translators for the EE and the IOP, the EE's floats, system
calls, the SPU2, disc, memory card, pads, GS memory layouts and a renderer on Metal, with no address of the game in it. A new PS2 port
starts from that folder; what is the game's own is `games/<id>/` (hooks, the reader of its display lists). It draws no GS primitives by
itself: a game whose display lists cannot be read at the engine's level needs a GS model as well, which does not exist yet.

## 2. Bring-up order for a new PS2 game

1. Search for a game-specific recomp or decomp of the title (path A). If one exists, use it; if it is Windows-only,
   follow section 3.
2. Otherwise path B: extract the ELF and IOP modules from the disc, run the analyzer, build the function map, run the
   recompiler (section 4). Check it ends with 0 unhandled functions.
3. Reuse the host of an earlier macOS port (SDL3 window/input/audio, Vulkan present on MoltenVK, overlay, dependency
   build script). It dropped into the PS2Recomp port almost unchanged; raylib's window, input and sound were the weak part.
4. Get a headless run with PNG frame dumps and a scripted pad before anything interactive.
5. Boot blockers one log line at a time (RPC, semaphores, memory layout), then picture, then input, then sound, then movies.
6. Gameplay bugs: before blaming the game, diff the instructions it uses against PCSX2 (section 5).
7. Overlay, installer kit, release ([../settings-overlay.md](../settings-overlay.md),
   [../release-and-installer.md](../release-and-installer.md)).

## 3. Path A: porting a Windows recomp to macOS (how 0.1.0 and 0.2.0 of Hot Pursuit 2 were made)

1. **Determinism gate first.** Build headless on arm64 and replay the game's attract-demo recordings; require 0
   differing world checksums (`tools/demo_check.sh` + `ctest`). It guards every later step.
2. **POSIX layer:** look for an existing POSIX or WebAssembly port of the same upstream. For HP2,
   [vitorinii/nfshp2-web](https://github.com/vitorinii/nfshp2-web) (MIT) gave `window_host.cpp`, `pad_host.cpp`, an input
   block (`host_input.h`: Windows virtual keys, mouse, 2 pads), `win32_lite.h`, `compat_posix.h`, `eefloat_soft.h` and a
   headless target.
3. **Rebasing upstream:** `git apply --3way`. Typical gaps: `__rdtsc` becomes `__builtin_readcyclecounter`; missing
   includes; new source files not in the build; stubs for headless.
4. **macOS host** (`engine/src/mac/host_sdl.cpp`): SDL3 owns the main thread (AppKit requires it). Upstream's `main`
   becomes `hp2_game_main` (under `HP2_HOST_MAIN`) and runs on a pthread with a **64 MB stack**. The host fills the input
   block; pads report the XInput mask, PlayStation type and rumble. `audio_sdl.cpp`: an SDL3 audio stream pulling the
   SPU2 at 48 kHz.
5. **Vulkan on MoltenVK** (about 8 Win32 spots):
   - `dlopen` order: `@executable_path/../Frameworks/libMoltenVK.dylib`, then Homebrew, then the loader with
     `VK_KHR_portability_enumeration` and its flag.
   - Surface: `VK_EXT_metal_surface` from `SDL_Metal_CreateView` / `SDL_Metal_GetLayer`, created on the main thread.
   - Device: enable `VK_KHR_portability_subset` when listed.
   - Window size and refresh through host calls; `VK_EXT_full_screen_exclusive` is Win32-only (`#ifdef` it).
6. **Shaders:** Homebrew has `glslangValidator`, not `glslc`; `-x` writes bare hex words, so wrap them in `{}`
   (`tools/spv_wrap.cmake`) to match `glslc -mfmt=c`.
7. **Player folder:** the host `chdir`s there (upstream opens its ini and `saves/` by relative path outside Windows).
   Log to a file when stderr is not a tty.

## 4. Path B: PS2Recomp

**Milestones (gates) used for HP1:** A generate and compile; B headless main menu, same frames in 3 runs; C the Vulkan GS
against PCSX2; D play to an early shop scene; E DMG to installed app. Gate B is the `ctest` gate.

**How it went (HP1, 2026-11-19 to 11-20):** the PS2Recomp runtime built on arm64 in about 3 min cold, about 60 s per
change. Fixes from the reference port's write-ups brought up the language screen, logos, intro and main menu through the
software GS on day one; the own SPU2 model, the Vulkan GS and translated VU microprograms followed the same day
(translated VU took cutscenes from 2.4 to 30 game frames/s); an unattended overnight run made it playable at 60 fps. The
first host (raylib/GLFW, CPU readback of every frame) was replaced by the NFS Hot Pursuit 2 port's SDL3 host. The same
game was then ported from its Xbox version on the proven Xbox stack, which became the main HP1 path; the PS2 port is
unpublished (open: floor noise from additive light-patch draws, whose texture and palette match the reference GS
byte for byte and where nearest sampling and a depth bias did not help; a spell that casts only sometimes).

**Upstream licences:** both PS2 bases had no LICENSE file (nfshp2-port-win; the HP1 reference port, whose README states
GPL-3.0, and whose PS2Recomp runtime patches were private). Both were bundled with credit and treated as GPL-compatible
([../licensing-and-credits.md](../licensing-and-credits.md)).

**Generation** (under 30 s from the disc, HP1): PS2Recomp's analyzer → function map (the reference port's
`export_function_map.py`, 5,708 functions) → `ps2_recomp` (5,581 functions, 0 unhandled) → fix-ups → `eegen` →
`vu0gen`/`vu1gen`.

- **VU micro images come from the ELF**, not savestates: `.DVP.overlay..*` sections are empty; `.DVP.ovlytab` rows point
  at the MPG payloads in `.vutext`.
- **Runtime fixes the HP1 title needed** (from the reference port's write-ups; expect the same class in any title):
  guest memory layout (runtime pools in EE kernel RAM), IOP→EE RPC, EABI args in t0–t3, `PollSema` returns -1, the VIF1
  interrupt handler run in place with real `VIF1_MARK`/`VIF1_CODE`, VU `JR` takes the current value, pad ID 0x79,
  `sceCdGetReadPos`, an IOP first-fit allocator, native `sceSifFreeIopHeap`, IOP heap at 0x90000. Also:
  `sceSifCallRpc` from IOP code run by the host must not sleep a stale thread.
- **SPU2:** PS2Recomp's IOP has none, and cutscene time follows the voices' play position (narration crawled at one
  frame per 10 s without it). The model built for HP1: voices on the IOP clock (KON/KOFF, ADPCM block walk,
  NAX/ENDX/ENVX), DMA, IRQA, mixer.
- **EE time follows the host clock** (`HP1_REALTIME`), or sound and vblanks run at half speed.
- **GS on its own thread** (VIF1, VU1, GIF, GS): walking went from 30 to 60 fps. Moving it exposed a dispatch bug
  (`ctx->pc == entryPc` after a recursive callee was misread as "returned") and per-depth invocation stacks running out in
  movie callback batches.
- **Vulkan GS on MoltenVK:** MoltenVK 1.4.2 has no real framebuffer fetch (`subpassLoad` is a plain texture read), so
  self-reading draws are split with barriers.
- Clang lacks GCC's `__builtin_shuffle`; use `__builtin_shufflevector`.
- **Movies (`.PSS`):** FFmpeg 7.1.1 minimal LGPL static build; PSS sound is SS2 ADPCM, interleave 0x20, decoded on the host.
- **PCSX2 patches (`.pnach`) as a feature:** data lines run every vblank; code lines become recompiled variants of the
  functions they touch, swapped into the function table at start. Save original values so turning a section off restores
  them.

## 5. Recompiler instruction bugs (the main bug class)

They hide as gameplay bugs: input arrives, then the maths goes wrong. Found in PS2Recomp:

| Instruction | Correct behaviour | Symptom |
|---|---|---|
| `SQRT.S` | reads `ft`, not `fs` (PCSX2: `sqrt(|Ft|)`) | stick length became `|y|`: pure left/right did nothing |
| `CVT.W.S` | truncates toward zero and saturates (`exponent >= 0x9E`: `0x7FFFFFFF` / `0x80000000`); PS2Recomp rounded to nearest. Used at 808 sites in HP1 | suspected, not confirmed by a play test: aiming that works only sometimes |
| VU0 macro `VDIV` | x/0 gives ±max | |
| VU0 macro `VSQRT` | `sqrt(|ft|)` | |
| VU0 macro `VRSQRT` | fs/√\|ft\| | |
| `MOVN` / `MOVZ` | the recompiler copies 128 bits; the EE copies only 64 | not fixed in HP1; matters for MMI code |

**Rule:** on any game logic that "half works", diff each FPU, VU or MMI instruction the code uses against PCSX2's
interpreter before blaming the game. Find the code with a read/write watch build (`-DHP1_READ_WATCH`).

## 6. Renderer, picture and input: copy PCSX2's defaults

- Show the whole frame: no field "bob" for games that draw full frames (the software GS's bob shook the picture and lost
  half the lines).
- PCRTC anti-blur: when both CRTC circuits show the same buffer a line apart, use one.
- Stick centre **0x7F**, not 0x80.
- Pressure mode (`0x79`): 12 pressure bytes in DualShock 2 order R, L, U, D, triangle, circle, cross, square, L1, R1,
  L2, R2; `scePadSetButtonInfo`'s mask has one bit per pressure byte in that same order.
- PS2Recomp's `PSPadBackend::readState` (raylib) always returns true, so pad code after it never runs: bypass it.
- **Lighting vs PCSX2:** compare a pixel of a static screen against a PCSX2 screenshot before changing anything; PCSX2's
  own blending can over-brighten.

### Typical render sizes (for Resolution Scale)

Typical, not measured per game:
- NTSC: 640×448 or 512×448 (480i with a smaller frame), some 640×480; PAL: 640×512 or 512×512.
- Field rendering: some games draw each field at half height (640×224) and the base is that, not 448.
- A few games offer 480p (640×480 progressive); 720p or 1080i output is rare.
- The picture is shown at 4:3, or 16:9 when the game has an anamorphic widescreen option; a 512-wide base is stretched
  to that shape, so count lines, not width.

Measure each game's own base at 1x and record it with its scale table in the game page
([games/README.md](../games/README.md#resolution-scale-table),
[settings-overlay.md](../settings-overlay.md#resolution-scale-2026-12-17)). These are starting guesses, not facts about
a game.

## 7. Tools and env switches

Names are per port (`HP2_*`, `HP1_*`); a new port should keep the same shapes with its own prefix.

| Port | Switch | What |
|---|---|---|
| HP2 | `HP2_KEYSCRIPT=<file>` | lines `<frame or +N> <vk hex> [held frames]` (`0d` Enter, `28` Down) |
| HP2 | `HP2_PROFILE=test` | skips PC Profiles |
| HP2 | `HP2_DATA=<dir>` | game data for dev runs (run from a scratch cwd) |
| HP2 | `HP2_IMPORT_ISO`, `HP2_INSTALL_DIR`, `HP2_NO_UI=1` | installer tests |
| HP2 | `HP2_DEMOREPLAY=n HP2_DEMOQUIT=1 HP2_DIAG=1` | replay demo n; prints "replay: N steps in all, 0 differ"; `HP2_DIAG` logs each screen's name |
| HP2 | `HP2_NATIVESHOT=<path%03d.bmp> HP2_NATIVESHOTN=<period>` | frame dumps (period in frames, not a count): `n*` picture, `r*` rear view, `s*` sphere map; the game's picture only |
| HP2 | `HP2_OVERLAY_SCRIPT` / `HP2_OVERLAY_SHOT` | swapchain shots including the overlay |
| HP1 | `HP1_HEADLESS`, `HP1_RUN_SECONDS`, `HP1_FRAME_DIR`, `HP1_PC_EVERY`, `HP1_THREADS` | headless runs with PNG frames and state lines |
| HP1 | `HP1_PAD="CROSS@8+0.4,LS_LEFT@160+3,SQUARE@160+0.12*1#10"` | scripted pad (`*PERIOD` needs `#COUNT`, or it keeps pressing) |
| HP1 | `HP1_MC=<save copy>`, `HP1_SETTINGS=<ini>` | starting state |
| HP1 | `HP1_PAD_LOG`, `HP1_TRACE_MOVE`, `HP1_IOP_THREADS`, `HP1_TIMER_LOG`, `HP1_CD_LOG`, `HP1_RPC_LOG` | controller both sides, function args, IOP traces |
| HP1 | `HP1_GSVK_RUNLOG=<present>`, `HP1_GSVK_SKIP="P:a-b,..."` | every draw's GS state; skip draws on a schedule |
| HP1 | `HP1_GSVK_NOCACHE`, `HP1_GSVK_PALNEAREST`, `HP1_GSVK_DUMPTEX=<tbp>` | texture and palette checks against the reference GS |
| HP1 | `HP1_GSVK_REF=1 HP1_GSVK_REF_START=<s> HP1_GSVK_REF_DUMP=<dir>` | the software GS beside the Vulkan one |
| HP1 | `HP1_OVERLAY_SCRIPT="20:shot,30:open"`, `HP1_OVERLAY_SHOT=<prefix>` | window screenshots |
| HP1 | `HP1_READ_WATCH` (build flag `-DHP1_READ_WATCH`) | read/write watch build to find the code touching an address |

## 8. Pitfalls

- **Symlinked game folder:** `recursive_directory_iterator` doesn't follow it. Use APFS clones (`cp -Rc`).
- **Exit didn't save:** upstream's quit did `_exit`; Windows saves on WM_CLOSE → WM_DESTROY. Save first.
- **A dev run in the repo root writes the ini** (it got committed and tagged once). Run from a scratch cwd; gitignore
  `hp2.ini`, `saves/`, `logs/`.
- **The demo gate needs the headless build:** in a real window, scripted Enter presses land in different menus.
- **Headless runs must not open a window:** with the display asleep, GLFW crashes in `InitWindow`.
- **Scripted input drifts** about 10 s between runs once movies play: let scenes end instead of using skip presses.
- **The debug PC is the last saved resume point,** not where a waiting thread is: use thread lists and counters.
- **Rebuilds took 100 s** while a sync re-copied generated headers: sync by checksum.
- **Thousands of generated paths in one command** exceed `ARG_MAX` in a long folder path; use `find`/`xargs` (BSD `find`
  has no `-exec … {} dir +`; use `xargs -J %`).
- **A gate measured in presents** changes when default settings change: pin the gate's settings.
- **The FPS counter must count game frames** (vsync wait, failed `PollSema`), not window refreshes.
- **Settings must load before the runtime object exists** (it picks the renderer): call `overlay_settings_load()` in `main`.
- **Log changes only:** a fixed once-a-second `[pad]` line floods the terminal.
- **Parallel agents in one tree** need their own build dirs (`HP1_WORK_DIR` / `HP1_BUILD_DIR`) and must commit only their files.

## 9. Release model

Same installer-kit model as the other platforms ([../release-and-installer.md](../release-and-installer.md)): the DMG
holds the recompiler, runtime and dependencies, never game code; the player picks their own disc image and the
installer generates and compiles on their Mac. PS2-specific notes:

- Path B works as an installer: the kit holds game-free static libraries (`libps2_runtime.a`, `libps2_iop.a`; no LTO,
  macOS 15, `-ffile-prefix-map`) and PS2Recomp's tools; the player's Mac generates (under 30 s) and compiles only the
  generated code (179 unity batches, about 100 s). HP1: DMG 8.1 MB, DMG to installed app in 96 s (gate E).
- Path A (HP2): the kit holds the upstream's sources at the pin plus the patches; `gen.py` runs with the CLT Python and
  63 files compile in a 40 s install.
- Keep the game's ini, saves and logs in the player folder, never next to the disc data. Run the game with that folder
  as its working directory (path A's upstream opens files by relative path).
- Keep upstream credits and licences (PS2Recomp is GPL-3.0; the FFmpeg build is a minimal LGPL static build).
