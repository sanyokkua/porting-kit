# Release model: the installer that builds the game on the player's Mac

> **Installer being replaced (2026-12-14).** The new installer is a native SwiftUI app of our own (drop or pick an image
> or folder, what was read, where it goes, step progress with Stop and rollback, Remove / Rebuild / Info), defined in
> [principles.md](principles.md#1-installer). Section 2 below describes the bash/JXA installer the finished ports have
> today. The release model, disc checks, DMG test and release checklist stay as they are.

A release never contains game code or data. It is a DMG with an installer app and a kit. The player picks their own disc
image; the installer checks it, recompiles the game's executable, compiles the result with the Command Line Tools
(CLT) clang, and assembles the app in `/Applications`.

The current installer scripts adapt NFSU2Deadware's (MIT, by LeoDeadware); they were first built for a PS2 port, then
reused for Xbox and Xbox 360 ports. A port credits NFSU2Deadware while it still ships those adapted scripts, and drops
the credit when it moves to the new installer ([principles.md](principles.md#3-our-own-code)). The model itself (the
player's Mac builds the game from their own disc) is an idea and needs no credit.

Games and ports as examples: [games/README.md](games/README.md).
Related: [project-structure.md](project-structure.md), [settings-overlay.md](settings-overlay.md),
[testing-and-debugging.md](testing-and-debugging.md), [macos.md](macos.md).

## 1. What the DMG holds

`<Game> Installer.app`, whose executable is the bash script `installer/install.sh`, and a **kit**:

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

## 2. Installer flow

1. `installer/clt.sh`: check the Command Line Tools; run `xcode-select --install` and wait.
2. Ask for the disc image (osascript "choose file").
3. Extract (`bsdtar` for ISO 9660/PS2, a small XISO reader for Xbox/Xbox 360) and **check** the disc (section 3).
   `mac/import_disc.py` does the import with exit codes: 0 done, 3 not a disc of this platform (not an Xbox disc),
   4 a game of this platform, but not this one, 5 this game, another edition (region). The installer shows a different
   message for each.
4. Copy the kit to a writable work folder (generators write beside themselves).
5. Generate: run the recompiler on the player's executable.
6. `mac/build_game.sh`: CLT clang, `-isysroot $(xcrun --show-sdk-path)`, `xargs -P` = number of performance cores.
7. `mac/assemble_app.sh` builds the app into `/Applications` (or `~/Applications`), signs ad hoc, and opens it.

- A JXA progress window (`installer/progress.js`) reads `N text` lines from the build.
- Running the installer again offers Play / Rebuild. Rebuild does not ask for the disc again; saves and settings stay.
  The "already imported" check must test something **this** game's disc has: the main executable's hash (as the
  template does) or a folder of this disc. HP1 Xbox's `resource/` test was copied into Chamber of Secrets, Prisoner of
  Azkaban and Goblet of Fire, whose discs have no such folder, so Rebuild asked for the disc every time (found
  2026-11-29; fixed in CoS 0.1.4). A headless clean install with the game files pre-placed catches it.
- Upgrades migrate an older player-folder layout once.
- **Test switches** (names use the game's prefix): `<GAME>_IMPORT_ISO=<path>`, `<GAME>_INSTALL_DIR=<path>`,
  `<GAME>_NO_UI=1` for a headless run.
- Gatekeeper: the app is signed ad hoc, not notarised. The README says: System Settings > Privacy & Security >
  Open Anyway (right-click > Open no longer works on macOS 15+).
- Quoting: a game name with an apostrophe breaks single-quoted shell, AppleScript and JS strings. Use double quotes and
  check with `osacompile` (and `osacompile -l JavaScript` for `progress.js`). Use tab-separated job lines and `xargs -0`
  for paths with spaces.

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

1. **Kit:** copy the closest released port's `installer/`, `mac/`, `tools/`, `tests/`; retarget the binary, the
   `<GAME>_*` installer variables, the player folder, bundle ids, DMG name and disc patterns. Engine env vars keep their
   engine prefix.
2. **Disc check:** fill in the executable's section sizes and digests (or the file manifest).
3. **Quoting:** apostrophes in the game name; run `osacompile`.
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
   - `cwebp -q 80..82 -resize 1600 0` into `docs/screenshots/` (60 to 160 KB each).
   - 4 to 6 places: menu, movie or cutscene, gameplay, settings. Look at each shot before captioning it.
   - A scripted route depends on the frame rate and logo settings it was recorded with. Keep them with the route.
   - More levels: a dev warp from a save.
7. **Docs:** README (section list in [project-structure.md](project-structure.md)), `docs/PORTING.md`, CHANGELOG, NOTICE,
   THIRD_PARTY_NOTICES, `LICENSES/`, `docs/dmg/read-me-first.txt`, `docs/upstream-patches/README.md`, the overlay's row-proof table
   (in `docs/PORTING.md` in the finished ports; the template's `docs/settings-audit.md`).
8. **Repo name:** if the GitHub repo name differs from the folder or the name in the kit, `git grep` the old name (README,
   `read-me-first.txt`, the `SOURCE.txt` that `make_dmg.sh` writes), fix every link and **rebuild the DMG**: the installer
   carries the source link.
9. **Release, only after the repo owner approves:**
   - SSH remote (`git@github.com:...`); check the default branch name before pushing (`main` or `master`; a local
     `main` can push to a GitHub `master` with `git push origin main:master`).
   - Annotated tag `v<ver>` (`<game>-v<ver>` where tags clash, for example in a fork).
   - `gh release create --verify-tag` with the DMG and its `.sha256` (and the LGPL source archive when there is one).
     A 25 MB upload takes minutes: run it in the background.
   - **Download the asset back and `shasum -c`.** A first download once came back truncated: compare sizes and retry
     before suspecting the upload. Use fixed scratch folders; do not `rm -rf "$var"` in release scripts.
   - Set the repo description.
   - Bump `VERSION` and add an "Unreleased" CHANGELOG section.
   - If you created the repo with a LICENSE-only first commit (the same GPL text), rebase local history onto it.
     Never force-push.
10. Update the status table in the docs index and your notes.

"Prepare the release" is not approval to publish. Commit, build the DMG, run the checks and the clean install, then stop
and wait for a go-ahead (approval rules: [agent-workflow.md](agent-workflow.md#approvals-and-releases)).

**Several releases at once:** one agent per port; each checks `df` before its clean install. Patch releases after a
backport round need only VERSION, a player-facing CHANGELOG section, the checks, push, tag and release; no engine change.

## 10. Release notes style

Short, honest, player-facing.

- One short line per change the player can see: "Fixed texture blinking in the menu", "Added a brightness setting to the
  overlay menu".
- No history, no technical detail, no fixes ported from another game that never showed in this one.
- If nothing visible changed: "Updated the port's runtime (and translation tools) to the latest version for better
  stability. No visible changes in the game."
- Then install or update in two lines, the SHA-256, and the legal line.
- A first release adds short bullets: what you need, what is in this version, known limits, what it is built on.
- The CHANGELOG entry (shown in the game or on the project page) uses the same lines. Details go to `docs/PORTING.md`.
- A patch release: take the previous release's body (`gh release view -q .body`), swap "In this version" for the new
  CHANGELOG entry, and update the versions, links and SHA-256.
- "Installed an earlier version? Open the new installer and choose Rebuild" is the standard update line.

Release body template:

```markdown
## What you need
Apple Silicon Mac, macOS 15 or later, Command Line Tools (the installer offers them), your own disc image of <Game>.

## Install
Open the DMG, run the installer, pick your disc image. First run: System Settings > Privacy & Security > Open Anyway.

## In this version
- <one line per visible change>

## Known limits
- <short bullets>

Built on <upstream projects>.
SHA-256: `<hash>`
No game code or data is included. <Game> and its names belong to their owners; this is an unofficial fan project.
```
