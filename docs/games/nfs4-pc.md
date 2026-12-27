# Need for Speed: High Stakes (PC, Windows, 1999)

Port: the 3Dfx path (EA's THRASH renderer `VOODOO2A.DLL` over Glide 3.x) by
static recompilation with an own x86-to-C lifter and an own Win32 runtime (shared with the NFS SE, NFS II SE and NFS III
PC ports), Glide drawn on the GPU (Vulkan). Repo: [nfs-classics-pc-recompile](https://github.com/sanyokkua/nfs-classics-pc-recompile) (branch feat/nfs4, not merged, not published).
Facts measured 2026-12-08 on the USA PC CD-ROM (En/Es); the addresses below are for the 4.50 reference image SHA-1
`2285d30e79952237d1fe0e5dedac0a342cd78c98`; the supported build (see Disc and builds) has its own address list.
The PS1 game is another executable: [nfs4-ps1.md](nfs4-ps1.md), [engine page](../engines/ea-seattle-nfs2.md).

## Disc and builds

- **Supported (decision 2026-12-09):** executables without copy protection: VEG's NFS4 Modern Patch `nfs4.exe`.
  The CD's copy-protected executable is not supported; the installer refuses it with a message. A public port does not
  ship protection removal.
- Renderers are THRASH DLLs (`VOODOO2A.DLL` for Glide 3, `D3DA.DLL`, `SOFTTRIA.DLL`), chosen by the registry value
  `Thrash Driver`; sound through `EACSND.DLL`. Both DLLs are lifted as modules (0x10a00000, 0x10800000), as in NFS III.
- **Modern Patch build.** VEG's NFS4 Modern Patch (`nfs4.exe`, relinked 2016 from the 4.50 code, no protection,
  `nfs4.ini`, renderers in `drivers\<name>\voodoo2a.dll`). Its code is 0x5c00 bytes longer than the 4.50 reference, so
  every address moved. game.json `variants` holds its exe and SHA-1, hooks list, a compile-time define for its address
  table and module paths; the variant is picked by the executable's SHA-1 at install.
  Addresses were found by matching each 4.50 function's bytes with relocated and branch operands masked (5,015 of
  6,027 matched once) and reading data addresses from the relocations at the same places in the matched hooked
  functions; all 13 hooked functions are the same code in both. Its `voodoo2a.dll` loads `glide3x.dll` by full path.
- Registry values the game's setup writes are required (App Paths `Path`, `1.0\instLev`, `SrcDrive`, `Language`,
  `Variant`, `Thrash Driver`, `D3D Device`, `3D Device Description`): without them "files are corrupted" or an abort.
- The CD check opens the MCI `cdaudio` device (a data disc: one track, play fails) and looks for `D:\NfsHs.exe`.

## Hook points

| Address | What | Used for |
|---|---|---|
| `0x4f4b70` | command-line switch parser; returns an uninitialised local when there are no switches | start without "Invalid argument" |
| `0x4de360` | default controls (eax 0 player 1); 19 controls at 0x7be374, NFS III encoding | gamepad layout on the first run |
| `0x518660` | the race loop | test race clock, car log |
| `0x517b70` | one race step (64 a second, counter 0x84e11c) | car log, freeze for shots |
| `0x4dd090` | input sampler, tick 0x814608 (32 a second) | race-timed test keys |
| `0x516090`, `0x515fd0`, `0x5163c0`, `0x516450`, `0x534e60` | Wide Screen: view rects (height = width / 2), letterbox opening, bars, view zoom, fov +15 | run with the flag read as 0 |
| `0x453740` | projection (stdcall x0, y0, w, h, fov h, fov v, flip; centre x 0x67af98) | 16:9: centre moved right |
| `0x453690` | clip rectangle (stdcall x0, y0, x1, y1, near, far) | 16:9: clip widened |
| `0x50dd10` | a view's 3D part | 16:9: the shift is on here |
| `0x4cd3e0` | the HUD (drawn inside the 3D part) | 16:9: unshifted, centre put back to 4:3 |
| [0x65ba88] | the player's car (0xad4 bytes; float position at +8/+0xc/+0x10) | simulation identity test |

## What is specific to this game

- **64 steps a second, about one per picture**, measured 64 fps on the GPU path at 1x, 3x and 4x: no Race frame rate
  row.
- **The game's Wide Screen option letterboxes** (flag 0x7bd9ac, menu copy 0x722748, `config.dat` offset 0x158, on by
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

Movies, menus and races play (keyboard, pad, sound) on the GPU at 64 fps at 1x-4x; Resolution 1x-4x and 16:9 through
the game's own Wide Screen option; every settings row proven in a race (the port's `docs/settings-audit-nfs4.md`); DMG
with no game code (test passes with code windows from the game executable), clean install from the disc image in a
throwaway HOME, where the installed app's car log matched the dev build. Open: the Screen Size row stays disabled in the game's menu (cause not
found; the Resolution row is used); brief clipping in the race sound around the start. Not checked: Hot Pursuit and
other modes, split screen, tracks and cameras other than Hometown (cockpit and chase), network play, force feedback,
the D3D and software renderers. Not played by hand.

## 60/120 fps and pause (2026-12-09)

Removed from the port in 0.2.0 (2026-12-27): a race at Original draws 64 pictures a second or more
(61 to 116 in a played race at 4x). The cars and the camera still move 32 times a second. The text below is a record of 0.1.x.

- Same pause bug as NFS III PC at 60 and 120 fps (4.50 reference and Modern Patch; the screen keeps the last race picture): `fps60_frame` skips the game picture on "same step again". Fixed 2026-12-09 the same way (after 3 ticks, about 94 ms, without a new step the game draws its own picture): the pause menu shows and the race resumes at 60 and 120 on both builds, car positions equal Original (headless; not checked in a window). 60/120 stay off by default.

## Checked against the NFS SE, NFS III and Porsche Unleashed fixes (2026-12-10)

- No backport needed. The only 2D wrapper (HUD, 0x4cf3c0) does not nest with itself or the 3D part (0x510e30); at 16:9
  the map route is inside its box and the top HUD matches 4:3. Gauge needles sit on their dials; the cockpit is 3D and
  widens with the view. The game always draws in 640x480 units, so no screen-space cull literal changes with the scale.
- View Distance (0x7c3d3c, config.dat 0x138: 0 Full, 1 Far, 2 Medium, 3 Close): the Modern Patch's defaults (0x4c1ce3)
  and the top machine class (table 0x5b9be0) pick Far, as NFS III's CD does. Full at a frozen step drew 4,965 triangles
  against 3,805 at Far (+30 %), car positions equal. Left at the game's default; players are told to pick Full.
- The pad: the game's default controls (0x4e0360) bind a connected pad on first start (unlike Porsche Unleashed, which
  needs Gamepad picked in Options). Pad Start opens the pause menu and the d-pad moves its selection.
