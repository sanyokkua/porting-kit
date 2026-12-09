# Need for Speed: Porsche Unleashed (PC, Windows, 2000)

Port: the 3Dfx path (EA's THRASH renderer `voodoo2z.dll` over Glide 3) by static recompilation with the own x86-to-C
lifter and Win32 runtime of the NFS SE-High Stakes PC ports, Glide drawn on the GPU (Vulkan) or the CPU (headless).
Repo: [nfs-classics-pc-recompile](https://github.com/sanyokkua/nfs-classics-pc-recompile) (merged 2026-12-09 into the integration branch, not published). Facts measured 2026-12-09 on the USA PC
CD-ROM and an installed game with EA's 3.5 patch. Draft: not reviewed. The PS1 game is another program:
[nfs5-ps1.md](nfs5-ps1.md).

## Builds

- **Supported (owner decision 2026-12-09):** executables without copy protection: EA's 3.5 `Porsche.exe`
  (SHA-1 `2dc8a38aae19bf485deeb93ff72682466c655464`), lifted as it is (the reference).
- The CD's copy-protected executables (the 1.0 CD build and the 3.5 build with protection) are not supported; the
  installer refuses them with a message. A public port does not ship protection removal.

The renderer is `voodoo2z.dll` (SHA-1 `1d318694185b7b8eec6bec1741268a2b8678f7bc`): `Drivers\` in an
installed game, `SETUP\THRASH\` on the disc. The disc has 8.3 names in its ISO 9660 tree (620 truncated with `~1`);
the Joliet tree has the real names.

## Engine facts (3.5 addresses)

- Race loop body 0x414ff0 (per frame), world tick 0x4a45d0 (64 a second), 128 Hz `timeSetEvent` clock (0x564eb0).
- Randomness: `srand(time)` at 0x418100 (`GetLocalTime`); `GetTickCount` read for the opponents at 0x4ae723,
  0x4ae746, 0x48fd97. Fixing both makes two scripted races give the same opponents and picture (89 pixels apart).
- Camera perspective 0x5391b0 (thiscall: fov degrees, aspect, near, far): projection to -1..1 (x scale at +0x148,
  also +0xdc), visibility planes as tan/cos of the half angles (+0xf8/+0xfc horizontal, +0x100/+0x104 vertical).
  Hor+ = x scale / widening, horizontal plane opened, the Glide layer stretches perspective vertices back about the
  centre. The rear-view mirror stays right because it is centred.
- The game's Graphics > wide screen is a letterbox (aspect 1.905); flag 0x657d5c, copied at race set-up 0x413cf0.
  With a widened framebuffer it draws doubled gauges at the sides: held off when the port's Aspect is wide.
- Menus are mouse-driven (`.lay` layouts); keys only type names. Popups are drawn at 16-bit depth 65536: the Voodoo
  clamps iterated z to 0..65535 before and after the depth bias, without that they are hidden.
- The joystick is polled only when the player's controller is "Gamepad" (Options > Controllers); its defaults are
  joystick Y for accelerate/brake, X steer, buttons 1/3/4/6/8/9.
- An installed game reads `FEData/Movies` (12 movies, 127 MB), `GameData/Music/ZZZYMUS.VIV` (music, 112 MB) and
  `FEData/Chron` (182 Porsche Chronicle pictures, 27 MB) from the CD; a copied install folder lacks them. Without them
  every open fails and the game goes on: no intro movies, a black movie ring, no music, empty Chronicle tiles, races
  drive. The installer lists them (`cd_data`) and takes only those from a disc image of the same game (any build); the
  folder's build stays the installed one. A player's folder may hold the game one level down (`NFS_5/Game Files`).
- Timing: each race frame runs steps up to a target set by control samples (every 4th world tick); the world tick runs on
  the game's timer thread (64 Hz multimedia timer). The race moves cars and camera 32 times a second (step counter
  0x606ac4); the frame loop redraws the same step until the next.
- Car table 0x628cdc (5 cars in a quick race, records 0x1244 bytes; position +0x330, orientation +0x364). Main view
  [[0x628140] + 4] (position +0x34, rotation +0x40); the picture (0x4689c0) sets it from its camera at 0x4611a0. Camera
  mode word 0x627e80 + 0xbc (the C key). The C library's `rand` is 0x5a17c9 (per thread).

## Determinism gate (2026-12-09, bit-exact)

Test aids only (`simtest.c`): the world tick in lockstep with the race frames (4 ticks per frame), the clocks run to the
tick before a control sample before the first frame, the race set-up's `rand` from a test seed, and the sim hash over
each car's position and orientation. Earlier gate runs logged `811c9dc5`, the FNV-1a value of an empty range (no range
given): not a state check; a data range 0x614000-0x618000 was not repeatable even with identical pictures. Result: 5 of
5 pairs of scripted quick races (freeze at tick 1,700) equal in every hash (tick 1664: `984585e8`) and in every pixel;
one pair on another 3.5 build equal too, with the same hash (2026-12-09). Runs at load average 100-116 lost menu clicks and
were re-run alone.

## Race frame rate 60/120 (2026-12-09)

- The step's own picture is drawn hidden (the picture swaps at its end, so hiding is per call), then 2 or 4 pictures with
  the transforms between the last two steps (one step, 31 ms, of delay): car rotations slerped and positions within 8
  units of the car lerped, records saved and put back whole; the main view blended where the picture sets it (a blend
  written before the picture call was overwritten).
- Cuts (the step's own picture shown): a camera-mode change, a camera move over 20 units or 60 degrees, a change over 3
  units in its offset from the player's car. Pause: steps standing over 3 step lengths give the game's own pictures.
- Not used: NFS4's write-back of every changed page after each picture. The pool allocator (0x59eeb0) takes 0x1000-byte
  heap pages during a picture; the write-back broke its lists and gave a divide by zero at 0x59ef60 in 3 of 4 runs.
- Checked headless (CPU raster), scripted quick race with a pause and resume, 3.5 at 60 and 120: per
  100 steps 87-95 (60) and 77-80 (120) blended, no car record left changed after a picture, the pause menu drawn and
  blending restarted after it.

## Not verified

- Saved profiles loaded back in a later start; the advanced graphics settings; windowed GPU pacing (Original only was
  measured in a window: about 60 pictures a second, 22 % late, at load 21-49); a whole career.
- 60/120: not seen on a 60/120 Hz screen (GPU path), not compared with Original at equal steps (the gate ran at
  Original), split screen and camera modes beyond one cut per race start not checked; a test feature, off by default.
- Creating a player in a copy of an installed folder ends in an error (cause not found; continuing its players works).
