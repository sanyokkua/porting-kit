# Project structure of a port repo

Every port is one self-contained git repo. Everything the build needs is in it (the upstream is vendored); no game
files and no generated code are ever committed. Start from `../template/` ([../template/README.md](../template/README.md)).

Related: [release-and-installer.md](release-and-installer.md), [licensing-and-credits.md](licensing-and-credits.md),
[settings-overlay.md](settings-overlay.md), [process.md](process.md).

## 1. Layout

```text
<port>/
  README.md  CHANGELOG.md  VERSION  LICENSE  NOTICE  THIRD_PARTY_NOTICES.md  .gitignore
  LICENSES/            one licence text per dependency
  engine/ or runtime/  the vendored upstream runtime/host + your changes (Xbox: engine/, Xbox 360: runtime/)
  recomp/              recompiler glue: config, symbol lists, seeds, generated-code checks (not the output)
  thirdparty/          vendored tools and libraries (recompiler, extract-xiso, ffmpeg sources, ...)
  patches/             patches applied to thirdparty/ (recompiler, ffmpeg)
  config/              per-game recompiler config (TOML) and tables
  installer/           the kit's installer app (Package.swift, Sources/, Tests/), installer.json, probe, install_steps.sh;
                       ports not yet migrated: install.sh, clt.sh, progress.js
  overlay/             the kit's overlay: core/, input/, sdl/, metal/ or vulkan/, <game>_options.cpp, third_party/imgui, fonts/
  mac/                 build_game.sh, assemble_app.sh, make_icon.sh and the disc copy step (Xbox: copy_disc.py,
                       xdvdfs.py, xbe_check.py; other platforms write their own)
  games/<id>/          what belongs to one game (section 11)
  kit.lock             which files are the kit's shared code, and from which commit (shared-code.md)
  tools/               kit.py, make_dmg.sh, publish_check.sh, smoke.sh, make_source_archive.sh, build_deps.sh
  tests/               dmg_no_game_code.sh, unit tests, instruction tests
  scripts/             setup and build helpers (setup_tools.sh, build_ffmpeg.sh; in the SpeedBreaker tree also macos/build_deps.sh)
  docs/
    PORTING.md         step-by-step log of the port (what, why, how it was proven)
    settings-audit.md  per-row proof table of the overlay and the pads used for the input test (finished ports keep it in PORTING.md);
                       also the game's measured base render size and its Resolution Scale table
    upstream-patches/  how each vendored upstream was made (README.md + patch files)
    dmg/               read-me-first.txt (shown in the DMG window)
    screenshots/       README images (webp)
```

Names vary by platform (`engine/` for the shared Xbox engine, `runtime/` for the Xbox 360 runtime); keep the roles.
A port that is built on another port starts from a copy of that port's tree and says so in `docs/upstream-patches/`.

## 2. What to commit and what to ignore

| Commit | Ignore |
|---|---|
| Your source, vendored upstream, patches, configs | Disc images, game files, the game's executable |
| Installer and kit scripts, tests | Recompiler output (generated C/C++), per-game survey dumps |
| Licences, NOTICE, docs, screenshots (webp) | Build output, DMGs, source archives |
| Hashes and manifests (file names + SHA-256) | Logs, frame dumps, captured shaders, bug-report zips |
| Small generated tables you wrote by hand | Virtualenvs, caches, `.DS_Store` |

Never commit or publish game data, discs, the game's executable (`.xbe`, `.xex`, ELF) or recompiler output. Run the
tests from a scratch working directory so dev runs do not write ini files and saves into git.

### Sample `.gitignore`

```gitignore
# Game data is NEVER committed. Players supply their own disc.
/game
/game-*
private/
# Disc images and executables
*.iso
*.xiso
*.cue
*.bin
*.BIN
*.img
*.mdf
*.xbe
*.xex
*.xexp
*.xcp
*.elf
*.ELF
# Game archives and media (extend per game: what is on the disc)
*.big
*.hog
*.rpk
*.sdt
*.mus
*.mad
*.geo
*.vp6
*.wmv
*.xmv
*.bik
*.pdb

# Generated recompiler output (from the player's own executable)
/ppc
/ppc-*
/engine/gen/
/gen/
/survey/

# Build output and packages
/build/
/build-*/
out/
.cache/
*.o
*.a
*.tar.xz
*.dmg
*.dSYM/
xcuserdata/

# Third-party tool builds; the tools/ scripts of the project itself are tracked
/tools/*
!/tools/kit.py
!/tools/make_dmg.sh
!/tools/publish_check.sh
!/tools/make_source_archive.sh
!/tools/smoke.sh
!/tools/play_dev.sh
!/tools/run_watch.sh

# Frame dumps and captured shaders (they are game data)
*.ppm
*.pfm
*.bmp

# Logs and bug reports (a report holds a screenshot of the game)
*.log
logs/
*-bug-report-*.zip

# Scratch and local state
/upstream/
/mirror/
/work/
.venv/
__pycache__/
*.pyc
.DS_Store
```

Notes:

- The `*.bin` and `*.bmp` rules also catch files you want; add `!path/to/file` exceptions and run
  `tools/publish_check.sh` to see what is tracked.
- `/tools/*` ignored wholesale needs the `!` exceptions for the kit scripts, or they never reach the repo.
- Keep extensions in step with the DMG test's file patterns ([release-and-installer.md](release-and-installer.md)).

## 3. Vendoring the upstream

1. **Pristine import first.** Export the upstream at a known commit or tag (`git archive` into a scratch folder), add it
   as one commit ("Import <upstream> at <commit>, unmodified"). Do not mix your edits into that commit.
   A trick for a subfolder: `git --work-tree=<scratch> add engine`.
2. **Then your own edits**, in small commits. `git log -- engine/` then shows exactly what you changed.
3. **Record how it was made** in `docs/upstream-patches/README.md`: upstream URL, commit or version, licence, what was
   removed (tests, docs, large assets), what was patched and why. Keep patch files for vendored third-party tools in
   `patches/`.
4. **No clone or fetch at build time.** The repo builds from itself. A pinned download of a dependency's source release is
   only for `build_deps.sh`, with a recorded SHA-256.
5. Keep per-file provenance headers ([licensing-and-credits.md](licensing-and-credits.md)). Copy code in; do not fork.
6. When one fix is useful to sibling ports on the same engine, backport it and record it in each CHANGELOG.

## 4. Naming

- **Game env prefix:** one short upper-case prefix for everything the game owns: `<GAME>_OVERLAY_SCRIPT`,
  `<GAME>_SKIP_LOGOS`, installer switches `<GAME>_IMPORT_ISO`, `<GAME>_INSTALL_DIR`, `<GAME>_NO_UI`.
- **Engine prefix kept:** when the engine is shared with other ports, its variables keep their original prefix in every
  port (a renamed variable breaks the next backport).
- Repo and folder names: prefer `<game>-<platform>-port` (most ports; older ones differ, for example
  `speedbreaker-prostreet`, `nfs-hp2-ps2-port`). If the GitHub repo name differs from the folder, grep and fix every
  link before the release build.
- App name, bundle id, DMG name and player folder come from the game's title and are set once in the kit.
- A game ported for more than one platform in the kit's repos (for example Need for Speed Porsche Unleashed on PC and
  PS1) gets its platform in the title: `<title> (PC)`, `<title> (PS1)`. App name, window title and player folder then
  differ, and so must the bundle ids (`io.github.<owner>.<repo>.<id>` with the repo name per platform). Without it,
  installing one port replaced the other's app and mixed both games' files in one `game/` folder (NFS PC and PS1,
  2026-12-09). A test in each repo checks that no title or bundle id is shared with the sibling repo. Renaming a
  title of a released or played port: on the first start under the new name, copy (never move) the player data
  (`saves/`, `player/`) from the old-name folder, only when its `game/` holds this platform's game, and log why not
  otherwise.
- Tags: `v<version>` (`<game>-v<version>` where tags would clash).

## 5. Player folder

This is the one table of the player folder; other pages link here.

`<Game>` is the app's name; it ends in the platform (`<title> (PC)`) when the game exists on several platforms in the
kit's repos (section 4).

| Path under `~/Library/Application Support/<Game>/` | Content |
|---|---|
| `install.json` | The installer's manifest: versions, source, targets, every path it created ([release-and-installer.md](release-and-installer.md#25-manifest-rollback-and-remove)) |
| `paths.ini` | Where the game data, saves and logs are (the player may move them at install), plus versions; read by the game and the overlay |
| `game/` | The extracted disc (and, in ports not yet migrated, an install marker); may be elsewhere, see `paths.ini` |
| `player/` | The program's working directory: `settings.ini` (and any upstream ini) |
| `saves/` | The runtime's saves area (in the Xbox ports the game's own saves live under `game/`, as on the console's drive) |
| `cache/` | Shader and pipeline caches and similar |
| `logs/` | Log file when not started from a terminal; `install.log` |
| `build/` | The installer's work folder (the build's copy of the game's code; emptied after a successful install, refilled by Rebuild) |

Shader caches that are never shipped may live under `~/Library/Caches/<Game>/`. Ports on the SpeedBreaker Xbox 360 runtime
differ: ProStreet and Undercover use `SpeedBreaker <Game>/`; the Harry Potter Xbox 360 ports use `<full game title>/` with
`game/`, `save/`, `settings.toml`, `logs/` and `build/` ([platforms/xbox360.md](platforms/xbox360.md)).

Made by the host at start; `README.md` lists each file under "Your files". Test in a throwaway `HOME` and never touch a
real player's saves (copy them).

## 6. README structure

Every port's README uses these sections, in this order:

1. **Title** and a one-paragraph summary.
2. **What it is:** the game, the platform it came from, how it was ported (recompiled, not emulated), what is and is not
   included, status.
3. **Install and play:** needs (Apple Silicon, macOS version, CLT), steps, the Gatekeeper step (Open Anyway), update/Rebuild.
   - **Controls:** a table for pad and keyboard.
   - **The settings menu:** pages, rows and defaults in a table.
   - **Saving and quitting.**
   - **Your files:** the player folder.
   - **Known limits.**
4. **Screenshots:** a 2x2 grid of webp images (menu, movie, gameplay, settings).
5. **How it works:** short, plain.
6. **Architecture:** Mermaid diagrams.
   - *From your disc to the app* (once, at install).
   - *While you play* (threads, renderer, audio, input).
   - *The repository:* a folder table.
   - *Build from source (macOS, Apple Silicon).*
7. **Thanks:** credits ([licensing-and-credits.md](licensing-and-credits.md)).
8. **License:** one line plus pointers.
9. **Legal notice:** the short text.

Diagnostics (log location, how to make a bug report) go under "Your files" or a short section after "Known limits".

## 7. CHANGELOG and VERSION

- `VERSION` holds one line, `0.1.0`. Bump it with each release; the app and the installer read it.
- `CHANGELOG.md`: newest first, `## <version> (<date>)`, plain player-facing lines ([release-and-installer.md](release-and-installer.md)
  section 10). An "Unreleased" section collects changes after a release. Two ports that share a repo-wide changelog name
  it `CHANGELOG-<game>.md`.

## 8. Git practice

- Small commits, one idea each; feature branches for risky work; keep the default branch releasable.
- Check the default branch name (`main` or `master`) before pushing.
- Push over SSH (`git@github.com:...`) **only after the repo owner approves.** Release only on an explicit go-ahead.
- Commit only your own files when several agents work in one tree; give each agent its own build directory.
- Never commit secrets, game data, or generated code. Never force-push a shared branch.

## 9. The kit's `work/` folder

This documentation kit has a `work/` folder at its root. It is ignored by git. Use it as scratch space:

```text
porting-kit/
  docs/  template/  ...        tracked
  work/                        ignored
    upstream-<name>/           cloned upstream projects to read and copy from
    discs/                     your own disc images (never committed)
    <new-port>/                the new port repo, built from ../template/repo
```

1. Clone upstream projects into `work/`; read them, do not edit them.
2. Put your own disc images in `work/discs/`.
3. Create the new port repo in `work/<new-port>/` from the template, vendor the upstream into it (section 3), and work
   there. It has its own git history and its own remote.
4. Build and test from a scratch working directory; use a throwaway `HOME`.
5. When you learn something general (a pitfall, a platform fact, a better check), write it back into this kit's `docs/`
   ([pitfalls.md](pitfalls.md), [platforms/](platforms/), [games/README.md](games/README.md)), not only into the port.

## 10. Several games in one repo (PS1 route)

The general layout for several games of any platform is in [section 11](#11-multi-game-repo).

When games share a recompiler and a runtime (the PS1 route: one R3000A recompiler, one hardware runtime), one repo can
hold several. The first one is a PS1 repo with its first game; the layout below is what it uses.

```text
<port>/
  recomp/                  the shared recompiler
  runtime/                 the shared runtime (CPU, HLE BIOS, hardware, host)
  games/<id>/              one folder per game: recomp.json (seeds, hooks), hooks.c, main.c, disc.json (title,
                           serial, boot executable name, SHA-1)
  docs/RESEARCH-<id>.md    research dossier per game (phases 0-1)
  docs/PORTING-<id>.md     port log per game
  docs/settings-audit.md   one table per game (a game's rows differ)
```

- **One build is one game:** `cmake -DGAME=<id> -DEXE=<boot executable from the player's disc>`; the generated C goes to
  the build folder and is never committed. Name the CMake variables with the repo's prefix.
- **One installer, many discs:** the installer hashes the boot executable (SHA-1) of the chosen disc image and matches it
  against every `games/<id>/disc.json`; the match picks the game folder to generate and build. An unknown hash is refused
  with the list of supported discs.
- **Shared code changes need every game's gate:** a runtime fix is checked in each game that has a smoke or determinism
  gate before it is committed ([../AGENTS.md](../AGENTS.md) "engine/runtime fixes ... are checked in the other ports").
- **Player folder and app name:** one app and one player folder per game, or one for the repo with a folder per game;
  decide before the first release and say it in the README "Your files". (Open in the first PS1 port: the installer is not
  built yet, 2026-12-04.)
- Put hooks and per-game facts in the game's folder, never in `runtime/`; the runtime exposes small setters
  (`hw_set_widescreen`, `hw_set_cd_speed`) that hooks call ([platforms/ps1.md](platforms/ps1.md)).
- Changelog: one `CHANGELOG-<game>.md` per game, or one shared file with a section per game.

## 11. Multi-game repo

Several games of one platform that share the engine can live in one repo with one overlay, one installer and one DMG.
First used by the FlatOut (Xbox) port, two games, 2026-12-18. It works for any platform and any number of games; the
PS1 route (section 10) is the same idea with its own build. Start one with
`template/scripts/new_port.sh --games <id>[=<Title>],... <RepoName> "<Installer title>" <PREFIX> <platform>`.

```text
<port>/
  engine/                  the shared engine and host: names no game (a test greps it for game names)
  overlay/  installer/  mac/  tools/  tests/   shared, as in a single-game repo
  games/common/            what every game's settings table shares:
    engine_rows.inc        the rows that act only on the shared renderer, host and audio
    tests/table_test.cpp   the table test, built once per game against that game's table
  games/<id>/              one folder per game:
    game.json              id, title, disc, prefix, bundle_id, ready, not_ready_message, the executable check, copy
                           list, space_needed_mb (read by the probe and by tools/make_dmg.sh)
    game.cmake             what the build adds for this game: target <id>_recomp, env prefix, sources, options.cpp
    options.cpp            the game's settings table; includes ../common/engine_rows.inc
    hooks, lifter inputs, the game's own tests (tests/test_*.c)
  docs/PORTING-<id>.md  docs/RESEARCH-<id>.md  docs/settings-audit[-<id>].md   one per game
```

- **One binary per game.** `cmake -S engine -B build/<id> -DGAME=<id>` builds `<id>_recomp`; without `-DGAME` only
  the shared tests build. Each game has its own app, bundle id, env prefix and player folder
  (`~/Library/Application Support/<game title>/`).
- **Game facts stay in `games/<id>/`.** The engine exposes small hooks; a game's addresses, tables and patches never go
  into `engine/`. A shared fix is checked in every game before it is committed.
- **One installer for all games:** `installer.json` schema 2 lists the games; the probe answers which one a disc is
  ([release-and-installer.md](release-and-installer.md#221-one-installer-several-games-schema-2)).
- **`"ready": true`** in `game.json` puts a game in the DMG (`tools/make_dmg.sh`, `tools/kit.py --game <id>`,
  `tests/dmg_no_game_code.sh` with one disc per game). A game that is not ready is still listed, so the probe can say
  "not finished yet" instead of "unknown game".
- **Version and changelog:** one `VERSION` and one `CHANGELOG.md` for the repo (the installer's version); under each
  version a `### <game title>` section per game and a `### Repo` section for shared changes.
- A single-game repo has no `games/` folder and an `installer.json` schema 1; the same scripts work for both.

