# Xbox 360 (PowerPC Xenon + Xenos GPU): the SpeedBreaker / XenonRecomp stack

Hardware in one paragraph: Xenon is a 3-core, 6-thread, big-endian PowerPC (VMX128 vector unit, 512 MB shared RAM). The
Xenos GPU has 10 MB of EDRAM for render targets, a unified shader model with its own microcode, tiled rendering and
resolves to memory. The kernel is `xboxkrnl` plus the XAM system library; games are `default.xex` files (encrypted and
compressed). Sound uses XMA (a WMA-like codec) or middleware such as Wwise.

Games ported on this stack: see [../games/README.md](../games/README.md) (NFS ProStreet and Undercover, Harry Potter 5, 6,
7 part 1, 7 part 2). Engine notes: [../engines/nfs-blackbox.md](../engines/nfs-blackbox.md),
[../engines/ea-uk-x360-hp5-hp6.md](../engines/ea-uk-x360-hp5-hp6.md), [../engines/ea-bright-light-hp7.md](../engines/ea-bright-light-hp7.md).
Related: [../process.md](../process.md), [../testing-and-debugging.md](../testing-and-debugging.md),
[../pitfalls.md](../pitfalls.md), [../settings-overlay.md](../settings-overlay.md),
[../release-and-installer.md](../release-and-installer.md), [../macos.md](../macos.md).

## 0. The kit's own runtime (from 2026-12-24)

New and migrated ports use `shared/xbox360`: own runtime, Metal, the kit's overlay and installer. Sections 1 to 11 describe the older
SpeedBreaker stack of the ports not moved yet; facts there about the console hold for both. First port:
[Most Wanted](../games/nfs-most-wanted-x360.md). Lessons so far:

- **Tiled scenes come in two layouts:** three tiles of 256 rows, or two side by side. The copy address of a tile already contains its place, in x and
  in y. Test both layouts at 1x, 2x and 3x.
- **Never wait for the GPU while holding a lock that page faults need.** One waiting writer stops every thread that writes to watched memory.
- **Measure first races with a cold shader cache.** macOS keeps compiled shaders between runs, so a second run hides the stops of a player's first.
- **An average of 60 can judder.** Log when each picture is on the screen, not when the game steps, and bin the times by the screen's refresh
  (4.17 ms on a 120 Hz Mac). A window that is covered shows nothing: log that too, or a run looks like a stall.
- **The way of a picture to the screen** (`X360_PICTURE_LOG=1` logs each stage). The window is woken when the GPU has finished a picture; woken when it
  was handed over, it showed the one before, 12 ms late (Carbon, 3x). Each picture gets a planned time (`host/picture_pace.h`). A screen takes it at its
  next possible time: every 8.3 ms, or every 4.2 ms when its rate is free (both seen on one Mac). A plan close to such a time falls to either side: 8 ms,
  then 25 ms. So the plan runs even and moves a quarter of a refresh only when pictures slip. Do not steer it by the last time on the glass: with a free
  rate the screen follows the plan, and the two chase each other.
- **Open: a screen with a free rate can fall into 12.5 / 20.8 ms** for 5 to 30 s, with an even plan and pictures ready in time. A race is 87 to 99 % even by
  chance of that. A display link that asks for a fixed 120 Hz, and a plan tied to its ticks, does not prevent it: four runs of 110 s each gave a median of
  96.8 % against 95.8 % without, and a less steady input delay (95 % within 58 to 61 ms against 48 to 52 ms). So it was taken out again.
- For timing runs start the app with `open`, full screen, on an unlocked screen nobody uses: a covered or locked window gives no display times.
- **Look in the game for its own driver** (a script function table with names): it plays whole races in tests.
- **A library built with `__FILE__` checks carries the build Mac's folders** into the DMG: `-ffile-prefix-map`. `tests/dmg_no_game_code.sh` finds it.
- Translate, compile and assemble take 81 s from DMG to app on an M1 Pro with 8 jobs, the copy of a 7 GB disc included.

### Everything compiled ahead

A port on this runtime compiles no shader and no pipeline while the game is played. How (`engine/x360/gpu/prepare.h`):

- **From the player's disc.** The port's `port_draw_recipe()` (`games/<id>/shaders.cpp`) reads the game's own effect files, pairs the vertex
  and pixel shaders as the effects' passes do, and takes the vertex layouts from the program. No shader or recorded list is in a repository or DMG.
- **At install.** `<program> --prepare <game folder> <folder>` translates and compiles everything into Metal binary archives; the installer moves them
  into the player folder (`cache/gpu/prepared`) after the app is in place. It needs no Xcode: Metal's run-time compiler is part of macOS.
- **Stale is noticed.** The archives carry the program's build id, the macOS build and the GPU's name. When one differs, the game prepares
  again before its menu, with a progress bar.
- **A covered window.** macOS slows a program whose window nobody sees (App Nap): preparing took 32 s instead of 8 to 11. The host opts out.
- **What is still missing** is compiled when it is drawn (the draw waits, so nothing wrong is shown), logged as `compiled during play`,
  counted at quit, and made before the menu at the next start.
- **Direct3D changes vertex shaders** at run time: it fills the vertex fetches in from the layout, sorts them, joins neighbours into mini
  fetches, and cuts exports the pixel shader does not read. `disc_shaders.cpp` does the first ahead, and at run time leads a changed shader back to
  the disc's own, so both give the same pipeline. The stride comes with the stream, not with the shader.
  The sorting stops where a jump lands, not at the end of a block. Which exports are cut or get another place is written in the containers
  (what both shaders know by usage and index): `linked()` does it for a pair that is not from one effect pass.
- **Shaders the game compiles itself** (Scaleform holds its shaders as source text) are in no file. A hook where the game makes them hands them to
  `gpu::prepare_now()`; they are compiled behind the game, seconds after its start and before its menu.
- **What the files do not tell** is the draw state set by the game's code (blend mode). Alpha test, write masks and sample counts are few: all are made.

### Settings rows of the picture (2026-12-25)

- Without any work in a port: Picture Look, Brightness, Contrast, Gamma, Saturation, Warmth, Resolution Scale to 5x, Anti-Aliasing.
- With hooks, by flag in `host_rows`: `ROW_ASPECT`, `ROW_BLOOM`, `ROW_MOTION_BLUR`, `ROW_DETAIL_DISTANCE`, `ROW_OCCLUSION`. Set a flag only when
  its hook is proven.
- Aspect: the game keeps drawing 16:9; hooks multiply the projection and the matrix of menus and gauges by `host_picture_shape()`, and the
  host stretches the picture to its shape. Mirror, sun glow, shadow view and movies need the same.
- Aspect, second half: menus and gauges become smaller than the picture, so what a game parks just outside its 16:9 picture comes into view (rings,
  frames, texts). `host/picture_edge.h` cuts a picture of theirs at the old edge: call it in a hook behind the function that makes the four corners, with
  the game's own scales. What reaches from edge to edge in one direction stays whole: fades, and black bars that hide the rest (Carbon's race map).
- Ambient Occlusion goes into the scene before its first copy. It fits only a game that draws smoke and glass after that; else it darkens
  things through smoke (Most Wanted: no row).
- HDR needs a scene with more than 8 bits a color.
- Proof of a render setting: capture one frame (`X360_GPU_CAPTURE`) and draw it with and without by `tests/gpu_play` (`SCALE`, `AA`, `ANISO`,
  `AO`). Two runs of a race never show the same picture.
- Traps: a hook of `recomp.toml` acts only after a new translation (its name must be in `gen/*.cpp`); a test's player folder keeps its
  `settings.ini`, so a "default" run may not be one; a cached Metal view keeps its dropped texture alive.

## 1. The reference projects

| | SpeedBreaker (NFS Most Wanted) | SpeedBreaker Carbon (NFS Carbon) |
|---|---|---|
| Source | Xbox 360 (PowerPC, Xenos GPU) | Xbox 360 |
| CPU | XenonRecomp (pinned `ddd128bc` + patches) to C++ | same, one more patch |
| OS layer | HLE xboxkrnl/XAM in C++ | + offline network stack, APCs |
| GPU | PM4 command processor to Vulkan; Xenos microcode to GLSL to SPIR-V at runtime; MoltenVK on Mac | + 7e3 float HDR |
| Game-specific code | about 12-15 % of the runtime (hooks by address) | about 7-10 %, found by fingerprinting Most Wanted |

Links are in [../references.md](../references.md). Every X360 port here is a fork of the runtime of the nearest earlier
port. Later ports reuse the platform stack only; the engine-specific hooks are rewritten (see the `../engines/` files).

## 2. How it works (static recompilation, not emulation)

1. Decrypt/decompress the XEX (`default.xex`): XenonRecomp's loader does it.
2. **Survey** the image: section ranges, `.pdata` function bounds, CRT helpers (savegpr/restgpr/savefpr/restfpr/
   savevmx/restvmx, setjmp/longjmp) by byte patterns, jump tables (XenonAnalyse), leaf-function bounds, secondary entry
   points.
3. **XenonRecomp** turns every PowerPC function into a C++ function `sub_XXXXXXXX(ctx, base)` working on a 4 GB
   big-endian guest memory. Output: `ppc-<game>/` (about 150-260 MB of C++ per game).
4. The **runtime** (`runtime/`) replaces the console: kernel/XAM imports (threads, files, saves, timers, events),
   memory, audio (XMA via FFmpeg), input (SDL3), the GPU (command processor + Vulkan renderer + shader translator),
   presenter, settings menu (`ui.cpp`), installer (in-app disc import).
5. **Game fixes** by address:
   - `PPC_FUNC(sub_X)` strong overrides of weak generated functions (call the original through `__imp__sub_X`)
   - `SB_HOOK`
   - **mid-asm hooks** declared in the game's TOML (`[[midasm_hook]] name/address/registers`); they need a re-run of
     XenonRecomp.
6. Clang compiles the generated C++ and the runtime into one native binary; `scripts/macos/make_app.py` makes the `.app`.

CI can't build releases from a public repo's sources alone: the C++ is generated from the copyrighted `default.xex`. Game
data, `ppc-*` and `game-*` are gitignored.

## 3. Start here: bring-up order for a new game

First pick the base: fork the tree of the nearest engine (same developer and engine generation if possible). Copy the
folder, `git init` or branch, then add `SB_GAME=<game>` in:
- CMake (top level, `recomp/`, `runtime/`, `tests/`)
- `game_info.h`, `user/paths.h`, `install/placement.h`
- `install/manifest.cpp` (generated by `scripts/gen_install_manifest.py`)
- `scripts/gen_import_stubs.py`
- `runtime/game/<game>/`: stubs of the `game/*.h` interface
- `runtime/region/hook_addresses.py`: SKIP_DIRS, and `namespace <game>` in its strip list

Then, each step verifiable:

1. Extract the disc, hash `default.xex`, add a `survey/games.py` entry, run `xexsurvey` to find the CRT helpers.
2. Config TOML from the base game's. The pipeline is in its header: XenonAnalyse, `fix_switch_tables.py`, recompile,
   `find_missing_tables.py`, `fix_switch_tables.py`, `leaf_switch_bounds.py --write`, recompile,
   `find_entry_points.py --write`. Iterate to 0 fatal errors (section 6 and section 8 "Recompiler and survey" list what
   usually fails).
3. Build, run with `NFSMW_GAME_DIR=<files>`; fix boot blockers one log line at a time (usually one missing kernel/XAM
   behaviour each; read Xenia's implementation).
4. Play tests: ask the tester for screenshots and screen recordings of each visual bug; analyse `[drawlog]`
   (surf/c0/d/dctl/bl0/cmask/textures per draw) offline.
5. Port game hooks by **fingerprinting** the base game's hook functions (constants, call shapes, unique immediates like
   `cmplwi r11,5000`). Give each to a read-only research agent with the base file to read; implement serially (they share
   the TOML and the regen). Prefer sharing the base game's hook file through macros + `#include` over copying.
6. Performance pass in a busy scene: `[perf]` (fps, guard stalls, world no-step), `[hitch]`.
7. Identity, changelog, README, app, release (section 11).

Typical order in which bug classes appear: survey and recompile (6, 8), kernel/XAM gaps, GPU correctness (EDRAM,
rectangle lists, tiling), threading and memory order on ARM64, then performance.

**Calibration from finished ports:**

| Game | First recompile | Size | Bring-up notes |
|---|---|---|---|
| NFS ProStreet | 4,619 FATAL to 0 (166 leaf bounds, 39 inline tables, 2 hand byte-offset tables, 2 `b +4` stub bounds, patch 0010) | 84,148 functions, 789 switch tables | boot needed four runtime fixes: `NtQueryInformationFile` class 27 (answer STATUS_INVALID_PARAMETER as Xenia), an empty `XamUserCreateAchievementEnumerator`, `XAudioGetSpeakerConfig`, the game's own `GetExitCodeThread` |
| NFS Undercover | 4,041 FATAL to 0 (patch 0011, a `data_ranges` entry, 8 hand offset tables, 4 stub bounds) | 121,352 functions, `.text` 50 % larger | job threads crashed at once until `KeSetAffinityThread` set the PCR processor |
| HP7 part 1 | 966 FATAL (VS2010 code: patches 0016-0019) | | new engine, found by disc survey |
| HP7 part 2 | patch 0021 (`ldux`, `stbux`, `stdux`, `vpkshss128`, `vpkswus128`, `vpkuhus128`), two imports answered as Xenia (`KeSetCurrentProcessType`, `VdSetDisplayModeOverride`), one `survey/games.py` entry for a shared tail after a conditional branch | | ran on part 1's runtime to the title and into combat with no runtime fix |

**Keep a "ruled out, don't redo" list per game.** ProStreet's: tile skipping, scaled resolution, shadow-map lending, point
sprites, memexport, front-buffer 1x fallback. Undercover's single-frame object flicker (still open): tester A/B runs ruled
out dynamic texture copies, vertex copies, scaled fuse, occlusion, untiled rendering and upscaling; the suspect is
game-side concurrency (render thread and render jobs). Undercover also has an open boot crash in about 1 of 40 boots
(two threads the console keeps on one hardware thread touch D3D state); a guarded skip is in place, unproven.

## 4. Running and scripting the game

- Run: `NFSMW_GAME_DIR=$PWD/game-<g>/files build/<g>/runtime/SpeedBreaker`.
- Player folder: `~/Library/Application Support/SpeedBreaker <Game>/` in ProStreet and Undercover;
  `~/Library/Application Support/<full game title>/` in the Harry Potter ports (`game/` the disc's files, `save/`,
  `settings.toml`, `logs/`, `build/` the installer's work folder; shader caches in `~/Library/Caches/<full game title>/`).
  Every port keeps SpeedBreaker's settings menu (`ui.cpp`) and its keys: F1, Cmd+, and Back+Start, until it is
  migrated to the kit's own overlay and installer ([../principles.md](../principles.md#5-migration-of-existing-ports)).
- Throwaway profile (never touch real saves): `HOME=<scratch>`; copy a tester's `save` and `settings.toml` from the
  player folder into it for career states.
- Input script: `NFSMW_INPUT_SCRIPT="15-230/1.5:A,185-186/1:START"`; mashing A from a save reaches races.
- Logs: `<player folder>/logs/*.log`.
- Useful env: `NFSMW_DUMP_FRAMES=<dir>` (every 60th front buffer as PPM; `NFSMW_DUMP_EVERY`, `NFSMW_DUMP_FROM` for
  consecutive dumps), `NFSMW_DRAW_LOG_AT`, `NFSMW_DRAW_LOG_FRAME(S)`, `NFSMW_LOG_GUARD=<seconds>`, `NFSMW_LOG_D3D_WAIT`,
  `NFSMW_GAME_TIME_LOG`, `NFSMW_ASPECT=auto`, `NFSMW_LANGUAGE`, `NFSMW_TILING=1`, `NFSMW_SHADOW_DEFER=0`,
  `NFSMW_DYNAMIC_SNAPSHOTS=0`, `NFSMW_SHADER_CACHE=0`, `NFSMW_STUB_CONTINUE=1`.
- Diagnostics added later: `NFSMW_GPU_TIMING=1`, `NFSMW_PASS_PROFILE`, `NFSMW_AB=<mask>` (features off in every other
  120-frame window), `NFSMW_DUMP_SHADERS`, `NFSMW_LOG_PS_TEXTURES`, `NFSMW_GPU_EXP` (32/64/128).

## 5. Commands

```sh
tools/XenonRecomp/build/XenonRecomp/XenonRecomp config/<g>/<g>.toml tools/XenonRecomp/XenonUtils/ppc_context.h
cmake --build build/<g>        # dev build (Homebrew libs, this macOS only)
ctest --test-dir build/<g> -j8
tools/build_deps.sh build/deps   # once, for releases (macOS 15+ libraries; in the SpeedBreaker tree it is scripts/macos/build_deps.sh)
cmake -S . -B build/release -G Ninja -DCMAKE_BUILD_TYPE=Release -DSB_GAME=<g> \
  -DCMAKE_C_COMPILER=/opt/homebrew/opt/llvm/bin/clang -DCMAKE_CXX_COMPILER=/opt/homebrew/opt/llvm/bin/clang++ \
  -DCMAKE_PREFIX_PATH="$PWD/build/deps" -DFFMPEG_XMA="$PWD/build/deps/ffmpeg-xma"
python3 scripts/macos/make_app.py build/release build/app-release --dmg --min-macos=15.0
python3 scripts/macos/check_app.py "build/app-release/<App>.app"
```

## 6. Recompiler bug classes (XenonRecomp patches)

Unknown opcodes are fatal, so a new compiler generation shows up quickly. Patch numbers are those of the vendored
XenonRecomp patch series.

- **Missing opcodes:** write a XenonRecomp patch plus instruction tests with an independent Python model
  (`tests/gen_instr_tests.py`); mind XenonRecomp's reversed vector layout (`vslo` as a pshufb). Seen: 0009, 0010
  (`vcmpgtuw(.)`, `vpkuwus`, `vslo`), 0011 (`vpkuwus128`), 0017 (VS2010 code: `bdzf`, `addc`, `addme`, `subfze(.)`, update
  loads/stores such as `lfsu`, `lhzu`, `lwzux`, `sthu`, `stfdu`, and `lvehx`; the first recompile of such a game gave 966
  FATALs), 0021 (XDK 20500 code: `ldux`, `stbux`, `stdux`, `vpkshss128`, `vpkswus128`, `vpkuhus128`; the earlier game's
  output stayed byte-identical).
- **The disassembler can match the wrong CPU's opcode:** it matched PowerPC 405 multiply-accumulate (`mullhwu.`) before
  Xenon's `vsldoi128` (opcode 4). Skip the 405 forms when VMX128 is on.
- **`bdzlr` / `bdnzlr` do not end a function (patch 0019).** XenonAnalyse tested only BO's "ignore the condition" bit; the
  right test is `(BO & 0x14) != 0x14`. A leaf without `.pdata` (the CRT `memset`) ending in `stb; bdzlr; stb; bdzlr; stb;
  blr` was cut after the first `bdzlr`, so its tail stored one byte where it should store 2 or 3. A game then corrupts
  memory minutes later (a Wwise heap, a crash after 3-4 min of combat). **It was a real bug in all five ports** (the CRT
  `memset` cut in each, with 454 to 2,269 callers): `grep` the generated C for functions ending at a `bdzlr` and compare
  function by function, not by file (functions shift between split files).
- **VS2010 jump-table forms (0016):** the address is built `lis` / `slwi` / `addi` / `lwzx` (index shift between the two
  halves) with `nop`s inside the byte and halfword sequences. XenonAnalyse found 0 tables until the match skipped `nop`s
  and took shift-first patterns.
- **CTR branches out of the function are tail calls (0018):** `bdz`, `bdnz`, `bdzf`, `bdnzf`, `bdnzt` to an address
  outside the function become a conditional tail call, not a `goto` to a label the function lacks.
- **Speed (0020):** `cache_registers = true` makes each function's guest registers locals (stored to `ctx` before calls and
  returns); GPR/FPR save/restore helpers inline. `tso_exempt = [addresses]` gives plain loads and stores to listed
  functions under `SB_GUEST_TSO`: under TSO every guest load is an `ldapr` (about 3.5 ns, they serialize loads) and **TSO'd
  loads were the top CPU cost** (a 4x4 matrix multiply 245 to 66 ns without; main thread 9.1 to 5.2 ms a frame). Exempt
  **leaf math and `memcpy` only**: no `lwarx`/`stwcx.`, barrier or MMIO (the recompiler refuses those), no spin loop, no
  integer flag another thread polls. Each game needs its own list from its profile. Keep TSO on globally.
  `-fvisibility=hidden` on the recompiled library removes the dyld stubs of the weak `sub_` wrappers.
- **Branches to an address that starts no function were silently dropped.** A `b`/`bc` out of the current function to a
  non-function address became `// ERROR <addr>` + `return` with no FATAL; a tail call into a mid-function leaf never ran
  and the game crashed 106 s into a new game. Patch 0014 makes it FATAL and deletes stale `ppc_recomp.N.cpp` from earlier
  runs; `find_entry_points.py` takes direct branches into another function's middle as entries. **Check released builds
  too:** `grep -c '// ERROR [0-9A-F]'` over the generated C++ counts drops (the NFS ports had 27 to 69). Each is a possible
  silent bug. In Undercover all 69 were dead (bogus starts from exception-handling data, SEH `__finally` handlers the
  runtime never calls). In ProStreet 25 were bogus starts from EH data and 2 sat in a leaf split in three (a `b` to its own
  `blr` with r3 set, and a dead `b`), fixed with manual bounds. Run `eh_data_ranges.py` before counting drops.
- **C++ exception functions carry 8 data bytes before them** (handler + EH data; `.pdata` ExceptionFlag). XenonRecomp
  decodes them as code and reports "switch case jumps outside its function" by the hundred. `survey/eh_data_ranges.py`
  writes them as `data_ranges` (patch 0011). The leftover scan reaches those bytes before the real function and makes an
  overlapping bogus copy plus fragments; a secondary entry inside the function is compiled from the first function
  containing it, the bogus copy.
- **`find_entry_points.py` read its own comments as entries:** the configured list was parsed with `0x([0-9A-F]+)`,
  catching the `in .pdata fn 0x...` notes, so real function starts dropped out. Parse only each line's leading address.
- **Basic-compressed XEXs** got a too-short image buffer (patch 0013): size it from the blocks, not `imageSize`.

## 7. Per-game lessons that generalise

Details, addresses and numbers are in the engine files; see [../games/README.md](../games/README.md) for which game is
which.
- Harry Potter 5 (Order of the Phoenix) exposed the silent branch drop, the EH data bytes and the clear-by-drawing EDRAM
  problem.
- Harry Potter 6 (Half-Blood Prince) exposed wait order, both rectangle-list corner orders and predicated tiling.
- Harry Potter 7 part 1 (Deathly Hallows) exposed the VS2010 recompiler gaps, `bdzlr`, XMA through MMIO, the dispatcher
  broadcast cost, pipeline stalls, `param_gen`, tfetch overrides, the scaler shape, occlusion timing and the depth-only
  clear. Most of its fixes were backported to every other X360 port as runtime code copied as it is. Skipped everywhere:
  the `MmQueryStatistics` change (not imported, or only through XAPI) and patch 0020's `tso_exempt` (needs a per-game list
  from a profile). XMA through MMIO is used only by part 1: kept unused in HP5/HP6, left out of the NFS ports.
- Harry Potter 7 part 2 exposed XAM dialog stubs, the cutscene skip, vertex-shader variants and per-setting auto
  resolution.

## 8. Pitfalls and solutions

**Recompiler and survey**
- **SEH has no runtime:** `__C_specific_handler` / `RtlUnwind` are stubs and `RtlRaiseException` stops; code reached only
  from `.rdata` scope tables (`{begin, end, handler, target}`) never runs.
- **`scripts/dis.sh` / llvm-mc skip undecodable words** and later addresses shift by 4: print them as `.long`.
- **XenonRecomp segfaults if the output dir is missing:** `mkdir -p ppc-<game>` first.
- **extract-xiso ignored `-d`** in one run: check where it extracted, rename to `files`.
- **Jump tables:** "borrowed bounds check" tables are dropped by `fix_switch_tables.py` and must come back through
  `find_missing_tables.py` (inline). Check that each dropped base is re-decoded or is dead code. Byte/halfword offset
  tables and `b +4` tail-call stub bounds may need hand entries.
- **Unreferenced data inside `.text`** (a table after the import thunks): declare it in the config's `data_ranges`.
- **Leaf functions ending in a `bctr` tail call** and **data-referenced entries after a `bctr`** need the survey-script
  fallbacks (`leaf_switch_bounds.py`, `find_entry_points.py`).

**Kernel/XAM**
- **Import stubs exit loudly** (`NFSMW_STUB_CONTINUE=1` to keep going). Each boot blocker was one missing kernel/XAM
  behaviour; read Xenia's implementation.
- **The game reads kernel objects directly** (KTHREAD fields): host-object handles break it. Hook the game's own XAPI
  wrapper. `GetExitCodeThread` does this in every EA X360 game seen: hook the XAPI function (fingerprint:
  `lwz 11,4(3); clrlwi. 11,11,24; ... lwz 11,320(3); ... li 11,259`).
- **Per-processor data** at PCR+0x10C: `KeSetAffinityThread` (XSetThreadProcessor) must set the PCR processor, or every
  thread runs as processor 0 and job threads crash.
- **`ExGetXConfigSetting`:** the secured AV-region case fell through into the user category (answered as a time-zone 0),
  and `USER_COUNTRY` is one byte, not a big-endian DWORD.
- **`NtSuspendThread` / `NtResumeThread` write the previous suspend count.** XAPI `ResumeThread` returns it; a game thread
  wrapper that read stack garbage (-1) closed a worker as "not resumed".
- **`KeInitializeDpc`** fills the KDPC (type 19, routine, context).
- **`XamListener` is waitable** (signalled while notifications are queued, as Xenia): a thread that wait-anys on a notify
  listener and events spun forever on STATUS_INVALID_HANDLE. Log a wait on a non-waitable handle once.
- **`MmQueryStatistics`:** a game sizes its last heap from it. Count the runtime's own physical heap as not the title's:
  available = 512 MB less the kernel's 0x300 pages and the title's own. It changes heap sizes in other games: retest each.
- **`XamContent*` complete their XOVERLAPPED and return ERROR_IO_PENDING (997)** (`XamContentGetCreator`,
  `XamContentGetDeviceState`; `xam_overlapped_test` checks every Xam* export). A loader that takes any other return as a
  failure reported "Load Failed" for every save. Check each Xam export that takes an overlapped.
- **`XGetGameRegion`:** answer 0xFF (`XC_GAME_REGION_NA_ALL`) for a USA disc; 0x03FF ("all regions") made one title load
  British English text. Matters for any game that branches on the region.
- **XAM dialogs that end the game:** `XamShowMessageBoxUIEx` (10 args, as `XamShowMessageBoxUI`) and `XamShowKeyboardUI`
  (return the default text, complete the overlapped request) were unimplemented stubs that called `_Exit(3)`.
  `XamUserGetSigninState` should sign in user 0 only (the game may poll users 1-3).
- **XMA through XAudio's MMIO registers:** a game on XDK 11775 XAudio programs XMA contexts itself (a 96-byte shadow copied
  into the 64-byte hardware context, then a `stwbrx` of the context's bit to a kick register); the runtime's XMA API path
  never ran. `cpu/guest_mmio.h` (force-included) sends the recompiled code's MMIO stores (`PPC_MM_STORE_U32`, a store
  before `eieio`) for 0x7FEA0000-0x7FEAFFFF to `XmaWriteRegister`: kick (0x650, one decode pass), lock (0x690, nothing
  needed: passes are synchronous), clear (0x6A0, Xenia's `Clear`), context array address in 0x600 (`XmaInit` sets it). A
  read offset changed since the last pass drops the frame in progress (as Xenia). Check for it when a game's XMA voices
  are silent.
- **Wait order:** the old dispatcher let any thread take a signalled semaphore or auto-reset event, also one that started
  waiting after the release. NT satisfies the threads already waiting inside the release. A render thread released a
  semaphore the main thread waited on and at once waited on it itself: it took its own release back, the main thread
  waited forever and boot stalled at frame 2. Fix (`runtime/kernel/wait_queue.h`): tickets; a semaphore's count or an
  auto-reset event's signal goes to wait-any waiters oldest first; wait-all waiters take when all are signalled and hold
  no one up.
- **Dispatcher: a per-wait condition variable.** All waits on one condition variable broadcast to every guest thread on
  each release: one main thread spent 48 % of its samples in `psynch` (`__psynch_cvbroad`, `mutexdrop`, `mutexwait`).
  With `kernel/dispatcher.cpp` + `kernel/wait_queue.h`, each wait has its own `WaitSignal` and a change wakes only the
  threads queued on that object (`NotifyAllLocked` still wakes all for thread exit, XNotify, resume). 1x went from 52 to
  60 fps. `NFSMW_WAKE_ALL=1` = old broadcast for an A/B.

**GPU and shaders**
- **EDRAM aliasing:** games overlap render targets in EDRAM and rely on one clear for both. The renderer models layouts as
  separate images, so look for targets created once and never cleared (`[renderer] EDRAM target:` log lines). Fix:
  `ClearOverlappedDepth` (MSAA-aware: 2x doubles rows, 4x rows and columns).
- **Clears by drawing:** D3D **clears by drawing a 4x MSAA rectangle at half pitch** over a 1x surface (same tiles). One
  scene was never cleared (reversed depth only grew, bloom accumulated to yellow/white). Fix `PropagateDrawClear`
  (`gpu/draw_clear.h`): a drawn clear also blits into every layout at its base with the same tile rows; cut it to what the
  console's clear could reach (`EdramBounds`: the pitch's columns, the EDRAM rows after its base), because an untiled
  draw's scissor is its whole target. Switch `NFSMW_DRAW_CLEAR=0`. A depth-only rectangle clear with alpha test on is
  still a clear: in depth-only mode neither alpha test nor the bound shader stops it (`Draw::pixelShaderRuns`;
  `NFSMW_DRAW_CLEAR_DEPTH_ONLY=0` = old rule; otherwise 3 shadow cascades kept each other's casters, with sliding dark
  polygons at night; cost 0.3-0.7 ms of GPU a frame).
- **Shader features silently dropped:** grep the translator for parsed-but-unused outputs (depth export `oDepth` was parsed,
  never written); unimplemented fetch opcodes (`getWeights`, opcode 19) make whole object classes vanish.
- **ARM64 memory ordering:** random one-frame glitches only in busy scenes, not reproducible by capture: A/B with
  `-DSB_GUEST_TSO=ON` (acquire loads / release stores in recompiled code, `runtime/cpu/guest_tso.h`) first; it is the
  cheapest discriminator.
- **Guard stalls** (`guard: N stalls, X ms stalled` in `[perf]`): the CPU waits for the GPU on vertex or texture memory.
  Diagnose with `NFSMW_LOG_GUARD=<seconds>` (names the guest function and range). Fix: copy "dynamic" ranges into the
  ring. **Never snapshot memory with a GPU write pending or owned** (one title's blinking was a snapshot of the scene
  resolve target taken before the resolve landed).
- **Fill Screen and movies:** without an XMV aspect float, enable the projection hook only while 3D views are drawn, or
  movies stretch.
- **Two game threads the console keeps on one hardware thread can run in parallel on the Mac** (a D3D state crash). Probe
  which processor each thread asks for before blaming the renderer.
- **Write watch per 16 KB host page let vertex data tear:** a CPU store to one 4 KB guest page opened the whole host
  page, so stores to its neighbour guest pages went unseen while a recorded draw still had to read them: one-frame vertex
  explosions (11 glitches in 18k frames at 60 fps; 0 after). `runtime/kernel/write_watch.cpp` now waits for pending GPU
  reads of the other guest pages before opening (`NFSMW_GUARD_NEIGHBOURS=0` = old rule; diagnostics `NFSMW_GUARD_RACE=1`,
  `NFSMW_GLITCH_WATCH=1`). The race was latent in the NFS games; check any port with the diagnostics.
- **Full-screen quads from D3D x/y 0 leave column 0 / row 0 undrawn above 1x** (stale line on the top/left edge in menus):
  `runtime/gpu/edge_snap.h` snaps w=1 vertices on the target's left/top edge (`NFSMW_EDGE_SNAP=0` off). GLSL push
  constants: a `vec2` aligns to 8 bytes, use two floats to match the C++ struct.
- **Rectangle lists in both corner orders.** The vertex shader assumed the right angle at v0 (`v3 = v1 + v2 - v0`,
  triangles 012 and 132). One game's D3D clears and resolves give `0,0 w,0 w,h` (right angle at v1): the scene clear drew
  a parallelogram and left a triangle of old frames (3D only in a slanted band). Rule (`gpu/rect_list.h`): the right
  angle is opposite the longest edge; the fourth corner is it reflected across the diagonal; the second triangle shares
  the first one's diagonal. Xenia handles both orders.
- **Predicated tiling with per-tile bin masks.** The untiled renderer draws tile 0's draws over the whole target and
  skips later tiles. That assumes every draw runs in tile 0 (true in the NFS games). One game's D3D sets each draw's bin
  mask to the tiles it touches (2 tiles, left/right halves; tile 0 selects 0x80000003, tile 1 0xC; masks 0xA2/0xA8/0xAA),
  so right-half-only draws ran nowhere: blinking models, sky through missing geometry. `gpu/tile_predicate.h`: in the
  drawn tile, a predicated scene draw runs when its mask selects any bin; state, resolves and waits keep the console's
  rule. To check another port, log predicated packets (mask, select) for one frame. Switches: `NFSMW_TILE_PREDICATE=0`
  (old rule), `NFSMW_LOG_PREDICATE=1` (log). The three-tile NFS games mask every scene draw 0xFFFFFFFF in tile 0, so the
  new rule changed nothing there.
- **Pipeline waits after a loading screen are bounded** (`gpu/pipeline_wait_budget.h`): for 2 s after a loading screen (a
  frame of under 64 draws) each new pipeline was waited for in full, one at a time (cold MoltenVK: 100-600 ms each, a 9.3
  s frame). Now 50 ms a frame, 100 ms in all, the rest queue at once and their draws are skipped until ready.
  `NFSMW_PIPELINE_LOAD_WAIT_US`. More workers or `MVK_CONFIG_SHOULD_MAXIMIZE_CONCURRENT_COMPILATION` did not help (Metal's
  compiler is the limit).
- **Pipeline warm-up** (`gpu/pipeline_list.h`): every pipeline drawn with is kept with its guest shaders' microcode in
  `pipelines.list` beside `pipelines.bin` (`~/Library/Caches/<game>/`, never shipped). At boot the shaders are translated
  and the pipelines queued on the workers. `NFSMW_PIPELINE_WARMUP=0` = off. A first visit is unchanged: its draws are
  skipped while they compile (waiting 0.3-2.5 s would freeze the game).
- **The Metal cache is ONE shared cache for every unbundled program**, not per executable path: a rebuilt binary at
  another path with another signature still hits it, but many runs can evict it, so a "second run" is not always warm.
  `MVK_CONFIG_FAST_MATH_ENABLED=0` makes Metal compile anew (a cold-cache test). A fresh `HOME` is a first run for
  `pipelines.bin` / `.list`, not for the Metal cache (`$(getconf DARWIN_USER_CACHE_DIR)com.apple.metal`).
- **The pipeline cache is loaded on its own thread** (`gpu/pipeline_cache_load.h`, `nfsmw-cacheload`): MoltenVK's
  `vkCreatePipelineCache` compiles every Metal library in the data before it returns (12-22 s when Metal's cache was
  evicted) and ran on the command processor's thread: a black screen at boot. Until it is there pipelines are made with no
  cache and nothing is saved.
- **`param_gen` (pixel parameter generation, `gpu/param_gen.h`):** with `SQ_PROGRAM_CNTL.param_gen` set, the console writes
  the pixel's position (vPos, whole numbers) and face (sign of x) into the pixel shader register named by
  `SQ_CONTEXT_MISC.param_gen_pos`. Without it every pixel was lit as if in the screen's corner (spot lights slid). The
  register is part of the pipeline key; the pixel variant defines `PARAM_GEN` and writes `(gl_FragCoord.xy - 0.5)` over
  the render scale, x's sign bit for a back face, zw 0. `NFSMW_PARAM_GEN=0` = old rule.
- **`tfetch` filter overrides (`gpu/texture_filters.h`):** a tfetch instruction carries its own mag/min/mip/anisotropy
  filters that replace the fetch constant's (Xenia merges them). The translator records the first tfetch's filters per
  slot and the draw patches fetch dword 3 (also the texture cache's key). `NFSMW_SHADER_FILTERS=0` = old rule.
- **Scaler source shape (`gpu/scaler.h`):** a game may render a front buffer smaller than its display mode and have the
  console's scaler stretch it (one title: 1152x720 to 1280x720, `VdInitializeScalerCommandBuffer` source 0x048002D0, output
  0x050002D0): shown at its own 1.6:1 the picture had 10 % side bars. A front buffer of exactly the scaler's source size
  is shown at the output's shape. A 1280x736 buffer programmed to a 1280x720 output loses its side bars the same way.
- **Resolve repeat (`gpu/resolve_repeat.h`, `NFSMW_RESOLVE_REPEAT=0`):** a resolve of the same surface to the same address
  with nothing drawn between skips its copy.
- **Resolve cover (`gpu/resolve_cover.h`, `NFSMW_RESOLVE_COVER=0`):** a page a 32-bit resolve covers whole is not filled
  first, and a texture of the resolve's surface whose texels it all writes takes its words whatever wrote the memory
  before. Needed when a game reuses a big map's memory for post buffers.
- **Resolve untouched** (`NFSMW_RESOLVE_UNTOUCHED`): scaled resolves leave unwritten pages unfilled (a shadow cascade's
  range held the other cascades' tiles: about 1480 slot fills a frame for nothing). Pays only in games with such cascades.
- **Occlusion queries: a provisional END report.** A game that reads each query once, a fixed number of frames after
  Issue, and ignores the return value sees D3D `GetData` turn a pending query (report still the 0xFFFFFEED marker or
  fence not passed) into **1 sample** = visible. Counted queries (`NFSMW_OCCLUSION`) store an END's report when its
  submission completes: at 60 fps with a slow GPU (2x: 30-40 ms) that is too late (lens flares through walls, only at
  60 fps / 2x). Fix: when the command processor reaches a counted END it stores at once the count last stored at that
  address (`gpu::zpd::LastCounts`), and the real count overwrites it when it lands. A first use stays pending.
  `NFSMW_OCCLUSION_PROVISIONAL=0` = off; the `[zpd]` line counts "provisional first". Evidence: `NFSMW_OCCLUSION=0` (no
  flares), `NFSMW_OCCLUSION_FAKE=5000` (flares exactly as reported).
- **Vertex-shader variant without the rectangle-list corner code** for every non-rect draw (`NFSMW_VS_PLAIN`, about 0.4 ms
  at 2x). Pays only in vertex-heavy games (3,400-8,600 draws); it cost 0.1-0.2 ms or gave nothing at 200-1,000 draws.
  Measure paired 120-frame windows with `NFSMW_AB` per game before keeping a GPU change.
- **Auto internal resolution per game and per frame-rate setting:** a heavy game at a 60 fps gameplay setting needs a
  smaller budget than at 30 (one title on an M1 Pro: 1x 12.7 ms, 1.5x 17.4 ms, 2x 20.7 ms). Let Auto follow the setting
  live, and have the overlay's Auto label use the same rule.
- **Cost splitting:** `NFSMW_GPU_EXP` 32/64/128 (draws cut to one pixel, small textures, no large ones) splits a pass's
  cost into vertex, texture and fill.

**Cutscenes and game logic**
- **Cutscene skip: use the game's own skip when it has one.** A skip that ended the movie at end-of-file stopped only the
  picture: the cutscene's sound (Wwise, a separate stream) played on, and where the level waits for the cutscene's
  timeline the screen stayed black (140 s). EA Bright Light games have their own B skip, gated by a "seen movies" list in
  the save: answering "seen" (one hook) makes it work on first viewings, with sound and timeline handled by the game.

**Build, tests, release**
- **`SB_GAME_CARBON` is also defined for ProStreet** (and the ProStreet macros for Undercover): every `#ifdef` of the base
  game applies unless guarded with `&& !defined(...)`. Audit all of them for a new game (installer rejections, settings
  visibility, update repo, theme, HDR, shadow map).
- **Source-text tests** (`settings_offered_test`, `gpu_wait_backoff_test`, the region address check) pin `#ifdef` lines and
  addresses: update them with the code.
- **`swapchain_use_test`** fails under a full parallel ctest run and passes alone (flaky upstream test).
- **Homebrew libraries** make an app that runs only on the build Mac's macOS (`check_app.py` fails): use
  `tools/build_deps.sh build/deps` for macOS 15+ releases.
- **Tag clash in a fork:** a fork of a repo that already has `v0.1.x` tags needs its own tag scheme (`<game>-v<ver>`). An
  account can fork a repo only once, so a second sibling is a standalone repo with full history.
- **Patch application:** `setup_tools.sh` applies XenonRecomp patches only when `tools/XenonRecomp` is missing, so older
  trees stayed at an old patch level and their checked-out `ppc-*` went stale. `git am` new patches into `tools/XenonRecomp`
  too.
- **The kit must ship every force-included header** (a first clean install failed on `guest_mmio.h`).
- **Forking a port:** never copy CMake build folders (`tools/*/build`, `build/deps`) between repositories: they keep the old
  repository's absolute paths, and a rebuild silently compiles the old sources.
- **Dirty builds:** build releases from a fresh `git clone` of the release branch when the checkout has uncommitted
  files, else the version string says `-dirty`.
- On a shared machine compare against a pre-change build alternately at low load (a load-27 run showed a false 57 to 43
  fps drop).

**Diagnostics**
- **Cmd+D captures the frame after the key press:** useless for one-frame glitches; use logs.
- **`screencapture`** needs Screen Recording permission; use `NFSMW_DUMP_FRAMES` (convert PPM with `sips`).
- **Frame dumps can hide timing bugs** (slower = different timing). For flicker, ask the tester for a screen recording and
  count 1-2-frame brightness spikes (ffmpeg `signalstats` YAVG).
- **Ask for env-toggle runs early:** one tester run per suspect is faster than an automated hunt.
- **`sample` slows the game itself** (30-45 fps while it runs) and makes the main thread look 99 % busy. Use per-thread CPU
  time from `proc_pidinfo` (`PROC_PIDTHREADINFO`) and per-frame GPU timing (`NFSMW_GPU_TIMING=1`, `NFSMW_PASS_PROFILE`).
- With other games sharing the GPU, compare in-run: `NFSMW_AB=<mask>` turns features off in every other 120-frame window
  and the gain is the median over adjacent window pairs.
- Checklist for a new port: `[zpd]` (provisional), a draw log of a shadow frame (clears with alpha test on),
  `NFSMW_PIPELINE_WARMUP`, the `[resolve]` per-frame line, `param_gen` shaders in the first minutes of a night level,
  logged predicated packets for one frame, and the `// ERROR` drop count.

### Typical render sizes (for Resolution Scale)

Typical, not measured per game:
- Output 1280×720 (some games also 1080p output). Many games render below it and let the display scaler stretch the
  picture: HP7 DH1 renders 1152×720; HP5 and HP6 use a 1280×736 front buffer shown as 1280×720 (measured in the kit).
  Sub-HD sizes such as 1024×600 or 1152×640 are common on this console (not measured here).
- The base is the size the game renders, not the 1280×720 output. From 720 lines: 2x fills a 1440p monitor and 3x a 4K
  TV exactly; fractional steps (1.5x) follow the same rule.

Measure each game's own base at 1x and record it with its scale table in the game page
([games/README.md](../games/README.md#resolution-scale-table),
[settings-overlay.md](../settings-overlay.md#resolution-scale-2026-12-17)). These are starting guesses, not facts about
a game.

## 9. Compile time

A 151 MB generated tree (176 files, the EA UK engine) compiles with Apple CLT clang at -O3 in about 50 s on 8 jobs (M1
Pro). The installer model is fine for that size. The NFS games are larger (about 170 MB in 625 files and about 260 MB in
472 files; the HP2 and NFSU2 ports on other platforms have 63 and 83 files). Measure the largest first.

## 10. Backport rule

Every runtime-level fix found in one X360 port applies to the others. Compare function by function, not by file; apply
XenonRecomp patches to every tree's `tools/XenonRecomp`; keep a per-game switch (`NFSMW_*=0`) for each new rule so a
tester can A/B it; measure GPU changes per game before keeping them.

## 11. Release model: the installer kit (current guidance)

**The installer-kit model is the target for every X360 port**: the DMG holds **no prebuilt game code**; the game is
recompiled and compiled on the player's Mac from their own disc. See [../release-and-installer.md](../release-and-installer.md).
The Harry Potter X360 ports established the kit. The two NFS ports (ProStreet, Undercover) **still ship** a
prebuilt-binary DMG plus an LGPL source archive (FFmpeg tarball + `patches/ffmpeg/*.patch` + `scripts/build_ffmpeg_xma.sh` +
libmspack from `tools/XenonRecomp/thirdparty/libmspack`) as of prostreet-v0.1.3 / undercover-v0.1.3 (2026-11-28); moving
them to the kit is open. The prebuilt model is not for a new port.

- **Keep:** self-contained repos (vendored XenonRecomp + patches, runtime, configs), SpeedBreaker's settings menu
  (`ui.cpp`, until the port moves to the kit's overlay), the in-app disc import (`runtime/install/`), the player folder and logs, credits (project(u), hedge-dev,
  Xenia) and a "no game files" notice.
- **DMG = installer + kit:** a prebuilt XenonRecomp (arm64, minos 15); the game TOML and hand-made jump tables (addresses
  only); the runtime as objects plus a link list (the `tools/kit.py` approach of the NFSU2 port); FFmpeg-xma and SDL3
  dylibs (LGPL, dynamic: the right to relink is kept).
- **Installer flow (as built for the HP ports):** CLT check, choose ISO, extract (`mac/xiso.py` reads XGD2) while hashing
  every manifest file with SHA-256 (`default.xex` first; the XEX title ID tells another edition, exit 5, from another game,
  exit 4), write the runtime's `.nfsmw-install` marker so its own installer screen never runs, run XenonRecomp (4 s) on the
  player's xex, check its output file by file against the tested hash list, compile with CLT clang (`xargs -P` = performance cores) and link,
  assemble the app in `/Applications`.
- **Checks:** `tests/dmg_no_game_code.sh` (disc names and hashes, `sub_8...` name counts, code windows of the *decrypted*
  XEX image: the XEX itself is encrypted and compressed), `tools/publish_check.sh`.
- **Repo cleanup for a fork:** drop the base game's leftovers (Carbon/MW files in ProStreet, ProStreet's in Undercover),
  except hook files shared through `#include`.
- **Kit completeness:** the kit must ship every force-included header and the XenonRecomp patch series at the level the
  game's TOML needs.

**Risks to measure first, on the largest game:**
- **Compile time** of the generated C++ with Apple clang (section 9). Go/no-go used so far: a clean compile in about 15
  minutes or less means full alignment; otherwise rethink (fewer or larger files, optimisation level, or a bundled
  toolchain).
- **Compiler:** dev builds use Homebrew LLVM clang and the generated code is "Clang-only"; Apple clang (CLT) must be proven
  on each new game (unverified for the two largest NFS trees). If it fails, the kit would have to ship a clang (large).
