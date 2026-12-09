# The Need for Speed: Special Edition (PC, Windows, 1996)

Port: the Windows build `NFS_WIN.EXE` by static recompilation with an own x86-to-C lifter (Capstone decoding, Python) and an
own Win32 runtime (DirectDraw, DirectSound, WinMM, joystick) on SDL3, Vulkan/MoltenVK presenter with the kit's post
effects and overlay. Repo: [nfs-classics-pc-recompile](https://github.com/sanyokkua/nfs-classics-pc-recompile) (branch spike/x86-lifter, not published). Facts measured 2026-12-06/07;
addresses are for `NFS_WIN.EXE` 1,069,056 B, SHA-1 `1f35bdd742c12a9ce725e98f6a82217f76ed017e` (the disc's) only. The PS1
game is another executable: [nfs1-ps1.md](nfs1-ps1.md). NFS II SE PC shares the lifter and runtime: [nfs2-se-pc.md](nfs2-se-pc.md).

## Disc and builds

- DOS (`NFS_DOS.EXE`, DOS/4GW) and Windows (`NFS_WIN.EXE`, Watcom, PE32, 1996-06-17) builds of one code base; the port
  runs the Windows build (DirectDraw 2D only, 8-bit; the 3D is drawn by the game's own software renderer).
- Supported: the Windows build `NFS_WIN.EXE`. Copies without it (only a DOS `NFS.EXE`) are refused by the installer
  with a message.
- The game does not read the disc: it checks that the movie path's drive (from `paths.dat`) is a CD drive and that
  `title.tgv` exists. `nfs.cfg` (`YESSOUND VIDEO ENGLISH NOREMOTE`) gates sound and movies.

## Hook points

| Address | What | Used for |
|---|---|---|
| `0x455e8a` | main loop: runs the due race steps, then one race frame | 60 fps layer |
| [0x4c5590] | race steps done (one per 3 ticks of the 100 Hz timer: 33.3/s) | step clock, race-timed test input |
| `0x44cc74` | draws one race frame (camera select 0x40586c, sky 0x43af80, world 0x44b510, then the 2D) | upscaling, 16:9, 60 fps |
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
- **60 / 120 fps**: pictures blended between the last two steps from words found in memory (no knowledge of the game's
  structures), with drawn-field restore, misaligned fields, a kept low byte, words changed by other threads left alone
  and thread stacks excluded, no other guest thread during a blended picture ([lessons-learned 54-57](../lessons-learned.md)).
  The car's position is identical in every mode (every 100 steps); a hash of the whole car record still differs in
  two small picture-side counts and one 16:9 word (unproven which code writes them). 1x: 1.8 / 3.6 pictures a step; 2x 16:9: 1.8; 3x/4x stay at 33 fps (two blended pictures
  do not fit in a step).
- **Race 3D on the GPU** (2026-12-08): there is no 3D API to hook, so every writer of the 3D pass (quad fillers, spans,
  row copies, fills, darkening rows, the shape blit drawn twice over 0 and 255 to learn which bytes it writes) is
  recorded as pixel rows in drawing order and drawn by a small GPU rasterizer of 8-bit rows (`runtime/host/rows_vk`)
  at the race size; the 1x 2D is found over a one-colour back buffer and laid over it. Same-frame shots (both paths
  drawn in one frame) are pixel-identical at 1x 16:9 to 4x, 4:3/16:9, chase and cockpit, 4 tracks. 60 fps now holds at
  1x-4x (5% low 57.9-59), 120 fps gives 98-100 at 4x; the CPU path stays as an overlay row. Default: GPU.
- **Fake byte-shifted field** (2026-12-08): the 60 fps second pass blended a "field" one byte off across two real
  aligned fields (speed and previous speed) when the first pass had left them out; the speedometer drew garbage and the
  game's fatal error routine waited forever for the held timer. Fix: no misaligned field over an aligned word that is
  smooth on its own.
- **Performance** (M1 Pro): race picture 2.0 ms at 1x, 4.4 ms at 2x after the native span and row copy and a parallel
  HUD composite; the rest is the game's spin-wait between steps.
- **Settings audit**: every overlay row proven in a race on one deterministic frame (mean difference per row; repeat
  runs differ by 0.00); Volume/Mute by WAV capture.
- **Copy-protection trap**: at each race start the game creates `simdata\carspecs\By_R&T` for writing; if that succeeds
  it zeroes field +0x3c of the player's car spec and the car barely moves. On the CD the folder is read-only. A runtime
  that redirects writes into a save folder must make the CD's folders fail writes (`game_cd_dirs`), or the trap fires
  as soon as the save folder gets the subfolder (found 2026-12-07 after a runtime change made copy-on-write create it).
- **Sky culled in the big picture** (2026-12-08): the horizon sky is drawn as quads that the game drops when a corner is
  beyond +-1280 px or the quad is wholly right of the screen's right-edge global (640). In a 2-4x or 16:9 picture the
  right part of the sky stayed black or stale. Fix: raise the 14 literal limits (lifter patches) and set the right-edge
  global to the big width while the sky draws. Left: at 4x 16:9 the outer top sky corners stay black (cause not found).
- **16:9 cockpit**: the cockpit's 640-wide 2D is mapped to the wide screen with only its outer 48 columns stretched;
  the HUD rows and the chase view stay 4:3. Drawing the 3D under the dash instead showed the game's ground fill in the
  corners.
- **Widescreen play-test fixes** (2026-12-09, unreleased): (1) the start lights replace the HUD bar (5 boxes 120 px
  wide, 10 apart, rows 1-28); a per-column bar layout must detect them per frame and lay them out as 5 equal boxes.
  (2) Steering wheel rims differ per car: the Diablo's reaches x 520 and the Viper's x 510, under the translucent map
  (x 518-633, rows 304-445), so no cockpit column left of the map may move; only x 634-639 stretch in those rows.
  (3) 0x44a450 drops a scenery quad when any corner's screen x is outside -0x800..0x800 (1x units, x from the left
  edge); a k x picture needs the limits times k (and the wider right margin), or scenery right of 1x x 512 vanishes at
  4x. (4) Orange streaks over the sky for about 20 frames after a cockpit-to-bumper switch (4x 16:10, GPU) were seen
  once and not reproduced by scripted switches.
- **Menu keys**: a menu acts on the key down and the next screen reads held keys when it opens. Screens load in
  milliseconds, so a 100 ms press acted twice (Car Showcase opened from the name box). Enter and Esc (and pad A, B,
  Start, mapped to them) reach the game as 30 ms taps.
- **Frame rate by scale** (headless, M1 Pro): 60 fps at 1x 4:3 and 16:9, 56-59 at 2x, 33 at 3x and 4x; 120 fps 111-115
  at 1x. With the GPU path (windowed): 60 at 1x-4x, 120 fps 118 at 2x 16:9 and 98-100 at 4x. Overlay defaults are all off; the race starts at 1x, 4:3, Original 33 fps.
- **Game options**: only 640 x 480 and 320 x 200; Race resolution stays an overlay row, used only at 640 x 480, so
  nothing scales twice.

## Not verified

Play by a person at 60/120 fps; windowed fps while recording the screen; the 4x 16:9 sky corners; split screen and network modes; every track and car; a physical gamepad by hand (virtual
pad only); macOS older than 27; Gatekeeper with a downloaded DMG.
