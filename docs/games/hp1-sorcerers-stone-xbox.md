# Harry Potter and the Sorcerer's Stone (Xbox)

| | |
|---|---|
| Platform | Xbox, see [Xbox notes](../platforms/xbox.md) |
| Engine | Warthog: [warthog-hp1](../engines/warthog-hp1.md) |
| Region / edition | USA (En, Es), NTSC |
| Built on | the kit's shared Xbox code since v0.2.1. Version 0.1.x: the Underground 2 port's engine ([NFSU2](nfs-underground-2-xbox.md)) with NFSU2-only files removed, NFSU2's lifter; reference [MiddleDucky/HP-PS-Xbox-Recomp](https://github.com/MiddleDucky/HP-PS-Xbox-Recomp) `f475af9c` (MIT) |
| Public repo | github.com/sanyokkua/hp1-xbox-port |
| Latest release | v0.2.2, 2026-12-27 (picture and sound settings, experimental HDR, the black screen in a movie fixed). Before: v0.2.1, 2026-12-24 (the shared code of the kit). v0.2.0, 2026-12-21. Earlier: 0.1.6 11-29 (crash after the Ollivanders cutscene), 0.1.0 2026-11-22, 0.1.1 11-23, 0.1.2 11-24, 0.1.3 11-25, 0.1.4 11-26, 0.1.5 11-28 |

**Status 2026-12-21 (0.2.0, released):** new installer, Picture setting, shared engine fixes and later engine fixes: the lake (PROJECT3D divide,
bump, signed textures), a code audit (lifter semantics, clock, races), stutter fixes (rumble waits, DPC and OHCI timing, event hand-off,
guest-lock overhead) and a render-target view-cache leak. Replays of the recorded session (37,180 ticks) are identical. Facts: [Xbox
notes](../platforms/xbox.md), [audit](../audits/xbox-engine-2026-12/README.md). Open: 8x Resolution Scale in the heaviest room (GPU).

## Disc and XBE facts

- `default.xbe` SHA-1 `f6cb092f...2a66` (truncated), title `0x45410037`, XDK 5659, entry `0x153DD1`, `.text` 1.57 MB. Disc
  check: 13 section digests (`.text` media-patched as on NFSU1). XISO image.
- The reference's addresses are **PAL**: library sections after `.text` (D3D, DSOUND, XPP, data) are NTSC = PAL + 0x20;
  `.text` functions shift by -0x5E0..+0x8E0.
- Player folder `Harry Potter Sorcerer's Stone` (apostrophe).

## Hooks and addresses

| What | Address |
|---|---|
| memmove | `0x186D70` |
| `D3D_BlockOnTime` | `0x195DB0` |
| vblank ISR / PGRAPH ISR / DPC | `0x198BA0` / `0x199110` / `0x199350` |
| DSOUND DSP post / AC'97 reset | `0x1A9612` / `0x1AFCF0` |
| D3D device pointer | `0x1A13F8` |
| XPP pad (replaced XInput) | reference + 0x20 |
| Movie player (Skip Logo Movies) | `0x164460` (PAL `0x164450`) for `movies/splashwb.thp`, `movies/ea_*.thp`; boot reads only `[0x3253CC]`, which stays 1 |
| Stopwatch create / elapsed (busy loops 500 / 750 ms, TSC 733333333 Hz) | `0x162B80` / `0x162BE0` |
| Cut push / run / game skip / skip table / skip flag | `0xD3EE0` / `0xD4660` / `0xD1550` / `[0x329DB4 + id]` / `[0x33FF34]` |
| Level script runner; script table | `0x14D790`; `[0x356FB0]` (0x48-byte entries) |
| Game tick (twice a frame) / game time | `0x140CE0` / `[0x3565B8]` |
| Wand shuffle update | `0xD4EF0` |
| Level loader | `sub_00145B30(level)` |

## Problems found and fixes (in the order they appeared)

| Symptom | Cause | Fix |
|---|---|---|
| Cutscene stuck loading (path `\Device\CdRom0\(null)a001_0001.banr`) | per-thread KTHREAD and `ThreadId` missing | provide them (platform notes) |
| Black cutscene after loading | `lahf` after x87 compares (374 sites) | lifter |
| Menu invisible | callback `0x23BD0` after a jump table | seed (+ `0xEC310`) |
| Pad never opened | XInput design | direct XPP design from the reference |
| White walls; black pre-lit rooms | no fixed-function lighting on Metal | CPU `lit_color`; emission from vertex colour |
| Crash in Ollivanders; Flipendo scene; Hogwarts arrival 90 s black | functions after jump tables (Ollivanders: `0x48030`, `0x9D780`; HP-PS's PAL `0xC9680` = NTSC `0xC9670`); entry 17 of a behaviour table at `0x212284` (`0x9F580`); a bad seed `0xE3020` inside a `push imm32` split a handler | seeds (6028 functions); removed the bad seed. A scan of every `.data`/`.rdata` dword into `.text` found no other |
| Dark squares under floor shadows | border addressing became ClampToZero | border colour (shader, all ports) |
| Black Remembrall, hint boxes, save screens | screen surface rebuilt and cleared mid-frame; UI draws had a 640-wide clip on a 1280 target; stale surfaces at reused addresses | renderer fixes |
| Tiled character shadow | eye-linear texgen and texture matrix missing | added to the fixed-function shader |
| Shadow wedges behind barrels | projective lookups with q <= 0 | no shadow |
| Bloom ran in 0 of 600 frames | post pass wanted 150 depth-tested draws (NFS); HP1 rooms have 80-170 | threshold env var (HP1: 40) and the Effects row |
| Kernel import scan overwrote code | 7 XPP code bytes read as imports | ordinals < 512: 110/110 bridged |
| Stick off-centre | rest values LX ~-1800, RX ~+800 | radial dead zone with a unit test |
| m80 loads | lifter | 21 loads, 4 stores (0.1.1) |
| LB/RB swapped; loading hang (CoS) | buttons mapped wrong; an event set did not hand the CPU to the woken thread (lost wake-up) | LB = White, RB = Black; event set wakes as on the Xbox; locked file-handle table; timer/handle races fixed (0.1.2, CoS backports, with 38 stub seeds and pad hotplug) |
| Shader stalls 126-747 ms; decal depth; near-plane flicker | round-5 renderer gaps | MSL 3.0 (42-184 ms), polygon offset follows scale, per-pixel depth clamp, rounded alpha test, P8 full hash, NTSC-M (0.1.3, PoA backports) |
| Movie frame jumped back; small first full-screen frames | sampled linear-texture hash; layout before `nextDrawable` | full hash; layout in the drawable's size (0.1.4, GoF backports) |
| Fit showed the 4:3 picture stretched to 16:9 | runtime answered a 16:9 TV by default (`RECOMP_WIDESCREEN`) | default 0, as GoF (0.1.5) |
| Lake: grey noise, then no ripples | PROJECT3D without the divide by q; texture format 0x3A without a decoder, so the ripple pass read its flat fill (blue 1.0 as -1/127) | both shared (0.2.0) |
| Item and save screens black behind the menu | D3D `CopyRects` is a 2D blit the executor did not decode | shared 2D classes |
| Skip Cutscenes still took 4.5 min from New Game to play | the skip question was answered "pressed" on every ask, and each yes restarted the 0.5 s fade | one yes per cut: about 30 s |
| Load frames of 100 ms and more | the wake hand-off spun 2-3 ms on every event set (70 % of the loader thread) | count satisfied waits (shared) |
| A replay froze at a door (proof runs only) | the load sync waited while the game held an engine lock | answer "not loaded" while a lock is held (`xbox_cs_held`), wait later; identical over 7,548 ticks |
| Crash right after the Ollivanders cutscene (`[ICALL] Failed to resolve VA 0x00042082`, KeBugCheck, SIGSEGV) | three stub-audit seeds (`0x41D48`, `0x41D5A`, `0x41DD3`) split `sub_00041D10`; the lifter ends a jump table at the first arm outside the function, so its 27-arm switch at `0x42180` kept 11 arms | seeds dropped; `0x41D48` (stubbed only from dead alias copies) listed in `stub_not_code.json` (0.1.6) |

**Not a bug:** the 2 s pause before New Game and around saving. Timestamps put it after the movie; the console pauses too
(busy loops on a TSC stopwatch). Offered as **Skip Save Messages** (the elapsed function returns 0x7FFFFFFF at 17 exact
loops, matched by bytes).

**Reverted:** an 8x global frame step for the whole frame (Peeves scene) regressed a later scene. Never widen a time hack to
"everything per frame" without a test that reaches the scene it is meant for.

## Settings overlay rows shipped

**Display:** Display, Resolution Scale, Picture (4:3, 16:9, Screen by default; works at once since 0.2.0). The Frame Rate row was removed in
0.1.5 (the game already runs at 60; `HP1_FPS` stays only as a test switch). **Graphics:** Anti-Aliasing, Anisotropic Filtering, Effects (Off,
Bloom), Gamma. **Audio.** **Input:** Vibration, Keyboard as Controller. **Tweaks:** Skip Logo Movies (restart), Skip Cutscenes, Skip Save
Messages. **Advanced.** See [settings overlay](../settings-overlay.md).

Skip Cutscenes: for cuts, answer the game's own skip question once per cut (cut 0x28, boats/sorting/Great Hall, is never
skippable and asks twice per update: both must say "pressed"); for scenes inside a level, run the tick 8x and stop speech;
the wand shuffle gets an 8x update step.

## Verified

Plays into Hogwarts; scripted saves/loads. DMG 5.2 MB, no-game-code test PASS; headless clean install 1 min 44 s; 110/110 kernel imports bridged;
2026-11-28 overlay audit proved every row in the running game (throwaway HOME, scripted overlay, pause menu as a still scene). Dev tools:
`tools/run_watch.sh` (filtered live log, crash summary), level start by number, memory snapshots, script trace, pad log, an APFS clone of the
game folder as a test save area.

## Open

- About 28 more body-splitting seeds from the 2026-11-24 audit remain; each may cut a switch the same way in a scene not yet
  reached. Check: for every `switch: N entries` in the generated code, compare N with the table's bound (`cmp reg, K; ja`
  or the byte-index table's largest value).
- Barrel shadow strips; Harry's shadow on a lower floor; imp shadows not reproduced.
- Peeves fast-forward (only the wand shuffle is sped).
- DSP room reverb is a passthrough.
- The headlight beam in the opening scene is solid white: cause not known.
- Reference fixes not yet taken: heap reclaim, GPU wait in `D3D_BlockOnNonSurfaceResource` (NPC flicker), save signatures
  (HMAC-SHA1, zero key), 60 fps quirks (aiming circle, Lumos moths), over-bright walls; tweaks list (doors 1.8x, free camera).
