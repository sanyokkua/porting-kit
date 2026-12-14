#!/bin/bash
# The players' DMG holds no game code and no game data. Fails on:
#   - the disc's files by name (executables, archives, movies, images: the list below) or the recompiled code by name
#     (ppc_recomp.*, recomp_*.c but a hand-written recomp_manual.c, recomp_dispatch*, ppc_func_mapping.cpp...) or the game's
#     program, or an icon (*.icns: the game's icon is made from the player's disc at install time; the DMG has none)
#   - any file larger than MAX_MB (a disc asset: the kit's libraries are far smaller)
#   - a file with more than MAX_SUBS distinct recompiled function names (sub_XXXXXXXX): the runtime refers to the game's
#     functions by address, so its files name a handful at most; a recompiled source names hundreds to thousands, so this
#     catches recompiled code under another name
#   - any file with the SHA-256 of a file of this Mac's disc (DISC_DIR, when it is there) or of a file the recompiler makes
#     (the kit's recomp/ppc.sha256, when the port writes it)
#   - two or more of 64 64-byte windows of the game's main executable (MAIN_EXE, when it is there) in one file
#   - this Mac's home folder path (the builder's)
# Extracted from github.com/sanyokkua/nfsu2-xbox-port's and github.com/sanyokkua/hp7-dh-part2-x360-port's
# tests/dmg_no_game_code.sh (GPL-3.0-or-later; themselves from the PS2 port's and NFSU2Deadware's, MIT).
#   tests/dmg_no_game_code.sh <dmg>
#
# TODO(port): set DISC_DIR and MAIN_EXE for this game, add its extensions and generated names to the name list, check the
# thresholds against your own DMG (print the "most recompiled function names" line below: it must stay far under MAX_SUBS),
# and restrict the code windows to the executable's code sections (a raw XEX is encrypted and compressed: use the decrypted
# image; a PS2 ELF or an Xbox XBE has plain sections: parse the section table). A check that is skipped says so out loud.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DMG="$1"; MNT="$(mktemp -d "${TMPDIR:-/tmp}/@prefix@dmg.XXXXXX")"
DISC_DIR="${DISC_DIR:-$ROOT/game/extracted}"          # TODO(port): this Mac's extracted disc
MAIN_EXE="${MAIN_EXE:-$DISC_DIR/TODO_main_executable}" # TODO(port): default.xbe, default.xex, SLxS_xxx.xx
MAX_MB="${MAX_MB:-64}"
MAX_SUBS="${MAX_SUBS:-50}"
hdiutil attach -quiet -nobrowse -readonly -mountpoint "$MNT" "$DMG"
trap 'hdiutil detach -quiet "$MNT"; rmdir "$MNT"' EXIT
fail=0
bad() { echo "FAIL: $1"; fail=1; }
# by name. TODO(port): this game's own file types (its archives, movies, audio banks).
while IFS= read -r f; do bad "a game file by name: ${f#$MNT/}"; done < <(find "$MNT" \( -iname '*.iso' -o -iname '*.xbe' \
  -o -iname '*.xex' -o -iname '*.xexp' -o -iname '*.elf' -o -iname '*.big' -o -iname '*.xmv' -o -iname '*.wmv' -o -iname '*.bin' \
  -o -iname '*.icns' -o -name 'ppc_recomp.*' -o -name ppc_func_mapping.cpp -o -name ppc_config.h \
  -o \( -name 'recomp_*.c' -not -name recomp_manual.c \) -o -name 'recomp_*.o' -o -name 'recomp_dispatch*' \
  -o -path '*.app/Contents/MacOS/@prefix@' \) -not -path '*/Applications/*')
python3 -IB - "$MNT" "$DISC_DIR" "$MAIN_EXE" "$MAX_MB" "$MAX_SUBS" <<'PY' || fail=1
import glob, hashlib, os, re, sys
mnt, disc, exe, max_mb, max_subs = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5])
def files(top):
    for d, dirs, names in os.walk(top):
        if d.startswith(os.path.join(mnt, 'Applications')): continue
        for n in names:
            p = os.path.join(d, n)
            if os.path.isfile(p) and not os.path.islink(p): yield p
bad = 0
sub = re.compile(rb'sub_[0-9A-Fa-f]{6,8}')
most = (0, '')
for p in files(mnt):
    if os.path.getsize(p) > max_mb * 1024 * 1024:
        print('FAIL: larger than %d MB: %s' % (max_mb, p[len(mnt):])); bad = 1
    n = len(set(sub.findall(open(p, 'rb').read())))
    most = max(most, (n, p[len(mnt):]))
    if n > max_subs:
        print('FAIL: %d recompiled function names in %s' % (n, p[len(mnt):])); bad = 1
print('most recompiled function names in one file: %d (%s)' % most)
# the disc's files and the recompiler's output, by SHA-256
known = {}
if os.path.isdir(disc):
    for p in files(disc):
        if 64 <= os.path.getsize(p) < 512 * 1024 * 1024:   # tiny files (empty ones) say nothing
            known[hashlib.sha256(open(p, 'rb').read()).hexdigest()] = "the disc's " + os.path.relpath(p, disc)
else:
    print('note: no %s: the disc-hash check was skipped' % disc)
for p in glob.glob(os.path.join(mnt, '*.app', 'Contents', 'Resources', 'kit', 'recomp', 'ppc.sha256')):
    for line in open(p):
        sha, name = line.split()
        known[sha] = 'recompiled ' + name
# windows of the program's bytes. TODO(port): code sections only (see the header).
windows = []
if os.path.isfile(exe):
    d = open(exe, 'rb').read()
    step = max(64, len(d) // 64)
    for start in range(0, len(d) - 64, step):
        for i in range(start, min(start + step, len(d) - 64), 16):
            if len(set(d[i:i + 64])) >= 24:               # a window of padding matches any binary and says nothing
                windows.append(d[i:i + 64]); break
    windows = windows[:64]
else:
    print('note: no %s: the code-window check was skipped' % exe)
home = os.path.expanduser('~').encode()
count = 0
for p in files(mnt):
    data = open(p, 'rb').read()
    count += 1
    what = known.get(hashlib.sha256(data).hexdigest())
    if what and len(data) >= 64:
        print('FAIL: %s: %s' % (what, p[len(mnt):])); bad = 1
    hits = sum(1 for w in windows if w in data)
    if hits >= 2:
        print("FAIL: %d windows of the program's code in %s" % (hits, p[len(mnt):])); bad = 1
    if home in data:
        print("FAIL: this Mac's home path in", p[len(mnt):]); bad = 1
print('checked: %d files; %d known hashes; %d code windows' % (count, len(known), len(windows)))
sys.exit(bad)
PY
[ $fail -eq 0 ] && echo "dmg_no_game_code: PASS ($DMG)" || { echo "dmg_no_game_code: FAILED"; exit 1; }
