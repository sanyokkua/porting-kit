# Shared code: the kit is the only source

Code that does not depend on a game lives in [`../shared/`](../shared/) and nowhere else. Every one of the 21 ports carries a copy that
equals the kit commit named in its `kit.lock`, so each repo builds alone: no submodule, and nothing of the kit is fetched by a build.

## The rule

- A shared fix goes into the kit first, with its test. Then it goes to the ports, in batches.
- Never edit a shared file inside a port: the port's checks fail, and the next `pull` would overwrite a committed edit.
- A port that differs from its `kit.lock` cannot push or build a DMG: `publish_check.sh` and `make_dmg.sh` stop.
- A batch ends when `tools/kit_sync.py check` is clean over all ports.

## Layers

| Layer | Holds | Used by |
|---|---|---|
| `shared/common/` | overlay (core, input, SDL2 and Metal backends, Dear ImGui, font), installer app, `assemble_app.sh`, publish check, dependency build, their tests | every port |
| `shared/vulkan/` | the overlay's Vulkan backend | no port any more: all draw with Metal |
| `shared/ps2/` | `engine/ps2/`: translators, EE, IOP, SPU2, disc, memory card, renderer on Metal ([its README](../shared/ps2/engine/ps2/README.md)) | PS2 ports |
| `shared/pc/` | `engine/pc/`: Win32, Glide, x86 helpers, the Mac host (SDL3, Metal); `tools/recomp/`: the x86 lifter ([platform notes](platforms/pc.md)) | ports of Windows PC games |
| `shared/ps1/` | `engine/ps1/`: recompiler, interpreter, renderer on Metal, the console's parts, the picture on the Mac ([platform notes](platforms/ps1.md)) | PS1 ports |
| `shared/xbox360/` | `engine/x360/` (the console: CPU, kernel, GPU on Metal, sound; `host/`: window, pads, settings rows, player folder), `tools/recomp/` (XenonRecomp, program analysis), disc tools, probe and install steps, build, kit and DMG scripts, tests | Xbox 360 ports |
| `shared/xbox/` | `engine/` (lifter, runtime, Metal renderer, kernel, sound, input, XDK hooks, step lock, Mac host), `games/common/`, probe and install steps, disc tools, kit and DMG scripts, tests | Xbox ports |

Inside a layer, a file has the path it has in a port (`shared/xbox/engine/...` is the port's `engine/...`). A file two layers need, but
not every port, is in one of them and a symbolic link in the other (`shared/xbox360/mac/xdvdfs.py`): both kinds of port get the file.

## What a port owns

- `games/<id>/`: everything about one game (hooks, addresses, options, seeds, its tests, its settings migration).
- `installer/installer.json`, `installer/icon.svg`, the README, VERSION, CHANGELOG, notices, licences and `docs/`.
- A port without the xbox layer also owns its `engine/` (not `engine/ps2/`, `engine/pc/` or `engine/ps1/`, when it has that layer), `mac/`, `tools/`, `tests/` and `games/common/`, next to the common
  layer's files in them.

[`../shared/owned.txt`](../shared/owned.txt) is the one list of owned files inside the shared folders.

## The sync tool

```bash
tools/kit_sync.py check <port>...                       # what differs between the ports and the kit; exit 1 if anything does
tools/kit_sync.py pull <port> --layers common,xbox      # kit -> port; stages the change, commits nothing
```

- `pull` refuses (exit 2) when `shared/` has uncommitted changes, when the port has uncommitted changes in shared files, or when
  the port has files there that the kit does not know. Move the unknown ones to `games/<id>/`, take them into the kit, or drop them with
  `--remove-extra`. The layers are remembered in `kit.lock`.
- `kit.lock` in the port names the kit's commit (the last one that changed `shared/`), the layers, and each file's mode and git
  blob id. So a kit commit that ports name must never be rewritten or squashed.
- `tools/kit_check.py` in the port compares the port with `kit.lock` and needs no kit. `publish_check.sh` and `make_dmg.sh` run it: a
  changed shared file stops a push and a DMG.

## State of the ports at the releases of 2026-12-27

Each platform was released from a kit branch of its own, `dmg-take-xbox`, `-x360`, `-x360-hp7a`, `-x360-kfp`, `-pc`, `-ps1` and `-ps2`. The ports'
`kit.lock` files name the last commits of these branches. They are parents of the merge that brought all layers together here, so they stay in the history of
`main`, with or without the branches. `check` therefore reports
differences for every port until its next `pull`. These are the expected ones:

| Files | Ports | Why |
|---|---|---|
| `kit.lock` | all | names the release branch |
| `installer/tests/MultiGameTests.swift` | all | one test for all platforms; the PC, the PS1 and the other ports were released with three versions of it |
| `overlay/core/fps_meter.h`, its test, `overlay/overlay.cmake`, `overlay/tests/compile_check.sh` | all but PC and PS1 | the FPS meter came into the common layer with the PC and PS1 ports. The other ports do not use it |
| `tests/audio_test.sh`, `tests/host_test.py` | Deathly Hallows Part 1, Kung Fu Panda | newer in the kit: they also run inside a port, and take a game's own stand-ins |
| `engine/x360/host/import_old.cpp` and its test | Kung Fu Panda | newer in the kit: two first starts at once cannot copy the old saves twice. Kung Fu Panda has no earlier version, so nothing is missing there |
| `engine/x360/gpu/renderer.mm`, `engine/x360/x360.h`, `tests/gpu_metal_test.mm` | Deathly Hallows Part 1 | **two versions are needed.** The port has the option `last_counts_first` (lamps seen through walls), which the kit lacks |

Before Deathly Hallows Part 1 pulls again, `last_counts_first` must come from `dmg-take-x360-hp7a` into `shared/xbox360`. Otherwise the pull removes it. It is off
unless a game sets it.

## A shared fix, step by step

1. Reproduce it in one port. Write the test and the fix in `shared/`, commit in the kit.
2. `pull` into that port, build, run its suites, replay a recording against the build before.
3. Collect more fixes. When the batch is ready, `pull` into every port, build, test, and release them together.
4. `check` over all ports must be clean at the end of a batch.

A fix found while working in a port is reported to the kit with its evidence, not patched in the port. Only a crash or a loss of
data goes out before the batch is complete.
