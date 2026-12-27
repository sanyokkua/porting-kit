#!/usr/bin/python3 -IB
# SPDX-License-Identifier: MIT
# Copyright (c) 2026 sanyokkua and contributors
"""Does a folder (the mounted DMG) hold game code or game data?   no_game_code.py <folder> <disc folder>...

<disc folder>: the extracted disc, one per game. Every fault is a line "FAIL: ...", a check that cannot run is a line "note: ...".
Refused: game and generated files by name; the built game program; large files; many names of translated functions; files equal to one
of the disc or of the kit's hash lists (recomp/generated.sha256); pieces of the game's main program; a ready game that is not in the
installer's kit; this Mac's home folder. Links are not followed.
Environment: MAIN_EXE_NAME (the program's path on the disc), MAX_MB (64), MAX_SUBS (50).   Exit 0: no fault, 1: faults, 2: wrong use."""
import fnmatch
import glob
import hashlib
import json
import os
import pwd
import re
import sys

ROOT = os.path.join(os.path.dirname(os.path.realpath(__file__)), "..")
sys.path[:0] = [os.path.join(ROOT, "tools"), os.path.join(ROOT, "installer", "dmg")]
import game_patterns  # noqa: E402
import own_icon  # noqa: E402

# TODO(port): the game's main program, as a path inside the disc folder (PS2: "SLUS_200.00").
MAIN_EXE_NAME = os.environ.get("MAIN_EXE_NAME", "TODO_main_executable")
# TODO(port): add the console's own file types and what your recompiler writes. The disc's file types belong into "data_files" of
# games/<id>/game.json: they are read from there.
NAMES = ["*.iso", "*.xbe", "*.xex", "*.xexp", "*.elf", "*.big", "*.xmv", "*.wmv", "*.bin", "*.icns", "*.pyc", "ppc_recomp.*",
         "ppc_func_mapping.cpp", "ppc_config.h", "recomp_*.c", "recomp_*.o", "recomp_dispatch*"]
BY_HAND = "recomp_manual.c"         # written by hand, though named like generated code
PROGRAMS = {"@prefix@"}             # the built program in an app; the prefix of every other game is added below
MAX_MB = int(os.environ.get("MAX_MB", 64))
MAX_SUBS = int(os.environ.get("MAX_SUBS", 50))
SMALLEST = 64                       # smaller files are equal by chance
PIECE, VALUES, PIECES = 64, 24, 64  # bytes of a piece, different values in it (fewer: padding or a simple table), wanted pieces


def files_of(top, problem):
    """(path below top, path) of every file; `problem` gets the error of a folder that cannot be read."""
    for folder, _, names in os.walk(top, onerror=problem):
        for name in sorted(names):
            path = os.path.join(folder, name)
            if os.path.isfile(path) and not os.path.islink(path):
                yield os.path.relpath(path, top), path


def read(path):
    with open(path, "rb") as f:
        return f.read()


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def pieces_of(program):
    """Pieces spread evenly over the program, closer together when it is small.
    TODO(port): take them from the code sections only, because data holds tables that other programs have too (sound, video).
    ELF and XBE have plain sections; an XEX is encrypted: use its decrypted image."""
    step, found = 8192, set()
    while len(found) < PIECES and step > PIECE:
        step //= 2
        spread = (program[i:i + PIECE] for i in range(0, len(program) - PIECE + 1, step))
        found = {p for p in spread if len(set(p)) >= VALUES}
    return found


def head(piece):
    return int.from_bytes(piece[:8], sys.byteorder)


def pieces_in(data, pieces, heads):
    """How many of the pieces are in data, at any place. `heads`: the first 8 bytes of each piece as a number; the numbers in data are
    looked up first, which is many times faster than a search for every piece."""
    if len(data) < PIECE:
        return 0
    hits = set()
    for i in range(8):
        hits |= heads.intersection(memoryview(data)[i:i + (len(data) - i) // 8 * 8].cast("Q"))
    return sum(p in data for p in pieces if head(p) in hits)


def check(top, discs):
    faults = []

    def fail(text):
        faults.append(text)
        print("FAIL: " + text)

    def note(text):
        print("note: " + text)

    # the port's games
    names, programs, ready = list(NAMES), set(PROGRAMS), []
    if hasattr(game_patterns, "load"):
        try:
            disc_tops, data_files = game_patterns.load(ROOT)
            names += [glob.escape(t) for t in disc_tops] + data_files
        except game_patterns.PatternError as e:
            fail("the port's file patterns: %s" % e)
    for path in sorted(glob.glob(os.path.join(glob.escape(ROOT), "games", "*", "game.json"))):
        gid = os.path.basename(os.path.dirname(path))
        try:
            info = json.loads(read(path))
            programs.add(info.get("prefix", gid).lower())
            if info.get("ready") is True:
                ready.append(gid)
        except (OSError, ValueError, AttributeError) as e:
            fail("games/%s/game.json cannot be used: %s" % (gid, e))
    names = [n.lower() for n in names]

    # the installer app's kit: its games and its lists of generated files
    kits = glob.glob(os.path.join(glob.escape(top), "*.app", "Contents", "Resources", "kit"))
    for gid in ready:
        if not any(os.path.isfile(os.path.join(kit, "games", gid, "game.json")) for kit in kits):
            fail("games/%s is ready, but its game.json is not in the installer's kit" % gid)
    known = {}
    lists = [p for kit in kits for place in (("recomp",), ("games", "*", "recomp"))
             for p in glob.glob(os.path.join(glob.escape(kit), *place, "generated.sha256"))]
    for path in lists:
        for line in read(path).decode("utf-8", "replace").splitlines():
            entry = re.fullmatch(r"([0-9a-fA-F]{64}) [ *](.+)", line)
            if entry:
                known[entry.group(1).lower()] = "the generated " + entry.group(2)
            elif line.strip():
                fail("not a hash list: " + os.path.relpath(path, top))
                break
    if not lists:
        note("no hash list of generated files (recomp/generated.sha256) in the kit")

    # the discs: hashes of the files that can be equal by their size (a disc has gigabytes), and pieces of the programs
    files = list(files_of(top, lambda e: fail("cannot be read: %s" % e)))
    sizes, pieces = {os.path.getsize(path) for _, path in files}, set()
    if not files:
        fail("no files in " + top)
    if not discs:
        note("no disc folder: nothing is compared with the game's files")
    for disc in discs:
        on_disc = list(files_of(disc, lambda e: note("the disc cannot be read: %s" % e)))
        if not on_disc:
            note("no disc files in %s: nothing is compared with them" % disc)
        for rel, path in on_disc:
            if os.path.getsize(path) >= SMALLEST and os.path.getsize(path) in sizes:
                known[sha256(path)] = "the disc's " + rel
        program = os.path.join(disc, MAIN_EXE_NAME)
        found = pieces_of(read(program)) if os.path.isfile(program) else set()
        if len(found) < 2:
            note("no main program to compare with: " + program)
        pieces |= found
    heads = {head(p) for p in pieces}

    homes = {os.fsencode(h.rstrip("/")) for h in (os.path.expanduser("~"), pwd.getpwuid(os.getuid()).pw_dir)} - {b""}
    icon = own_icon.find(top, ROOT) if any(rel.lower().endswith(".icns") for rel, _ in files) else None
    most, most_in = 0, ""
    for rel, path in files:
        name = os.path.basename(rel).lower()
        if name != BY_HAND and rel != icon and any(fnmatch.fnmatchcase(name, n) for n in names):
            fail("a game or generated file by name: " + rel)
        if name in programs and re.search(r"\.app/contents/macos/[^/]+$", rel.lower()):
            fail("the built game program: " + rel)
        if os.path.getsize(path) > MAX_MB << 20:
            fail("larger than %d MB, not looked into: %s" % (MAX_MB, rel))
            continue
        try:
            data = read(path)
        except OSError as e:
            fail("cannot be read: %s (%s)" % (rel, e.strerror))
            continue
        count = len(set(re.findall(rb"sub_[0-9A-Fa-f]{6,8}", data)))
        if count > most:
            most, most_in = count, " (%s)" % rel
        if count > MAX_SUBS:
            fail("%d names of translated functions: %s" % (count, rel))
        equal = known.get(hashlib.sha256(data).hexdigest()) if len(data) >= SMALLEST else None
        if equal:
            fail("equal to %s: %s" % (equal, rel))
        if pieces and pieces_in(data, pieces, heads) >= 2:
            fail("a piece of the game's main program: " + rel)
        if any(h in data for h in homes):
            fail("this Mac's home folder: " + rel)
    print("most names of translated functions in one file: %d%s" % (most, most_in))
    print("compared %d files with %d known hashes and %d pieces of the program" % (len(files), len(known), len(pieces)))
    return faults


def main(argv):
    if len(argv) < 2 or not os.path.isdir(argv[1]):
        print(__doc__, file=sys.stderr)
        return 2
    return 1 if check(argv[1], argv[2:]) else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
