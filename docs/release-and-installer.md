# Release model: the installer that builds the game on the player's Mac

A release never contains game code or data. It is a DMG with an installer app and a kit. The player picks their own disc
image; the installer checks it, recompiles the game's executable, compiles the result with the Command Line Tools
(CLT) clang, and assembles the app in `/Applications`.

**The installer is not a launcher.** It runs straight from the DMG; copying it to Applications is optional and not needed
(the read-me, the player guide and the installer's first and last screens say so). It is needed once to install
and again to update (Rebuild) or remove; the installed game never needs it. A copied installer is safe to delete.

The installer is the kit's own SwiftUI app (MIT), the same in every port; the port supplies a config and its step
scripts (section 2). Rules: [principles.md](principles.md#1-installer).

Games and ports as examples: [games/README.md](games/README.md).
Related: [project-structure.md](project-structure.md), [settings-overlay.md](settings-overlay.md),
[testing-and-debugging.md](testing-and-debugging.md), [macos.md](macos.md).

## 1. What the DMG holds

| In the window | Made from | By |
|---|---|---|
| `<Name> - Installer <version>.app` | the kit's SwiftUI installer (section 2), `installer/installer.json`, `installer/icon.svg`, `CHANGELOG.md` and the port's kit | `installer/build_installer.sh` |
| `Read me first.pdf` | the shared text `installer/dmg/read-me.md`; its facts come from the README (Install with the paragraph **First start**, which an Xbox 360 port must have, Controls and settings, Known issues) and the player guide (Saving and quitting from "To quit," on, Files and folders, Update and remove) | `installer/dmg/papers.py` |
| `What's new.txt` | all versions of `CHANGELOG.md` | the same |
| `Credits and licenses.pdf` | the README's Credits and License | the same |

Nothing else, and the same in every port. `tools/make_dmg.sh` calls `installer/dmg/pack_dmg.sh`, which makes these papers and the DMG.

- **Never write a text for the DMG in a port.** A wrong sentence there is wrong in the README, the player guide or the shared text: change it there.
- **Name:** `installer.json` `installer_name`, else `title`. Set `installer_name` where the title alone does not sort or tell the games
  apart: `Harry Potter 4 Goblet of Fire`. The version keeps two saved installers apart. `title` never changes for it: it names the installed app and the save folder.
  Documents write "the installer", never its name.
- **No `Applications` shortcut:** the installer runs from the window. Copying it is needed only for the Terminal way around the macOS warning.
- **Icon:** `installer/icon.svg`, 1024 x 1024: a rounded tile with two colors, a white symbol and a short name (`HP 4`, `NFS U2`) under it. Drawn by us:
  no game art, no logo. It must be clear at 32 x 32. The installed game gets its icon from the player's disc.

The installer app holds the **kit**:

- the recompiler or lifter and its deps (Python lifter + capstone for Xbox; `XenonRecomp` as source for Xbox 360; the kit's
  own Python translators for PS2, PS1 and PC);
- the runtime and host code in one of three forms:

  | Form | How it is made | Used when |
  |---|---|---|
  | **Objects** + `link.txt` + `cflags.txt` | A script of the port reads the release build's Ninja commands and copies the objects and the link line. | Large runtimes; the player only links. Build objects with **Apple's clang**, the player's compiler. |
  | **Sources** | One source list feeds both CMake (dev) and `build_game.sh` (players). | Small hosts. |
  | **Static libraries** | Built game-free, no LTO, minimum macOS, `-ffile-prefix-map`. | Large third-party parts (the PS2 port of Philosopher's Stone). |

- SDL3 (+ the SDL2 compatibility layer if the engine needs it) built from source for the **minimum macOS** by
  `tools/build_deps.sh`;
- licence texts (`LICENSES/`, each dependency's own licence);
- LGPL parts (FFmpeg, an APU emulator, libmspack) as relinkable objects or separate dylibs, with their source
  published next to the DMG (section 5).

`tests/dmg_no_game_code.sh` proves the DMG has no game code (section 8).

### Dependencies for the minimum macOS

- Homebrew libraries only run on the build Mac's macOS. Build every shipped dependency from its source release for the
  minimum macOS (15 in the finished ports) with `MACOSX_DEPLOYMENT_TARGET`, and re-sign copied dylibs
  (`codesign -f -s -`).
- Record each dependency's version, source archive and SHA-256 in a README inside the app's licences folder.
- Check the minimum of every library in the app: `minos` in `otool -l`.
- Use the CLT's `/usr/bin/python3` (3.9) for generators; its output was checked byte-identical to newer Pythons.

## 2. The installer app

A SwiftUI app of our own (`shared/common/installer/`, MIT). It is built at release time with the Command Line Tools'
Swift (`installer/build_installer.sh`, arm64, minimum macOS 15) and shipped prebuilt in the DMG as `<Name> - Installer <version>.app`.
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

Traps of the swap and the build, each met:

- **`mv` to another volume is a copy.** With a full disk half an app stays, and the old one is not put back. Remove the target when the move fails, so that
  the exit trap brings the old app back (the shared Xbox and Xbox 360 scripts do it). Test with an `mv` that copies a part and fails. For single files: copy
  beside the target under another name, then rename.
- **After a power cut the old app still lies in the work folder.** Look for it there at the start of a run and put it back (the PS1 port calls
  `restore_old_app` there; the kit's scripts only on exit).
- **Saves, settings and prepared graphics:** write beside, then rename; a crash, Stop or a second start then leaves the old state.
- **`jobs -p` forgets a job that has already failed.** Keep the process numbers of the compile jobs in an array and `wait` for each.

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
- `installer/build_installer.sh <out dir>` builds the release app, assembles `<Name> - Installer <version>.app` (Info.plist, icon,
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

**Refuse what the game's reader cannot read,** with the reason: a cut-off image, 2,048-byte sectors, a `.cue` with a byte order mark, a track without
`INDEX 01` or with a wrong number ([PS1](platforms/ps1.md#10-release-model)).

## 4. Player folder

`~/Library/Application Support/<Game>/`. The folders (`game/`, `player/`, `saves/`, `cache/`, `logs/`, `build/`) are in the
table in [project-structure.md](project-structure.md#5-player-folder). The host makes them itself (no launcher binary).

### Taking over older saves and settings

When a new version uses another folder or format (Xbox 360: `shared/xbox360/engine/x360/host/import_old.cpp`): copy once, never move, write whole and
rename, never over something newer. Traps, each met:

- the "done" mark must lie outside the folder that Remove deletes, else old saves come back after a new installation;
- a file that cannot be read is tried again at the next start, not marked as done;
- one changed key brings the whole old layout with it, else one key drives two controls; old defaults become new defaults;
- a volume whose old scale went by its square is converted (70 becomes 50), and a quiet one must not become silence;
- two first starts at once need a lock on the folder;
- a save made by hand is no proof: use one that the old version wrote.

## 5. LGPL relink

How the finished ports keep the LGPL relink right:

- **Xbox:** the xemu APU (LGPL) ships as objects plus a link list; the installer links it on the player's Mac.
- **PS2:** Hot Pursuit 2 has no LGPL part since 0.3.0. In the unpublished port of Philosopher's Stone FFmpeg is a minimal LGPL static build inside the
  game-free static libraries that the installer links.
- **Xbox 360:** the small FFmpeg build for the console's sound (`libxma.dylib`) and SDL3 ship as separate dylibs in the app's `Frameworks/`, so the player can
  swap them.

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
| HP5 Order of the Phoenix 0.1.x (Xbox 360, the old stack) | 58 to 69 s | Recompiler 4 s; about 170 files at 8 jobs |
| Xbox 360 on the kit's own runtime, graphics prepared too | 3 to 12 min | more on a busy Mac ([times](platforms/xbox360.md#9-compile-time)) |

DMG sizes: 4.6 to 10 MB for Xbox and PS2 kits, about 13 MB for an Xbox 360 kit (measured on versions 0.1.x).
An install well under 15 minutes is a go; longer needs a plan (fewer or larger files, a lower optimisation level, or a
bundled toolchain).

## 7. Xbox 360 differences worth knowing

- **The kit holds sources, not objects** (`tools/pack_kit.sh`): the runtime, the translator, the overlay and the game's own files. The player's Mac builds
  the translator, reads the program from the disc, translates it and compiles everything with Apple's clang (`mac/build_game.sh`, `mac/game.mk`). Only SDL3 and
  the sound decoder come as built libraries.
- **An unknown instruction stops the installation** (the translator's log is read for it); it never becomes a silent gap.
- **One more piece of work than on other consoles:** before the swap the new app prepares all shaders and pipelines from the disc in the work folder; after
  the swap they are moved into the player folder ([everything compiled ahead](platforms/xbox360.md#4-everything-compiled-ahead)). When that fails, or
  macOS or the graphics chip changed, the game does it before its menu.
- Disc check: the SHA-256 of the whole program, and the title id to tell another game from another edition.
- Icon: made at install from the player's executable (a title image resource); the DMG test fails on any `.icns` but the installer's own (`installer/dmg/own_icon.py` makes it again from `installer/icon.svg` and compares).
- Test the kit by a clean install: a source file missing from it only shows there.
- A release flag compiled into the runtime (for example "this build has a releases page") must be set before the final
  DMG build, not after.
- `.gitignore` that ignores `/tools/*` wholesale needs `!/tools/pack_kit.sh`-style exceptions for the kit scripts.

## 8. Checks before a release

- **`tests/dmg_no_game_code.sh`:**
  - disc file names and hashes (at least 64 bytes; empty files collide with empty `__init__.py`);
  - generated-code markers (counts of `sub_XXXXXXXX`-style names, with low thresholds);
  - code windows of the executable's code section (Xbox 360: of the *decrypted* image, a PE in loaded layout);
  - `$HOME` and `__pycache__` excluded; no `.icns` but the installer's own icon.
  - A window must hold 24 or more distinct bytes, or zero padding matches every binary.
  - Add each disc's own file patterns (`*.hog`, `*.xmv`, `*.big`, `*.mus`...). Keep them in step with `publish_check.sh`.
  - **Prove it can fail**: run it on a DMG that holds a slice of `.text`.
  - Look at code sections only, else text and tables common to all programs give false hits.
  - First false positives seen: the extracted game folder also held the upstream's own data files (compare only the
    disc's files), and SDL headers contain `/Users/` in a comment (check for `$HOME`, not `/Users/`).
- **`tools/publish_check.sh`:** git-tracked files only; no upstream or game files; no build output; at most 2 MB per file;
  no `$HOME` paths; no secrets; LICENSE present.
- **`tools/smoke.sh`:** the project's quick gate.
- **`tools/make_dmg.sh`** refuses uncommitted `engine/` (or `runtime/`). To test before committing, run a copy of the
  script with that line removed from inside `tools/`.
- **Clean install** from the mounted DMG in a throwaway HOME (section 9, step 5).
- **Upgrade path:** copy a real player folder into a throwaway HOME, install over it, check the migration lines in the log. Test against the old version
  built from its tag, with data that the old version wrote; macOS blocks the old downloaded installer.
- **Remove after an update leaves the older version's game folder** (3.1 to 6.5 GB on Xbox 360), because this installer did not make it. Say so in the window
  or offer it.
- **The checksum list must be in the DMG.** Without it the check compares nothing and says nothing: fail when it is missing.
- **Shader cache folders of macOS lie under the app's bundle name:** a clean-up that works in a bare program may do nothing in the app.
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
   `/usr/bin/python3 -IB tools/docs_check.py --release --site <web-site folder> <port>` (in the kit) passes. Also NOTICE, THIRD_PARTY_NOTICES, `LICENSES/`,
   `docs/upstream-patches/README.md`.
8. **Stale pre-release wording:** `git grep -nE 'release candidate|not released|not published|not tagged|not pushed|version not set'`
   in the port's docs and the kit's game pages; validate `.recomp*.json` against the recomp.fyi schema.
9. **Repo name:** if the GitHub repo name differs from the folder or the name in the kit, `git grep` the old name (README,
   the `SOURCE.txt` that `make_dmg.sh` writes), fix every link and **rebuild the DMG**: the installer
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
   - The text: `/usr/bin/python3 -IB tools/release_notes.py <port> <Name>.dmg > notes.md` (section 10). It prints the title too.
   - `gh release create --verify-tag --latest --title "<title>" --notes-file notes.md` with that DMG and its `.sha256` (and the LGPL source archive when there is one).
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

## 10. Release notes

Every port uses the same form. A player reads what the update brings, the list of changes, how to install it, and the file with its checksum.

**Written once.** Only the newest section of `CHANGELOG.md` is written by hand. `tools/release_notes.py` makes the release page from it and from the
README, and `tools/docs_check.py` checks its form. Never edit the page itself: change the source and make it again. The skill
[writing-release-notes](skills/writing-release-notes/SKILL.md) has the steps; its examples are made by the script:
[one game](skills/writing-release-notes/examples/one-game.md), [several games](skills/writing-release-notes/examples/several-games.md),
[a first release](skills/writing-release-notes/examples/first-release.md).

```markdown
## <version> (<date>)

<One to three sentences: what kind of update this is, and what a player notices.>

### <Area>

- Fixed: <what went wrong for the player>.

### Before you update

- <a breaking change: what is different, what to do, what is lost>

### How to update

- <only when Rebuild is not the way: it replaces the standard sentence>

### Good to know

- <for example a slower first start>
```

| Part | Rule |
|---|---|
| Areas, in this order | Game, Graphics, Sound, Controls, Performance, Settings, Saves, Installer, Technical. An area without changes is left out |
| Several games | the headings are `All games`, then each game that has changes of its own. Each line starts with its area: `- **Graphics.** Fixed: ...`, in the order above. A change that all games share is said once, under `All games` |
| First word of a line | `New:`, `Improved:`, `Changed:`, `Fixed:` or `Removed:`. A first release (the only version in the changelog) has none: its lines say what the version has |
| The three last headings | only when needed. A breaking change is also named in the summary |
| Technical | renderer, translator, shared code, licence: one short line each |

- **The script adds:** how to update (Rebuild), what a player needs (the README's list), the macOS warning, the file with its SHA-256, and the links.
  Its download link names the version, so the file always fits the checksum beside it. The README's link stays the one to the newest version.
- **Facts only**, about this version and this port. Leave out: tests and proofs, who found or decided something, dates, praise, other ports, and a fix
  for a fault that never showed in this port. No copy-protection details.
- **Say what the player sees**, not how it was repaired. "The game could stop on a black screen in a movie", not "a voice was reported too late".
- **"Fixed" means gone.** When it only happens less often, write "Improved".
- **Known issues:** the page links to them. One that is new in this version or can cost a save also gets a line in `Good to know`.
- Names of settings stand as in the menu, in **bold**. For wording see [documentation-standard.md](documentation-standard.md#8-text).
- Older sections keep their form.
- The DMG carries the CHANGELOG, and the installer shows its summary, headings and lines: write the final text and date first, then build the DMG from the release commit.
- Attach the DMG and its `.sha256`.
