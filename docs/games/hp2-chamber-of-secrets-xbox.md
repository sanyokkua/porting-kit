# Harry Potter and the Chamber of Secrets (Xbox)

| | |
|---|---|
| Platform | Xbox, see [Xbox notes](../platforms/xbox.md) |
| Engine | Eurocom: [eurocom-hp2](../engines/eurocom-hp2.md) |
| Region / edition | USA (NTSC), XISO, 2,835 entries, 2.5 GB |
| Built on | the kit's shared Xbox code since v0.2.2. Version 0.1.x: the [HP1 Xbox](hp1-sorcerers-stone-xbox.md) tree at v0.1.0; controller design from [MiddleDucky/HP-PS-Xbox-Recomp](https://github.com/MiddleDucky/HP-PS-Xbox-Recomp) (MIT); reference [MiddleDucky/HP-COS-Xbox-Recomp](https://github.com/MiddleDucky/HP-COS-Xbox-Recomp) `f45cb33` (MIT; its addresses are NTSC = our disc); fork [Barthes-Recompiled/HP2-Recompiled](https://github.com/Barthes-Recompiled/HP2-Recompiled) for fast-forward ideas |
| Public repo | github.com/sanyokkua/hpcos-xbox-port |
| Latest release | v0.2.3, 2026-12-27 (picture and sound settings, experimental HDR, the black screen in a movie fixed). Before: v0.2.2, 2026-12-24 (the shared code of the kit). v0.2.1, 2026-12-21. Earlier: 0.2.0 12-20, 0.1.4 11-29 (a skipped cutscene's speech stops with the skip; Rebuild finds the imported disc), 0.1.0 2026-11-24, 0.1.1 11-25, 0.1.2 11-26, 0.1.3 11-28 |

**Status 2026-12-21 (0.2.1, released):** the 0.2.0 engine (kit installer, Picture, step lock) plus the HP1 port's engine
fixes (lake modes, code audit, stutter fixes). Recordings replay identically; the
game draws only texture modes 0 and 1 in the places tested, so the lake change is not reached or verified here, and it had
no stutter of HP1's size (p95 -0.7 ms). Found here and shared: the KeTickCount first-sample bug near the host's clock
wrap. Open: a rare crash at the title screen, seen once in about 30 runs, cause not found. See
[Xbox notes](../platforms/xbox.md) and the [audit](../audits/xbox-engine-2026-12/README.md).

## Disc and XBE facts

- `default.xbe` 2,174,976 B, SHA-1 `dd881f2c...70ce` (truncated), title `0x4541000E`, **XDK 5028**, entry `0x10E698`, `.text` 1,177,120 B.
  Disc check: 13 section digests. The kit's import step carries `UDATA`/`TDATA` into a new import.
- Saves live in `saves/xboxrecomp/UDATA` since 0.2.0. In 0.1.x they lived under the game folder (the kernel maps `Partition1\` there):
  `UDATA/4541000e/<id>/POTTER A` (8340 B + 20 B signature).
- Player folder `Harry Potter Chamber of Secrets`.
- Level numbers: 5 Diagon Alley, 8 Leaky Cauldron, 16 dormitory, 26 Hogwarts Exterior, 29 Grand Staircase.
- Lift 48 s, link on first try after removing HP1's hooks. Seeds from the reference's 177 indirect-call seeds.

## Hooks and addresses

| What | Address |
|---|---|
| memmove / vblank ISR / PGRAPH handler / DPC | `0x127A00` / `0x139080` / `0x139690` / `0x1398D0` |
| DSOUND DSP post / AC'97 reset | `0x1465D2` / `0x14CBAD` |
| `D3D_BlockOnTime` (prologue pattern) / device pointer | `0x1359D0` / `0x140888` |
| XInput: XInitDevices / Open / Close / GetCapabilities / GetState / SetState / gamepad type | `0x176729` / `0x1771FB` / `0x177251` / `0x17725D` / `0x17743B` / `0x1774A7` / `0x176294` |
| Movie overlay: `UpdateOverlay` / `EnableOverlay` / XMV field poll | `0x136520` / `0x1366A0` / `0x133790` |
| Cache worker / its loop / hold point | `0x1146C0` / `0x1125A0` / return `0x1125DE` of `0x114EB0` |
| Request allocate / hook / queue / poll | `0x113090` / `0x112E20` / `0x1133F0` / `0x1138B0` |
| World render / Swap (frame loop) | `sub_00035190` / `sub_00134D70` |
| Camera mode (fast-forward stop) | `[0x50C2E4]` (mode 7) |
| Save: scroll handler -> save routine / game state / save mode, its vtable / mode stack | `0x54DB0` -> `sub_0004DD30` / `0x527B78` / `0x1E8058`, `0x18707C` / `0x1E7F9C` |
| Slot index (-1 blocks saves) | `[0x51DF64]` |
| Logo movie open (Skip Logo Movies) | `0x18D40` |
| Heading write (differential-test find) | `0x62C79` after `call 0x36E10`, asin `0x12767C` |
| Door crash (bean pick-up) | `0x721C0`, exit `0x72510`; entity update `sub_00042F70` |
| 16:9 candidates | aspect floats `0x50C2B8/0x50C2BC`, camera reset `sub_00028380` |

## Problems found and fixes

| Symptom | Cause | Fix |
|---|---|---|
| GPU trap never taken | D3D DPC reached only through the DPC object | seeded |
| Load hang, reads never complete | a function (`0x113670`) among 99 unresolved-call no-op stubs (50 real) | stub classifier, seeds; a `.text` gap scan found 10 more in EA audio code |
| Trap 6 called a null pointer | XDK 5028 `InsertCallback` passes callback/argument through `SET_ZSTENCIL_CLEAR_VALUE`/`SET_COLOR_CLEAR_VALUE` (latched in PGRAPH `0x1A88`/`0x186C`) | executor latches them; later: hold until the NOP trap is raised and the DPC is idle (a later Z clear overwrote the pair) |
| Movies spun in `EnableOverlay(FALSE)` | XMV through the video overlay | overlay functions replaced: YUY2 to XRGB on the CPU, a movie layer presented by the executor thread |
| 3D scene a flat colour | viewport scale/offset also load constants 58/59; offset method eaten by the fixed-function branch | route through the constant hook (found from CPU-evaluated vertex outputs and a dumped MSL) |
| Fog wrong | | xemu's formula |
| Ground missing, then blue | no-alpha render-target formats read alpha 1; 16-bit clears decoded wrong | decode by format |
| Load hang about 1 boot in 8 | cache worker reaped a finished request before the main thread hooked its callback | worker waits at the top of its loop while a thread is between allocating and hooking; `NtSetEvent` wake hand-off |
| Characters invisible | skinning program adds c59 | fixed with the constant fix; found by dumping a skinned draw's constants and evaluating the MSL in Python |
| 24 fps | 136 passes a frame split by blits: feedback copy of the character-shadow page bound on stage 1 but unread | no copy for stages the combiners never read: 4 passes, 60 fps |
| `sub_000C0001` | branches on its caller's flags | patched after every lift by a patch script |
| Movie sound screeched | heap VAs from `MmGetPhysicalAddress` read as arena addresses by the APU | tag with bit 26 for DSOUND callers (method: audio dump, 10 ms windows by HF/RMS ratio; music ~0.1-0.3, noise ~0.9) |
| Menu music starved | the cache hold | main thread only, released at its next file-cache call |
| Decal windows z-fight; "mist" and sliding shadows | W-buffer (`SET_CONTROL0` bit 16); AO on W-depth | depth = w/zmax; AO linear mode with w_far 480 |
| 2D tile seams | screen quads | clamp stage 0 |
| Cutscene skip only 1.3x | frame loop waits on the GPU | 0.1.x: skip render + Swap per pass, about 30x. Since 0.2.0: an own fast-forward, about 4x |
| Speech played on 0.8-10.7 s after a skipped cutscene | the skip runs the logic ~30x but the APU 6x (10x+ starves the timer thread); the script does not wait for its lines, so it ends with one-shot voices part-played; muting during the skip only hid their start | voices switched on during a fast-forward carry its number; at its end the one-shots still playing get `voice_off`, as at a buffer's end (streams and loops stay). A/B with `RECOMP_FF_END_VOICES=0`: PCM RMS after the skip 1,400-2,300 for 9 s vs the ambience level from the first second (0.1.4) |
| Rebuild asked for the disc image again | the installer's "already imported" check (copied from HP1) wants `game/resource/`, which this disc lacks | check `EASound/` plus the XBE check (0.1.4) |
| LB/RB swapped | all Xbox ports | LB = White, RB = Black; presses latched until the next read |
| "Disc is dirty" | skipping the intro closed the movie file under its reader | read after close = END_OF_FILE |
| Stale file id in the loader | 12 callbacks set state, released, then stored the result | rewritten store-first |
| Save, quit and Continue did nothing | scroll handler tail-jumps into the save routine; nothing calls it directly, it follows data | seeded |
| One-sided Climb/Grab/Pull | heading 90° off along an axis: asin(±1) loads π/2 with an m80 `fld`, lifted as 4 bytes (≈ 0) | lifter fix for every port (19 loads, 4 stores here). Found by differential testing: dumps before/after one call of Harry's update, the original x86 run in Unicorn from the "pre" dump, compared with the lifted "post" |
| Sliding character shadows | shadow map border colour white on Metal | shader border colour |
| Crash/freeze after a door (Leaky Cauldron cellar) | a bare-ret stub: `0x72510` is `pop esi; pop ebp; pop edi; ret` | 45 stubs, 33 real: iterate seeds (47 seeds); stub-check tool. Reproduced from a player's save: level warp + replay of the tester's pad log, clock started when the level is in play, every cutscene auto-skipped: 3/3 froze, 3/3 passed after the fix |
| Gentle push read as full; rain missing | fixed stick range 0.65; point and line primitives dropped | range learned per direction; points/lines drawn (Whomping Willow rain) (0.1.1) |
| Fit showed the 4:3 picture stretched to 16:9 | `RECOMP_WIDESCREEN` defaulted to 1 (16:9 TV) | default 0 in `main.c` (found by the 2026-11-28 overlay audit; 0.1.3) |
| Clean install crash | `SDL_NumJoysticks` abort when the controller slept (pad list rebuilt from two threads) | main-thread rescan; backported to all Xbox ports |

## Settings overlay rows shipped

As HP1 Xbox (Frame Rate row removed in 0.1.3), **Tweaks:** Skip Logo Movies (restart), Skip Cutscenes (off by default: press Start or
Back in a cutscene and it runs to its end in a few seconds, muted). See [settings overlay](../settings-overlay.md).

## Verified

A 46-minute route from Diagon Alley to Hogwarts' first day: 0 wild calls, no crash. DMG 5.2 MB; clean install 1 min 27-39 s.
Release screenshots by warp (level and start point; a warp without a start point can drop Harry outside every room).
A first `gh release download` came back truncated: compare asset size and download again.

## Lessons from this port

- The console's timing is a hidden contract: the slow DVD hid the file-cache race on the Xbox.
- XDK 5028 leaves the transform constants to the chip: do not assume a newer XDK's behaviour.
- An empty stub is silent and breaks the game far away: run the stub check after every lift and again after seeding.
- A crash from real play: reproduce it first (warp + pad replay of the same input), then fix and re-run the same
  reproduction.

## 0.2.0 migration to the kit (2026-12-19/20; released 2026-12-20)

- Same transplant as HP1 0.2.0: HP1's generic tree, CoS's own layer in `games/hpcos/`, foreign code rewritten clean-room.
- Lift on the kit lifter found two lifter bugs (lost switch arms, false alias entries from data words; see
  [Xbox lifter bugs](../platforms/xbox.md#4-lifter-bugs-found-so-far-check-every-new-title-for-the-same-class)). The
  old hand patch of the generated C at `0xC0001` and 22 seeds added only to hide them are gone.
- The 0.1.x door freeze at the bean pick-up was the lost tail of `0x72510` (a lift fact), not the spawner: the guard
  0.1.x carried from another project was dropped.
- Renderer features CoS needed in the shared renderer: the fog unit, W-buffer depth, the 5028 `InsertCallback` latch,
  no-alpha formats read alpha 1, a quad clamp switch for 2D (`nv2a_mtl_quad_clamp`).
- Step lock: one step per pass, flips paced at 59.94 Hz, seed, pad record/replay, load sync in the read-status poll
  ([engine page](../engines/eurocom-hp2.md#clock-and-frame-loop-measured-2026-12-1920-cos-020)). A 14,227-step seeded
  recording replays identically to the end: 3 runs, a 700 ms stall, scale 1x and 4x.
- Installer: the disc keeps about 1,000 loose files at its root, so `game.json` sets `copy_rest`. The 0.1.x install
  keeps saves in `game/UDATA/4541000e`; the upgrade (Rebuild over the 0.1.x folder) moves them and carries only the
  settings the player changed. Proven headless with a save written by the 0.1.3 app: Continue lists and loads it.
- The learned stick range is on for this game (`game_stick_range` returns 1).
- Wide picture (2026-12-20): the front end (level 51: legal screen, movies, title, Options) stacks full-screen 2D layers
  over a 3D sky, so a wide view shows bright sky beside the darkening; the front end is drawn 4:3 with bars and play
  keeps the Picture setting. The routine drawing the A/B/X/Y action sprites also draws the TO DO check boxes: it counts
  as HUD (moved to the screen edge) only when called from the world view, not from the scroll menus.
- Played on 2026-12-20 (52 min, Burrow to the flying lesson): stable. Exactly 30 steps/s in Mulpeppers (level 7)
  at every scale. Not the GPU (2-5 ms): the pushbuffer thread's `send_raw` tested 16 attributes on every vertex
  (~640 draws x ~830 vertices a frame) and the off-screen box test called a variable-size `memcpy` per vertex; one
  mask per batch and constant-size reads gave 60 fps at 1x-5x (level 7: 30.5-33.5 to 59.8-59.9 fps at 1x, 29.8-43.9 to 59.1-59.7 at 4x; level 10:
  31-55 to 58.6-59.9; off-screen test 6.6 to 3.1 us a draw; replay and pictures identical). A first GPU reading that blamed the W-buffer was taken
  beside other game runs and did not repeat on a quiet Mac.

## Open

- Residual boot/load stall (about 1 in 30 boots under 6-way load; one hooked callback never ran).
- "Disc is dirty" once in about 70 boots.
- One real stub left as is: `sub_000A4BE0`'s null-argument exit.
- Reference fixes still to take: fade late pass, box animations, music state rules, Whomping Willow flags, room culling, ledge catch.
- PAL.
- Moving dark patches are the game's cloud shadow layer (not a bug).
