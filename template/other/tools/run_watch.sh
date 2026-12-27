#!/bin/bash
# SPDX-License-Identifier: MIT
# Copyright (c) 2026 sanyokkua and contributors
# Play-test with a log watch: runs the game like tools/play_dev.sh (own HOME and game clone in build/play, never your
# real player folder), keeps the full log in build/play/last.log, and shows in this terminal only what matters:
# crashes, unresolved indirect calls, bug checks, level and cutscene loads, with seconds since start. On exit it prints
# the crash block and the last loads before it.
#   tools/run_watch.sh                       build (incremental) and play the dev build
#   tools/run_watch.sh --app                 play the installed app's binary instead (no build)
#   @PREFIX@_NO_BUILD=1 tools/run_watch.sh   skip the build
#   @PREFIX@_WATCH_ALL=1 tools/run_watch.sh  show every log line
# Extracted from github.com/sanyokkua/hp1-xbox-port's tools/run_watch.sh.
# TODO(port): BIN, APP, the build command, the game-folder variable and PATTERN (your runtime's crash and load lines).
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BIN="$ROOT/build/release/@prefix@"                                   # TODO(port)
APP="/Applications/@GAME_TITLE@.app/Contents/MacOS/@prefix@"               # TODO(port)
if [[ "${1:-}" == --app ]]; then
  BIN="$APP"; @PREFIX@_NO_BUILD=1
  [[ -x "$BIN" ]] || { echo "run_watch: no installed app at $BIN"; exit 1; }
fi
P="$ROOT/build/play"
LOG="$P/last.log"
if [[ "${@PREFIX@_NO_BUILD:-0}" != 1 ]]; then
  mkdir -p "$P"
  cmake --build "$ROOT/build/release" > "$P/build.log" 2>&1 ||                            # TODO(port): your build
    { tail -40 "$P/build.log"; echo "run_watch: the build failed ($P/build.log)"; exit 1; }
fi
mkdir -p "$P/home"
[[ -d "$P/game" ]] || cp -c -R "$ROOT/game/extracted" "$P/game"       # TODO(port): the folder your disc is extracted to

# TODO(port): the runtime's crash handler line, unresolved-call line, bug check, and the archive/movie loads.
PATTERN='\[CRASH\]|ICALL\] Failed|KeBugCheck|unresolved|ABORT|assert|\.hog$|\.xmv$'
[[ "${@PREFIX@_WATCH_ALL:-0}" == 1 ]] && PATTERN='.'
echo "run_watch: $BIN"
echo "run_watch: full log -> $LOG"
cd "$P/home"
HOME="$P/home" @PREFIX@_GAME_DIR="$P/game" "$BIN" > "$LOG" 2>&1 &
PID=$!
trap 'kill $PID 2>/dev/null' INT TERM
SECONDS=0
tail -n +1 -F "$LOG" 2>/dev/null > >(grep --line-buffered -E "$PATTERN" | while IFS= read -r l; do printf '[%4ds] %s\n' "$SECONDS" "$l"; done) &
VIEW=$!
wait $PID; RC=$?
sleep 1; kill $VIEW 2>/dev/null
echo
echo "run_watch: exit code $RC after $SECONDS s"
if grep -q '\[CRASH\]' "$LOG"; then
  echo "=== CRASH ==="
  grep -n -m1 -B2 -A45 '\[CRASH\]' "$LOG"
  echo "=== last loads before it ==="
  grep -E '\.(hog|xmv)$' "$LOG" | uniq | tail -5
  exit 1
fi
grep -q 'ICALL\] Failed' "$LOG" && { echo "=== unresolved indirect calls ==="; grep 'ICALL\] Failed' "$LOG" | sort | uniq -c; }
exit $RC
