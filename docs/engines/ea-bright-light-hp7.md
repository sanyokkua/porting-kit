# Engine: EA Bright Light (Harry Potter and the Deathly Hallows, Parts 1 and 2, Xbox 360, 2010-2011)

**Not the OotP/HBP engine** ([ea-uk-x360-hp5-hp6.md](ea-uk-x360-hp5-hp6.md)). Only the platform stack (runtime, XenonRecomp, installer kit) carries
over from those ports; their game hooks do not. A disc survey showed the difference after the port was expected to be an OotP/HBP sibling: **verify
the engine claim first.**

Platform: [Xbox 360](../platforms/xbox360.md). See also [top issues](../top-issues.md), [settings overlay](../settings-overlay.md), [release and
installer](../release-and-installer.md).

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

No big archives; loose `.bin.gz` level files; `.pck` Wwise banks (`Deathly_Hallows.pck`, `DH1_Streamed.pck`, `DH1_<Language>.pck`); XEX with basic
compression; a `kinect.xex` on DH1.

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

Boot needs **no game hooks**: XAPI `GetExitCodeThread` (hooked in OotP/HBP) is not linked in DH1. The three boot stops were generic kernel bugs (game
pages).

No tiling (every predicated packet has mask and select 0xFFFFFFFF), one sample a pixel in the scene (Part 1: first level, Part 2: Gringotts; an
earlier note said two), all colour targets `k_8_8_8_8`.

## Files, shaders and developer variables

From reading both programs and Part 1's disc; what was not seen in a running game says so.

- **Level file** (`*.bin.gz`): one zlib stream. Big-endian: size of the name table, number of names, then id (4 bytes) and a zero-ended name each.
  Names carry their kind before a colon: `TEX`, `SHDR`, `MSH`, `ANM`, `SKL`, `EFFECTDEF`, `FRONTEND`, `POLYSOUP` and others.
- **Shaders:** compiled containers on whole words, a pass's vertex container followed at once by its pixel container; a vertex container alone draws
  depth only. Part 1's 36 level files hold 408 pairs and 24 vertex shaders alone, in 45 effects. The last technique of an effect is `HAL9000`, a
  vertex shader alone; it is drawn. A reader for both games: `games/hp7dh1/levels.cpp` in Part 1's repo. What each technique draws says which states
  occur (3,693 instead of 11,952 pipelines).
- **The program's own shaders** (Part 1: 62) stand in one table of pointers (823C8950). Each pass loads its own from it, so the loading function tells
  which belong together. Part 2's table: 72 at 82609678, 64 of them the same as Part 1's by content except 8 bytes. Direct3D's clear shaders are the
  same bytes as in other games: Part 1 8202AEB0 and 8202AE88, Part 2 8203DB30 and 8203DB08.
- **Developer variables** are still registered by name: Part 1 315 (by 823A89B0), Part 2 402 (by 823E2A00), 262 names in both: `BLOOM_*`, `DOF_*`,
  `LOD_Scales*`, `Shadow*`, `CAMERA_ZFar`. `DeGodMode` and `ForceMissionComplete` carry a test through many missions.
- **Jump tables** with a `nop` before the last `addi`, and `lvehx`: both needed a fix in the kit's recompiler tools.
- **Deferred calls:** Direct3D hands command lists to its worker threads with `KeInsertQueueDpc` (Part 1: 8229E5F8).
- **A save names its place** (Part 1): mission at 0x18 and 0x218, level file at 0x118, no checksum. Good for test jumps.
- **A level file that cannot be opened** leaves the loading thread asleep for ever (Part 2: 8236DFB4), without an error: first look whether the disc's
  copy is whole.

## 60 pictures a second, films and the clock

- The engine holds 30 by the presentation interval, not by a fixed step. Hook: in the present-sync function swap the device's TWO for ONE, but not
  while a film plays (Part 1: a VP6 picture in the last 250 ms; Part 2: the XMV render call). Films and the backgrounds of title and menu stay at 30.
- **The window needs the same pace** (`picture_vblanks`), set from the same flag, and the first picture of a film counts too. Else a film of 77.5 s
  takes 40.
- **Part 2 cuts each picture's time to whole milliseconds** (0x821CC870 to 0x821CC558). At 60 the whole world ran 2.8 % slow, at 30 1.4 % as on the
  console. Nothing showed it on the screen; a log of the game's time against the Mac's did. Part 1 takes the exact time.
- **Skipping films.** Part 1 has no skip: call the game's own stop (0x8225CEC8) from the film state (0x8226BBB0) when Start or Back is let go, not in
  a film's first 30 pictures, not when both were down. Part 2 has one for films already seen: let the check (0x8236F438) say "seen". Ending the film
  file early stops only the picture; sound and level go on.

## Wider and taller pictures

- The projection takes the angle **from side to side** (m0 = 1 / tan(angle / 2), m5 = shape / tan(angle / 2)). Taking it for the vertical one was the
  first mistake.
- Do not widen the one number the renderer keeps for 16:9: one of its 15 readers derives the vertical angle from it, so top and bottom would be cut.
- Three places: the world's projection, the status display's, and the shadow coverage, which pairs the camera's angle with the renderer's own shape.
  Addresses on the [Part 2 page](../games/hp7-deathly-hallows-2-x360.md#places-in-the-program-usa).
- Films and the main menu have nothing beyond 16:9: keep them there until the world is drawn again.

## Speed

- 20 to 21 colour copies, 5 to 10 depth copies and about 8 scene passes a picture: at 3x the graphics chip is the limit on an M1 Pro, at 2x both games
  hold 60. Numbers on the game pages.
- Name the shadow maps' pitch (1040) in `gpu_options.shadow_pitch` and set `large_copies_unread`. The scene's pitch for Anti-Aliasing is 1200 (Part
  1).

## What this engine asks of the runtime

All but `last_counts_first` is in the shared code; the console facts are on the [platform page](../platforms/xbox360.md#10-kernel-xam-and-input).

- `NtResumeThread` must write the previous count, or a wrapper closes Wwise's worker. Wwise also waits on a notification listener.
- The runtime's own memory must not count as the game's, or heap 0 runs out.
- A `memset` that left bytes unset broke Wwise's bit arrays: a crash minutes later.
- `XamContentGetCreator` completes its overlapped and returns 997.
- Lamps ask once whether they are seen and take "not ready" for yes: glows through walls. Part 1 sets `last_counts_first`.
- A clear between shadow cascades comes in two parts, with the alpha test on although no pixel shader runs.

## Open picture faults

- **Fine dark stripes on coats and sleeves,** now and then, at 30 and 60, 1x and 2x, in both parts. It looks like a surface's shadow on itself (not
  proven). The game does add a depth margin (`ShadowBias`, 0.00005 at the start); an earlier reading that it has none was wrong. Two captured frames
  did not show the fault.

## Games on this engine

| Game | Page | Public repo |
|---|---|---|
| HP7 Deathly Hallows Part 1 | [page](../games/hp7-deathly-hallows-1-x360.md) | github.com/sanyokkua/hp7-dh-part1-x360-port |
| HP7 Deathly Hallows Part 2 | [page](../games/hp7-deathly-hallows-2-x360.md) | github.com/sanyokkua/hp7-dh-part2-x360-port |
