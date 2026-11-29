# Need for Speed: Underground 2 (Xbox)

| | |
|---|---|
| Platform | Xbox, see [Xbox notes](../platforms/xbox.md) |
| Engine | EA Black Box: [nfs-blackbox](../engines/nfs-blackbox.md) |
| Region / edition | USA, title id `0x4541005A`. PAL needs its own lift (`engine/tools/regen_pal.sh`) |
| Built on | myUdav4iik/nfsu2-ios `85d2cbf` (nfsu2-sw v0.5.13 by antoxa2584x + Apple host `src/apple/` + `nv2a_metal`) and the xboxrecomp lifter; engine patches from NFSU2Deadware (MIT) |
| Public repo | github.com/sanyokkua/nfsu2-xbox-port |
| Latest release | v0.1.5, 2026-11-28 (Frame Rate help text). 0.1.0 2026-11-19, 0.1.1 11-23, 0.1.2 11-24, 0.1.3 11-25, 0.1.4 11-26 |
| Role | **the reference Xbox port**: the settings overlay, installer kit and engine are copied from here |

## Disc facts

- `default.xbe` SHA-1 `428b5a70b9400f19cc5be7679db6c72a6f80a1c9`, 4,038,656 bytes (USA). Disc check: whole-file SHA-1 in `mac/import_disc.py` (other Xbox ports use
  section digests). Lift: 20,634 functions, 83 C files, 129 MB, 2 min 23 s (capstone 5.0.7, `capstone<6`); stub check 27 stubs, no real code.
- Player folder `NFS Underground 2/{game,player,saves,cache,logs}`, made by the host (`apple_player.c`), no launcher
  binary; cwd = `player/`.
- No newer upstream commit exists anywhere (another fork is older, iOS-only).

## Engine patches ("clean" = original assets only, any engine tweak fine)

NFSU2Deadware's 26 patches minus the asset ones. Dropped: 0005's HD texture loader file, 0010's texture hunks, 0024/0025
(Ukrainian strings and Ukrainian fonts). Kept: 0005's Metal hunks (0016/0017 depend on them). `git am --3way --exclude=<path>` applied 24;
the record in `docs/upstream-patches/` holds 27 patches (the port's own included; the last makes F1 open Settings).

## Problems found and fixes

| Symptom | Cause | Fix |
|---|---|---|
| x87 80-bit loads wrong | lifter | m80 fix, 16 loads (0.1.1) |
| Chamber of Secrets engine fixes | backport | border colour, LB/RB, press latch, handle lock, read-after-close EOF, wake hand-off, feedback copy; stub check (272 seeds); pad hotplug abort (0.1.2) |
| (no visible change on a menu-to-race route) | PoA/CoS backports | MSL 3.0 shaders (3 programs 194 -> 57 ms); round-5 renderer fixes (depth clamp per pixel, clip-range cull, stencil op 0 = ZERO, rounded alpha test, no fixed-function normal flip), each with an off switch; P8 textures hashed in full; video standard NTSC-M (0.1.3) |
| EA logo fade-in frames missed (8 in a row, ~0.25 s) | sampled texture hash on linear textures (VP6 frames) | hash linear textures in full; 0.21 ms a movie frame (0.1.4, from Goblet of Fire) |
| (none seen here) | GoF's first full-screen frames filled only the top-left part | `present()` lays each frame out in the drawable's own size after `nextDrawable`; a probe never saw a mismatch in NFSU2 (0.1.4, taken as shared code) |
| Goblet-of-Fire lifter/kernel additions | | left unmerged: no SSE op they add is reached, no timer import |

## Settings overlay rows shipped (reference)

**Display:** Display, Resolution Scale, Frame Rate (restart). **Graphics:** Anti-Aliasing, Anisotropic Filtering, Square
Pixels, Car Reflections, Draw Distance, Gamma, Effects, Motion Blur. **Audio:** Master Volume. **Input:** Vibration,
Keyboard as Controller (restart). **Advanced:** Performance Overlay, Logs. 120 fps needs Resolution Scale 2x or less.
NFSU1/NFSU2 draw real 16:9, so the game is told it has a 16:9 TV (`RECOMP_WIDESCREEN` stays 1 here; with 0 the picture is
stretched 4:3). Overlay audit 2026-11-28: all 16 rows reach the game; Motion Blur is kept but unproven (a scripted race
never passes 64 mph, so the skipped composite never fired); 120 fps is not reachable at 4x because the GPU alone takes
13-14 ms a frame, so the Frame Rate help now says 2x or less. See [settings overlay](../settings-overlay.md).

## Verified

Races at 60 fps, stable (0.1.0). 0.1.5: DMG 5.2 MB, `dmg_no_game_code` PASS, headless clean install 225 s on a loaded
machine (3 min 42 s at 0.1.0), app 29 MB.

## Lessons and pitfalls

- Frame dumps: `RECOMP_FB_DUMP` reads guest memory and is black under Metal; use `RECOMP_GL_DUMP=<prefix>,<every n>`.
- Gate every change with `tools/smoke.sh` (75 s in a throwaway HOME on an APFS clone of the disc, START every 2.5 s; checks
  a clean exit and a non-black last frame).
- zsh does not split `$VAR` into words (`AM="git am -q"; $AM p` fails): use a function.
- `env -i PATH=/usr/bin:/bin` has no `/usr/sbin`: `sysctl` was missing and `xargs -P ""` compiled nothing.
- Empty disc files share one SHA-1, so the no-game-code test ignores disc files under 64 bytes.
- sdl2-compat loads `libSDL3.dylib`: the deps folder needs that symlink, or the dev build aborts with an empty log.
- `publish_check.sh | tail` hid a failed check: run checks unpiped.
- A file made by an editor tool is not executable: `make_dmg.sh` sets 755 itself.

## Open

- Overlay core/backend split (like HP2's).
