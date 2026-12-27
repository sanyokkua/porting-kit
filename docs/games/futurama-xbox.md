# Futurama (Xbox)

| | |
|---|---|
| Platform | Xbox, see [Xbox notes](../platforms/xbox.md) |
| Engine | NetImmerse 4.2.1.0 with the developer's extensions: [netimmerse-futurama](../engines/netimmerse-futurama.md) |
| Developer / publisher | Unique Development Studios / Vivendi Universal Games, 2003 |
| Region / edition | USA (NTSC), title id `0x56550008` |
| Built on | the kit's shared Xbox code since v0.1.1. v0.1.0: the [HP1 Xbox](hp1-sorcerers-stone-xbox.md) tree plus later shared packages; the inherited unlicensed engine code written again |
| Public repo | github.com/sanyokkua/futurama-xbox-port |
| Latest release | v0.1.2, 2026-12-27 (picture and sound settings, experimental HDR). Before: v0.1.1, 2026-12-24 (the shared code of the kit). v0.1.0, 2026-12-23 (first release) |

**Status 2026-12-23:** installs from a DMG and plays. Played that day for about 10 minutes: level 1
finished, level 2 started, saved between levels; 59.9 fps on average, clean quit. Two minor faults on wide
screens were fixed after it (see Problems); the final build was then played in the Sewers with no issues.
Levels after the Sewers have not been played.

Public leads: a decompilation of this game (CC0). Each fact used was checked in our own copy; no code was taken.

## Disc and executable facts

- XDVDFS, 53 files: `default.xbe`, five data packs `FutNTSC00..04.img` (921 MB), `SysNTSC.img`, `SaveGameIcons/`,
  `video/*.xmv` (43 movies, 349 MB). No title update.
- `default.xbe`: 2,973,696 B, base `0x10000`, entry `0x0F856D`. All seven XDK libraries are **1.0.5233**.
- One executable serves NTSC and PAL: it picks the data files by which exist, and the step rate with them.
- Disc check: SHA-1 digests of the XBE's sections (the `.text` is media-patched on disc). The installer copies all
  top-level names.
- One game thread; sound, movies and D3D run on DPCs, timers or that thread. XAPI fibers are used by the sound streamer.
- Saves (`U:\`): progress `Futurama.dat`, `Options.dat`, `Unlock.dat`, 4,096 B each. The game saves only from the screen
  at the end of a level.

## Recompile

- 35,580 functions (lift of 2026-12-22). Build time was not measured on its own.
- Needed: seeds for functions named only by data or by a `mov` immediate; one forced seed inside bytes read as data;
  switch tables longer than 256 slots (a script opcode switch has 391); data-table aliases that end at their own body
  (about 10,000 static initialisers in one gap otherwise made 2.4 GB of bodies); XAPI fibers on their own C stacks.
- **First boot without frames:** the GPU interrupt routine, its DPC and a D3D initialiser are named only inside the D3D section, which the
  lifter does not read for addresses: `irq 3 -> ISR not connected`, GPU trap `still pending`. Seeds
  ([Xbox page, section 3](../platforms/xbox.md#3-missing-and-broken-functions-seeds-and-stubs-the-most-common-bug-class)).
- XDK 5233 matches 5028 (Chamber of Secrets) in every hooked library function after address masking.

## Clock, step lock and random state

- The game steps a fixed 1/60 s with catch-up (at most 6 steps of backlog, the rest dropped) and presents every vblank
  (interval 1) at 59.94 Hz. So no 60 fps tweak is needed; about one pass in 1,000 runs two steps, as on the console.
- All game time comes from one engine timer over `QueryPerformanceCounter` (rdtsc, 733,333,333 Hz). The step lock gives
  that timer a virtual counter, one NTSC vblank per Swap. Movie library and D3D statistics keep real time.
- Random numbers: only the CRT `rand`/`srand`, one `srand` call, seeded from the timer in the front-end loader (after
  the logos, before the intro). About 99 % of the draws in play are particle respawns, five draws each, so the draw count
  follows how many steps each pass ran.
- Proof runs also move the APU with the presents, settle DirectSound's interrupt work at each present, never let timers
  follow real time after a stall, and give a polled stopping voice APU time.
- Proof recording: 12,555 steps from the level origin (menus, New Game, the first movie, level 1-1).
- **Not all state is seeded by the game.** A scene node's culled-frame counter (+0xB2) has no initialiser we found; in
  traced runs leftover memory decided whether a pickup's flare was made (5 random draws). Open (below).

## Movies and cutscenes

- Movies are XMV files decoded by the XDK library into a texture on a screen polygon (no video overlay).
- The library keeps two clocks: each sound packet sets the movie's delay from real time, while pictures are due by
  D3D's vblank count (`GetDisplayFieldStatus`). A movie starts only on a field other than the odd one.
- Both faults this caused are under Problems. The fix for the count is a game hook at `0x2352F0`.
- A or Start ends logo movies and the intro. It ends a cut through the game's own skip gate after the first 2.5 s,
  **except the two opening movies** of level 1-1 (179 s and 99 s) on their first view since power-on. That view count is
  not saved.
- Row **Skip Cutscenes** (off by default) lifts only that first-view rule, once the movie's decoder has run 150 steps. Counting from the cut or from
  the "playing" flag is wrong: both begin before the loading screen, and the press that chose New Game would have ended the movie 7 steps in.
  The press and the end stay the game's own. The progress save and `Unlock.dat` were byte-identical after a skipped and
  a watched movie, for both movies (throwaway build that ends the level early), and both saves loaded.
- Row **Skip Logos** (off by default) stops fox, vug, uds and the intro through the game's own stop call. The legal
  screen (6 s) and the splash minimum (1.5 s) stay, as on the console.

## Picture and HUD

- Base: 640×480 D24S8, 4:3. The game has no widescreen mode.
- **4:3** is the default. **16:9** and **Screen** are experimental: Hor+ only in what the renderer is told; the camera
  object keeps its 4:3 frustum, because the game reads the result of its cull (actors out of view are animated less,
  a pickup's flare is dropped after 10 culled frames). What only the wide view shows is drawn in a second pass whose
  scene changes are put back.
- Limits by design at the wide sides: a character keeps its last pose, its light colour is not updated, outlines are not
  drawn there, and a pickup loses its glow after 10 views outside the 4:3 picture.
- At 4:3 every picture hook only calls the lifted function.
- HUD: NIF widgets with their own cameras and 640×480-unit view rectangles. At wide shapes each element goes, 4:3 in
  proportion, to the edge it is nearest; menus, movies, loading and text stay 4:3 in the middle. Outlines built on the
  CPU are squeezed to follow the wide projection; full-screen fades and bars stay full width.

## Hooks and addresses

| What | Address | Status (2026-12-23) |
|---|---|---|
| XDK: fence, vblank, PGRAPH, DAC palette | `0x239090`, `0x23BA20`, `0x23C030`, `0x237692` | in use |
| XDK: DSP post, AC'97 reset, `memmove` | `0x24A192`, `0x25070F`, `0x167EB0` | in use |
| XAPI SwitchToFiber / DeleteFiber | `0x1709DF` / `0x1709CC` | in use; fixed a boot crash |
| `QueryPerformanceCounter` (timer return `0xD2C62`) | `0x0F64AB` | step lock; replays identical |
| D3D Swap (present `0x1464FF`) | `0x241060` | the lock's frame |
| GetDisplayFieldStatus | `0x2352F0` | movie count and field; verified |
| Step loop's first call (return `0xA2E52`) | `0x0A32A0` | step log, Skip Logos, Exit Game |
| World step | `0x02AAB0` | counted for logs |
| XInputGetState (return `0x9C47B`) | `0x28CF5E` | record / replay |
| "Is button held" (return `0x2AD0D` opens the pause menu) | `0x09B960` | menu pause; live runs done |
| `srand` / `rand` | `0x16694F` / `0x16695C` | seed and draw log |
| Cut skip gate | `0x0D31B0` | Skip Cutscenes |
| DirectSound voice poll | `0x24CA2A` | proof runs; no 0.5 s stalls |
| Camera click, set camera, screen polygon | `0x100CE0`, `0x146A70`, `0x14B680` | wide shapes only |
| Cull test, HUD loop, actor animation | `0x101AC0`, `0x0E5900`, `0x039890` | wide shapes only |

## Problems found and fixes

| Symptom | Cause | Fix |
|---|---|---|
| Crash in DirectSound soon after boot | the game switches XAPI fibers; lifted frames stay on one C stack | each guest fiber on its own C stack |
| Black frames, ICALL misses | a 391-slot script switch cut at 256 by the lifter | read the table up to its range check |
| Crash about 5 min into level 1-1 | the APU raised the front-end trap interrupt again on the ISR's own acknowledge; the ISR freed voice 0 twice | raise it once per trap (shared, unit test); 2 of 3 long runs crashed before, 0 of 3 after. Log lines hid it, an event ring in memory found it |
| Game at 3x speed under the step lock | a game without a frame site counted every timer read as a frame | site 0 means none (shared) |
| Black, silent screen after New Game | the lifter left out `in al, dx` (TV encoder port `0x80C0`); the field stayed odd, so the movie never started. Unforced runs 8 of 8 black | lift the instruction; bit 5 of the port from the vblank count. 6 of 6 play. At a steady 30 fps every read could fall on an odd vblank, so an even one between two reads counts too (by reading, not seen) |
| Movie in slow motion with broken sound after a slowdown, never recovering | the host drops late vblanks, the console never does; pictures fell behind the sound's real-time clock for good | the decoder's count is real time at 59.94 Hz, the field turns with it (game hook). 15 s at 50-55 fps: 32 sound gaps (43 s) before, one of 0.07 s after |
| Replays stalled 0.5 s per voice stop (65 times) | the APU advanced only at presents, the game polled for the stop | proof runs give a polled voice APU time: longest wait 507 to 1.9 ms |
| Installed app fell to 35-47 fps when its window could not be seen | macOS App Nap | activity held while the game runs; scripted runs pass `-NSAppSleepDisabled YES` |
| Exit Game waited 11.8 s on the end-of-level screen | that screen was taken for the dialog manager | only the two saving screens or a file open for writing hold the exit; 18 ms |
| Wide screens: sides beside 4:3 movies blink between the old 3D scene and black | the game clears nothing under a full-screen page, so the sides kept older frames | the first page of a frame clears both side strips black; the right strip starts 2/640 early, because the game cuts the page's left edge and width to whole pixels. 522 blinking frames before, 0 after (first 100 s, 16:9 and Screen) |
| Wide screens: the tool icon at the right stands outside its ring | the icon is held one level deeper than the HUD element's own pictures and was not moved with them | the HUD anchoring follows an element's sub-objects too (weapon element: `+0x58`, `+0x5C`, then `+8`). Seen inside the ring at 16:9 and Screen, and in play |
| Wide screens: the title's fade covered only the middle | the wrong field of a screen polygon was read (texture `+0x14`, colours `+0x18`) | read `+0x14` |
| The installer's Remove deleted the app under a running game | Remove did not check for a running game | shared installer fix (2026-12-23), see [release and installer](../release-and-installer.md) |

Not a bug: no black outlines on characters in play, only thin broken lines on the HUD head. A real-console video, 2003
press shots and xemu at native resolution show the same.

## Settings overlay rows shipped

| Page | Rows (default in bold) | Proof state |
|---|---|---|
| Graphics | Display mode Window / **Full Screen**; Resolution Scale 1x-8x (**best for display**); Picture **4:3** / 16:9 / Screen; Show FPS, Corner, Size; Anti-Aliasing **On**; Anisotropic up to **16x**; Gamma **Original** / Modern / Warm | replays identical; Picture live change and later levels unchecked |
| Sound | Master Volume to **100 %** | 50 % measured -6.0 dB from the start; live level not measured |
| Controls | Vibration **On**; Keyboard as Controller Off / **Without a controller** / Always | no pad with motors used; keys not tried by a person |
| Tweaks | Skip Logos **Off**; Skip Cutscenes **Off** | see Movies and cutscenes |
| Other | Folders, About, Reset, Exit Game | |

- Opening the menu in play also opens the game's own pause menu; in a movie or cut it waits until play goes on. The level step asks "is Start
  held" twice, and only the second question (the one that opens the pause) is answered yes, once per opening. No pad state changes.
  Never in seeded runs.
- Not offered: Faster saves (the save screen's 3.0 s minimum includes the write), Detail Distance (a different LOD
  child changes which nodes the game counts as seen), LFE/centre (no sound is routed there), Reverb (the game's own),
  Bloom (the game draws all with depth test, so the shared effect never starts), ambient occlusion, 60 fps (not needed).

## Resolution Scale

Base: 640×480 (4:3), from the executable's device setup; 16:9 draws 853×480 at 1x.

| Scale | 4:3 | 16:9 |
|---|---|---|
| 1x | 640×480 | 853×480 |
| 2x | 1280×960 | 1707×960 |
| 3x | 1920×1440 | 2560×1440 |
| 4x | 2560×1920 | 3413×1920 |
| 5x | 3200×2400 | 4267×2400 |
| 8x | 5120×3840 | 6827×3840 |

Cost, 2026-12-22, M1 Pro, 2560×1440 window, level 1-1 (about 22 s per run), pictures drawn 16:9, passed = p99 at most
17.5 ms and the slowest 60 flips at 57 fps or more:

| Step | 1x | 2x | 3x | 4x | 5x | 8x |
|---|---|---|---|---|---|---|
| Runs passed | 1 of 1 | 1 of 2 | 1 of 1 | 1 of 2 | 1 of 1 | 1 of 1 |
| Peak memory MB | 280 | 309-313 | 323 | 372-377 | 430 | 654 |

The failures were single frames (217 ms at 2x, 187 of it compiling 17 shaders on the first run; 100 ms, cause unknown, at 4x). Repeat a failed
step, and pick the time window with one clock only: the step log's clock runs while the Mac sleeps, the frame file's does not. The cap is 8x,
**provisional**. 6x, 7x, the half steps, 4:3, other Macs and battery are not measured. The game starts at 5x on a
3456×2234 panel; best steps for other displays are not recorded.

## Installer

- The kit's installer app: probe (writes nothing), copy, translate, compile, build the app (icon from the game's title
  image), then Rebuild / Remove / Info on a later run. App `Futurama.app`, player folder `Futurama/`.
- First DMG install, 2026-12-22, one M1 Pro, compile limited to 3 jobs with other work running: 53 files, exit 0 after
  251 s, 1.5 GB at most, 1.2 GB afterwards. Not a speed measurement.
- A test checks the DMG for game code and data.
- Release DMG, 2026-12-23, M1 Pro: install 200 to 208 s, nearly all of it the translation. From that DMG: another Xbox
  game, a text file, an empty folder and a cut image refused with nothing written; Stop rolls back; Rebuild and a stopped
  Rebuild keep app, saves and settings; Rebuild and Remove refuse while the game runs (81 files unchanged); Remove keeps
  the saves, and with the box ticked leaves nothing of the game.
- The installer asked for 2.6 GB of free space but needed 1.5 GB: the space asked for must follow the measured peak.

## Verified

- Proof replays under load needed four rules: never follow real time after the origin, 1 s limits for the interrupt work, wake the timer thread at
  each present and wait for two of its passes, move the APU with the presents. Before, a 4.8 s load became 286 vblanks of game time. Load was
  made with `taskpolicy -b` and one busy process per core; under `taskpolicy -b` the 1 s limit was still missed twice.
- Seeded replays of the 12,555-step recording identical: unloaded, under CPU load, with a stall, at 1x-8x, at 16:9 and
  Screen (single runs for most rows), and at 4:3 and 16:9 with AddressSanitizer and UBSan (lifted code not
  instrumented): no memory error.
- Release build: unit tests 47/47, Python tests 301, lifter tests 863, installer tests 151, publish check, no game code in
  the DMG. Its code section equals the build whose 12,555-step replay is identical at 4:3 and Screen.
- Installed app: sessions of 65 and 30.5 minutes (scripted, level 1-1), 59.9 fps, 531-542 MB; `leaks` found none at
  46 s and 111 s.
- Save and load after skipped movies, Exit Game during a progress save (held about 1 s, files complete): scripted runs.
- Played with a controller: 2026-12-22 (13 minutes, level 1-1, small stutters, no picture faults) and 2026-12-23 (above).

## Open

- Levels after the Sewers: not played (the Subway was only started, from a test save). 16:9 and Screen outside the first level: unchecked.
- A long recording of real play (44,457 ticks) has replayed whole, but leaves it in some runs:
  - tick 16473 (and once 11271 in the short recording): the uninitialised counter above. Cause shown for 16473 only;
  - tick 15995 (perhaps 16425): not explained. It goes with a run-to-run difference in guest heap layout at boot in the
    shared runtime (two runtime threads race the game for heap blocks); the link is a count of runs, not a proven cause.
- Small stutters: first-use shaders, and one 100 ms frame of unknown cause.
- A long stop of the whole process during a movie: it comes back in step but plays some seconds fast.
- A save still running 10 s after Exit Game, with no file open just then, could be cut (a save normally takes 4 s).
- Exit Game during an options save, and with a slow disk: not tried live. Vibration and keys by hand: not tried.
