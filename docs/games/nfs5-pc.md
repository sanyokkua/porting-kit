# Need for Speed: Porsche Unleashed (PC, Windows, 2000)

Port: the 3Dfx path (EA's THRASH renderer `voodoo2z.dll` over Glide 3) by static recompilation with the own x86-to-C
lifter and Win32 runtime of the NFS SE-High Stakes PC ports, Glide drawn on the GPU (Vulkan) or the CPU (headless).
Repo: [nfs-classics-pc-recompile](https://github.com/sanyokkua/nfs-classics-pc-recompile) (merged 2026-12-09 into the integration branch, not published). Facts measured 2026-12-09 on the USA PC
CD-ROM and an installed game with EA's 3.5 patch. Draft: not reviewed. The PS1 game is another program:
[nfs5-ps1.md](nfs5-ps1.md).

## Builds

- **Supported (decision 2026-12-09):** executables without copy protection: EA's 3.5 `Porsche.exe`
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
  the game's timer thread (64 Hz multimedia timer). The step counter 0x606ac4 changes about 64 times a second in a race
  (measured 2026-12-09 by logging it with every picture; an earlier note said 32); the frame loop redraws the same step
  until the next.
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

Removed from the port in 0.2.0 (2026-12-27): the game redraws the race between two steps as often as it can, so the picture rate at
Original is not capped. The method below is kept as a record; 0.1.x used it.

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

## Sound, input and pacing (2026-12-09, play-test)

- Sound: the game's own mixer thread (0x58f880) streams into one looping DirectSound buffer (51200 bytes, 32 kHz
  stereo 16-bit, 400 ms), woken by one-shot `timeSetEvent` (6-9 ms, callback 0x564eb0) and events. Each wake writes
  1280-byte blocks up to about 20 ms past the write cursor. A host that mixes in 1024-frame (23 ms) pulls with the
  write cursor 10 ms ahead plays past what was written: the 400 ms old lap is heard again (echo, repeating pieces).
  Fixed by 256-frame device periods and a write cursor one period plus 15 ms ahead: in races the game's writes then
  stay 16-28 ms ahead of the play cursor and no stale frame is played. The sound thread itself stops 40-60 ms at loads.
- Race start crash at screen size 1600 x 1200: the Glide LFB emulation's 2048 x 1024-byte buffer was too small
  (3200 bytes x 1200 rows); sized for the mode now. The screen-size list holds 1280 x 1024 and 1600 x 1200; there the
  HUD and loading screen are drawn at native pixels.
- After "continue" at the start, about 3 s without a picture: the game's CPU benchmark (0x5560b0 counts `idiv` loops
  over 5 timer intervals); the original does the same.
- Input: camera key (C) to the first picture with the new camera 24-27 ms on average (8-41), to the screen 30-33 ms
  (10-49), the same before and after the sound fix (probe on the camera mode word, 14 presses each). The reported
  input delay was most likely the echo (400 ms old sound replayed); not proven. The registry key "PerfStats\StatData" is opened about 50 times a second
  in a race (harmless).
- Pacing (Original, 120 Hz screen): about 61 of 64 steps a second reach the screen, 16-17 ms apart (sd 6-7 ms), 3-11
  steps every 2 s never shown, gaps of 40-53 ms a few times a minute; the game draws about 100 pictures a second. Not
  fixed: the beat between steps, pictures and refreshes.

## Sound fill loop and gamepad (2026-12-10, second play-test)

- The mixer thread (0x58f880) loops: EnterCriticalSection 0x6b1800, fill 0x58f8f0, Leave, `Sleep(byte 0x6b48e1)`. The
  fill calls `GetCurrentPosition(buf, NULL, &write)` (write cursor only) and fills from its last end (0x6ad78c) to
  write + dword 0x6ad790. Modes: 32 kHz, 51200-byte ring, sleep 8 ms, 0x280 bytes (5 ms) past write; while the front
  end loads, 16 kHz, 25600-byte ring, sleep 50 ms, 0x140 bytes (5 ms) past write. Dword 0x6aeff4 counts fills that
  saw the same write cursor.
- With a 21 ms write lead the 16 kHz mode fell behind at every fill and the ring's 400 ms old sound looped (the last
  menu clicks). Fixed by a write lead of device period + 15 ms + the game's own sleep (read from 0x6b48e1).
- Controls: the menus take only the mouse (window messages). In Options > Controllers, default controller Gamepad
  does nothing by itself; "reset defaults" then binds every control to the joystick. A new player has the keyboard.
  The game reads the joystick in a race only when its controls are bound to it.
- The controls live in the player's save (`<slot><name>.sav`), written when the game quits. An input variable's binding
  (+0x14): kind 3 a key, kind 1 a joystick (device, axis, direction). "reset defaults" is 0x511f50 ->
  0x51d1d0(device); 0x51f050 counts the listed devices, 0x51f080 says joystick. The variables are not there during the
  save's load (0x4de9b0): act on the next menu frame. The port switches each player to the pad and notes the player
  in its own file as pending until the game's save routine (0x4deda0, cdecl: the player's name "KKK", while the load
  gets the save name "1KKK") has written it (2026-12-10).
- Sound restarts: the game releases its DirectSound object and creates a new one (32 kHz, 16 kHz, 32 kHz) without
  releasing its looping buffer; Windows ends that buffer with the object. A runtime that keeps it playing repeats its
  last 400 ms (heard as the menu click, race-load and pause loops, 2026-12-10).
- The mixer chain: fill 0x58f8f0 -> 0x58fbc0 (update callback [0x6b49ac]) -> 0x598940 -> voice mixer 0x598760 (voices
  at [0x6b17d0], stride 0x50, active state 2), post-mix hooks 0x598a90 (reverb send) and 0x598ae0 (reverb: 4 allpass
  stages of 0x59bd20, hand-written x87; runs 2000 calls after its last input), then per-channel output 0x59a350.
- Intro movies (EA MAD, 15 pictures a second: frame time 0x42aaab/65536 ms) write each picture into the front buffer
  as two `grLfbLock` writes (even rows, then odd rows), each followed by a read lock, and never swap. The movie loop and
  the sound thread share critical section 0x6b1800.
- The race's pause menu is a pointer menu; the race step counter 0x606ac4 stops while paused (2026-12-10).

## Not verified

- Saved profiles loaded back in a later start; the advanced graphics settings; windowed GPU pacing (Original only was
  measured in a window: about 60 pictures a second, 22 % late, at load 21-49); a whole career.
- 60/120: not seen on a 60/120 Hz screen (GPU path), not compared with Original at equal steps (the gate ran at
  Original), split screen and camera modes beyond one cut per race start not checked; a test feature, off by default.
- Creating a player in a copy of an installed folder ends in an error (cause not found; continuing its players works).
