# Principles: installer, overlay, own code, licence

The rules every port follows, new or old. This file is the single source; other files link here and give the
details. Adopted 2026-12-14. Ports made before that date are migrated to them one by one
(see [Migration](#5-migration-of-existing-ports) and [migration.md](migration.md)).

Related: [release-and-installer.md](release-and-installer.md) (installer detail), [settings-overlay.md](settings-overlay.md)
(overlay detail), [licensing-and-credits.md](licensing-and-credits.md) (notices).

## 1. Installer

One installer app, the same in every port, our own code (SwiftUI, prebuilt in the DMG; it holds no game code).
The game-specific work (disc check, recompile, compile, assemble) stays in the port's scripts, which the app runs and
whose progress it shows. It is not a launcher: it runs from the DMG (copying it to Applications is optional), is needed
only to install, update (Rebuild) or remove, and the installed game never needs it, so a copied installer is safe to
delete. Every port's player guide, DMG read-me and the installer's first and last screens say this.

| Screen | What it must do |
|---|---|
| **Choose** | A normal macOS window titled "<Game> Installer". Drop a disc image **or** a folder of unpacked game files on it, or click to pick one in the native open panel (files and folders). |
| **What we found** | Show what was read: game name, path, SHA (of the file the port checks), region and edition, platform, size. Say plainly whether this port can use it. If not, say why and what is expected (supported regions, editions, image types). For a folder: the files expected, the files found, the files missing. |
| **Where it goes** | Show the four targets: the app (default `/Applications`), the game data (default `~/Library/Application Support/<Game>/game`), saves and logs (default in the same player folder). Each has **Reveal in Finder** (the nearest existing folder when the target does not exist yet) and **Change...**. Change is offered for every target unless the port cannot work from another place; then the row says why. Show the space needed and free. |
| **Installing** | An overall progress bar and a step list (check disc, copy files, translate code, compile, build app, finish), each step with its state (waiting, running, done, failed) and time. **Stop** at any moment: it asks once, then rolls back what this run wrote. |
| **Done / failed** | Done: Play, Reveal app, Close. Failed: the step that failed in plain words, Show log, Copy details, Close. A failure also rolls back. |
| **Already installed** | When the installer finds an earlier install it offers: **Remove** the game (app, game data, build; saves kept unless the player ticks them), **Reinstall / Rebuild** (shown as recommended when this installer is newer, with what changed since the installed version), **Show info** (installed port version, the installer version that made it, this installer's version, what changed between them, paths, date, disc SHA), **Close** without changes. |

Rules:

- **Close or cancel works on every screen.** Nothing is written before the player presses Install. Quitting during
  install is Stop.
- **Rollback is exact.** The installer writes an install manifest (`install.json` in the player folder: versions,
  paths, disc SHA, every file and folder it created). Stop, failure, Remove and Reinstall use it; they never delete what
  the installer did not create. Saves and settings are kept unless the player asks otherwise.
- **The installer is the same in every port.** A port gives a config (title, prefix, platform, accepted disc hashes and
  regions, expected files, default paths, steps) and its step scripts. It does not fork the app.
- **Headless mode stays** for tests (`<PREFIX>_NO_UI=1`, `<PREFIX>_IMPORT_ISO`, `<PREFIX>_INSTALL_DIR`).
- **Plain words.** Every message says what happened and what the player can do, without jargon.

## 2. Overlay menu

One in-game menu for the port's settings, the same layout in every port, filled per game. The game's own menus stay
for the game's own options.

```
+--------------------------------------------------------------+
| <Game> · <platform> port · v<port version> (installer v<x>)  |  header
+--------------+-----------------------------------------------+
| Graphics     | Setting name            <  value  >           |
| Sound        | Setting name            <  value  >           |
| Controls     | ...                                           |
| Tweaks       |-----------------------------------------------|
| Other        | What it does / effect / possible problems     |  help of the chosen row
+--------------+-----------------------------------------------+
| hints                              [Exit Game] [Close Menu]  |  bottom bar
+--------------------------------------------------------------+
```

- **Header:** game name, source platform, port version and the installer version that built it.
- **Left:** sections in this order: Graphics, Sound, Controls, Tweaks, Other. A section with no rows is hidden.
- **Right:** the rows of the chosen section, label and value; under them, the chosen row's help.
- **Bottom:** Exit Game and Close Menu, plus the input hints.
- **See-through:** the panel is semi-transparent, so a change (resolution, effect, brightness) shows behind it at once.
  Text always stays readable: the panel behind text is dark enough for any game frame (about 85% opaque), while the
  rest of the screen is only lightly dimmed.
- **Pause:** opening the menu pauses the game where the port can (the game's own pause, or holding the game thread at
  the frame boundary). Where it cannot, the menu says so in Other and the game input stays blocked.
- **Navigation:** keyboard, mouse and gamepad each reach every section, row and button. Same keys in every port: open
  with Back+Start, F1 or Cmd+,; close with the same keys, or Esc or B from the sections column. Three zones (sections,
  rows, the Exit Game / Close Menu bar): LB (Q) jumps to the sections, RB (E) to Close Menu, Back goes one zone up. The
  mouse pointer is hidden over the game at once (also when the mouse is still, through the host's `overlay_host_cursor`)
  and shown only while the menu is open.
- **Help on every row,** in simple, non-technical words: what it does, what the player will see, what can go wrong
  (for example "may cause stutter on older Macs", "needs a restart").
- **Values rise from left to right:** the original, lowest or off value is on the left, and quality goes up to the right
  (Off → On, 1x → 2x → 3x → 4x, 30 → 60 → 120 → Unlimited). Every port's table test checks it with
  `row_order_problem()` ([settings-overlay.md](settings-overlay.md)).
- **Resolution Scale shows what the player gets.** Each step reads "Nx  W×H  tier" (`2x  1280×960  HD`), the help names
  the best step for this display, and the first run starts at the lower of that step and the game's measured smooth-60
  cap (`GAME_SCALE_SMOOTH_MAX`). Details: [settings-overlay.md](settings-overlay.md#resolution-scale-2026-12-17).
- **Close Menu** hides the menu and returns to the game with no input leaking into it.
- **Exit Game** asks once, then quits through the same path as the app's normal quit: settings saved, threads stopped,
  audio and GPU released, no crash on the way out.
- **Every visible row works in this game,** proven in the running game, and has its help text. The port's row-proof
  table lists both ([settings-overlay.md](settings-overlay.md)); the scripted overlay test walks every section.

What each section holds (include a row only if it works in this game):

| Section | Rows |
|---|---|
| **Graphics** | Window / fullscreen. Aspect (4:3, 16:9, 16:10, ...). Resolution: original or custom (mostly PC games). Scaling: original, 2x, 3x, 4x... (console games, and PC games without their own resolution option). Effects the source allows (CRT, bloom, HDR, smoothing...). Frame rate: show FPS, 30 / 60 / 120 / unlimited, VSync. |
| **Sound** | Volume. Stereo / mono where it makes sense. Sound tweaks (turn parts off, fixes). |
| **Controls** | Keyboard to gamepad mapping for console games. Custom gamepad mapping. Each mapping shows the button **and what it does in this game** ("Cross: accelerate"). Mouse where the game can use it. A diagram of the source console's controller (PS1, PS2, Xbox, Xbox 360 pad), or for PC games the layout chosen per game. |
| | **Test controller and keys:** a live test on the same page. Every button press, stick move and trigger pull lights up the matching part of the diagram and the mapping table, and shows what the game receives ("✕ → Accelerate", "triggers 128 / 0 of 255"). It shows the values **after** the port's mapping, the same values the game reads, so the player sees that their pad reaches the game as expected. Game input is blocked while the test runs. |
| **Tweaks** | Things that change the original game: skip intros and videos, cheats, special settings, bug fixes that change behaviour, save tweaks. Each says it changes the original game and what may break. |
| **Other** | Debug logging. Paths of the game, saves and logs, each with Open. About: port, version, date, installer version, credits for code we really use. Anything else this port needs. |

### Gamepad mapping

The game must get the exact input it was written for, whatever pad the player connects.
The facts per pad (Xbox, Xbox 360, Xbox One, PS1 to PS5) are in [gamepads.md](gamepads.md).

- **On the Mac there is no XInput or DirectInput.** Pads reach the app through macOS (HID and the Game Controller
  framework). SDL's gamepad API turns every supported pad into one standard layout: `SDL_Gamepad` in SDL3 ports,
  `SDL_GameController` in SDL2 ports. That covers DualShock 4, DualSense, Xbox, Switch Pro and generic pads. The port
  reads only that layout, never raw joystick buttons.
- **Map by position, not by label.** The face buttons are south, east, west and north (SDL `SOUTH`/`EAST`/`WEST`/`NORTH`).
  South is ✕ on a PlayStation pad, A on an Xbox pad and B on a Switch pad. The source console's buttons are matched by
  position, so the press feels the same as on the original.
- **Give the game its own format.**
  - A console game gets its console's pad report: the PS1/PS2 button bits and analog bytes, the original Xbox's analog
    face buttons and Black/White, the Xbox 360 `XINPUT_GAMEPAD`.
  - A PC game gets what its input API expects. An XInput game gets XInput state. A DirectInput game gets the button and
    axis numbers it was written for. Write the device layout it assumes in the game's file in `docs/games/`.
- **Analog values.**
  - Triggers are scaled to the console's range (0 to 255).
  - Buttons that were pressure-sensitive (PS2 face buttons, the original Xbox's analog buttons) send full pressure when
    pressed, because SDL reports them as on or off.
  - The stick dead zone is applied once, in one place, and the overlay sets it.
  - Axis directions follow the console (check Y).
- **Show the player's own pad.** Prompts in the overlay follow the connected pad: SDL3 `SDL_GetGamepadType` and
  `SDL_GetGamepadButtonLabel` (✕○□△ or ABXY); SDL2 `SDL_GameControllerGetType`. The diagram shows the source console's
  pad, so the player sees both.
- **Keyboard and mouse** map onto the same console report as the pad, through one table that the player can change in
  Controls.
- **Proof.** Before a release, the input test is run with every pad type the tester has, at least one PlayStation-layout
  pad (for example a DualShock 4) and the keyboard. The row-proof table names the pads used.

## 3. Our own code

- **Write it ourselves where we can.** Installers, overlays, lifters, tools, scripts. Other projects are references
  and sources of ideas, not code to copy.
- **No port starts from another person's port.** The basis is this kit's shared code plus raw tools (recompilers,
  decompilers, disassemblers) and maintained libraries. Another port gives ideas and facts, never code. A port that
  still holds such code replaces it part by part, each part proven against the build before it.
- **Metal directly.** New and migrated ports draw with Apple's Metal, not through Vulkan and MoltenVK. An older renderer
  stays as the reference until the Metal one matches it in pictures, replays and measured frame times.
- **Everything is compiled ahead.** Code, shaders and pipelines are made from the player's own disc during the install, or before
  the menu with a progress bar after an update of macOS or the port. Nothing is compiled during play on purpose; what still turns up is
  logged, counted and ready at the next start. No shader data of a game is in a repository or a DMG. How on the Xbox 360:
  [platforms/xbox360.md](platforms/xbox360.md) ("Everything compiled ahead").
- **Ideas are free.** A design, a flow or a method that is not patented can be used without credit. Credit is for
  code and assets.
- **Public facts are not dependencies.** The common release of a game has the same addresses, function places, tables,
  formats and tweak values everywhere. Using them, wherever we read them, needs no credit and brings no licence.
  We take the facts and write our own files from them (or regenerate the tables with our own tools); we do not copy
  someone's source or data files whole.
- **Writing our own means writing it.** Read a reference for the idea and the facts, then write the code fresh: no
  line-by-line translation, no copied comments, names or structure. Code written that way is ours. Code that is not
  stays credited.
- **Code we really use keeps its credit and licence.** Vendored or linked code (runtimes, recompilers, libraries) is
  credited as [licensing-and-credits.md](licensing-and-credits.md) says, for as long as it is in the port.
- **A rewrite drops the credit of the code that left.** When our own code replaces someone's, their credit and
  licence text leave with it, in the same commit. Never drop a credit while their code, or code adapted from it, is
  still there.
- **Fewer dependencies.** Add a library only when writing it ourselves is clearly worse. Examples we keep: SDL (Zlib),
  Dear ImGui as the overlay's drawing layer (MIT), MoltenVK (Apache-2.0), FFmpeg (LGPL-2.1, relinkable).

## 4. Licence target: MIT

The goal is the most open licence we can reach, so anyone can reuse our code. The kit itself is MIT since 2026-12-26 (versions
published before that remain under GPL-3.0-or-later). A port stays GPL-3.0-or-later while it is built on GPL code. Until that code is replaced:

- **New code that is fully ours is MIT:** the installer, the overlay core, template scripts and tools, each file headed
  `SPDX-License-Identifier: MIT`. MIT files may sit inside a GPL port; the files stay MIT and anyone can take them,
  while the built app as a whole is GPL as long as GPL code is linked into it.
- **New dependencies are permissive** (MIT, BSD, Zlib, Apache-2.0, public domain). A GPL or LGPL dependency needs a
  written reason in the port's `docs/PORTING-<id>.md`.
- **Each port lists its GPL blockers** in `docs/PORTING-<id>.md`: the vendored GPL code that keeps it GPL. Replacing them
  with our own code is the way to MIT. When none are left, the port can move to MIT.

## 5. Migration of existing ports

- New ports start on the new installer and overlay from the template.
- Existing ports move one by one, in an order the owner sets: simpler ones first to prove the template, then the rest,
  including the SpeedBreaker Xbox 360 ports (ProStreet, Undercover, Harry Potter 5 to 7), whose own menu,
  `settings.toml` and player-folder names are a temporary exception until then. Moving a player folder or settings file
  needs a one-time migration that keeps saves and settings.
- A migrated port drops the credits of the code it no longer has (NFSU2Deadware's installer, SpeedBreaker's menu)
  and keeps every credit of code it still has.
- Until a port is migrated, its current installer, menu and credits stay as they are.
