# Development

Build, run, test and release. How the parts fit together: [Architecture](architecture.md). Rules: [AGENTS.md](../AGENTS.md).

## What you need

- A Mac with Apple Silicon, macOS 15 or newer, Apple's Command Line Tools and [Homebrew](https://brew.sh).
- Your own disc image of a supported version ([game notes](games/@GAME_ID@.md#supported-discs)). <!-- one game -->
- Your own disc images of supported versions ([game notes](README.md#for-developers-and-ai-agents)). <!-- several games -->

## Build and run

From the root of the repository. Disc files go to the ignored folder `game/<id>/`.

```sh
brew install cmake ninja <!-- xbox -->
python3 -m venv .venv && .venv/bin/pip install 'capstone<6' pytest <!-- xbox -->
tools/build_deps.sh                                          # SDL into build/deps <!-- xbox -->
/usr/bin/python3 -IB mac/copy_disc.py --game @GAME_ID@ <disc image> game/@GAME_ID@ <!-- xbox -->
GAME_XBE=game/@GAME_ID@/default.xbe tools/build_release.sh @GAME_ID@   # translate and build <!-- xbox -->
HOME=<throwaway folder> tools/play.sh @GAME_ID@              # play this build <!-- xbox -->
brew install cmake ninja                                     # for SDL3, which the build makes into build/deps <!-- xbox360 -->
/usr/bin/python3 -IB mac/copy_disc.py --game @GAME_ID@ <disc image> game/@GAME_ID@ <!-- xbox360 -->
tools/build.sh @GAME_ID@                                     # translate and build, as the installer does; TRANSLATE=1: translate again <!-- xbox360 -->
tools/play.sh @GAME_ID@                                      # play this build, with a player folder of its own <!-- xbox360 -->
# TODO(port): dependencies, disc copy, build <!-- starter -->
tools/play_dev.sh                                            # build and play (adapt first) <!-- starter -->
```

## Tests

```sh
ctest --test-dir build/release/@GAME_ID@ <!-- xbox -->
RECOMP_NO_DIALOG=1 tools/smoke.sh @GAME_ID@ 75               # start the game; look at the pictures it saves <!-- xbox -->
tools/record_play.sh @GAME_ID@ <folder>                      # record; --replay compares <!-- xbox -->
tools/smoke.sh                                               # start the game (adapt first) <!-- starter -->
tests/host_test.py build/host-test                           # the window, the settings menu and a pad without a game <!-- xbox360 -->
installer/test.sh
/usr/bin/python3 -IB -m unittest discover -s tests -p 'test_*.py' <!-- starter -->
/usr/bin/python3 -IB -m unittest discover -s tests -p 'test_*.py' <!-- xbox360 -->
.venv/bin/python -IB -m unittest discover -s tests -p 'test_*.py'      # needs capstone <!-- xbox -->
```

## Diagnostics

| Variable | What it does |
|---|---|
| `@PREFIX@_NO_UI=1` | the installer without a window |
| `@PREFIX@_IMPORT_ISO`, `@PREFIX@_INSTALL_DIR`, `@PREFIX@_DATA_DIR` | its disc image, app folder, data folder |
| `@PREFIX@_ACTION` | `install`, `rebuild` or `remove` |
| `@PREFIX@_DELETE_SAVES=1` | `remove` also deletes saves and settings |
| `@PREFIX@_STOP_AFTER=<step>` | stop after an install step |
| `@PREFIX@_OVERLAY_SCRIPT="<seconds>:<action>,..."` | drive the settings menu |
| `@PREFIX@_OVERLAY_SHOT=<prefix>` | save pictures of it |
| TODO(port): the engine's and the game's own | |

With a throwaway `HOME` the installer refuses `/Applications`: set `@PREFIX@_INSTALL_DIR` too.

## Make the installer

```sh
tools/make_dmg.sh <disc image>...   # into build/dmg/; one disc per game that is ready; checks that no game code is inside <!-- xbox -->
tools/make_dmg.sh <disc image>...   # into build/dmg/; one disc per game that is ready; checks that no game code is inside <!-- starter -->
tools/make_dmg.sh <disc image> build/release/@GAME_ID@   # into build/dmg/; checks that no game code is inside <!-- xbox360 -->
```

## Release

1. Change `VERSION`, `installer/installer.json` and `CHANGELOG.md`. The newest section of the changelog becomes the release page: its form is in the
   porting kit's [release notes rules](https://github.com/sanyokkua/porting-kit/blob/main/docs/release-and-installer.md#10-release-notes).
2. `python3 tools/kit_check.py .` and `tools/publish_check.sh`.
3. In the porting kit: `/usr/bin/python3 -IB tools/docs_check.py --release <this repo>`.
4. Make the installer, install from it with a throwaway `HOME` and `@PREFIX@_INSTALL_DIR`, play.
5. Make the text of the release page, in the porting kit: `/usr/bin/python3 -IB tools/release_notes.py <this repo> <the .dmg>`.
6. Push, tag and release only after the maintainer's explicit approval.

The full list: the porting kit's [release-and-installer.md](https://github.com/sanyokkua/porting-kit/blob/main/docs/release-and-installer.md).
