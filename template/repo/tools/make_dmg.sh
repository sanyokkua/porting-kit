#!/bin/bash
# The players' DMG: "@GAME_TITLE@ Installer.app" with its kit (the recompiler, the runtime as compiled objects, the app's
# libraries for macOS 15+). No game code and no game data: the installer recompiles and builds the game on the player's Mac
# from their own disc image. Checked by tests/dmg_no_game_code.sh before it is called done.
#   tools/make_dmg.sh      -> build/dmg/@REPO@-<version>.dmg (+ .sha256), and, if the kit has LGPL parts, the source archive
#                             <same>-third-party-source.tar.xz (tools/make_source_archive.sh)
# Extracted from github.com/sanyokkua/hp7-dh-part2-x360-port's tools/make_dmg.sh (GPL-3.0-or-later; the Xbox 360 stack);
# the DMG model comes from NFSU2Deadware (MIT, LICENSES/MIT-NFSU2Deadware.txt).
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
BUNDLE_ID="@BUNDLE_ID@"
OUT=build/dmg; STAGE="$OUT/stage"; APP="$STAGE/$NAME Installer.app"; KIT="$APP/Contents/Resources/kit"
DMG="$OUT/$SLUG-$VERSION.dmg"
DEPS="$ROOT/build/deps"
# TODO(port): the folders and files the kit is built from.
[ -z "$(git status --porcelain -- engine runtime recomp config thirdparty mac installer tools overlay CMakeLists.txt VERSION CHANGELOG.md 2>/dev/null)" ] \
  || { echo "uncommitted changes in the kit's sources: commit them first"; exit 1; }
CC="$(xcrun -f clang)"; CXX="$(xcrun -f clang++)"

# TODO(port): build the dependencies for macOS 15 (SDL3, the Vulkan loader, FFmpeg...) into build/deps if the port needs them:
#   [ -f "$DEPS/lib/libSDL3.0.dylib" ] || { echo "run tools/build_deps.sh build/deps first"; exit 1; }
# TODO(port): build the recompiler from the vendored sources (thirdparty/<recompiler>) with $CC/$CXX, arm64, target 15.0,
#   -ffile-prefix-map=$ROOT=. so no path of this Mac ends up in it:
#   RECOMP_BIN=build/kit-recompiler/<recompiler>
RECOMP_BIN="${RECOMP_BIN:-build/kit-recompiler/recompiler}"
# TODO(port): configure and build the runtime (and, to link and test it here, the recompiled code of this Mac's disc) in build/kit
#   with $CC/$CXX (Release): cmake -S . -B build/kit -G Ninja -DCMAKE_BUILD_TYPE=Release ...; ninja -C build/kit <target>

rm -rf "$OUT" && mkdir -p "$APP/Contents/MacOS"
# the kit: the recompiler, its config, the runtime's objects, the app without its program (tools/kit.py); our scripts
python3 -I tools/kit.py build/kit "$RECOMP_BIN" "$KIT"
mkdir -p "$KIT/mac" "$KIT/licenses"
# TODO(port): the mac/ scripts the installer runs (see mac/README.md): disc import, build, icon, app assembly (+ helpers).
cp mac/build_game.sh mac/assemble_app.sh mac/make_icon.sh mac/import_disc.py "$KIT/mac/"
# the installer
cp installer/install.sh "$APP/Contents/MacOS/installer" && chmod 755 "$APP/Contents/MacOS/installer"
cp installer/clt.sh installer/progress.js "$KIT/"
echo "$VERSION" > "$KIT/VERSION"
cat > "$APP/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleName</key><string>$NAME Installer</string>
  <key>CFBundleIdentifier</key><string>$BUNDLE_ID.installer</string>
  <key>CFBundleExecutable</key><string>installer</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>$VERSION</string>
  <key>CFBundleVersion</key><string>$VERSION</string>
  <key>LSMinimumSystemVersion</key><string>15.0</string>
</dict></plist>
PLIST
# licences and notices
cp -R LICENSES/. "$KIT/licenses/"
[ -d "$DEPS/share/licenses" ] && cp -R "$DEPS/share/licenses/." "$KIT/licenses/"
cp COPYING NOTICE THIRD_PARTY_NOTICES.md "$KIT/"
# TODO(port): say where every part of the kit's source is (this repository at the tag, plus each vendored upstream and its patches).
echo "$NAME for Mac $VERSION ($(git rev-parse --short HEAD)): the source of everything in this kit is https://github.com/@GITHUB_USER@/@REPO@/tree/v$VERSION" > "$KIT/SOURCE.txt"
codesign --force --sign - "$APP" >/dev/null 2>&1
# the DMG's other files
cp docs/dmg/read-me-first.txt "$STAGE/Read me first.txt"    # TODO(port): write docs/dmg/read-me-first.txt (see the real ports')
cp THIRD_PARTY_NOTICES.md "$STAGE/Third-party notices.md"
ln -s /Applications "$STAGE/Applications"
hdiutil create -quiet -volname "$NAME" -srcfolder "$STAGE" -fs HFS+ -format UDZO "$DMG"
(cd "$OUT" && shasum -a 256 "$(basename "$DMG")" > "$(basename "$DMG").sha256")
tests/dmg_no_game_code.sh "$DMG"
echo "dmg: $DMG ($(du -h "$DMG" | cut -f1))"
# the LGPL source archive published next to it (does nothing when the kit has no LGPL part)
tools/make_source_archive.sh
