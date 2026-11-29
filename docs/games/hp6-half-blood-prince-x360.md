# Harry Potter and the Half-Blood Prince (Xbox 360)

| | |
|---|---|
| Platform | Xbox 360, see [Xbox 360 notes](../platforms/xbox360.md) |
| Engine | EA UK, same as OotP: [ea-uk-x360-hp5-hp6](../engines/ea-uk-x360-hp5-hp6.md) |
| Region / edition | USA |
| Built on | the [OotP](hp5-order-of-the-phoenix-x360.md) tree (started 2026-11-26), `SB_GAME=hp6` |
| Public repo | github.com/sanyokkua/hp6-hbp-x360-port |
| Latest release | v0.1.2, 2026-11-28 (Deathly Hallows Part 2 backports, overlay audit). 0.1.0 2026-11-27; 0.1.1 2026-11-28 (DH1 backports: memset patch 0016, pipeline warm-up) |

## Disc and XEX facts

- `default.xex` SHA-256 `95adcb79...76acd11a` (truncated), 8,728,576 bytes, title **454107FA**, media 15BE2331, version 1,
  encrypted + basic compression. The ISO's hash is `06beeec6...2eed2f` (truncated).
- Image 0x82000000-0x82E40000, entry 0x823E9FC8; `.text` 0x821E0000-0x8276BC74; `.pdata` 0x821B1000-0x821D5B90.
- `saves/` on the disc (135 chapter checkpoints, `.auto`, 14,056 bytes each; the installer copies them).
- Recompile: OotP's pipeline + XenonRecomp 0015 (`vnor`/`vnor128`/`vsrb`), one byte table by hand (0x823CF77C; OotP's was
  0x825AE224), a `0xCC`+`blr` stub with manual bounds (0x82524DD8). 0.1.1 adds 0016 (DH1's `bdzlr`/`bdnzlr` fix) for
  the CRT `memset` `sub_823FEFB0` (517 call sites). 0 fatal, 0 dropped branches, 180 files, 145 MB.
- Audio: HBP drives XMA through its `XMA*` imports (OotP has no XMA). It never programs the display scaler, so the
  1280x736 buffer is shown whole.

## Hooks and addresses (in `runtime/game/hp6/`)

| What | HBP | OotP |
|---|---|---|
| XAPI GetExitCodeThread | `sub_823EF718` | `sub_8258AEB0` |
| D3D SetRenderState_PresentInterval | `sub_823AC3B8` (device +13596) | `sub_82594318` (+13444) |
| Frame scheduler | `sub_82553EB0` (from main loop `sub_825697D0` -> `sub_825671A0`) | `sub_8236A1D0` |
| Vblanks per picture / refresh | `0x8299C970` / `0x8283596C` | `0x827F40FC` / `0x8278A318` |
| Picture step / world step / clocks | `0x82A92688` / `0x82A92690` / `0x82A92698` | `0x828E7460/68/70` |
| D3D BeginTiling / EndTiling | `sub_823BF2A0` / `sub_823BF940` (count +12748, surface +12724) | |
| Present | `sub_824D6730` | `sub_824040D0` |
| CRT `memset` (patch 0016) | `sub_823FEFB0` | `sub_82564170` |

The world steps at **25 Hz** (40 ms; the clock's init gets 25.0); OotP's at 20 Hz. 60 fps works
unchanged: at 30/60 fps, 1 in 6 and 7 in 12 pictures have no world step, i.e. the same 25 Hz world.

## Problems found and fixes

| Symptom | Cause | Fix |
|---|---|---|
| Boot stops after 2 frames; render thread loops on `FreeTextureID - WARNING` over the deferred-free list (head 0x82834BEC) | the render thread released semaphore `BC0003F0` and took it back itself; main, waiting on it, never ran the list's init `sub_824D51B0` | runtime wait order: a release goes to the threads already waiting, oldest first (`kernel/wait_queue.h`) |
| Bus error at guest 0x24 in EndTiling after a long host stall | the engine skips BeginTiling (flag 0x400) but still calls EndTiling | `tiling_guard.cpp` skips it and logs |
| 3D only in a slanted band; the rest old frames | rect lists with the right angle at v1; drawn-clear propagation over the whole untiled target | `gpu/rect_list.h`, `EdramBounds` in `draw_clear.h` |
| Models blink or vanish; grey/pale patches over water; grey wedge in the Burrow | per-tile bin masks: right-half draws (mask 0xA8) skipped in tile 0 by predicate and in tile 1 by the untiled renderer | `gpu/tile_predicate.h` |
| Objects missing for a moment after a loading screen (later starts) | pipelines compiled on first use | 0.1.1: pipeline warm-up list + cache loaded on its own thread (second start: 444 skipped draws -> 23) |

How they were found:
- Boot hang: `NFSMW_TRACE=1` showed the render thread's release then wait on the same semaphore.
- Missing draws: from a tester's 60 fps play-test, confirmed with a predicate log (`NFSMW_LOG_PREDICATE`): 5,349 of
  8,034 flying frames lost up to 159 draws. The grey wedge was first taken for pond water; it was the sky dome showing
  through the missing draws.

Fork traps:
- Never copy CMake build folders between repos: the copied tool builds held the OotP repo's absolute paths, so a rebuild
  compiled OotP's sources. Rebuild tools and deps from scratch.
- The disc import did not create subfolders (OotP's disc has none; HBP needs `saves/`).
- `find_entry_points.py` subtracted its own previous output from the known starts, so a hand-bounded stub came back as an
  entry on every rerun: configured functions now count as starts.

## Settings overlay rows shipped

The same 47 rows and hidden rows as OotP ([OotP page](hp5-order-of-the-phoenix-x360.md), [settings
overlay](../settings-overlay.md)), with HBP's own audit on 2026-11-28 (same method). Vibration proven: the broom lesson's
rumble (`low 19660, high 65535`) reaches the pad, and Off sends 0. Anisotropic Filtering is kept but not isolated in HBP
(no angled surface in the still pause-menu scene).

## Verified

Logos, title, autosave notice, profiles, intro movie, in-engine cutscenes, the Burrow and the flying lesson, the pause menu;
saving and Continue; 30 and 60 fps; audio without gaps. A Continue script from a save reaches gameplay in about 85 s.
Played with no glitches seen after the tile-predicate fix: the Burrow, flying, garden potions, Diagon Alley, the train, Luna,
the feast, the common room, the way to Potions.

## Open

- Lessons, Quidditch matches, duels, two-player duelling and later chapters not played.
- Vibration: only a real pad's motors are untried.
- The 1280x736 front buffer is shown whole (thin side bars): HBP never programs the display scaler.
