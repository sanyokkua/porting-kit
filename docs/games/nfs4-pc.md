# Need for Speed: High Stakes (PC, Windows, 1999)

Port: the 3Dfx path (EA's THRASH renderer `VOODOO2A.DLL` over Glide 3.x), translated to C, on the kit's x86 translator and Windows layer
([PC notes](../platforms/pc.md)); Glide is drawn with Metal since 0.2.0 (2026-12-27). Repo:
[nfs-classics-pc-recompile](https://github.com/sanyokkua/nfs-classics-pc-recompile). Facts measured from 2026-12-08 on. Addresses are for the
supported program, VEG's NFS4 Modern Patch `nfs4.exe`, SHA-1 `42de6dfda4a5f86d7b83474bb4f64af8fa5e1b98`; "CD build" marks an address of the retail
disc's program, which the port does not take. The PS1 game is another executable: [nfs4-ps1.md](nfs4-ps1.md),
[engine page](../engines/ea-seattle-nfs2.md).

## Disc and builds

- **Supported:** VEG's NFS4 Modern Patch `nfs4.exe`. The installer knows it by its SHA-1 and refuses others with a message.
- Renderers are THRASH DLLs (`VOODOO2A.DLL` for Glide 3, `D3DA.DLL`, `SOFTTRIA.DLL`), chosen by the registry value
  `Thrash Driver`; sound through `EACSND.DLL`. Both DLLs are lifted as modules (0x10a00000, 0x10800000), as in NFS III.
- **The Modern Patch** is a relinked 4.50 program (2016) with `nfs4.ini` and renderers in `drivers\<name>\voodoo2a.dll`, which load `glide3x.dll` by
  full path. Its code is 0x5c00 bytes longer than the 4.50 program's, so every address moved. They were found by comparing each function's bytes with
  the relocated and branch operands masked (5,015 of 6,027 matched once); data addresses come from the relocations at the same places.
- Registry values the game's setup writes are required (App Paths `Path`, `1.0\instLev`, `SrcDrive`, `Language`,
  `Variant`, `Thrash Driver`, `D3D Device`, `3D Device Description`): without them "files are corrupted" or an abort.

## Hook points

| Address | What | Used for |
|---|---|---|
| `0x4f4b70` (CD build) | command-line switch parser; returns an uninitialised local when there are no switches | start without "Invalid argument" |
| `0x4e0360` | default controls (eax 0 player 1); 19 controls at 0x7c4724, NFS III encoding | gamepad layout on the first run |
| `0x51c6d0` | the race loop | test race clock, car log |
| `0x51bbe0` | one race step (64 a second, counter 0x853b5c) | car log, freeze for shots |
| `0x4df090` | input sampler, tick 0x81a9b8 (32 a second) | race-timed test keys |
| `0x5113e0` | one race picture | picture log |
| `0x516090`, `0x515fd0`, `0x5163c0`, `0x516450`, `0x534e60` (CD build) | Wide Screen: view rects (height = width / 2), letterbox opening, bars, view zoom, fov +15 | run with the flag (0x7c3d5c) read as 0 |
| `0x453f10` | projection (stdcall x0, y0, w, h, fov h, fov v, flip; centre x 0x680f98) | 16:9: centre moved right |
| `0x453e60` | clip rectangle (stdcall x0, y0, x1, y1, near, far) | 16:9: clip widened |
| `0x510e30` | a view's 3D part | 16:9: the shift is on here |
| `0x4cf3c0` | the HUD (drawn inside the 3D part) | 16:9: unshifted, centre put back to 4:3 |
| `0x487840` | the race's choice of the screen mode | kept at 640 x 480 |
| `0x4c2440` | default graphics settings (block 0x7c3d1c) | the values of the fastest processor class |
| `0x661a88` | list of the cars (0xad4 bytes each; float position at +8/+0xc/+0x10) | simulation identity test |

## What is specific to this game

- **64 steps a second, 64 pictures and more, but motion only 32 times a second.** The steps come in pairs on a 32 Hz tick, and cars and camera change
  their place once per pair. A played race at 4x drew 61 to 116 pictures a second (75 readings, median 94), a scripted one 64. The port has no Frame
  Rate setting (0.1.x had one; removed in 0.2.0, 4,000 steps and 8 pictures equal before and after). That setting was the only one that drew motion
  between two pairs; now the cars move as in the original.
- **Speed with much smoke and dust.** At 4x full screen a race fell to 30 pictures a second twice. The GPU time was in 6 to 14 screens of transparent
  pixels, each drawn by one general shader. With the shaders made for the game's own settings: 29.9 to 58.3 and 29.8 to 54.8, the rest of the race
  55.9 to 91.0 ([PC notes](../platforms/pc.md#make-it-fast), step 3). In such places it still falls below 60.
- **New players had the lowest graphics details** (flat sky without clouds): the game takes the translated processor for a slow one. The port writes
  the values of the fastest class, and raises an old save once if it still holds the untouched low values.
- **The tint of car windows** was gone with Cut-out Edges on Smooth (0.1.x): [picture faults](../platforms/pc.md#picture-faults-and-their-causes).
- **Straight edges in smoke and dust near the ground** are the game's own look: 0 of 3,686,400 pixels differ from the version before.
- **A larger Screen Size** in the game's menu gave a 4:3 race with pale bars: the race's mode is kept at 640 x 480 (0x487840), Resolution Scale makes
  it sharp.
- **The game's Wide Screen option letterboxes** (flag 0x7c3d5c, `config.dat` offset 0x158, on by
  default): a 640 x 320 view, a letterbox that opens over the first 128 race steps, black bars and a 15-degree wider
  camera. As in NFS III the port makes it the 16:9 switch (the overlay's Aspect row is the same flag).
- **The whole HUD uses perspective vertices and the projection centre.** Every vertex has q != 1, so the 16:9 shift
  moves the HUD too; the LAP and TIME panels and the map are placed through the projection centre. Drawing the HUD
  unshifted is not enough: the centre must also be put back to its 4:3 value while the HUD is drawn. Found by logging
  the order of one frame (3D part, projections, HUD, map), not by shifting functions one by one.
- **The car log needs the noise left out:** runs at the same setting differ in +0x908..+0x9bb of the car (a random
  shake, a float, a handle). With the first 0x900 bytes hashed, positions were identical at 1x/3x and 4:3/16:9
  through step 2800; the hash still differs at one step between runs.
- **Controls:** 19 dwords per player; slots 11 and 13-18 are keys that are not in the Controls menu. The game's pad
  preset puts gas and brake on the left stick and lights on Start.
- **Single-instance check:** `CreateMutexA` then `GetLastError() == 183`; a stale 183 from an earlier
  `CreateDirectoryA` made every second start quit silently.
- **Files written:** only `SaveData` (config, car specs, five `DB\*.CDB`); nothing on the CD, so no `game_cd_dirs`.

## Status

Movies, menus and races play (keyboard, pad, sound); Resolution Scale 1x to 4x and 16:9 through the game's own Wide Screen option. 4,001 of 4,001
steps of a scripted race equal the version before. Open: the Screen Size row stays disabled in the CD build's menu (cause not found); clipping in the
race sound around the start (it is in the data the game writes; not compared on Windows). Not checked: career and tournaments, tracks other than
Hometown and Celtic Ruins, cameras other than cockpit and chase, network play, force feedback, the D3D and software renderers.

## Pause at 60 and 120 (0.1.x, the setting is gone since 0.2.0)

The same fault and the same fix as in [NFS III](nfs3-pc.md#pause-at-60-and-120-01x-the-setting-is-gone-since-020). Another lesson of that mode: the
picture function swaps first and draws then, so what one call draws is shown by the next one. Hide and check a picture at the swap that shows it, and
write a blended camera where the world's matrices are made from it (0 pictures without the car after that).

## Checked against the NFS SE, NFS III and Porsche Unleashed fixes (2026-12-10)

- No backport needed. The only 2D wrapper (HUD, 0x4cf3c0) does not nest with itself or the 3D part (0x510e30); at 16:9
  the map route is inside its box and the top HUD matches 4:3. Gauge needles sit on their dials; the cockpit is 3D and
  widens with the view. The game always draws in 640x480 units, so no screen-space cull literal changes with the scale.
- View Distance (0x7c3d3c, config.dat 0x138: 0 Full, 1 Far, 2 Medium, 3 Close): the program's defaults pick Far, as NFS III's CD does. Full at a
  frozen step drew 4,965 triangles against 3,805 at Far (+30 %), car positions equal. Left at the game's default; players are told to pick Full.
- The pad: the game's default controls (0x4e0360) bind a connected pad on first start (unlike Porsche Unleashed, which
  needs Gamepad picked in Options). Pad Start opens the pause menu and the d-pad moves its selection.
