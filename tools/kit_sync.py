#!/usr/bin/python3
# SPDX-License-Identifier: MIT
# Copyright (c) 2026 sanyokkua and contributors
"""Keep the shared code of the ports equal to this kit's shared/ (docs/shared-code.md).

  tools/kit_sync.py check <port>...                                  what differs from the kit; exit 1 on any difference
  tools/kit_sync.py pull <port> [--layers common,xbox] [--remove-extra]   copy the kit's files into the port, stage them,
                                                                     write kit.lock (nothing is committed)

shared/<layer>/<path> becomes <path> in the port. pull changes nothing when it cannot do all of it: with uncommitted
shared files in the kit or the port, a foreign file or a link in the way, or files in the port's shared folders that the kit
does not know (they belong into games/<id>/ or into the kit; --remove-extra deletes them). shared/owned.txt lists what a port
owns inside the shared folders; those files are never touched. A link in one layer to a file of another (shared/xbox360/mac/xdvdfs.py)
stands for that file: the port gets the file."""
import argparse, json, os, shutil, sys

KIT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(KIT, 'shared', 'common', 'tools'))
from kit_check import LOCK, ROOTS, differences, git, is_owned, split0, tracked  # noqa: E402


LAYERS = ('common', 'vulkan', 'pc', 'ps1', 'ps2', 'xbox', 'xbox360')


class Refused(Exception):
    pass


def owned_patterns(layers):
    """What a port with these layers owns: the plain lines of owned.txt, and "!<layer> <pattern>" when it lacks the layer."""
    with open(os.path.join(KIT, 'shared', 'owned.txt'), encoding='utf-8') as f:
        lines = [line.split('#', 1)[0].split() for line in f]
    return [words[-1] for words in lines if words and (len(words) == 1 or words[0][1:] not in layers)]


def linked(path, entry):
    """(path, entry) of the kit's file behind `path`: itself, or what its link names in another layer."""
    if entry[0] != '120000':
        return path, entry
    target = os.path.normpath(os.path.join(os.path.dirname(path), os.readlink(os.path.join(KIT, path))))
    entry = tracked(KIT, target).get(target) if target.startswith('shared/') else None
    if not entry:
        raise Refused('a link to no file of shared/: ' + path)
    return target, entry


def kit_files(layers):
    """({path in the port: [mode, blob id]}, {path in the port: file in the kit}) of the layers."""
    if git(KIT, 'status', '--porcelain', '--', 'shared'):
        raise Refused('the kit has uncommitted changes in shared/: commit them first')
    never = owned_patterns(LAYERS)
    files, source = {}, {}
    for layer in layers:
        top = 'shared/' + layer + '/'
        entries = tracked(KIT, top)
        if layer not in LAYERS or not entries:
            raise Refused('the kit has no layer "%s"' % layer)
        for path, entry in entries.items():
            p = path[len(top):]
            if p in files:
                raise Refused('two layers hold ' + p)
            if not p.startswith(tuple(r + '/' for r in ROOTS)):
                raise Refused('outside the shared folders: ' + path)
            if is_owned(p, never):
                raise Refused('owned.txt gives this file to the port: ' + path)
            path, entry = linked(path, entry)
            if entry[0] not in ('100644', '100755'):
                raise Refused('not a plain file: ' + path)
            files[p], source[p] = entry, os.path.join(KIT, path)
    return files, source


def kit_commit():
    return git(KIT, 'log', '-1', '--format=%H', '--', 'shared').strip()


def read_lock(port):
    try:
        with open(os.path.join(port, LOCK), encoding='utf-8') as f:
            return json.load(f)
    except FileNotFoundError:
        return None


def in_the_way(port, path, mine):
    """Why `path` cannot be written in the port, or None."""
    parts, at = path.split('/'), port
    for i, name in enumerate(parts):
        at = os.path.join(at, name)
        last = i == len(parts) - 1
        if os.path.islink(at):
            return 'a link is in the way: ' + '/'.join(parts[:i + 1])
        if not os.path.lexists(at):
            return None
        if os.path.isdir(at) == last:
            return 'in the way: ' + '/'.join(parts[:i + 1])
    return None if path in mine else 'an untracked file is in the way: ' + path


def pull(port, layers, remove_extra):
    old = read_lock(port)
    layers = layers or (old or {}).get('layers')
    if not layers:
        raise Refused('a first pull needs --layers')
    if 'common' not in layers:
        raise Refused('every port has the common layer')
    files, source = kit_files(layers)
    before = (old or {}).get('files', {})
    owned = owned_patterns(layers)
    if os.path.realpath(git(port, 'rev-parse', '--show-toplevel').strip()) != os.path.realpath(port):
        raise Refused(port + ' is not the top folder of a git repo')
    dirty = [e[3:] for e in split0(git(port, 'status', '--porcelain', '-z', '--no-renames', '--untracked-files=all', '--', *ROOTS, LOCK))]
    dirty = [p for p in dirty if p in files or p in before or not is_owned(p, owned)]
    if dirty:
        raise Refused('the port has uncommitted shared files:\n  ' + '\n  '.join(dirty))
    mine = tracked(port, *ROOTS)
    gone = [p for p in mine if p not in files and (p in before or not is_owned(p, owned))]
    extra = [p for p in gone if p not in before]
    if extra and not remove_extra:
        raise Refused('the kit does not know these files of the port (move them to games/<id>/, take them into the kit, '
                      'or --remove-extra):\n  ' + '\n  '.join(extra))
    # a file that goes makes room for a folder of its name only in the next pull: refused here, never guessed
    blocked = [w for w in (in_the_way(port, p, mine) for p in files) if w]
    if blocked:
        raise Refused('\n  '.join(blocked))
    if gone:
        git(port, 'rm', '-q', '--', *gone)
    changed = [p for p in files if mine.get(p) != files[p]]
    for p in changed:
        to = os.path.join(port, p)
        os.makedirs(os.path.dirname(to), exist_ok=True)
        shutil.copyfile(source[p], to)
        os.chmod(to, 0o755 if files[p][0] == '100755' else 0o644)
    lock = {'kit_commit': kit_commit(), 'layers': layers, 'owned': owned, 'files': files}
    with open(os.path.join(port, LOCK), 'w', encoding='utf-8') as f:
        head = {k: v for k, v in lock.items() if k != 'files'}
        f.write(json.dumps(head, indent=1)[:-2] + ',\n "files": {\n')      # one file a line: a readable diff
        f.write(',\n'.join('  %s: %s' % (json.dumps(p), json.dumps(files[p])) for p in sorted(files)) + '\n }\n}\n')
    # -f: the port's .gitignore may name a pattern of a shared file (the synthetic test image)
    for i in range(0, len(changed), 500):
        git(port, 'add', '-f', '--', *changed[i:i + 500])
    git(port, 'add', '-f', '--', LOCK)
    print('%s: %d files written, %d removed, kit %s. Look at the staged change, then commit.'
          % (os.path.basename(port), len(changed), len(gone), lock['kit_commit'][:7]))
    return 0


def check(ports):
    commit, rc = kit_commit(), 0
    for port in ports:
        name = os.path.basename(port)
        lock = read_lock(port)
        if lock is None:
            print(name + ': no ' + LOCK)
            rc = 1
            continue
        files, _ = kit_files(lock['layers'])
        owned = owned_patterns(lock['layers'])
        bad = differences(port, files, owned)
        if lock['kit_commit'] != commit or lock['files'] != files or lock['owned'] != owned:
            bad.append('%s is of kit %s, the kit is at %s' % (LOCK, lock['kit_commit'][:7], commit[:7]))
        for line in bad:
            print('%s: %s' % (name, line))
        print('%s: %s' % (name, '%d differences' % len(bad) if bad else 'clean (%d files, kit %s)' % (len(files), commit[:7])))
        rc = rc or bool(bad)
    return int(rc)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest='cmd', required=True)
    c = sub.add_parser('check')
    c.add_argument('port', nargs='+')
    p = sub.add_parser('pull')
    p.add_argument('port')
    p.add_argument('--layers', type=lambda s: s.split(','))
    p.add_argument('--remove-extra', action='store_true')
    a = ap.parse_args()
    try:
        if a.cmd == 'check':
            return check([os.path.abspath(x) for x in a.port])
        return pull(os.path.abspath(a.port), a.layers, a.remove_extra)
    except Refused as e:
        print('kit_sync: refused, nothing changed: %s' % e)
        return 2


if __name__ == '__main__':
    sys.exit(main())
