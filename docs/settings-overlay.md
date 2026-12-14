# The settings overlay

> **Being replaced (2026-12-14).** The new overlay (header; Graphics, Sound, Controls, Tweaks, Other; rows with
> plain-language help; Exit Game / Close Menu; our own core, MIT) is defined in [principles.md](principles.md#2-overlay-menu).
> This page describes the overlay the finished ports have today; it stays valid for them until they are migrated, and
> its testing and row-proof rules (sections 6 and 9) carry over unchanged.

One in-game settings menu, drawn with Dear ImGui over the game's picture, for the Mac-side settings (display, scale,
effects, input, tweaks). Every port has the same one: same keys, same look, same settings file. The game's own menus stay
for the game's own options; the player never edits a file by hand.

**Exception (temporary, until migrated):** ports on the SpeedBreaker Xbox 360 runtime keep that runtime's own settings menu (`ui.cpp`, the design this
overlay copies) with the same keys (F1, Cmd+, and Back+Start) and its `settings.toml`; they do not add this overlay. Their
player folder: ProStreet and Undercover keep `~/Library/Application Support/SpeedBreaker <Game>/`; the Harry Potter Xbox
360 ports use `~/Library/Application Support/<full game title>/` (`game/`, `save/`, `settings.toml`, `logs/`, `build/`).
See [platforms/xbox360.md](platforms/xbox360.md). Everything below applies to the other ports.

The overlay's title, the window title, the app and the player folder use one name. When the kit's repos port one game
on several platforms, that name ends in the platform, `<title> (PC)` / `<title> (PS1)`
([project-structure.md](project-structure.md), section 4).

Related: [project-structure.md](project-structure.md) (where the files go), [testing-and-debugging.md](testing-and-debugging.md),
[release-and-installer.md](release-and-installer.md) (screenshots for the README come from the overlay's shot script).

## 1. Purpose and UX rules

- **Same in every port.** Same keys, same pages, same wording style, same `settings.ini` format.
- **Opens with** Back+Start on one controller, `F1`, or `Cmd+,` (the app menu item "Settings... (F1)").
- **Closes with** the same keys, Esc, Backspace, B, or the Close button.
- **Blocks game input while open.** The game sees a neutral pad and no key presses. On close, the block lifts only when
  no key, button or stick direction is still held; otherwise the game sees the B press that closed the menu.
- **Works with pad, keyboard and mouse.**
  - Arrows/WASD or D-pad/left stick move. Enter/Space/A accept.
  - Q/PageUp and E/PageDown/Tab (Shift+Tab back) or LB/RB change page.
  - Held directions repeat after 380 ms, then every 110 ms. Mouse and wheel work.
- **Quit prompt:** "Quit <title>? Progress since your last save in the game is lost." Quit / Cancel, Cancel by default.
- **Every visible row must do something in this game** (section 9).

## 2. Architecture

```mermaid
flowchart LR
  SDL[SDL events<br/>main thread] -->|overlay_event| Q[event queue<br/>lock, max 256]
  SDL -->|every loop| T[overlay_main_tick<br/>script, repeat, cursor,<br/>requests: fullscreen, logs, quit]
  Q --> R[render thread<br/>overlay_present_*]
  R -->|get/set/apply| G[game settings]
  R --> P[drawn on the frame<br/>before present]
```

Parts:

| Part | What it is |
|---|---|
| Portable core | Page tabs, row layout, input, key repeat, the options table, settings file, test script. No graphics API. |
| Backend | Metal (`imgui_impl_metal`) or Vulkan through MoltenVK (`imgui_impl_vulkan`). Draws the ImGui draw data on the frame just before present. |
| Options table | One file per game: title, about lines, rows (section 3). |
| Dear ImGui | Vendored in `third_party/imgui` (keep one version across ports). |
| Font | Roboto Medium (Apache-2.0), compiled in by CMake (`file(READ ... HEX)` into a generated `.inc`). No file to find at run time. |
| Scale | Font size 21 at 720 lines high; everything is multiplied by `H/720` (H = drawable height). |

Backend choice follows the renderer: a Metal renderer (the Xbox NV2A renderer) gets the Metal backend, a Vulkan renderer
(the PS2 ports on MoltenVK) gets the Vulkan one. Keep the core identical between ports and put API code only in the backend file.
If you start from a port that has the core and the backend in one file, split them first: the next port then copies the
core verbatim.

### Hooks the host provides

| Hook | Where |
|---|---|
| `overlay_settings_load()` | Before the window and the game starts (section 4). |
| `overlay_init()` | After the window exists. |
| `overlay_event(&e)` | In the main-thread SDL loop, before the game sees the event: `if (overlay_event(&e)) continue;`. While open it swallows keys, text, pad and mouse events. Key-ups still pass so the game sees keys released. |
| `overlay_main_tick()` | Each main-loop pass. |
| `overlay_present_*()` | On the render thread, after the game's frame and any FPS text, before present. A closed menu draws nothing and costs nothing. |
| input block flag | The pad/key reader zeroes buttons, triggers and sticks while the overlay is open. |
| `overlay_request()` bits | Things that must run on the main thread: fullscreen, open logs, quit. |

Vulkan note: the overlay's render pass uses `loadOp = LOAD` on the swapchain image, so the swapchain needs
COLOR_ATTACHMENT usage (and TRANSFER_SRC for shots). Tell the backend when the swapchain goes away.

### Threads and where it draws

- **Main thread:** events go into the queue. `overlay_main_tick` runs the test script, key repeat and main-thread requests.
- **Render thread:** the present function drains the queue, handles actions, lays out and draws. Table callbacks
  (`get`, `set`, `apply`) run here.
- **Changing game state from a row:**
  - Rows that only store an int or set an environment variable are safe on the render thread.
  - A row that calls game code or writes guest memory (language, cheats) needs a job queue drained on the game thread
    at its next frame. Build that queue before adding such a row.

## 3. The options table

```c
struct OverlayOption {
  page, label, help, where,              // texts: page tab, row label, help line, "Where: ..." line
  choices, n, def, restart,              // value labels, count, default, needs a restart
  key, values, apply(choice, at_start),  // settings.ini-backed row
  get(), set(choice),                    // game-owned row (key == NULL)
  action(), action_label                 // button row ("Open", "Reset")
};
```

| Row kind | How it works | Use it for |
|---|---|---|
| **Keyed row** (`key` set) | The core keeps the value, saves it to `settings.ini`, calls `apply(choice, at_start)`. | Settings read at start or by env var: scale, gamma, anti-aliasing. |
| **Game-owned row** (`key == NULL`) | The core calls `get()` every frame and `set(choice)` on change. The game stores the value. | Values the game already saves (language), or live engine ints. |
| **Action row** | `action()` runs on accept; the row shows `action_label`. | "Open" logs/saves folder, "Reset" defaults. |

- Pages appear in order of first use; rows in table order.
- `overlay_game_title()` names the Quit prompt; `overlay_game_about()` gives the about lines on the last page.
- C ports use static arrays; C++ ports may build a vector with helpers (`row()`, `action()`, a numeric-list helper).
- **Restart mark:** a keyed row with `restart = 1` shows "restart" next to its value while it differs from the value the
  game started with. The help line adds "Saved. Restart the game to apply this change."
- **Dynamic rows:** the core reads `n`, `choices` and `where` each frame, so a row may rewrite its own entry from `get()`
  (render thread). Use it for a resolution list filtered by screen size and aspect, or a "drawn now N pixels high" line
  under Resolution Scale. No header change needed.

## 4. Settings file and load order

- File: `settings.ini` in the working directory (the player folder's `player/`). First line `; <title>`, then
  `key=value` per keyed row. Rewritten in full on each change.
- `overlay_settings_load()` runs **before the window and before the game or runtime**. If the renderer is chosen from a
  setting, it must be loaded before the renderer is created. It builds the table, reads the file and calls
  `apply(cur, at_start=1)`.
- **Env var wins.** The start-time `apply` is `setenv(key, value, 0)`: it writes only if the variable is unset, so a
  variable set by hand wins for that run (useful for tests). Live changes overwrite.
- **Names.** Engine rows keep the engine's prefix in every port that shares the engine (for example a shared Xbox engine
  keeps `NFSU2_FULLSCREEN`, `NFSU2_GAMMA`). Rows owned by one game use that game's prefix (`HP1_SKIP_LOGOS`).
  The prefix for the test variables (section 6) follows the same rule.
- Some ports have no keyed rows: everything lives in the upstream's own ini file, which the host points at the player
  folder (an ini in the working directory).

## 5. How it looks

- Screen dimmed (black, alpha 150). Centred panel `min(1060*s, W-60*s)` by `660*s` (s = H/720), corner radius `10*s`,
  1.5*s border in the accent colour.
- Colours (RGB 0..1):

  | Role | Value |
  |---|---|
  | Accent (lime) | 0.78, 0.90, 0.29 |
  | Panel | 0.055, 0.065, 0.085 |
  | Text | 0.92, 0.94, 0.96 |
  | Dim text | 0.62, 0.66, 0.72 |

- **Top:** "Settings" title; on the right the hint "F1 or Cmd+, / Back + Start"; below it a horizontal tab strip of pages.
- **Rows** `44*s` high: label left, value centred in a `360*s` column between triangle arrows (dimmed at the ends of the
  range). Action rows show a centred button text. The "restart" tag uses the accent colour. Scrollbar on overflow.
- **Below the rows:** the help line, the "Where: ..." line, a 3 s status "Applied and saved." About lines on the last page.
- **Footer:** Reset page, Close, Quit Game, and the hint "D-pad: choose, change   LB RB: page   A: toggle   B: close".
- Games on the SpeedBreaker runtime keep that runtime's own settings menu (an ImGui tab bar in an 860x600 window with a
  per-game accent colour, settings in `settings.toml`). It is the design this overlay copies; do not add a second menu to
  those ports ([platforms/xbox360.md](platforms/xbox360.md)).

## 6. Testing it without a person

- `<PREFIX>_OVERLAY_SCRIPT="<seconds>:<action>,..."` with actions
  `open close up down left right accept back prev next shot`. Times count from `overlay_init`.
- `<PREFIX>_OVERLAY_SHOT=<path prefix>` writes `<prefix><n>.bmp` (32-bit, top-down) of the **presented frame**: game, post
  effects and menu together. Make it work with the menu closed too (use that for README screenshots).
- The game's own frame dumps do not contain the menu.
- Shots are the stretched drawable: resample 4:3 games back to 4:3 before publishing.
- Example:

```sh
<PREFIX>_OVERLAY_SCRIPT=8:open,9:shot,10:next,11:shot <PREFIX>_OVERLAY_SHOT=/path/to/scratch/ov ./run.sh
```

Walk every page this way after any change to the table, and check each row in the running game (section 9).

## 7. Adding the overlay to a new port, step by step

1. Copy the core, `overlay.h`, `overlay_options.h` and the backend that matches your renderer from the nearest port, plus
   `third_party/imgui` and the font (`overlay/fonts` in the template; some ports keep it under `third_party/fonts`). Keep their provenance headers and licences
   ([licensing-and-credits.md](licensing-and-credits.md)).
2. Write `<game>_options.c(pp)`: title, about lines, rows. Start with the pages in section 8, and only the rows you can
   prove. Prefer keyed rows with `apply` (env var or engine int) for settings read at start; use `get`/`set` for values the
   game already stores. Mark start-only rows `restart`.
3. Host: call `overlay_settings_load()` before the window and runtime, `overlay_init()` after the window, feed SDL events
   to `overlay_event()`, call `overlay_main_tick()` each loop, call the present function on the render thread before
   present, and block game input with the overlay's flag.
4. Add the `Cmd+,` menu item ("Settings... (F1)") to the app menu, or let `overlay_event` check Comma + GUI.
5. Make the font and the table build in CMake and in the installer's build list (one source list feeds both).
6. **Know what a setting really does before designing its row.** Read the code path: a fullscreen size was
   `min(screen, chosen)` and "wide" was always the screen's shape in one port. The screen size in windowed mode is
   `SDL_GetDesktopDisplayMode` times the pixel density.
7. Run the overlay script over every page, take shots, then fill the row-proof table (section 9).

## 8. What to include

Recommended pages and rows. Include a row only if it passes the rules in section 9.

| Page | Rows | Notes |
|---|---|---|
| **Display** | Display mode (windowed / fullscreen) | Always. Fullscreen is a main-thread request. |
| | Resolution Scale (0.5x, 1x, 2x, ...) | Add a dynamic "drawn now N pixels high" line. |
| | Picture / aspect (Fit, Stretch, Wide) | Only if the game has a true 4:3 and 16:9 mode. `restart` if read at start. |
| | Frame rate (30 / 60 / 120) | Only if it works in this game (the game does not already run at 60, and the logic follows the setting). |
| **Graphics** | Anti-Aliasing | Say which kind and the cost. |
| | Anisotropic Filtering | Say when the effect is small. |
| | Gamma / Brightness | Check it moves the picture. |
| | Effects (bloom, AO, motion blur, reflections, draw distance) | Only the ones this game draws. |
| **Audio** | Master Volume | |
| **Input** | Vibration | Only if the game rumbles. |
| | Keyboard as Controller | `restart` if the pad map is built at start. |
| **Tweaks** | Skip Logo Movies, Skip Cutscenes, Skip Save Messages | Only with a test that reaches the scene and proves the skip. Prefer the game's own skip; fast-forward rather than end a scripted cutscene ([pitfalls.md](pitfalls.md)). |
| **Advanced** | Performance Overlay | FPS and frame times. |
| | Logs (Open) | Action row; opens the log folder in Finder. |
| | Saves (Open) | Action row, if saves are files the player may want. |
| last page | About lines | Port name, version, upstream credits, "no game files" line. |

## 9. What to skip, and the rules

- **Hide a row that does nothing in this game.** A Frame Rate row on a game that already runs at 60 is noise.
- **Help text must not name hidden rows, or another game's facts.** Re-read every help line after copying a table.
- **Say when an effect is small.** "Anisotropic filtering: little visible difference in this game" beats silence.
- **Never tell a 4:3 game it has a 16:9 TV.** If the game asks the console for the TV's shape, answer 4:3 and let
  Picture: Fit draw bars; otherwise Fit stretches it. Games that draw real 16:9 keep the widescreen flag on.
- **No row without proof in the running game.** The proof is a test or a run: the script moves the row, the picture or
  log changes. Rumble motors, HDR strength and typed keys may be "proven to SDL" only when no person is there to feel
  or press them; write that down.
- **Skip rows only the original console had** (region, TV system) unless the port needs them. A row that opens the
  memory-card or saves folder in Finder is useful (HP1 PS2 has one).
- **Do not clone a table and trust it.** Every inherited row is re-proven in the new game.
- **Keep a per-port row-proof table:** one line per visible row, how it was proven (script, log line, A/B shot, SDL
  only), and which rows are hidden and why. Re-audit before each release. The finished ports keep this table in their
  `docs/PORTING.md`; the template splits it into `docs/settings-audit.md` (a new convention, not yet used by a port).

## 10. Examples: pages and rows in finished ports

| Port | Pages and rows |
|---|---|
| NFS Underground 2 (Xbox) | **Display:** Display, Resolution Scale, Frame Rate (restart). **Graphics:** Anti-Aliasing, Anisotropic Filtering, Square Pixels, Car Reflections, Draw Distance, Gamma, Effects, Motion Blur. **Audio:** Master Volume. **Input:** Vibration, Keyboard as Controller (restart). **Advanced:** Performance Overlay, Logs (Open) |
| NFS Underground 1 (Xbox, same engine) | As NFSU2, plus **Picture** (restart; Fit by default because the HUD touches the 16:9 edges). No Draw Distance, Vibration or Motion Blur: the motion-blur skip used the other game's surface addresses and never fired. Frame Rate 60/30 |
| HP1 Sorcerer's Stone (Xbox); HP2 Chamber of Secrets is the same except its Tweaks page has only Skip Logo Movies and Skip Cutscenes (on by default) | **Display:** Display, Resolution Scale, Picture (restart; Fit = 4:3 with bars, the game is told it has a 4:3 TV). Frame Rate hidden (the game already runs at 60). **Graphics:** Anti-Aliasing, Anisotropic Filtering, Effects (Bloom / Bloom + AO / Off), Gamma. **Audio.** **Input:** Vibration, Keyboard as Controller. **Tweaks:** Skip Logo Movies (restart), Skip Cutscenes, Skip Save Messages. **Advanced** |
| NFS Hot Pursuit 2 (PS2) | **Display:** Window, Aspect Ratio, Resolution (dynamic), Render Scale, VSync, Frame Rate, Show FPS. **Graphics:** Draw Distance, Level of Detail, Reflections, Shadows, Particles, Anti-aliasing, Anisotropic Filtering, Ambient Occlusion, Dithering, Brightness, Contrast, Gamma, Picture Defaults. **Audio.** **Controls:** Stick Dead Zone, Steering, Button Icons, Player 2, Gamepad Defaults, keyboard rows, Keyboard Defaults. **Game:** Language, Debug Menu, Cheats, Logs |
| HP1 Philosopher's Stone (PS2) | **Display:** Window, Aspect Ratio (restart), Scaling, Smoothing, Frame Rate (30/60), Show FPS. **Graphics:** Internal Resolution, Texture Filtering, Anisotropic Filtering, Renderer (restart). **Audio.** **Controls:** Stick Dead Zone, Rumble. **Game:** Memory Card (opens the folder in Finder), Logs |

Games and their ports: [games/README.md](games/README.md).

Lessons from auditing every port's rows:

- A Frame Rate row was hidden where the game already ran at 60.
- A gameplay Frame Rate help named a row another game had; an "MSAA" help named a mode the game never used.
- A 120 fps help line needed "Resolution Scale 2x or less" added, because the GPU cannot do both.
- A 4:3 game told it had a 16:9 TV stretched when set to Fit; answering 4:3 fixed it.
