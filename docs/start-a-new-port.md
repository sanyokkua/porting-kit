# Start a new port

The commands in order, for the original Xbox; [the other platforms](#the-other-platforms-what-the-shared-code-gives) are below. Method: [process.md](process.md); platform facts:
[platforms/xbox.md](platforms/xbox.md). Do the research and disc facts first ([preparation.md](preparation.md)).

```sh
# 1. In the kit: make the port in work/<Repo>/ (copies the shared code and stages it). Several games: --games.
template/scripts/new_port.sh <Repo> "<Game Title>" <PREFIX> xbox
cd work/<Repo> && git add -A && git commit -m "Start from the porting kit"

# 2. Later, after a fix in the kit (commit your work first):
/usr/bin/python3 -IB <kit>/tools/kit_sync.py pull .

# 3. Tools and dependencies (needs the network once)
brew install cmake ninja
python3 -m venv .venv && .venv/bin/pip install 'capstone<6'
tools/build_deps.sh
```

4. **Disc check.** Fill `games/<id>/game.json`: `xbe.title_id`, `xbe.sections` (per section `[name, raw size, SHA-1 from the
   section header]`, from your own disc), `copy`, `data_files`, `space_needed_mb`. Title and space also go into
   `installer/installer.json`. The title id is in the output of
   `cd engine/xboxrecomp && ../../.venv/bin/python3 -m tools.xbe_parser <default.xbe>`; no shared tool writes the section
   list. Check `MMIO_SECTIONS` in `lift.env`. Then:

```sh
/usr/bin/python3 -IB mac/copy_disc.py --game <id> <your .iso> game/<id>
/usr/bin/python3 -IB mac/xbe_check.py --game <id> game/<id>/default.xbe

# 5. First build: translate and compile
GAME_XBE=game/<id>/default.xbe tools/build_release.sh <id>
tools/play.sh <id>                      # log: ~/Library/Application Support/<title>/dev/logs/last.log
```

6. **Seeds.** After each run add the failed indirect calls, then build again:
   `GAME_XBE=game/<id>/default.xbe tools/seed_icalls.sh <id> <log>`. Look for missed functions with
   `.venv/bin/python3 tools/immscan.py`, check the jump tables with `.venv/bin/python3 tools/switchaudit.py <id>`
   ([platforms/xbox.md](platforms/xbox.md#3-missing-and-broken-functions-seeds-and-stubs-the-most-common-bug-class)).
7. **First menu.** The starter has no hooks: add the XDK functions to `games/<id>/hooks.c` (addresses with
   `tools/sigmatch.py` against a finished port) until the game reaches its menu. F1 opens the settings menu.
8. **Checks**, after every change and before a push:

```sh
RECOMP_NO_DIALOG=1 tools/smoke.sh <id>                  # boots in a throwaway HOME
ctest --test-dir build/release/<id>
/usr/bin/python3 -IB tests/test_probe.py                # and the other tests/test_*.py
installer/test.sh && overlay/tests/compile_check.sh
tools/kit_check.py && tools/publish_check.sh
```

## The other platforms: what the shared code gives

Steps 1 and 2 are the same everywhere. `new_port.sh` prints the next commands of its platform; the starter tools are listed in
[../template/README.md](../template/README.md).

| Platform | Shared code | The port brings |
|---|---|---|
| **Xbox 360** (`xbox360`) | everything but the game: `common` and `xbox360` (runtime, Metal renderer, recompiler, disc tools, installer steps, tests) | `games/<id>/`: `game.json`, `recomp.toml`, `game.cpp`, hooks, the shader recipe. Order of work: [Xbox 360, section 1](platforms/xbox360.md#1-start-here-the-order-of-work) |
| **PS2** (`ps2`) | the overlay and installer of `common`, and `shared/ps2` (translators, EE, IOP, SPU2, disc, memory card, Metal renderer). `new_port.sh` still pulls `common,vulkan`: commit, then pull again with `--layers common,ps2`, and set `OVERLAY_BACKEND` to `metal` before the include of `overlay.cmake` | `games/<id>/program.txt`, the reader of the game's display lists, the window, disc check, build and kit scripts ([its README](../shared/ps2/engine/ps2/README.md), [PS2](platforms/ps2.md)) |
| **Windows PC, PS1** (`other`) | `common`; the engines are the layers `pc` and `ps1` ([where they are](shared-code.md#layers)) | the game's folder, disc check, build and kit scripts; on the PS1 the runtime too ([PC](platforms/pc.md), [PS1](platforms/ps1.md)) |
| **another console** (`other`) | `common`: overlay on Metal, installer app, `assemble_app.sh`, publish check, `kit_check.py` | recompiler, runtime, kernel, renderer, sound, saves, step lock, engine tests |

For an SDL3-only port: `tools/build_deps.sh --sdl3-only` brings SDL3 with its headers, and `"frameworks": ["libSDL3.0.dylib"]` in
`game.json` tells `mac/assemble_app.sh` to put only that into the app. The starter DMG and kit scripts of `ps2` and `other` check less than those of the Xbox layers.
