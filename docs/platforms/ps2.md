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

**Look first at:** [1 which base to start from](#1-start-here-choose-the-path),
[5 floats, functions, waits](#5-the-cpu-instructions-floats-functions-waits), [10 Make it fast](#10-make-it-fast),
[11 Picture faults and their causes](#11-picture-faults-and-their-causes).

## 1. Start here: choose the path

**Start from the kit.** It has its own code for the whole console, `shared/ps2/engine/ps2/`, first used by
[Hot Pursuit 2](../games/nfs-hot-pursuit-2-ps2.md) 0.3.0: the translators for the EE and the IOP, the EE's floats, system calls, the SPU2, disc,
memory card, pads, GS memory layouts and a renderer on Metal, with no address of a game in it. A new PS2 port starts from that folder; what is the
game's own is `games/<id>/` in the port (hooks, the reader of its display lists). The folder draws no GS primitives by
itself: a game whose display lists cannot be read at the engine's level needs a GS model as well, which does not exist yet.

**The two paths before that** (until 2026-12-24) stay here and in sections 3 and 4 as a record of what was learned:

| | A: a game-specific upstream | B: a generic recompiler |
|---|---|---|
| Example | NFS Hot Pursuit 2 | Harry Potter and the Philosopher's Stone |
| Base | [ZloiKILLER/nfshp2-port-win](https://github.com/ZloiKILLER/nfshp2-port-win): a complete, playable Windows recomp of that one game | [ran-j/PS2Recomp](https://github.com/ran-j/PS2Recomp) (GPL-3.0) plus a game port for another platform ([Deokma/harry-potter-ps2-linux-port](https://github.com/Deokma/harry-potter-ps2-linux-port)) |
| CPU | its own Python recompiler (`gen.py`, `r5900.py`, `gen_iop.py`): EE functions as `F_<addr>(Ctx&)` C++ | PS2Recomp analyzer + `ps2_recomp`, then the reference port's `eegen` |
| VU | none needed: the renderer reads the game's own display lists | VU0/VU1 microprograms translated (`vu0gen`/`vu1gen`) |
| GPU | game-specific: the engine's display lists drawn on Vulkan (`native_vk.cpp`), no GS emulation | a GS emulator (the reference GLES GS ported to Vulkan) |
| Sound | `STREAM.IRX` recompiled + a software SPU2 | an own SPU2 model inside PS2Recomp's IOP |
| Work | porting a Windows program to macOS | building most of a PS2 runtime |

**Finding of that time:** a game-specific upstream is far better than a generic recompiler. Generic PS2 recompilers (PS2Recomp,
burnout3's ps2-port-engine, gt4-staticrecomp, exoteric33 ps2-native-recomp) emulate the GS and VU, and none targets
macOS. Game-specific macOS PS2 examples found: one of Shadow of the Colossus (Metal) and azkaban-recomp (Prisoner of
Azkaban, wgpu). Check
[../references.md](../references.md) and the decompilation indexes there before starting.

## 2. Bring-up order for a new PS2 game

1. Start from the kit's `shared/ps2/engine/ps2/` (section 1). Look for a recomp or decomp of the title too, but only for ideas and addresses.
2. Extract the ELF and the IOP modules from the disc and translate both with the kit's translators. Find the function starts
   ([5.3](#53-finding-where-functions-start)) until no function is missing.
3. Take the host of an earlier macOS port (SDL3 window, input and sound, Metal picture, overlay, dependency build script), not a new one.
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

## 5. The CPU: instructions, floats, functions, waits

### 5.1 Instruction bugs (the main bug class of a new recompiler)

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

### 5.2 Floats: not IEEE, and recorded races notice it

Demos recorded on a PS2 drift apart on a Mac with ordinary floats. With the rules below the five demos of Hot Pursuit 2 (18,327 steps, each
with a checksum of the world made on a console) replay with 0 differences. In code: `shared/ps2/engine/ps2/ee_float.h`.

- There is no NaN and no infinity: exponent 255 is an ordinary number, an overflow gives the largest value, and so does a division by zero.
  Denormals are zero. Everything is rounded toward zero.
- **Add and subtract** cut the low d-1 bits of the smaller number, d being the distance of the exponents; from d = 25 only its sign counts.
- **Multiply:** the multiplier leaves out carries of its lowest partial products, so a product is now and then one unit of bit 15 short.
- **Divide and square root** come out exact or one unit more. 1/y and roots can be put in tables.
- `MADD` rounds the product first, then adds.
- **Every host thread that runs the game's code** needs the Arm modes "flush to zero" and "round toward zero" (FPCR). A callback on another
  thread without them gives other numbers.
- The code uses 0x7F7FFFFF as the largest value (the EE has 0x7FFFFFFF). The demos pass with it; a game that prints or compares such a value
  is not tested.

What this costs and how to win it back: [Make it fast](#10-make-it-fast), step 6.

### 5.3 Finding where functions start

`shared/ps2/engine/ps2/translate/` finds the starts from the program alone, without a list of symbols:

- Sure starts: the program's entry, every `jal` target, and a data word that points at a stack-frame setup (`addiu sp,sp,-N`). In the program
  of Hot Pursuit 2 the compiler puts that instruction only at a function's start.
- **A `.rodata` word that points right behind a jump, at code without a stack frame, may belong to a table of virtual functions or to a
  `switch` of the function around it.** Cutting there broke the `switch` of a memory card function. Do not cut: make an additional entry with
  its own copy of the code.
- A branch never leaves its function, so a guessed start between a branch and its target is wrong. A far `j` is a tail call and makes a start.
- Data words that point into a function are the labels of its jump table.

### 5.4 Waits and interrupts

- **A loop that only waits for an interrupt becomes a sleep, but only when it repeats.** The menus of Hot Pursuit 2 ran at 30 pictures a second,
  not 60, because the sleep was also put on the first entry into the loop. The thread now sleeps only on a backward jump from inside the loop:
  30 to 60. The loops' heads are listed per game (`idle <address>` in the program list; four in this game).
- **Where interrupts are taken is part of the result.** They are looked at only at a function's entry and on backward jumps inside a function.
  The checksums of the recorded demos depend on these places: keep them when the translator is changed or replaced.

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

### Sound chip, I/O processor, memory card

- **A voice must read as alive at once when it is switched on.** The driver takes an envelope of 0 for "this voice has ended". The host asks
  for sound in blocks, up to 10 ms after the key-on, so the envelope would still be 0 and the driver would drop the voice.
  `ENVX` reads 1 right at the key-on (`shared/ps2/engine/ps2/spu2.cpp`).
- **A faster disc runs into the last sounds.** The Mac loads the next screen while the sounds of the menu still hold their voices; the game
  finds no free run of voices and stops with an assert. The hook runs the sound driver's update and asks again, for up to 0.5 s.
- **Memory card: a directory must open for reading.** Before a save the game opens its directory by the bare name to see whether it is
  there. A card that refuses this gives "could not be saved" for every save from the menu, while the save on quitting works by another way
  and hides the fault. Test Save, Load and Autosave through the game's own menus (`shared/ps2/engine/ps2/memory_card.cpp`).
- The I/O processor runs on the game's thread: [Make it fast](#10-make-it-fast), step 5.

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
| HP2 | `HP2_DATA=<dir>` | game data for dev runs (run from a scratch cwd) |
| HP2 | `HP2_IMPORT_ISO`, `HP2_INSTALL_DIR`, `HP2_NO_UI=1` | installer tests |
| HP2 | `HP2_DEMOREPLAY=n HP2_DEMOQUIT=1 HP2_DIAG=1` | replay demo n; prints "replay: N steps in all, 0 differ"; `HP2_DIAG` logs each screen's name |
| HP2 | `HP2_NATIVESHOT=<path%03d.bmp> HP2_NATIVESHOTN=<period>` | frame dumps (period in frames, not a count): `n*` picture, `r*` rear view, `s*` sphere map; the game's picture only |
| HP2 | `HP2_OVERLAY_SCRIPT` / `HP2_OVERLAY_SHOT` | shots of the window including the overlay |
| HP2 | `HP2_GPUPARTS=1` | GPU time of each named render pass, every 2 s (Metal timestamp samples) |
| HP2 | `HP2_PRESENTTRACE=<file>` | the time each picture was made, and in `<file>.shown` when it reached the screen; read it with the kit's `tools/motion_report.py` |
| HP2 | `HP2_SHOTSTEPS` | pictures at given steps of a replay, to compare two builds |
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
- **Parallel builds in one tree** need their own build folders (`HP1_WORK_DIR` / `HP1_BUILD_DIR`).
- **More than 30 steps a second changes everything that counts steps.** At 60 steps a car's driver thinks twice as often, averages of fixed
  length cover half the time, and the least steering movement of a step counts twice. Look for counters taken modulo a number, a least value
  per step, and averages over a fixed count. Drive them by the world's time, not by steps; the list for one game:
  [Hot Pursuit 2](../games/nfs-hot-pursuit-2-ps2.md#logic-that-counts-steps). Switch all of it off at the console's own rate.
- **A game's own snapshot can leave things out.** The instant replay of Hot Pursuit 2 restores each snapshot right after taking it, and two
  values are not in it, so a player's replay slowly differs from the race. Keep such values beside the snapshot, by the world's time.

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

## 10. Make it fast

From the one PS2 port with a finished renderer (Hot Pursuit 2, M1 Pro). Measure in this order, then take the steps from the top: they are ordered by
gain, as far as it was measured alone.

**Measure first**

1. Full screen, the highest settings a player may choose, and the **worst particle scene**: a stuck car that spins its wheels and fills the
   screen with dust. Ordinary driving showed 60 pictures a second where the dust gave 36 to 44.
2. The times at which pictures reached the screen, not the rate at which they were made (`HP2_PRESENTTRACE=<file>`).
3. GPU time per render pass (`HP2_GPUPARTS=1`). One number for the whole picture does not say which effect is expensive. With two pictures
   under way their times overlap: the time of one is `end - max(start, end of the one before)`.
4. Only ratios hold on a locked screen or a loaded Mac: the clocks are lower there.

**Then**

| Step | What was slow | What to do | Gain measured |
|---|---|---|---|
| 1. Metal, not MoltenVK | the CPU waited for the GPU's last picture before the next one; vertices and lights were copied twice; every call was translated; every effect ended the render pass; the shader branched on every setting for each pixel | ring buffers in shared memory, written once; few passes; one shader per kind of draw, made with function constants | 21.8 to 90.8 pictures a second, the worst second 12 to 61 (everything at maximum: MSAA 4x, Ultra shadows, 600 %, 120 FPS, window 1500x1000). All of it together, no share for one item. Step 2 is in it; step 3 was made before, still on Vulkan |
| 2. Few passes with anti-aliasing | each effect ended the pass, which moves the picture out of the GPU's tile memory and back, more with MSAA. The shadow shaders ran once per sample everywhere | join passes where nothing is read back; do not store or resolve depth that nothing wrote; shade a shadow once per pixel where the four depth samples lie on one surface, and per sample in a second pipeline for edges only. `return` after `discard_fragment()`: it does not end a Metal shader | 67.7 to 17.8 ms for the same pictures (locked screen, so only the ratio counts) |
| 3. The GPU's own texture filter | the pixel shader imitated the GS's filter in integers, up to 8 texel reads a pixel | the GPU's filter, cut to the GS's 1/255 steps; exact only near the alpha test's edge | the scene pass costs 2 to 4 times less; a screen full of smoke had fallen from 60 to 26. 94.3 % of samples equal, 5.5 % off by 1 of 255, none by more than 5 |
| 4. Waits | [a wait loop slept on its first entry](#54-waits-and-interrupts) | sleep only when the loop repeats | menus 30 to 60 |
| 5. The I/O processor on the calling thread | two threads woke each other for each short sound call | the game's thread runs the IOP itself during a call when it is free; waits up to 0.3 ms are watched on the clock, not slept (`shared/ps2/engine/ps2/iop.cpp`) | sound calls 0.85 to 0.14 ms a frame |
| 6. Cheap floats | the exact multiply ran the whole imitation of the multiplier for every product | leave early when the low 16 bits of one factor are zero, as in every power of two; tested against the full rule for all 65,536 cases | such a product is 14 times faster. After it 948 lines of hand-written replacements (culling, strips, sight test) could go: **the game's own functions were fast enough again**. Later the films, the unpacker and the copies went back too |

**Not more than two pictures under way** (one being drawn, one being made: `PICTURES` in `shared/ps2/engine/ps2/metal/picture.mm`). A third
only adds delay.

**"Unlimited" can make fewer pictures than 120.** Two causes, both fixed in `picture.h` (`Spans`): with VSync each picture waited for a refresh,
so Unlimited gave 60 on a 120 Hz screen: cap it at the screen's rate and pace it. And after one late frame the time window stayed in the past,
so there was never time for a second picture: a frame the drawing had to wait for starts its sixtieth of a second when it comes. After it: 120
with VSync, 262 to 288 without (1280x960).

**Open:** dust over the whole screen at a high Render Scale, see [Hot Pursuit 2](../games/nfs-hot-pursuit-2-ps2.md#open).

## 11. Picture faults and their causes

| What is seen | Cause | Fix | More |
|---|---|---|---|
| The picture shakes or has half its lines | field "bob" on a game that draws whole frames | show the whole frame | [6](#6-renderer-picture-and-input-copy-pcsx2s-defaults) |
| The picture is soft from top to bottom | both display circuits show the same buffer one line apart | use one of them | [6](#6-renderer-picture-and-input-copy-pcsx2s-defaults) |
| Things vanish or flicker with a longer draw distance or a very wide picture | the game's list of visible sections and its memory for one frame are sized for the console's view | move both into memory beyond the console's 32 MB and let them grow; add every loaded section to the view | [Hot Pursuit 2](../games/nfs-hot-pursuit-2-ps2.md#memory-past-the-consoles) |
| A light shines from a senseless direction (found by reading the code, not seen) | a light without a colour gets no direction; the game leaves old stack contents there | the reader gives such a light no direction and no place | |
| A thin line of the 2D map vanishes with anisotropic filtering | the GPU's filter blurs it away | 2D keeps the GS's sampling; only the 3D world takes the anisotropic filter | [Hot Pursuit 2](../games/nfs-hot-pursuit-2-ps2.md#problems-found-and-fixes) |
| Television lines over the picture that later go away | a hidden game mode switched on by an "all easter eggs" row | one row for each | [Hot Pursuit 2](../games/nfs-hot-pursuit-2-ps2.md#problems-found-and-fixes) |
| Draws that read the picture they draw into are wrong on MoltenVK | it has no real framebuffer fetch | on Metal read the target in the shader; on MoltenVK split the draws with barriers | [4](#4-path-b-ps2recomp) |
| The picture is brighter or darker than in an emulator | the emulator's blending can brighten too much | compare one pixel of a static screen; the real console decides | [6](#6-renderer-picture-and-input-copy-pcsx2s-defaults) |
| Two runs of one build differ in light and weather | the game picks them by chance | compare at the same steps of a replay and against several runs of the old build | [testing](../testing-and-debugging.md) |
