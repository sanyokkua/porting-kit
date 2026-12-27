#!/bin/bash
# SPDX-License-Identifier: MIT
# Copyright (c) 2026 sanyokkua and contributors
# Does the finished DMG hold game code or game data? Mounts it read-only and runs tests/no_game_code.py on what is inside.
#   tests/dmg_no_game_code.sh <dmg> [<disc folder>...]     exit 0: PASS, 1: FAILED, 2: wrong use
# <disc folder>: the extracted disc, one per game in the DMG (none given: $DISC_DIR, default game/extracted).
# MAIN_EXE_NAME, MAX_MB and MAX_SUBS: see no_game_code.py.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
[ $# -ge 1 ] && [ -f "$1" ] || { echo "usage: tests/dmg_no_game_code.sh <dmg> [<disc folder>...]" >&2; exit 2; }
DMG="$1"; shift
[ $# -gt 0 ] || set -- "${DISC_DIR:-$ROOT/game/extracted}"
T="$(mktemp -d "${TMPDIR:-/tmp}/dmg_check.XXXXXX")"; mkdir "$T/dmg"

mounted() { [ "$(stat -f %d "$T/dmg")" != "$(stat -f %d "$T")" ]; }
unmount() {
  local try
  for try in 1 2 3 4 5; do
    mounted || break
    hdiutil detach -quiet "$T/dmg" || { sleep 1; [ "$try" -lt 4 ] || hdiutil detach -quiet -force "$T/dmg" || true; }
  done
  rmdir "$T/dmg" "$T"                       # fails, and says so, when it is still mounted
}
trap unmount EXIT
trap 'exit 1' HUP INT TERM

ok=1
hdiutil attach -quiet -readonly -nobrowse -noautoopen -mountpoint "$T/dmg" "$DMG" </dev/null || { echo "FAIL: cannot be mounted: $DMG"; ok=0; }
[ $ok = 0 ] || /usr/bin/python3 -IB "$ROOT/tests/no_game_code.py" "$T/dmg" "$@" || ok=0
trap - EXIT
unmount || { echo "FAIL: cannot be unmounted: $T/dmg"; ok=0; }
[ $ok = 1 ] || { echo "dmg_no_game_code: FAILED"; exit 1; }
echo "dmg_no_game_code: PASS ($DMG)"
