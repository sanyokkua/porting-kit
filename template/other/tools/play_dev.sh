#!/bin/bash
# SPDX-License-Identifier: MIT
# Copyright (c) 2026 sanyokkua and contributors
# Dev play-test: the dev build in a window, the log in this terminal (and in build/play/last.log). No install, no DMG: the quick loop.
#   tools/play_dev.sh                       build (incremental) and play; Ctrl+C or Quit Game ends it
#   @PREFIX@_NO_BUILD=1 tools/play_dev.sh   play the last build as it is
# Own HOME in build/play: the player folder, saves and settings.ini stay there between runs and never touch your real
# ~/Library. The game's files come from an APFS clone (cp -c) of game/extracted. To start from a save, copy it once into
# build/play/home/Library/Application Support/<game>/ by hand.
# Extra environment passes through to the game (the runtime's diagnostics: pad log, frame dump, scripted input...).
# Extracted from github.com/sanyokkua/hp3-poa-xbox-port's and the HP1 PS2 port's (unpublished) tools/play_dev.sh pattern.
# TODO(port): BIN, the build command and the environment variable that points the runtime at the game's files.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BIN="$ROOT/build/release/@prefix@"          # TODO(port)
P="$ROOT/build/play"
if [[ "${@PREFIX@_NO_BUILD:-0}" != 1 ]]; then
  mkdir -p "$P"
  cmake --build "$ROOT/build/release" > "$P/build.log" 2>&1 ||                            # TODO(port): your build
    { tail -40 "$P/build.log"; echo "play_dev: the build failed ($P/build.log)"; exit 1; }
fi
mkdir -p "$P/home"
[[ -d "$P/game" ]] || cp -c -R "$ROOT/game/extracted" "$P/game"      # TODO(port): the folder your disc is extracted to
cd "$P/home"
HOME="$P/home" @PREFIX@_GAME_DIR="$P/game" "$BIN" 2>&1 | tee "$P/last.log"
