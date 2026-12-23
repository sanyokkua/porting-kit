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
n=0
# Each file's name, then its bytes: the staged blob of a tracked file (what a commit would hold, whatever the working
# copy says), the working copy of an untracked one (what `git add` would take). A read error fails the check. Names are
# read NUL-separated: git quotes a name with a quote, backslash or non-ASCII letter, and a quoted name matches nothing.
check_name() {
  local f="$1"
  n=$((n + 1))
  case "$f" in
    game/*|game-*/*|ppc/*|ppc-*/*|gen/*|*/gen/*|build/*|logs/*|private/*|upstream/*|mirror/*|.venv/*) bad "not ours to publish: $f" ;;
    tools/XenonRecomp/*|tools/extract-xiso/*|tools/ffmpeg-*|tools/xenia-tests/*) bad "not ours to publish: $f" ;;
    *.iso|*.ISO|*.xiso|*.xex|*.XEX|*.xexp|*.xbe|*.XBE|*.elf|*.ELF|*.big|*.BIN|*.bin|*.xmv|*.wmv|*.dmg|*.pdb|*.bundle) bad "a game or binary file: $f" ;;
    *.bfs|*.BFS|*.fsb|*.FSB|*.xwb|*.XWB) bad "a game data file: $f" ;;
    *ppc_recomp.*.cpp|*ppc_func_mapping.cpp|*ppc_recomp_shared.h|*recomp_*.c|*recomp_dispatch*) bad "recompiled code: $f" ;;
  esac
  return 0
}
check_bytes() {   # <name> <file holding its bytes> <size>
  local rc
  [ "$3" -le 2000000 ] || bad "larger than 2 MB: $1 ($3 bytes)"
  rc=0; grep -qIF "$HOME" "$2" || rc=$?
  [ $rc -eq 0 ] && bad "this Mac's home path in $1"
  [ $rc -gt 1 ] && bad "could not read $1"
  rc=0; grep -qIE "(ghp_|github_pat_|sk-ant-|AKIA)[A-Za-z0-9_]{16,}|BEGIN (RSA|OPENSSH) PRIVATE KEY" "$2" || rc=$?
  [ $rc -eq 0 ] && bad "a secret in $1"
  [ $rc -gt 1 ] && bad "could not read $1"
  return 0
}
list=$(mktemp); blob=$(mktemp); trap 'rm -f "$list" "$blob"' EXIT
git ls-files -z --stage > "$list" || { echo "publish_check: FAILED (git ls-files)"; exit 1; }
while IFS= read -r -d '' line; do
  meta=${line%%$'\t'*}; f=${line#*$'\t'}
  read -r mode sha _ <<< "$meta"
  check_name "$f"
  [ "$mode" = 160000 ] && continue                       # a submodule: its own repo
  size=$(git cat-file -s "$sha") && git cat-file blob "$sha" > "$blob" || { bad "could not read the staged $f"; continue; }
  check_bytes "$f" "$blob" "$size"
done < "$list"
git ls-files -z --others --exclude-standard > "$list" || { echo "publish_check: FAILED (git ls-files)"; exit 1; }
while IFS= read -r -d '' f; do
  check_name "$f"
  [ ! -L "$f" ] && [ -f "$f" ] || continue
  size=$(stat -f %z "$f") || { bad "could not read $f"; continue; }
  check_bytes "$f" "$f" "$size"
done < "$list"
[ "$n" -gt 0 ] || bad "no files listed"
[ $fail -eq 0 ] && echo "publish_check: PASS ($n files)" || { echo "publish_check: FAILED"; exit 1; }
