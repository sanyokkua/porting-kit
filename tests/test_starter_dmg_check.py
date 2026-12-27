#!/usr/bin/python3
# SPDX-License-Identifier: MIT
# Copyright (c) 2026 sanyokkua and contributors
"""The starter's check for game code in a DMG (template/other/tests) and its kit packer (template/other/tools/pack_kit.sh), in a
throwaway port.   /usr/bin/python3 -IB tests/test_starter_dmg_check.py"""
import hashlib, json, os, pwd, random, re, shutil, subprocess, tempfile, unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OTHER, COMMON, REPO = (os.path.join(ROOT, *p) for p in (('template', 'other'), ('shared', 'common'), ('template', 'repo')))
APP = 'dmg/Some Game - Installer 1.0.app/Contents/Resources/'
KIT = APP + 'kit/'
CODE = random.Random(1).randbytes(40000)            # the program's varied part; zeros follow it
CARS = b'car data ' * 80
GENERATED = b'void f(void) {}\n' * 20
SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="1024" height="1024" fill="%s"/></svg>'


def game(gid, ready):
    return json.dumps({'id': gid, 'prefix': gid.upper(), 'ready': ready, 'copy': ['SYSTEM.CNF', 'DATA'], 'data_files': ['*.trk']})


class StarterDmgCheck(unittest.TestCase):
    def setUp(self):
        self.t = os.path.realpath(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.t)
        for name in ('tests/dmg_no_game_code.sh', 'tests/no_game_code.py', 'tools/pack_kit.sh', 'installer/probe.py'):
            with open(os.path.join(OTHER, name), encoding='utf-8') as f:
                self.write('port/' + name, f.read().replace('@prefix@', 'sg'))
            shutil.copymode(os.path.join(OTHER, name), self.path('port/' + name))
        for name in ('tools/game_patterns.py', 'installer/dmg/own_icon.py', 'installer/dmg/make_icon.sh'):
            os.makedirs(os.path.dirname(self.path('port/' + name)), exist_ok=True)
            shutil.copy(os.path.join(COMMON, name), self.path('port/' + name))
        self.write('port/games/sg/game.json', game('sg', True))
        self.write('port/games/two/game.json', game('two', False))
        self.write('disc/SYSTEM.CNF', b'boot')
        self.write('disc/MAIN.EXE', CODE + bytes(20000))
        self.write('disc/DATA/CARS.DAT', CARS)
        self.write('disc/DATA/SMALL.DAT', b's' * 63)
        self.write(KIT + 'games/sg/game.json', game('sg', True))
        self.write(KIT + 'mac/build_game.sh', b'echo build\n' * 30)
        self.write(KIT + 'mac/zeros', bytes(5000))      # like the padding of the program
        os.symlink('/Applications', self.path('dmg/Applications'))
        os.mkdir(self.path('tmp'))

    def path(self, name):
        return os.path.join(self.t, name)

    def write(self, name, data):
        os.makedirs(os.path.dirname(self.path(name)), exist_ok=True)
        with open(self.path(name), 'wb') as f:
            f.write(data if isinstance(data, bytes) else data.encode())

    def run_it(self, *args, **env):
        env = dict(os.environ, TMPDIR=self.path('tmp'), MAIN_EXE_NAME='MAIN.EXE', **env)
        p = subprocess.run(args, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
        return p.returncode, p.stdout.decode()

    def check(self, *discs, **env):
        """(exit code, the FAIL lines, all the output)"""
        code, out = self.run_it('/usr/bin/python3', '-IB', self.path('port/tests/no_game_code.py'), self.path('dmg'),
                                *(discs or [self.path('disc')]), **env)
        return code, [line for line in out.splitlines() if line.startswith('FAIL: ')], out

    def passes(self, *discs, **env):
        code, faults, out = self.check(*discs, **env)
        self.assertEqual((code, faults), (0, []), out)
        return out

    def fails(self, want, *discs, **env):
        """Exactly one fault, with this text in it."""
        code, faults, out = self.check(*discs, **env)
        self.assertEqual((code, len(faults)), (1, 1), out)
        self.assertIn(want, faults[0])
        return out

    def fails_with(self, want, name, data, **env):
        with self.subTest(name):
            self.write(KIT + name, data)
            self.assertIn(os.path.basename(name), self.fails(want, **env))
            os.remove(self.path(KIT + name))

    def test_clean(self):
        out = self.passes()
        self.assertGreaterEqual(int(re.search(r'(\d+) pieces', out).group(1)), 64)
        self.assertIn('most names of translated functions in one file: 0', out)

    def test_names(self):
        for name in ('a.iso', 'a.XBE', 'a.xex', 'a.xexp', 'a.elf', 'A.BIG', 'a.xmv', 'a.wmv', 'a.bin', 'a.icns', 'a.pyc', 'ppc_recomp.12.cpp',
                     'PPC_func_mapping.cpp', 'ppc_config.h', 'recomp_0001.c', 'recomp_0001.o', 'recomp_manual.o', 'recomp_dispatch.h',
                     'monza.TRK', 'system.cnf'):
            self.fails_with('a game or generated file by name', 'x/' + name, b'')
        for program in ('sg', 'two'):               # each game's program is named after its prefix
            self.fails_with('the built game program', 'app/Some Game.app/Contents/MacOS/' + program, b'')

    def test_allowed(self):
        self.write(KIT + 'src/recomp_manual.c', b'int by_hand;')
        self.write(KIT + 'src/small', b's' * 63)
        self.write(KIT + 'src/one piece', CODE[5120 - 100:5120 + 164])
        self.write(KIT + 'src/fifty', ' '.join('sub_%08X' % i for i in range(50)))
        self.assertRegex(self.passes(), r'most names of translated functions in one file: 50 \(.*fifty\)')

    def test_only_the_installers_own_icon(self):
        self.write('port/installer/icon.svg', SVG % 'blue')
        subprocess.run(['/bin/bash', self.path('port/installer/dmg/make_icon.sh'), self.path('port/installer/icon.svg'),
                        self.path(APP + 'icon.icns')], check=True)
        self.passes()
        self.write('port/installer/icon.svg', SVG % 'red')
        self.fails('icon.icns')

    def test_size(self):
        self.write(KIT + 'large', bytes(1 << 20))
        self.passes(MAX_MB='1')
        self.fails_with('larger than 1 MB', 'larger', bytes((1 << 20) + 1), MAX_MB='1')

    def test_translated_functions(self):
        names = ' '.join('sub_%06x' % i for i in range(51))
        self.fails_with('51 names of translated functions', 'list', names)
        self.write(KIT + 'list', names + names)
        self.passes(MAX_SUBS='51')

    def test_equal_files(self):
        self.fails_with("equal to the disc's DATA/CARS.DAT", 'readme', CARS)
        listed = '%s  recomp_0001.c\n' % hashlib.sha256(GENERATED).hexdigest()
        for place in ('recomp/', 'games/sg/recomp/'):
            self.write(KIT + place + 'generated.sha256', listed)
            self.fails_with('equal to the generated recomp_0001.c', 'notes', GENERATED)
            self.write(KIT + place + 'generated.sha256', 'not a hash\n')
            self.fails('not a hash list')
            os.remove(self.path(KIT + place + 'generated.sha256'))
        self.assertIn('note: no hash list', self.passes())

    def test_pieces_of_the_program(self):
        self.fails_with("a piece of the game's main program", 'table', b'.' + CODE[5000:9000])

    def test_second_disc(self):
        self.write('disc2/MAIN.EXE', random.Random(2).randbytes(40000))
        self.write('disc2/B.DAT', CARS[1:])
        self.write(KIT + 'b', CARS[1:])
        self.fails("equal to the disc's B.DAT", self.path('disc'), self.path('disc2'))

    def test_ready_game_missing(self):
        self.write('port/games/two/game.json', game('two', True))
        self.fails('games/two is ready')
        self.write(KIT + 'games/two/game.json', game('two', True))
        self.passes()

    def test_home_folder(self):
        self.fails_with("this Mac's home folder", 'log', pwd.getpwuid(os.getuid()).pw_dir + '/x')
        self.fails_with("this Mac's home folder", 'log', '/some/other/home/x', HOME='/some/other/home')

    def test_what_cannot_run_is_a_note(self):
        self.assertIn('note: ', self.passes(self.path('no such disc')))
        os.remove(self.path('disc/MAIN.EXE'))
        self.assertIn('note: ', self.passes())

    def test_dmg(self):
        def script(*args, **env):
            code, out = self.run_it(self.path('port/tests/dmg_no_game_code.sh'), *args, **env)
            self.assertEqual(os.listdir(self.path('tmp')), [], out)
            self.assertNotIn(self.t, subprocess.run(['hdiutil', 'info'], stdout=subprocess.PIPE).stdout.decode())
            return code, out.splitlines()

        def pack(name):
            subprocess.run(['hdiutil', 'create', '-quiet', '-srcfolder', self.path('dmg'), '-fs', 'HFS+', '-format', 'UDZO',
                            self.path(name)], check=True)
            return self.path(name)

        good = pack('good one.dmg')
        code, out = script(good, self.path('disc'))
        self.assertEqual((code, out[-1]), (0, 'dmg_no_game_code: PASS (%s)' % good), out)
        self.write(KIT + 'readme', CARS)
        bad = pack('bad.dmg')
        for args, env in (([self.path('disc')], {}), ([], {'DISC_DIR': self.path('disc')})):
            code, out = script(bad, *args, **env)
            self.assertEqual((code, out[-1]), (1, 'dmg_no_game_code: FAILED'), out)
            self.assertTrue([line for line in out if line.startswith("FAIL: equal to the disc's")], out)
        self.write('broken.dmg', b'no disc image')
        code, out = script(self.path('broken.dmg'))
        self.assertEqual((code, out[-1]), (1, 'dmg_no_game_code: FAILED'), out)
        self.assertEqual(script()[0], 2)
        self.assertEqual(script(self.path('none.dmg'))[0], 2)

    def test_pack_kit(self):
        for name in ('overlay', 'mac'):
            shutil.copytree(os.path.join(COMMON, name), self.path('port/' + name))
        shutil.copytree(os.path.join(REPO, 'LICENSES'), self.path('port/LICENSES'))
        for name in ('VERSION', 'LICENSE', 'NOTICE', 'THIRD_PARTY_NOTICES.md'):
            shutil.copy(os.path.join(REPO, name), self.path('port/' + name))
        for name in ('options.cpp', 'tests/a_test.cpp', '__pycache__/a.pyc', '.DS_Store'):
            self.write('port/games/sg/' + name, 'x')
        kit = self.path(KIT)
        shutil.rmtree(kit)
        pack = self.path('port/tools/pack_kit.sh')
        code, out = self.run_it(pack, kit)              # installer/install_steps.sh is still to be written
        self.assertEqual((code, os.path.exists(kit)), (1, False), out)
        self.assertIn('install_steps.sh', out)
        self.write('port/installer/install_steps.sh', '#!/bin/bash\n')
        code, out = self.run_it(pack, kit)
        self.assertEqual(code, 0, out)
        for name in ('bin/probe', 'bin/install_steps.sh'):
            self.assertTrue(os.access(os.path.join(kit, name), os.X_OK), name)
        for name in ('games/sg/game.json', 'games/two/game.json', 'games/sg/options.cpp', 'mac/assemble_app.sh', 'overlay/overlay.h',
                     'licenses/MIT.txt', 'VERSION', 'LICENSE', 'NOTICE', 'THIRD_PARTY_NOTICES.md'):
            self.assertTrue(os.path.isfile(os.path.join(kit, name)), name)
        names = {n for _, folders, files in os.walk(kit) for n in folders + files}
        self.assertFalse(names & {'tests', '__pycache__', '.DS_Store'})
        self.passes()
        self.assertEqual(self.run_it(pack, kit)[0], 1)  # never into a folder that is there
        self.assertEqual(self.run_it(pack)[0], 2)


if __name__ == '__main__':
    unittest.main()
