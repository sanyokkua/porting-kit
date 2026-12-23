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
- **Apple's Command Line Tools** (the installer tells you how to get them);
- free disk space: about TODO(port) GB (the game's files; the translated code and its build are removed after the install);
- your own disc image (ISO) of the **TODO(port) release** of *@GAME_TITLE@*. Nothing of the game is included: the installer
  builds it on your Mac from your disc.

1. Download `@DMG_NAME@-<version>.dmg` from [Releases](https://github.com/@GITHUB_USER@/@REPO@/releases) and open it.
2. **Open @GAME_TITLE@ Installer** right from the disk image: there is no need to copy it to Applications. The installer isn't notarized by Apple, so the first time macOS refuses. Close that message (don't move it
   to the Trash), go to **System Settings > Privacy & Security**, scroll to the message about it, click **Open Anyway** and
   confirm.
3. **Drop your disc image or game folder** on the installer's window, or click to choose it. It shows what it found
   (game, region, whether this port can use it) before anything is written.
4. **Check where it goes.** The app goes to Applications, the game's files, saves and logs to
   `~/Library/Application Support/@GAME_TITLE@/`. You can change each place. Press Install.
5. The installer copies the game's files, translates the game's program and compiles it, step by step. You can stop at
   any moment; it then removes what it wrote. If Apple's Command Line Tools are missing, it tells you how to get them.
6. **@GAME_TITLE@** opens when it is ready. The installer is not a launcher: the game runs without it, so you can delete
   the disc image, the DMG and the installer afterwards (a copied installer too). To update or remove the game, open the
   installer from a DMG again: it offers Rebuild (after an update), Remove, or information about the installed game.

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

**Resolution Scale** draws the game's 3D at a multiple of its own size: real extra detail, not a stretched picture.
The menu shows the size of each step and marks the best one for your display. Above the best step the picture only
gets smoother edges, at a much higher cost.

TODO(port): the game's measured base size and the table (docs/settings-audit.md).

| Scale | Picture size | Class |
|---|---|---|
| 1x | TODO(port): base W×H | |

Best step: MacBook Air 13" (2560×1664) TODO(port), 1440p monitor TODO(port), 4K TV TODO(port). Count your display's
real pixels: on a Retina Mac that is more than the "looks like" size in System Settings.

### Saving and quitting

TODO(port): how the game saves, how to quit (Quit Game in the menu, Cmd+Q, closing the window).

### Your files

| Folder | What |
|---|---|
| `~/Library/Application Support/@GAME_TITLE@/game/` | the disc's files |
| `.../player/settings.ini` | the settings menu's choices |
| `.../logs/` | the game's logs and `install.log` |
| `.../build/` | the installer's work folder |

To remove the game, open the installer and choose **Remove**. It keeps your saves and settings unless you tick the box that
deletes them too.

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
| `games/<id>/` | everything about one game: its description (`game.json`), addresses, hooks, settings table, tests |
| `engine/` or `runtime/` | TODO(port): the runtime and where it comes from |
| `overlay/` | the settings menu (our own core, drawn with Dear ImGui; Metal or Vulkan backend; SDL2 or SDL3), font and CMake snippet |
| `installer/`, `mac/` | the installer app (SwiftUI), its config, the probe and the install steps it runs on the player's Mac (disc check, copy, build, icon, app) |
| `tools/` | the installer kit and DMG, the boot check, the dev loop, the publish check |
| `tests/` | unit tests and `dmg_no_game_code.sh`: the DMG holds no game code or data |
| `docs/` | how the port was made, where the vendored upstream came from (`upstream-patches/`), the settings audit |

The files named in `kit.lock` are shared with the other ports and come from the porting kit: a fix goes there first, never
into the copy here (`tools/kit_check.py` checks it). Everything the port is built from is in this repository; nothing is
cloned at build time. The repository and the DMG hold no game files and no translated code.

### Build from source (macOS, Apple Silicon)

```sh
# TODO(port): the real commands: dependencies, build, play, boot check <!-- not xbox -->
brew install cmake ninja <!-- xbox -->
python3 -m venv .venv && .venv/bin/pip install 'capstone<6'                        # the lifter's disassembler <!-- xbox -->
tools/build_deps.sh                                                                # SDL, into build/deps <!-- xbox -->
/usr/bin/python3 -IB mac/copy_disc.py --game @GAME_ID@ <your .iso> game/@GAME_ID@   # the disc's files <!-- xbox -->
GAME_XBE=game/@GAME_ID@/default.xbe tools/build_release.sh @GAME_ID@                # translate and build <!-- xbox -->
RECOMP_NO_DIALOG=1 tools/smoke.sh @GAME_ID@                                        # boot check <!-- xbox -->
tools/play.sh @GAME_ID@                                                            # play this build <!-- xbox -->
tools/make_dmg.sh <disc>...   # the installer DMG, one disc per ready game for its check (tests/dmg_no_game_code.sh)
tools/publish_check.sh   # before a push: no game files, nothing large, no secrets
```

**Diagnostics.** The installer, headless: `@PREFIX@_NO_UI=1` with `@PREFIX@_IMPORT_ISO=<image or folder>`,
`@PREFIX@_INSTALL_DIR=<folder>`, `@PREFIX@_DATA_DIR=<folder>`, `@PREFIX@_ACTION=install|rebuild|remove`,
`@PREFIX@_STOP_AFTER=<step id>`. The overlay: `@PREFIX@_OVERLAY_SCRIPT="<seconds>:<action>,..."`,
`@PREFIX@_OVERLAY_PAD=...` and `@PREFIX@_OVERLAY_SHOT=<prefix>`.

## Thanks

To everyone whose work this is built on:

| Project | Author | What it gives this port | License |
|---|---|---|---|
| [NFSU2Deadware](https://github.com/LeoDeadware/NFSU2Deadware) | LeoDeadware | the DMG no-game-code test (`tests/dmg_no_game_code.sh`) adapts its checks | MIT | <!-- not xbox -->
| [xboxrecomp](https://github.com/sp00nznet/xboxrecomp) | sp00nz | the Xbox translator and runtime | MIT | <!-- xbox -->
| [xemu](https://github.com/xemu-project/xemu) | xemu team | the sound chip in xboxrecomp | LGPL-2.1-or-later | <!-- xbox -->
| [nfsu1-sw](https://github.com/antoxa2584x/nfsu1-sw) | antoxa2584x | how an Xbox game is translated; lifter and runtime fixes | no license file; used with credit under this project's GPL-3.0-or-later | <!-- xbox -->
| [nfsu2-ios](https://github.com/myUdav4iik/nfsu2-ios) | myUdav4iik | generic engine changes, as far as they remain | as above | <!-- xbox -->
| [nfsu1-android](https://github.com/cherepavel/nfsu1-android) | cherepavel | ideas behind runtime fixes (nothing copied) | GPL-3.0-or-later | <!-- xbox -->
| [reUndr-ps5](https://github.com/bystritskiy/reUndr-ps5) | bystritskiy | the idea of the disc check by section digests (nothing copied) | MIT | <!-- xbox -->
| [Capstone](https://github.com/capstone-engine/capstone) | Capstone team | reads the x86 code for the translator | BSD-3-Clause | <!-- xbox -->
| [SDL](https://github.com/libsdl-org/SDL), [sdl2-compat](https://github.com/libsdl-org/sdl2-compat) | SDL team | window, input, controllers, sound | Zlib | <!-- xbox -->
| [Dear ImGui](https://github.com/ocornut/imgui) | Omar Cornut | the settings menu's drawing | MIT |
| TODO(port) | | the runtime and the recompiler | | <!-- not xbox -->

The license texts are in [LICENSES/](LICENSES/) and in the installer (`Contents/Resources/kit/licenses/`); details in
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## License

GPL-3.0-or-later as a whole ([LICENSE](LICENSE), [NOTICE](NOTICE)) while it holds GPL code. Files headed
`SPDX-License-Identifier: MIT` (the installer, the settings menu) are MIT ([LICENSES/MIT.txt](LICENSES/MIT.txt)).
The vendored files keep their authorship; where they came from is in
[docs/upstream-patches/](docs/upstream-patches/), and this project's changes are in its history. **If you reuse this code,
keep the credit to those projects and their links.**

## Legal notice

Unofficial fan project, not affiliated with or endorsed by the game's developers or publishers or by @PLATFORM_COMPANY@.
TODO(port): the game's and franchise's trademarks and their owners. @PLATFORM_TRADEMARK@. This repository and its releases
contain no game code and no game data: you need your own legally obtained copy of the game, and the game is built from it
on your own Mac.
