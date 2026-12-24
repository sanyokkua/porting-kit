# Need for Speed: Hot Pursuit 2 (PS2)

| | |
|---|---|
| Platform | PS2, see [PS2 notes](../platforms/ps2.md) |
| Engine | EA Black Box, `bWare`: [nfs-blackbox](../engines/nfs-blackbox.md) |
| Region / edition | USA, boot ELF `SLUS_203.62` |
| Built on | [ZloiKILLER/nfshp2-port-win](https://github.com/ZloiKILLER/nfshp2-port-win) 0.14 (`da838179`), vendored in `engine/`; POSIX layer from [vitorinii/nfshp2-web](https://github.com/vitorinii/nfshp2-web) (MIT). No licence file at 0.14: its source is bundled under the port's GPL-3.0-or-later and credited everywhere. **Since 0.16 (2026-11-27) upstream is PolyForm Strict 1.0.0** (no changes, sharing or derived works without the author's written permission): take nothing from 0.15 or later, and ask the author before the next release |
| Public repo | github.com/sanyokkua/nfs-hp2-ps2-port |
| Latest release | v0.2.0, 2026-11-19 (v0.1.0 2026-11-18). 0.3.0 (kit overlay, installer and shared code; smoother races) is ready on a branch, unreleased |
| Port type | static recompile of the PS2 program (9,433 functions); first port with the "installer builds the game on the player's Mac" model |

## Disc facts

- `SLUS_203.62` SHA-1 `6397d4425d55056678ed5a405cc81542f7d4d2ee`, SHA-256 `7335b8ed479481082c648958f4b5be4da65b74d042d0ab2f5237df801eafacc2`.
- 1.65 MB `.text`; the generator emits 9,433 functions (+951 leaf entries), 25 files, 226 jump-table functions, 11 s. The
  IOP module `STREAM.IRX` gives 28 functions.
- Player folder `~/Library/Application Support/NFS Hot Pursuit 2/` = `game/`, `player/` (`hp2.ini`), `saves/` (one memory
  card), `logs/`.
- Upstream's ini defaults to 30 fps; 60 is a setting.

## Hooks

Upstream's menu changes are `hook <name>` lines in `hle_names.txt` or in-memory screen edits at bundle load (`port_edits`).
One flag (`pc_ps2_menus()`, off with `HP2_PC_MENUS=1`) makes each menu hook call the game's own function. No per-address
table is kept on this page: see the repo's `docs/PORTING.md`.

## Problems found and fixes

| Symptom | Cause | Fix |
|---|---|---|
| arm64 build of upstream 0.14 fails | `__rdtsc`, missing `stall.h` include, files not in build | `__builtin_readcyclecounter`; add `profile.cpp`, `phase.cpp`, `cores.cpp` |
| Exit loses the save | `window_quit` just `_exit`ed | stop motors and call the exit save first |
| Upstream menus are PC-style, not the PS2's | menu hooks and in-memory screen edits | gate all menu hooks on one flag (see engine page lesson 2) |
| After gating: one Enter fewer needed in the demo gate | the forced language screen was gone | adjust the key script; check every feature that used the removed screens |
| One memory card: Exit saved nothing | exit save knew only PC Profiles | give it its own path (`mc_card_dir`) |
| App killed (SIGKILL) at launch | Homebrew MoltenVK copied into `build/deps` has a broken signature | `codesign -f -s -` |
| Disc import misses files | `recursive_directory_iterator` does not follow a symlinked folder | APFS clones (`cp -Rc`) |
| CLT clang cannot find the SDK | called directly | pass `-isysroot $(xcrun --show-sdk-path)` |
| A race falls from 60 to 26 fps with a screen full of smoke or fire (forest fire on Scenic Drive) | the pixel shader did the GS's texture filter in integers, up to 8 texel reads a pixel | the GPU's own filter, cut to the GS's 1/255 steps; exact only near the alpha test's edge and for the sphere map. The scene pass costs 2 to 4 times less (alternate frames); 94.3 % of the samples equal, 5.5 % off by 1 of 255, none by more than 5 |
| At 60 fps the race runs 3 to 8 % fast, and the car seems to surge and fall back | `PrepareRealTimestep` (0x1a33f0) steps by the main loop's last turn and rounds it up to 1/60 s: every second turn is short by a hair | `even_step.h`: the mean of the last eight turns, balanced against the steps the game took. The EE count is read as 300 MHz and corrected by 1.0167 (gp-29432) plus a remainder (gp-19584); work in the corrected time |
| At 60 and 30 pictures stand for one refresh of a 120 Hz screen, or for three | each was given to the screen as it was ready | they go by a clock, 1/60 or 1/30 s apart, as the higher rates did |
| Dev runs wrote `hp2.ini` and saves into the repo (once released in 0.1.0) | wrong working directory | dev script with its own player folder |

Determinism gate: all 5 attract demos replay with 0 differing world checksums (5125, 3125, 3170, 3927, 2980 steps) at 60
game frames/s headless. The gate needs the headless build: in a real window scripted Enter presses land in other menus.

## Settings overlay rows shipped

All rows live in `hp2.ini` (no keyed rows). See [settings overlay](../settings-overlay.md).
**Graphics:** Window, Aspect Ratio, Resolution (dynamic), Render Scale, VSync, Frame Rate, Show FPS, Draw
Distance, Level of Detail, Reflections, Shadows, Particles, Anti-aliasing, Anisotropic Filtering, Ambient Occlusion,
Dithering, Brightness, Contrast, Gamma, Picture Defaults. **Sound:** Master Volume. **Controls:** Stick Dead Zone, Steering, Button
Icons, Player 2, Gamepad Defaults, 15 keyboard rows, Keyboard Defaults. **Tweaks:** Debug Menu, four Cheats rows. **Other:**
Language, folders. The overlay is split into a shared core (SDL3) and a Vulkan render pass drawn after the picture: it LOADs the swapchain
image, so the swapchain also needs COLOR_ATTACHMENT and TRANSFER_SRC usage. `pc_config_save` holds a lock, because the
render thread and the game thread both save `hp2.ini`.

## Verified

- Demo gate 5 of 5 on the moved tree and with the PS2 menus on.
- Frame dumps of the installed app: the PS2's main menu with Exit below, the Exit question, Options, help on Tab.
- Install from the DMG with a real disc image: 40 s on an M1 Pro; migration of a 0.1.0 folder to the 0.2.0 layout.
- The no-game-code test was proven to fail: a DMG holding 1.2 MB of the program fails with 46 windows.
- The installer runs the generator with the Command Line Tools' Python 3.9; its output is byte-identical to Python
  3.14's.

## Pitfalls

- `ls` with `pipefail` kills a script when no objects exist yet: use `find`.
- Spaces in the installer app's path: tab-separated job lines (`IFS=$'\t' read`), flags through a file.
- No-game-code test: compare only the disc's own files, check for `$HOME` (not "/Users/", SDL headers have it in a
  comment), skip `__pycache__`.
- Windowed builds are checked with frame dumps (`HP2_NATIVESHOT=<path%03d.bmp>`, `HP2_NATIVESHOTN=<frames>`); scripted
  input is `HP2_KEYSCRIPT`.

## Open

- 0.3.0 waits for the owner's play test and the licence question.
- Smoothness was measured on one M1 Pro with other work on it.
- Lighting versus PCSX2 never compared (reported brighter there); upstream has brightness, contrast and gamma rows.
- A real A/B for "it feels slower" reports is the same demo replay in a window with the same ini, old and new build.
- Release from this repo: local `main` pushes to GitHub's default `master`.
