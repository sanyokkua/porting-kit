# Harry Potter and the Deathly Hallows, Part 2 (Xbox 360)

| | |
|---|---|
| Platform | Xbox 360, see [Xbox 360 notes](../platforms/xbox360.md) |
| Engine | EA Bright Light, DH1's, newer XDK: [ea-bright-light-hp7](../engines/ea-bright-light-hp7.md) |
| Region / edition | USA; front end is `eng_gb` only |
| Built on | the [DH1](hp7-deathly-hallows-1-x360.md) tree (forked 2026-11-28), `SB_GAME=hp7b`, program `hpdh2` |
| Public repo | github.com/sanyokkua/hp7-dh-part2-x360-port |
| Latest release | v0.1.0, 2026-11-28 |

## On the kit's own runtime (from 2026-12-25, not released)

The port moves to `shared/xbox360`. Sections below describe 0.1.0 on the older runtime; addresses and facts about the game hold for both.

- Recompiled with 0 unknown instructions: 17,281 functions, 131 jump tables (all 130 of 0.1.0 with the same targets). It needed `lvehx` and tables with a
  `nop` before the jump, as Part 1.
- 0.1.0's list of 23 inner entries is not needed: 21 are exception handlers of the compiler's scope tables (four words: from, to, filter, target), two are
  labels inside their own function.
- Level files are read by the same code as Part 1's; Gringotts holds 240 passes, the character screen 454.
- Kernel functions without code: KeInitializeDpc, KeInsertQueueDpc, MmMapIoSpace, one call site each.
- The program registers 402 named developer variables (823E2A00: r4 name, r5 handler and address), 262 of them also in Part 1: bloom, shadows,
  depth of field, level of detail. Read in the code, not tried.

## Disc and XEX facts

- Title `45410955`, media 0F058029, exe `Game_FINAL.exe`, **XDK 2.0.20500** (D3D device fields moved: present interval
  +13808 to +13872).
- `default.xex`: 7,479,296 bytes, SHA-256 `885309ad...3e247357` (truncated).
- 145 files, 5,473,867,610 bytes (143 installed), no Kinect data (code left in the exe).
- Movies: **WMV (wmv3, video only) through the XDK's XMV player**, which paces itself by its audio clock. Audio: Wwise; XMA only
  for title/story-text music; cutscene audio in `DH2_CS*.pck`. Movies open as `HD\<language>\<name>.wmv` first (not
  found), then `HD\<name>.wmv`.
- Cutscene skip in the game: **B, only for a movie this save has seen** (32-slot seen list at save+308).

## What changed from DH1

The DH1 runtime ran DH2 to the title, New Game, CS01 and Gringotts combat with no runtime fix. New:

- XenonRecomp patch 0021 (`ldux`, `stbux`, `stdux`, `vpkshss128`, `vpkswus128`, `vpkuhus128`): the first recompile had 89
  FATALs, all unrecognized instructions; after it 0. DH1's output byte-identical.
- The game clock clamps a frame's dt to 100 ms (DH1 does not).
- Two imports answered as Xenia does: `KeSetCurrentProcessType`, `VdSetDisplayModeOverride`.
- Survey `entries` for a mid-function branch target that the entry-like rule misses (a shared tail after a conditional branch).
- XAM: `XamShowMessageBoxUIEx` and `XamShowKeyboardUI` answered (they were stubs that ended the game); `XamUserGetSigninState`
  signs in user 0 only.

## Hooks (re-found by fingerprint of DH1's functions)

| What | DH2 | DH1 |
|---|---|---|
| D3D `SetRenderState_PresentInterval` (device +13872) | `sub_82382F20` | `sub_82280BD0` |
| Interval packer: **60 fps hook** (DH1's rule) | `sub_823877E0` | `sub_822853B0` |
| `SynchronizeToPresentationInterval` / swap | `sub_82387C08` / `sub_82387C10` | `sub_822857D8` / `sub_822857E0` |
| Game present | `sub_8213DD48` | `sub_820DBE88` |
| Clock update (dt +72, ms +64; dt clamped to 100 ms) | `sub_821CC870` | `sub_821504A8` |
| XMV render call (movie signal for the 60 fps rule) | `sub_823C2BD8` (vtable slot 19) | (VP6 in DH1) |
| Fatal halt | `sub_82365230` | `sub_8226F758` |
| Save loader (header 824 B; DH1 812) | `sub_821D7300` | `sub_8215A1C0` |
| Language getter | `sub_8236FFA8` | `sub_8226F378` |
| CRT `memset` (`bdzlr`) / `memcpy` | `sub_82541260` / `sub_82540D30` | `sub_82355E40` / 0x82355910 |
| Movie seen list (32 slots at save+308) / skip check | `sub_8236F438` / `sub_822DE628` | |
| Cutscene skip | `cutscene_skip.cpp`: `sub_8236F438` still records the movie but always answers "seen", so every story cutscene offers the game's B skip | |

Title and main-menu backgrounds are movies, so they stay 30. Full table: the repo's `docs/PORTING.md` §4.

## Problems found and fixes

| Symptom | Cause | Fix |
|---|---|---|
| Start/Back skip left the cutscene's sound playing; screen stayed black (CS02: 140 s) | DH1's end-of-file skip ended only the picture; the level waits for the cutscene's timeline | use the game's own B skip with the seen check forced to "seen" |
| Skip did nothing for unseen movies | the game allows skip only for seen movies | as above |
| Game ended on an XAM message box or keyboard call | stubs | answered |
| Vertex-shader cost | every translated vertex shader carried the rect-list path (3 source vertices, 3 copies of the 16 interpolators), raising register use | plain variant for non-rect-list draws (`NFSMW_VS_PLAIN`): GPU 21.7 -> 21.3 ms at 2x |
| Extra resolve cost | the first shadow cascade's address range holds the other two cascades' tiles: ~1480 scaled slots a frame were filled from 1x data, then overwritten whole | don't fill untouched pages (`NFSMW_RESOLVE_UNTOUCHED`): 21.05 -> 20.9 ms |

## Performance (M1 Pro, Hogsmeade/Gringotts, Gameplay Frame Rate 60)

GPU-bound. One Hogsmeade frame: about 1700 draws, 4.8M indices, 38-41 passes; geometry is drawn five times (pre-pass, three
shadow cascades, lit pass), so about 4.5 ms is vertex/per-draw work at any resolution. After the two fixes: 1x 60 fps
(12-12.7 ms), 1.5x 55-57 fps (17.4-18.3 ms), 2x 46-48 fps (20.7-21.9 ms). HDR costs about 1.25 ms a frame; anisotropic
filtering costs nothing measurable. So Auto picks 1x at the 60 setting on a built-in GPU and up to 2x at 30. Left at 2x: the
main lit pass, five scene colour resolves (about 2.1 ms), draw clears (about 1 ms), bloom-chain barriers.

Method: `NFSMW_GPU_TIMING=1`; one frame's passes with `NFSMW_PASS_PROFILE=<frame>`; `NFSMW_GPU_EXP` bits to split costs
(bit 128 scissors every draw to one pixel: vertex/per-draw ~4.5 ms; texture placeholders: textures 4.2 ms); gains as
paired windows in one run (`NFSMW_AB=<mask>`); picture checked by dumping every frame across an A/B boundary (PSNR 41.2 dB,
the same as two frames inside one window). The first 60 fps numbers were invalid: another port ran on the same Mac.

## Settings overlay rows shipped

As the other Xbox 360 HP ports ([OotP page](hp5-order-of-the-phoenix-x360.md), [settings overlay](../settings-overlay.md)),
except: no Frame Rate row; **Gameplay Frame Rate** (30 / 60; cutscenes, movies and menus stay at 30); Internal Resolution
Auto = 1x at 60 fps, up to 2x at 30. Check for Updates (Advanced, as in the other ports) checks only when pressed; before
the first release it answered HTTP 404 ("no release"). Cutscenes skip with **B** when the game shows "(B) To skip
movie", the first time too.

## Verified

Played 21 minutes (opening, Gringotts, Hogsmeade): no graphics issues. Every visible overlay row proven in the running game.
DMG, `dmg_no_game_code`, clean install, smoke test, app check and publish check pass. Stub soak: 5 min of Hogsmeade combat
with `NFSMW_STUB_CONTINUE=0` (an unimplemented import ends the game): none hit.

Testing traps: a test `settings.toml` without `[app] last_version` opens the "What's new" note, which takes the pad's
input (scripted presses look ignored); the game polls `XamInputGetKeystrokeEx` (keyboard/chatpad) and "not connected" is
the right answer; the copied `tools/XenonRecomp/build` pointed at DH1's folders and had to be configured again.

## Open

- Chapters after Hogsmeade unplayed; real-pad rumble unseen.
- 1.5x/2x run under 60 fps on an M1 Pro.
- HDR Strength on a screen with more headroom; Max/Ultra Auto at 60 unmeasured.
- Lessons for the next fork are on the [engine page](../engines/ea-bright-light-hp7.md).
