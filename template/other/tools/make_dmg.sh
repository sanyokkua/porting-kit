#!/bin/bash
# SPDX-License-Identifier: MIT
# Copyright (c) 2026 sanyokkua and contributors
# The players' DMG: "@GAME_TITLE@ - Installer <version>.app" with its kit (the recompiler, the runtime as compiled objects, the app's
# libraries for macOS 15+). No game code and no game data: the installer recompiles and builds the game on the player's Mac
# from their own disc image. Checked by tests/dmg_no_game_code.sh before it is called done.
#   tools/make_dmg.sh [<disc>...] -> build/dmg/@REPO@-<version>.dmg (+ .sha256), and, if the kit has LGPL parts, the source
#                             archive <same>-third-party-source.tar.xz (tools/make_source_archive.sh)
# <disc>: an extracted disc folder per game in the DMG, for tests/dmg_no_game_code.sh (none: its DISC_DIR default).
#
# Every game has games/<id>/game.json. One with "ready": true is built and gets its part of the kit at kit/games/<id>/
# (tools/pack_kit.sh); every game.json goes in, ready or not, so the probe can name a game that is not ready yet.
# Extracted from github.com/sanyokkua/hp7-dh-part2-x360-port's tools/make_dmg.sh (the Xbox 360 stack).
#
# TODO(port): the blocks marked TODO(port) are the real port's build steps; replace them with this port's. What must stay:
#   - refuse to build from uncommitted kit sources (the DMG's SOURCE.txt names a commit),
#   - the release build is made with Apple's clang from the Command Line Tools (the player's compiler),
#   - the kit (tools/pack_kit.sh), the installer, the licences and notices go in; no game file, no recompiled code, no icon,
#   - tests/dmg_no_game_code.sh runs on the finished DMG.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT"
export PATH="/opt/homebrew/bin:$PATH"
VERSION="$(cat VERSION)"
NAME="@GAME_TITLE@"
SLUG="@REPO@"
OUT=build/dmg; STAGE="$OUT/stage"; KIT="$OUT/kit"
DMG="$OUT/$SLUG-$VERSION.dmg"
DEPS="$ROOT/build/deps"
# TODO(port): the folders and files the kit is built from.
[ -z "$(git status --porcelain -- engine runtime recomp config thirdparty mac installer tools overlay games CMakeLists.txt VERSION CHANGELOG.md 2>/dev/null)" ] \
  || { echo "uncommitted changes in the kit's sources: commit them first"; exit 1; }
/usr/bin/python3 -IB tools/kit_check.py || exit 1        # the shared code is the porting kit's (kit.lock)
CC="$(xcrun -f clang)"; CXX="$(xcrun -f clang++)"
json() { /usr/bin/python3 -IB -c 'import json,sys; print(json.load(open(sys.argv[1])).get(sys.argv[2], ""))' "$1" "$2"; }
# the games in this DMG: the ready ones of games/*/game.json
GAMES=()
for f in games/*/game.json; do
  if [ "$(json "$f" ready)" = True ]; then GAMES+=("$(json "$f" id)"); fi
done
[ "${#GAMES[@]}" -gt 0 ] || { echo "no game is ready (games/*/game.json \"ready\": true)"; exit 1; }

# TODO(port): build the dependencies for macOS 15 (SDL3, the Vulkan loader, FFmpeg...) into build/deps if the port needs them:
#   [ -f "$DEPS/lib/libSDL3.0.dylib" ] || { echo "run tools/build_deps.sh build/deps first"; exit 1; }
# TODO(port): build the recompiler from the vendored sources (thirdparty/<recompiler>) with $CC/$CXX, arm64, target 15.0,
#   -ffile-prefix-map=$ROOT=. so no path of this Mac ends up in it:
#   RECOMP_BIN=build/kit-recompiler/<recompiler>
RECOMP_BIN="${RECOMP_BIN:-build/kit-recompiler/recompiler}"
# TODO(port): configure and build the runtime (and, to link and test it here, the recompiled code of this Mac's disc) in build/kit/<id>
#   for each id in "${GAMES[@]}", with $CC/$CXX (Release):
#   cmake -S . -B build/kit/<id> -G Ninja -DCMAKE_BUILD_TYPE=Release -DGAME=<id> ...; ninja -C build/kit/<id> <id>_recomp

rm -rf "$OUT" && mkdir -p "$STAGE"
RECOMP_BIN="$RECOMP_BIN" tools/pack_kit.sh "$KIT"        # our scripts, the games' descriptions, licences; TODO(port): the rest
# licences and notices
cp -R LICENSES/. "$KIT/licenses/"
[ -d "$DEPS/share/licenses" ] && cp -R "$DEPS/share/licenses/." "$KIT/licenses/"
cp LICENSE NOTICE THIRD_PARTY_NOTICES.md "$KIT/"
# TODO(port): say where every part of the kit's source is (this repository at the tag, plus each vendored upstream and its patches).
echo "$NAME for Mac $VERSION ($(git rev-parse --short HEAD)): the source of everything in this kit is https://github.com/@GITHUB_USER@/@REPO@/tree/v$VERSION" > "$KIT/SOURCE.txt"
IVER="$(/usr/bin/python3 -IB -c 'import json,sys; print(json.load(open(sys.argv[1]))["version"])' installer/installer.json)"
[ "$IVER" = "$VERSION" ] || { echo "installer/installer.json says version $IVER, VERSION says $VERSION: make them the same"; exit 1; }
# the installer app (the kit's own SwiftUI app; it copies the kit into its Resources and signs ad hoc)
installer/build_installer.sh "$STAGE" --config installer/installer.json --changelog CHANGELOG.md --kit "$KIT"
installer/dmg/pack_dmg.sh "$STAGE" "$DMG"      # adds the read-me, the news and the credits, then packs
tests/dmg_no_game_code.sh "$DMG" "$@"
echo "dmg: $DMG ($(du -h "$DMG" | cut -f1))"
# the LGPL source archive published next to it (does nothing when the kit has no LGPL part)
tools/make_source_archive.sh
