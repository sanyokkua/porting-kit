# AGENTS.md: @GAME_TITLE@ (@PLATFORM_NAME@) for Mac

Instructions for AI agents and developers. Players: see [README.md](README.md).

## This port

| | |
|---|---|
| Game ids | the folders in `games/` |
| Platform, engine | @PLATFORM_NAME@, TODO(port) |
| Version, state | see `VERSION`; TODO(port): released or not |
| Default branch | `main` |
| Variables | `@PREFIX@_*`; TODO(port): the engine's |
| Sibling ports | TODO(port): same game engine or same shared code |
| GitHub description | @GAME_TITLE@ (@PLATFORM_NAME@) as a native Apple Silicon Mac app. Unofficial, no game files. |
| GitHub topics | `macos` `apple-silicon` `static-recompilation` `recompilation` `game-port` TODO(port): platform, series, game |

## Read before you work

1. [docs/README.md](docs/README.md): all documents. Always read the notes of the game you work on (`docs/games/<id>.md`): disc,
   traps, addresses.
2. [docs/troubleshooting.md](docs/troubleshooting.md): what is known to be broken.
3. [docs/development.md](docs/development.md): build, test, diagnostics. [docs/architecture.md](docs/architecture.md): how it works.
4. For the cause and evidence of an old fix: `docs/PORTING-<id>.md`. For a setting: `docs/settings-audit-<id>.md`.
5. The porting kit (https://github.com/sanyokkua/porting-kit): `docs/shared-code.md`, `docs/documentation-standard.md`,
   the files for this platform, engine and game in `docs/platforms/`, `docs/engines/` and `docs/games/`; when something fails,
   `docs/top-issues.md` and `docs/pitfalls.md`.

## Rules

- No game code or data in any commit or release (discs, executables, game files, recompiler output).
- No physics or gameplay change in the default. A setting may only make the game better; what cannot be proven is off by
  default and marked experimental. Choices rise from left to right, the original first.
- A change that can touch logic, clock, input or graphics commands: a seeded replay (once there is one) must stay
  identical before and after, and pictures at the same steps must match or each difference be explained.
- Throwaway `HOME` for every run of a built game or the installer. Never touch real saves. Never run Windows
  executables. Stop only your own processes, by id, never by name pattern.
- Own code only: no code from other ports; ideas and facts may be used. Draw with Metal directly.
- Small commits on a feature branch. No push, tag, release or repository change without the maintainer's explicit approval, each time. No
  attribution lines in commits.
- Licence: see LICENSE, NOTICE and THIRD_PARTY_NOTICES.md; keep every licence and credit.

## Shared code

- The files listed in `kit.lock` are the porting kit's and are **never edited here**.
- A shared fix goes into the kit first, with its test, then to all ports in batches (the kit's `tools/kit_sync.py pull`).
  `tools/kit_check.py` stops a push or a DMG while a shared file differs.
- This repo owns: `games/<id>/`, `installer/installer.json`, `installer/icon.svg`, `docs/`, README, CHANGELOG, VERSION, licences and notices.
- It also owns its `engine/`, `mac/`, `tools/`, `tests/` and `games/common/`, next to the kit's files in them. <!-- starter -->

## Commands

From the repo root; disc files go to an ignored folder. More: [docs/development.md](docs/development.md).

```sh
GAME_XBE=game/@GAME_ID@/default.xbe tools/build_release.sh @GAME_ID@   # lift and build <!-- xbox -->
tools/relift.sh @GAME_ID@                                    # full lift again, stub check, rebuild <!-- xbox -->
ctest --test-dir build/release/@GAME_ID@ <!-- xbox -->
RECOMP_NO_DIALOG=1 tools/smoke.sh @GAME_ID@ 75               # boot check with frame dumps <!-- xbox -->
HOME=<scratch> tools/play.sh @GAME_ID@                       # play this build <!-- xbox -->
/usr/bin/python3 -IB mac/copy_disc.py --game @GAME_ID@ <disc image> game/@GAME_ID@ <!-- xbox360 -->
tools/build.sh @GAME_ID@                                     # translate and build; TRANSLATE=1: translate again <!-- xbox360 -->
tools/play.sh @GAME_ID@                                      # play this build, player folder in the build folder <!-- xbox360 -->
tests/host_test.py build/host-test                           # window, menu, pad and quit with a stand-in for the console <!-- xbox360 -->
tools/smoke.sh                                               # boot gate (adapt first) <!-- starter -->
tools/play_dev.sh                                            # build and play (adapt first) <!-- starter -->
installer/test.sh
/usr/bin/python3 -IB -m unittest discover -s tests -p 'test_*.py' <!-- starter -->
/usr/bin/python3 -IB -m unittest discover -s tests -p 'test_*.py' <!-- xbox360 -->
.venv/bin/python -IB -m unittest discover -s tests -p 'test_*.py'      # needs capstone <!-- xbox -->
tools/make_dmg.sh <disc image>                               # installer DMG, checked for game code <!-- xbox -->
tools/make_dmg.sh <disc image>                               # installer DMG, checked for game code <!-- starter -->
tools/make_dmg.sh <disc image> build/release/@GAME_ID@       # installer DMG, checked for game code <!-- xbox360 -->
python3 tools/kit_check.py .
tools/publish_check.sh                                       # before every push
```

## Traps

- Look at the smoke test's frame dumps: a run can pass and still draw the wrong picture. <!-- xbox -->
- Look at the smoke test's frame dumps: a run can pass and still draw the wrong picture. <!-- starter -->
- A kernel function the runtime lacks answers 0 and logs its name once ("is not there yet"): read the log of a first run. <!-- xbox360 -->
- A replay counts as progress only while it is identical to its recording.
- One lift at a time, also across games: the toolkit's intermediate output folders are shared. <!-- xbox -->
- After a lift: `RECOMP_GEN_DIR="$PWD/build/gen/@GAME_ID@" .venv/bin/python tools/stubcheck.py @GAME_ID@` (no stub may be real code). <!-- xbox -->
- TODO(port): traps of this repo. Traps of one game go to its game notes.

## Done means

Go through this list before you say that a piece of work is done:

- [ ] **Proven:** the problem was reproduced before the fix and is gone after it, at the reported place, in several runs. The evidence
      is in `docs/PORTING-<id>.md`.
- [ ] **Checked:** tests, `tools/kit_check.py` and `tools/publish_check.sh` pass.
- [ ] **This repo's docs are right:** changelog, player guide, troubleshooting, game notes, settings audit, `.recomp*.json`; the
      README only when a player notices the change. Which file for what: the kit's `docs/documentation-standard.md`, section 10.
- [ ] **The porting kit has what you learned:** each finding and fix another port can use, in the kit's `docs/games/`,
      `docs/engines/`, `docs/platforms/`, `docs/top-issues.md` or `docs/lessons-learned.md`. Do it now, not at the end of the project.
- [ ] **Cleaned up:** your build folders, logs, captures, copies of game files, worktrees and merged branches are gone, and
      `git status` is empty. Not yours, or not sure: leave it and say so. Never delete disc images, saves or recordings.
- [ ] **Reported:** what was not checked, and which branches are not pushed.
