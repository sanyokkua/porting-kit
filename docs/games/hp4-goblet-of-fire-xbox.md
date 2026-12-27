# Harry Potter and the Goblet of Fire (Xbox)

| | |
|---|---|
| Platform | Xbox, see [Xbox notes](../platforms/xbox.md) |
| Engine | RenderWare Studio + EA UK libraries: [renderware-studio-hp4](../engines/renderware-studio-hp4.md) |
| Region / edition | USA, plain XISO |
| Built on | the kit's shared Xbox code since v0.2.1. 0.1.0: the [Prisoner of Azkaban](hp3-prisoner-of-azkaban-xbox.md) tree (started 2026-11-25). 0.2.0: the shared tree of the [HP1 Xbox](hp1-sorcerers-stone-xbox.md) port, the game's own layer rewritten from facts. No GoF recomp existed. References: HP-POA-Xbox-Recomp (lifter, KTIMER/SEH), TGP482 007 and BLACK recomps (EA, XDK 5849, Havok), a Burnout 3 recomp (RenderWare root causes) |
| Public repo | github.com/sanyokkua/hp4-gof-xbox-port |
| Latest release | v0.2.2, 2026-12-27 (picture and sound settings, experimental HDR, the black screen in a movie fixed). Before: v0.2.1, 2026-12-24 (the shared code of the kit). v0.2.0, 2026-12-23 (v0.1.0 2026-11-26) |

**Status 2026-12-23:** 0.2.0 released. The final build was played that day (the campsite, then lessons at Hogwarts;
12.8 minutes, 59.4 fps on average, clean quit) and found no issues. Two players with real controllers and the broom flight were not confirmed.

## Disc and XBE facts

- Plain XISO with **5 files**: `default.xbe`, `data.big` (152 `.str` streams named by GUID, `RWS_GlobalFolder.str`,
  `English/`), `music.big` (38 `.mus`), `movies.big` (21 `.vp6` + 21 `.asf` + 13 `.stf` subtitles), `speech.big` (149 `.sdt`).
- `default.xbe`: 3,371,008 B, SHA-1 `494e91e24b789a2f87698d7b987b7b44a20301aa`, title `0x45410077`, entry `0xF3863`, 124
  kernel imports, all XDK libraries 1.0.5849 (hooks match FlatOut's and PoA's by signature). No `XInputGetCapabilities`.
- Sections: `.text` `0x11000`, XGRPH `0x293B40`, D3D `0x295BE0`, D3DX `0x2A9700`, DSOUND `0x2A9D00`, XPP `0x2B30E0`,
  `.rdata` `0x2BADA0`, `.data` `0x305D60`, DOLBY `0x442EE0`. All 13 stored section digests match their data.
- Imports new against PoA: `IoFileObjectType`, `IoQueryVolumeInformation`, `NtCreateTimer`, `NtSetTimerEx`,
  `KeQueryBasePriorityThread`.
- Saves: `UDATA/45410077/<id>/`, three profiles. The game saves after a level (autosave on); changing its Options did
  not write a save, and the hub has no save entry (seen 2026-12-22).
- Lift about 17,500 functions; 56 seeds; `MMIO_SECTIONS` `DSOUND,XPP`; `SSE_FZ=1`. Installer copies all 5 files (1.6 GB free).

## Hooks and addresses

Where: **hook** = replaced or wrapped in `games/hpgof/hooks.c` (0.2.0); **game** = read or written by the game's C code;
**seed** = in the seed file; **research** = found in the disassembly, no code uses it.

| What | Address | Where |
|---|---|---|
| memmove (two copies) | `0x276A70` / `0x279710` | hook |
| `D3D_BlockOnTime` (device `0x2A6CC8`) / vblank / PGRAPH | `0x29A840` / `0x2A2190` / `0x2A2700` | hook |
| DAC palette load (SetGammaRamp `0x297FA0`) / Swap | `0x2A01D6` / `0x297DF0` | hook |
| DSP post / AC'97 reset (lock, rearm, unlock) | `0x2AC1C2` / `0x2B1BBB` (`0x2A9D30`, `0x2B19C5`, `0x2A9D52`) | hook |
| XGetVideoFlags (answers a 4:3 TV) | `0xF4929` | hook |
| `XGetDevices` (only the pad manager's call, return `0x1D9E01`; result `0x439C64` is never read) | `0x2B409D` | hook |
| `XInputGetState` (pause menu, record/replay); pad update | `0x2BACA9`; `0x1DA324` | hook |
| XAPI GDT descriptor write (logs, returns) | `0xFA9F0` | hook |
| XInit / Open / Close / SetState (hooked in 0.1.0; 0.2.0 uses the shared USB pad) | `0x2B33CC` / `0x2BAC47` / `0x2BAC9D` / `0x2BAD1C` | research |
| Movie opener (thiscall, `ret 0xC`) / VP6 update (`+0x48` ended, `+0x49` playing) | `0x68080` / `0x6BEF0` | hook |
| Movie teardown (never call it from a skip) / movie manager | `0x6BE60` / `[0x37AD14]` (player at `+4`) | research / game |
| GetTickCount (lock time only for the pump and Apt callers) | `0xF43B2` (helpers `0x486F0`, `0x486C0`) | hook |
| Clock pump / main loop / frame end | `0x48870` / `0x13D91`, `0x9AB30` / `0xA7980` (render return `0xA114E`) | hook / research / hook |
| XAPI wait (parks the 100 Hz thread) / service pump / counter getter | `0xF7E66` / `0x1D4D95` / `0x1D4E1C` | hook |
| AudioSequencer TSC reads | `0x48C80`, `0x48FF0`, `0x49060` | hook |
| Havok world step / physics manager | `0x217D90` / `0x31F80` | hook / research |
| Load queue / game manager (state at `+8`: 4 paused, 6 running, 7..10 and 12 loading) | `[0x422634]` / `[0x338A60]` | game |
| 100 Hz counters / gameplay ticks | `[0x438BA8]`, `[0x438BAC]` / `[0x37C618]` | game |
| Random state: gameplay (Park-Miller, `0xFD530`) / audio LCG | `[0x338A54]` / `[0x43BB24]` | game |
| Camera per-frame update / view aspect constant (4/3) | `0xB7B80` / `0x2C6D5C` | hook / game |
| 2D mesh begin / text print / screen-space submits | `0xA8D30` / `0xC7C50` / `0xA9820`, `0xA9950`, `0xA9A90` | hook |
| Culling store / frustum / projection builder (do not widen twice) | `0xCF260` / `0xCF8F0` / `0xAF460` | research |
| Camera manager (game logic's own 4/3; left stock) | `[0x338A50]+0x3C0`, `0x104020`, `0x1045B0` | research |
| The title's 16:9 reader (aspect `[0x30DAA0]`, constant `0x2C5308`) | `0xA3E80` | research |
| RWS message hash / map / LinkMsg / dispatcher | `0x974D0` / `0x37BFAC` / `0x97370` / `0x973A0` | research |
| Worker job threads; save scan thread | `0x1D5C7F`; `0xECE51` | seed |
| Timer callback after `ret 4` | `0x1EE939` | seed |
| Call whose caller pops the arguments later | `0x1D4DDB` | `icall_caller_pop.json` |

## Clock and determinism

- The pump runs at most **one 50 ms world tick and one render per pass**; a late pass drops missed ticks. The world moves
  20 times a second and Havok always gets 0.05 s; pictures come at 59.94 Hz. 30 fps only shows fewer pictures: 0.2.0
  has no Frame Rate row.
- Step lock: one vblank of lock time per timed present; GetTickCount answers lock time for the pump and the Apt UI only;
  a pass that drew nothing advances to the tick deadline (not while a load is queued, so loads run at host speed); the
  100 Hz counters and the sequencer's TSC follow the lock; each poll of the VP6 busy wait advances 10 ms. A host stall
  over 2 s adds real time, and a replay can then leave the recording.
- Havok sets MXCSR.FZ around the step: the lifter must translate `stmxcsr`/`ldmxcsr` and honour FZ.
- Compare runs with the audio LCG and the 100 Hz counters left out: the sound library draws and paces on host time.
- The recorded session of 11,235 ticks replays with the same game state at 4:3, 16:9 and Screen. Under ASan one tick
  differed in the second random stream only and matched again on the next.
- The WB logo movie runs on its own clock, so scripted menu presses can land one tick apart. Skip the logos in proofs.
- The campsite depends on the tick it starts at. In about 2 of 14 seeded runs it also took another branch at step 2
  (cause not proven).

## Picture and widescreen

- 0.1.0 passed the Xbox widescreen flag to the title. A 2026-12-22 check at the title screen found that path only
  stretches the 4:3 view, against the 0.1.0 reading of a wider camera (not re-checked in a level). 0.2.0 reports a 4:3
  TV and widens itself.
- **Picture 4:3 / 16:9 / Screen (up to 16:9)** is Hor+. Culling and projection share one field (`view+0x328`, fed from
  `0x2C6D5C`): widen the constant only. Widening the projection argument as well squeezed the picture (14% on a 1.55:1
  screen) and made objects at the outer edges come and go.
- 2D: the CPU writes final 640x480 vertices; the submit's return address names the drawer. HUD goes to the edges; menus,
  popups and subtitles stay in the 4:3 middle; matrix-local text (tilted save cards) is moved through its matrix.
- The menus' gold frame is fixed two-triangle Apt tiles (return `0x651AD`): corners to the edges, beam and rods span the
  width (the beam texture is clamped: stretching one tile smears). Title, autosave question and movies keep black sides.
- A collected bean's flight needs its own rule (submit return `0x1C2048`), or it jumps as it crosses screen thirds.
- Stays: in a few places the ground or a light veil ends inside the wide picture (built for 4:3).

## Movies, pads, two players

- All movies are VP6 at 25 fps. Skip = the state of the last frame's own exit (`+0x48 = 1`, `+0x49 = 0`, `al = 1`); the
  game then cleans up once. Skip Logo Movies and "No level movies" make the opener return with no player.
- A Start or Back held since before the movie must not end it (the menu's chord guard delivers it late).
- Buttons (the game's interface script): A jinx, X charm, Y Accio, B Magicus Extremos (all press together), R/L broom
  accelerate/brake, Start pause and join. White and Black changed nothing in the campsite (same state over 1,381 steps).
- Pad 1 is polled on XInput port 2 (root port 1). A second pad joins with Start at character select; one shared view.
  Join, walk, cast and Magicus Extremos were proven by script only.

## Problems found and fixes

| Symptom | Cause | Fix |
|---|---|---|
| SSE compare predicates, MXCSR ops, SSE2 word ops, 4-lane sqrt/rsqrt/rcp, MMX `pmulhuw` unimplemented | lifter gaps | lifter additions with tests |
| Crash in the RWS dispatcher: handler `0xFFFFFFFD` | an audit seed at a loop head split a function; its `jcc` became a `ret 16` stub that skipped four pops | alias entries for a `jcc` into a body; 118 of 123 audit seeds removed; stub check counts `ret N` stubs |
| A trusted seed stayed a stub (`0x1B2F0`, after a switch byte table) | rejected as "mid-instruction" | disassembler keeps trusted seeds; claimed dispatch tables are data |
| Step lock ran, but the ticks stayed on host time and the pad was ignored | the `GetTickCount` wrapper read `[esp]` after the lifted body's `ret`, so no caller matched | read the return address first: 20.0 ticks/s, 59.8 timed presents/s |
| Clock stuck, logos wait for timeout | `NtSetTimerEx` empty stub | periodic waitable timer |
| Movie-player crash (`this` = a vtable) | callback after `ret 4` missed; a skipped indirect call left esp 8 high | seeds; verified caller-pop list |
| A script function skipped in play, then two null calls; other pointer-only functions | scans missed pointers in operands, after jump tables and after tail `jmp`s | every code pointer reviewed; 18 seeds; immscan accepts `ret N` and nop padding |
| Pad stays at "Press START" in some boots (5 of 71 logs, under load) | a pad enumerated before the game's `XGetDevices` call is never reported again | shared `XGetDevices` hook |
| A movie waiting for the even field could stay black | the lift dropped D3D's `in al, dx` of port `0x80C0` | the field pin turns at every vblank (shared) |
| Installed app slow with nobody at the window | App Nap | host asks for full speed while the game runs |
| Input lag grew at high scales | the present hold after vblank only grew | longer only on uneven frames; shrinks again (shared) |
| Wide picture squeezed, objects missing at the edges | aspect widened twice by the port | widen the constant only |
| Keyboard jinx also opened the pause menu | Enter was A and Start | Enter is A; P is Start (title takes Start only) |
| "Stuck on the loading screen" after skipping a movie (0.1.0) | the skip ran the teardown, then the owner did too | leave the last frame's state only |
| Logos froze up to 1 s (0.1.0) | sampled texture hash missed VP6 changes | linear textures hashed in full |
| First frames small in the top-left (0.1.0) | drawable size read before `nextDrawable` | lay out in the target's size |
| "Always 30 fps, slow pad" (0.1.0) | 4x + ambient occlusion: about 43 fps on an M1 Max, uneven | Effects row hidden in 0.2.0 |
| Rebuild asked for the disc again (0.1.0) | "already imported" check wanted a folder this disc lacks | 0.2.0 installer upgrades without the disc |

## Settings overlay rows shipped (0.2.0)

**Graphics:** Display mode (Full Screen), Resolution Scale (1x-8x; default the display's best, at most 4x), Picture
(**4:3**, 16:9, Screen; applies at once), Show FPS, FPS Corner, FPS Size, Anti-Aliasing (On), Anisotropic Filtering
(16x), Gamma (Original, Modern, Warm). **Sound:** Master Volume. **Controls:** Vibration, Keyboard as Controller, test and
remap. **Tweaks:** Skip Logo Movies (Off), Skip Cutscenes (Off now; Start or Back; plus No level movies). **Other:**
folders, About, Reset. The menu pauses the game in play. Removed: Frame Rate, Widescreen, the old Picture Fit/Fill;
Effects is hidden (bloom ran on a surface that is not shown in the campsite's opening). See
[settings overlay](../settings-overlay.md).

## Render size and Resolution Scale

At 1x the colour surface is 640x480 (pitch 2560). GPU ms average / worst / fps, M1 Pro, one game at a time, 4:3,
2026-12-22/23, with the cheaper layer shaders:

| Scale | Main menu | By the campsite fire |
|---|---|---|
| 3x | 6.36 / 11.80 / 59.6 | 7.69 / 11.84 / 60.0 |
| 4x | 6.90 / 10.84 / 59.5 | 7.95 / 9.51 / 60.0 |
| 5x | 8.82 / 12.08 / 59.5 | 10.57 / 12.10 / 60.0 |

- 5x at Screen: 59-60 fps in the recording; two players by the fire had one frame of 17.5 ms. Default stops at 4x. 4x at
  Screen and other chips were not timed; 6x and up not timed with this renderer.
- Before the shader change 3x took 12.6 ms (menu) and 17.3 ms (fire), 4x gave 51-52 fps and 5x 41-44: the cost is blended overdraw (menu 55
  screens a frame, fire 37). How it was cut: [Make it fast](../platforms/xbox.md#make-it-fast), step 6.
- Per-buffer GPU times overlap once the GPU is the limit: a sum of them tripled from 3x to 4x for 1.8 times the pixels. Counted from the later of a
  buffer's start and the previous end, the cost followed the pixels: about 1.3 ms per 640x480.

## Installer and upgrade

- Kit SwiftUI installer (Install with Stop and rollback; Rebuild, Remove, Show info). Clean install 4 min 2 s (M1 Pro, busy).
- Upgrade from 0.1.0 is **Rebuild**, without the disc: `game/UDATA` and `TDATA` move to `saves/xboxrecomp/`; only changed
  settings carry over (old file kept as `settings-0.1.ini`); Widescreen or Fill become Picture; 30 fps and Effects are
  dropped and named in the log. A failed move is retried by the next install.

## Verified

- Scripted pairs: the same game state at 1x, 3x, 4x, both wide shapes, Gamma, AA, AF, Effects, Volume and Vibration.
- 104-minute run (about 64 minutes active), 77 level loads: no unresolved indirect call, stable files and threads,
  memory flat after 40 minutes. Sanitizers over the whole recording: no memory error; `leaks` found none.
- Installer, headless in a throwaway HOME: clean install, Rebuild, Remove, upgrade including a forced save-move failure.
  Loading a save after upgrade used a substitute save written by 0.2.0, not one written by 0.1.0.
- Played: 0.1.0 from the start through the campsite into the first lessons; 0.2.0 builds in the campsite, a class, the
  forest; the final build on 2026-12-23.

## Open

- A disc whose `.text` differs from the known one passes the installer's check, but the translator wants the exact checksum
  (`icall_caller_pop.json`), so it would fail late (found by reading, not tried).
- Later levels (Triwizard tasks, broom, maze, graveyard), two real controllers, in-engine cutscene skip (not offered).
- Campsite branch and fire/smoke noise between runs: causes not proven (compare crops, not pixel counts).
- 4x at Screen timing; other chips; views drawn into their own texture at wide shapes (no screen showed one).
