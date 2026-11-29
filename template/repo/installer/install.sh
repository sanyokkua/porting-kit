#!/bin/bash
# @GAME_TITLE@ Installer: the bundle's executable. The game is built on the player's Mac from their own disc image:
#   1. Apple's Command Line Tools (clt.sh)
#   2. the disc image: its files into ~/Library/Application Support/@GAME_TITLE@/game, the main executable checked
#   3. the game's program translated to C/C++ and compiled with clang (mac/build_game.sh), the icon from the disc's title image
#   4. "@GAME_TITLE@.app" in /Applications (~/Applications when /Applications isn't writable), then opened
# The installer holds no game code or data.
# Extracted from github.com/sanyokkua/nfsu2-xbox-port's installer/install.sh (GPL-3.0-or-later), the same flow as
# github.com/sanyokkua/nfs-hp2-ps2-port's; originally based on NFSU2Deadware's tools/dmg (MIT, LICENSES/MIT-NFSU2Deadware.txt).
# Environment: @PREFIX@_IMPORT_ISO=<iso> (no file dialog), @PREFIX@_INSTALL_DIR=<folder> (where the app goes), @PREFIX@_NO_UI=1
# (no dialogs, no progress window, no opening: tests), @PREFIX@_BUILD_JOBS=<n>.
#
# TODO(port): the mac/ scripts this calls (import_disc.py, build_game.sh, make_icon.sh, assemble_app.sh) are NOT in the
# template: copy them from the closest real port and adapt (see mac/README.md for what each one must do). Every TODO(port)
# below marks a game-specific step.
set -uo pipefail
RES="$(cd "$(dirname "$0")/../Resources" && pwd)"
KIT="$RES/kit"
VERSION="$(cat "$KIT/VERSION")"
TITLE="@GAME_TITLE@"
USER_DIR="$HOME/Library/Application Support/$TITLE"
GAME="$USER_DIR/game"
WORK="$USER_DIR/build"
APP_NAME="$TITLE.app"
# TODO(port): the main executable on the supported disc (default.xbe, default.xex, the PS2's SLxS_xxx.xx) and its SHA-1: the
# "already installed" check. The player's disc check is mac/import_disc.py's (every file against a manifest); this hash is
# only for telling a finished install from an empty folder.
MAIN_EXE="TODO_main_executable"
MAIN_SHA=0000000000000000000000000000000000000000
mkdir -p "$USER_DIR/logs" "$WORK"
LOG="$USER_DIR/logs/install.log"
PROG="$WORK/progress.txt"
exec >"$LOG" 2>&1
echo "installer $VERSION, macOS $(sw_vers -productVersion), $(date)"
: > "$PROG"

ui() { [ -z "${@PREFIX@_NO_UI:-}" ]; }
alert() { ui && /usr/bin/osascript -e "display alert \"$TITLE\" message \"$1\" as critical" >/dev/null 2>&1; echo "alert: $1"; }
fail() { echo "100 ERROR: $1" >> "$PROG"; alert "$1

The log: ~/Library/Application Support/$TITLE/logs/install.log"; exit 1; }
say() { echo "$1 $2" >> "$PROG"; echo "== $2"; }

# where the app goes
if [ -n "${@PREFIX@_INSTALL_DIR:-}" ]; then DEST="${@PREFIX@_INSTALL_DIR}"
elif [ -w /Applications ]; then DEST=/Applications
else DEST="$HOME/Applications"; fi
mkdir -p "$DEST"

# built already: open it, or build it again
if [ -d "$DEST/$APP_NAME" ] && ui; then
  choice=$(/usr/bin/osascript -e "button returned of (display dialog \"$TITLE is installed in $DEST.\" buttons {\"Rebuild\", \"Quit\", \"Play\"} default button \"Play\" with title \"$TITLE\")" 2>/dev/null)
  case "$choice" in
    Play) open "$DEST/$APP_NAME"; exit 0 ;;
    Rebuild) ;;
    *) exit 0 ;;
  esac
fi

# 1. Command Line Tools
bash "$KIT/clt.sh" "$PROG" || fail "Apple's Command Line Tools are needed to build the game. In Terminal: xcode-select --install"

# 2. the disc
installed() { [ "$(shasum -a 1 "$GAME/$MAIN_EXE" 2>/dev/null | cut -d' ' -f1)" = "$MAIN_SHA" ]; }
if ! installed; then
  ISO="${@PREFIX@_IMPORT_ISO:-}"
  if [ -z "$ISO" ]; then
    ui || fail "no disc image (@PREFIX@_IMPORT_ISO)"
    # TODO(port): the prompt names the game, platform and region; the file types the disc image comes in.
    ISO=$(/usr/bin/osascript -e "POSIX path of (choose file with prompt \"Choose your disc image of $TITLE (@PLATFORM_NAME@):\" of type {\"iso\", \"public.iso-image\", \"public.data\"})" 2>/dev/null) || exit 0
  fi
  [ -f "$ISO" ] || fail "No such disc image: $ISO"
  ui && { /usr/bin/osascript -l JavaScript "$KIT/progress.js" "$PROG" >/dev/null 2>&1 & }
  say 2 "Copying the game's files from the disc image"
  # TODO(port): mac/import_disc.py <iso> <game dir>: reads the disc image, copies its files, checks them (SHA of each file
  # against the manifest). Exit codes below are the ones the real ports use.
  /usr/bin/python3 -I "$KIT/mac/import_disc.py" "$ISO" "$GAME"
  case $? in
    0) ;;
    3) fail "That file is not a disc image of the right kind." ;;
    4) fail "That disc image is not $TITLE." ;;
    5) fail "This edition of $TITLE is not supported yet." ;;
    *) fail "Copying the disc image failed." ;;
  esac
else
  ui && { /usr/bin/osascript -l JavaScript "$KIT/progress.js" "$PROG" >/dev/null 2>&1 & }
fi

# 3. the game's program recompiled and compiled; the icon
rm -rf "$WORK/game"
# TODO(port): mac/build_game.sh <kit build> <game dir> <kit libs> <work dir> <output program> <progress file>: runs the
# recompiler on the player's executable, compiles the output with clang, links it with the kit's objects. Progress lines
# "N text" (N 3..94) go to the progress file.
bash "$KIT/mac/build_game.sh" "$KIT/build" "$GAME" "$KIT/libs" "$WORK/game" "$WORK/@prefix@" "$PROG" \
  || fail "Building the game failed."
say 95 "Making the icon from the disc's title image"
ICON="$WORK/@prefix@.icns"
# TODO(port): mac/make_icon.sh <disc's main executable> <icns out>: the icon comes from the player's disc, never from the DMG.
bash "$KIT/mac/make_icon.sh" "$GAME/$MAIN_EXE" "$ICON" || { echo "no icon"; ICON=-; }

# 4. the app
say 97 "Putting $TITLE in $DEST"
# TODO(port): mac/assemble_app.sh <program> <libs> <icon> <app out> <version>: Info.plist (bundle id @BUNDLE_ID@), the
# program, the libraries, ad-hoc codesign.
bash "$KIT/mac/assemble_app.sh" "$WORK/@prefix@" "$KIT/libs" "$ICON" "$DEST/$APP_NAME" "$VERSION" \
  || fail "Putting the app in $DEST failed."
rm -rf "$WORK/game" "$WORK/@prefix@" "$WORK/@prefix@.icns"   # the build's copy of the game's code goes; the game's files stay
say 100 "Done: $TITLE is in $DEST"
echo "installed: $DEST/$APP_NAME"
ui && { sleep 1; open "$DEST/$APP_NAME"; }
exit 0
