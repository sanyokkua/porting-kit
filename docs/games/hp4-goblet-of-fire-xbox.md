# Harry Potter and the Goblet of Fire (Xbox)

| | |
|---|---|
| Platform | Xbox, see [Xbox notes](../platforms/xbox.md) |
| Engine | RenderWare Studio + EA UK libraries: [renderware-studio-hp4](../engines/renderware-studio-hp4.md) |
| Region / edition | USA, plain XISO |
| Built on | the [Prisoner of Azkaban](hp3-prisoner-of-azkaban-xbox.md) tree, a verbatim copy of hp3-poa-xbox-port at `8da71b2` (v0.1.0; started 2026-11-25). No GoF recomp existed. Useful references: HP-POA-Xbox-Recomp (newer lifter, KTIMER/SEH notes), TGP482 007 and BLACK recomps (EA, XDK 5849, Havok at 60 fps), a Burnout 3 recomp (RenderWare root causes) |
| Public repo | github.com/sanyokkua/hp4-gof-xbox-port |
| Latest release | v0.1.0, 2026-11-26 (no change in the 2026-11-28 overlay audit) |

## Disc and XBE facts

- Plain XISO with **5 files**: `default.xbe`, `data.big` (152 `.str` streams named by GUID, `RWS_GlobalFolder.str`, `English/`),
  `music.big` (38 `.mus`), `movies.big` (21 `.vp6` + 21 `.asf` + 13 `.stf` subtitles), `speech.big` (149 `.sdt`).
- `default.xbe`: 3,371,008 B, SHA-1 `494e91e24b789a2f87698d7b987b7b44a20301aa`, title `0x45410077`, entry `0xF3863`, 124
  kernel imports, all XDK libraries 1.0.5849 (PoA/NFSU2 glue matches by signature).
- Sections: `.text` `0x11000`, XGRPH `0x293B40`, D3D `0x295BE0`, D3DX `0x2A9700`, DSOUND `0x2A9D00`, XPP `0x2B30E0`,
  `.rdata` `0x2BADA0`, `.data` `0x305D60`, DOLBY `0x442EE0`.
- Imports new against PoA: `IoFileObjectType`, `IoQueryVolumeInformation`, `NtCreateTimer`, `NtSetTimerEx`, `KeQueryBasePriorityThread`.

## Hooks and addresses

Where: **hook** = in `recomp_manual.c`; **seed** = in the seed file; **main.c** = read by the runtime; **research** = found in
the disassembly, no code uses it.

| What | Address | Where |
|---|---|---|
| memmove | `0x276A70` / `0x279710` | hook |
| `D3D_BlockOnTime` (device `0x2A6CC8`) | `0x29A840` | hook |
| vblank / PGRAPH | `0x2A2190` / `0x2A2700` | hook |
| DSP post / AC'97 reset | `0x2AC1C2` / `0x2B1BBB` | hook |
| XInput Init / Open / Close / GetState / SetState (no GetCapabilities) | `0x2B33CC` / `0x2BAC47` / `0x2BAC9D` / `0x2BACA9` / `0x2BAD1C` | hook |
| Movie open (thiscall, `ret 0xC`) | `sub_00068080` | hook |
| VP6 player update (`[this+0x49]` playing) / movie end | `sub_0006BEF0` / `sub_0006BE60` | hook |
| Movie caller | `sub_00067FB0` (end of a movie: `0x48 = 1`, `0x49 = 0`, `ret 1`) | hook |
| Aspect constant (16/9) / reader | `0x2C5308` / `sub_000A3E80` (aspect at `0x30DAA0`; present flags `0x10`) | research (`0x30DAA0`: main.c) |
| RWS message hash / map / LinkMsg / dispatcher | `sub_000974D0` / `0x37BFAC` / `sub_00097370` / `sub_000973A0` | research |
| Tick thread (nominal 100 Hz, measures ~88 Hz); counter | `0x1D4B8B`; `[0x438BA8]` (timer callbacks `[0x438B84..A4]`) | research |
| Movie/game clock | `sub_000DACC0` | research |
| Worker job threads; save scan thread | `0x1D5C7F`; `0xECE51` | seed |
| Callback after `ret 4` | `0x1EE939` | seed |

Frame rate: no hook needed (the trap word `6B000121` = present interval 1); `HPGOF_FPS=30` rewrites the interval to 2.

## Problems found and fixes

| Symptom | Cause | Fix |
|---|---|---|
| SSE compare predicates, MXCSR ops, SSE2 word ops, 4-lane sqrt/rsqrt/rcp, MMX `pmulhuw` unimplemented | lifter gaps | lifter additions with tests (backport) |
| Crash in the RWS dispatcher: handler `0xFFFFFFFD` | an audit seed at a loop head split a function; its `jcc` into the second half became a `ret 16` stub skipping four pops; up the chain esi = 1 gave `this - 4` | function alias pass for `jcc` into a body; 118 of 123 audit seeds (inside bodies) removed; stub check counts `ret N` stubs. Found with temporary hooks: bad-handler check in `LinkMsg`, then callee-saved and esp-delta checks around callees |
| A trusted seed stayed a stub | an earlier pass had decoded its address, so it was rejected as "mid-instruction" | disassembler keeps trusted seeds |
| Clock stuck, logos wait for timeout | `NtSetTimerEx` empty stub | periodic `SetWaitableTimer` |
| Movie-player crash (`this` = a vtable) | callback after `ret 4`; skipped indirect call leaving esp 8 high | seeds; immediate scan accepts `ret N` |
| Scripted runs got no screenshots with display asleep | no drawable | offscreen compose in `present()` |
| First EA frames small in the top-left | `present()` read `drawableSize` before `nextDrawable` while SDL resized for full screen | lay out in `target.width/height` |
| Logos "hang 1-2 s and play again" | sampled texture hash (256 dwords) missed VP6 frame changes in dark scenes | linear textures hashed in full |
| "Stuck on the loading screen" after skipping a movie | the first skip ran the player's teardown; the movie's owner ran it again (double release) | skip = the last frame's exit only |
| "No 16:9" | an early conclusion from a HUD icon; the game honours widescreen present flags | Widescreen row; movies presented 4:3 |
| "Always 30 fps, slow pad" | 4x scale + Ambient Occlusion gave about 43 fps on an M1 Max and uneven pacing | none in code; the Effects row says so |
| WB logo "stuck" about 5 s | a timed screen of the game's own | none |
| DMG check passed a 16 KB `.text` slice | 64 sampled windows | 1024 windows |

## Settings overlay rows shipped

**Display:** Display, Resolution Scale (1x to 4x, default 3x), Widescreen (Off 4:3 / On 16:9; restart), Frame Rate (60
default, 30; restart), Picture (Fit/Fill; restart). **Graphics:** Anti-Aliasing, Anisotropic Filtering, Effects (Bloom, Bloom +
AO, Off; AO at 4x costs too much for 60 fps), Gamma. **Audio:** Master Volume. **Input:** Vibration, Keyboard as Controller.
**Tweaks:** Skip Logo Movies, Skip Cutscenes (Start or Back skips a movie; Off; No level movies). **Advanced:** Performance
Overlay, Logs. See [settings overlay](../settings-overlay.md).

## Verified

Campsite and into Hogwarts (the Pensieve, DADA) with saves; 60/30 fps, 16:9, skips. Measured flips a second with the
player's settings and one setting changed at a time. Lift 105 s, 17,880 functions; 124/124 kernel imports; DMG 5.0 MB,
no-game-code test PASS; clean install 3 min 10 s in a throwaway HOME. The crash report names the faulting host pc
(`sub_X + off`).

Started here and copied to HP1, CoS and PoA: the game is told it has a 4:3 TV unless Widescreen is on
(`RECOMP_WIDESCREEN` default 0, `630ab53`).

## Open

- The installer's Rebuild asks for the disc image again: its "already imported" check wants `game/resource/`, which this
  disc lacks (copied from HP1; seen 2026-11-29, fixed in Chamber of Secrets 0.1.4).
- Later levels (Triwizard tasks, maze, graveyard) and two-player co-op unchecked.
- In-engine cutscene skip not checked (whether Start skips them); stub-check backlog.
- Renderer fixes here (full hash for linear textures, drawable size) are candidates for the other Xbox ports (done for NFSU2, PoA, CoS, HP1 in later releases; NFSU1 checked, not applicable).
