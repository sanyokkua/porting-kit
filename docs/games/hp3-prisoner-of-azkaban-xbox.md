# Harry Potter and the Prisoner of Azkaban (Xbox)

| | |
|---|---|
| Platform | Xbox, see [Xbox notes](../platforms/xbox.md) |
| Engine | EA UK in-house engine (Tb = audio library): [ea-uk-tb-hp3](../engines/ea-uk-tb-hp3.md) |
| Region / edition | USA, plain XISO |
| Built on | the kit's shared Xbox code since v0.2.1. 0.2.0: the [Sorcerer's Stone](hp1-sorcerers-stone-xbox.md) port's tree (engine, overlay, installer). 0.1.x: the [Chamber of Secrets](hp2-chamber-of-secrets-xbox.md) tree. References [MiddleDucky/HP-POA-Xbox-Recomp](https://github.com/MiddleDucky/HP-POA-Xbox-Recomp) `2c2fb7b` (MIT; same XBE) and [Barthes-Recompiled/HP3-Recompiled](https://github.com/Barthes-Recompiled/HP3-Recompiled) `ecd59ad` (MIT; address map in `port/DEVELOPING.md`) |
| Public repo | github.com/sanyokkua/hp3-poa-xbox-port |
| Latest release | v0.2.2, 2026-12-27 (picture and sound settings, experimental HDR, the black screen in a movie fixed, a rare freeze after New Game fixed). Before: v0.2.1, 2026-12-24 (the shared code of the kit). v0.2.0, 2026-12-23. 0.1.0 2026-11-25, 0.1.1 11-26, 0.1.2 11-28 |

**Status 2026-12-23 (0.2.0):** the port is on the kit: shared engine, menu and installer, step lock, experimental wide
picture and 60 fps, new Skip Cutscenes. New Game, the Hogwarts Express and into Hogwarts were played with saving and
loading. The final build was played for 27 minutes that day (60 fps, Screen; many level loads, two saves): no faults.
The game has not been played from start to finish. **One crash is not explained** (sound decoder, level load, that
morning): the release holds a guard, see Open.

## Disc and XBE facts

- `default.xbe`: 3,190,784 B, SHA-1 `51b09e01169fda86f2cb7e5ce45ee80a10268918`, title `0x4541004C`, entry `0x111DB`.
- 13 sections: `.text` `0x11000` (2,440,292 B), D3D `0x264C80`, D3DX `0x278A20`, XGRPH `0x295480`, DSOUND `0x2B66E0`,
  XPP `0x2BF920`, `.rdata` `0x2C77C0`, `.data` `0x2F8F00`, DOLBY `0x3CBA80`, plus `$$XTINFO`, `$$XTIMAGE`, `$$XSIMAGE`,
  `.XTLID`. Disc check: the 13 section digests. Lift setting: `MMIO_SECTIONS="DSOUND,XPP"`.
- 120 kernel imports; all 7 XDK libraries 1.0.5849. Hooked XDK functions compared instruction by instruction with two
  other 5849 titles: only addresses differ.
- Disc copy: `default.xbe`, `filesys.dat`, `runtime.cfg`, `data/` (about 1.9 GB, 3,125 files).
- Files the console also misses (`fontsfonts.ini`, `texturessymbols.xsh`, `variablesthingvars.txt`) are not a port bug.
- Sound: 180 mono 48 kHz Xbox ADPCM voices and one 6-channel PCM buffer for movies.
- Lift with the kit lifter (2026-12-22): 20,605 functions, no stub that is real code; 103 seeds in the 0.2.0 tree. The
  0.1.x lifter lifted 21,750; the difference is mainly 582 C++ EH handler stubs that only an exception dispatch calls.
  The runtime delivers no exception; the one `throw` is in the XGraphics shader assembler on a constant input.

## Hooks and addresses

"ours" = seen in this port's runtime (most are hooked in `games/hppoa/`); "read" = from the disassembly only.

| What | Address | Status |
|---|---|---|
| `D3D_BlockOnTime` (device pointer `0x275FE8`, write sequence `+0x2C`, semaphore `+0x30`) | `0x26C540` | ours |
| memmove (two copies); DSP command post; AC'97 reset | `0x13E2F0`/`0x13FF20`; `0x2B8B0D`; `0x2BE412` | ours |
| D3D vblank handler; PGRAPH handler; DAC palette load | `0x26DF00`; `0x26E470`; `0x26D29D` | ours (the reference's "vblank ISR `0x269C90`" is a swap routine) |
| D3D `Swap` (flags 0 or `&3` = one present); present interval word | `0x26A610`; `0x275F4C` | ours |
| CDevice::Init; DirectSoundCreate | `0x26B380`; `0x2B874A` | read; ours |
| Game thread entry; task runner; its clock tick | `0x11167`; `0x115CE0`; returns `0x115CF9` | ours |
| Frame timer (this `0x38BA6C`: `+4` game ms, `+0x14` fixed step, `+0x18` floor) | `0x1A7450` | ours |
| QPC (rdtsc) and the clock's wrapper | `0x195129`; `0x1A7610` (returns `0x1A7629`, `0x1A763D`) | ours |
| 100 Hz: XAPI callback; counters; getters; timed dispatcher | `0x222B90`; `[0x3836C0]`/`[0x3836C4]`; `0x147910`/`0x147920`; `0x147BC0` | ours |
| GetTickCount (10 Tb sound deadline sites read it on the game thread) | `0x195190` | ours |
| Archive workers; request poll; card worker; card mailbox poll | `0x14A650`; `0x14AA70`; `0x223A60`; `0x2247C0` | ours |
| XInput: Init, Open, Close, GetCapabilities, GetState, SetState | `0x2BFC0C`, `0x2C096C`, `0x2C09C2`, `0x2C09CE`, `0x2C0BA6`, `0x2C0C19` | ours |
| PauseGame / UnpauseGame; pause byte; screen number (7 pre_ig, 8 ig, 10 loading, 11 widescreen) | `0x21C90`/`0x21D00`; `[0x394FA0]`; `[0x394FA4]` | ours |
| Chapter start (cdecl: chapter, room, start point, context) | `0x115390` | ours |
| Movie start; player's "finished?" ask; player global; player stop | `0x1AC0A0`; `0x5DE00`; `[0x364120]`; `0x5DC90` | ours |
| Cutscene manager (`+0x8C` active cutscene; `+0x99` skippable); the game's skip; force end | `0x365EA8`; `0x61520`; `0x62170` | ours |
| Text-field builder; `_ftol` call hooked for the text fit | `0x1ADFC0`; return `0x1AE3C9` | ours |
| Camera and picture: see the [engine page](../engines/ea-uk-tb-hp3.md#camera-culling-and-2d) | `0x2F520`, `0x2A5C0`, `0x2C950` | ours |
| `XapiBootToDash` and its checks | `0x11735`; `0x117AB`, `0x1179A`, `0x116E0`, `0x12BCD`, `0x12869` | reference |
| `XGetVideoStandard` | `0x195024` | reference |
| FSCommand table (84 entries); `DebugMenu` | `0x30EF28`; `0x20310` | reference |
| State-table members `0xB3AC0`, `0xB6170`, `0xB67A0`, `0xB97B0`, `0xF9AE0`; `0xB9390`; callbacks `0x1915C0`, `0x26E140` | filled at `0x260764` | ours (trunk hang fixed) |
| Shadow fade mask: texture `0x827C0000`; caster map `0x8277F000`; matrix via `SetTransform` `0x2672C0` | | ours |
| Stick poll: axis = `(v + 0.5) / 32767.5`, zero under 0.25 (`0x2ED468`) | `sub_00229F90` | read |
| Player: character table `[0x3660C8]+0xE6`, object `[0x3BDCF0 + handle*4]`, position `+0x4EC` | | ours |

## Problems found and fixes

Rows marked 0.1.x describe fixes of the old engine; 0.2.0 carries their renderer and game facts.

| Symptom | Cause | Fix |
|---|---|---|
| Boot spins in AC'97 reset | XDK glue | hook |
| DSOUND pool allocator split | a fake function decoded from XGRPH data | disassembler prune of data call targets |
| Game used the PAL 40 ms step | `XC_FACTORY_AV_REGION` (0x103) unanswered | kernel answers NTSC-M |
| Dormitory trunk: Harry searches forever | 8 functions referenced only by an immediate | immediate scan seeds |
| 51 fps, 170-600 ms hitches (0.1.x) | shader compile | MSL 3.0: 43 ms vs 540 ms; worst first-run frame 5.5 s to 176 ms |
| Shadows on walls and ceilings; no lock-on ring; light smears | immediate mode: inline/`SET_VERTEX` batches drawn as screen positions, `SET_VERTEX_DATA4F(3)` ignored, batches under 3 vertices dropped | executor fixes; found with a draw log and a dump of the fade mask |
| Orange skin and dark robes blinking (Malfoy) | one image on two texture stages is squared; the shared repeated-layer matcher also compared pitch, size and palette fields that a DXT image never reads | matcher fixed, `nv2a_mtl_set_repeat_layer_fix(1)`; off 5 of 8 shots orange, on 8 of 8 normal. What switches the second layer on: unknown |
| "(" glyph on Options rows | the text texture (128 texels) is narrower than the drawn span (139) and wraps; the lift is equal to the original | hook on `_ftol` in the text-field builder |
| Subtitles cut | P8 textures rewritten in place not re-uploaded | hash every byte |
| Library rug cut | polygon offset slope vs render scale | slope x render scale |
| Rug and plank cut along a line; flat close-ups | depth clamped per vertex; near-plane cull with ZCLAMP_EN = CULL | per pixel clamp; pixel cull |
| Reflection/normal/sphere maps | texgen | implemented |
| Dementor scene stuck after skip (0.1.x) | a forced end drops the last timeline events | the scene is never cut (see below) |
| WB logo freezes up to 1.6 s | linear YUY2 movie texture sampled hash | hash in full (0.1.1) |
| Fit showed 4:3 stretched to 16:9 | `RECOMP_WIDESCREEN` defaulted to 1; the game draws 4:3 | default 0 (0.1.2) |
| Game clock ran 80-150 s ahead in a level load; no two runs alike | real-time clock; the loading loop spins without presents | step lock |
| False 100 ms step after a load (0.2.0, mostly at 60 fps) | wait polls moved the lock past vblanks; the clock's floor then ran ahead and the unsigned difference hit the cap | the lock goes on to the next frame only when the clock would run back |
| Extra picture delay that only grew | the shared pacing added a refresh per late picture and never took one back | it shrinks again: submit to display p50 41.4 to 24.8 ms |
| Installed game slowed to about 40 fps after half a minute | App Nap on a window nobody sees | App Nap off |
| A movie could stay black (waits for the even TV field) | the lift dropped D3D's read of port `0x80C0` (field pin) | the pin turns at each vblank |
| Sound about 0.1 s late after a skip | the skip filled the output queue faster than it played (29-31 of 32 blocks) | queue emptied at the end of the skip (4-7 blocks) |
| Picture stands still for good after New Game (1 of 13 starts) | the music library's guard relies on thread priority: the release did nothing, the freed memory was played on | `music_gate.c`: the call waits for the timer function; forced 9 of 9 failed before, 0 of 18 after ([Xbox page](../platforms/xbox.md#threads-locks-and-events)) |
| Rebuild asked for the disc again (0.1.x) | the check wanted a folder this disc lacks | 0.2.0 installer checks this game's folders |
| Floor shadow looks faint; floor blotches | 10-15 % darkening, matching xemu frames; blotches are the game's character shadows | no change (not checked on a console) |

The HP3-Recompiled DSOUND/APU replacement and KTIMER fix were not needed here.

## Skip Cutscenes (0.2.0)

The game's skip (`0x61520`) ends almost no cutscene. After a press of Start or Back the scene runs all its own steps
with no wait for the display, about one picture per 36 ms, sound off; other threads follow the lock's time. No step is
added or made longer. Each scene needs its own press; a press made just before a scene is ignored. A recording with 11
scenes skipped gave the same 11,333 common steps as the watched run. Pitfall: a shown-picture limit just under the
display's 33.3 ms slot (30 ms tried) made every step shown, so the skip ran at normal speed.

## Wide picture and 60 fps (both experimental, off by default)

- **16:9 / Screen:** Hor+ only in what the GPU gets, so the game's matrices and culls stay 4:3. Doors, chests and people
  at the sides first vanished or froze in a pose; they are now re-tested with the wide view and posed for the picture only
  ([engine page](../engines/ea-uk-tb-hp3.md#camera-culling-and-2d)). HUD, menus and movies stay in the 4:3 middle; menu and
  loading bars go full width (they get wider, letters too), with black beside a loading screen. Parked HUD widgets
  outside 640 units are cut (a second health ring showed).
- Screen against 4:3 on a seeded recording: clock, positions and random numbers equal over 11,346 steps; one hashed
  player word differs in one scene, also between two 4:3 runs. 16:9 equal over 11,351 steps on an earlier build.
- Not right or not seen: a head (and probably the eyes) can turn a little as a person enters the 4:3 view; the owl,
  Peeves and a Carpe Retractum target were not seen at the sides.
- **60 fps:** present interval 2 to 1, clock floor 33 to 16 ms, script or pause fixed steps halved. It changes the game.
  599 steps in 10 s of game time against 300; same walking speed; spells, ledge, glide, climb, loads and scenes work;
  four lesson scenes last as at 30 (within 45 ms). Loads take about half the game time (one step per loading picture);
  the pause menu's clock runs at 0.75. Not tested: the Carpe Retractum pull, lip sync by ear, collisions side by side.

## Settings overlay rows shipped (0.2.0)

Proof per row is in the port's `docs/settings-audit-hppoa.md`. See [settings overlay](../settings-overlay.md).

| Page | Rows (default) |
|---|---|
| Graphics | Display mode (Full Screen), Resolution Scale 1x-8x (the display's best, at most 3x), Picture (4:3 / 16:9 / Screen; 4:3), Show FPS, FPS Corner, FPS Size, Anti-Aliasing (On), Anisotropic Filtering (16x), Gamma (Original / Modern / Warm), Effects (Off / Bloom; Off) |
| Sound | Master Volume (100 %) |
| Controls | Vibration (On), Keyboard as Controller (without a controller), key list |
| Tweaks | Skip Logo Movies (Off, restart), Skip Cutscenes (Off), 60 fps (Off) |

Gone since 0.1.x: Frame Rate, Fit/Fill, 1.5x, ambient occlusion. Sticks now go to the game as the pad reports them (0.1.x
learned each direction's reach). Keyboard: Enter is only A, P is Start. Opening the menu in play presses Start so the
game pauses through its own menu. Bloom changed almost nothing in the places measured on the train.

## Resolution Scale

Base 640×480 (4:3), measured in the running game: the 3D is drawn at that size too. Sizes below are for 4:3.

| Scale | Size | Tier | GPU p99, train walk, M1 Pro (2026-12-22) |
|---|---|---|---|
| 1x, 2x | 640×480, 1280×960 | SD, HD 720p | not measured |
| 3x (highest default) | 1920×1440 | QHD 1440p | 12.1 ms |
| 4x | 2560×1920 | QHD 1440p | 17.8 ms (over the 16.7 ms of 60 fps) |
| 8x | 5120×3840 | | 24.7 ms |

At 30 fps no frame was over 34 ms at 3x to 8x on that walk. A busy Hogwarts place was not measured.

## Installer and upgrade

- The kit's installer: disc check, Stop, Rebuild, Remove, Info. Free space needed 2,300 MB. 0.1.0 installed in 3 min 13 s;
  0.2.0 takes about 4 min 30 s on an M1 Pro.
- Upgrade from 0.1.x is **Rebuild**, without the disc. `game/UDATA` and `TDATA` move to `saves/xboxrecomp/` (merged,
  never overwritten); changed settings are carried; the old file stays as `settings-0.1.ini`; each dropped value is
  logged (1.5x, Fill, 60 fps, ambient occlusion, partial vibration, Skip Cutscenes "on").
- Proven headless with the real installer on a copy of a 0.1.2 install: five save files identical, forced failure then
  retry, wrong disc and incomplete folder refused, Remove keeps saves; Rebuild and Remove
  refuse while the game runs. A moved save loads and plays in 0.2.0 (seen). Not tried: the installer window by hand.
- The first 0.2.0 DMG failed the no-game-code test on a false hit (the lifter has its own `data/` folder, as the disc
  does); fixed in the shared test. The release DMG passes.

## Verified (0.2.0, to 2026-12-23)

Seeded replays with equal step logs; one replay per settings row (compare runs of the same clock phase, see the engine
page); 97-minute scripted session at 60 fps with flat memory (one save, one room); AddressSanitizer on the hand-written
code and `leaks`: nothing; 84,000 side-pose checks with no unexpected write. Audio of 0.1.x by RMS and spectrograms;
loudness was not measured in 0.2.0.

## Pitfalls

- A level warp without a start point (`HPPOA_START_CHAPTER=<chapter>[:<room>]`) can leave Harry outside every room; some
  rooms stay on the loading screen when started directly. Scripted scene calls can leave walls missing that play has.
- SDL pads from two threads crash: only the event-pumping thread may open, close or enumerate pads.
- Run the stub check after every lift and again after seeding (a seed can split a function).
- `RECOMP_SMOKE_SECONDS` takes 1 to 600; a larger value is ignored and the game does not end.

## Open

- **The crash of 2026-12-23** (once, level load). The EA-XA decoder (`0x159640`, step `0x159740`, voice loop `0x156990`)
  read at `0xBF363185`, which is the y of a vertex normal in a mesh of the scene package just read. A read pointer
  (`decoder+0xA0`) overwritten in mid-packet gives the same registers (3 of 6 planted faults). Ruled out by test: a bad
  chunk offset at the first packet, a voice left on a dead player. Two explanations fit, **neither is proven**: the freed music memory of the
  New Game stop above (a stream that plays on reads what a load wrote there), or the wide view's side
  pose that put old bone bytes back into memory a load had given to the music stream. Both are closed: the music gate; one thread
  owns the pose, no guest thread runs in it, the bones' owner is checked before anything is put back. More than 90
  loads of the room and 27 minutes of play: no crash.
- The guard (`sound_guard.c`): a decoder about to read outside memory plays silence for that packet and logs `[sound]`.
  It is not the fix, and it checks only the first 15 bytes of a read.
- Play the whole game; spells, fights and the Carpe Retractum pull; lip sync at 60.
- Input lag from pad to screen is not measured. Press to first movement is 1-2 pictures at 30 (the game reads the pad
  after the character update).
- A bright flash on clothes and faces for a few pictures after a camera cut in the dining car: probably the game's
  lighting, not proven.
- Wide picture, found in review and not checked: movie sides may keep an old frame, some front-end triangles may pass
  the 4:3 middle, one frame may have the old shape when Picture changes.
- Replays: 23 runs fell into groups by the lock's phase inside a 10 ms tick at the chapter start, which follows the number of pictures the front end
  showed; compare within a group. 3 of 8 read the pad once less at boot and ended with another player hash. PAL; specular lighting and LOD bias.
