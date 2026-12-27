#!/bin/bash
# SPDX-License-Identifier: MIT
# Copyright (c) 2026 sanyokkua and contributors
# The installer's kit folder: what the player's Mac needs to build the games, as sources, in the repository's own places.
#   tools/pack_kit.sh <new folder>
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
[ $# = 1 ] || { echo "usage: tools/pack_kit.sh <new folder>" >&2; exit 2; }
KIT="$1"; PAPERS=(VERSION LICENSE NOTICE THIRD_PARTY_NOTICES.md)
[ ! -e "$KIT" ] || { echo "$KIT is there already" >&2; exit 1; }
for f in installer/probe.py installer/install_steps.sh mac overlay games LICENSES "${PAPERS[@]}"; do
  [ -e "$ROOT/$f" ] || { echo "$f is missing" >&2; exit 1; }
done
mkdir -p "$KIT"/{bin,licenses}; KIT="$(cd "$KIT" && pwd)"; cd "$ROOT"
cp installer/probe.py "$KIT/bin/probe"
cp installer/install_steps.sh "$KIT/bin/install_steps.sh"
chmod 755 "$KIT/bin/probe" "$KIT/bin/install_steps.sh"
# games/ brings every game.json, ready or not: the probe can name a game that is not ready yet
skip=(--exclude tests --exclude __pycache__ --exclude '*.pyc' --exclude .cache --exclude .DS_Store)
rsync -a "${skip[@]}" mac overlay games "$KIT/"

# TODO(port): the recompiler, the runtime and the libraries, for example:
#   rsync -a "${skip[@]}" runtime thirdparty "$KIT/"                       # sources, compiled on the player's Mac
#   cp build/deps/lib/libSDL3.0.dylib "$KIT/libs/"                         # libraries built for macOS 15, with their licences:
#   cp -R build/deps/share/licenses/. "$KIT/licenses/"
#   (cd <recompiler output> && shasum -a 256 -- *) > "$KIT/games/<id>/recomp/generated.sha256"
# The last one is the list of the generated files (hashes only): the player's build and tests/no_game_code.py compare with it.

cp -R LICENSES/. "$KIT/licenses/"
cp "${PAPERS[@]}" "$KIT/"
