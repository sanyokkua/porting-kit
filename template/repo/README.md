<p align="center"><img src="docs/screenshots/@GAME_ID@/logo.webp" alt="@GAME_TITLE@ title screen" width="640"></p> <!-- one game -->

# @GAME_TITLE@ for Mac

*@GAME_TITLE@* (@PLATFORM_NAME@, TODO(port): year) as a native app for Apple Silicon Macs. <!-- one game -->
TODO(port): number of games and series (@PLATFORM_NAME@, years) as native apps for Apple Silicon Macs. <!-- several games -->

**[Download](https://github.com/@GITHUB_USER@/@REPO@/releases/latest)** · [Install](#install) · [Controls and settings](#controls-and-settings) · [Player guide](docs/player-guide.md) · [Problems?](docs/troubleshooting.md)

> [!IMPORTANT]
> This is an unofficial fan project, made in free time. No game files are included: you need your own copy of the game. <!-- one game -->
> This is an unofficial fan project, made in free time. No game files are included: you need your own copy of each game. <!-- several games -->

| | | <!-- one game -->
|---|---| <!-- one game -->
| Game | @GAME_TITLE@ | <!-- one game -->
| Developer, publisher | TODO(port) | <!-- one game -->
| Year, genre | TODO(port) | <!-- one game -->
| Ported from | @PLATFORM_NAME@, TODO(port): disc version | <!-- one game -->
| Runs on | Macs with Apple Silicon (M1 or newer), macOS 15 or newer | <!-- one game -->
| Status | **In development**, version 0.0.1 | <!-- one game -->
| | Game | Year | Developer | Status | More | <!-- several games -->
|---|---|---|---|---|---| <!-- several games -->
<!-- each game -->
| <img src="docs/screenshots/@GAME_ID@/logo.webp" alt="@GAME_TITLE@ title screen" width="160"> | @GAME_TITLE@ | TODO(port) | TODO(port) | In development | [Game notes](docs/games/@GAME_ID@.md) | <!-- several games -->
<!-- end -->
 <!-- several games -->
Publisher: TODO(port). Ported from: @PLATFORM_NAME@. Runs on Macs with Apple Silicon (M1 or newer) and macOS 15 or newer. Version 0.0.1. <!-- several games -->

## About

TODO(port): the game in one or two sentences: what you do in it, its modes.

This port turns the original @PLATFORM_NAME@ program into a Mac program. It is not an emulator. An installer on your Mac builds the game from your own disc image. The levels, music and movies come from your disc, and the game plays the same as on the @PLATFORM_NAME@.

What is added:

- TODO(port): up to six short points, before the next two, for example: sharper picture, up to N times the original resolution;
- a settings menu over the game;
- any controller that macOS supports, or the keyboard.

The project is worked on when there is free time, so answers and fixes can take a while.

## Screenshots

TODO(port): remove the rows of pictures that do not exist yet (names: the porting kit's docs/documentation-standard.md, section 6).
TODO(port): leave only the first game's block open. <!-- several games -->

<!-- each game -->
<details open><summary>@GAME_TITLE@</summary> <!-- several games -->
 <!-- several games -->
| | |
|---|---|
| ![The main menu](docs/screenshots/@GAME_ID@/01-menu-main.webp) | ![TODO(port): what the picture shows](docs/screenshots/@GAME_ID@/02-gameplay-TODO.webp) |
| Main menu | TODO(port): caption |
| ![TODO(port): what the picture shows](docs/screenshots/@GAME_ID@/03-gameplay-TODO.webp) | ![The settings menu open over the game](docs/screenshots/@GAME_ID@/04-settings-graphics.webp) |
| TODO(port): caption | Settings menu |
 <!-- several games -->
</details> <!-- several games -->

<!-- end -->
**The macOS security warning.** It comes once, when you open the installer ([what to do](docs/troubleshooting.md#macos-blocks-the-installer)). The picture is an example: your installer has another name.

<img src="docs/screenshots/macos/2-open-anyway.webp" width="260" alt="macOS asks whether to open the installer, with the buttons Open Anyway and Done">

**Resolution Scale**, the same place:

| 1x (original) | 2x | 4x |
|---|---|---|
| ![The scene at 1x](docs/screenshots/@GAME_ID@/compare-scale-1x.webp) | ![The scene at 2x](docs/screenshots/@GAME_ID@/compare-scale-2x.webp) | ![The scene at 4x](docs/screenshots/@GAME_ID@/compare-scale-4x.webp) |

**Aspect Ratio**, the same place:

| 4:3 (original) | 16:9 | 16:10 (MacBook screen) | <!-- xbox -->
| 4:3 (original) | 16:9 | 16:10 (MacBook screen) | <!-- starter -->
| 16:9 (original) | 16:10 (MacBook screen) | 21:9 | <!-- xbox360 -->
|---|---|---|
| ![The scene in 4:3](docs/screenshots/@GAME_ID@/compare-picture-4x3.webp) | ![The scene in 16:9](docs/screenshots/@GAME_ID@/compare-picture-16x9.webp) | ![The scene in 16:10](docs/screenshots/@GAME_ID@/compare-picture-16x10.webp) | <!-- xbox -->
| ![The scene in 4:3](docs/screenshots/@GAME_ID@/compare-picture-4x3.webp) | ![The scene in 16:9](docs/screenshots/@GAME_ID@/compare-picture-16x9.webp) | ![The scene in 16:10](docs/screenshots/@GAME_ID@/compare-picture-16x10.webp) | <!-- starter -->
| ![The scene in 16:9](docs/screenshots/@GAME_ID@/compare-picture-16x9.webp) | ![The scene in 16:10](docs/screenshots/@GAME_ID@/compare-picture-16x10.webp) | ![The scene in 21:9](docs/screenshots/@GAME_ID@/compare-picture-21x9.webp) | <!-- xbox360 -->

## Install

**You need:**

- a Mac with Apple Silicon and macOS 15 or newer;
- your own disc image (ISO) of the **TODO(port): region** @PLATFORM_NAME@ version. Other versions do not work; <!-- one game -->
- TODO(port) GB of free disk space; <!-- one game -->
- your own disc image (ISO) of the game, in the version shown in the table; <!-- several games -->
- Apple's free Command Line Tools. The installer tells you if they are missing and how to get them.

| Game | Version that works | Free disk space | <!-- several games -->
|---|---|---| <!-- several games -->
<!-- each game -->
| @GAME_TITLE@ | TODO(port) | TODO(port) GB | <!-- several games -->
<!-- end -->

**Steps:**

1. Download [`@DMG_NAME@.dmg`](https://github.com/@GITHUB_USER@/@REPO@/releases/latest/download/@DMG_NAME@.dmg), always the newest version, and open it. What is new and the checksum: [Releases](https://github.com/@GITHUB_USER@/@REPO@/releases/latest).
2. Open the installer in the window that appears. macOS blocks it the first time, because the app is not checked by Apple. Close the message, open **System Settings > Privacy & Security**, scroll down and click **Open Anyway** ([steps with pictures](docs/troubleshooting.md#macos-blocks-the-installer)).
3. Drop your disc image on the window. The installer shows which game it found. Click **Continue**.
4. Check the folders, click **Install** and wait. It takes about TODO(port) minutes on an TODO(port): Mac.
5. Play. **@GAME_TITLE@** is in your Applications folder. <!-- one game -->
5. Play. The game is in your Applications folder. Open the installer again to add another game. <!-- several games -->

**First start:** it is quick, because the installer has already prepared the graphics (shaders). After an update of macOS the game prepares them again before its menu, once. It takes about TODO(port): measured time and Mac; a busy Mac takes longer. <!-- xbox360 -->
 <!-- xbox360 -->
To update, download the new installer, open it and choose **Rebuild**. To remove the game, open the installer and choose **Remove**. Your saves are kept unless you choose to delete them. More: [Player guide](docs/player-guide.md#update-and-remove).

## Controls and settings

| Action | Controller (Xbox / PlayStation) | Keyboard |
|---|---|---|
| TODO(port): the six to ten main actions | | |
| **Open the settings menu** | **Back + Start** (Share + Options) | **F1** or **Cmd+,** |

On a MacBook, press **fn+F1**.

The settings menu opens over the game, and most changes work at once. Each setting has a short explanation.

| Section | What you can change |
|---|---|
| Graphics | TODO(port) |
| Sound | TODO(port) |
| Controls | TODO(port) |
| Tweaks | TODO(port) |
| Other | open the folders with game files, saves and logs; reset all settings |

All settings, saves and folders are described in the [Player guide](docs/player-guide.md).

## Known issues

- TODO(port): up to five that a player will meet, each with what to do.

Full list and solutions: [Troubleshooting](docs/troubleshooting.md).

## Build the installer yourself

You need the items from [Install](#install), plus [Homebrew](https://brew.sh).

```sh
git clone https://github.com/@GITHUB_USER@/@REPO@.git
cd @REPO@
# TODO(port): the real commands: dependencies, disc copy, build <!-- starter -->
brew install cmake ninja <!-- xbox360 -->
/usr/bin/python3 -IB mac/copy_disc.py --game @GAME_ID@ <your disc image> game/@GAME_ID@ <!-- xbox360 -->
tools/build.sh @GAME_ID@ <!-- xbox360 -->
brew install cmake ninja <!-- xbox -->
python3 -m venv .venv && .venv/bin/pip install 'capstone<6' <!-- xbox -->
tools/build_deps.sh <!-- xbox -->
/usr/bin/python3 -IB mac/copy_disc.py --game @GAME_ID@ <your disc image> game/@GAME_ID@ <!-- xbox -->
GAME_XBE=game/@GAME_ID@/default.xbe tools/build_release.sh @GAME_ID@ <!-- xbox -->
tools/make_dmg.sh <your disc image> <!-- xbox -->
tools/make_dmg.sh <your disc image> <!-- starter -->
tools/make_dmg.sh <your disc image> build/release/@GAME_ID@ <!-- xbox360 -->
```

Repeat the disc copy and the build for each game, and give `make_dmg.sh` one disc image per game. <!-- several games -->

The last command writes the installer (`.dmg`) into `build/dmg/`. Each step, tests and debugging: [Development](docs/development.md).

## What is in this repository

| Folder | What is inside |
|---|---|
| `games/@GAME_ID@/` | code and settings made for this game | <!-- one game -->
| `games/` | code and settings made for each game | <!-- several games -->
| `engine/` | the replacement for the @PLATFORM_NAME@: system, graphics, sound, controllers |
| `overlay/` | the settings menu |
| `installer/`, `mac/` | the installer and the steps it runs on your Mac |
| `tools/`, `tests/` | build tools and checks |
| `docs/` | documentation |

| Document | For |
|---|---|
| [Player guide](docs/player-guide.md) | all controls and settings, saves, folders, update, remove |
| [Troubleshooting](docs/troubleshooting.md) | known issues, solutions, how to report a problem |
| [Architecture](docs/architecture.md) | how the port works |
| [Development](docs/development.md) | build, run, test, release |
| [Game notes](docs/games/@GAME_ID@.md) | supported disc and checksums, facts about the game, fixes | <!-- one game -->
| [All documents](docs/README.md) | the full list, with the notes about each game |
| [Changelog](CHANGELOG.md) | what changed in each version |

This port is made with the [porting kit](https://github.com/sanyokkua/porting-kit), shared by all ports in this series.

## Credits

| Project | Author | Used for | License |
|---|---|---|---|
| TODO(port) | | translating the @PLATFORM_NAME@ program and running it on a Mac | | <!-- starter -->
| [xboxrecomp](https://github.com/sp00nznet/xboxrecomp) | sp00nz | translating the Xbox program and running it on a Mac | MIT | <!-- xbox -->
| [xemu](https://github.com/xemu-project/xemu) | xemu team | sound chip | LGPL-2.1-or-later | <!-- xbox -->
| [Capstone](https://github.com/capstone-engine/capstone) | Capstone team | reading the Xbox program | BSD-3-Clause | <!-- xbox -->
| [SDL](https://github.com/libsdl-org/SDL), [sdl2-compat](https://github.com/libsdl-org/sdl2-compat) | SDL team | window, sound, controllers | Zlib | <!-- xbox -->
| [XenonRecomp](https://github.com/hedge-dev/XenonRecomp) | hedge-dev and contributors | translating the Xbox 360 program | MIT (its disassembler GPL-2.0-or-later) | <!-- xbox360 -->
| [Xenia](https://github.com/xenia-canary/xenia-canary) | Ben Vanik and contributors | reading the Xbox 360 program | BSD-3-Clause | <!-- xbox360 -->
| [simde](https://github.com/simd-everywhere/simde) | simde contributors | vector instructions of the translated program | MIT | <!-- xbox360 -->
| [FFmpeg](https://ffmpeg.org) | FFmpeg team | decoding the game's sound | LGPL-2.1-or-later | <!-- xbox360 -->
| [SDL3](https://github.com/libsdl-org/SDL) | SDL team | window, sound, controllers | Zlib | <!-- xbox360 -->
| [Dear ImGui](https://github.com/ocornut/imgui) | Omar Cornut | drawing the settings menu | MIT |
| [Roboto](https://fonts.google.com/specimen/Roboto) | Google | font of the settings menu | Apache-2.0 |

Full list with license texts: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## License

The project is under the [MIT license](LICENSE), except the sound chip files from xemu, which are under [LGPL-2.1-or-later](LICENSES/LGPL-2.1-xemu.txt). Details: [NOTICE](NOTICE). The license covers this project's code only, not the game. <!-- xbox -->
The project as a whole is under [GPL-3.0-or-later](LICENSE). The files written for this project are under [MIT](LICENSES/MIT.txt). Details: [NOTICE](NOTICE). The license covers this project's code only, not the game. <!-- starter -->
The project is under the [MIT license](LICENSE). The translator, a build tool of its own, holds one GPL part and one LGPL part. Details: [NOTICE](NOTICE). The license covers this project's code only, not the game. <!-- xbox360 -->

## Legal notice

This project is not affiliated with or endorsed by TODO(port): publisher and rights holders, or @PLATFORM_COMPANY@. TODO(port): *Name* is a trademark of its owner, one sentence each. @PLATFORM_TRADEMARK@. All other trademarks belong to their owners.

This repository and its downloads contain no game code and no game files. You need your own legally obtained copy of the game. Please do not ask for game files.
