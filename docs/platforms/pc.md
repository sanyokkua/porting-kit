# Windows PC games (1996 to 2000, 32-bit x86)

A game of that time is one or a few PE32 executables that call Win32, DirectDraw, DirectSound, WinMM or DirectInput, and often 3Dfx Glide.
The port turns the player's executable into C and gives it a small Windows of its own. No emulator, no Wine, no Windows.

Games ported this way: The Need for Speed [SE](../games/nfs1-pc.md), [II SE](../games/nfs2-se-pc.md), [III Hot Pursuit](../games/nfs3-pc.md),
[High Stakes](../games/nfs4-pc.md), [Porsche Unleashed](../games/nfs5-pc.md); version 0.2.0 draws with Metal and uses the layer below.

**Look first at:** [Frame rate](#frame-rate) (before you add a 60 or 120 setting), [Make it fast](#make-it-fast),
[Picture faults and their causes](#picture-faults-and-their-causes). All numbers on this page are from an Apple M1 Pro.

**A new port, in this order:**

1. Choose one build of the game's program, know it by its SHA-1, translate it ([Lifting x86](#lifting-x86)).
2. Give it what its setup wrote, its save folder and its CD's read-only folders ([Windows calls](#windows-calls-files-and-saves)).
3. Reach menu and race with scripted keys; then window, [sound](#sound), [settings and pad](#settings-and-controls).
4. Make a race that repeats itself and logs the car ([Tests](#tests)). Every later change is checked with it.
5. Measure the two rates of [Frame rate](#frame-rate); look at the graphics settings of a [new player](#details-that-follow-the-processor).
6. [Wide screen and larger pictures](#wide-screen-and-larger-pictures), then the list of drawing settings ([The picture](#the-picture)) and speed.

## The layer `shared/pc/`

| Part | What it does |
|---|---|
| `tools/recomp/pe.py`, `le.py` | read PE32 and LE (DOS/4GW) executables |
| `tools/recomp/x86scan.py`, `x86lift.py` | find the functions, translate them to C. `--hooks <file>`: functions a port replaces (the original stays callable as `orig_f_<address>`) and constants it changes; A hook that returns without calling the original must take the return address off the stack itself (`c->r[ESP] += 4`), else the caller gets wrong registers and the fault shows much later. `--base`, `--table`: a DLL as a module of its own |
| `engine/pc/x86/` | registers, flat 32-bit memory, flags, x87 in double precision, guest threads under one lock |
| `engine/pc/win32/` | the Windows calls: files, registry, threads, timers, messages, DirectDraw, DirectSound, WinMM, DirectInput; `main.c` loads the executable |
| `engine/pc/glide/` | Glide 2.x and 3.x: display lists, drawn with Metal (`glide_metal.mm`) or, without a window, on the CPU (`glide_raster.c`) |
| `engine/pc/host/` | the Mac: SDL3 window, input and sound, the picture and its effects on Metal, the settings every port has, the player's folder |

A port gives (`engine/pc/game.h`): `game_title`, `game_exe`, `game_folder` and `game_setup()`, which adds its rows (`host_add_row`), names its
pad controls (`host_controls`), writes what the original installer wrote, and sets its joystick profile (`win32_joy_profile`).

Build: `set(PC_PREFIX ...)`, `include(engine/pc/pc.cmake)`, `pc_game(<target> <lifted code> <sources>)`. The prefix starts every environment
variable and every settings key.

## Threads

- The process's main thread runs SDL, the settings overlay and Metal. The game has a thread of 8 MB stack at the user-interactive class. Its
  own threads are real threads, but only one runs guest code at a time (the guest lock): these games were written for one processor.
- Frames are handed over under a lock; each refresh shows the newest one. One refresh is on the GPU at a time.
- **The guest lock changes hands after 1 ms at the earliest,** and a wait does not hold it. Handing it over at every loop made the sound and the game
  thread fight for it.
- **Callbacks of timers and of `waveOut` run to their end.** On Windows 9x they ran at interrupt time, and the games' mixers use no locks. Do not hand
  the lock over inside them (`x86_atomic_depth`).
- **`TerminateThread` must end the thread.** NFS SE calls it 17 times in a session; when it did nothing, old loader and sound threads ran on. Mark the
  thread: it leaves at the next point where it holds the lock; wake it if it waits.

## Lifting x86

What the lifter must know, each found by a game that stopped or went wrong:

- **Jump tables.** Watcom: `jmp cs:[ebx+table]` with an index that is already multiplied, and tables whose first entries are zero (they start at index
  2); take them from the relocation table. MSVC 6 (its `memcpy`): `jmp [ecx*4 + table - 4]` with index 1 to 3, and `jmp [ecx*4 + end]` with ecx from
  -4 to -1.
- **A section without file data stays zero.** `.bss` can have a raw size and raw offset 0: a loader that copies "its data" puts the file's header
  there. One game then searched a list for ever.
- **Two modules with the same base.** A DLL whose preferred address is the program's is lifted at another base with its relocations applied, and its
  entry point must be called.
- **"Has CPUID" tests.** A program flips bit 21 of EFLAGS and reads it back. The lifted flags drop that bit, so the game takes the processor for an
  old one and picks its lowest details ([below](#details-that-follow-the-processor)).
- Functions reached only through tables inside code, and other traps of the disassembler: [lessons learned](../lessons-learned.md),
  [pitfalls](../pitfalls.md).

## Windows calls, files and saves

- **A wait on an invalid handle fails at once,** as in Windows. A wait on handle 0 that never ended stopped a game right after DirectDraw was made.
- **Every file call sees two layers:** the player's save folder over the game's own. `FindFirstFileA` lists both, or saved players are missing from
  the game's list. `CreateDirectoryA` accepts a backslash at the end. Folders that were read-only on the CD stay read-only (`game_cd_dirs`): a game
  can behave differently when it may write there.
- **What the game's setup wrote must be there:** registry values, `install.win`, the program's own version resource. Without them: "files are
  corrupted", "Invalid argument" or a silent end. The port's `game_setup()` writes them.
- A copied installed folder lacks what the game read from its CD (movies, music): the installer takes only those files from a disc image.

## Frame rate

**Measure two rates before you add a 60 or 120 setting: different pictures a second, and how often cars and camera move.** All five games once had
pictures blended between two steps. For four of them the setting was taken out again, because their own picture rate is already above 60:

| Game | Steps of the race | Different pictures a second at Original | How often cars and camera move | Setting |
|---|---|---|---|---|
| NFS SE | 33.3 | 33.5 | 33.3 | kept: 66.9 at 60 fps (3x, 16:10, car standing; driving lowest 64.9) |
| NFS II SE | 32.5, each in two halves | about 65 (median 63.9) | 65 | removed |
| NFS III | 64 | 64.0 over 70 s, none of 4,467 steps without a picture | 64 | removed |
| High Stakes | 64, in pairs on a 32 Hz tick | 64 and more (61 to 116 in a played race at 4x) | **32** | removed: nothing gives more than 32 now |
| Porsche Unleashed | about 64 | not capped: median 86 at 4x | not measured, see below | removed |

- **The two rates are not the same.** High Stakes draws 64 pictures and more, but its cars and camera change their place only 32 times a second. There
  the blended pictures were the only way to more even motion. Say so in the port's known issues when such a setting is not offered.
- **Open: Porsche Unleashed.** Its step counter changes about 64 times a second, one step at a time, about 16 ms apart. Its control samples come 32
  times a second, and the frame loop runs steps up to a target set by them. The place of the car itself was never logged for each picture, so whether
  it moves 64 or 32 times a second is not known.
- **What the extra pictures cost:** Porsche's 60 gave a median of 43 pictures a second at the highest details where Original gives 67 (both with 4 MB
  of texture memory).
- **What stays without them:** 64 steps on a 60 or 120 Hz screen beat. In Porsche about 61 of 64 steps a second reach the screen.
- **NFS SE's way:** two pictures for each step at 60, four at 120, one step late. Car and camera poses are blended whole; in 598 pictures the car was
  never missing. How evenly they appear on the screen is not measured. It is marked experimental.
- **Loader threads read what a blended picture changes.** In NFS II SE a loader thread met a blended counter, and putting back every word a picture had
  written also put back the loader's job pointers: it called a null pointer. Put back only your own words, and let no other thread or callback of the
  game run during a blended picture (`x86_hold_threads`).
- **When you take a setting out,** a saved value must do no harm: a `settings.ini` with `race_fps` 60 or 120 loads and the race is equal to one
  without the file. Prove that the race is unchanged with the build before and after in lockstep (III: 2,495 steps, High Stakes 4,000, Porsche 3,200
  equal).
- **Motion that is tied to pictures shows outside the race.** The camera of NFS II SE's pause turns 2.1 degrees a picture and nothing limits the rate:
  106 pictures and 224 degrees a second. A picture whose step did not change now waits for the screen, 60 at most: 58.6 and 124. Menus are paced the
  same way (`glide_pace`).

## The picture

- Frames come as 8-bit with a palette, 16-bit or RGBA (`host_present8`, `host_present16`, `host_present_rgba`). `picture.mm` enlarges them to
  their shape in the window and runs the chosen effects. With every effect off and the same size, not one pixel changes (tested).
- `rows.h`: for games that fill their polygons themselves into an 8-bit bitmap. The port records each row the game would write, in drawing
  order; one Metal pass draws them all. A row that reads what is under it takes the pixel's own value from the tile
  (`[[color(0)]]` with a raster order group), so rows over each other need no split into draws. The test compares it with a CPU drawing.
- `glide_texture_memory`: what a game is told it has, 4 MB. A game that loads the same textures again and again (`<PREFIX>_GLIDE_STATS=1` counts them)
  sets more at its start, up to 16 MB. Porsche Unleashed at its highest details: 13,317 textures in 2 s with 4 MB, 27 with 16 MB, the same picture.
- `glide_metal.mm`: the whole Glide pixel pipeline in one fragment function with the CPU drawing's arithmetic, so that the two can be compared
  pixel by pixel; Glide's blend modes are Metal's. The game's 4:3 area is centred in a wide picture; a game's hook makes its 3D cover the
  sides. `<PREFIX>_GLIDE_CPU=1` draws on the CPU in a window too.
- `glide_settings`: the drawing settings a game uses (numbers only, set in `game_setup`). For each, the fragment function is compiled before the menu
  with the setting as a Metal function constant; the picture is the same by the byte, and a transparent layer took 2.06 ms of chip time instead of 7.96. A
  setting that is not in the list is drawn with the general function: the log names it once, ready to be copied into the list, and counts the
  pictures. Collect the list from the logs of menus, races, rain, night, split screen and replays. **Then complete it:** a new career locks tracks, so
  runs miss their settings. Porsche's list grew from 38 to 108 when each textured setting was added with all four ways to clamp a texture; three more
  tracks then named one new setting. Made in 0.8 s at the first start, 0.01 s later.
- A game that reads the frame buffer (`grLfbLock`) waits until the GPU has drawn what was recorded so far; the copy is handed over when the GPU
  is done.
- Shaders and pipelines are made at start, before the menu. A blend that was not foreseen is made on the spot and named in the log
  ("was not made ahead"): add it to the list in `glide_metal.mm`.

### Details that follow the processor

These games test the processor once and choose their details by it. The layer's processor counts as the slowest, so a new player got a flat sky
without clouds (High Stakes, NFS III's patch) or the shortest view and the coarsest textures (Porsche). Look at the graphics settings of a **new**
player; a test with an old save hides it. Hook the functions that answer "best setting", or give the top class; raise an old save once, only if it
still holds exactly the old defaults. It costs: Porsche 74.7 to 69.1 pictures a second.

## Wide screen and larger pictures

- **16:9 shows more at the sides** (Hor+): move the projection's centre right by the extra width, widen the clip rectangle, and do it only while the
  race loop draws a view's 3D part. Menus, movies and loading screens stay 4:3 in the middle.
- **2D drawn inside the 3D pass moves with the centre:** HUD, map route, start lights, sometimes the sky. Group a frame's triangles by the return
  addresses on the game's stack (`<PREFIX>_GLIDE_CALLERS`) to find who draws them, and draw those unshifted. Such wrappers can nest: count the depth.
- **Keep the game's own mode at 640 x 480.** The hooks are made for its units. With 800 x 600 or 1600 x 1200 saved, the race was 4:3 with coloured
  side bars. Take the other modes out of the list (NFS III, 0x448210) or fix the race's choice (High Stakes, 0x487840); Resolution Scale makes the
  picture sharp.
- **The game's own "wide screen" is a letterbox** in NFS III, High Stakes and Porsche. Both together give bars on all sides or doubled gauges. Make
  the game's option the switch for 16:9 and run its code with the flag read as off, or hold it off.
- **A picture larger than 640 x 480 meets limits made for it.** Search the drawing code for the old width, for screen limits near it, and for tables
  sized by it ([Picture faults](#picture-faults-and-their-causes)). Round the picture's width and height to the nearest whole number, the same in
  every place, or a line is left at the edge.
- **Split screen** is two full views moved 120 lines up and down: the clip window must follow when the buffer changes its size.
- **A longer view** needs more than the distance: larger arrays for vertices and scenery (180 to 440 things in NFS SE), and a longer window of the
  track kept unpacked (30 to 46 slices), or old slices are drawn as giant strips across the sky. At 4x 16:9 and 60 fps: median 59, the slowest 5 % at
  55 (without it 59 and 53.9).

## Sound

The games write into a looping DirectSound buffer a little ahead of the write cursor. Mix in blocks of 256 frames and set the write cursor one block,
15 ms and the game's own sleep ahead of the play cursor. With 1,024 frames and a cursor 10 ms ahead, 536 to 2,153 stale sound frames were played in a run of
Porsche and heard as echo; now none in races, a few while it loads. A buffer ends with the DirectSound object that made it. Record what is played
(`<PREFIX>_WAV_OUT`) and what the game wrote
(`<PREFIX>_AUDIO_LOG=2`) before you judge. The record is taken before the volume, so a muted run still tells something.

## Settings and controls

- Rows have the key `<PREFIX>_<NAME>`. Versions before this layer wrote `name=value`; the host rewrites such lines once at start. A headless run
  reads the file but never rewrites old lines.
- A row's variable takes one of its stored values (`<PREFIX>_VOLUME=30`); any other value is ignored.
- The game reads the keyboard itself, so the overlay's list of controls has no keys (`OverlayControl.default_key` NULL). The player's own layout
  of pad and keys is a list of rows, kept in `player/controls.ini`.

- The FPS meter is the shared one (`shared/common/overlay/core/fps_meter.h`): pictures each second and the slowest of that second, counted when the
  screen shows a new picture of the game. FPS Corner and FPS Size are there while Show FPS is on.
- **A short tap can be missed.** The port gives menus a tap instead of the real key press. At 30 ms it ended before a race that looks at keys once a
  picture had seen it, and pausing needed several presses. The tap now stays down until the race or a menu has read it, 1.5 s at most (hooks on the
  two readers): 8 of 8 presses paused. Read the game's code before you call a key ignored: NFS SE takes no Esc for 180 ticks after a race goes on.
- **Menus that know only the mouse need a pointer moved by the pad,** in the race's pause menu too: switch it on when the race's step counter has
  stood still for 250 ms.
- Stick Dead Zone (12 %) and Trigger Dead Zone (8 %) act before the game sees the pad. At rest a stick is exactly in the centre, also with Off.

## Rules

- The Windows executables are read, translated and compared. They are never run.
- The importer knows each supported executable by its SHA-1 and refuses all others with a message.
- No game code or data in a repo: the lifter's output is made on the player's Mac.

## Tests

- `engine/pc/tests/x87_difftest.py` (needs capstone and unicorn): every x87 form the lifter knows, against Unicorn, bit for bit.
- `engine/pc/tests/host_test.mm` (needs Metal): settings of older versions, the order of choices, the FPS meter's corners and sizes, the dead zone,
  the picture, the rows, Glide on the GPU against the CPU drawing (17 states, fewer than 0.2 % of the pixels apart by more than 2 of 255).
- The proof that a change leaves a game's simulation alone is the port's: the same scripted race gives the same car log.

**A race that repeats itself** (`<PREFIX>_TEST_LOCKSTEP`, each port's `simtest.c`). The race's clock is a timer thread, so two runs differ on a busy
Mac. In the test the timer stands still and each picture does its work; the counters start at the same phase; the random seed is set where the game
reads it (`rand`, a tick count, `GetTickCount`). NFS III: 2,496 of 2,496 steps equal with the version before. It proves the simulation, not the
pacing. NFS III's pause does not work with it.

**Traps in measurements** (more in [testing and debugging](../testing-and-debugging.md)):

- A controller connected to the Mac steers the game instead of the scripted keys, and the car stands. Tests set
  `SDL_GAMECONTROLLER_IGNORE_DEVICES_EXCEPT=0x0000/0x0000`. Look in the pictures that the car moves.
- A race frozen for a picture is not drawn again: a setting changed after the freeze reads "no difference".
- Rain, smoke and sparks differ from run to run (4.2 to 4.6 % of the pixels with rain). Compare with rain off, and with two runs of the old build.
- Test defaults with an installation that has no save, and an update with a save made by the released version.

**Switches that found causes**, all with the port's prefix:

| Switch | What |
|---|---|
| `_GLIDE_CALLERS` | triangles grouped by the game's return addresses |
| `_GLIDE_CPU=1` | the same frame drawn on the CPU, for a comparison |
| `_ROWS_CHECK` | names each byte written outside the recorded rows (NFS SE) |
| `_AUDIO_LOG=2`, `_WAV`, `_WAV_OUT` | what the game wrote into its sound buffers; records of the sound |
| `_GLIDE_STATS=1` | textures loaded, GPU time, screens of pixels covered |
| `_KEYS` with `U<key>:<x>:<y>:<rrggbb>` | press a key until a pixel has a colour: a script that waits for the menu, not for a time |

## Make it fast

**Measure first**

1. Both rates of [Frame rate](#frame-rate), at the settings a player uses.
2. **A bad moment from a real race.** Five scripted drives never showed High Stakes' falls. The save folder of the session where it happened did: the
   game's own replay fell at the same seconds of the race (16 to 28 pictures a second). Keep that folder and use the replay as the measure.
3. `<PREFIX>_GLIDE_STATS=1`: is it the GPU (time, screens of pixels covered) or textures loaded again and again?
4. Old and new in one run by turns. The same build was 21 % slower an hour later, which made a good change look 16 % worse.

**Then**

| Step | What was slow | What to do | Gain measured |
|---|---|---|---|
| 1. Draw on the GPU | Glide drawn on the CPU: 27.8 pictures a second at 3x 16:9 (NFS II SE) | replay the display list on the host's thread | 60 at 1x to 3x |
| 2. A software renderer on the GPU | NFS SE fills its polygons itself: 13 to 18 ms a picture at 4x | record its pixel rows, draw them in one Metal pass (`rows.h`) | 60 fps at 1x to 4x |
| 3. Glide settings known ahead (`glide_settings`) | one general shader read the drawing settings for each pixel. GPU time was about 4.5 ms and 3.4 ms more for each full screen of transparent pixels; usual are 2.8 to 3.6 screens, dust and smoke 6.8 to 12.7 | the same function compiled for each setting with Metal function constants | High Stakes at 4x full screen: two falls 29.9 to 58.3 and 29.8 to 54.8 (their lowest 15.8 to 33.8 and 21.4 to 43.4), the rest 55.9 to 91.0. A layer 7.96 to 2.06 ms, 0 pixels differ |
| 4. Enough texture memory (`glide_texture_memory`) | the game reloaded textures all the time | 16 MB instead of 4 | 13,317 to 27 loads in 2 s; worst picture 3.84 to 0.15 ms on the CPU. A higher picture rate is not proven |
| 5. Hot leaf functions by hand | lifted loops for a textured row and a row copy (NFS SE) | native C, proven equal over 200,000 calls each | race picture 3.1 to 2.0 ms at 1x, 11 to 4.4 at 2x (CPU drawing) |
| 6. The CPU's Glide drawing (tests, no window) | textures decoded for each triangle, the guest lock handed over in every loop | a cache of decoded textures, 1 ms slices, two fast paths for 98 % of the pixels, a drawing thread | 6 to 64 pictures a second at 1x |
| 7. Loading | NFS III waited 1.25 s of 1.58 for the menu's music to fade; the files took 0.1 s | shorten that fade (100 ticks to 8): row Fast Loading | 1.58 to 0.70 s |

**Did not help with step 3:** Anisotropic Filtering and Smooth edges off; and the suspicion that writing depth together with `discard` was the cost
(without both a layer still took 6.11 of 7.96 ms).

**What effects cost at 4x** (one moving race of Porsche Unleashed at 16:10, switched by turns): 2x to 4x 2.30 ms, Anisotropic 16x 1.57, MSAA 4x 1.36,
FXAA 0.57, Bloom 0.32,
Sharpening 0.13, smooth cut-out edges about 0; the noise is about 0.5.

## Picture faults and their causes

| What is seen | Cause | Fix | More |
|---|---|---|---|
| Text of the pause menu, smoke or tinted glass gone with Smooth edges | the smoothing compared the final alpha with 0.5, so everything half transparent failed | only where the game's test drops a hole and keeps a full texel, and the texture is magnified: place = (final alpha - a hole's) / (a full texel's - a hole's), outline at one half | `glide_metal.mm` |
| Black corners, a strip of the picture before at the edges, sky missing at the right above 1x | limits for 640 pixels: sky quads dropped beyond 1,280, a table of texel offsets that drops triangles wider than 1,536, too few panels of sky | raise each limit, enlarge the table, draw one more panel. **Fill the picture with a marker colour first:** then every pixel nobody drew is seen (33,000 to 64,000 to 0) | [NFS SE](../games/nfs1-pc.md) |
| Roadside things vanish early at the right in large or wide pictures | a test drops a polygon when a corner is outside 2,048 units | multiply the limit by the scale | [NFS SE](../games/nfs1-pc.md) |
| Coloured bars at the sides of a wide race | the game runs in its own larger mode, or its own wide screen option is on too | [Wide screen](#wide-screen-and-larger-pictures) | [NFS III](../games/nfs3-pc.md), [High Stakes](../games/nfs4-pc.md) |
| Menus and movies cut at the right quarter | the clip window was made while the buffer was still 640 wide | keep the game's clip window and map it again when the buffer changes | [High Stakes](../games/nfs4-pc.md) |
| HUD, map route or sky moved to the side at 16:9 | they are drawn with the race view's centre | draw them unshifted; put the centre back for the HUD | [Wide screen](#wide-screen-and-larger-pictures) |
| Flat sky, short view, coarse textures for a new player | the game found a slow processor | [Details](#details-that-follow-the-processor) | |
| Milky picture by day with Bloom | everything above 0.55 glowed, the sky too | threshold 0.8 with a soft knee; look at a bright day and a night | |
| Small windows of the menu are missing (Porsche) | they are drawn at depth 65536; a Voodoo cuts depth to 65535 | clamp before and after the depth bias | [Porsche](../games/nfs5-pc.md) |
| Straight edges in dust and smoke (High Stakes) | the game's own; the same in earlier versions | none | [High Stakes](../games/nfs4-pc.md) |
| Fences or trees far away change their shape | the game's own View Distance | recommend Full | [NFS III](../games/nfs3-pc.md) |
