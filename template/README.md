# Port template

The starting point of a port of a console game to a native Apple Silicon macOS app (static recompilation, not emulation;
the player builds the game on their own Mac from their own disc image, and the repository and DMG hold no game files).

**What this is:** These files were extracted from working ports (github.com/sanyokkua/nfsu2-xbox-port,
nfs-hp2-ps2-port, hp7-dh-part2-x360-port and the Harry Potter ports) and genericized. They are not a framework that builds
by itself. The settings menu (`overlay/`) compiles as it is, and the installer, scripts and notices are complete in their flow,
but every place that depends on the game, the disc, the recompiler or the port's build system is a block marked
`TODO(port):`. A new port starts here, then adapts each block by looking at the closest real port.

## Use

```sh
template/scripts/new_port.sh [--bundle-id <id>] [--github-user <name>] [--author <name>] \
    <RepoName> "<Game Title>" <PREFIX> <platform: ps2|xbox|xbox360|other>
# e.g.
template/scripts/new_port.sh --github-user myname hp9-xyz-xbox-port "Some Game" HP9 xbox
```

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
2. **The identity**: the main executable and its SHA on the supported disc (`installer/install.sh`), the disc manifest used by
   `mac/import_disc.py`, the game's file types in `tests/dmg_no_game_code.sh`, `tools/publish_check.sh` and the `.gitignore`.
3. **The overlay** (below): pick the backend, write the options table, wire `overlay/overlay.cmake` into your CMake.
4. **`mac/`** (not in the template; see `mac/README.md`): `import_disc.py`, `build_game.sh`, `make_icon.sh`,
   `assemble_app.sh`. Copy them from the closest real port.
5. **`tools/`**: `kit.py`, `make_dmg.sh`, `smoke.sh`, `play_dev.sh`, `run_watch.sh`, `make_source_archive.sh`: replace the TODO blocks with your build.
6. **Docs**: `README.md` (sections as the real ports have them), `docs/PORTING.md` (the log: write it as you go, not at the
   end), `docs/settings-audit.md`, `docs/dmg/read-me-first.txt`, `CHANGELOG.md`.
7. Tests: `tests/dmg_no_game_code.sh` on a real DMG before any release; `tools/publish_check.sh` before any push.

## Which overlay backend

`overlay/` holds one menu with two renderer backends; use one and delete the other (or keep both, it costs nothing).

| Stack | Backend | Files | Notes |
|---|---|---|---|
| Xbox (NFSU1/2, Harry Potter Xbox): SDL2 (sdl2-compat) + Metal | **Metal** | `metal/overlay.mm`, `third_party/imgui/backends/imgui_impl_metal.*` | one file, ObjC++, ARC. Needs the runtime's input-blocked flag and a full-screen function (TODO(port) lines at the top of `overlay.mm`; in the NFSU2 engine they are `xbox_input_blocked` and `apple_set_fullscreen`). Call `overlay_present_metal(cmdbuf, drawable texture)` from the renderer before presenting. Build with `OVERLAY_USE_SDL2`. |
| PS2 (HP1/HP2 PS2), or an Xbox 360 port on a runtime that has no menu of its own: SDL3 + Vulkan on MoltenVK | **Vulkan** | `core-vulkan/overlay_core.cpp` (portable menu), `overlay_internal.h`, `overlay_vk.cpp`, `third_party/imgui/backends/imgui_impl_vulkan.*` | the host defines `overlay_host_fullscreen(int)` and `overlay_host_quit()`, reads `overlay_input_blocked()` and calls `overlay_present_vulkan(...)` before presenting (see the comment in `overlay.h`). The Vulkan functions come from the renderer's `vkGetInstanceProcAddr` (`IMGUI_IMPL_VULKAN_NO_PROTOTYPES`). |

Xbox 360 ports on the SpeedBreaker runtime keep that runtime's own settings menu (Dear ImGui, in its tree, with its own
player folder and `settings.toml`): there `overlay/` is a reference, not what you build. The PS2 ports' menu rows are all the game's own (`key` NULL) and live in the
game's options file; the Xbox ports' rows mostly set environment variables the runtime reads at start (`restart` rows).

The options table is the only game-specific part: copy `example_options.c`, keep the rows the port really has, and prove each
one in `docs/settings-audit.md`. `overlay_options.h` documents the row fields. Test hooks: `<PREFIX>_OVERLAY_SCRIPT="<seconds>:<action>,..."`
(open, close, up, down, left, ..., shot) and `<PREFIX>_OVERLAY_SHOT` (BMP of the drawn menu). `settings.ini` is read from the
working directory.

Verified here: `overlay_core.cpp`, `overlay_vk.cpp` (with Vulkan and SDL3 headers) and `metal/overlay.mm` (with SDL2 headers)
pass `clang++ -std=c++17 -fsyntax-only`, and `example_options.c` passes `clang -std=c11 -fsyntax-only`. Nothing was linked or run.
Dear ImGui is 1.92.9 (core + the Metal and Vulkan backends; the SDL3 backend is not included, the menu takes SDL events itself).

`tools/build_deps.sh` (SDL3, FFmpeg, MoltenVK... built from source for the minimum macOS) is not in the template: copy it from the
nearest real port, like `mac/`.

## How each tool is wired

| File | Does | State |
|---|---|---|
| `installer/install.sh` | the bundle's executable: Command Line Tools, ask for the disc, import, build, icon, put the app in /Applications, Play or Rebuild next time | flow complete; calls `mac/*` (not in the template) |
| `installer/clt.sh`, `progress.js` | wait for Apple's Command Line Tools; the progress window | complete, only the title is filled in |
| `tools/kit.py` | builds the installer's kit from the release build: recompiler, runtime objects and libraries, link and compile flags as tokens, the app without its program, the hash list of the recompiler's output | worked example of the Xbox 360 + CMake/Ninja shape: **adapt every TODO(port)**; the Xbox and PS2 ports' kits differ |
| `tools/make_dmg.sh` | release build, kit, installer, licences, DMG, sha256, runs the no-game-code test, then the LGPL source archive | skeleton: the build steps are TODO(port); the packaging steps are real |
| `tools/make_source_archive.sh` | publishes the source of the LGPL parts of the kit next to the DMG | example for FFmpeg; does nothing when no component is listed |
| `tools/publish_check.sh` | before a push: no game or recompiled files, nothing over 2 MB, no home path, no secrets | complete; add the game's extensions |
| `tools/smoke.sh` | boot gate: N seconds in a throwaway HOME, scripted START and F1, three frames captured, the last must not be black | the runtime's scripted-input variables are SpeedBreaker's; adapt to yours |
| `tools/play_dev.sh` | dev loop: build, play in a throwaway HOME, log to the terminal | skeleton |
| `tools/run_watch.sh` | the same loop, the terminal showing only crashes, unresolved calls and level loads; a crash summary at exit; `--app` runs the installed build | skeleton: set the binary, the build and the log pattern |
| `tests/dmg_no_game_code.sh` | mounts the DMG: no disc file by name, no recompiled code (names, `sub_XXXXXXXX` counts), no file that equals a disc file or a recompiler output, no window of the program, no home path | complete in structure; set `DISC_DIR`, `MAIN_EXE`, the game's extensions; restrict the code windows to code sections |

Order of a release: `tools/publish_check.sh`, `tools/make_dmg.sh` (builds, runs the DMG test), a clean install of the DMG on a
Mac with no build tools, screenshots, README and CHANGELOG, then tag and publish. Full checklist: docs/release-and-installer.md
of this kit.

## Environment variables and engine-level names

Everything game-level uses `@PREFIX@_` (installer: `_IMPORT_ISO`, `_INSTALL_DIR`, `_NO_UI`, `_BUILD_JOBS`, `_CLT_WAIT`; overlay:
`_OVERLAY_SCRIPT`, `_OVERLAY_SHOT`; the example options: `_FULLSCREEN`, `_FPS_CAP`, `_VOLUME`, `_KEYBOARD`, ...). The template carries no
`NFSU2_`, `HP2_` or `HP7` names. Overlay rows follow the same rule: on a shared engine runtime they use the engine's env names (for example the Xbox stack's
`NFSU2_*`), not `@PREFIX@_`. Names that belong to a shared runtime, not the port, stay as that runtime has them and are not in
the template: for example the Xbox 360 SpeedBreaker runtime's `NFSMW_*` diagnostics (`smoke.sh` uses `@PREFIX@_*` stand-ins for
them: rename to what your runtime reads) and the NFSU2 engine's `xbox_input_blocked` / `apple_set_fullscreen` (named in
`metal/overlay.mm` as TODO(port) hooks).

## Licences

The template is GPL-3.0-or-later like the ports it comes from (`COPYING`). Its current overlay and installer files are
extracted from those ports and keep their credits (SpeedBreaker's menu, NFSU2Deadware's installer scripts, MIT) as long
as they are in it. It carries Dear ImGui (MIT) and Roboto Medium (Apache-2.0) with their licence texts. Each extracted
file says where it came from at the top. These files are being replaced by the kit's own MIT installer and overlay
([../docs/principles.md](../docs/principles.md)); the credits leave with the code they cover.
