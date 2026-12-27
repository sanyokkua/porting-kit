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
    'xbox360': (['one-x360-port', 'Some Game', 'SG', 'xbox360'], ['common', 'xbox360'], ['sg']),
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
        for top in ('template', 'tools', 'LICENSES'):
            shutil.rmtree(os.path.join(cls.kit, top))
        for p in names(git(ROOT, 'ls-files', '-coz', '--exclude-standard', '--', 'template', 'tools', 'LICENSES')):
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
                    found = set(re.findall(r'@[A-Za-z][A-Za-z_]*@', p + read(made['port'], p).decode('utf-8', 'replace'))) - TOKENS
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
                self.assertEqual('xiso' in cfg['accepts']['extensions'], case.startswith('xbox'))
                self.assertEqual([g['id'] for g in cfg['games']], ids)
                self.assertEqual(sorted(p.split('/')[1] for p in made['files'] if re.fullmatch('games/[^/]+/game.json', p)), ids)
                for g in cfg['games']:
                    game = json.loads(read(port, 'games', g['id'], 'game.json'))
                    self.assertEqual(list(g), ['id', 'title', 'prefix', 'bundle_id', 'space_needed_mb', 'targets'])
                    self.assertEqual(list(g['targets']), ['app', 'data', 'saves', 'logs'])
                    for key in ('id', 'title', 'prefix', 'bundle_id', 'space_needed_mb'):
                        self.assertEqual(g[key], game[key])
                    self.assertIs(game['ready'], False)
                    self.assertEqual(('xbe' in game, 'xex' in game), ('xbox' in CASES[case][1], case == 'xbox360'))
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
                for p in ('README.md', 'CHANGELOG.md', 'VERSION', 'LICENSE', 'NOTICE', 'THIRD_PARTY_NOTICES.md', '.gitignore'):
                    self.assertIn(p, own)
                xbox = 'xbox' in CASES[case][1]
                self.assertEqual('games/%s/game.cmake' % CASES[case][2][0] in own, xbox)
                starter = case in ('ps2', 'other')
                self.assertEqual('tools/kit.py' in own, starter)
                self.assertEqual('games/sg/recomp.toml' in own, case == 'xbox360')
                self.assertEqual([p for p in own if p.startswith('gitignore/') or p.endswith('.DS_Store')], [])
                listed = set(re.findall(r'`([A-Za-z0-9.-]+\.txt)`', read(made['port'], 'LICENSES/README.md').decode()))
                self.assertEqual({'LICENSES/' + n for n in listed}, {p for p in own if re.fullmatch(r'LICENSES/.*\.txt', p)})
                self.assertEqual(('MIT-xboxrecomp.txt' in listed, 'MIT-XenonRecomp.txt' in listed), (xbox, case == 'xbox360'))
                deadware = [p for p in own if b'NFSU2Deadware' in read(made['port'], p) or 'Deadware' in p]
                self.assertEqual(bool(deadware), starter, deadware)      # the credit goes with the test it is for

    def test_python_calls_use_IB(self):
        """Apple's /usr/bin/python3 writes bytecode into ~/Library/Caches even with -I: -B is needed as well."""
        for case, made in self.each():
            with self.subTest(case):
                bad = []
                for p in self.own(made):
                    for line in read(made['port'], p).decode('utf-8', 'replace').splitlines():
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

    def test_the_xbox_360_starter_compiles(self):
        port = self.made['xbox360']['port']
        rc, out = run('/usr/bin/clang++', '-fsyntax-only', '-std=c++20', '-Wall', '-Wextra', '-Werror', '-DOVERLAY_PREFIX="SG"',
                      '-I' + port + '/engine/x360', '-I' + port + '/overlay', port + '/games/sg/game.cpp')
        self.assertEqual(rc, 0, out)

    def test_both_xbox_kinds_are_mit(self):
        self.assertTrue(read(self.made['ps2']['port'], 'LICENSE').decode().strip().startswith('GNU GENERAL PUBLIC LICENSE'))
        for case, recompiler in (('xbox', 'xboxrecomp'), ('xbox-two', 'xboxrecomp'), ('xbox360', 'XenonRecomp')):
            port = self.made[case]['port']
            with self.subTest(case):
                self.assertRegex(read(port, 'LICENSE').decode(), r'\AMIT License\n\nCopyright \(c\) \d+ Some One and contributors\n')
                self.assertEqual(os.path.exists(os.path.join(port, 'LICENSES/GPL-3.0.txt')), case == 'xbox360')     # its disassembler
                for p in ('README.md', 'NOTICE', 'THIRD_PARTY_NOTICES.md'):
                    text = read(port, p).decode()
                    self.assertNotIn('GPL-3.0-or-later', text, p)
                    self.assertIn(recompiler, text, p)

    def test_the_xbox_starter_defines_what_lifted_code_calls(self):
        """The engine functions a lifted call reports through, linked from the sources game.cmake lists."""
        calls = ('recomp_icall_fail_log(0)', 'recomp_icall_not_code_log(0)', 'recomp_div_fault(0)', 'recomp_unimpl("", 0)')
        port = self.made['xbox']['port']
        game, eng = os.path.join(port, 'games/sgm'), os.path.join(port, 'engine')
        listed = read(game, 'game.cmake').decode().split('set(GAME_SOURCES')[1].split(')')[0].split()
        dirs = {'${GAME_HOOKS_SRC}': game + '/hooks.c', '${GAME_DIR}': game, '${CMAKE_CURRENT_SOURCE_DIR}': eng}
        sources = [re.sub(r'\$\{\w+\}', lambda m: dirs[m.group(0)], p) for p in listed if not p.endswith('/boot.c')]   # needs SDL
        stub, lib = os.path.join(self.tmp, 'lifted.c'), os.path.join(self.tmp, 'starter.dylib')
        with open(stub, 'w') as f:
            f.write('#include "recomp_types.h"\nvoid lifted(void) { %s; }\n' % '; '.join(calls))
        rc, out = run('/usr/bin/clang', '-w', '-dynamiclib', '-undefined', 'dynamic_lookup', '-o', lib, stub, *sources,
                      '-DOVERLAY_PREFIX="SGM"', *['-I' + d for d in (eng + '/src', game, eng + '/tests/lifted_stub',
                      eng + '/xboxrecomp/templates/runtime', eng + '/xboxrecomp/include', eng + '/xboxrecomp/src')])
        self.assertEqual(rc, 0, out)
        missing = run('/usr/bin/nm', '-u', lib)[1].split()
        self.assertEqual([c for c in calls if '_' + c.split('(')[0] in missing], [])

    def test_papers_fit_the_platform(self):
        for case, made in self.each():
            with self.subTest(case):
                text = {p: read(made['port'], p).decode() for p in ('README.md', 'NOTICE', 'THIRD_PARTY_NOTICES.md')}
                for p in self.own(made):
                    self.assertNotRegex(read(made['port'], p).decode('utf-8', 'replace'),
                                        r'<!-- ((not )?xbox|xbox360|starter|one game|several games|each game|end) -->', p)
                for name in ('xboxrecomp', 'xemu', 'Capstone', 'sdl2-compat'):
                    for p in text:
                        if 'xbox' in CASES[case][1]:
                            self.assertIn(name, text[p], p)
                        else:
                            self.assertNotIn('engine/xboxrecomp', text[p], p)
                self.assertIn('tools/make_dmg.sh <', text['README.md'])
        dmg = {'xbox': 'Someones-Game-&-More', 'xbox-two': 'Twin-Racers', 'ps2': 'one-ps2-port', 'xbox360': 'Some-Game'}   # as tools/make_dmg.sh names it
        for case, name in dmg.items():
            self.assertRegex(read(self.made[case]['port'], 'README.md').decode(),
                             r'\[`{0}\.dmg`\]\(https://github\.com/[^/]+/[^/]+/releases/latest/download/{0}\.dmg\)'.format(re.escape(name)))

    def test_docs_follow_the_standard(self):
        """tools/docs_check.py finds no error in a new port; a release of it is refused (nothing is filled in yet)."""
        for case, made in self.each():
            with self.subTest(case):
                check = ['/usr/bin/python3', '-IB', os.path.join(self.kit, 'tools/docs_check.py')]
                rc, out = run(*check, made['port'])
                self.assertEqual(rc, 0, out)
                self.assertEqual(run(*check, '--release', made['port'])[0], 1)
                for gid in CASES[case][2]:
                    for p in ('docs/games/%s.md', 'docs/PORTING-%s.md', 'docs/settings-audit-%s.md', 'docs/RESEARCH-%s.md'):
                        self.assertIn(p % gid, made['files'])
                        self.assertIn((p % gid)[len('docs/'):], read(made['port'], 'docs/README.md').decode())
        for case, first in (('xbox360', '16:9'), ('xbox', '4:3'), ('ps2', '4:3')):    # the console's own picture shape comes first
            self.assertEqual(re.findall(r'\| (\S+) \(original\)', read(self.made[case]['port'], 'README.md').decode())[-1], first)
        two = self.made['xbox-two']['port']
        self.assertIn('Racer Two', read(two, 'docs/games/two.md').decode())
        for text in (read(two, 'README.md').decode(), read(two, 'docs/README.md').decode()):
            self.assertLess(text.index('Racer One'), text.index('Racer Two'))
        self.assertIn('your own copy of each game', read(two, 'README.md').decode())

    def test_next_steps_name_the_kits_own_tool(self):
        for case, made in self.each():
            with self.subTest(case):
                pulls = [line for line in made['new'][1].splitlines() if 'kit_sync.py' in line]
                self.assertTrue(pulls)
                self.assertEqual([line for line in pulls if '"%s/tools/kit_sync.py"' % self.kit not in line], [])

    def test_a_failed_build_is_not_played(self):
        """The starter dev loops stop when the build fails, whatever it printed."""
        port, fake = self.made['ps2']['port'], os.path.join(self.tmp, 'fake')
        os.makedirs(os.path.join(port, 'build/release'))
        os.makedirs(os.path.join(port, 'game/extracted'))
        os.makedirs(fake)
        self.addCleanup(shutil.rmtree, os.path.join(port, 'build'))
        self.addCleanup(shutil.rmtree, os.path.join(port, 'game'))
        for path, text in ((fake + '/cmake', 'echo "ninja: no work was possible"; exit $FAKE_RC'),
                           (port + '/build/release/sg', 'echo PLAYED > "$HOME/played"')):
            with open(path, 'w') as f:
                f.write('#!/bin/bash\n' + text + '\n')
            os.chmod(path, 0o755)
        played = os.path.join(port, 'build/play/home/played')
        for tool in ('play_dev.sh', 'run_watch.sh'):
            for code in (1, 0):
                with self.subTest(tool, cmake=code):
                    rc, out = run(os.path.join(port, 'tools', tool),
                                  env=dict(os.environ, PATH=fake + ':' + os.environ['PATH'], FAKE_RC=str(code)))
                    self.assertEqual((rc != 0, os.path.exists(played)), (code != 0, code == 0), out)
            os.remove(played)

    def test_refused(self):
        def one(*args):
            return [*args, 'bad-port', 'T', 'T', 'xbox']
        cases = [(one('--games', 'common=X'), 'common'),                      # games/common/ is shared
                 (['bad-port', 'T', 'COMMON', 'xbox'], 'common'),
                 (one('--games', 'a,a'), 'twice'),
                 (['bad-port', 'T', 'T', 'other'], '--platform-name'),
                 (['bad-port', 'A/B', 'T', 'xbox'], 'Game Title'),
                 (['.', 'T', 'T', 'xbox'], 'RepoName may'), (['..', 'T', 'T', 'xbox'], 'RepoName may'),
                 (['bad-port', '.', 'T', 'xbox'], 'Game Title'), (['bad-port', '..', 'T', 'xbox'], 'Game Title'),
                 (one('--games', 'a=..'), 'title'),
                 (one('--games', 'a,'), 'empty'), (one('--games', 'a,,b'), 'empty'), (one('--games', ',a'), 'empty'),
                 (one('--games', 'a='), 'title'),
                 (one('--games', 'a=Racer,b=racer'), 'title'),                # one folder on a Mac's disk
                 (one('--games', 'racer-one=A,racer_one=B'), 'prefix'),
                 (['bad-port', 'A\tB', 'T', 'xbox'], 'Game Title'), (one('--games', 'a=A\nB'), 'title'),
                 (one('--author', 'A "B" C'), '--author'), (one('--author', 'A */ B'), '--author'),
                 (one('--github-user', 'a$b'), '--github-user'), (one('--bundle-id', 'a"b'), '--bundle-id'),
                 (['--platform-name', 'A "B"', '--platform-company', 'C', 'bad-port', 'T', 'T', 'other'], '--platform-name'),
                 (['--platform-name', 'A', '--platform-company', 'C\\', 'bad-port', 'T', 'T', 'other'], '--platform-company'),
                 (['bad-port', 'T', 'OFF', 'xbox'], 'off')]
        cases += [(one('--games', i + '=T'), i) for i in ('off', 'no', 'false', 'on', 'yes', 'true', 'n', 'y', 'ignore', 'notfound')]
        for args, why in cases:
            with self.subTest(args):
                rc, out = self.new_port(*args)
                made = os.path.exists(os.path.join(self.kit, 'work/bad-port'))
                shutil.rmtree(os.path.join(self.kit, 'work/bad-port'), ignore_errors=True)
                self.assertNotEqual(rc, 0)
                self.assertIn(why, out)
                self.assertIn('new_port: ', out)
                self.assertFalse(made)


if __name__ == '__main__':
    unittest.main()
