# The settings overlay

One in-game menu for the port's own settings, with the same layout and the same code in every port. The rules (what
the player gets) are in [principles.md](principles.md#2-overlay-menu); this page is the spec (how it is built, tested and
filled). The code is the kit's `shared/common/overlay/` ([../shared/common/overlay/](../shared/common/overlay/)). It is our own and
MIT, and it draws through Dear ImGui's draw list.

Older released versions have another menu: [section 11](#11-older-versions-with-another-menu).

Related: [principles.md](principles.md), [project-structure.md](project-structure.md) (player folder, `settings.ini`),
[release-and-installer.md](release-and-installer.md) (the installer writes `paths.ini`, read here), the mockup
[mockups/installer-and-overlay.html](mockups/installer-and-overlay.html).

## 1. What the player sees

```
+-------------------------------------------------------------------+
| <Game> · <platform> port · v<port> · installer <ver>   F1 · Cmd+, |  header
+----------------+--------------------------------------------------+
| Graphics       | group title                                      |
| Sound          | Row label  [changes game] [restart]  <  value  > |
| Controls       | ...                                              |
| Tweaks         |--------------------------------------------------|
| Other          | What it does | What you will see | Watch out     |  help of the focused row
+----------------+--------------------------------------------------+
| input hints                            [Exit Game]  [Close Menu]  |
+-------------------------------------------------------------------+
```

- **Opens** with Back+Start held on one pad, F1, or Cmd+, (app menu item "Settings... (F1)"). The same keys close it,
  and so do Close Menu and Back (Esc, Backspace, B/east) on the sections column (section 2).
- **Sections** always appear in the order Graphics, Sound, Controls, Tweaks, Other. A section with no rows is hidden.
- **Header**: the game title, the source platform, the port version, the installer version that built this install
  (from `paths.ini`, see section 5) and the open keys.
- **Choice order (since 2026-12-14)**: every row's choices run from the original game's value, the lowest, or off,
  on the left, up to the highest quality or on, on the right. Examples: Off → On; 1x → 2x → 3x → 4x; 30 → 60 → 120 →
  Unlimited; Off → Bloom → Bloom + AO; Off → Without a controller → Always. Choices that are not more or less of
  something (Gamma Original → Modern → Warm) keep the original first. `row_order_problem()` checks this in the port's
  table test: "Off", "None" and "Original" first, "Unlimited" and "Max" last, numbers rising. The stored `settings.ini`
  values do not depend on the order, so reordering needs no migration when each choice has its own value.
- **Rows**: a label, optional tags ("changes game" on Tweaks rows, "restart" while a start-time value differs from the
  running one), and a value between ◀ ▶. An action row shows its button text instead. A group title may sit between rows.
- **Help** for the focused row, in three parts: what it does, what you will see, watch out. All three are required.
- **Bottom bar**: input hints for the connected device (✕○ or AB labels follow the pad, section 6), Exit Game, Close
  Menu.
- **Look**: the game is dimmed lightly (black at about 12%). The panel is dark and about 75% opaque; the help strip and
  modal boxes are about 90% opaque, so text stays readable over any frame. One accent colour for focus. The scale is
  `s = H/720` (H = drawable height), the font is 21·s, rows are 44·s high and the panel is about 90% of the screen.
- **Exit Game** asks once ("Exit <title>? Progress since your last save in the game is lost. Your settings are
  saved."), with Cancel as the default.

## 2. Navigation

The menu has three zones: the sections column, the rows of the open section, and the bottom bar (Exit Game, Close
Menu). The active zone has an accent frame. The menu opens on the sections column, on the section it was on.

| Input | Sections column | Rows | Bottom bar |
|---|---|---|---|
| Up / Down (arrows, W/S, D-pad, left stick) | previous / next section | previous / next row; stops at the first and last row | nothing |
| Left / Right (arrows, A/D, D-pad, stick) | Right enters the rows | change the value; on an action row, Left goes back to the sections | Exit Game / Close Menu |
| Accept (Enter, Space, A/south) | enter the rows | cycle the value, or run the action | press the button |
| LB (Q, Shift+Tab, PageUp) | stay | jump to the sections | jump to the sections |
| RB (E, Tab, PageDown) | jump to the bar, on Close Menu | jump to the bar, on Close Menu | stay on Close Menu |
| Back (Esc, Backspace, B/east) | close the menu | back to the sections | back to the sections |
| Mouse | click a section | click a row; click ◀ ▶ to change; wheel scrolls | click a button |

- Back goes one zone up: rows and bar to the sections, the sections close the menu. The open keys (Back+Start, F1,
  Cmd+,) close it from any zone.
- **Mouse pointer (2026-12-18, hook 2026-12-21).** The rule: hidden over the game, shown only while the menu is open.
  The core answers `cursor_shown()`; the SDL adapter calls `SDL_ShowCursor` and then the host's
  `overlay_host_cursor(shown)` when the answer changes, at the first tick, and again after the window gains focus,
  changes size or is shown. Why the hook: SDL2 on macOS hides the pointer with cursor rects, which apply only when the
  mouse moves, so a still mouse stayed visible over the game after the start, a switch to full screen or Cmd+Tab back
  (seen in a play test). The Mac host hides it at once with `[NSCursor setHiddenUntilMouseMoves:YES]`; from the first
  move on SDL's rects keep it hidden. Clicks reach every zone as before.
- A held direction repeats after 380 ms, then every 110 ms.
- Focus is always visible (accent outline). The mouse moves the focus to what it clicks.
- **Input never leaks into the game.** While the menu is open the game sees a neutral pad and no keys. On close, the
  block lifts only when no key, button or stick direction is still held.

## 3. Architecture

```mermaid
flowchart LR
  H[host main loop<br/>SDL2 or SDL3 events] -->|overlay_sdl*.cpp| C[core<br/>state, navigation, rows,<br/>settings.ini, script, input test]
  H -->|each loop| T[overlay_main_tick<br/>pads, main-thread requests]
  C --> D[layout + draw<br/>our draw API]
  D --> I[draw_imgui.cpp<br/>ImDrawList + font atlas]
  I --> B[backend<br/>metal/]
  B --> P[drawn on the frame<br/>before present]
  C -->|get/set/apply| G[game table<br/>&lt;game&gt;_options.cpp]
  C <-->|mapped input| M[input map<br/>pad + keys -> console controls]
  M --> R[runtime's pad report]
```

| Part | File (template) | What it is |
|---|---|---|
| Host API | `overlay.h` | What the host calls and provides (section 4). C. |
| Game table | `overlay_options.h`, `example_options.cpp` | Rows, sections, help, controls list (section 7). |
| Core | `core/overlay_core.cpp`, `core/overlay_core.h` | State, focus, navigation, values, `settings.ini`, test script, key repeat. No SDL, no GPU: testable headless. |
| Layout and drawing | `core/overlay_draw.cpp`, `core/draw.h` | Lays out the menu and draws through our small draw API (rects, rounded rects, lines, circles, text, clip). |
| Resolution Scale help | `core/resolution_scale.cpp`, `core/resolution_scale.h` | Pure: each step's size and tier, the picture's lines on a display, the best step, the help text ([section 8](#resolution-scale-2026-12-17)). |
| Draw layer | `core/draw_imgui.cpp` | Our draw API on Dear ImGui's `ImDrawList` and font atlas. The only file that knows ImGui's drawing calls. No ImGui widgets, windows or navigation are used. |
| Input map | `input/input_map.h`, `input/input_map.cpp` | Pad (by position) and keyboard → the source console's controls (section 6). Used by the game and by the input test. |
| SDL adapters | `sdl/overlay_sdl3.cpp`, `sdl/overlay_sdl2.cpp` | Turn SDL events and gamepad state into core input. Build one. |
| Backends | `metal/overlay_metal.mm`, `vulkan/overlay_vulkan.cpp` | Render the draw data on the frame just before present. Every port builds the Metal one; the Vulkan one (`shared/vulkan`) is used by none. |
| Third party | `third_party/imgui` (MIT), `fonts/` (Roboto, Apache-2.0) | Kept at one version across ports. The font is compiled in. |
| Tests | `tests/` | Headless core and input-map tests, and compile checks of each backend and adapter. |

**Threads.** SDL events arrive on the main thread and go into a locked queue (at most 256). The render thread drains
it, runs the menu and draws. Table callbacks (`get`, `set`, `apply`) run on the render thread. A row that calls game
code or writes guest memory queues its change for the game thread (`overlay_post_game_job`), which the host drains at
the next game frame. Fullscreen, opening a folder and quitting are main-thread requests (`overlay_request`).

**Backends.** Metal: `overlay_present_metal(command_buffer, drawable_texture)` encodes a render pass with
`loadAction = Load` on the drawable. Vulkan: `overlay_present_vulkan(...)` records a render pass with `loadOp = LOAD`
on the swapchain image (COLOR_ATTACHMENT usage needed, TRANSFER_SRC for shots); the functions come from the renderer's
`vkGetInstanceProcAddr`. A closed menu draws nothing and costs nothing.

## 4. Host API (`overlay.h`)

| Call or hook | Who | When |
|---|---|---|
| `overlay_settings_load()` | host calls | Before the window and the game or runtime start. Builds the table, reads `settings.ini`, calls `apply(value, at_start=1)`. |
| `overlay_init()` | host calls | After the window exists. |
| `overlay_sdl_event(&e)` | host calls | For each SDL event, before the game sees it. Returns 1 if the overlay used it (`continue`). Key-ups always pass, so the game sees keys released. |
| `overlay_main_tick()` | host calls | Each main-loop pass: polls the pads, runs main-thread requests (`overlay_request(what, folder)`). Key repeat and the test script run on the render thread inside the present call, because they change menu state and call table callbacks. |
| `overlay_present_metal` / `overlay_present_vulkan` | host calls | Render thread, after the game frame, before present. |
| `overlay_input_blocked()` | host reads | 1 while the menu or the input test is open; the game's pad and key readers return neutral input (`overlay_input_read()` already does). |
| `overlay_input_map()` | host reads | The current mapping. The runtime builds its pad report from `input_map_read(...)` (section 6), so the game and the input test read the same values. |
| `overlay_host_pause(int paused)` | host provides (weak no-op default) | Called on open (1) and close (0). Pause the game here: the game's own pause, or hold the game thread at its next frame boundary. If the port cannot pause, leave the default; the About text then says "The game keeps running while this menu is open." |
| `overlay_host_quit()` | host provides | Exit Game. Must use the app's normal quit path: flush `settings.ini`, stop the game thread, release audio and GPU, exit 0. Never `exit()` from the render thread. |
| `overlay_host_fullscreen(int on)` | host provides | Main thread. |
| `overlay_host_open_folder(const char *path)` | host provides (default: `open` the path with NSWorkspace) | Main thread. |
| `overlay_host_cursor(int shown)` | host provides (weak no-op default) | Main thread, after the adapter's `SDL_ShowCursor`: 0 when the pointer goes over the game (first tick, menu closed, window focus or size changed), 1 when the menu opens. Mac host: `[NSCursor setHiddenUntilMouseMoves:shown ? NO : YES]`. See the mouse pointer rule in section 2. |
| `overlay_host_display_pixels(int *w, int *h)` | host provides (weak default: 0, unknown) | Any thread, cheap (cached). The native pixels of the display the window is on, for the Resolution Scale help ([section 8](#resolution-scale-2026-12-17)). |

## 5. Settings and paths files

- `settings.ini` in the player folder's `player/`: first line `; <title>`, then one `key=value` line per keyed row and
  per key binding (`key.<control>=<SDL key name>`). Rewritten in full on each change, through a temporary file and a
  rename.
- **The environment variable wins at start.** The start-time `apply` uses `setenv(key, value, 0)`, so a variable set by
  hand wins for that run (useful in tests). Live changes overwrite it.
- **One name for one setting, in every port** (2026-12-25): **Aspect Ratio** (not Picture), **Bloom** (not Effects), **Skip Logo Movies**
  (not Skip Logos), **Frame Rate** with the rates as choices (not "60 fps" On/Off), **Mute in Background** (silence while another app is in
  front; **Mute** is the switch that silences the game always). A changed name never changes the saved key or value.
- **Key names.** Engine rows keep the engine's prefix in every port that shares the engine (`NFSU2_GAMMA`); rows owned by
  one game use that game's prefix (`HP1_SKIP_LOGOS`).
- `paths.ini` in the player folder, written by the installer ([release-and-installer.md](release-and-installer.md#25-manifest-rollback-and-remove)): `game=`, `saves=`, `logs=`, `port_version=`,
  `installer_version=`, `installed=`. Other uses it for its folder rows and About text; the host uses it to find the
  game data. A missing file means the default layout.
- **Folder paths, in order (2026-12-14).** The port's own `OverlayGameInfo.paths` hook (optional; it fills `game`,
  `saves`, `logs` from the port's own variable, for example `<PREFIX>_GAME_DIR`, and leaves the rest NULL), then
  `paths.ini` in the player folder, then the defaults under the player folder. Before this, the core used only a
  HOME-based default, so the "Game files" row showed the wrong path in test runs that set the port's game-dir variable.
- **One log line per change (2026-12-14).** Every value change (a click, a key, Reset) writes
  `[overlay] <label> = <value>` to stderr (`<value>` is the choice's shown text). A setting audit can read the whole
  run from the log.
- **Pad variants and the player's pad (2026-12-14).** `OverlayGameInfo.pad` also takes `OV_PAD_PS1`: a PS1 game that
  reads only the digital pad (no sticks, no L3/R3, no pressure; L2/R2 are buttons). The diagram and the live test hide
  what it never reads, and a host stick gives it nothing. `OverlayGameInfo.stick_as_dpad` (default 0) lets the port opt in
  to the left stick also pressing the D-pad. `OV_PAD_PS` stays for PS2 and DualShock games. The table of a PS1 port uses
  the `P1_*` control enums.
- **Labels and prompts name the player's pad.** The diagram and the mapping table show the console's name and the
  pad's own, when they differ ("Black (RB)", "Black (R1)" on a PS4, "L (LT)"; one name when they agree). Hints and help
  text use the connected pad's family from SDL's gamepad type: Xbox 360/One A/B, LB/RB, Back + Start or View + Menu;
  PS3/PS4/PS5 Cross/Circle, L1/R1, Select + Start, Share + Options or Create + Options; Switch position-correct; unknown
  as Xbox. The logic is two pure functions (`control_label`, `pad_glyph`) with unit tests for every family. **Xbox,
  Switch, PS3 and PS5 glyphs are unit-tested but not checked on a real pad** (only a PS4 pad was at hand on
  2026-12-14). See [gamepads.md](gamepads.md#4-template-status-updated-2026-12-14).
- **The list never goes under the help panel (2026-12-15).** `menu_layout(W, H)` (pure, in `overlay_draw.cpp`) gives the
  parts: the rows area ends exactly where the help panel starts, the panel ends where the footer starts. The list scrolls
  by `scroll_to_show()` so the focused line (a row, or the focused line of the key table) is always fully inside the rows
  area, also after a window resize and after the focus left the rows and came back. Before, the first item forced the
  scroll to 0, so on a long key table (18 lines) the focused lines at the bottom were hidden. The unit tests check, for
  many window shapes, that the rows area ends above the panel and that every focus of every section is visible
  (`Core::focus_top/focus_bottom/view_bottom/help_top` are the last frame's pixels for this).
- **The help strip shows every help text in full (2026-12-15).** It was 4 lines high and dropped the rest silently (a
  long "What you will see", the About text). `menu_layout(W, H, help_lines)` now makes it as tall as the longest help
  text of the section needs (4 to 16 lines; the rows area shrinks and scrolls), measured at the strip's column width.
  The About row spreads its text over the three columns: version (and "No game files"), the port's own lines, the
  licences. The table tests check that every help text is drawn to its last word at several window sizes. Keep help
  texts short anyway: a strip of 8+ lines leaves little room for the rows.
- **Open-folder rows say what happened (2026-12-15).** The folder opens behind a full-screen game, so the core shows
  "Opened in Finder. It is behind the game window." in the footer for 4 s (`Core::notice`), and the rows' help says
  the window opens behind the game (Cmd+Tab shows it).
- **The bottom hint line** picks the longest of four wordings that fits the room left of the buttons, so it is never
  cut ("Q/E sec"); the shortest is `Enter, Esc, Q, E`. The pad hint names the east button "Back", LB "Sections" and RB "Exit / Close".

## 6. Input: mapping and the live test

The rules are in [principles.md](principles.md#gamepad-mapping). How the template does it:

- **One pad state, by position.** The SDL adapter fills `InputPad`: buttons `SOUTH EAST WEST NORTH`, `L1 R1`,
  `BACK START GUIDE`, `LSTICK RSTICK`, `DPAD_UP/DOWN/LEFT/RIGHT`, and axes `LX LY RX RY` (−1..1) plus `LT RT` (0..1).
  SDL3: `SDL_GetGamepadButton`/`SDL_GetGamepadAxis`; SDL2: `SDL_GameControllerGetButton`/`SDL_GameControllerGetAxis`.
  Never raw joystick indices. The pad's type and labels come from `SDL_GetGamepadType` and `SDL_GetGamepadButtonLabel`
  (SDL3) or `SDL_GameControllerGetType` (SDL2).
- **Console controls.** Each platform has a fixed list of controls in its own names (`input/consoles.cpp`):
  - PS1 and PS2: Cross, Circle, Square, Triangle, L1, R1, L2, R2, L3, R3, Select, Start, the D-pad and both sticks.
    PS2 face buttons, the D-pad and L1/R1/L2/R2 carry pressure.
  - Xbox: A, B, X, Y, Black, White, L, R, Back, Start, the clicks, the D-pad and both sticks. A, B, X, Y, Black,
    White, L and R are analog 0..255.
  - Xbox 360: A, B, X, Y, LB, RB, LT, RT, Back, Start, the clicks, the D-pad and both sticks.
  - PC: the list the game's input API uses (XInput: as Xbox 360; DirectInput: the buttons and axes the game was written
    for, from the game's table).
- **Default map by position.** South→Cross/A, east→Circle/B, west→Square/X, north→Triangle/Y. L1/R1 go to the
  shoulders. Triggers go to L2/R2 (PS), L/R (Xbox) or LT/RT (360). The original Xbox's Black and White go to the
  shoulders, and its triggers to L/R. A port may override this in its table, with the reason in the help text.
- **Values.** `input_map_read()` returns, for each console control, `down` (0/1), `value` (0..255) and, for sticks,
  `axis`. Triggers are scaled 0..1 → 0..255. A pressure control pressed on a digital button reads 255. Y follows the
  console's direction.
- **Stick shaping is opt-in.** `InputMap.dead_zone` (set with `overlay_set_dead_zone`): above 0 it is a radial zone, and
  the rest is stretched to the full range. At **0** each axis passes through as the pad reported it, with no circle clamp
  and no clamp in the adapter (`sdl_common.h` keeps SDL's -32768..32767 as value / 32767, so -1.00003 is possible). A
  game that has its own zone, range or curve sets 0 and leaves `stick_range` off, so the overlay never shapes it twice.
  `stick_range` (off by default) stretches each of 8 directions by the travel the pad was seen to reach there
  (`input_pad_learn`, floor 0.60), for a pad whose sticks do not reach the corners. It is a per-game engine choice,
  not a row: the runtime calls `overlay_set_stick_range(on)` once (input lock) from the game's own answer
  (`game_stick_range()` in the Xbox template ports; `RECOMP_STICK_RANGE=0|1` overrides it for an A/B run).
- **A zone change latches a held direction** (`hold_latch`): a held Right that opens a section, or a Left, Back, LB or RB
  that changes zone, does not repeat on into the new zone (it would change the first setting of the section it just
  opened). A new press acts again. A section change also drops the old rows' mouse targets.
- **Exact console conversions.** `ConsoleDef.exact` (the original Xbox): the trigger is `axis >> 7`, Y is `-1 - axis`
  and X the raw axis, as the Xbox recomp's SDL code did, so a port reads the same numbers as before. Other consoles:
  `round(level * 255)` and `-axis`, with -32768 held at -32767. A new console that must match an older code path sets
  `exact` and gets a test over every stick and trigger value (the NFSU port's `nfsu1_pad_test` is the model).
- **Keyboard, by physical key.** Key names are SDL scancode names (`SDL_GetScancodeName`): "W" is the key where QWERTY
  has W, on any layout (AZERTY included); "Return", "Keypad Enter", "Left". The table, `settings.ini` and the capture in
  Controls all use them. `sdl2_key_test` checks it with a key whose layout letter differs.
- **Key lists.** A control has any number of keys: `"Return|Keypad Enter"` in the table (`default_key`), and in
  `settings.ini` as `key.<control>=A|B`. A stick axis takes two lists: `default_key` is the positive direction and
  `default_key_neg` the negative one (`key.left_stick_x=D`, `key.left_stick_x.negative=A`; positive is the console's, so
  up on a Y that is up). A key is full travel whatever the zone says; with keys on both sides the larger count wins and
  equal counts cancel. One key may sit on several controls. In Controls, an axis row waits for two keys (the "-" key,
  then the "+" key); binding a key another control holds swaps the two.
- **Keys mode.** `overlay_set_keys_mode`: 0 off; 1 (default) the keyboard is port 0 only while no pad is connected;
  2 the keyboard is a pad of its own, port 0 without a pad, else the port after the pads; 3 the
  keyboard and the first pad are one player, both on port 0. Only mode 3 merges keys into a pad's report. The game reads a port with `overlay_input_read_game(port, out)` (up to 4 pads, the active one first),
  `overlay_input_ports()` counts them; `overlay_input_read` does not consume anything (the live test uses it).
- **Press latch.** A tap shorter than the game's read interval would be lost. Each press is noted as the event arrives
  (key down, pad button down, trigger past a third), and the game's read shows it down for `min_reads` reads (default
  2, 1..5; `overlay_set_latch(enabled, min_reads)`). Axes are not latched. A blocked read (menu open) is neutral and
  clears the latch. `post_pad` sets what the game reads at once, and input is injected under the lock, so a script step and
  a real press cannot tear a read.
- **Rumble.** The game calls `overlay_rumble(port, low, high)` from any thread; `overlay_main_tick` plays it on the pad
  behind that port (1 s, renewed by the game).
- **The live test.** Controls → "Test controller and keys" opens the test. The core reads `input_map_read()`, the same
  values the runtime turns into the game's report, and:
  - lights the console control on the diagram;
  - moves the stick dots;
  - shows the trigger levels;
  - highlights the line in the mapping table;
  - prints "The game receives: ✕ → Accelerate".

  It also names the connected pad and its layout ("DualShock 4, PlayStation layout"). Game input is blocked while it
  runs. Ways out: **hold B / Circle (east) for 1 s** (`TEST_EXIT_HOLD_MS`; the test shows a bar filling while it is held),
  Esc, a mouse click, or Back+Start (which also closes the menu). A short press of B only lights it, so that button can be
  tested too. The test's hint line and the row's help say all this. Before 2026-12-15 only Esc, a click or Back+Start
  ended it, and a player on a pad without those buttons had to close the menu.
- **Diagram.** The core draws the source console's pad (PS1/PS2, Xbox, Xbox 360) or, for a PC game without a console
  pad, a keyboard and the pad layout chosen in the game's table. Simple shapes, our own.
- **Tests** (`tests/input_map_test.cpp`):
  - every default position mapping;
  - trigger scaling 0, 0.5 and 1 to 0, 128 and 255;
  - a digital press of a pressure control reads 255;
  - the dead zone;
  - the Y direction;
  - a key binding swap;
  - zone 0 passes every value through; the exact Xbox conversion; the learned range; key lists and negative keys;
  - the press latch (a tap between two reads, the hold length, axes excluded);
  - `sdl2_key_test.cpp`: physical keys through the SDL2 adapter.

## 7. The game table (`overlay_options.h`)

```c
typedef struct OverlayRow {
  int section;                 /* OV_GRAPHICS, OV_SOUND, OV_CONTROLS, OV_TWEAKS, OV_OTHER */
  const char *group;           /* group title shown above this row when it changes, or NULL */
  const char *label;
  const char *what, *see, *risk;          /* the three help parts, plain words, all required */
  const char *const *choices; int n; int def;
  int restart;                 /* 1: read at start; shows "restart" while it differs from the running value */
  int tweak;                   /* 1: changes the original game; shows "changes game" (Tweaks rows) */
  const char *key;             /* settings.ini key, or NULL for a game-owned row */
  const char *const *values;   /* settings.ini value per choice */
  void (*apply)(int choice, int at_start);
  int  (*get)(void); void (*set)(int choice);   /* game-owned row */
  void (*action)(void); const char *action_label; /* action row */
  int  (*visible)(void);       /* NULL = always; else hide the row when 0 */
} OverlayRow;

typedef struct OverlayPaths { const char *game, *saves, *logs; } OverlayPaths;      /* NULL = not given */
typedef struct OverlayGameInfo { const char *title, *platform;
                                 int pad; /* OV_PAD_PS, OV_PAD_XBOX, OV_PAD_X360, OV_PAD_KEYBOARD, OV_PAD_PS1 */
                                 void (*paths)(OverlayPaths *out); /* optional, NULL = none */
                                 int stick_as_dpad; /* OV_PAD_PS1 only; 0 = off */ } OverlayGameInfo;
typedef struct OverlayControl { int console_control; const char *function; const char *default_key; } OverlayControl;

const OverlayRow     *overlay_game_rows(int *count);
const OverlayGameInfo *overlay_game_info(void);
const OverlayControl *overlay_game_controls(int *count);  /* what each button does in this game */
const char *const    *overlay_game_about(void);          /* extra About lines, NULL-terminated */
```

- **Row kinds.**
  - Keyed (`key` set): the core stores the value and calls `apply`.
  - Game-owned (`key` NULL, `get`/`set`): the game stores the value, and the core reads `get()` every frame.
  - Action (`action` set): runs on accept.
  - Dynamic: the core reads `n`, `choices` and `visible` every frame, so a row can rewrite its list, for example
    resolutions that fit the screen.
- **Built-in rows** the core adds itself, so every port has them the same way:
  - Controls: the diagram and mapping table, "Test controller and keys", "Keyboard keys: Reset to default".
  - Other: the folders (Game files, Saves, Logs: Open), About (title, platform, port and installer versions, install
    date, the credits of code the port really uses, "No game files are part of this port"), "All settings: Reset to
    default".
  - The game adds "Debug logging" and its own rows.
- **What goes where** is in [principles.md](principles.md#2-overlay-menu). Graphics holds display mode, aspect,
  resolution (PC) or scaling (console), effects and frame rate. Anything that changes the original game goes to Tweaks
  with `tweak = 1`.
- **Help text.** Plain words, no jargon, one sentence each. "What it does": the change. "What you will see": the
  visible effect, said honestly ("little visible difference in this game"). "Watch out": cost, side effects, "Needs a
  restart", or "None."
- **Migrating an old table.** Map each old field to the new one:
  - `page` → `section` (Display and Graphics → Graphics, Audio → Sound, Input → Controls, Advanced → Other);
  - `help` → `what`;
  - `where` → `see`;
  - write `risk`;
  - set `tweak` on rows that change the game.

### Several games in one repo

A repo with several games ([project-structure.md](project-structure.md#11-multi-game-repo)) builds one binary per game,
and each binary links one settings table: `games/<id>/options.cpp`. First used by the FlatOut (Xbox) port, 2026-12-18.

- **Shared rows, one file.** The rows that act only on the shared renderer, host and audio (display mode, scale, FPS
  counter, anti-aliasing, volume, ...) live in `games/common/engine_rows.inc`: their value lists, apply functions and one
  `ROW_<NAME>` macro per row. Each `options.cpp` includes it once, inside its own translation unit (after `COUNT`,
  `using namespace ov` and the renderer's `extern "C"` variables), and places the rows in its table where it wants them:
  `ROW_DISPLAY`, `ROW_SCALE("FO1")`. A macro with a parameter takes the game's key prefix, for keys stored per game. A
  row with a game hook stays in the game's own file.
- **Rows every Xbox port has** (2026-12-25): `ROWS_LOOK` (Sharpening, Saturation, Warmth, HDR) right after Gamma and
  Bloom, and `ROW_MUTE` after Master Volume. The table test asks for them. Steps, texts and formulas are the Xbox 360
  layer's (`nv2a_metal/picture_colour.h`; another layer can link to that file). At their own values the renderer takes the
  same pipelines as before: `tests/post/run.sh` prints a checksum of each result, equal before and after.
  HDR is off by default, experimental, and not yet judged on an HDR screen; a Mac without one keeps the ordinary drawable. It lets the brightest parts of the finished
  picture go up to twice as bright as white, menus and white text included. The Xbox layer has no dead zone rows: it hands the
  game the pad as it is, because the game applies its own dead zone (`xbox_pad.cpp`); a second one could only make it worse.
- **Each game's own rows** (its tweaks, its picture modes) and its `OverlayGameInfo` (title, platform, pad, paths hook)
  are in its `options.cpp`. Keys are per game where the value differs per game (`<GAME_PREFIX>_FPS60`).
- **One table test for every game:** `games/common/tests/table_test.cpp` is built once per game against that game's
  table (`OVERLAY_PREFIX="<GAME_PREFIX>"`) and runs the same rules: three help parts, real choices, labels and keys used
  once, choices rising left to right (`row_order_problem()`), the picture rows defaulting to the console's look. The
  host functions the rows call are stubbed in the test.
- **One audit per game:** `docs/settings-audit-<id>.md`. A shared row is proven in every game, because each game uses the shared code its own way.

## 8. What to include, and the rules

- **Every visible row works in this game,** proven in the running game: the script moves the row and the picture or the
  log changes. Use `visible` to hide a row that does nothing here, for example a frame-rate row on a game already at 60.
- **Help text never names hidden rows or another game's facts.** Re-read every line after copying a table.
- **Never tell a 4:3 game it has a 16:9 TV.** If the game asks the console for the TV's shape, answer 4:3 and let
  Aspect: Original draw bars. Games that draw real 16:9 keep the widescreen flag on.
- **Skip rows only the original console had** (region, TV system) unless the port needs them.
- **Do not clone a table and trust it.** Every inherited row is proven again in the new game.
- **Row-proof table** in the port's `docs/settings-audit-<id>.md`: one line per visible row with how it was proven (script,
  log line, A/B shot, "SDL only" for rumble felt by no one), the hidden rows and why, and the pads used for the input
  test. Re-audit before each release.

More rules, each from a fault:
- **Pause by the game's own question.** Futurama asks "is Start held" twice in a step; only the second opens the pause menu. Answer that one, once per
  opening: no pad state changes and no other use of Start sees it.
- **Decide "in a race" by the world clock.** Underground 2's intro words stay set until 3 s after the green light, so a menu opened in the countdown did
  not pause.
- **A frame rate row** is offered or taken out only after the rate of the movement was measured
  ([lessons learned](lessons-learned.md#clocks-pacing-and-speed)). A saved value of a row that was taken out must do no harm: test with such a file, in a
  window, because a run without a window reads no `settings.ini` in some ports.
- **Shared help texts** name no game's things ("road", "car") and claim nothing that depends on the scene (its samples).
- **Remapped buttons:** a control put on another button keeps its own row. With the right trigger on Square and R2 untouched, one press accelerates and
  shifts. Offer "No button" and say so in the help.
- **A controller type may be read only when a race loads** (NFS1 PS1): say so beside the row.
- **A trigger's dead zone** belongs in the shared input map, so every game has it.
- **Default keys go by the kind of game:** WASD walks in an adventure game, W and S are triggers in a racing game.
- **Sharpening:** move a pixel at most half way to its neighbours' range, else dark and bright rims appear.

Lessons from the old overlays that still hold:
- a frame-rate row was hidden where the game already ran at 60;
- a help line named a mode the game never used;
- a 120 fps help needed "Scaling 2x or less";
- a 4:3 game told it had a 16:9 TV stretched at Fit.

### Resolution Scale (2026-12-17)

Every port offers Resolution Scale 1x and up (most go to 4x or 8x). "4x" alone tells the player nothing: the row must
say what picture each step gives **in this game** and which step suits **their display**.

**What the setting is.** The port renders the game's 3D at N times the game's own render size: real extra detail, the
GPU draws N² as many pixels. It is not integer scaling (each pixel repeated, no new detail) and not DLSS/FSR
(a low-resolution frame reconstructed into a bigger one). 2D parts (HUD, menus, videos) may stay at their original
size and be stretched; the game's doc says which.

**The game's base size.** 1x is the size the game itself renders its 3D at, not the console's video output. It differs
per platform and per game (typical sizes per platform: [platforms/](platforms/)), and sometimes within a game (menus at
640×480, races at 640×240). Measure it in the running game at 1x: the render target size the port logs or the size of
an `<PREFIX>_OVERLAY_SHOT` taken at 1x before any stretch. Record it in the game's doc
([games/README.md](games/README.md#resolution-scale-table)), never guess it from the platform. PC games pick from their
own mode list (late-1990s games often 640×480); the base is the mode the port runs the game in.

**Tiers, by vertical lines** (a wider picture stays in the same tier):

| Tier | Lines | Common sizes |
|---|---|---|
| SD | 480–576 | 640×480, 720×480, 720×576, 854×480, 800×600 |
| HD 720p | 720 | 1280×720; 1280×800, 1366×768, 1600×900 |
| Full HD 1080p | 1080 | 1920×1080; 1920×1200, 2560×1080 |
| 2K QHD 1440p | 1440 | 2560×1440; 2560×1600, 3440×1440, 5120×1440 |
| 4K UHD 2160p | 2160 | 3840×2160; 4096×2160 (DCI), 3840×2400, 5120×2160 |
| 8K 4320p | 4320 | 7680×4320 |

A step gets the highest tier whose lines it reaches; from 90% of a tier's lines it is "about" that tier (1344 lines:
"about 2K QHD 1440p"); under 432 lines it is "below SD". `resolution_tier()` in the template does exactly this. The
full names are `HD 720p`, `Full HD 1080p`, `2K QHD 1440p`, `4K UHD 2160p`, `8K 4320p`. A choice label uses the short
form the players say: `HD`, `Full HD`, `2K`, `4K`, `8K` (`SD` below), "~" for "about" (`~2K`), nothing below SD
(`resolution_tier_short()`).

**The best step for a display.** The smallest step whose render height reaches the display's native lines in the
game's picture area. The picture area is the part of the screen the game fills at its own shape: a 4:3 game on a
16:9 or 16:10 screen uses the full height; a 16:9 game on a 16:10 screen uses `width × 9/16` lines. Above the best step
the picture is supersampled: smoother edges, a much higher GPU cost, little visible gain. Offer it only where the
bench shows headroom. When even the highest step does not reach the display, the highest step is the best one.

**Count native pixels, not "looks like" points.** A Retina Mac's "looks like 1470×956" is points; the panel has
more pixels (MacBook Air 13": 2560×1664). On macOS the panel's pixels are the display mode flagged
`kDisplayModeNativeFlag`; the largest mode in the list can be a scaled one (on a 16" MacBook Pro, 4112×2658 next to
the native 3456×2234, checked 2026-12-17). SDL's desktop size on macOS is in points. The host passes the native pixels
through `overlay_host_display_pixels()` (template, section 4); a version that works:

```c
#include <CoreGraphics/CoreGraphics.h>
#include <IOKit/graphics/IOGraphicsTypes.h>   /* kDisplayModeNativeFlag; link CoreGraphics and CoreFoundation */
static int display_native_pixels(CGDirectDisplayID d, int *w, int *h) {
  const void *k[] = {kCGDisplayShowDuplicateLowResolutionModes}, *v[] = {kCFBooleanTrue};
  CFDictionaryRef opt = CFDictionaryCreate(NULL, k, v, 1, &kCFTypeDictionaryKeyCallBacks, &kCFTypeDictionaryValueCallBacks);
  CFArrayRef modes = CGDisplayCopyAllDisplayModes(d, opt);
  CFRelease(opt);
  int ok = 0;
  for (CFIndex i = 0; modes && i < CFArrayGetCount(modes) && !ok; i++) {
    CGDisplayModeRef m = (CGDisplayModeRef)CFArrayGetValueAtIndex(modes, i);
    if (CGDisplayModeGetIOFlags(m) & kDisplayModeNativeFlag) {
      *w = (int)CGDisplayModeGetPixelWidth(m); *h = (int)CGDisplayModeGetPixelHeight(m); ok = 1;
    }
  }
  if (modes) CFRelease(modes);
  if (!ok) {                                   /* no native flag: the current mode's pixels */
    CGDisplayModeRef m = CGDisplayCopyDisplayMode(d);
    if (m) { *w = (int)CGDisplayModeGetPixelWidth(m); *h = (int)CGDisplayModeGetPixelHeight(m); CGDisplayModeRelease(m); ok = 1; }
  }
  return ok;
}
```

Use the display the window is on (the `NSScreenNumber` of the window's `NSScreen`; SDL3 gives the `NSWindow` as
`SDL_PROP_WINDOW_COCOA_WINDOW_POINTER`), cache the result and refresh it when the window moves to another display.
Checked on a built-in Retina panel only; **external monitors and TVs are not verified** (a TV may not flag a native
mode, then the current mode is used).

**The row.** Label "Resolution Scale". Choices rise from left to right and show step, size and tier, in the format
"Nx  W×H  tier" (two spaces; `scale_choice_label()`): `1x  640×480  SD`, `2x  1280×960  HD`, `3x  1920×1440  2K`, …
(no tier below SD; "~" when a step is within 10% under a tier: `~SD`). The three help parts follow this pattern (`<…>`
filled from the game's facts; the template builds the middle one with `scale_help()`):

| Part | Pattern |
|---|---|
| What it does | Draws the game's 3D at a multiple of its original size (`<base W×H>`): real extra detail, not a stretched picture. |
| What you will see | `<N>x = <W×H> (<full tier>).` then, when it is the best step for the display: "This is the best step for this display (`<display W×H>` pixels): the smallest step that fills its `<L>` lines."; otherwise "Best for this display (`<display W×H>` pixels): `<R>x`, the smallest step that fills its `<L>` lines." |
| Watch out | Each step costs more GPU time: `<measured limit, e.g. "8x drops below 60 fps on an M1 Pro in a race">`. Steps above the best one only smooth edges. |

With an unknown display it says "The display size is unknown, so no step is marked as best." When the highest step is
the best one: "the highest step; the display has more lines."

**The first-run step, and the smooth-60 cap.** A player who saved no choice starts at
`min(the display's best step, the game's measured cap)` (`default_scale_choice()`; the table sets the row's `def` in
`overlay_game_rows`, so Reset all goes back to it; a saved value always wins). The host must read the display's native
pixels before it loads the settings (an unknown display keeps the port's fallback, usually 2x). The cap is the highest
step this game keeps at a steady 60 fps in its heaviest scene on the slowest Mac the port supports. It is the game's own
value, `GAME_SCALE_SMOOTH_MAX` in its `game.cmake` (default 0 = not measured, no cap), passed to the options source and
the table test as a compile definition; never a constant in shared code. When the display wants more than the cap,
the help says so:

- chosen step = the cap: "This is the best step for smooth 60 fps: this display (`<W×H>` pixels) would need `<R>x` to fill
  its `<L>` lines, which drops frames in the busiest scenes."
- another step: "Best for smooth 60 fps: `<C>x`; this display ... would need ..." and, above the cap, "Steps above `<C>x`
  can drop frames there."

**How to measure the cap.** Take the heaviest segment of a long replay (the busiest room or race, found from frame
times at the default step). Under the game lock and with the replay identical to its recording each time, play that
segment at every step from 1x up and take the frame times from a run without profiling hooks. A step passes when the
99th-percentile frame time is at most 17.5 ms at 60 fps and no second of the segment drops under 57 fps. The cap is the
highest step that passes; the "Watch out" help names the first step that fails and what it dropped to (HP1 on an M1
Pro: 3x holds, 4x dropped to 55 fps in its heaviest room). Record the table of steps in the port's PORTING doc.

**Worked example 1: an Xbox game rendering 640×480 (4:3).**

| Scale | Size | Tier |
|---|---|---|
| 1x | 640×480 | SD |
| 2x | 1280×960 | HD 720p |
| 3x | 1920×1440 | 2K QHD 1440p |
| 4x | 2560×1920 | 2K QHD 1440p |
| 5x | 3200×2400 | 4K UHD 2160p |
| 6x | 3840×2880 | 4K UHD 2160p |
| 7x | 4480×3360 | 4K UHD 2160p |
| 8x | 5120×3840 | 4K UHD 2160p |

| Display | Native pixels | Picture lines (4:3) | Best step |
|---|---|---|---|
| MacBook Air 13" | 2560×1664 | 1664 | 4x (1920 lines) |
| 1440p monitor | 2560×1440 | 1440 | 3x (1440 lines, exact) |
| 4K TV | 3840×2160 | 2160 | 5x (2400 lines) |

6x to 8x on a 4K TV only smooth edges; 8x draws 2.6 times the pixels of 5x.

**Worked example 2: a PS1 game rendering 320×240 (4:3).**

| Scale | Size | Tier |
|---|---|---|
| 1x | 320×240 | below SD |
| 2x | 640×480 | SD |
| 3x | 960×720 | HD 720p |
| 4x | 1280×960 | HD 720p |
| 5x | 1600×1200 | Full HD 1080p |
| 6x | 1920×1440 | 2K QHD 1440p |
| 7x | 2240×1680 | 2K QHD 1440p |
| 8x | 2560×1920 | 2K QHD 1440p |

| Display | Native pixels | Picture lines (4:3) | Best step |
|---|---|---|---|
| MacBook Air 13" | 2560×1664 | 1664 | 7x (1680 lines) |
| 1440p monitor | 2560×1440 | 1440 | 6x (1440 lines, exact) |
| 4K TV | 3840×2160 | 2160 | 8x, the highest (1920 lines; 9x would be needed) |

**Best step by display and console.** One table for common displays, using the typical bases of each console
(PS1 320×240, PS2 640×448, Xbox 640×480 at 4:3; Xbox 360 1280×720 at 16:9). These bases are typical
([platforms/](platforms/)); a game's measured base wins, so a port's own table can differ. Each cell is the best step
and its render height, from steps 1x to 8x; "highest" means even 8x is short of the display's lines.

| Display | Native pixels | PS1 320×240 | PS2 640×448 | Xbox 640×480 | Xbox 360 1280×720 |
|---|---|---|---|---|---|
| MacBook Air 13" (M2 and later) | 2560×1664 | 7x (1680) | 4x (1792) | 4x (1920) | 2x (1440) |
| MacBook Air 15" | 2880×1864 | 8x (1920) | 5x (2240) | 4x (1920) | 3x (2160) |
| MacBook Pro 14" | 3024×1964 | 8x (1920, highest) | 5x (2240) | 5x (2400) | 3x (2160) |
| MacBook Pro 16" | 3456×2234 | 8x (1920, highest) | 5x (2240) | 5x (2400) | 3x (2160) |
| iMac 24" 4.5K | 4480×2520 | 8x (1920, highest) | 6x (2688) | 6x (2880) | 4x (2880) |
| Apple Studio Display 5K (27") | 5120×2880 | 8x (1920, highest) | 7x (3136) | 6x (2880) | 4x (2880) |
| TV HD 720p | 1280×720 | 3x (720) | 2x (896) | 2x (960) | 1x (720) |
| TV Full HD 1080p | 1920×1080 | 5x (1200) | 3x (1344) | 3x (1440) | 2x (1440) |
| TV 4K UHD 2160p | 3840×2160 | 8x (1920, highest) | 5x (2240) | 5x (2400) | 3x (2160) |
| TV 8K 4320p | 7680×4320 | 8x (1920, highest) | 8x (3584, highest) | 8x (3840, highest) | 6x (4320) |
| PC Full HD | 1920×1080 | 5x (1200) | 3x (1344) | 3x (1440) | 2x (1440) |
| PC Full HD 16:10 | 1920×1200 | 5x (1200) | 3x (1344) | 3x (1440) | 2x (1440) |
| PC "2K" / QHD | 2560×1440 | 6x (1440) | 4x (1792) | 3x (1440) | 2x (1440) |
| PC QHD 16:10 | 2560×1600 | 7x (1680) | 4x (1792) | 4x (1920) | 2x (1440) |
| PC "3K" | 2880×1800 | 8x (1920) | 5x (2240) | 4x (1920) | 3x (2160) |
| PC "3K" | 3072×1920 | 8x (1920) | 5x (2240) | 4x (1920) | 3x (2160) |
| PC 4K | 3840×2160 | 8x (1920, highest) | 5x (2240) | 5x (2400) | 3x (2160) |
| PC 4K 16:10 | 3840×2400 | 8x (1920, highest) | 6x (2688) | 5x (2400) | 3x (2160) |

- Apple's native pixels are from Apple's tech specs pages (checked 2026-12-17). The 16" figure was also read from the
  display mode on a 16" MacBook Pro. Older 13" MacBook Air (M1) and 13" MacBook Pro panels are 2560×1600: the same
  steps as "PC QHD 16:10".
- A 16:9 picture (Xbox 360) on a 16:10 screen uses `width × 9/16` lines (on a MacBook Air 13": 1440), so its step can
  be lower than the panel's height suggests.
- **Camera housing.** The MacBook Air and MacBook Pro screens above have a camera cut-out at the top; Apple's spec pages
  do not describe it. If the game's full-screen picture stays below it, the area is the 16:10 part (2560×1600,
  2880×1800, 3024×1890, 3456×2160; these are the matching macOS display sizes, not figures from Apple's specs). Only
  one cell changes: MacBook Pro 14" with Xbox becomes 4x (1920). Not checked in a running port.
- On a 4K or larger screen a 240-line PS1 game does not fill the lines even at 8x: the 1920-line picture is stretched
  the rest of the way.

The template's `tests/resolution_scale_test.cpp` checks both worked examples, the Mac rows of this table, the choice labels, the first-run step and the capped help.

**Audit.** The settings audit row of Resolution Scale proves each offered step in the running game (a shot at each
step has the stated size; the frame-time limit is measured) and names the base size it was measured from.

## 9. Testing it without a person

- `<PREFIX>_OVERLAY_SCRIPT="<seconds>:<action>,..."` with actions
  `open close up down left right accept back prev next test shot`. Times count from `overlay_init`.
  `<PREFIX>_OVERLAY_PAD="<seconds>:<button or axis>=<value>,..."` injects pad input for the input test.
- `<PREFIX>_OVERLAY_SHOT=<path prefix>` writes `<prefix><n>.bmp` (32-bit, top-down) of the **presented frame** (game,
  effects and menu). It works with the menu closed too, so README screenshots come from it.
- Shots are the stretched drawable: resample 4:3 games to 4:3 before publishing.
- After any table change, walk every section and take a shot of each:
  `<PREFIX>_OVERLAY_SCRIPT=8:open,9:shot,10:down,11:shot,12:down,13:shot,14:down,15:shot,16:down,17:shot` (the menu
  opens on the sections column, so `down` is the next section; `next` is RB and jumps to the bar, since 2026-12-18).
- `tests/` runs headless in `ctest`: the core (navigation, sections hidden when empty, values, restart tag, settings
  round trip, script parser), the input map (section 6) and the Resolution Scale help (section 8).

## 10. Adding the overlay to a port

1. `tools/kit_sync.py pull` brings `overlay/`; it is never edited in the port ([the rule](shared-code.md#the-rule)). Set `OVERLAY_BACKEND` to `metal` and
   `OVERLAY_SDL` to 2 or 3 before including `overlay/overlay.cmake` (its default is still `vulkan`). The Xbox and Xbox 360 engines do steps 1 and 3 already.
2. Write `games/<id>/options.cpp`: the game info, the controls list (functions per button, default keys), and the rows.
   Start with what you can prove.
3. Host:
   - call `overlay_settings_load()` before the window and the runtime;
   - call `overlay_init()` after the window;
   - feed every SDL event to `overlay_sdl_event()`;
   - call `overlay_main_tick()` each loop and the present function before present;
   - build the pad report from `input_map_read()`;
   - block game input with `overlay_input_blocked()`;
   - provide the pause, quit and fullscreen hooks.
4. Add the "Settings... (F1)" app menu item with Cmd+,.
5. Add the sources to CMake and to the installer's build list (one list feeds both).
6. Know what a setting really does before designing its row: read the code path.
7. Run the script over every section, run the input test with the pads you have, fill `docs/settings-audit-<id>.md`.

## 11. Older versions with another menu

All published ports are on this overlay in their current source. These menus are met only in versions that were released before, for example when an update is
tested:

- **Kit overlay before 2026-12** (Xbox, PS2, PS1 and PC ports): page tabs across the top (Display, Graphics, Audio, Input, Tweaks, Advanced), one help line
  plus a "Where" line, the same keys and `settings.ini`. Its menu design followed SpeedBreaker's, and those versions carry that credit.
- **Harry Potter 5 to 7 up to 0.1.x, and the first ports of ProStreet and Undercover:** the menu of the SpeedBreaker runtime (ImGui tab bar,
  `settings.toml`, other player folders: [Xbox 360, the old stack](platforms/xbox360.md#13-the-old-stack-speedbreaker-vulkan)). Their settings and saves are
  taken over once ([how](release-and-installer.md#taking-over-older-saves-and-settings)).
- Migration steps: [migration.md](migration.md).
