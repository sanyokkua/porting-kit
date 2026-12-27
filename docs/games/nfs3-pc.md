# Need for Speed III: Hot Pursuit (PC, Windows, 1998)

Port: the 3Dfx path (`NFS3.EXE` with EA's THRASH renderer `VOODOO2A.DLL` over Glide 2.x) by static recompilation with an own
x86-to-C lifter and an own Win32 runtime (shared with the NFS SE and NFS II SE PC ports), Glide drawn on the CPU. Repo:
[nfs-classics-pc-recompile](https://github.com/sanyokkua/nfs-classics-pc-recompile) (branch feat/nfs3, not merged, not published). Facts measured 2026-12-06/07 on a PC disc image
(volume label `07_06_2022`, a rebuilt image, not a Redump dump); addresses are for `NFS3.EXE` SHA-1
`87872783b8d09a27ae5a1b2a7de4f69b7fbb4a39` only. The PS1 game is another executable: [nfs3-ps1.md](nfs3-ps1.md),
[engine page](../engines/ea-seattle-nfs2.md).

## Disc and builds

- One game executable for every renderer. It picks a THRASH driver DLL by the registry value `Thrash Driver`
  (`SOFTWARE\Electronic Arts\Need For Speed III`), loads it with `LoadLibraryA` and takes its `_THRASH_*` exports with
  `GetProcAddress`. On this disc: `VOODOO2A.DLL` (Glide 2.4x, imports `glide2x.dll`), `VOODOOA.DLL`, `D3DA.DLL`,
  `SOFTTRIA.DLL`. The port lifts `VOODOO2A.DLL` as a module (0x10a00000) and gives it the runtime's Glide layer.
- `EACSND.DLL` (sound over DirectSound) is lifted as a module at 0x10800000, as in NFS II SE.
- No copy protection beyond a CD check. `install.win` (the installer's output, read from the current folder at start,
  0x4a6e10; lines counted from 0) holds the language (line 0), the install type (line 1), a writable folder (line 2)
  and the data folders (lines 3-24; line 10 the speech folder of the language, `audio\speech\english\`). Type "remote"
  skips the CD check but also the title movie (0x6fbb54, checked at 0x47312b); any other type ("local") looks for
  `NFS3.EXE` on a CD drive, which the runtime's `D:` (the game folder) passes.
- The game reads its own `FileVersion` resource (`GetFileVersionInfoA`/`VerQueryValueA`) and stops with "files are
  corrupted" without it.
- The x87 code runs in double precision (Watcom); MMX, `rdtsc` and `cpuid` exist in the executable but are never reached
  on this path.
- **Other builds.** An installed copy may be VEG's NFS3 Modern Patch (`nfs3.exe` SHA-1 `93d46b5561d30ff74243facd5a2a608dc7f3e7d9`,
  patched in place: same sections and addresses, 256 functions changed, 14 import slots reused; `nfs3.ini` instead of
  `install.win`; renderers in `drivers\<name>\voodoo2a.dll`, a Glide 3 client). The port supports it as a second build
  (game.json `variants`, picked by SHA-1 at install; checked 2026-12-08). The 14 hooked functions keep their addresses
  (7 changed, all only wrapped). It needs: 21 functions added to the lift by hand (`seed` lines), which the patch calls
  only through tables inside its code; `bt`/`bts` on memory and `lock xadd` in the lifter; `GetProcessHeap`, the
  resource calls on the loaded image, `PlaySoundA`, Glide 3 `grGetProcAddress`, and `GetProcAddress` on the kernel32
  handle finding another DLL's export (its `voodoo2a.dll` asks `GetModuleHandleA("DDRAW.DLL")` for `DirectDrawCreate`).
- **The Modern Patch picks defaults by a CPU class.** 0x4f1c70 counts cpuid features into 0x5652a4; 0x472d10 reads
  detail tables by it. The runtime's CPU was class 0: lowest detail and horizon off (0x6fbc2c = 2, so 0x47a880 never
  builds the sky): no sky in any camera. The port sets class 5. Class 4 and up also asks for the largest mode
  (0x6fbc18 = 0x7fff7fff, 1600 x 1200 here), where the 16:9 view, made for 640 x 480, smeared; the mode pick (0x448398)
  is pinned to 640 x 480 and the port's Resolution row scales it. The dashboard rectangle moved to 0x7a2750 (width 641).
  The patch sets its current folder to `C:\NFS\` and refuses to start without `fedata\save` (it makes it when missing:
  the runtime's `CreateDirectoryA` must accept a trailing backslash and paths under that folder must resolve in the
  save folder too).
- The supported NFS II SE builds (`NFS2SEA.EXE`) are covered in [nfs2-se-pc.md](nfs2-se-pc.md).

## Hook points

| Address | What | Used for |
|---|---|---|
| `0x4904f0` | sets the default controls when there is no `config.dat` (keyboard, or a DirectInput joystick preset); player 1's 13 controls at 0x6fd20c | gamepad layout on the first run |
| `0x4c4e40` | the race loop; two simulation steps (0x4c48d0, counted in [0x7d3684]) per input tick | test race clock, car log |
| `0x48f550` | the input thread samples the controls for the tick [0x79c4ac] (32 a second) into a ring of 32 at 0x79c2b8 | race-timed test keys |
| `0x4bc680` | draws a race picture (main view and mirror through 0x4bc470) | picture/step log |
| `0x4bf260` | sets the projection (stdcall: x0, y0, width, height, fov h, fov v, flip; centre at 0x5600a4) | 16:9: centre moved right by the extra width |
| `0x4bf1b0` | sets the clip rectangle (stdcall: x0, y0, x1, y1, near, far; bounds at 0x7d34fc..0x7d350c) | 16:9: clip widened |
| `0x4bc160` | ends the main view's 3D part | 16:9: the shift ends here |
| `0x4c1e20`, `0x49bf60` | 2D shapes (HUD, mirror frame) and the map route, drawn inside the 3D pass with perspective vertices | 16:9: drawn without the shift |
| `0x489240` | the in-car picture: dashboard tiles over the view rectangle at 0x7cdb98 (Modern Patch: its copy at 0x7a2750, 641 wide); calls 0x431900, 0x4880b0, 0x488470 | 16:9: given a rectangle wider on each side (the cockpit is stretched) |
| `0x4880b0` | the tachometer and speedometer needles: one scale, rectangle width / 640, for x and y; dial centres at 0x792040, 0x792068 | 16:9: 4:3 width and the dials' x stretched for the call |
| `0x41d620`, `0x41aa60` | View Distance (0x6fbc28: 0 Full, 1 Far, 2 Medium, 3 Close) sets each view's far distance (500) and LOD distances (Far: 110, 150); 0x41aa60 picks a track block's polygon set (high, medium, low) by distance | none (documented: Full removes the pop-in) |
| [0x5efac8] | player 1's car (0x9ac bytes, cars from 0x5e1120; float position at +0x98/+0x9c/+0xa0) | simulation identity test |

## What is specific to this game

- **64 steps a second, one per picture.** Over 600 race pictures at 1x every picture showed the next step, 15.6 ms
  apart on average. Measured again on 2026-12-27 at 3x 16:10 on the GPU: 64.0 a second over 70 s, none of 4,467 steps without a picture. So the
  port has no Frame Rate row (0.1.x had one). At 4x the CPU rasterizer presents about a fifth of the pictures; the game keeps its speed.
- **The car log needs the random shake left out.** The C library's `rand()` (0x4eb1fc) is shared: a car effect
  (0x4295a0) writes a random shake into the car at +0x8c4..+0x8d3, and 0x42a7d0 adds it into +0x920/+0x924. Two runs at
  the same setting differ there and nowhere else in the car; the opponents' places also differ from run to run. With
  those words left out, the player's car (position and hash) was identical at every 100th step through step 2800 at
  1x 4:3 (twice), 2x 16:9 and 4x 16:9, and in the app built by the installer.
- **Screen-space drawing inside the 3D pass.** 16:9 by moving the projection centre (as in NFS II SE) also moved the
  HUD, the map route and the sky, which are drawn with perspective vertices while the main view is set. They were found
  with a Glide trace that groups triangles by the game's return addresses on the guest stack, and are drawn unshifted.
- **The game's own Wide Screen option letterboxes.** Graphics > Wide Screen (flag 0x6fbc4c, saved in `config.dat` at
  offset 0x10c) narrows the race view to 640x320 (0x4be5e0) and skips the sky (0x489240). With the port's 16:9 on top,
  there were light-blue bars at the sides and black bars above and below. The port makes this option the 16:9
  switch: the view-rectangle and sky functions run with the flag read as 0, the overlay's Aspect row reads and writes
  the game's flag (and the saved file), so there is one switch, not two.
- **The 2D wrappers nest.** 0x49bf60 (map route), 0x4c1e20 (2D shapes) and 0x489240 (in-car picture) call 0x431900;
  each is drawn with the 16:9 shift off. A wrapper that put the shift back on return turned it on again inside the outer
  call: the route sat left of its box and the dashboard ended EXT short of the right edge, its last column a vertical
  line (0.1.0, fixed 2026-12-09 with a depth count).
- **Track LOD is the game's View Distance.** FRD track blocks carry high, medium and low polygon sets; at Far (the CD's
  choice for its fastest PC class) the set drops 110 units ahead, which players see as pop-in. Full (the Modern Patch's
  default) keeps the high set to the far distance, +49 % triangles in one sample; car log unchanged. Not made the port's
  default: its speed was not measured on a quiet machine (2026-12-09).
- **Pause menus draw over a frozen 3D view.** Their panels go through 0x431900 with perspective vertices; the 16:9
  shift is applied only while 0x4bc160 draws a view's 3D part, so menus stay in place.
- **Movies:** the movie thread handshakes with `PulseEvent` (0x4fb92f / 0x4fbdd1); frames are written to the front buffer
  through the LFB and never swapped, so unlocking the front buffer presents.
- **Controls:** a control word is `04 <scan> 00 <char>` (key), `02 <button> 00 0j` (joystick j), or
  `01 <b> <a> <axis | j << 4>` (axis range). The game's own joystick preset steered and accelerated with the left stick;
  the port writes the RT/LT layout of its other ports when player 1 got a joystick preset.

## Status

Movies, menus and races play (keyboard, pad, sound); Resolution 1x-4x in the overlay, 16:9 through the game's own Wide
Screen option (also the overlay's Aspect row); every settings row
proven in a race (the port's `docs/settings-audit-nfs3.md`); DMG with no game code (test passes against the NFS III game
folder), clean install from the PC disc image in a throwaway HOME. Not checked: Hot Pursuit mode, split screen, tracks
and cameras other than Hometown with the cockpit view, network play, force feedback, the D3D and software renderers.
Played by hand once (a screen recording): every display glitch in it fixed or explained. 3x and 4x run below 60 fps
on the CPU rasterizer (about 20 and 10 drawn fps on a busy M1 Pro).

## 60/120 fps and pause (2026-12-09, removed from the port in 0.2.0)

- At 60 and 120 fps the pause menu does not show and Esc does not resume (both retail and Modern Patch; Original is fine). Cause: `fps60_frame` returns at once on "same step again" and never lets the game draw its own picture while paused. Fix is as in NFS II SE: after about 2 step lengths without a new step let the game draw. Fixed 2026-12-09: pause shows the menu and Esc resumes at 60 and 120 on both builds, car logs equal Original (headless; not checked in a window). 60/120 stay off by default.
