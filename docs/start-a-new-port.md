# Start a new port

The commands in order, for the original Xbox. Method: [process.md](process.md); platform facts:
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

## PS2 and Xbox 360: what the shared code gives

`new_port.sh ... ps2|xbox360` pulls `common` and `vulkan`, and adds starter tools to adapt
([../template/README.md](../template/README.md)).

| Reusable | From | Missing: the port brings it |
|---|---|---|
| Overlay: core, input map, font, Dear ImGui; Vulkan backend and SDL3 adapter | `shared/common/overlay`, `shared/vulkan` | the options table and the host hooks |
| Installer app, `install_steps.example.sh` | `shared/common/installer` | `installer/probe.py`, `install_steps.sh`, disc reader and copy step |
| `assemble_app.sh`, icon shape | `shared/common/mac` | the build on the player's Mac, the icon from the disc; `assemble_app.sh` needs `libSDL2`, so an SDL3-only port cannot use it as is |
| `build_deps.sh` (SDL3, sdl2-compat) | `shared/common/tools` | it installs no SDL3 headers; other libraries |
| Publish check, `kit_check.py`, `hitch_report.py`, their tests | `shared/common/tools`, `tests` | kit and DMG scripts (starters in `template/other/tools/`, weaker checks than Xbox's) |
| nothing | | recompiler, runtime, kernel, renderer, sound, saves, step lock, engine tests |
