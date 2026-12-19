#!/usr/bin/env -S python3 -IB
"""The installer's build kit from the release build (build/kit): the runtime as objects, no game code.

    python3 -IB tools/kit.py <build dir> <recompiler binary> <kit dir>
    python3 -IB tools/kit.py --game <id> <build dir> <recompiler binary> <kit dir>     (a repo with several games)

With --game, everything below goes to <kit dir>/games/<id>/ instead of <kit dir>/, only that folder is replaced, and the
game's id names its config, disc folder and CMake target (<id>_recomp). The install script then uses kit/games/$PORT_GAME
as @KIT@. tools/make_dmg.sh runs it once per ready game (games/<id>/game.json "ready": true).

Extracted from github.com/sanyokkua/hp7-dh-part2-x360-port's tools/kit.py (GPL-3.0-or-later; the Xbox 360 stack on
SpeedBreaker + XenonRecomp).

THIS IS THE XBOX 360 / CMAKE+NINJA SHAPE OF THE KIT. TODO(port): it is a worked example, not a drop-in. Adapt every block
marked TODO(port) to the port's build (the Xbox and PS2 ports build the kit differently: their kit holds the recompiler's
Python/lifter, the runtime's objects and mac/build_game.sh; compare nfsu2-xbox-port's tools/ and installer/).

What a kit holds (the kit dir becomes the installer app's Contents/Resources/kit):

bin/<recompiler>    the recompiler (vendored, patched, arm64, macOS 15)
recomp/             the recompiler's inputs (config: addresses and jump tables only) and, if the port checks the player's
                    recompiled code against the tested one, <hash file>: the SHA-256 of every file the recompiler makes
                    from this Mac's disc (checked on the player's Mac after it runs: the same code this kit was tested with)
include/            what the recompiled code includes besides itself (SIMD headers, the runtime's force-includes)
lib/                the runtime's objects and static libraries (no recompiled code); link.txt = the build's link line with
                    the recompiled code's archive as @PPC@, the kit as @KIT@ and the app's Frameworks as @FW@;
                    cflags.txt = the build's flags for the recompiled code (include paths as @KIT@ and @PPC@)
app/                the app without its program (Frameworks, licences, Info.plist; no icon: the installer makes it from
                    the player's disc)
mac/build_game.sh   (copied by make_dmg.sh) recompiles the player's executable, compiles it with clang and links.

A build with no game code in it: the objects and libraries as built (a release build has no debug information, and the
source paths are mapped to "." with -ffile-prefix-map: tests/dmg_no_game_code.sh checks for this Mac's home folder).
"""
import glob
import hashlib
import os
import shlex
import shutil
import subprocess
import sys
import tempfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
# TODO(port): the vendored recompiler's folder, the game's id used in paths (config/<id>, game-<id>/files, ppc-<id>).
RECOMP_DIR = os.path.join(ROOT, 'thirdparty', 'XenonRecomp')
GAME_ID = '@prefix@'
EXE_NAME = '@prefix@'                       # the program the build links (runtime/<EXE_NAME>)
CMAKE_TARGET = 'TODO_cmake_target'          # the CMake/ninja target that links the program

args = sys.argv[1:]
if args[:1] == ['--game']:
    if len(args) < 2 or not args[1] or not all(c.isalnum() or c in '_-' for c in args[1]):
        raise SystemExit('kit.py: --game needs a game id (letters, digits, _ -)')
    GAME_ID = EXE_NAME = args[1]
    CMAKE_TARGET = GAME_ID + '_recomp'
    args = args[2:]
    if len(args) != 3:
        raise SystemExit(__doc__)
    build, recomp, kit = os.path.abspath(args[0]), os.path.abspath(args[1]), os.path.join(os.path.abspath(args[2]), 'games', GAME_ID)
else:
    if len(args) != 3:
        raise SystemExit(__doc__)
    build, recomp, kit = (os.path.abspath(a) for a in args)
shutil.rmtree(kit, ignore_errors=True)
for d in ('bin', 'recomp/config/' + GAME_ID, 'include', 'lib', 'app'):
    os.makedirs(os.path.join(kit, d))


def run(*args, **kw):
    return subprocess.run(args, check=True, capture_output=True, text=True, **kw).stdout


# the recompiler and its inputs
shutil.copy2(recomp, os.path.join(kit, 'bin', os.path.basename(recomp)))
run('strip', os.path.join(kit, 'bin', os.path.basename(recomp)))
for f in glob.glob(os.path.join(ROOT, 'config', GAME_ID, '*.toml')):
    shutil.copy2(f, os.path.join(kit, 'recomp', 'config', GAME_ID))
# TODO(port): the recompiler's own header the recompiled code includes (XenonRecomp: XenonUtils/ppc_context.h), and the disc
# manifest the runtime's importer reads (names, sizes and SHA-256 of the disc's files: generated from your disc, committed).

# TODO(port): the expected output. Run the recompiler here on this Mac's own executable and record the SHA-256 of every file
# it makes into kit/recomp/ppc.sha256: the installer checks the player's recompile against it (same code as tested), and
# tests/dmg_no_game_code.sh uses it to prove none of those files is in the DMG. Needs <game-dir>/files/<main executable>.
exe = os.path.join(ROOT, 'game-' + GAME_ID, 'files', 'TODO_main_executable')
if os.path.exists(exe):
    with tempfile.TemporaryDirectory() as t:
        os.makedirs(os.path.join(t, 'config', GAME_ID))
        os.makedirs(os.path.join(t, 'game-' + GAME_ID, 'files'))
        os.makedirs(os.path.join(t, 'ppc-' + GAME_ID))
        for f in glob.glob(os.path.join(kit, 'recomp', 'config', GAME_ID, '*')):
            shutil.copy2(f, os.path.join(t, 'config', GAME_ID))
        os.symlink(exe, os.path.join(t, 'game-' + GAME_ID, 'files', os.path.basename(exe)))
        # TODO(port): the recompiler's command line.
        log = run(os.path.join(kit, 'bin', os.path.basename(recomp)), os.path.join(t, 'config', GAME_ID, GAME_ID + '.toml'))
        if 'FATAL' in log:
            raise SystemExit('kit.py: the recompiler reported FATAL errors')
        out = os.path.join(t, 'ppc-' + GAME_ID)
        names = sorted(os.listdir(out))
        with open(os.path.join(kit, 'recomp', 'ppc.sha256'), 'w') as f:
            for n in names:
                f.write('%s  %s\n' % (hashlib.sha256(open(os.path.join(out, n), 'rb').read()).hexdigest(), n))
else:
    print('kit.py: note: no ' + exe + ': recomp/ppc.sha256 not written (the install-time check and the DMG test need it)')

# what the recompiled code includes. TODO(port): your SIMD/headers and force-includes (the runtime's cpu/*.h).
os.makedirs(os.path.join(kit, 'include', 'cpu'), exist_ok=True)

cmds = run('ninja', '-C', build, '-t', 'commands', CMAKE_TARGET).strip().splitlines()
# the recompiled code's flags: the build's, its include paths and force-includes pointing into the kit
# TODO(port): the name of one recompiled source in the build (here ppc_recomp.0.cpp), the include dirs to remap.
gen = shlex.split(next(c for c in cmds if c.endswith('/ppc_recomp.0.cpp')))
cflags, it = [], iter(gen[1:])
for a in it:
    if a in ('-MT', '-MF', '-o', '-c', '-isysroot'):
        next(it)
        continue
    if a == '-MD' or a.startswith(('-ffile-prefix-map', '-isysroot')):
        continue
    if a.startswith('-I'):
        p = a[2:]
        if p.endswith('ppc-' + GAME_ID):
            cflags.append('-I@PPC@')
        elif p.endswith('simde'):
            cflags.append('-I@KIT@/include/simde')
        continue
    if a == '-include':
        cflags += ['-include', '@KIT@/include/cpu/' + os.path.basename(next(it))]
        continue
    cflags.append(a)
open(os.path.join(kit, 'lib', 'cflags.txt'), 'w').write('\n'.join(cflags) + '\n')

# the link line: the runtime's objects and libraries into lib/, the dylibs as the app's Frameworks
link = shlex.split(cmds[-1].split('&&')[1])
assert os.path.basename(link[0]).startswith('clang++'), link[0]
out, objs, seen = [], [], set()
for a in link[1:]:
    # the build's -O3 stays: Apple's clang passes it to the linker, which lays the code out by it
    if a in ('-arch', 'arm64', '-isysroot', '-o', 'runtime/' + EXE_NAME) \
            or a.startswith(('-mmacosx-version-min', '-Wl,-search_paths_first', '-Wl,-headerpad', '-Wl,-rpath',
                             '/Library/Developer/', '/Applications/Xcode')):
        continue
    if a.endswith('.o'):
        name = a.split(CMAKE_TARGET + '.dir/')[-1].replace('/', '_')
        shutil.copy2(os.path.join(build, a), os.path.join(kit, 'lib', name))
        objs.append('@KIT@/lib/' + name)
    elif a.endswith('RecompLib.a'):                      # TODO(port): the recompiled code's library name
        out.append('@PPC@/' + os.path.basename(a))       # built on the player's Mac
    elif a.endswith('.a'):
        p = a if os.path.isabs(a) else os.path.join(build, a)
        name = os.path.basename(p)
        assert name not in seen, name
        seen.add(name)
        shutil.copy2(p, os.path.join(kit, 'lib', name))
        out.append('@KIT@/lib/' + name)
    elif a.endswith('.dylib'):
        ident = run('otool', '-D', a).splitlines()[-1].strip()       # @rpath/libvulkan.1.dylib for libvulkan.dylib
        out.append('@FW@/' + os.path.basename(ident))
    else:
        out.append(a)
open(os.path.join(kit, 'lib', 'link.txt'), 'w').write('\n'.join(objs + out) + '\n')

# the app without its program: the bundle of this build, the game's binary taken out
# TODO(port): your bundle maker (the Xbox 360 ports: scripts/macos/make_app.py <build> <out dir> --min-macos=15.0).
with tempfile.TemporaryDirectory() as t:
    maker = os.path.join(ROOT, 'scripts', 'macos', 'make_app.py')
    print(run(sys.executable, '-I', maker, build, t, '--min-macos=15.0').strip())
    app = glob.glob(os.path.join(t, '*.app'))[0]
    os.remove(os.path.join(app, 'Contents', 'MacOS', EXE_NAME))
    shutil.rmtree(os.path.join(app, 'Contents', '_CodeSignature'), ignore_errors=True)
    shutil.copytree(app, os.path.join(kit, 'app', os.path.basename(app)), symlinks=True)
missing = [n[4:] for n in out if n.startswith('@FW@/')
           and not os.path.exists(os.path.join(kit, 'app', os.path.basename(app), 'Contents', 'Frameworks', n[5:]))]
if missing:
    raise SystemExit("kit.py: not in the app's Frameworks: " + ', '.join(missing))
print(f'kit: {kit}: {len(objs)} objects, {len(seen)} libraries, {len(out)} link args, {len(cflags)} cflags')
