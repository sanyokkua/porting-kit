# Windows PC games (1996 to 2000, 32-bit x86)

A game of that time is one or a few PE32 executables that call Win32, DirectDraw, DirectSound, WinMM or DirectInput, and often 3Dfx Glide.
The port turns the player's executable into C and gives it a small Windows of its own. No emulator, no Wine, no Windows.

Games ported this way: The Need for Speed SE, II SE, III Hot Pursuit, High Stakes, Porsche Unleashed ([../games/README.md](../games/README.md)).

## The layer `shared/pc/`

| Part | What it does |
|---|---|
| `tools/recomp/pe.py`, `le.py` | read PE32 and LE (DOS/4GW) executables |
| `tools/recomp/x86scan.py`, `x86lift.py` | find the functions, translate them to C. `--hooks <file>`: functions a port replaces (the original stays callable as `orig_f_<address>`) and constants it changes; `--base`, `--table`: a DLL as a module of its own |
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

## The picture

- Frames come as 8-bit with a palette, 16-bit or RGBA (`host_present8`, `host_present16`, `host_present_rgba`). `picture.mm` enlarges them to
  their shape in the window and runs the chosen effects. With every effect off and the same size, not one pixel changes (tested).
- `rows.h`: for games that fill their polygons themselves into an 8-bit bitmap. The port records each row the game would write, in drawing
  order; one Metal pass draws them all. A row that reads what is under it takes the pixel's own value from the tile
  (`[[color(0)]]` with a raster order group), so rows over each other need no split into draws. The test compares it with a CPU drawing.
- `glide_texture_memory`: what a game is told it has, 4 MB. A game that loads the same textures again and again (`PC_GLIDE_STATS=1` counts them) sets
  more at its start, up to 16 MB. Porsche Unleashed at its highest details: 13,317 textures in 2 s with 4 MB, 27 with 16 MB, the same picture.
- `glide_metal.mm`: the whole Glide pixel pipeline in one fragment function with the CPU drawing's arithmetic, so that the two can be compared
  pixel by pixel; Glide's blend modes are Metal's. The game's 4:3 area is centred in a wide picture; a game's hook makes its 3D cover the
  sides. `<PREFIX>_GLIDE_CPU=1` draws on the CPU in a window too.
- `glide_settings`: the drawing settings a game uses (numbers only, set in `game_setup`). For each, the fragment function is compiled before
  the menu with the setting as a Metal function constant; the picture is the same by the byte, and a covered pixel costs about half as much
  chip time. A setting that is not in the list is drawn with the general function: the log names it once, ready to be copied into the list, and
  counts the pictures. Collect the list from the logs of menus, races, rain, night, split screen and replays.
- A game that reads the frame buffer (`grLfbLock`) waits until the GPU has drawn what was recorded so far; the copy is handed over when the GPU
  is done.
- Shaders and pipelines are made at start, before the menu. A blend that was not foreseen is made on the spot and named in the log
  ("was not made ahead"): add it to the list in `glide_metal.mm`.

## Settings and controls

- Rows have the key `<PREFIX>_<NAME>`. Versions before this layer wrote `name=value`; the host rewrites such lines once at start. A headless run
  reads the file but never rewrites old lines.
- A row's variable takes one of its stored values (`<PREFIX>_VOLUME=30`); any other value is ignored.
- The game reads the keyboard itself, so the overlay's list of controls has no keys (`OverlayControl.default_key` NULL). The player's own layout
  of pad and keys is a list of rows, kept in `player/controls.ini`.

- The FPS meter is the shared one (`shared/common/overlay/core/fps_meter.h`): pictures each second and the slowest of that second, counted when the
  screen shows a new picture of the game. FPS Corner and FPS Size are there while Show FPS is on.
- Stick Dead Zone (12 %) and Trigger Dead Zone (8 %) act before the game sees the pad. At rest a stick is exactly in the centre, also with Off.

## Rules

- The Windows executables are read, translated and compared. They are never run.
- Copy-protected executables are not supported: the importer knows an executable by its SHA-1 and refuses the others with a message.
- No game code or data in a repo: the lifter's output is made on the player's Mac.

## Tests

- `engine/pc/tests/x87_difftest.py` (needs capstone and unicorn): every x87 form the lifter knows, against Unicorn, bit for bit.
- `engine/pc/tests/host_test.mm` (needs Metal): settings of older versions, the order of choices, the FPS meter's corners and sizes, the dead zone, the picture, the rows,
  Glide on the GPU against the CPU drawing (17 states, fewer than 0.2 % of the pixels apart by more than 2 of 255).
- The proof that a change leaves a game's simulation alone is the port's: the same scripted race gives the same car log.
