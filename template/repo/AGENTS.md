# AGENTS.md: @GAME_TITLE@ (@PLATFORM_NAME@) for Mac

## What it is

*@GAME_TITLE@* (@PLATFORM_NAME@) as a native Apple Silicon macOS app by static recompilation. The player supplies their
own disc image.

- Ids: the folders in `games/`; game variables `@PREFIX@_*`. TODO(port): title id, engine, SDK.
- Version: see `VERSION`; TODO(port): say which version is released.
- Status: TODO(port): one line.

## Read first

- [README.md](README.md): known issues and limits.
- [docs/PORTING.md](docs/PORTING.md): cause, fix and evidence for every step.
- [docs/settings-audit.md](docs/settings-audit.md): every settings row and its proof.
- The porting kit (https://github.com/sanyokkua/porting-kit): `docs/shared-code.md` and `docs/platforms/`.

## Shared code

- The files listed in `kit.lock` are the porting kit's and are **never edited here**.
- A shared fix goes into the kit first, with its test, then to all ports in batches (the kit's `tools/kit_sync.py pull`).
  `tools/kit_check.py` stops a push or a DMG while a shared file differs.
- This repo owns: `games/<id>/`, `installer/installer.json`, `docs/`, README, CHANGELOG, VERSION, licences and notices.
- It also owns its `engine/`, `mac/`, `tools/`, `tests/` and `games/common/`, next to the kit's files in them. <!-- not xbox -->

## Commands

From the repo root; disc files go to an ignored folder. Check the options at the top of each script.

```sh
python3 -m venv .venv && .venv/bin/pip install 'capstone<6' pytest   <!-- xbox -->
tools/build_deps.sh                                          # dependencies -> build/deps <!-- xbox -->
python3 mac/copy_disc.py --game @GAME_ID@ <disc image> game/@GAME_ID@ <!-- xbox -->
GAME_XBE=game/@GAME_ID@/default.xbe tools/build_release.sh @GAME_ID@   # lift and build <!-- xbox -->
tools/relift.sh @GAME_ID@                                    # full lift again, stub check, rebuild <!-- xbox -->
ctest --test-dir build/release/@GAME_ID@ <!-- xbox -->
RECOMP_NO_DIALOG=1 tools/smoke.sh @GAME_ID@ 75               # boot check with frame dumps <!-- xbox -->
HOME=<scratch> tools/play.sh @GAME_ID@                       # play this build <!-- xbox -->
tools/record_play.sh @GAME_ID@ <dir>                         # record; --replay compares (needs a step lock) <!-- xbox -->
tools/smoke.sh                                               # boot gate (adapt first) <!-- not xbox -->
tools/play_dev.sh                                            # build and play (adapt first) <!-- not xbox -->
installer/test.sh
python3 -IB -m unittest discover -s tests -p 'test_*.py'
tools/make_dmg.sh <disc image>                               # installer DMG, checked for game code <!-- xbox -->
tools/make_dmg.sh                                            # installer DMG (adapt first) <!-- not xbox -->
python3 tools/kit_check.py .
tools/publish_check.sh                                       # before every push
```

## Traps

- Look at the smoke test's frame dumps: a run can pass and still draw the wrong picture.
- A replay counts as progress only while it is identical to its recording.
- One lift at a time, also across games: the toolkit's intermediate output folders are shared. <!-- xbox -->
- After a lift: `RECOMP_GEN_DIR="$PWD/build/gen/@GAME_ID@" tools/stubcheck.py @GAME_ID@` (no stub may be real code). <!-- xbox -->
- TODO(port): the few traps of this game that are not in docs/PORTING.md.

## Hard rules

- No game code or data in any commit or release (discs, executables, game files, recompiler output).
- No physics or gameplay change in the default. A setting may only make the game better; what cannot be proven is off by
  default and marked experimental. Choices rise from left to right, the original first.
- A change that can touch logic, clock, input or graphics commands: a seeded replay (once there is one) must stay
  identical before and after, and pictures at the same steps must match or each difference be explained.
- Throwaway `HOME` for every run of a built game or the installer. Never touch real saves. Never run Windows
  executables. Stop only your own processes, by id, never by name pattern.
- Own code only: no code from other ports; ideas and facts may be used. Draw with Metal directly.
- Small commits on a feature branch. No push, tag, release or repository change without the owner's OK, each time. No
  attribution lines in commits.
- After a piece of work, update README (status, known issues), CHANGELOG, the porting log and the kit's game notes.
- Licence: see LICENSE, NOTICE and THIRD_PARTY_NOTICES.md; keep every licence and credit.
