# Harry Potter and the Philosopher's Stone (PS2)

| | |
|---|---|
| Platform | PS2, see [PS2 notes](../platforms/ps2.md) |
| Engine | Warthog ("Tusk"): [warthog-hp1](../engines/warthog-hp1.md) |
| Region / edition | Europe, SLES-52056 v1.01; boot ELF `SLES_520.56` (SHA-256 `8f86d879...a387`, truncated) is byte-identical to the USA `SLUS-20826` and `SLES-52055` ones |
| Built on | [ran-j/PS2Recomp](https://github.com/ran-j/PS2Recomp) `e5636981` (vendored, changes marked and exported as a patch) + [Deokma/harry-potter-ps2-linux-port](https://github.com/Deokma/harry-potter-ps2-linux-port) `eaca81c6` (its code is vendored with credit: eegen, the VU generators, the GLES GS design; upstream has no LICENSE file; its README states GPL-3.0; nothing fetched at build time) + the HP2 port's SDL3 host and overlay |
| Public repo | none yet (not published); `VERSION` 0.1.0 |
| Latest release | none |

## Disc facts

Movies are `.PSS`, data `.HOG`. Generation takes under 30 s. The player's Mac compiles 179 unity batches in about 100 s;
DMG 15 MB, DMG to app in 105 s (after the SDL3 host; the first kit was 8.1 MB / 96 s). Player folder `Harry Potter Philosopher's Stone` (apostrophe: quote it everywhere).

## Gates

A generate and compile, B headless menu with determinism, C Vulkan GS vs PCSX2, D play to Ollivanders, E DMG. B and E pass.

## Code map (paths in the repo)

| Path | What |
|---|---|
| `engine/ps2recomp/ps2xRecomp/src/lib/fpu_translator.cpp`, `vu_translation_helpers.cpp` | instruction translation (the FPU and VU0 bugs) |
| `.../ps2xRuntime/include/ps2_runtime_macros.h` | FPU/memory macros used by generated code |
| `.../src/lib/hp1/hp1_host.cpp` | SDL3 host from HP2: window, Metal layer, controller, rumble, dead zone |
| `.../src/lib/hp1/gsvk/gs_vk_backend.cpp` | Vulkan GS (port of Deokma's GLES GS) |
| `.../src/lib/hp1/hp1_audio.cpp`, `hp1_patches.cpp` | SPU2 output to SDL3; `.pnach` engine |
| `.../src/lib/Kernel/Stubs/Pad.cpp` | libpad stand-in: DualShock 2 report, pressure bytes, scripted pad |
| `engine/hp1/patches/` | the PCSX2 widescreen 50 FPS pnach and the port's own 60 FPS one (divisor `0x3A4FD8` = 1) |
| `tools/play_dev.sh` | the quick dev loop |

## Problems found and fixes

| Symptom | Cause | Fix |
|---|---|---|
| Heap loop at boot | runtime pools sat where the game wants RAM | pools, allocator, callback stacks moved to EE kernel RAM |
| EE asleep after the first stream read | IOP-to-EE RPC missing | IOP RPC calls the EE server as a queued guest invocation |
| Vsync wait never ends | `PollSema` returned -419 | returns -1 |
| Black frames | VIF1 interrupt handler never ran | runs in place when an I-bit VIFcode completes |
| Nothing drawn (XGKICK overflow) | VU `JR`/`JALR` read a stale register | read the current value |
| CROSS ignored on the language screen | pad ID | 0x79 in pressure mode |
| Opening narration crawled; menu not deterministic | cutscene time follows the SPU2 voices' play position; PS2Recomp's IOP had no SPU2 model | silent, then full SPU2 model on the IOP clock |
| Cutscenes slow | software GS, then VU interpreted | 0.1 → 2.4 (Vulkan GS) → 15 (VU1 translated) → 30 game frames/s (VU0 translated) |
| New Game stalled | `sceSifFreeIopHeap` stubbed: every sound sample leaked an IOP block | run it natively; IOP heap starts at 0x90000 (both from Deokma's write-ups) |
| Jump into .bss (0x39c344) | PS2Recomp dispatch bug: a checkpoint unwinding a recursive file loader looked like a return | unwinding flag; 0 crashes in 8 runs (4 in 11 before) |
| "EE invocation stack space exhausted" | callback stacks keyed by invocation-list length | keyed by how many are running |
| Load loops | memory-card descriptors counted from 1 | lowest free descriptor from 0, as mcserv |
| 50 FPS patch never applied | its condition `0x81E90 == 2` never holds | own 60 FPS line |
| Picture shook and was blurry | `composeFrame` copied the software GS's field bob; the game shows one buffer on both PCRTC circuits a line apart, merged 50 % (the PS2's TV anti-flicker filter) | whole frame shown; circuit 1 shown alone |
| Stick and triggers half worked | raylib's GLFW pad backend answered before the port's pad code | bypassed; SDL3 gamepad as in HP2 |
| Sticks dead in some directions | `SQRT.S` read `fs` (EE: `ft`); `CVT.W.S` rounded (EE truncates); pressure bytes R1/L2 swapped; centre sent as 0x80 | translation fixes; centre 0x7F |
| Frame Rate 30 needed a restart | turning a patch off kept its value | patch sections restore the game's values |
| Show FPS always 60 | counted window refreshes | counts game frames |
| VU0 maths wrong for x/0, some roots | `VDIV`/`VSQRT`/`VRSQRT` | runtime's PS2 helpers |
| Draws that read their target wrong | MoltenVK 1.4.2 has no framebuffer fetch | split with barriers |
| Build stopped for long player paths | 5,700 files passed as one glob hit macOS's argument limit | `find` + `xargs` |
| Rumble | old raylib host | `SDL_RumbleGamepad` |
| Texture memory growth | | LRU texture eviction |

## Settings overlay rows shipped

**Display:** Window, Aspect Ratio (restart), Scaling, Smoothing, Frame Rate (30/60), Show FPS. **Graphics:** Internal
Resolution (1-6x), Texture Filtering, Anisotropic Filtering, Renderer (restart). **Audio:** Master Volume. **Controls:** Stick Dead Zone,
Rumble. **Game:** Memory Card (opens `mc0` in Finder), Logs. The GS picks its renderer from settings, so settings load
before the runtime starts. See [settings overlay](../settings-overlay.md).

## Verified

Boot, movies with sound, menus, saves/loads, gameplay at 60 fps, 16:9, internal resolution 1-6x, SDL3 controller with
rumble, sticks in all directions. Gate E: installed app 300 s at 60 fps. Headless tests: scripted pad, a save copy, a
settings ini; frame numbers are presents (about 55/s headless).

## Open

- Square without an R1 lock casts only sometimes; the `CVT.W.S` fix is the candidate (untested).
- Floor and wall noise from additive light-patch draws (T8 texture, `ZTST >=`, no Z write); texture and palette match the
  reference GS byte for byte, nearest sampling and a depth bias did not help. Next: texture coordinates and wrap at tile
  edges, compare one draw against the reference GS.
- `MOVN`/`MOVZ` copy 128 bits (EE: 64).
- `docs/PORTING.md` still describes the old rlImGui menu (stale).
- Licence note for publishing: upstream has no LICENSE file; its README states GPL-3.0.
- Publish a repo.
