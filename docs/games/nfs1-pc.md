# The Need for Speed: Special Edition (PC, Windows, 1996)

Port: the Windows build `NFS_WIN.EXE`, translated to C, on the kit's x86 translator and Windows layer ([PC notes](../platforms/pc.md)). Version 0.2.0
(2026-12-27) draws with Metal; 0.1.x drew with Vulkan through MoltenVK. Repo:
[nfs-classics-pc-recompile](https://github.com/sanyokkua/nfs-classics-pc-recompile). Facts measured from 2026-12-06 on; addresses are for
`NFS_WIN.EXE` 1,069,056 B, SHA-1 `1f35bdd742c12a9ce725e98f6a82217f76ed017e` (the disc's) only. The PS1 game is another executable:
[nfs1-ps1.md](nfs1-ps1.md). NFS II SE PC shares the lifter and runtime: [nfs2-se-pc.md](nfs2-se-pc.md).

## Disc and builds

- DOS (`NFS_DOS.EXE`, DOS/4GW) and Windows (`NFS_WIN.EXE`, Watcom, PE32, 1996-06-17) builds of one code base; the port
  runs the Windows build (DirectDraw 2D only, 8-bit; the 3D is drawn by the game's own software renderer).
- Supported: the Windows build `NFS_WIN.EXE`. Copies without it (only a DOS `NFS.EXE`) are refused by the installer
  with a message.
- The game does not read the disc; its movies come from the path in `paths.dat`, and `title.tgv` must be there. `nfs.cfg`
  (`YESSOUND VIDEO ENGLISH NOREMOTE`) gates sound and movies.

## Hook points

| Address | What | Used for |
|---|---|---|
| `0x455e8a` | main loop: runs the due race steps, then one race frame | 60 fps layer |
| [0x4c5590] | race steps done (one per 3 ticks of the 100 Hz timer: 33.3/s) | step clock, race-timed test input |
| `0x44cc74` | draws one race frame (camera select 0x40586c, sky 0x43af80, world 0x44b510, then the 2D) | upscaling, 16:9, 60 fps |
| `0x43e244` | unpacks one track slice into a ring of 64; waits for ever for a slice without the tag `TRKD` | end of an open road |
| `0x4b7080` | camera records (id, x scale 16.16, x0, y0, w, h, offsets, clip) | scaled camera for the big 3D picture |
| `0x4a070c`, `0x48cc49` | affine textured span; row copy through a column table | native C (same bytes) |
| `0x487180`, `0x486950`, `0x4aa600` | textured quad fillers (opaque, colour 255 transparent, 254 darkens the destination through a 256-byte table) | native row lists; GPU rows |
| `0x4829b0`, `0x49f13c`, `0x496510`, `0x48c89a` | rectangle fill, destination-darkening rows, shape blit (trees, signs), byte rows | recorded for the GPU path |
| `0x41ee8c` | speedometer digits from the car's speed (+0x68) | a garbage speed gives an empty shape and the game's fatal error |
| `0x4640d0` | sound streams' service, once per step | skipped in blended pictures |
| `0x48c290` | timer-driven handler scheduler (table at 0x52ee60) | must not get stale values written (60 fps) |
| [0x203362d0] | the player's car object (x, y, z, angle at +0..+0xc; per-step drawn fields at +0x340..+0x370, fields one byte off their words) | simulation identity test, 60 fps |
| `gamedata\config\joystick.cfg`, `config.dat` words 0x5f36/38/3a | joystick calibration and the chosen control devices | gamepad from the first run |

## Findings

- **Race speed**: the game re-arms a one-shot multimedia timer inside its callback; counting the new delay from the late
  callback made races 11 % slow (29.7 steps/s). Count from the callback's due time.
- **Gamepad**: the game uses a joystick only with a calibration in `joystick.cfg` and only for the devices chosen in
  `config.dat`; the port writes both once per player folder (the values the game's own calibration screen stores).
- **Upscaling and 16:9**: the 3D is drawn at k x 640 x 480 into a big bitmap while the main camera is selected; the 2D
  stays 1x and is composed over it. Polygon fillers with 600/768-row edge tables draw taller pictures in bands; horizon
  tables move to bigger guest memory (lifter patches). 16:9 is Hor+ with the 4:3 focal.
- **60 / 120 fps** (experimental; Original is 33.3 steps and pictures a second, and nothing else moves between them). At 60 each step gets two
  pictures, at 120 four, one step late. Only whole poses are blended: the view object ([0x511fe0]: position, matrix, mirror matrix, heading) and every
  car (table 0x509e1c, count [0x509e14]). Before a picture both get the values they had before the step's own drawing, afterwards the true ones. No
  blending over a cut (another view, more than 6 units or 30 degrees in a step), and a picture must draw the same cars as the step's own. In 598
  pictures the car was never missing. An earlier version blended every word of memory that moved smoothly: 13 of 182 pictures had no car, digits
  vanished, the game hung ([lessons learned](../lessons-learned.md), 54 to 57). When the pictures do not fit into the step, 120 falls to 60 and 60 to
  the step's own picture. The race is the same: 760 of 760 steps equal at 60 and 120. Speed, full screen, 3x 16:10: Original 33.5 pictures a second;
  60 gives 66.9 (lowest 64.9), standing and driving. How evenly they reach the screen is not measured.
- **Race 3D on the GPU** (2026-12-08): there is no 3D API to hook, so every writer of the 3D pass (quad fillers, spans,
  row copies, fills, darkening rows, the shape blit drawn twice over 0 and 255 to learn which bytes it writes) is
  recorded as pixel rows in drawing order and drawn by a small GPU rasterizer of 8-bit rows (`runtime/host/rows_vk`)
  (now the kit's `rows.h`, on Metal) at the race size; the 1x 2D is found over a one-colour back buffer and laid over it. Same-frame shots (both paths
  drawn in one frame) are pixel-identical at 1x 16:9 to 4x, 4:3/16:9, chase and cockpit, 4 tracks. 60 fps now holds at
  1x-4x (5% low 57.9-59), 120 fps gives 98-100 at 4x; the CPU path stays as an overlay row. Default: GPU.
- **Fake byte-shifted field** (first version of the blending): the 60 fps second pass blended a "field" one byte off across two real
  aligned fields (speed and previous speed) when the first pass had left them out; the speedometer drew garbage and the
  game's fatal error routine waited forever for the held timer. Fix: no misaligned field over an aligned word that is
  smooth on its own.
- **Performance** (M1 Pro, CPU drawing): race picture 3.1 to 2.0 ms at 1x and 11 to 4.4 ms at 2x with the span and the row copy in native C (equal to
  the game's over 200,000 calls each) and a parallel HUD composite; the rest is the game's spin-wait between steps.
- **Settings audit**: every overlay row proven in a race on one deterministic frame (mean difference per row; repeat
  runs differ by 0.00); Volume/Mute by WAV capture.
- **`simdata` is read-only,** as on the CD (`game_cd_dirs`). Keep it so: when the game can write there at a race's start, the car drives differently.
  It happens as soon as the save folder has a `simdata` subfolder, because writes go there.
- **Sky missing in the big picture:** four limits made for 640 pixels, found with a marker colour under the picture (33,000 to 64,000 undrawn pixels
  at 4x, now 0). (1) A sky quad is dropped when a corner is beyond +-1,280: the 14 literals are +-8,192 now. (2) It is dropped when it lies right of
  the screen's edge ([0x512024], 640): set to the big width while the sky draws. (3) The triangle fillers (0x484ee8, 0x4859f8, 0x4a9b08) keep texel
  offsets in a table of 1,556 words (0x52d3a8) and drop a triangle 1,536 pixels wide or more, as the outer sky quads are at 4x: a larger table
  elsewhere. (4) The sky is a ring of 16 panels (0x43b298) of which 7 are drawn, enough for 4:3: one more in a wide picture.
- **Long view distance** (a row; Original stays the default): 28 slices of the track become 44. The distance alone draws old slices as giant strips
  over the sky: the arrays of vertices and scenery moved and grew (180 to 440 things), and the window of unpacked track grew from 30 to 46. The car's
  record is the same. 60 fps at 4x 16:9: median 59, slowest 5 % at 55 (Original 59 and 53.9).
- **Stop at the finish** (0.2.0, fixed in 0.2.1 on 2026-12-30): an open road's file ends 45 slices behind the finish line (count: word at [0x5041fc] + 6),
  so the window of 46 asked for a slice that is not there and the game's loader waited for ever. It happened in City, Coastal and Alpine with both view
  distances. Slices past the end are now neither loaded nor drawn.
- **16:9 cockpit**: the cockpit's 640-wide 2D is mapped to the wide screen with only its outer 48 columns stretched;
  the HUD rows and the chase view stay 4:3. Drawing the 3D under the dash instead showed the game's ground fill in the
  corners.
- **Wide picture, more fixes** (2026-12-09): (1) the start lights replace the HUD bar (5 boxes 120 px
  wide, 10 apart, rows 1-28); a per-column bar layout must detect them per frame and lay them out as 5 equal boxes.
  (2) Steering wheel rims differ per car: the Diablo's reaches x 520 and the Viper's x 510, under the translucent map
  (x 518-633, rows 304-445), so no cockpit column left of the map may move; only x 634-639 stretch in those rows.
  (3) 0x44a450 drops a scenery quad when any corner's screen x is outside -0x800..0x800 (1x units, x from the left
  edge); a k x picture needs the limits times k (and the wider right margin), or scenery right of 1x x 512 vanishes at
  4x. (4) Orange streaks over the sky for about 20 frames after a cockpit-to-bumper switch (4x 16:10, GPU) were seen
  once and not reproduced by scripted switches.
- **Menu keys**: a menu acts on the key down and the next screen reads held keys when it opens. Screens load in milliseconds, so a 100 ms press acted
  twice (Car Showcase opened from the name box). Enter and Esc (and pad A, B, Start, mapped to them) reach the game as a tap. In a race the keys are
  read once a picture, and a tap of 30 ms could end before that: the tap now stays down until the race (0x4557f4) or a menu (0x464bd0) has read it,
  1.5 s at most. The game itself takes no Esc for 180 ticks after a race goes on.
- **Frame rate by scale** (version 0.1.x, M1 Pro): 60 fps held at 1x to 4x with the GPU drawing, 120 fps gave 118 at 2x 16:9 and 98-100 at 4x. With
  the CPU drawing 3x and 4x stay at 33.
- **Game options**: only 640 x 480 and 320 x 200; Race resolution stays an overlay row, used only at 640 x 480, so
  nothing scales twice.

## Not verified

How even the pictures are at 60 and 120; split screen and network modes; every track and car; macOS older than 27. Seen once and not reproduced:
orange streaks over the sky for about 20 pictures after a camera change (4x 16:10).
