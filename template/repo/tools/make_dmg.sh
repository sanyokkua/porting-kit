#!/bin/bash
# The players' DMG: "@GAME_TITLE@ Installer.app" with its kit (the recompiler, the runtime as compiled objects, the app's
# libraries for macOS 15+). No game code and no game data: the installer recompiles and builds the game on the player's Mac
# from their own disc image. Checked by tests/dmg_no_game_code.sh before it is called done.
#   tools/make_dmg.sh [<disc>...] -> build/dmg/@REPO@-<version>.dmg (+ .sha256), and, if the kit has LGPL parts, the source
#                             archive <same>-third-party-source.tar.xz (tools/make_source_archive.sh)
# <disc>: an extracted disc folder per game in the DMG, for tests/dmg_no_game_code.sh (none: its DISC_DIR default).
#
# One game or several. A single-game repo has no games/ folder: one kit at kit/. A repo with several games
# (docs/project-structure.md in the kit, "Several games in one repo") has games/<id>/game.json per game; every game with
# "ready": true is built and gets its own part of the kit at kit/games/<id>/ (tools/kit.py --game <id>), and every
# game.json goes in, ready or not, so the probe can name a game that is not ready yet.
# Extracted from github.com/sanyokkua/hp7-dh-part2-x360-port's tools/make_dmg.sh (GPL-3.0-or-later; the Xbox 360 stack).
#
# TODO(port): the blocks marked TODO(port) are the real port's build steps; replace them with this port's. What must stay:
#   - refuse to build from uncommitted kit sources (the DMG's SOURCE.txt names a commit),
#   - the release build is made with Apple's clang from the Command Line Tools (the player's compiler),
#   - the kit (tools/kit.py), the installer, the licences and notices go in; no game file, no recompiled code, no icon,
#   - tests/dmg_no_game_code.sh runs on the finished DMG.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT"
export PATH="/opt/homebrew/bin:$PATH"
VERSION="$(cat VERSION)"
NAME="@GAME_TITLE@"
SLUG="@REPO@"
OUT=build/dmg; STAGE="$OUT/stage"; KIT="$OUT/kit"; APP="$STAGE/$NAME Installer.app"
DMG="$OUT/$SLUG-$VERSION.dmg"
DEPS="$ROOT/build/deps"
# TODO(port): the folders and files the kit is built from.
[ -z "$(git status --porcelain -- engine runtime recomp config thirdparty mac installer tools overlay CMakeLists.txt VERSION CHANGELOG.md 2>/dev/null)" ] \
  || { echo "uncommitted changes in the kit's sources: commit them first"; exit 1; }
CC="$(xcrun -f clang)"; CXX="$(xcrun -f clang++)"
json() { /usr/bin/python3 -IB -c 'import json,sys; print(json.load(open(sys.argv[1])).get(sys.argv[2], ""))' "$1" "$2"; }
# the games in this DMG: the ready ones of games/*/game.json, or "" for a single-game repo (no games/ folder)
GAMES=()
if compgen -G "games/*/game.json" >/dev/null; then
  for f in games/*/game.json; do
    [ "$(json "$f" ready)" = True ] && GAMES+=("$(json "$f" id)")
  done
  [ "${#GAMES[@]}" -gt 0 ] || { echo "no game is ready (games/*/game.json \"ready\": true)"; exit 1; }
else
  GAMES=("")
fi

# TODO(port): build the dependencies for macOS 15 (SDL3, the Vulkan loader, FFmpeg...) into build/deps if the port needs them:
#   [ -f "$DEPS/lib/libSDL3.0.dylib" ] || { echo "run tools/build_deps.sh build/deps first"; exit 1; }
# TODO(port): build the recompiler from the vendored sources (thirdparty/<recompiler>) with $CC/$CXX, arm64, target 15.0,
#   -ffile-prefix-map=$ROOT=. so no path of this Mac ends up in it:
#   RECOMP_BIN=build/kit-recompiler/<recompiler>
RECOMP_BIN="${RECOMP_BIN:-build/kit-recompiler/recompiler}"
# TODO(port): configure and build the runtime (and, to link and test it here, the recompiled code of this Mac's disc) in build/kit
#   (several games: build/kit/<id> for each id in "${GAMES[@]}", e.g. -DGAME=<id>) with $CC/$CXX (Release):
#   cmake -S . -B build/kit -G Ninja -DCMAKE_BUILD_TYPE=Release ...; ninja -C build/kit <target>

rm -rf "$OUT" && mkdir -p "$STAGE" "$KIT"
# the kit: the recompiler, its config, the runtime's objects, the app without its program (tools/kit.py); our scripts
for id in "${GAMES[@]}"; do
  if [ -z "$id" ]; then python3 -IB tools/kit.py build/kit "$RECOMP_BIN" "$KIT"
  else python3 -IB tools/kit.py --game "$id" "build/kit/$id" "$RECOMP_BIN" "$KIT"; fi
done
mkdir -p "$KIT/mac" "$KIT/bin" "$KIT/licenses"
# every game's description, ready or not (several games only): the probe reads them all
if [ -n "${GAMES[0]}" ]; then
  for f in games/*/game.json; do
    id="$(basename "$(dirname "$f")")"; mkdir -p "$KIT/games/$id"; cp "$f" "$KIT/games/$id/game.json"
  done
fi
# TODO(port): the mac/ scripts the install steps run (see mac/README.md): disc copy, build, icon, app assembly (+ helpers).
cp mac/build_game.sh mac/assemble_app.sh mac/make_icon.sh "$KIT/mac/"
# the probe and the install steps the installer app runs (installer.json names them under kit/bin/)
# TODO(port): your filled-in copies of installer/probe.example.py and installer/install_steps.example.sh
cp installer/probe.example.py "$KIT/bin/probe" && cp installer/install_steps.example.sh "$KIT/bin/install_steps.sh"
chmod 755 "$KIT/bin/probe" "$KIT/bin/install_steps.sh"
echo "$VERSION" > "$KIT/VERSION"
# licences and notices
cp -R LICENSES/. "$KIT/licenses/"
[ -d "$DEPS/share/licenses" ] && cp -R "$DEPS/share/licenses/." "$KIT/licenses/"
cp COPYING NOTICE THIRD_PARTY_NOTICES.md "$KIT/"
# TODO(port): say where every part of the kit's source is (this repository at the tag, plus each vendored upstream and its patches).
echo "$NAME for Mac $VERSION ($(git rev-parse --short HEAD)): the source of everything in this kit is https://github.com/@GITHUB_USER@/@REPO@/tree/v$VERSION" > "$KIT/SOURCE.txt"
IVER="$(/usr/bin/python3 -IB -c 'import json,sys; print(json.load(open(sys.argv[1]))["version"])' installer/installer.json)"
[ "$IVER" = "$VERSION" ] || { echo "installer/installer.json says version $IVER, VERSION says $VERSION: make them the same"; exit 1; }
# the installer app (the kit's own SwiftUI app; it copies the kit into its Resources and signs ad hoc)
installer/build_installer.sh "$STAGE" --config installer/installer.json --changelog CHANGELOG.md --kit "$KIT"
[ -d "$APP" ] || { echo "the installer app was not built: $APP"; exit 1; }
# the DMG's other files
cp docs/dmg/read-me-first.txt "$STAGE/Read me first.txt"    # TODO(port): write docs/dmg/read-me-first.txt (see the real ports')
cp THIRD_PARTY_NOTICES.md "$STAGE/Third-party notices.md"
ln -s /Applications "$STAGE/Applications"
hdiutil create -quiet -volname "$NAME" -srcfolder "$STAGE" -fs HFS+ -format UDZO "$DMG"
(cd "$OUT" && shasum -a 256 "$(basename "$DMG")" > "$(basename "$DMG").sha256")
tests/dmg_no_game_code.sh "$DMG" "$@"
echo "dmg: $DMG ($(du -h "$DMG" | cut -f1))"
# the LGPL source archive published next to it (does nothing when the kit has no LGPL part)
tools/make_source_archive.sh
