# Port template

The starting point of a port of a console game to a native Apple Silicon macOS app (static recompilation, not emulation;
the player builds the game on their own Mac from their own disc image, and the repository and DMG hold no game files).

**What this is:** These files were extracted from working ports (github.com/sanyokkua/nfsu2-xbox-port,
nfs-hp2-ps2-port, hp7-dh-part2-x360-port and the Harry Potter ports) and genericized. They are not a framework that builds
by itself. The installer app (`installer/`) and the settings menu (`overlay/`) are the kit's own MIT code: they build and pass
their tests as they are. Scripts and notices are complete in their flow,
but every place that depends on the game, the disc, the recompiler or the port's build system is a block marked
`TODO(port):`. A new port starts here, then adapts each block by looking at the closest real port.

## Use

```sh
template/scripts/new_port.sh [--bundle-id <id>] [--github-user <name>] [--author <name>] [--games <id[=Title]>,...] \
    <RepoName> "<Game Title>" <PREFIX> <platform: ps2|xbox|xbox360|other>
# e.g.
template/scripts/new_port.sh --github-user myname hp9-xyz-xbox-port "Some Game" HP9 xbox
# several games of one platform in one repo (one installer, one binary per game):
template/scripts/new_port.sh --games "one=Racer One,two=Racer Two" twin-racers-xbox-port "Twin Racers" TWIN xbox
```

With `--games`, each game gets `games/<id>/game.json` (a stub: title, disc, prefix, bundle id, `"ready": false`) and
`installer/installer.json` becomes schema 2 with a `games[]` list; the "Game Title" names the installer and the DMG.
Layout: the kit's docs/project-structure.md section 11. For platforms other than `xbox`, the Xbox probe helpers
(`mac/xdvdfs.py`, `mac/xbe_check.py`, `installer/probe_xbox.example.py` and their tests) are removed.

It copies `template/repo/` to `<kit root>/work/<RepoName>/` (`work/` is git-ignored at the kit root; it refuses if the folder
exists), installs the platform's `.gitignore`, fills in the placeholders, runs `git init` (nothing is committed) and prints
the next steps. Works with spaces in paths. The Game Title becomes the app's name and the player folder's name, so it must be
a valid folder name; `/ : " \ $` and the backtick are refused.

| Placeholder | Becomes |
|---|---|
| `@GAME_TITLE@` | the title as given ("Some Game") |
| `@REPO@` | the RepoName (also the DMG's file name) |
| `@PREFIX@` / `@prefix@` | the environment prefix, upper and lower case (`HP9_IMPORT_ISO`, program name `hp9`) |
| `@BUNDLE_ID@` | `--bundle-id`, default `com.example.<repo name in lowercase>` |
| `@YEAR@`, `@DATE@` | today |
| `@PLATFORM@` | `ps2`, `xbox` or `xbox360` |
| `@PLATFORM_NAME@`, `@PLATFORM_COMPANY@`, `@PLATFORM_TRADEMARK@` | "Xbox 360", "Microsoft", the trademark line for the legal notice |
| `@GITHUB_USER@`, `@AUTHOR@` | `--github-user` (default `YOUR-GITHUB-USER`), `--author` (default git's `user.name`) |

`@KIT@`, `@PPC@` and `@FW@` in `tools/kit.py` are not placeholders: they are the link-line tokens the player's build
(`mac/build_game.sh`) replaces. The script leaves them and says so. `overlay/third_party` and `overlay/fonts` are never touched.

## What to fill in after copying

Run `grep -rn 'TODO(port)' . --exclude-dir=third_party`. Start with `docs/RESEARCH.md`, the research dossier (identity, disc facts, engine
evidence, references, symbols, risks, decision; method in the kit's docs/preparation.md): fill it before choosing a base. In order:

1. **Vendor the runtime and the recompiler** (`engine/` or `runtime/`, `thirdparty/`) so the repository builds with no clone;
   record where each came from, commit and patches, in `docs/upstream-patches/README.md`. Fix `NOTICE`,
   `THIRD_PARTY_NOTICES.md` and `LICENSES/` to match (one licence text per dependency; `LICENSES/README.md`).
2. **The identity and the installer**: `installer/installer.json` (steps, targets, space), the read-only probe (from
   `installer/probe.example.py`: the main executable and its SHA on the supported disc, the verdicts) and the install steps (from
   `installer/install_steps.example.sh`), the disc manifest used by `mac/import_disc.py`, the game's file types in `tests/dmg_no_game_code.sh`, `tools/publish_check.sh` and the `.gitignore`.
3. **The overlay** (below): pick the backend, write the options table, wire `overlay/overlay.cmake` into your CMake.
4. **`mac/`** (not in the template; see `mac/README.md`): `import_disc.py`, `build_game.sh`, `make_icon.sh`,
   `assemble_app.sh`. Copy them from the closest real port.
5. **`tools/`**: `kit.py`, `make_dmg.sh`, `smoke.sh`, `play_dev.sh`, `run_watch.sh`, `make_source_archive.sh`: replace the TODO blocks with your build.
6. **Docs**: `README.md` (sections as the real ports have them), `docs/PORTING.md` (the log: write it as you go, not at the
   end), `docs/settings-audit.md`, `docs/dmg/read-me-first.txt`, `CHANGELOG.md`.
7. Tests: `tests/dmg_no_game_code.sh` on a real DMG before any release; `tools/publish_check.sh` before any push.

## Which overlay backend

`overlay/` is one menu (our own core, layout and input map) drawn with Dear ImGui's draw lists, with two renderer backends and
two SDL adapters. Keep the pair your stack uses; `overlay/overlay.cmake` picks them. The spec is docs/settings-overlay.md in the kit.

| Stack | Backend + adapter | Notes |
|---|---|---|
| Xbox (NFSU1/2, Harry Potter Xbox): SDL2 (sdl2-compat) + Metal | `metal/overlay_metal.mm` + `sdl/overlay_sdl2.cpp` | call `overlay_present_metal(...)` from the renderer before presenting |
| PS2, PS1/PC, Xbox 360 on a runtime without its own menu: SDL3 + Vulkan on MoltenVK | `vulkan/overlay_vulkan.cpp` + `sdl/overlay_sdl3.cpp` | call `overlay_present_vulkan(...)` before presenting; Vulkan functions come from the renderer's `vkGetInstanceProcAddr` |

The host calls `overlay_settings_load()`, `overlay_init()`, `overlay_sdl_event()`, `overlay_main_tick()` and the present
function, reads `overlay_input_blocked()`, builds the game's pad from `input_map_read(...)` (so the game and the live input test
read the same values) and may define `overlay_host_pause`, `overlay_host_quit`, `overlay_host_fullscreen` and
`overlay_host_open_folder` (`overlay.h`). Xbox 360 ports on the SpeedBreaker runtime keep that runtime's menu until they are
migrated (docs/migration.md in the kit).

The options table is the only game-specific part: copy `example_options.cpp`, keep the rows the port really has, give each the
three help parts, and prove each one in `docs/settings-audit.md`. `overlay_options.h` documents the row fields. Test hooks:
`<PREFIX>_OVERLAY_SCRIPT`, `<PREFIX>_OVERLAY_PAD`, `<PREFIX>_OVERLAY_SHOT`.

Verified here: `overlay/tests/compile_check.sh` compiles our sources with `-Wall -Wextra -Werror`, links Metal or Vulkan with
SDL2 or SDL3, and runs the core, input-map and example-table tests. Not run on a real Metal or Vulkan frame or a real pad.
`installer/test.sh` runs the installer's tests; `installer/build_installer.sh` builds the app with the Command Line Tools.
Dear ImGui is 1.92.9 (core + the Metal and Vulkan backends).

`tools/build_deps.sh` (SDL3, FFmpeg, MoltenVK... built from source for the minimum macOS) is not in the template: copy it from the
nearest real port, like `mac/`.

## How each tool is wired

| File | Does | State |
|---|---|---|
| `installer/` | the SwiftUI installer app: Choose, What we found, Where it goes, Installing (Stop and roll back), Done, Already installed (Remove, Rebuild, Show info); headless mode; one game (`installer.json` schema 1) or several (schema 2: the probe's `game_id` picks the game, per-game folders, Remove per game) | complete; the port writes `installer.json`, the probe and the install steps |
| `mac/xdvdfs.py`, `mac/xbe_check.py`, `installer/probe_xbox.example.py` | Xbox only: read an XDVDFS image in place, identify `default.xbe` against `games/<id>/game.json`, a complete probe on them | complete; tests in `tests/` (`python3 -IB -m unittest`) |
| `tools/kit.py` | builds the installer's kit from the release build (`--game <id>`: one game's part, in `kit/games/<id>/`): recompiler, runtime objects and libraries, link and compile flags as tokens, the app without its program, the hash list of the recompiler's output | worked example of the Xbox 360 + CMake/Ninja shape: **adapt every TODO(port)**; the Xbox and PS2 ports' kits differ |
| `tools/make_dmg.sh` | release build, kit (for every `games/<id>/game.json` with `"ready": true`, or the one game), installer, licences, DMG, sha256, runs the no-game-code test, then the LGPL source archive | skeleton: the build steps are TODO(port); the packaging steps are real |
| `tools/make_source_archive.sh` | publishes the source of the LGPL parts of the kit next to the DMG | example for FFmpeg; does nothing when no component is listed |
| `tools/publish_check.sh` | before a push: no game or recompiled files, nothing over 2 MB, no home path, no secrets | complete; add the game's extensions |
| `tools/smoke.sh` | boot gate: N seconds in a throwaway HOME, scripted START and F1, three frames captured, the last must not be black | the runtime's scripted-input variables are SpeedBreaker's; adapt to yours |
| `tools/play_dev.sh` | dev loop: build, play in a throwaway HOME, log to the terminal | skeleton |
| `tools/run_watch.sh` | the same loop, the terminal showing only crashes, unresolved calls and level loads; a crash summary at exit; `--app` runs the installed build | skeleton: set the binary, the build and the log pattern |
| `tests/dmg_no_game_code.sh` | mounts the DMG: no disc file by name, no recompiled code (names, `sub_XXXXXXXX` counts), no file that equals a disc file or a recompiler output, no window of the program, no home path | complete in structure; pass one disc folder per game (or set `DISC_DIR`), set `MAIN_EXE_NAME` and the game's extensions; restrict the code windows to code sections |

Order of a release: `tools/publish_check.sh`, `tools/make_dmg.sh` (builds, runs the DMG test), a clean install of the DMG on a
Mac with no build tools, screenshots, README and CHANGELOG, then tag and publish. Full checklist: docs/release-and-installer.md
of this kit.

## Environment variables and engine-level names

Everything game-level uses `@PREFIX@_` (installer: `_NO_UI`, `_IMPORT_ISO`, `_INSTALL_DIR`, `_DATA_DIR`, `_ACTION`, `_STOP_AFTER`, `_GAME`; overlay:
`_OVERLAY_SCRIPT`, `_OVERLAY_PAD`, `_OVERLAY_SHOT`; the example options: `_FULLSCREEN`, `_FPS_CAP`, `_VOLUME`, `_KEYBOARD`, ...). The template carries no
`NFSU2_`, `HP2_` or `HP7` names. Overlay rows follow the same rule: on a shared engine runtime they use the engine's env names (for example the Xbox stack's
`NFSU2_*`), not `@PREFIX@_`. Names that belong to a shared runtime, not the port, stay as that runtime has them and are not in
the template: for example the Xbox 360 SpeedBreaker runtime's `NFSMW_*` diagnostics (`smoke.sh` uses `@PREFIX@_*` stand-ins for
them: rename to what your runtime reads).

## Licences

The template is GPL-3.0-or-later as a whole (`COPYING`), because the ports it is used in still hold vendored GPL code. The
installer app and the overlay are the kit's own code under MIT (`SPDX-License-Identifier: MIT`,
`LICENSES/MIT-porting-kit.txt`); no credit is owed for them. The scripts in `tools/` came from the ports and carry no licence
header yet, so they fall under the repository's GPL until they are rewritten or relicensed. `tests/dmg_no_game_code.sh` adapts NFSU2Deadware's checks and
keeps that credit. It carries Dear ImGui (MIT) and Roboto Medium (Apache-2.0) with their licence texts. The target is MIT
([../docs/principles.md](../docs/principles.md)); the credits leave with the code they cover.
