# Need for Speed: Hot Pursuit 2 (PS2)

| | |
|---|---|
| Platform | PS2, see [PS2 notes](../platforms/ps2.md) |
| Engine | EA Black Box, `bWare`: [nfs-blackbox](../engines/nfs-blackbox.md) |
| Region / edition | USA, boot ELF `SLUS_203.62` |
| Built on | our own code (MIT) since 0.3.0: translators, PS2 runtime and Metal renderer from the kit's `shared/ps2/`, the game's part in `games/hp2/`. 0.1.0 and 0.2.0 are GPL-3.0-or-later |
| Public repo | github.com/sanyokkua/nfs-hp2-ps2-port |
| Version | 0.3.1, 2026-12-27: a reset in a chase counts as caught again, as on the PS2; a half-copied new app is removed. 0.3.0, 2026-12-24: own code, Metal, the kit's menu and installer, even race speed |
| Port type | static recompile of the PS2 program (9,433 functions); first port with the "installer builds the game on the player's Mac" model |

## Disc facts

- `SLUS_203.62` SHA-1 `6397d4425d55056678ed5a405cc81542f7d4d2ee`, SHA-256 `7335b8ed479481082c648958f4b5be4da65b74d042d0ab2f5237df801eafacc2`.
- 1.65 MB `.text`; the generator emits 9,433 functions (+951 leaf entries), 25 files, 226 jump-table functions, 11 s. The
  IOP module `STREAM.IRX` gives 28 functions.
- Player folder `~/Library/Application Support/NFS Hot Pursuit 2/` = `game/`, `player/` (`hp2.ini`), `saves/` (one memory
  card), `logs/`.
- The ini's default is 30 fps, as the PS2; 60 is a setting.

## Hooks

A hook is a line in the port's `games/hp2/program.txt` (the function's name and address) and a function of that name; the translator
then routes the game's calls through it. What the port was written from, part by part, is in its `docs/clean-room/` (P1 to P6): the
display lists' formats, the settings file, the menus, the 53-line table of gamepad layouts at 0x2DD49C.

## Problems found and fixes

| Symptom | Cause | Fix |
|---|---|---|
| Exit loses the save | `window_quit` just `_exit`ed | stop motors and call the exit save first |
| One memory card: Exit saved nothing | exit save knew only PC Profiles | give it its own path (`mc_card_dir`) |
| Disc import misses files | `recursive_directory_iterator` does not follow a symlinked folder | APFS clones (`cp -Rc`) |
| CLT clang cannot find the SDK | called directly | pass `-isysroot $(xcrun --show-sdk-path)` |
| A race falls from 60 to 26 fps with a screen full of smoke or fire (forest fire on Scenic Drive) | the pixel shader did the GS's texture filter in integers, up to 8 texel reads a pixel | the GPU's own filter, cut to the GS's 1/255 steps; exact only near the alpha test's edge and for the sphere map. The scene pass costs 2 to 4 times less (alternate frames); 94.3 % of the samples equal, 5.5 % off by 1 of 255, none by more than 5 |
| At 60 fps the race runs 3 to 8 % fast, and the car seems to surge and fall back | `PrepareRealTimestep` (0x1a33f0) steps by the main loop's last turn and rounds it up to 1/60 s: every second turn is short by a hair | `even_step.h`: the mean of the last eight turns, balanced against the steps the game took. The EE count is read as 300 MHz and corrected by 1.0167 (gp-29432) plus a remainder (gp-19584); work in the corrected time |
| At 60 and 30 pictures stand for one refresh of a 120 Hz screen, or for three | each was given to the screen as it was ready | they go by a clock, 1/60 or 1/30 s apart, as the higher rates did |
| MSAA 4x cost four times the picture without it (Metal) | shadow lookups were shaded once per sample, and `discard_fragment()` does not end a shader: everything after it still ran | return after the discard, shade shadows per pixel except at edges, fewer render passes: 67.7 to 17.8 ms for the same frames (locked screen, low clocks: the ratio counts). [Make it fast](../platforms/ps2.md#10-make-it-fast), step 2 |
| The track's line on the map vanishes with anisotropic filtering | the 2D map is drawn from a texture whose thin line the GPU's filter blurs away | 2D keeps the GS's own sampling; only the 3D world takes the anisotropic filter |
| The brake on the left trigger is full at half the way, then nothing, then rises again | a known patch's table reads the pressure one bit off (0x91 for 0x90, a bit offset in the pad's 32 bytes) | an own table with 0x90 |
| Television lines over the picture that later vanish | the game's own easter egg "Video Mode" (entry 4 of the table of codes), switched on by a row that turned all of them on | a row for each easter egg |
| Every save from the Options, and Autosave: "could not be saved" | before a save the game opens its directory on the card for reading, by its bare name; our card refused, and also said that the directory existed when the game then wanted to make it | a directory opens for reading (`shared/ps2/engine/ps2/memory_card.cpp`). Test Save, Load and Autosave in the game: the save written on quitting takes another way and hid this |
| Menus at 30 pictures a second after a new translator | a translated wait loop slept on its first entry | [waits](../platforms/ps2.md#54-waits-and-interrupts) |
| The game stops with an assert when a screen loads | a Mac loads faster than a PS2, the menu's sounds still hold their voices: `bSnd_LockChannels` (0x2638a0) finds no free run (0xfffc) | wait up to 0.5 s, run the driver's update (0x25f418), ask again |
| The names `CALL_HELICOPTER` and `CALL_ROAD_BLOCK` in the port's `layouts.cpp` do not match the buttons | the two names are exchanged, the numbers are right | L2 with Triangle calls the helicopter, R2 with Triangle the road block, as in the game |
| A car put back on the road in a chase was not caught (0.3.0) | the port asked whether a police car was near; the PS2 counts every reset in a chase as caught | the PS2's rule is the default; Police near is a choice (row Reset in a Chase) |
| Dev runs wrote `hp2.ini` and saves into the repo (once released in 0.1.0) | wrong working directory | dev script with its own player folder |

Determinism gate: all 5 attract demos replay with 0 differing world checksums (5125, 3125, 3170, 3927, 2980 steps) at 60
game frames/s headless. The gate needs the headless build: in a real window scripted Enter presses land in other menus.

## Memory past the console's

A longer Draw Distance and a very wide picture need more than the game's tables hold. The port places them in memory behind the PS2's 32 MB:

- `CullView` (0x150b10) keeps the visible things in a table at 0x2f0ca8 (cull info +136 first, +140 now, +144 end, 8 bytes each): 1 million entries.
- The memory for one frame's drawing has two halves (words gp-19320 and gp-19316): 64 MB each, grown up to 96 MB after a frame that ran out.
- `WhatSectionsShouldWeDraw` (0x150950): with a longer distance or a very wide picture every loaded section (table 0x2f8fe8, numbers 0 to 89)
  is added to a player's view.

## Logic that counts steps

The PS2's race takes 30 steps a second. At more steps these parts of the game go wrong, because they count steps; `games/hp2/steps.cpp` drives them
by a tick of the world's clock (30 a second, kept in the replay's snapshot). All of it is off at 30 steps and in the attract demos.

| Part | The game | At more steps |
|---|---|---|
| `AICarController::Think` | one car in eight each step | one in eight each tick |
| `TrafficDriver::Think` | one in twelve | tick modulo 12 |
| `DoSteering` (0x13b630) | a least steering movement for each step | scaled by the length of the step |
| averages of the AI (1 to 31 numbers) | a fixed count of steps | the count grows with the step rate |
| driver figure, cutscenes | 30 frames of animation | the time between two frames is a mix of both |

**Snapshots.** The instant replay's snapshot leaves out the gaps in road blocks and the racers' count of turns, and the game restores each snapshot
right after it took it. The port keeps both by the world's time, for up to 4096 snapshots; the disc's fourth demo needs it. The game compares
a checksum of the world every step (0x14E300): the disc's demos end at a difference, a player's own replay goes on and the log says so once.

## Settings overlay rows shipped

All rows live in `hp2.ini` (no keyed rows). See [settings overlay](../settings-overlay.md). **Graphics:** Window, Aspect Ratio, Resolution (dynamic),
Render Scale, VSync, Frame Rate, Show FPS, FPS Corner, FPS Size, Draw Distance, Level of Detail, Reflections, Shadows, Particles, Anti-aliasing,
Anisotropic Filtering, Ambient Occlusion, Dithering, Brightness, Contrast, Gamma, Picture Defaults. **Sound:** Master Volume. **Controls:** Stick Dead
Zone, Steering, Button Icons, Player 2, Gamepad Defaults, 15 keyboard rows, Keyboard Defaults. **Tweaks:** Debug Menu, Reset in a Chase, three Cheats
rows, one row for each of nine easter eggs. **Other:** Language, folders. The overlay draws with the kit's Metal backend into the picture's own
command buffer. Saving holds a lock, because the render thread and the game thread both save `hp2.ini`.

## Verified

- Demo gate 5 of 5 on the moved tree and with the PS2 menus on.
- Frame dumps of the installed app: the PS2's main menu with Exit below, the Exit question, Options, help on Tab.
- Install from the DMG with a real disc image: 35 s on an idle M1 Pro, 92 s on a busy one (0.3.x); 40 s with 0.2.0. Migration of a 0.1.0 folder to the
  0.2.0 layout.
- The no-game-code test was proven to fail: a DMG holding 1.2 MB of the program fails with 46 windows.
- The installer runs the generator with the Command Line Tools' Python 3.9; its output is byte-identical to Python
  3.14's.

### Speed

Pictures shown each second in a race, window 1280x960, M1 Pro, own renderer:

| Frame Rate chosen | VSync on | VSync off |
|---|---|---|
| 30, 60 | 30, 60 | 30, 60 |
| 120 | 119 to 121 | 120 |
| 144, 180 | 117 to 120 (144) | 144, 180 |
| 240, 300 | 120 (240) | 218 to 237, about 281 |
| 360, 500 | not run | about 288, about 289 |
| Unlimited | 120 | 262 to 288 |

About 290 is what this Mac can draw of that scene. The menus run at 60. Everything at its maximum (MSAA 4x, Ultra shadows, 600 %, 120 FPS,
1500x1000): 90.8, the worst second 61; the renderer before it (Vulkan through MoltenVK) 21.8 and 12.

### Comparing two builds

- Steps of the five recorded races: no difference at all. This is the only exact check.
- Pictures at equal steps (`HP2_SHOTSTEPS`) differ by chance: the replay picks its camera, light and weather at random. Compare each picture with the
  closest one of several runs. Of 580 pictures 43 had none within 1 of 255 in the other build, and 58 had none in other runs of their own build.
- Speed without a limit, race 2 at 2560x1920, MSAA 4x, three runs by turns: 107.9 and 107.7 pictures a second.
- A window that is covered by others falls to about 15 pictures a second: start test runs with `-NSAppSleepDisabled YES`.

## Pitfalls

- `ls` with `pipefail` kills a script when no objects exist yet: use `find`.
- Spaces in the installer app's path: tab-separated job lines (`IFS=$'\t' read`), flags through a file.
- No-game-code test: compare only the disc's own files, check for `$HOME` (not "/Users/", SDL headers have it in a
  comment), skip `__pycache__`.
- Windowed builds are checked with frame dumps (`HP2_NATIVESHOT=<path%03d.bmp>`, `HP2_NATIVESHOTN=<frames>`); scripted
  input is `HP2_KEYSCRIPT`.

## Open

- **Dust over the whole screen.** A stuck car that spins its wheels gives 36 to 44 pictures a second at Render Scale 60 % and 29 to 35 at 100 %
  (full screen 3456x2168, 60 FPS, MSAA 4x, Anisotropic 16x, Ambient Occlusion, Shadows High, Reflections Advanced, M1 Pro). Averages of a race of
  2.5 minutes: 57.8 and 52.2. What part of the particles' cost is left is not measured. Until then: a lower Render Scale.
- How even the motion is was measured on one M1 Pro with other work on it: about 2.0 ms off an even motion at 60, 2.5 at 30, 1.4 at 120.
- Lighting versus PCSX2 never compared (reported brighter there); the menu has brightness, contrast and gamma.
- A real A/B for "it feels slower" reports is the same demo replay in a window with the same ini, old and new build.
- Release from this repo: local `main` pushes to GitHub's default `master`.
