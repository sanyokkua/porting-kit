#!/usr/bin/python3
# SPDX-License-Identifier: MIT
# Copyright (c) 2026 sanyokkua and contributors
"""template/scripts/new_port.sh for every platform, in a throwaway copy of the kit.   /usr/bin/python3 -IB tests/test_new_port.py

The copy is a clone of this repo with the working copy's template/ and tools/ on top: shared/ is tested as committed
(kit_sync.py pulls nothing else)."""
import concurrent.futures, json, os, re, shutil, subprocess, tempfile, unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CASES = {        # name: (new_port.sh's arguments, layers, game ids)
    'xbox': (['one-xbox-port', "Someone's Game & More", 'SGM', 'xbox'], ['common', 'xbox'], ['sgm']),
    'ps2': (['one-ps2-port', 'Some Game', 'SG', 'ps2'], ['common', 'vulkan'], ['sg']),
    'xbox360': (['one-x360-port', 'Some Game', 'SG', 'xbox360'], ['common', 'vulkan'], ['sg']),
    'other': (['--platform-name', 'GameCube', '--platform-company', 'Nintendo', 'one-gc-port', 'Some Game', 'SG', 'other'],
              ['common'], ['sg']),
    'xbox-two': (['--games', 'two=Racer Two,one=Racer One', 'twin-xbox-port', 'Twin Racers', 'TWIN', 'xbox'],
                 ['common', 'xbox'], ['one', 'two']),
}
TOKENS = {'@KIT@', '@PPC@', '@FW@'}           # the link-line tokens of tools/kit.py, no placeholders


def run(*args, **kw):
    r = subprocess.run(args, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL, **kw)
    return r.returncode, r.stdout.decode('utf-8', 'replace')


def git(repo, *args):
    return subprocess.run(['git', '-C', repo, '-c', 'user.name=t', '-c', 'user.email=t@example.invalid', *args],
                          check=True, stdout=subprocess.PIPE).stdout.decode()


def names(text):
    return [p for p in text.split('\0') if p]


def read(*path):
    with open(os.path.join(*path), 'rb') as f:
        return f.read()


class NewPort(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = os.path.realpath(tempfile.mkdtemp())
        cls.addClassCleanup(shutil.rmtree, cls.tmp)
        cls.kit = os.path.join(cls.tmp, 'the kit')                    # a path with a space
        subprocess.run(['git', 'clone', '-q', '--shared', ROOT, cls.kit], check=True)
        for top in ('template', 'tools'):
            shutil.rmtree(os.path.join(cls.kit, top))
        for p in names(git(ROOT, 'ls-files', '-coz', '--exclude-standard', '--', 'template', 'tools')):
            if os.path.exists(os.path.join(ROOT, p)):
                os.makedirs(os.path.dirname(os.path.join(cls.kit, p)), exist_ok=True)
                shutil.copy2(os.path.join(ROOT, p), os.path.join(cls.kit, p))
        with concurrent.futures.ThreadPoolExecutor() as pool:
            cls.made = dict(zip(CASES, pool.map(cls.make, CASES)))

    @classmethod
    def new_port(cls, *args):
        return run(os.path.join(cls.kit, 'template/scripts/new_port.sh'), '--github-user', 'someone', '--author', 'Some One', *args)

    @classmethod
    def make(cls, case):
        """The port of a case: new_port.sh, a commit of everything, then the two checks."""
        args = CASES[case][0]
        port = os.path.join(cls.kit, 'work', args[-4])
        rc, out = cls.new_port(*args)
        if rc:
            return {'port': port, 'new': (rc, out)}
        staged = names(git(port, 'diff', '--cached', '--name-only', '-z'))
        git(port, 'add', '-A')
        git(port, 'commit', '-qm', 'new port')
        return {'port': port, 'new': (rc, out), 'staged': staged, 'files': names(git(port, 'ls-files', '-z')),
                'sync': run('/usr/bin/python3', '-IB', os.path.join(cls.kit, 'tools/kit_sync.py'), 'check', port),
                'publish': run(os.path.join(port, 'tools/publish_check.sh'))}

    def each(self):
        for case, made in self.made.items():
            self.assertEqual(made['new'][0], 0, case + ': ' + made['new'][1])
            yield case, made

    def test_shared_files_are_the_kits(self):
        for case, made in self.each():
            with self.subTest(case):
                want = {}
                for layer in CASES[case][1]:
                    top = 'shared/%s/' % layer
                    want.update((p[len(top):], p) for p in names(git(self.kit, 'ls-files', '-z', '--', top)))
                lock = json.loads(read(made['port'], 'kit.lock'))
                self.assertEqual((lock['layers'], set(lock['files'])), (CASES[case][1], set(want)))
                self.assertEqual([p for p in want if read(made['port'], p) != read(self.kit, want[p])], [])
                self.assertLessEqual(set(want), set(made['staged']))
                self.assertEqual(made['sync'][0], 0, made['sync'][1])

    def test_publish_check_passes(self):
        for case, made in self.each():
            with self.subTest(case):
                self.assertEqual(made['publish'][0], 0, made['publish'][1])

    def own(self, made):
        shared = json.loads(read(made['port'], 'kit.lock'))['files']
        return [p for p in made['files'] if p not in shared and p != 'kit.lock']

    def test_no_placeholder_is_left(self):
        for case, made in self.each():
            with self.subTest(case):
                left = {}
                for p in self.own(made):
                    found = set(re.findall(r'@[A-Za-z][A-Za-z_]*@', p + read(made['port'], p).decode('utf-8'))) - TOKENS
                    if found:
                        left[p] = found
                self.assertEqual(left, {})

    def test_the_games(self):
        """Every port has games/<id>/game.json, and installer.json lists the same games in the order of their ids."""
        for case, made in self.each():
            with self.subTest(case):
                port, ids = made['port'], CASES[case][2]
                cfg = json.loads(read(port, 'installer/installer.json'))
                self.assertEqual(list(cfg), ['schema', 'title', 'prefix', 'platform', 'version', 'bundle_id', 'source', 'accepts',
                                             'probe', 'install', 'steps', 'games'])
                self.assertEqual((cfg['schema'], cfg['version'] + '\n'), (2, read(port, 'VERSION').decode()))
                self.assertEqual('xiso' in cfg['accepts']['extensions'], case.startswith('xbox') and case != 'xbox360')
                self.assertEqual([g['id'] for g in cfg['games']], ids)
                self.assertEqual(sorted(p.split('/')[1] for p in made['files'] if re.fullmatch('games/[^/]+/game.json', p)), ids)
                for g in cfg['games']:
                    game = json.loads(read(port, 'games', g['id'], 'game.json'))
                    self.assertEqual(list(g), ['id', 'title', 'prefix', 'bundle_id', 'space_needed_mb', 'targets'])
                    self.assertEqual(list(g['targets']), ['app', 'data', 'saves', 'logs'])
                    for key in ('id', 'title', 'prefix', 'bundle_id', 'space_needed_mb'):
                        self.assertEqual(g[key], game[key])
                    self.assertIs(game['ready'], False)
                    self.assertEqual('xbe' in game, 'xbox' in CASES[case][1])
        one = json.loads(read(self.made['xbox']['port'], 'installer/installer.json'))
        self.assertEqual((one['title'], one['prefix'], one['games'][0]['title'], one['games'][0]['prefix']),
                         ("Someone's Game & More", 'SGM', "Someone's Game & More", 'SGM'))
        self.assertEqual(one['bundle_id'], one['games'][0]['bundle_id'] + '.installer')
        two = json.loads(read(self.made['xbox-two']['port'], 'installer/installer.json'))
        self.assertEqual([two['prefix']] + [(g['title'], g['prefix']) for g in two['games']],
                         ['TWIN', ('Racer One', 'ONE'), ('Racer Two', 'TWO')])

    def test_only_its_platforms_starter(self):
        for case, made in self.each():
            with self.subTest(case):
                own = self.own(made)
                for p in ('README.md', 'CHANGELOG.md', 'VERSION', 'LICENSE', 'NOTICE', 'THIRD_PARTY_NOTICES.md', '.gitignore', 'docs/PORTING.md'):
                    self.assertIn(p, own)
                xbox = 'xbox' in CASES[case][1]
                self.assertEqual('games/%s/game.cmake' % CASES[case][2][0] in own, xbox)
                self.assertEqual('tools/kit.py' in own, not xbox)
                self.assertEqual([p for p in own if p.startswith('gitignore/') or p.endswith('.DS_Store')], [])
                listed = set(re.findall(r'`([A-Za-z0-9.-]+\.txt)`', read(made['port'], 'LICENSES/README.md').decode()))
                self.assertEqual({'LICENSES/' + n for n in listed}, {p for p in own if re.fullmatch(r'LICENSES/.*\.txt', p)})
                self.assertEqual('MIT-xboxrecomp.txt' in listed, xbox)
                deadware = [p for p in own if b'NFSU2Deadware' in read(made['port'], p) or 'Deadware' in p]
                self.assertEqual(bool(deadware), not xbox, deadware)      # the credit goes with the test it is for

    def test_python_calls_use_IB(self):
        """Apple's /usr/bin/python3 writes bytecode into ~/Library/Caches even with -I: -B is needed as well."""
        for case, made in self.each():
            with self.subTest(case):
                bad = []
                for p in self.own(made):
                    for line in read(made['port'], p).decode('utf-8').splitlines():
                        if re.search(r'^#!.*python3?\s*$|^#!.*python3? (?!-IB\b)|python3? +-(?!IB\b)[A-Za-z]*I', line):
                            bad.append(p + ': ' + line)
                self.assertEqual(bad, [])

    def test_the_xbox_starter_compiles(self):
        """Against the engine's headers, with the engine's stand-in for the lifted code."""
        for case in ('xbox', 'xbox-two'):
            port = self.made[case]['port']
            for gid in CASES[case][2]:
                game, eng = os.path.join(port, 'games', gid), os.path.join(port, 'engine')
                inc = ['-I' + d for d in (eng + '/src', game, eng + '/tests/lifted_stub', eng + '/xboxrecomp/templates/runtime',
                                          eng + '/xboxrecomp/include', port + '/overlay')]
                prefix = json.loads(read(game, 'game.json'))['prefix']
                for std, names_ in (('c11', ['hooks.c', 'game.c']), ('c++17', ['options.cpp'])):
                    rc, out = run('/usr/bin/clang', '-fsyntax-only', '-Wall', '-Wextra', '-Werror',
                                  '-Wno-unused-function', '-std=' + std,
                                  '-DOVERLAY_PREFIX="%s"' % prefix, *inc, *[os.path.join(game, n) for n in names_])
                    self.assertEqual(rc, 0, out)

    def test_refused(self):
        for args, why in ((['--games', 'common=X', 'bad-port', 'T', 'T', 'xbox'], 'common'),      # games/common/ is shared
                          (['bad-port', 'T', 'COMMON', 'xbox'], 'common'),
                          (['--games', 'a,a', 'bad-port', 'T', 'T', 'xbox'], 'twice'),
                          (['bad-port', 'T', 'T', 'other'], '--platform-name'),
                          (['bad-port', 'A/B', 'T', 'xbox'], 'Game Title')):
            rc, out = self.new_port(*args)
            self.assertNotEqual(rc, 0)
            self.assertIn(why, out)
            self.assertFalse(os.path.exists(os.path.join(self.kit, 'work/bad-port')))


if __name__ == '__main__':
    unittest.main()
