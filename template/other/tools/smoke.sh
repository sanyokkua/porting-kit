#!/bin/bash
# SPDX-License-Identifier: MIT
# Copyright (c) 2026 sanyokkua and contributors
# Boot gate: runs the dev build for N seconds in a throwaway HOME on this Mac's own extracted disc, with scripted input, and
# captures the presented frames. Passes when the game is still running at the end (no crash or hang report) and the last
# capture is not black.   tools/smoke.sh [seconds=60] [binary=build/release/@prefix@]
# Extracted from github.com/sanyokkua/hp7-dh-part2-x360-port's tools/smoke.sh.
# TODO(port): this is the Xbox 360 runtime's shape (SpeedBreaker's scripted input and frame capture). Replace the SMOKE_ENV
# lines with whatever your runtime offers to press START, open the overlay (F1) and save a presented frame as a PPM; if it
# offers none, add one: a boot gate that only checks "still running" misses a black screen.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SECS="${1:-60}"; BIN="$(cd "$(dirname "${2:-$ROOT/build/release/@prefix@}")" && pwd)/$(basename "${2:-@prefix@}")"
GAME_FILES="$ROOT/game/files"        # TODO(port): where this Mac's disc is extracted (git-ignored)
[[ -x "$BIN" ]] || { echo "smoke: no $BIN (build it first)"; exit 1; }
[[ -d "$GAME_FILES" ]] || { echo "smoke: no $GAME_FILES (your disc, extracted)"; exit 1; }
T="$(mktemp -d "${TMPDIR:-/tmp}/@prefix@-smoke.XXXXXX")"
mkdir -p "$T/home" "$T/run/build"
# timeout(1) is not on a stock macOS: use it when present, else a background watchdog that kills the game (rc 124).
run_limited() {
  local secs="$1"; shift
  if command -v timeout >/dev/null 2>&1; then timeout "$secs" "$@"; return $?; fi
  "$@" & local pid=$!
  ( sleep "$secs"; kill "$pid" 2>/dev/null; : > "$T/.timed_out" ) & local wd=$!
  wait "$pid"; local r=$?
  kill "$wd" 2>/dev/null; wait "$wd" 2>/dev/null
  [[ -e "$T/.timed_out" ]] && return 124
  return "$r"
}
set +e
# TODO(port) SMOKE_ENV: your runtime's variables (game dir, mute, scripted START at 12 s and 20 s, F1 twice near the end,
# three frame captures after the post-processing and the UI).
( cd "$T/run" && export HOME="$T/home" @PREFIX@_GAME_DIR="$GAME_FILES" @PREFIX@_MUTE=1 \
  @PREFIX@_INPUT_SCRIPT="12:START,20:START" @PREFIX@_UI_KEYS="$((SECS - 20)):F1,$((SECS - 17)):F1" \
  @PREFIX@_CHECK_PRESENT_SEC="$((SECS - 18)),$((SECS - 8)),$((SECS - 5))" && run_limited "$SECS" "$BIN" > "$T/run.log" 2>&1 )
rc=$?
set -e
[[ $rc -eq 124 ]] || { echo "smoke: FAIL (the game ended with $rc before ${SECS}s) — $T/run.log"; tail -20 "$T/run.log"; exit 1; }
REPORT="$(find "$T/home" -type f \( -name 'crash-*.txt' -o -name 'hang-*.txt' \) | head -1)"
[[ -z "$REPORT" ]] || { echo "smoke: FAIL (a crash or hang report: $REPORT)"; exit 1; }
LAST="$(ls "$T/run/build"/present_check_*.ppm 2>/dev/null | sort | tail -1)"
[[ -n "$LAST" ]] || { echo "smoke: FAIL (no presented-frame captures)"; exit 1; }
MEAN="$(python3 -IB -c '
import sys
d = open(sys.argv[1], "rb").read()
parts = d.split(b"\n", 3)            # P6, size, max, pixels (no comments in the runtime'"'"'s files)
px = parts[3]
print(sum(px[::97]) // max(1, len(px[::97])))' "$LAST")"
[[ "$MEAN" -gt 8 ]] || { echo "smoke: FAIL (last frame black, mean $MEAN) — $LAST"; exit 1; }
echo "smoke: OK ${SECS}s, $(ls "$T/run/build"/present_check_*.ppm | wc -l | tr -d ' ') captures, last mean $MEAN ($T)"
