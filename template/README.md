# Port template

The starting point of a port of a console game to a native Apple Silicon macOS app (static recompilation, not emulation;
the player builds the game on their own Mac from their own disc image, and the repository and DMG hold no game files).

A new port is made of three things:

- **the kit's shared code** (`../shared/`): the overlay, the installer app, the publish check, and for Xbox and Xbox 360 the whole
  engine with its tools and tests. `tools/kit_sync.py` copies it; a port never edits it ([../docs/shared-code.md](../docs/shared-code.md));
- **the port's own papers** (`repo/`): README, changelog, version, licences and notices, docs, `.gitignore`, `installer.json`;
- **a starter** for its platform: `games/xbox/` or `games/xbox360/` (a game folder that compiles against the shared engine) or `other/` (tools to
  adapt, for a port that brings its own engine).

Every place that depends on the game, the disc or the port's build is marked `TODO(port)`.

## Use

```sh
template/scripts/new_port.sh [--bundle-id <id>] [--github-user <name>] [--author <name>] [--games <id[=Title]>,...] \
    [--platform-name <console> --platform-company <owner>] <RepoName> "<Game Title>" <PREFIX> <platform: ps2|xbox|xbox360|other>
# e.g.
template/scripts/new_port.sh --github-user myname hp9-xyz-xbox-port "Some Game" HP9 xbox
# several games of one platform in one repo (one installer, one binary per game):
template/scripts/new_port.sh --games "one=Racer One,two=Racer Two" twin-racers-xbox-port "Twin Racers" TWIN xbox
# a console the kit has no platform file for (both names are required):
template/scripts/new_port.sh --platform-name "GameCube" --platform-company "Nintendo" some-game-gc-port "Some Game" SG other
```

| Platform | Shared layers | Starter |
|---|---|---|
| `xbox` | `common`, `xbox` | `games/xbox/` into `games/<id>/` |
| `xbox360` | `common`, `xbox360` | `games/xbox360/` into `games/<id>/`. The overlay is Metal with SDL3; the port itself is MIT |
| `ps2` | `common`, `vulkan` | `other/` into the port, `games/other/` into `games/<id>/` |
| `other` | `common` | the same. The overlay is Metal with SDL2 (see [Which overlay backend](#which-overlay-backend)); for Vulkan pull again with `--layers common,vulkan` |

**Every port has `games/<id>/game.json`**, also with one game: the publish check reads the disc's file names (`copy`,
`data_files`) from it. Without `--games` the id is the PREFIX in lowercase. `installer/installer.json` (schema 2) lists the same
games in the order of their ids; the installer's tests compare the two. With `--games` the "Game Title" and the PREFIX are the
installer's, and each game gets its own title, prefix (its id in uppercase) and bundle id. Layout: the kit's
docs/project-structure.md section 11.

The new repository is `<kit root>/work/<RepoName>/` (`work/` is git-ignored at the kit root; the script refuses if the folder
exists). The shared code is staged, nothing is committed. It is taken from the kit's last commit: with uncommitted changes in
`shared/` the script stops. Works with spaces in paths. The Game Title becomes the app's name and the player folder's name, so
it must be a valid folder name (no `/` or `:`, not `.` or `..`). No value may hold `" \ $`, a backtick, `*/` or an unprintable
character: they go into JSON, C, Python and shell files as they are. An id cannot be `common` (`games/common/` is shared) or a word
CMake reads as true or false (`off`, `no`, `n`, `ignore`...). Two games need different ids, titles and prefixes.

| Placeholder | Becomes |
|---|---|
| `@GAME_TITLE@` | the title as given ("Some Game") |
| `@REPO@` | the RepoName |
| `@DMG_NAME@` | the DMG's file name without the version, as `tools/make_dmg.sh` makes it: Xbox and Xbox 360: the title with dashes, no apostrophe; others: the RepoName |
| `@PREFIX@` / `@prefix@` | the environment prefix, upper and lower case (`HP9_IMPORT_ISO`, program name `hp9`) |
| `@BUNDLE_ID@` | `--bundle-id`, default `com.example.<repo name in lowercase>` |
| `@GAME_ID@` | the game's id (in the starter tools: the first game's) |
| `@YEAR@`, `@DATE@` | today |
| `@PLATFORM@` | `ps2`, `xbox`, `xbox360` or `other` |
| `@PLATFORM_NAME@`, `@PLATFORM_COMPANY@`, `@PLATFORM_TRADEMARK@` | "Xbox 360", "Microsoft", the trademark line for the legal notice |
| `@GITHUB_USER@`, `@AUTHOR@` | `--github-user` (default `YOUR-GITHUB-USER`), `--author` (default git's `user.name`) |

They are filled in the port's own files only; in `games/<id>/` and in the games list of `installer.json` the title, prefix and
bundle id are that game's. A line that ends in `<!-- xbox -->`, `<!-- xbox360 -->` or `<!-- starter -->` (the platforms of
`other/`) goes only into that kind of port; `<!-- one game -->` and `<!-- several games -->` work the same way. The lines between
`<!-- each game -->` and `<!-- end -->`, and a file of `repo/` with `@GAME_ID@` in its name, come once per game. `@KIT@`, `@PPC@` and `@FW@` in `other/tools/kit.py` are not placeholders: they are the link-line tokens the
player's build (`mac/build_game.sh`) replaces.

## What to fill in after copying

Run `git grep -n 'TODO(port)' -- . ':!engine' ':!overlay'`. Start with `docs/RESEARCH-<id>.md`, the research dossier (identity, disc facts,
engine evidence, references, symbols, risks, decision; method in the kit's docs/preparation.md). Then, for every platform:

1. **The game and the installer**: `games/<id>/game.json` (disc name, top-level files and folders in `copy`, name patterns of the
   data files in `data_files`, space, `"ready": true` when it is) and the same title, prefix, bundle id and space in
   `installer/installer.json`.
2. **Licences**: `NOTICE`, `THIRD_PARTY_NOTICES.md` and `LICENSES/`, one licence text per dependency (`LICENSES/README.md`).
3. **Docs**: the kit's docs/documentation-standard.md says what goes where; `tools/docs_check.py <port>` (in the kit) lists what is
   missing. Write the log `docs/PORTING-<id>.md` as you go, not at the end.

### Xbox: `games/<id>/`

| File | Holds | Before the first build |
|---|---|---|
| `game.json` | title id and section digests of the supported `default.xbe` | from the real disc, never a guess; `tests/test_probe.py` fails until they are there |
| `lift.env`, `seed_functions.json` | lift parameters; function starts the lifter cannot see | check `MMIO_SECTIONS` against the XBE; seeds grow from run logs |
| `hooks.c` | overrides of lifted functions | empty: the XDK hooks need this game's addresses |
| `game.c`, `game.cmake` | identity, boot, what is built | complete; no step lock (three stubs), no wider view, no pause in the menu until their addresses are known |
| `options.cpp`, `tests/game_table_checks.inc` | the settings table and its own checks | shared renderer, sound and pad rows only; measure the 3D size and prove each row |

The starter compiles and links against the shared engine; the program itself comes from the lift
(`GAME_XBE=<default.xbe> tools/build_release.sh <id>`). The game's own tests go to `games/<id>/tests/`.

### Xbox 360: `games/<id>/`

| File | Holds | Before the first build |
|---|---|---|
| `game.json` | `xex`: title id, SHA-256 of the supported `default.xex`, its edition; `other_editions`: SHA-256 to name, for a clear refusal | from the real disc, never a guess |
| `recomp.toml` | what only this program can tell the recompiler: `setjmp_address`, `longjmp_address` | addresses only |
| `hints.json` (optional) | functions the analysis cannot see (`tools/recomp/analyse.py`) | from run logs |
| `game.cpp` | the window's title, the picture's size, the settings table (the shared rows of `engine/x360/host/rows.cpp` and the game's own), the controls | compiles as it is; prove each row |

Other `.cpp` and `.mm` files there are compiled too: the game's hooks (a function of the program defined there replaces the translated one).
`tools/build.sh <id>` builds, `tools/play.sh <id>` plays, `tests/host_test.py` runs the window and the menu without a game.

### Other platforms: the starter tools

Vendor the runtime and the recompiler (`engine/` or `runtime/`, `thirdparty/`) so the repository builds with no clone; record
where each came from, commit and patches, in `docs/upstream-patches/README.md`. The port owns these files (`!xbox` in
`../shared/owned.txt`):

| File | Does | State |
|---|---|---|
| `installer/probe.py` | the read-only probe the installer runs first | sample file names and hashes; reading a disc image is to be written |
| `installer/install_steps.sh` | the install steps | to be written, from the shared `installer/install_steps.example.sh` |
| `mac/` | disc import, build and icon on the player's Mac | not in the template: `mac/README.md` says what each script must do. `assemble_app.sh` is shared |
| `tools/kit.py` | one game's part of the installer's kit: recompiler, runtime objects and libraries, link and compile flags as tokens, the app without its program, the hash list of the recompiler's output | worked example of the Xbox 360 + CMake/Ninja shape: adapt every TODO(port) |
| `tools/make_dmg.sh` | release build, kit for every ready game, installer, licences, DMG, sha256, the no-game-code test, the LGPL source archive | the build steps are TODO(port); the packaging steps are real |
| `tools/make_source_archive.sh` | the source of the kit's LGPL parts, next to the DMG | example for FFmpeg; does nothing when no component is listed |
| `tools/smoke.sh` | boot gate: N seconds in a throwaway HOME, scripted START and F1, three frames captured, the last must not be black | adapt the runtime's variables |
| `tools/play_dev.sh` | dev loop: build, play in a throwaway HOME, log to the terminal | skeleton |
| `tools/run_watch.sh` | the same loop, showing only crashes, unresolved calls and level loads; `--app` runs the installed build | skeleton: set the binary, the build and the log pattern |
| `tests/dmg_no_game_code.sh` | mounts the DMG: no disc file by name, no recompiled code, no file that equals a disc file or a recompiler output, no window of the program, no home path | complete in structure; set `DISC_DIR`, `MAIN_EXE_NAME` and the game's extensions; restrict the code windows to code sections |

Order of a release: `tools/publish_check.sh`, `tools/make_dmg.sh` (builds, runs the DMG test), a clean install of the DMG on a
Mac with no build tools, screenshots, README and CHANGELOG, then tag and publish. Full checklist: docs/release-and-installer.md
of this kit.

## Which overlay backend

`overlay/` is one menu (our own core, layout and input map) drawn with Dear ImGui's draw lists, with two renderer backends and
two SDL adapters. The shared layers bring the pair the platform uses; `overlay/overlay.cmake` picks them. The spec is docs/settings-overlay.md in the kit.

| Stack | Backend + adapter | Notes |
|---|---|---|
| Xbox (NFSU1/2, Harry Potter Xbox): SDL2 (sdl2-compat) + Metal | `metal/overlay_metal.mm` + `sdl/overlay_sdl2.cpp` | call `overlay_present_metal(...)` from the renderer before presenting |
| Xbox 360 on the shared runtime: SDL3 + Metal | `metal/overlay_metal.mm` + `sdl/overlay_sdl3.cpp` | the shared host does it (`engine/x360/host`) |
| PS2, PS1/PC: SDL3 + Vulkan on MoltenVK | `vulkan/overlay_vulkan.cpp` + `sdl/overlay_sdl3.cpp` | call `overlay_present_vulkan(...)` before presenting; Vulkan functions come from the renderer's `vkGetInstanceProcAddr` |

The host calls `overlay_settings_load()`, `overlay_init()`, `overlay_sdl_event()`, `overlay_main_tick()` and the present
function, and builds the game's pad from `overlay_input_read_game(port, out)` (the values of the live input test; neutral while the
menu has the input). It must define `overlay_host_quit` and `overlay_host_fullscreen`: both SDL adapters call them. It may define
`overlay_host_pause` and `overlay_host_open_folder` (`overlay.h`).

In the runtime's CMake set `OVERLAY_BACKEND` and `OVERLAY_SDL` before `include(overlay/overlay.cmake)`: its defaults are `vulkan` and
`3`, so with the `common` layer alone (platform `other`) set `metal` and `2`. Define `OVERLAY_PREFIX="@PREFIX@"` for the game's target in
the release build, and for whatever of the overlay or the options table the player's build compiles; without it the menu
reads `PORT_*` instead of the game's variables.

```cmake
set(OVERLAY_BACKEND metal)
set(OVERLAY_SDL 2)
set(OVERLAY_TARGET my_game)
set(OVERLAY_OPTIONS_SRC games/<id>/options.cpp)
include(overlay/overlay.cmake)
target_compile_definitions(my_game PRIVATE OVERLAY_PREFIX="HP9")
```

Xbox 360 ports on the SpeedBreaker runtime keep that runtime's menu until they are migrated (docs/migration.md in the kit).

The options table is the only game-specific part, `games/<id>/options.cpp`: Xbox has a starter, others copy
`overlay/example_options.cpp`. Keep the rows the port really has, give each the three help parts, and prove each one in `docs/settings-audit-<id>.md`. `overlay_options.h` documents the row fields. Test hooks:
`<PREFIX>_OVERLAY_SCRIPT`, `<PREFIX>_OVERLAY_PAD`, `<PREFIX>_OVERLAY_SHOT`.

`overlay/tests/compile_check.sh` compiles our sources with `-Wall -Wextra -Werror` and runs the core, input-map and example-table
tests; `installer/test.sh` runs the installer's.

## Environment variables and engine-level names

Everything game-level uses `@PREFIX@_` (installer: `_NO_UI`, `_IMPORT_ISO`, `_INSTALL_DIR`, `_DATA_DIR`, `_ACTION`, `_STOP_AFTER`, `_GAME`; overlay:
`_OVERLAY_SCRIPT`, `_OVERLAY_PAD`, `_OVERLAY_SHOT`; the example options: `_FULLSCREEN`, `_FPS_CAP`, `_VOLUME`, `_KEYBOARD`, ...). Overlay rows of the shared renderer, host
and audio use the engine's names (the Xbox stack's `RECOMP_*`), not `@PREFIX@_`. Names that belong to a shared runtime, not the port, stay as that runtime has them and are not in
the template: for example the Xbox 360 SpeedBreaker runtime's `NFSMW_*` diagnostics (`smoke.sh` uses `@PREFIX@_*` stand-ins for
them: rename to what your runtime reads).

## Tests of the template

`/usr/bin/python3 -IB tests/test_new_port.py` (kit root) makes a port of every platform in a throwaway copy of the kit and checks it:
no placeholder left, shared files equal to the kit's, values it cannot represent refused, `kit_sync.py check` and `tools/publish_check.sh` pass, the Xbox starter compiles,
the documents follow the standard. `tests/test_docs_check.py` tests the checker itself.

## Licences

The kit's own code, scripts and texts are MIT (`LICENSES/MIT.txt`); the vendored parts keep their licences (`engine/xboxrecomp` MIT
with xemu's LGPL sound chip, Dear ImGui MIT, Roboto Medium Apache-2.0). A new Xbox or Xbox 360 port is MIT; the 360 recompiler, a build tool
of its own, holds one GPL part. A port on another platform starts as GPL-3.0-or-later (`LICENSE`), because its runtime may hold GPL code: change
it to MIT when it holds none ([../docs/principles.md](../docs/principles.md)). `other/tools/kit.py` and `other/tests/dmg_no_game_code.sh`
adapt parts of NFSU2Deadware and keep that credit; `new_port.sh` leaves it out of an Xbox or Xbox 360 port, which has the kit's own scripts.
A credit leaves with the code it covers.
