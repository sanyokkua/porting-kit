# @GAME_TITLE@ for Mac

*@GAME_TITLE@*, the @PLATFORM_NAME@ version, ported to run natively on Apple Silicon Macs.

**Version 0.0.1** (not released yet; [Releases](https://github.com/@GITHUB_USER@/@REPO@/releases)). TODO(port): one honest paragraph:
what was played and for how long, what is not checked, the frame rate on a named Mac. No claims that were not measured.

## What it is

The game's own program, translated into C/C++ and compiled for your Mac. It is not an emulator: there is no virtual
@PLATFORM_NAME@, the game runs as a normal Mac app, with the disc's own levels, voices, music and movies. A runtime stands in
for the console (its kernel, graphics chip, audio, controllers), with a settings menu over the game.

TODO(port): who made the pieces this is built on (a bullet each, with links), as the real ports do. This is their port as
much as yours.

- It is an experiment, worked on when time allows; it is **not actively supported**.
- Apple Silicon and **macOS 15 or newer** only, and only the **TODO(port): region and platform** disc.

How it was made, step by step: [docs/PORTING.md](docs/PORTING.md). Changes per version: [CHANGELOG.md](CHANGELOG.md).

## Install and play

You need:
- an **Apple Silicon Mac** (M1 or newer) with **macOS 15 or newer**;
- **Apple's Command Line Tools** (the installer offers to install them);
- free disk space: about TODO(port) GB (the game's files; the translated code and its build are removed after the install);
- your own disc image (ISO) of the **TODO(port) release** of *@GAME_TITLE@*. Nothing of the game is included: the installer
  builds it on your Mac from your disc.

1. Download `@REPO@-<version>.dmg` from [Releases](https://github.com/@GITHUB_USER@/@REPO@/releases), open it and drag
   **@GAME_TITLE@ Installer** to Applications.
2. **Open it.** The installer isn't notarized by Apple, so the first time macOS refuses. Close that message (don't move it
   to the Trash), go to **System Settings > Privacy & Security**, scroll to the message about it, click **Open Anyway** and
   confirm.
3. **Apple's Command Line Tools.** The game is compiled with them. If they aren't installed, macOS offers to install them:
   click Install, and the installer goes on by itself when they are there.
4. **Choose your disc image.** The installer copies the game's files into
   `~/Library/Application Support/@GAME_TITLE@/game`, checking them against the supported disc, translates the game's
   program and compiles it. This is done once, and a window shows how far it is.
5. **@GAME_TITLE@** is put in Applications (in `~/Applications` when Applications isn't writable) and opens. Play it from
   there. You can delete the disc image and the installer afterwards; opening the installer again offers Play or Rebuild.

The app's icon is made from the game's own title image on your disc.

### Controls

TODO(port): a controller works as on the console; the keyboard table (key -> controller button).

### The settings menu

| | Controller | Keyboard and mouse |
|---|---|---|
| Open and close | **Back + Start** together | **F1** (on a MacBook **fn+F1**) or **Cmd+,** |
| Choose a setting | D-pad or left stick up/down | arrows up/down, or the mouse |
| Change it | D-pad or left stick left/right, **A** | arrows left/right, Return, or click the arrows |
| Change page | **LB / RB** | Q / E |
| Close | **B** | Esc |

While the menu is open the game gets no input. Under the list, the chosen setting says what it does and when it applies.
At the bottom: **Reset page**, **Close** and **Quit Game**.

TODO(port): the table of pages and rows (generate it from the options file; keep it equal to docs/settings-audit.md).

| Page | Setting | Choices (default in bold) | What it does |
|---|---|---|---|

### Saving and quitting

TODO(port): how the game saves, how to quit (Quit Game in the menu, Cmd+Q, closing the window).

### Your files

| Folder | What |
|---|---|
| `~/Library/Application Support/@GAME_TITLE@/game/` | the disc's files |
| `.../player/settings.ini` | the settings menu's choices |
| `.../logs/` | the game's logs and `install.log` |
| `.../build/` | the installer's work folder |

To remove the game, delete **@GAME_TITLE@** from Applications and that folder.

### Known limits

TODO(port): what was not played, what is slow, what is not supported (other regions, other discs). Honest and specific.

## Screenshots

TODO(port): the game's own frames, in `docs/screenshots/`.

## How it works

TODO(port): the console, what a Mac lacks, and what replaces it: the program translated once (recompiler), the runtime
(kernel, GPU, audio, input), the hand-written parts for this game with a link to the log.

## Architecture

### From your disc to the app (once, when you install)

```mermaid
flowchart LR
    ISO["your disc image<br/>(@PLATFORM_NAME@)"] -->|"import, check every file"| GAME["the disc's files<br/>Application Support"]
    GAME -->|"main executable"| RC["recompiler<br/>(in the kit, arm64)"]
    RC --> SRC["the game's code as C/C++"]
    SRC --> CLANG["clang<br/>(Command Line Tools)"]
    KIT["installer kit: the runtime as compiled objects,<br/>libraries"] --> CLANG
    GAME -->|"title image"| ICON["the app's icon"]
    CLANG --> APP["@GAME_TITLE@.app"]
    ICON --> APP
```

### The repository

| Folder | What |
|---|---|
| `engine/` or `runtime/` | TODO(port): the vendored runtime (upstream + your patches) |
| `overlay/` | the settings menu (Dear ImGui; Metal or Vulkan backend), its options table, font and CMake snippet |
| `installer/`, `mac/` | the installer app and the scripts it runs on the player's Mac (disc import and check, build, icon, app) |
| `tools/` | the installer kit and DMG, the LGPL source archive, the boot check, the dev loop, the publish check |
| `tests/` | unit tests and `dmg_no_game_code.sh`: the DMG holds no game code or data |
| `docs/` | how the port was made, where the vendored upstream came from (`upstream-patches/`), the settings audit |

Everything the port is built from is in this repository; nothing is cloned at build time. The repository and the DMG hold no
game files and no translated code.

### Build from source (macOS, Apple Silicon)

```sh
# TODO(port): the real commands
tools/play_dev.sh        # build and play in a throwaway HOME
tools/smoke.sh           # boot check
tools/make_dmg.sh        # the installer DMG, checked by tests/dmg_no_game_code.sh
tools/publish_check.sh   # before a push: no game files, nothing large, no secrets
```

**Diagnostics.** The installer: `@PREFIX@_IMPORT_ISO=<iso>`, `@PREFIX@_INSTALL_DIR=<folder>`, `@PREFIX@_NO_UI=1`,
`@PREFIX@_BUILD_JOBS=<n>`. The overlay: `@PREFIX@_OVERLAY_SCRIPT="<seconds>:<action>,..."` and `@PREFIX@_OVERLAY_SHOT=<prefix>`.

## Thanks

To everyone whose work this is built on:

| Project | Author | What it gives this port | License |
|---|---|---|---|
| [NFSU2Deadware](https://github.com/LeoDeadware/NFSU2Deadware) | LeoDeadware | the installer model, kit and icon scripts the series adapts | MIT |
| [Dear ImGui](https://github.com/ocornut/imgui) | Omar Cornut | the settings menu's drawing | MIT |
| [SpeedBreaker](https://github.com/SpeedBreakerProject) | project(u) and contributors | the settings menu's design | GPL-3.0-or-later |
| TODO(port) | | the runtime and the recompiler | |

The license texts are in [LICENSES/](LICENSES/) and in the installer (`Contents/Resources/kit/licenses/`); details in
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## License

GPL-3.0-or-later ([COPYING](COPYING), [NOTICE](NOTICE)). The vendored files keep their authorship; where they came from is in
[docs/upstream-patches/](docs/upstream-patches/), and this project's changes are in its history. **If you reuse this code,
keep the credit to those projects and their links.**

## Legal notice

Unofficial fan project, not affiliated with or endorsed by the game's developers or publishers or by @PLATFORM_COMPANY@.
TODO(port): the game's and franchise's trademarks and their owners. @PLATFORM_TRADEMARK@. This repository and its releases
contain no game code and no game data: you need your own legally obtained copy of the game, and the game is built from it
on your own Mac.
