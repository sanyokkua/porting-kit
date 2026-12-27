# Release model: the installer that builds the game on the player's Mac

A release never contains game code or data. It is a DMG with an installer app and a kit. The player picks their own disc
image; the installer checks it, recompiles the game's executable, compiles the result with the Command Line Tools
(CLT) clang, and assembles the app in `/Applications`.

**The installer is not a launcher.** It runs straight from the DMG; copying it to Applications is optional and not needed
(the read-me, the player guide and the installer's first and last screens say so). It is needed once to install
and again to update (Rebuild) or remove; the installed game never needs it. A copied installer is safe to delete
(decided 2026-12-17).

The installer is the kit's own SwiftUI app (MIT), the same in every port; the port supplies a config and its step
scripts (section 2). Ports made before 2026-12-14 still ship the older bash/JXA installer adapted from NFSU2Deadware
(MIT, by LeoDeadware) and credit it until they move ([section 2.8](#28-ports-not-yet-migrated)). The model itself (the
player's Mac builds the game from their own disc) is an idea and needs no credit. Rules: [principles.md](principles.md#1-installer).

Games and ports as examples: [games/README.md](games/README.md).
Related: [project-structure.md](project-structure.md), [settings-overlay.md](settings-overlay.md),
[testing-and-debugging.md](testing-and-debugging.md), [macos.md](macos.md).

## 1. What the DMG holds

`<Game> Installer.app` (the kit's SwiftUI installer, section 2; in ports not yet migrated the bash script
`installer/install.sh`), and a **kit**:

- the recompiler or lifter and its deps (Python lifter + capstone for Xbox; a prebuilt `XenonRecomp` for Xbox 360;
  PS2Recomp's tools for PS2);
- the runtime and host code in one of three forms:

  | Form | How it is made | Used when |
  |---|---|---|
  | **Objects** + `link.txt` + `cflags.txt` | A script (`tools/kit.py`) reads the release build's Ninja commands and copies the objects and the link line. | Large runtimes; the player only links. Build objects with **Apple's clang**, the player's compiler. |
  | **Sources** | One source list feeds both CMake (dev) and `build_game.sh` (players). | Small hosts. |
  | **Static libraries** | Built game-free, no LTO, minimum macOS, `-ffile-prefix-map`. | PS2 runtime libs. |

- SDL3 (+ the SDL2 compatibility layer if the engine needs it) built from source for the **minimum macOS** by
  `tools/build_deps.sh`; MoltenVK for Vulkan ports;
- licence texts (`LICENSES/`, each dependency's own licence);
- LGPL parts (FFmpeg, an APU emulator, libmspack) as relinkable objects or separate dylibs, with their source
  published next to the DMG (section 5).

`tests/dmg_no_game_code.sh` proves the DMG has no game code (section 8).

### Dependencies for the minimum macOS

- Homebrew libraries only run on the build Mac's macOS. Build every shipped dependency from its source release for the
  minimum macOS (15 in the finished ports) with `MACOSX_DEPLOYMENT_TARGET`, and re-sign copied dylibs
  (`codesign -f -s -`).
- Record each dependency's version, source archive and SHA-256 in a README inside the app's licences folder.
- MoltenVK may come from Homebrew if its own build targets the minimum macOS; check `otool -l` for `minos`.
- Use the CLT's `/usr/bin/python3` (3.9) for generators; its output was checked byte-identical to newer Pythons.

## 2. The installer app

A SwiftUI app of our own (`shared/common/installer/`, MIT). It is built at release time with the Command Line Tools'
Swift (`installer/build_installer.sh`, arm64, minimum macOS 15) and shipped prebuilt in the DMG as `<Game> Installer.app`.
It holds no game code. The app is the same in every port. A port gives it a config and two programs, a **probe** and
an **install script**, and puts all game-specific logic in them. Mockup:
[mockups/installer-and-overlay.html](mockups/installer-and-overlay.html).

### 2.1 Screens

| Screen | Content | Buttons |
|---|---|---|
| Choose | Drop zone for a file or folder; click or Choose… opens the open panel (files and folders, the config's extensions) | Close |
| What we found | The probe's result: name, platform, region and edition, source kind, path, hash, size; a verdict box; for a folder the expected and missing files | Choose another…, Cancel, Continue (only when the verdict is `ok`) |
| Where it goes | App, game data, saves, logs: path, Reveal (nearest existing folder), Change… (folder panel), one help line each; space needed and free; "Open the game when it is ready" | Back, Cancel, Install |
| Installing | Overall bar, the step list (waiting, running, done, failed) with times, "Show details" log | Stop… (asks, then rolls back) |
| Stopping | The same list, undoing | none |
| Done | Time taken, where things are | Show in Finder, Close, Play |
| Failed | The failed step and the script's plain message, what to do; "We removed the files this attempt wrote." | Show log, Copy details, Close, Try again |
| Already installed | Installed version and date, this installer's version, what changed (from the bundled `CHANGELOG.md`, sections newer than the installed version) | Rebuild (recommended when newer; "Reinstall" when the same), Show info, Remove…, Close |
| Remove… | What will be removed, with sizes; "Also delete my saves and settings" (off) | Cancel, Remove |

The changelog list on the Already installed screen scrolls (a legacy install lists every section, which pushed the buttons off the window) and shows an item that wraps over several lines whole, with `**bold**` and `` `code` `` rendered (fixed in the template 2026-12-16).

Every screen can be closed. Before Install, nothing is written. During install, closing the window or Cmd+Q asks the
Stop question.

### 2.2 Port config (`installer.json` in the app's Resources)

```json
{
  "schema": 1,
  "title": "Sample Racer (PS2)", "prefix": "SR", "platform": "PlayStation 2",
  "version": "0.4.0", "bundle_id": "io.github.example.sampleracer.installer",
  "accepts": { "extensions": ["iso", "bin", "cue"], "folders": true },
  "probe": "kit/bin/probe", "install": "kit/bin/install_steps.sh",
  "steps": [ { "id": "clt", "title": "Check Command Line Tools", "weight": 2 },
             { "id": "disc", "title": "Check the disc", "weight": 4 } ],
  "targets": {
    "app":   { "default": "/Applications/{title}.app", "changeable": true },
    "data":  { "default": "~/Library/Application Support/{title}/game", "changeable": true },
    "saves": { "default": "~/Library/Application Support/{title}/saves", "changeable": true },
    "logs":  { "default": "~/Library/Application Support/{title}/logs", "changeable": true }
  },
  "space_needed_mb": 4600
}
```

`{title}` expands to the title. If `/Applications` is not writable, the app default falls back to `~/Applications`.
A target that the port cannot move has `"changeable": false` and a `"why"` line, which the screen shows.

Optional `"legacy_install": { "marker": "<file>", "sha1": "<hex>", "keep": ["UDATA", "TDATA"] }` is for ports that had
the old bash installer. `marker` finds an old install (no `install.json`). `keep` lists paths relative to the data
target that hold the game's own saves (the older Xbox ports keep `UDATA` and `TDATA` inside the data folder). Paths
that are empty, absolute or contain `..` are ignored.

### 2.2.1 One installer, several games (schema 2)

One repo can port several games of one platform that share the engine, the overlay and the installer (layout:
[project-structure.md](project-structure.md#11-multi-game-repo)). Its DMG holds one installer for all of them. First used
by the FlatOut (Xbox) port, 2026-12-18; in the template since the same day.

- `installer.json` schema 2 keeps the installer-wide fields at the top (`title`, `prefix`, `platform`, `version`,
  `bundle_id`, `accepts`, `probe`, `install`, `steps`) and lists the games in `games[]`: `id`, `title`, `prefix`,
  `bundle_id`, optional `targets`, `space_needed_mb`, optional `legacy_install`. Without `targets` a game gets the
  defaults above with `{title}` = the game's title. Ids and titles must differ; an empty list is refused.
- A schema 1 file is read as a list of one game (id `""`). Single-game ports need no change.
- The probe is the installer's, not a game's. It answers `game_id` (a `games[].id`); the app then uses that game's
  targets, player folder, `install.json`, `paths.ini` and legacy marker. A `game_id` the config does not list is refused
  as unreadable ("This installer may be damaged").
- A known game whose port is not finished: the probe answers `not_ready` with a message; Continue stays off. In the
  FlatOut repo each `games/<id>/game.json` has `"ready"` and `"not_ready_message"`.
- The install script gets `PORT_GAME=<id>` (not set with schema 1).
- The copy step copies only the top-level names in `games/<id>/game.json` `"copy"` (each must be on the disc; the Xbox
  update files `update.xbe`, `dashupdate.xbe`, `$SystemUpdate` never). A game that keeps its data as loose files at the
  disc root (Chamber of Secrets: about 1,000 `.geo`/`.gdt`/`.snd`/`.xmv` files) sets `"copy_rest": true`: the `copy`
  names are still required, and the rest of the root is copied too. Add the game's own data types to
  `tools/publish_check.sh` and `tests/dmg_scan.py`.
- Each game has its own app, player folder, saves and manifest. Remove and Rebuild act on one game and never touch
  another game's folders; a target inside another game's player folder is refused. The tests prove that removing one
  game leaves the other byte-identical.
- The first screen: with no game installed, Choose. With one or more installed, a list with Info, Remove… and Rebuild
  per game, and "Install another game…". Choosing a disc of a game that is installed goes to its Already installed
  screen.
- Headless: `<PREFIX>_GAME=<id>`. An install takes the game from the probe; a `<PREFIX>_GAME` that names another game is
  exit 2, an unknown id is exit 2. Rebuild and Remove need it unless exactly one game is installed (exit 2 with the
  list of ids; exit 3 when nothing is installed). With one game the variable is ignored.

### 2.3 Probe

`probe <path>` reads the image or folder (read-only, no writes anywhere) and prints one JSON object on stdout:

```json
{ "verdict": "ok", "game_id": "", "game": "Sample Racer", "platform": "PlayStation 2",
  "region": "USA (NTSC-U)", "edition": "SLUS-20000", "kind": "image", "size_bytes": 4187000832,
  "hash": { "file": "SLUS_200.00", "algo": "sha1", "value": "3f1c…" },
  "message": "", "expected": [], "missing": [] }
```

| Verdict | Meaning | Continue |
|---|---|---|
| `ok` | the disc this port supports | yes |
| `wrong_edition` | this game, another region or edition (old exit code 5) | no |
| `wrong_game` | this platform, another game (old exit code 4) | no |
| `not_platform` | not a disc of this platform (old exit code 3) | no |
| `incomplete` | a folder of this game with files missing (`missing` lists them) | no |
| `unreadable` | cannot be read (damaged, unsupported image type) | no |
| `not_ready` | a game this installer knows whose port is not finished (several games only) | no |

`game_id` is empty for a single-game port; with several games it names the game (section 2.2.1).

`message` is one or two plain sentences that the screen shows under the verdict ("This is the European edition. This
port supports only the US edition (SLUS-20000)."). The probe uses the disc checks of section 3. An old
`mac/import_disc.py` can be split into the probe and the copy step.

### 2.4 Install script and its line protocol

The app runs the install script with a clean environment plus:
- `PORT_SOURCE`: the chosen image or folder;
- `PORT_APP`, `PORT_DATA`, `PORT_SAVES`, `PORT_LOGS`: the targets;
- `PORT_KIT`: the kit folder in the app's Resources;
- `PORT_WORK`: a work folder under the data target;
- `PORT_MODE`: `install`, `rebuild` or `reinstall`;
- `PORT_JOBS`: the number of performance cores.

`rebuild` reuses the game data already in place and does not need the source. The script writes lines on stdout:

| Line | Meaning |
|---|---|
| `STEP <id>` | Step `<id>` (from the config) starts. |
| `PROGRESS <0-100> [text]` | Progress inside the current step, with optional text. |
| `CREATED <absolute path>` | The script created this file or folder. The app adds it to the manifest **before** reading the next line. Only paths inside a target or `PORT_WORK` are accepted; others fail the install. |
| `LOG <text>` | Goes to the details view and the install log. |
| `ERROR <plain message>` | The current step failed; the script then exits non-zero. |
| `DONE <id>` | Step `<id>` finished. |

**Existing files in the data folder (rule, 2026-12-14).** A first install may land in a data folder that is not empty
(an earlier copy, the player's own files). The script announces with `CREATED` only paths that did not exist before it
ran, and leaves existing paths alone: it neither overwrites nor announces them, so a rollback never deletes what the
player had. An existing game file that fails the hash list is a failure with a plain message, not an overwrite. The
installer deletes only announced paths, so no Swift change is needed; `ExistingDataFolderTests` and
`install_steps.example.sh` (`make_new`) show it.

**Long steps must show life (rule, 2026-12-15).** A step that can take more than a few seconds (translate, compile)
prints a `PROGRESS` line **at least every 2 to 5 seconds** while its tool runs, even when the tool prints nothing:
the percent from what can be measured (functions or files done of the total; objects counted in the output folder;
the tool's own `[i/N]` lines), and a text such as `Compiling the game: 400 of 1200 files`. When nothing can be
measured, give the percent of the phase the tool is in and the phase's name. Run the tool in the background with its
output in a file in `PORT_WORK`, and a small loop that reads the file and prints the lines (this also keeps the
script's stdout free of the tool's noise). Also print `LOG` lines for every phase and for the tail of the tool's
output, one line at a time.

What the app shows from that: the step's own bar with its percent and your text, the elapsed time of the running step
(it ticks every second, also between `PROGRESS` lines), and the overall bar, which moves with the step's percent. The
**Show details** button lists, live and also after Done or Failed, the step starts and ends, every `LOG` line, every
`ERROR`, and every line that is not in the table (up to the last 2000). `PROGRESS` lines are not listed there: they are
shown as the step's text. The stderr of the script is written to the install log file only, not shown.

Any other line is logged. The script's stderr goes to the install log
(`<logs>/install-<date>.log`). Overall progress is the weighted sum of finished steps plus the current step's
`PROGRESS`. Exit 0 after the last `DONE` means success. Any other exit, or an `ERROR`, means failure.

**App swap rule (a rebuild must never leave the player without an app).** The script does not build into `PORT_APP`
and does not delete the old app early. It builds the new app in `PORT_WORK` (for example `$PORT_WORK/app.new`, announced
with `CREATED`). As the very last action of the script it moves the old app aside inside `PORT_WORK`, renames the new
app into `PORT_APP` (announce `PORT_APP` with `CREATED` just before; a first install needs it) and then deletes the old
one. Everything that can fail (builds, signing, checks) comes before the swap. If the script fails earlier, the old app
is still in place and unchanged. `install_steps.example.sh` does exactly this (`swap_app`). The only gap left is a
stop or crash between the two renames; the old app is then in `PORT_WORK/app.old`.

### 2.5 Manifest, rollback and remove

- The app keeps `install.json` in the fixed player folder `~/Library/Application Support/<Game>/`. It holds the schema,
  title, port version, installer version, install time, the source (path, hash, region), the four targets and
  `created` (every path from `CREATED`, in order). It is written after each `CREATED` line (temporary file + rename).
- It also writes `paths.ini` there (`game=`, `saves=`, `logs=`, `port_version=`, `installer_version=`, `installed=`),
  which the game and the overlay read ([settings-overlay.md](settings-overlay.md#5-settings-and-paths-files)).
- **Stop or failure:** the app sends SIGTERM to the script's process group, waits up to 5 s, then sends SIGKILL. It
  then removes the paths in `created` in reverse order. It never follows symlinks, never deletes outside the targets
  and `PORT_WORK`, never deletes a target's parent, and keeps a saves folder that is not empty. A failed or stopped
  first install also removes `install.json`.
- **Remove:** the same deletion from the manifest. Saves and settings are removed only if the player ticked the box.
  `install.json` goes last. Without the tick, the `keep` paths of 2.2 are never deleted, in a legacy remove, a normal
  remove or a rollback; a folder that holds one (the data folder) is emptied around it and stays. With the tick they go,
  and the player folder itself goes too when nothing else is left in it (`rmdir`; a folder with the player's own files
  stays; fixed in the template 2026-12-16, a Remove used to leave an empty `Application Support/<Game>`).
  A legacy remove (no `install.json`) deletes only the app and the data folder, so `keep` is what protects saves there.
- **Remove refuses while the game runs** and changes nothing: it looks for a process whose program file is inside the
  recorded app (headless: `failed:` and exit code 3). Rebuild has had this check from the start; Remove did not until
  2026-12-23 and deleted the app and game files under a running game. Test it with a listing before and after.
- **Rebuild:** runs the script with `PORT_MODE=rebuild` against the installed targets. Saves and settings stay.
  The manifest gets the new versions and the new `created` entries. A failed or stopped rebuild rolls back only what
  the run added to the manifest, plus the paths it announced inside `PORT_WORK`. A `CREATED` for a path the earlier
  manifest already lists (above all `PORT_APP`) adds nothing, so rollback never deletes the app the player already had.
  Work files are build leftovers, so those go even when an earlier run listed them. The earlier `install.json` is put back.
- An `install.json` from a newer schema is not touched: the app says the game was installed by a newer installer and
  offers only Close.

### 2.6 Headless mode (tests)

`<PREFIX>_NO_UI=1` with `<PREFIX>_IMPORT_ISO=<path>` (the source), and optionally `<PREFIX>_INSTALL_DIR=<folder>` (the
app's folder), `<PREFIX>_DATA_DIR`, `<PREFIX>_ACTION=install|rebuild|remove`, and `<PREFIX>_STOP_AFTER=<step id>` (to
test rollback). The two folder overrides win for every action (install, rebuild, remove) and for a legacy install, a
recorded install and the defaults alike: a rebuild or remove of an install made by the old installer uses them too, and
so does a manifest install, whatever targets its `install.json` recorded. Paths in the manifest outside the overridden
targets are refused by the path guard, never deleted. A run whose `HOME` is not the player's own (a test) and whose app
folder would be `/Applications` is refused with exit 2 and the message to set `<PREFIX>_INSTALL_DIR`: a test run must not
reach the real `/Applications` (found 2026-12-14: a headless legacy rebuild ignored the overrides). It runs the same model
without a window, prints one line per state change and per event (`state:`, `step:`, `done:`, `error:`, `failed:`,
`progress: <step> <percent>% overall <percent>% elapsed <time> <text>` for each `PROGRESS` line and `log: <text>` for each
`LOG` line, so a test can check that a long step keeps reporting), and exits:
- 0: done;
- 2: the probe said no;
- 3: the install failed and was rolled back;
- 4: stopped and rolled back.

Limits of the headless mode (found 2026-12-16): the window app (not the headless mode) has no folder override, so a
test of the window itself would write to the real `/Applications`; a headless stop (`STOP_AFTER`) happens only between steps, not inside one; killing the
installer process (not Stop) leaves the install script running and a half install with its `install.json`, so a test
must stop it through the app's own path. An installer test that checks a group stop within 5 s
(`stopEndsTheWholeGroupWithSigterm`) can fail in the full parallel suite under load and passes alone: rerun it alone
once before calling it a regression.

### 2.7 Build, tests, signing

- `installer/Package.swift`: a library `InstallerCore` (config, probe and protocol parsing, manifest, rollback, the
  screen state machine; no SwiftUI), the executable app, and Swift Testing tests. `swift test` runs with the Command
  Line Tools.
- `installer/build_installer.sh <out dir>` builds the release app, assembles `<Game> Installer.app` (Info.plist,
  `installer.json`, `CHANGELOG.md`, the kit) and signs it ad hoc. It makes every path argument absolute before it changes
  directory, so relative paths work. It runs `strip -S` on the executable (the Swift build keeps debug symbols that can
  hold the builder's folders, which a port's DMG content check rejects) and then signs again, because strip breaks the
  signature. `installer/tests/build_installer_check.sh` builds from a scratch folder with relative paths and checks that
  `strings` on the binary holds no user folder or `$HOME`, and that the signature is valid.
- Python in the template always runs as `python3 -IB` (shebangs `#!/usr/bin/python3 -IB`, or
  `#!/usr/bin/env -S python3 -IB`). `-I` alone is not enough: macOS `/usr/bin/python3` still writes bytecode into
  `~/Library/Caches/com.apple.python`, which a throwaway-`HOME` run should not touch. The kit's `tests/test_new_port.py` checks it in a new port's files.
- Gatekeeper: the app is signed ad hoc, not notarised. The README says: System Settings > Privacy & Security > Open
  Anyway (right-click > Open no longer works on macOS 15+).
- Upgrades migrate an older player-folder layout once, in the install script, with `LOG` lines.
- The "already installed" check reads `install.json`. For a port that had the old installer, the app also accepts the
  old marker the port names in its config (for example the main executable's hash in `game/`). The marker must be
  something **this** game's disc has: HP1 Xbox's `resource/` test was copied into three ports whose discs have no such
  folder, so Rebuild asked for the disc every time (found 2026-11-29).

### 2.8 Ports not yet migrated

The finished ports still ship the bash installer:
- `installer/install.sh` is the bundle's executable;
- `clt.sh` waits for the Command Line Tools;
- an osascript "choose file" asks for the disc;
- `mac/import_disc.py` imports it, with exit codes 0, 3, 4 and 5 as in the probe's verdicts;
- `build_game.sh` and `assemble_app.sh` build the app;
- the JXA progress window `progress.js` reads `N text` lines;
- a second run offers Play / Rebuild.

Traps there:
- an apostrophe in the game name breaks single-quoted shell, AppleScript and JS strings. Use double quotes and check
  with `osacompile` (and `osacompile -l JavaScript`);
- use tab-separated job lines and `xargs -0` for paths with spaces.

Those scripts are adapted from NFSU2Deadware (MIT), which those ports credit. The steps to move a port are in
[migration.md](migration.md).

## 3. Disc check

| Method | Use when | Example |
|---|---|---|
| **Whole-file hash** (SHA-1 or SHA-256 of the executable) | Dumps of the game are byte-identical. | PS2 ELF; Xbox 360 `default.xex` (360 dumps have no media-patched sections). |
| **Section digests** (section sizes + a stored digest per section) | Disc images carry media-patched bytes in the code, so the whole file differs between good dumps. | Original Xbox `default.xbe` (NFS Underground 1, HP1, HP2 Xbox): `.text` is patched per dump. NFSU2 still uses a whole-file SHA-1 of `default.xbe` and accepts only the one dump it was made from (prefer section digests for Xbox). PS2 Hot Pursuit 2 uses a SHA-1 of its ELF. |
| **Manifest of every file** | Many files, edition checks wanted. | Hash each file while it is copied, executable first. |

Why not one hash for Xbox: a whole-file hash rejects good dumps. Check the sections that do not change, and ignore the
media-patched ones.

Telling "another edition" from "another game": read the title ID from the executable header and return a different exit
code for each. Xbox 360: the title ID is in the XEX2 execution-info header (header id 0x00040006, at +12); another
game is exit 4, another edition exit 5. Disc images are XGD2 there, with the game partition at 0xFD90000
([platforms/xbox360.md](platforms/xbox360.md)).

## 4. Player folder

`~/Library/Application Support/<Game>/`. The folders (`game/`, `player/`, `saves/`, `cache/`, `logs/`, `build/`) are in the
table in [project-structure.md](project-structure.md#5-player-folder). The host makes them itself (no launcher binary).

## 5. LGPL relink

How the finished ports keep the LGPL relink right:

- **Xbox:** the xemu APU (LGPL) ships as objects plus a link list; the installer links it on the player's Mac.
- **PS2:** FFmpeg is a minimal LGPL static build inside the game-free static libraries that the installer links.
- **Xbox 360 kit:** FFmpeg-xma and SDL3 ship as separate dylibs in the app's `Frameworks/`, so the player can swap them.
  libmspack is linked into the prebuilt XenonRecomp in the kit. ProStreet and Undercover still ship prebuilt apps with
  the same dylibs.

In every case:

- Publish the complete corresponding source at the versions used, next to the DMG
  (`<DMG name>-third-party-source.tar.xz` + `.sha256`, made by `tools/make_source_archive.sh` during `make_dmg.sh`).
- Include any patch you applied and the build script.
- NOTICE promises a copy for at least three years ([licensing-and-credits.md](licensing-and-credits.md)).

## 6. Measured examples

Clean installs on an Apple M1 Pro:

| Port type | Install time | Notes |
|---|---|---|
| HP1 Philosopher's Stone (PS2, static libs) | 96 s | |
| NFS Hot Pursuit 2 (PS2, sources) | 40 s | |
| NFS Underground 2 (Xbox) | 3 min 42 s | |
| HP1 Sorcerer's Stone, HP2 Chamber of Secrets (Xbox) | 1 min 44 s; 1 min 27 s to 39 s | |
| HP3 Prisoner of Azkaban (Xbox) | 3 min 13 s | 21,740 functions |
| HP5 Order of the Phoenix (Xbox 360) | 58 to 69 s | Recompiler 4 s; about 170 files at 8 jobs |

DMG sizes: 4.6 to 10 MB for Xbox and PS2 kits, about 13 MB for an Xbox 360 kit (recompiler binary and app frameworks).
An install well under 15 minutes is a go; longer needs a plan (fewer or larger files, a lower optimisation level, or a
bundled toolchain).

## 7. Xbox 360 differences worth knowing

- Recompiler: a prebuilt, vendored XenonRecomp (arm64, minimum macOS, Apple clang) run in a work folder laid out like the
  repo so the config's relative paths need no edit. Its output is checked file by file against a hash list made at kit
  time.
- Runtime: objects from a release build made with Apple's clang; the recompiled code archived with `libtool -static` so
  overrides resolve as in dev. Keep the build's `-O3` on the link line. Do not `strip -S` the objects.
- App: the kit carries the whole bundle (frameworks, licences, plist) minus the main program; the installer drops the
  linked program in and re-signs ad hoc. Run the project's app check on the installed app.
- Icon: made at install from the player's executable (a title image resource); the DMG test fails on any `.icns`.
- The DMG installer writes the SpeedBreaker runtime's install marker (`.nfsmw-install`) into `<player folder>/game`, so the
  runtime's `FindGameInstall` accepts the import and its own in-app installer screen never runs.
- XenonRecomp built with Apple clang gave output identical to the Homebrew-LLVM build; check this once per new kit.
- Ship every force-included runtime header in the kit's file list; a missing one only shows in a clean install.
- A release flag compiled into the runtime (for example "this build has a releases page") must be set before the final
  DMG build, not after.
- `.gitignore` that ignores `/tools/*` wholesale needs `!/tools/kit.py`-style exceptions for the kit scripts.

## 8. Checks before a release

- **`tests/dmg_no_game_code.sh`:**
  - disc file names and hashes (at least 64 bytes; empty files collide with empty `__init__.py`);
  - generated-code markers (counts of `sub_XXXXXXXX`-style names, with low thresholds);
  - code windows of the executable's code section (Xbox 360: of the *decrypted* image, a PE in loaded layout);
  - `$HOME` and `__pycache__` excluded; no `.icns` made from game data.
  - A window must hold 24 or more distinct bytes, or zero padding matches every binary.
  - Add each disc's own file patterns (`*.hog`, `*.xmv`, `*.big`, `*.mus`...). Keep them in step with `publish_check.sh`.
  - **Prove it can fail**: run it on a DMG that holds a slice of `.text`.
  - First false positives seen: the extracted game folder also held the upstream's own data files (compare only the
    disc's files), and SDL headers contain `/Users/` in a comment (check for `$HOME`, not `/Users/`).
- **`tools/publish_check.sh`:** git-tracked files only; no upstream or game files; no build output; at most 2 MB per file;
  no `$HOME` paths; no secrets; LICENSE present.
- **`tools/smoke.sh`:** the project's quick gate.
- **`tools/make_dmg.sh`** refuses uncommitted `engine/` (or `runtime/`). To test before committing, run a copy of the
  script with that line removed from inside `tools/`.
- **Clean install** from the mounted DMG in a throwaway HOME (section 9, step 5).
- **Upgrade path:** copy a real player folder into a throwaway HOME, install over it, check the migration lines in the log.
- **Free disk space first.** Three installs plus test clones filled a disk once. Check `df`; wait below 5 GB free; delete
  installs right away.

## 9. Release checklist

1. **Kit:** take the template's `installer/` (config, probe, install script) and the closest released port's `mac/`,
   `tools/`, `tests/`; retarget the binary, the `<GAME>_*` installer variables, the player folder, bundle ids, DMG name and disc patterns. Engine env vars keep their
   engine prefix.
2. **Disc check:** fill in the executable's section sizes and digests (or the file manifest).
3. **Installer:** `swift test` in `installer/`; a headless install, Stop (`<PREFIX>_STOP_AFTER`) and Remove in a
   throwaway HOME leave nothing behind (compare a file listing before and after).
4. **DMG test:** patterns per disc; prove it fails on a bad DMG.
5. **Verify:**
   1. `tools/smoke.sh`, `tools/make_dmg.sh`, `tools/publish_check.sh`.
   2. Headless clean install from the mounted DMG:
      `<GAME>_NO_UI=1 <GAME>_IMPORT_ISO=<disc> <GAME>_INSTALL_DIR=<dir>`, with a throwaway `HOME`.
   3. Run the installed app from its player folder **with a real controller connected, long enough to Continue a save and
      play.** A pad-hotplug abort showed up only in this run.
6. **Screenshots:** use the overlay's shot script ([settings-overlay.md](settings-overlay.md)).
   - Crop the drawable's bars first (`ffmpeg` `cropdetect` on `-loop 1 -t 0.2`).
   - Resample 4:3 games to 4:3 (the drawable is stretched); keep the menu shot wide.
   - `cwebp -q 80..82 -resize 1600 0` into `docs/screenshots/<id>/` (60 to 160 KB each). Which pictures, their names and the
     comparisons: [documentation-standard.md](documentation-standard.md#6-pictures). Look at each shot before captioning it.
   - A 1x picture for a comparison: enlarge it by whole steps without blur (`ffmpeg -vf scale=iw*3:ih*3:flags=neighbor`), then
     `cwebp` without `-resize`.
   - A scripted route depends on the frame rate and logo settings it was recorded with. Keep them with the route.
   - More levels: a dev warp from a save.
7. **Docs:** everything in [documentation-standard.md](documentation-standard.md);
   `/usr/bin/python3 -IB tools/docs_check.py --release <port>` (in the kit) passes. Also NOTICE, THIRD_PARTY_NOTICES, `LICENSES/`,
   `docs/upstream-patches/README.md`.
8. **Stale pre-release wording:** `git grep -nE 'release candidate|not released|not published|not tagged|not pushed|version not set'`
   in the port's docs and the kit's game pages; validate `.recomp*.json` against the recomp.fyi schema.
9. **Repo name:** if the GitHub repo name differs from the folder or the name in the kit, `git grep` the old name (README,
   `read-me-first.txt`, the `SOURCE.txt` that `make_dmg.sh` writes), fix every link and **rebuild the DMG**: the installer
   carries the source link.
10. **Release, only after the maintainer's explicit approval:**
   - SSH remote (`git@github.com:...`); check the default branch name before pushing (`main` or `master`; a local
     `main` can push to a GitHub `master` with `git push origin main:master`).
   - Annotated tag `v<ver>` (`<game>-v<ver>` where tags clash, for example in a fork).
   - Stable link: the file is published **without the version in its name**, so that
     `https://github.com/<owner>/<repo>/releases/latest/download/<Name>.dmg` always leads to the newest version (READMEs and the
     website use it). `make_dmg.sh` puts the version in the name; make the published pair from the tested file, same bytes:
     `cp -c <Name>-<version>.dmg <Name>.dmg && shasum -a 256 <Name>.dmg > <Name>.dmg.sha256`. One `.dmg` per release, the same name
     in every release, never a draft or prerelease as the newest one. After the upload: `curl -sIL` on the stable link, and the
     checksum of a download through it.
   - `gh release create --verify-tag --latest` with that DMG and its `.sha256` (and the LGPL source archive when there is one).
     A 25 MB upload takes minutes: run it in the background.
   - **Download the asset back and `shasum -c`.** A first download once came back truncated: compare sizes and retry
     before suspecting the upload. Use fixed scratch folders; do not `rm -rf "$var"` in release scripts.
   - Set the repo description and topics ([documentation-standard.md](documentation-standard.md#7-github-description-and-topics)).
   - Bump `VERSION` and add an "Unreleased" CHANGELOG section.
   - If you created the repo with a LICENSE-only first commit (the same GPL text), rebase local history onto it.
     Never force-push.
11. Update the status table in the docs index and your notes.

"Prepare the release" is not approval to publish. Commit, build the DMG, run the checks and the clean install, then stop
and wait for a go-ahead (approval rules: [agent-workflow.md](agent-workflow.md#approvals-and-releases)).

**Several releases at once:** one agent per port; each checks `df` before its clean install. Patch releases after a
backport round need only VERSION, a player-facing CHANGELOG section, the checks, push, tag and release; no engine change.

## 10. Release notes style

Short and concise: exactly what was fixed, improved or changed. The release page and the version's CHANGELOG section hold the same text.

```
Fixes:
- one short line per fix a player can notice

Improvements:
- one short line per improvement

Technical changes:
- renderer, installer, shared code, translator

Anything else important: how to update, a slower first start
```

- Leave out an empty group. The standard update line: "Already installed? Open the new installer and choose **Rebuild**: it does not ask for
  the disc again. Your saves and settings stay."
- Last line on the release page: "You need your own disc image: no game code or data is included."
- Attach the DMG and its `.sha256`.
- No comments about testing or who played it, no evidence, no history (that belongs in `docs/PORTING-<id>.md`), no fix ported from
  another game that never showed in this one.
- The DMG carries the CHANGELOG: write its final text and date first, then build the DMG from the release commit.
