#!/bin/bash
# Before a push or a release: what git would publish holds no game files, no recompiled code, nothing large, no secrets
# and no path of this Mac; COPYING is there.   tools/publish_check.sh
# Extracted from github.com/sanyokkua/hp7-dh-part2-x360-port's tools/publish_check.sh (GPL-3.0-or-later).
# TODO(port): add this game's file extensions and the names of its recompiled output to the two lists below (the game
# list is an example: .bfs is FlatOut's archive, .fsb an FMOD sound bank, .xwb an XACT wave bank). A repo with several
# games (games/<id>/) adds every game's extensions. A small synthetic test file that matches a pattern but holds no game
# code (a recompiler's own test image) gets its own exact path above the patterns, with a comment saying what it is.
set -euo pipefail
cd "$(dirname "$0")/.."
fail=0
bad() { echo "FAIL: $1"; fail=1; }
[ -f COPYING ] || bad "no COPYING"
FILES="$(git ls-files --cached --others --exclude-standard)"
while IFS= read -r f; do
  [ -n "$f" ] || continue
  case "$f" in
    game/*|game-*/*|ppc/*|ppc-*/*|gen/*|*/gen/*|build/*|logs/*|private/*|upstream/*|mirror/*|.venv/*) bad "not ours to publish: $f" ;;
    tools/XenonRecomp/*|tools/extract-xiso/*|tools/ffmpeg-*|tools/xenia-tests/*) bad "not ours to publish: $f" ;;
    *.iso|*.ISO|*.xiso|*.xex|*.XEX|*.xexp|*.xbe|*.XBE|*.elf|*.ELF|*.big|*.BIN|*.bin|*.xmv|*.wmv|*.dmg|*.pdb|*.bundle) bad "a game or binary file: $f" ;;
    *.bfs|*.BFS|*.fsb|*.FSB|*.xwb|*.XWB) bad "a game data file: $f" ;;
    *ppc_recomp.*.cpp|*ppc_func_mapping.cpp|*ppc_recomp_shared.h|*recomp_*.c|*recomp_dispatch*) bad "recompiled code: $f" ;;
  esac
  [ -f "$f" ] || continue
  size=$(stat -f %z "$f")
  [ "$size" -le 2000000 ] || bad "larger than 2 MB: $f ($size bytes)"
  grep -qIF "$HOME" "$f" 2>/dev/null && bad "this Mac's home path in $f"
  grep -qIE "(ghp_|github_pat_|sk-ant-|AKIA)[A-Za-z0-9_]{16,}|BEGIN (RSA|OPENSSH) PRIVATE KEY" "$f" 2>/dev/null && bad "a secret in $f"
done <<< "$FILES"
[ $fail -eq 0 ] && echo "publish_check: PASS ($(echo "$FILES" | wc -l | tr -d ' ') files)" || { echo "publish_check: FAILED"; exit 1; }
