# Engine: EA Bright Light (Harry Potter and the Deathly Hallows, Parts 1 and 2, Xbox 360, 2010-2011)

**Not the OotP/HBP engine** ([ea-uk-x360-hp5-hp6.md](ea-uk-x360-hp5-hp6.md)). Only the platform stack (runtime, XenonRecomp,
installer kit) carries over from those ports; their game hooks do not. A disc survey showed the difference after the port
was expected to be an OotP/HBP sibling: **verify the engine claim first.**

Platform: [Xbox 360](../platforms/xbox360.md). See also [top issues](../top-issues.md),
[settings overlay](../settings-overlay.md), [release and installer](../release-and-installer.md).

## Identity

| | DH1 | DH2 | OotP / HBP |
|---|---|---|---|
| Engine | EA Bright Light (`...\DH\dev\code\libs\{Npc,Entity,Gfx,...}`) | same | EA UK (`eauk_*`, `rw::core`) |
| Linked exe | `Game_FINAL.exe` | `Game_FINAL.exe` | `hp_unity_f.exe` |
| Title id | 454108F9 | 45410955 | 45410819 / 454107FA |
| Compiler / XDK | VS2010 (16.0.10224), XDK 2.0.11775 | XDK **2.0.20500** | XDK 7776 (HBP) |
| Archives | zlib levels `<prefix>_<level>.bin.gz` (raw zlib `78 DA`) + `_anim.bin`; front end `frontend~frontend*_<lang>.bin.gz` | same | BIGF `.big` |
| Audio | Wwise `.pck` (AKPK) on XAudio2 / XMA | Wwise; XMA only for title/story-text music; cutscene audio in `DH2_CS*.pck` | `.mus` stream; OotP no XMA, HBP XMA through `XMA*` imports |
| Movies | loose VP6 (`MVhd`) in `HD/` and `PAL/`; the game's own player, one frame per game frame | **WMV (wmv3, video only) through the XDK's XMV player**, paced by its audio clock | VP6 in `movies.big` |
| Disc | 242 files, Kinect data | 145 files, no Kinect data (code left in exe), only `eng_gb` front end | `saves/` on HBP disc |
| Cutscene skip in game | none | **B, only for a movie this save has seen** (32-slot seen list at save+308) | |
| Other | no `eauk_`, RenderWare or Havok | | |

## How to recognise it

No big archives; loose `.bin.gz` level files; `.pck` Wwise banks (`Deathly_Hallows.pck`, `DH1_Streamed.pck`,
`DH1_<Language>.pck`); XEX with basic compression; a `kinect.xex` on DH1.

## Subsystems that mattered

| Subsystem | Notes |
|---|---|
| Present path | D3D `SetRenderState_PresentInterval` is called once at device creation with TWO (30 fps). `SynchronizeToPresentationInterval` packs the interval (0/1 to 1, 2 to 2, 4 to 3) into bits 8-11 of a command-processor interrupt: **the present hook point** |
| Clocks | real-time clock and game clock; the game times its world by the measured gap (dt), so nothing else changes at 60 fps. DH2 (not DH1) clamps a frame's dt to 100 ms |
| Wwise | own worker thread; wait-any on an XNotify listener; random containers with bit arrays; allocator pools (TLSF) |
| Heaps | heap 0 is sized from `MmQueryStatistics`; heap 1 a 288 MB physical arena; Wwise gets a physical heap |
| XAudio / XMA | the XDK programs XMA contexts itself through MMIO registers (kick, lock, clear, context array) |
| Light queries | a ring of occlusion queries read once, two frames after issue, ignoring the return value |
| Shadow cascades | 3 x 1024x1024 in one D24S8 resolved to a 3072x1024 texture |
| Save loader | `XamContentCreateEx`, open `save:\auto.sav`, `XamContentGetCreator`, read 812 then 19,548 bytes |
| Region check | US English `eng_us` only for `XGetGameRegion` == 0xFF |

Boot needs **no game hooks**: XAPI `GetExitCodeThread` (hooked in OotP/HBP) is not linked in DH1. The three boot stops were
generic kernel bugs (game pages).

No tiling (every predicated packet has mask and select 0xFFFFFFFF), one sample a pixel in the scene (Part 1: first level, Part 2: Gringotts; an earlier note said two), all colour targets `k_8_8_8_8`.

## Recompile lessons (XenonRecomp patches)

| Patch | What | Evidence |
|---|---|---|
| VS2010 jump-table forms | absolute, halfword-offset and byte-computed tables | XenonAnalyse found 0 tables; 202 `bctr`s |
| 18 new opcodes | `bdzf`, `addc`, `addme`, `subfze(.)`, update loads/stores, `lvehx` | first recompile: 966 FATALs |
| CTR branches out of the function | = conditional tail calls | a `bdz` chain in stubs |
| `bdzlr` / `bdnzlr` do not end a function | CRT `memset` (a leaf, no `.pdata`) | see below |
| DH2 opcodes | `ldux`, `stbux`, `stdux`, `vpkshss128`, `vpkswus128`, `vpkuhus128` | DH1 output byte-identical |
| speed | `cache_registers`, `tso_exempt` for pure-math functions, inlined GPR/FPR save/restore | main thread 9.1 to 5.2 ms a frame; generated C 69 MB in 57 files (re-measured 2026-11-28) |

- A leaf-bounds script found 11 leaf functions with jump tables (cleared 195 "switch case outside its function" and 48
  "branch to a non-function start" FATALs).
- **`tso_exempt` needs a profile per game:** the `ldapr` loads under `SB_GUEST_TSO` cost about 3.5 ns each; a 4x4 matrix
  multiply took 245 ns a call, 66 without TSO. Exempt only pure math or copies with no spin loop and no integer flag store.
- A mid-function branch target after a conditional branch (a shared tail) is missed by the entry-like rule: add it as an
  entry in the game's survey config.

## Files, shaders and developer variables (on the kit's own Xbox 360 layer, 2026-12-25)

From reading both programs and Part 1's disc; what was not seen in a running game says so.

- **Level file** (`*.bin.gz`): one zlib stream. Big-endian: size of the name table, number of names, then id (4 bytes) and a zero-ended name each. Names
  carry their kind before a colon: `TEX`, `SHDR`, `MSH`, `ANM`, `SKL`, `EFFECTDEF`, `FRONTEND`, `POLYSOUP` and others.
- **Shaders:** compiled containers on whole words, a pass's vertex container followed at once by its pixel container; a vertex container alone draws depth
  only. Part 1's 36 level files hold 408 pairs and 24 vertex shaders alone, in 45 effects. The last technique of an effect is `HAL9000`, a vertex shader alone.
  A reader for both games: `games/hp7dh1/levels.cpp` in Part 1's repo. The blend and depth states of the passes are not decoded yet.
- **The program's own shaders** (Part 1: 62) stand in one table of pointers (823C8950). Each pass loads its own from it, so the loading function tells which
  belong together. Direct3D's clear shaders are the same bytes as in other games: Part 1 8202AEB0 and 8202AE88, Part 2 8203DB30 and 8203DB08.
- **Developer variables** are still registered by name: Part 1 315 (by 823A89B0), Part 2 402 (by 823E2A00), 262 names in both: `BLOOM_*`, `DOF_*`, `LOD_Scales*`,
  `Shadow*`, `CAMERA_ZFar`, also `DeGodMode` and `ForceMissionComplete` for tests. Read from the code only, not tried.
- **Jump tables** with a `nop` before the last `addi`, and `lvehx`: both needed a fix in the kit's recompiler tools.
- **Deferred calls:** Direct3D hands command lists to its worker threads with `KeInsertQueueDpc` (Part 1: 8229E5F8). Not seen called.
- 8227B2F8 (Part 1), named in earlier notes as a thread that keeps a core busy, is only the common start of every thread. The busy one is not known yet.

## Frame pacing and 60 fps

DH holds 30 fps by the present interval, not a 1/30 timestep. Hook: in the present-sync function swap the device's TWO for
ONE while Gameplay Frame Rate is 60 and no VP6 frame came in the last 250 ms, then put it back. Movies and title/main-menu
backgrounds stay 30. DH2 re-found the same hook by fingerprint of DH1's functions; its movie signal is the XMV render call.

## Problems this engine caused (mechanism; evidence on the game pages)

- `NtResumeThread` must write the previous suspend count, or a thread wrapper closes Wwise's worker.
- XNotify listeners must be waitable (Wwise waits on one).
- Runtime heap must not count as the title's heap, or heap 0 runs out.
- A recompiled `memset` that left the last 1-2 bytes unset corrupted Wwise random-container bit arrays (crash after 3-4 minutes).
- `XamContentGetCreator` must honour its `XOVERLAPPED` and return 997 (pending); anything else is read as failure.
- Cold shader pipeline compiles cause pop-in and stalls: wait budget per frame, a warm-up list, and loading the pipeline
  cache on its own thread (black screens at boot fell from 4 of 17 boots to 0 of 40).
- A guest-thread dispatcher that wakes every thread on every release cost 8-10 ms a frame: per-wait condition variables.
- Query results: provisional END report for pending occlusion queries (star-shaped lens flares through walls at 60 fps with 2x).
- Split depth clears between shadow cascades must be accepted when the draw runs no pixel shader (alpha test on a depth-only
  draw), or cascades keep each other's depths.

## Lessons for the next fork

- `extract-xiso -x <iso> -d <dir>` ignored `-d` in one build: run it, then move the folder at once (a game folder in the repo
  root is one `git add -A` from a commit).
- Never copy `tools/*/build` folders between repos: CMake caches point at the source repo.
- A scripted run with a settings file that lacks the last-version key opens a "What's new" note that takes the input.
- Measure GPU time only on an idle Mac; another port running in parallel doubled GPU ms.
- `swapchain_use_test` (a thread-race stress test) fails under heavy `ctest -j` load, passes alone.
- Where the game has a skip, use it; DH1's Start/Back end-of-file skip ended only the picture in DH2 (the cutscene's Wwise
  sound played on and the screen stayed black). Check that DH1's skip also stops the cutscene's sound (unverified).

## Games on this engine

| Game | Page | Public repo |
|---|---|---|
| HP7 Deathly Hallows Part 1 | [page](../games/hp7-deathly-hallows-1-x360.md) | github.com/sanyokkua/hp7-dh-part1-x360-port |
| HP7 Deathly Hallows Part 2 | [page](../games/hp7-deathly-hallows-2-x360.md) | github.com/sanyokkua/hp7-dh-part2-x360-port |
