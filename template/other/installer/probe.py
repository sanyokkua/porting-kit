#!/usr/bin/python3 -IB
# SPDX-License-Identifier: MIT
# Copyright (c) 2026 sanyokkua and contributors
"""The port's probe: `probe <path>` reads a disc image or a folder of game files and prints one JSON object
(docs/release-and-installer.md section 2.3). Read-only: it writes nothing anywhere. Python 3.9 stdlib only.

tools/make_dmg.sh copies it to kit/bin/probe. Fill in every TODO(port); the file names and hashes below are samples.
"""
import hashlib
import json
import os
import sys

# TODO(port): the game, as the player sees it. With several games, find which one the disc is (games/<id>/game.json, in the
# kit too) and answer with that game's id.
GAME_ID = "@GAME_ID@"
GAME = "@GAME_TITLE@"
PLATFORM = "@PLATFORM_NAME@"
REGION = "USA (NTSC-U)"
EDITION = "SLUS-20000"
# TODO(port): the files a complete copy of the disc has (paths inside the disc, '/' separated).
EXPECTED = ["SYSTEM.CNF", "SLUS_200.00", "DATA/CARS.BIG", "DATA/TRACKS.BIG", "MOVIES/INTRO.PSS"]
# TODO(port): the main executable and its SHA-1 on the supported disc (never a guess: take it from the real disc).
MAIN_EXE = "SLUS_200.00"
MAIN_SHA1 = "0000000000000000000000000000000000000000"
# TODO(port): SHA-1 of the main executable of other editions you know, to say "wrong edition" instead of "wrong game".
OTHER_EDITIONS = {
    # "9b07e1d4c5aa...": "This is the European edition. This port supports only the US edition (SLUS-20000).",
}


def result(verdict, **more):
    base = {"verdict": verdict, "game_id": GAME_ID, "game": GAME, "platform": PLATFORM, "region": "", "edition": "", "kind": "",
            "size_bytes": 0, "hash": None, "message": "", "expected": [], "missing": []}
    base.update(more)
    return base


def sha1_of(stream):
    h = hashlib.sha1()
    for chunk in iter(lambda: stream.read(1 << 20), b""):
        h.update(chunk)
    return h.hexdigest()


def judge(kind, size, names, open_main, **more):
    """names: files found; open_main(): a binary stream of the main executable."""
    missing = [f for f in EXPECTED if f not in names]
    base = dict(kind=kind, size_bytes=size, expected=EXPECTED, missing=missing, **more)
    if len(missing) == len(EXPECTED):
        return result("not_platform", message="This is not a %s disc of %s." % (PLATFORM, GAME), **base)
    if missing:
        return result("incomplete", message="The folder looks like %s, but files are missing." % GAME, **base)
    digest = sha1_of(open_main())
    base["hash"] = {"file": MAIN_EXE, "algo": "sha1", "value": digest}
    if digest == MAIN_SHA1:
        return result("ok", region=REGION, edition=EDITION, **base)
    if digest in OTHER_EDITIONS:
        return result("wrong_edition", message=OTHER_EDITIONS[digest], **base)
    return result("wrong_game", message="This is a %s disc, but not %s (%s)." % (PLATFORM, GAME, REGION), **base)


def probe_folder(path):
    names, size = set(), 0
    for root, _dirs, files in os.walk(path):
        for f in files:
            full = os.path.join(root, f)
            names.add(os.path.relpath(full, path).replace(os.sep, "/"))
            size += os.path.getsize(full)
    return judge("folder", size, names, lambda: open(os.path.join(path, MAIN_EXE), "rb"))


def list_image_files(path):
    """TODO(port): return the set of file paths inside the image, or raise ValueError if it is not a disc image of
    this platform. For a PS2 ISO 9660 image: read the directory records. Read-only."""
    raise NotImplementedError


def open_image_file(path, name):
    """TODO(port): return a binary stream of one file inside the image."""
    raise NotImplementedError


def probe_image(path):
    try:
        names = list_image_files(path)
    except NotImplementedError:
        return result("unreadable", kind="image",
                      message="TODO(port): reading disc images is not written yet in this port's probe.")
    except (OSError, ValueError):
        return result("unreadable", kind="image", message="This file could not be read as a disc image.")
    return judge("image", os.path.getsize(path), names, lambda: open_image_file(path, MAIN_EXE))


def main(argv):
    if len(argv) != 2:
        print(json.dumps(result("unreadable", message="No path was given.")))
        return 0
    path = argv[1]
    try:
        out = probe_folder(path) if os.path.isdir(path) else probe_image(path)
    except OSError:
        out = result("unreadable", message="This could not be read. Check that you may open it.")
    print(json.dumps(out))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
