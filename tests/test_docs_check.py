#!/usr/bin/python3
# SPDX-License-Identifier: MIT
# Copyright (c) 2026 sanyokkua and contributors
"""tools/docs_check.py on a finished port made from the templates, then with one fault at a time.   /usr/bin/python3 -IB tests/test_docs_check.py"""
import contextlib, importlib.util, io, json, os, re, shutil, subprocess, tempfile, unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPO = os.path.join(ROOT, 'template', 'repo')
spec = importlib.util.spec_from_file_location('docs_check', os.path.join(ROOT, 'tools/docs_check.py'))
docs_check = importlib.util.module_from_spec(spec)
spec.loader.exec_module(docs_check)
PICTURES = ['logo', '01-menu-main', '02-gameplay-race', '03-gameplay-city', '04-settings-graphics', 'compare-scale-1x', 'compare-scale-2x',
            'compare-scale-4x', 'compare-picture-4x3', 'compare-picture-16x9', 'compare-picture-16x10']


# The places the template's THIRD_PARTY_NOTICES.md names. tests/test_new_port.py checks them in a real port.
PLACES = ['engine/xboxrecomp/src/apu/x', 'overlay/third_party/imgui/x', 'overlay/fonts/x', 'tools/build_deps.sh', 'tools/kit.py', 'engine/xboxrecomp/x']
LICENCES = ['LICENSES/%s.txt' % n for n in ('MIT-xboxrecomp', 'NOTICE-xboxrecomp', 'LGPL-2.1-xemu', 'BSD-capstone')]   # new_port.sh copies them

TARGET = '~/Library/Application Support/{title}/'
INSTALLER = {'title': 'Some Game', 'version': '0.0.1', 'source': 'https://github.com/a/some-game', 'games': [
    {'id': 'sg', 'title': 'Some Game', 'space_needed_mb': 2500, 'targets': {
        'app': {'default': '/Applications/{title}.app'}, 'data': {'default': TARGET + 'game'}, 'saves': {'default': TARGET + 'saves'}}}]}
MENU = {'title': 'Some Game', 'version': '0.0.1', 'settings': [
    {'section': 'Graphics', 'name': 'Resolution Scale', 'choices': ['1x', '1.5x', '2x'], 'default': 1},
    {'section': 'Graphics', 'name': 'Aspect Ratio', 'choices': ['4:3 (Original)', '16:9'], 'default': 0},
    {'section': 'Sound', 'name': 'Volume', 'choices': ['0%', '50%', '100%'], 'default': 2},
    {'section': 'Controls', 'name': 'Keyboard keys', 'action': 'Reset'},
    {'section': 'Tweaks', 'name': 'Cars', 'choices': ['Off', 'On'], 'default': 0},
    {'section': 'Tweaks', 'name': 'Tracks', 'choices': ['Off', 'On'], 'default': 0},
    {'section': 'Other', 'name': 'Some Game'}],
    'controls': [{'control': 'R', 'does': 'Throttle', 'keys': 'W|Up', 'keys_negative': ''},
                 {'control': 'Left stick X', 'does': 'Steer', 'keys': 'D', 'keys_negative': 'A'},
                 {'control': 'Right stick X', 'does': 'Not used', 'keys': 'L', 'keys_negative': 'J'}]}
SETTINGS = """| Graphics | Resolution Scale | 1x, 1.5x, 2x; **best for your display** | sharper |
| Graphics | Aspect Ratio | **4:3**, 16:9 | shape |
| Sound | Volume | 0% to **100%** | loudness |
| Controls | Keyboard keys | Reset | keys |
| Tweaks | Cars, Tracks (all games) | **Off**, On | opens them |
| Other | About | | version |"""
SITE_PAGE = """title: 'Some Game',
port: 'sg',
disk: 'about 2.5 GB free',
check: { image: { value: '%s' }, programs: [{ value: '%s' }] }""" % ('b2' * 20, 'a1' * 20)


def write(port, path, text):
    path = os.path.join(port, path)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8') as f:
        f.write(text)


def finished_port(port):
    """The template as a released port of one Xbox game: nothing left to fill in."""
    for top, _, files in os.walk(REPO):
        for name in files:
            path = os.path.relpath(os.path.join(top, name), REPO)
            if name.startswith('.') or path.startswith(('gitignore', 'installer')):
                continue
            if name.endswith('.webp'):
                os.makedirs(os.path.dirname(os.path.join(port, path)), exist_ok=True)
                shutil.copy(os.path.join(REPO, path), os.path.join(port, path))
                continue
            with open(os.path.join(REPO, path), encoding='utf-8') as f:
                text = f.read()
            text = re.sub('.*<!-- (xbox360|starter|several games) -->\n', '', text)
            text = re.sub('<!-- (each game|end) -->\n| *<!-- (xbox|one game) -->', '', text)
            text = text.replace('gameplay-TODO', 'gameplay-race', 1).replace('gameplay-TODO', 'gameplay-city')
            text = text.replace('TODO(port): platform, series, game', '`xbox` `some-game`')
            text = re.sub(r'\| TODO\(port\) \| yes \| \| \|', '| USA | yes | default.xbe | `' + 'a1' * 20 + '` |', text)
            text = re.sub(r'TODO\(port\):?', 'x', text)
            text = re.sub('@([A-Za-z_]+)@', lambda m: 'sg' if m.group(1) == 'GAME_ID' else 'Some Game', text)
            write(port, path.replace('@GAME_ID@', 'sg'), text)
    write(port, 'games/sg/game.json', '{}')
    write(port, 'installer/installer.json', json.dumps(INSTALLER))
    write(port, 'installer/icon.svg', '<svg>')
    write(port, 'games/sg/menu.json', json.dumps(MENU))
    for path, pattern, new in (('docs/player-guide.md', r'\| x one row per button.*', '| Right trigger (R2) | throttle |\n| Left stick | steer |'),
                               ('docs/player-guide.md', r'\| x one row per key.*', '| W, arrow keys | throttle |\n| A, D | steer |'),
                               ('docs/player-guide.md', r'\| Graphics \| x one row.*', SETTINGS),
                               ('README.md', r'- x GB of free', '- 2.5 GB of free')):
        with open(os.path.join(port, path), encoding='utf-8') as f:
            text, n = re.subn(pattern, lambda m: new, f.read())
        assert n == 1, pattern
        write(port, path, text)
    write(port, 'LICENSE', 'MIT License\n')                              # as new_port.sh leaves an Xbox port
    os.remove(os.path.join(port, 'LICENSES/GPL-3.0.txt'))
    for path in PLACES + LICENCES:
        write(port, path, 'x')
    write(port, 'CHANGELOG.md', '# Changelog\n\n## Unreleased\n\n## 0.0.1 (2026-12-25)\n\nThe first release.\n\n### Game\n\n- one\n')
    for name in PICTURES:
        write(port, 'docs/screenshots/sg/%s.webp' % name, 'x')


class DocsCheck(unittest.TestCase):
    def setUp(self):
        self.port = os.path.realpath(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.port)
        finished_port(self.port)

    def check(self, *args):
        out = io.StringIO()
        with contextlib.redirect_stdout(out), self.assertRaises(SystemExit) as end:
            docs_check.main([*args, self.port])
        return end.exception.code, out.getvalue()

    def edit(self, path, old, new):
        with open(os.path.join(self.port, path), encoding='utf-8') as f:
            text = f.read()
        self.assertIn(old, text)
        write(self.port, path, text.replace(old, new, 1))

    def fails(self, why, *args):
        rc, out = self.check(*args)
        self.assertEqual(rc, 1, out)
        self.assertRegex(out, 'error: .*' + why)

    def test_a_finished_port_passes_a_release(self):
        rc, out = self.check('--release')
        self.assertEqual((rc, out.count('error:'), out.count('picture:')), (0, 0, 0), out)

    def test_the_command(self):
        command = ['/usr/bin/python3', '-IB', os.path.join(ROOT, 'tools/docs_check.py'), '--release', self.port]
        self.assertEqual(subprocess.run(command, stdout=subprocess.PIPE).returncode, 0)
        os.remove(os.path.join(self.port, 'AGENTS.md'))
        self.assertEqual(subprocess.run(command, stdout=subprocess.PIPE).returncode, 1)

    def test_faults(self):
        cases = [
            ('README.md', '## About', '## What it is', 'sections'),
            ('README.md', '## Known issues', '## Status\n\nx\n\n## Known issues', 'sections'),
            ('README.md', 'This is an unofficial fan project', 'A project', 'fan project'),
            ('docs/player-guide.md', '\n## Controls', '\n## Controls\n\nx\n\n## Controls', 'twice'),
            ('README.md', '## Credits\n', '## Credits\n\nThanks.\n', 'begin with its table'),
            ('README.md', 'It is not an emulator.', '', 'emulator'),
            ('README.md', '**Open Anyway**', 'OK', 'Open Anyway'),
            ('README.md', 'contain no game code and no game files', 'are fine', 'no game code'),
            ('README.md', '(docs/architecture.md)', '(docs/arch.md)', 'docs/arch.md'),
            ('README.md', '(#install)', '(#setup)', '#setup'),
            ('README.md', '(docs/player-guide.md#update-and-remove)', '(docs/player-guide.md#gone)', '#gone'),
            ('README.md', 'version 0.0.1', 'version 0.0.0', 'VERSION'),
            ('README.md', '## About\n', '## About\n\n' + 'word ' * 1300 + '\n', 'words'),
            ('README.md', '![The main menu]', '![]', 'no description'),
            ('AGENTS.md', '## Done means', '## Finally', 'Done means'),
            ('AGENTS.md', '**Cleaned up:**', '**x:**', 'Cleaned up'),
            ('AGENTS.md', '**The porting kit has what you learned:**', '**x:**', 'porting kit'),
            ('AGENTS.md', '## Traps', '\n' * 200 + '## Traps', '200 lines'),
            ('AGENTS.md', '`macos` ', '', 'macos'),
            ('AGENTS.md', '`xbox` ', '', 'platform'),
            ('AGENTS.md', '`some-game`', '`Some_Game`', 'Some_Game'),
            ('CLAUDE.md', '@AGENTS.md', 'text', 'CLAUDE.md'),
            ('CHANGELOG.md', '0.0.1 (2026-12-25)', '0.0.1 — 2026-12-25', 'CHANGELOG'),
            ('CHANGELOG.md', '0.0.1 (', '0.0.2 (', 'CHANGELOG'),
            ('docs/player-guide.md', '## Files and folders', '## Files', 'Files and folders'),
            ('docs/README.md', '(architecture.md)', '(development.md)', 'not listed'),
            ('docs/architecture.md', '## Parts', '## Hooks\n\nx\n\n## Parts', 'Hooks'),
            ('README.md', 'choose **Rebuild**', 'choose **Reinstall**', 'Rebuild'),
            ('README.md', '2-open-anyway.webp', '3-touch-id-or-password.webp', '2-open-anyway'),
            ('README.md', '\n## License', '\nIdeas, no code: [x](https://github.com/x/x).\n\n## License', 'Credits.*table'),
            ('README.md', '\nFull list with', '| [x](https://github.com/x/x) | x | x | MIT |\n\nFull list with', 'github.com/x/x.*THIRD_PARTY'),
            ('NOTICE', 'The settings menu', 'Thanks to https://github.com/x/x. The settings menu', 'github.com/x/x.*THIRD_PARTY'),
            ('THIRD_PARTY_NOTICES.md', '`overlay/fonts`', '`overlay/font`', 'Roboto.*place'),
            ('THIRD_PARTY_NOTICES.md', '| Where |', '| Place |', 'Where'),
            ('THIRD_PARTY_NOTICES.md', 'Dear ImGui](', 'Dear ImGui, nothing copied](', 'nothing copied'),
            ('THIRD_PARTY_NOTICES.md', '`LICENSES/MIT-imgui.txt`', '`LICENSES/MIT-gone.txt`', 'MIT-gone.txt'),
            ('LICENSE', 'MIT License', 'GNU GENERAL PUBLIC LICENSE', 'LICENSE'),
        ]
        for path, old, new, why in cases:
            with self.subTest(path + ': ' + why):
                shutil.rmtree(self.port)
                finished_port(self.port)
                self.edit(path, old, new)
                self.fails(why)

    def test_the_newest_changes_follow_the_release_notes(self):
        older = '\n## 0.0.0 (2026-12-24)\n\nFixes:\n- an old form stays\n'
        good = '### Game\n\n- Fixed: one.\n\n### Technical\n\n- Changed: two.\n\n### Good to know\n\n- Three.\n'
        several = '### All games\n\n- **Sound.** New: one.\n\n### Some Game II\n\n- **Game.** Fixed: two.\n'

        def result(body, summary='An update.\n\n', games=('sg',)):
            write(self.port, 'CHANGELOG.md', '# Changelog\n\n## 0.0.1 (2026-12-25)\n\n' + summary + body + older)
            found = docs_check.Check(self.port, True)
            found.games, found.text = list(games), {n: docs_check.read(os.path.join(self.port, n)) for n in ('CHANGELOG.md', 'VERSION')}
            found.changelog()
            return [m for kind, m in found.found if kind == 'error']
        self.assertEqual(result(good), [])
        self.assertEqual(result(several, games=('a', 'b')), [])
        for body, args, message in (
                (good, {'summary': ''}, 'summary'),
                (good, {'summary': 'One. Two. Three. Four.\n\n'}, 'summary'),
                ('### Technical\n\n- New: a.\n\n### Game\n\n- New: b.\n', {}, 'order'),
                ('### Renderer\n\n- New: a.\n', {}, 'Renderer'),
                ('### Game\n\n- A line.\n', {}, 'New, Improved'),
                ('### Game\n\n', {}, 'empty'),
                ('### Game\n\nText.\n\n- New: a.\n', {}, 'list'),
                ('Fixes:\n- a\n', {}, 'heading'),
                ('### Game\n\n- Fixed: the SafeDisc check.\n', {}, 'copy protection'),
                (good, {'games': ('a', 'b')}, 'game'),
                ('### All games\n\n- New: a.\n', {'games': ('a', 'b')}, 'area'),
                ('### Some Game II\n\n- **Game.** New: a.\n\n### All games\n\n- **Game.** New: b.\n', {'games': ('a', 'b')}, 'All games')):
            with self.subTest(body=body, **args):
                self.assertTrue(any(message in m for m in result(body, **args)), result(body, **args))

    def test_the_order_of_pictures(self):
        rows = {k: '![x](%sdocs/screenshots/%s.webp)\n' % ('./' if k[0] == '.' else '', v) for k, v in (
            ('menu', 'sg/01-menu-main'), ('game', 'sg/02-gameplay-race'), ('settings', 'sg/04-settings-graphics'),
            ('macos', 'macos/2-open-anyway'), ('scale', 'sg/compare-scale-1x'), ('scale2', 'sg/compare-scale-2x'), ('.game', 'sg/02-gameplay-race'), ('shape', 'sg/compare-picture-4x3'))}
        path = os.path.join(self.port, 'README.md')
        with open(path, encoding='utf-8') as f:
            text = f.read()
        for order, good in (('menu game game settings macos scale shape', True), ('menu game settings macos', True), ('macos scale', True),
                            ('game menu settings macos', False), ('menu settings game macos', False), ('menu game macos settings', False),
                            ('menu game settings scale macos', False), ('menu game settings macos shape scale', False), ('menu game settings macos scale scale2', True),
                            ('menu game settings macos scale2 scale', False), ('.game menu settings macos', False)):
            with self.subTest(order):
                section = '## Screenshots\n\n' + ''.join(rows[k] for k in order.split()) + '\n## Install\n'
                write(self.port, 'README.md', re.sub('## Screenshots\n.*?## Install\n', section, text, flags=re.S))
                self.assertEqual('order: menu' not in self.check()[1], good)

    def test_each_game_has_its_own_order_of_pictures(self):
        games = ''.join('![x](docs/screenshots/%s/%s.webp)\n' % (g, n) for g in ('sg', 'other')
                        for n in ('01-menu-main', '02-gameplay-race', '03-settings-graphics'))
        for end, good in (('![x](docs/screenshots/macos/2-open-anyway.webp)\n![x](docs/screenshots/sg/compare-scale-1x.webp)\n', True),
                          ('![x](docs/screenshots/other/04-menu-cars.webp)\n', False)):
            write(self.port, 'README.md', '## Screenshots\n\n' + games + end + '\n## Install\n')
            self.assertEqual('order: menu' not in self.check()[1], good)

    def test_a_licence_text_that_nothing_names(self):
        write(self.port, 'LICENSES/MIT-old.txt', 'x')
        self.fails('MIT-old.txt')

    def test_missing_files(self):
        for path in ('AGENTS.md', 'LICENSE', 'docs/troubleshooting.md', 'docs/games/sg.md', 'docs/PORTING-sg.md'):
            with self.subTest(path):
                shutil.rmtree(self.port)
                finished_port(self.port)
                os.remove(os.path.join(self.port, path))
                self.fails(re.escape(path))

    def test_leftovers_stop_only_a_release(self):
        for path, old, new in (('README.md', '## About\n', '## About\n\nTODO(port): x\n'),
                               ('installer/icon.svg', '<svg>', '<svg>TODO'),
                               ('README.md', '## About\n', '## About\n\nOnce a release exists, download it.\n'),
                               ('README.md', '02-gameplay-race', '02-gameplay-lost'),
                               ('docs/games/sg.md', 'a1' * 20, 'x')):
            with self.subTest(path + ': ' + new[:40]):
                shutil.rmtree(self.port)
                finished_port(self.port)
                self.edit(path, old, new)
                rc, out = self.check()
                self.assertEqual(rc, 0, out)
                self.assertIn('leftover:', out)
                self.assertEqual(self.check('--release')[0], 1)

    def test_what_a_release_must_not_have(self):
        for path, old, new, says in (
                ('README.md', 'docs/screenshots/sg/logo.webp', 'docs/screenshots/sg/01-menu-main.webp', 'no logo of sg at the top'),
                ('README.md', 'The picture is an example', 'The picture shows an older installer. An example', 'README.md:.*older installer'),
                ('docs/troubleshooting.md', '## Playing', 'The pictures show the installer of\nanother game.\n\n## Playing', 'troubleshooting.md:.*another game'),
                ('NOTICE', 'The settings menu', 'NFSU2Deadware. The settings menu', 'NOTICE:.*NFSU2Deadware'),
                ('tools/kit.py', 'x', '# by LeoDeadware', 'tools/kit.py:1: LeoDeadware')):
            with self.subTest(says):
                shutil.rmtree(self.port)
                finished_port(self.port)
                self.edit(path, old, new)
                self.assertEqual(self.check()[0], 0)
                self.fails(says, '--release')
        shutil.rmtree(self.port)
        finished_port(self.port)
        self.edit('CHANGELOG.md', '- one', '- one, from NFSU2Deadware')
        self.assertEqual(self.check('--release')[0], 0)

    def test_ignored_files_do_not_count(self):
        subprocess.run(['git', 'init', '-q', self.port], check=True)
        write(self.port, '.gitignore', '/build/\n')
        write(self.port, 'build/old.txt', 'NFSU2Deadware')
        self.assertEqual(self.check('--release')[0], 0)
        write(self.port, 'new.txt', 'NFSU2Deadware')
        self.fails('new.txt:1', '--release')

    def test_the_first_start_of_an_xbox_360_game(self):
        self.edit('installer/installer.json', '"title"', '"platform": "Xbox 360", "title"')
        self.fails('First start')
        self.edit('README.md', '\nTo update, download', '\n**First start:** the game prepares its graphics (shaders) once. It takes 2 minutes.\n\nTo update, download')
        self.assertEqual(self.check('--release')[0], 0)

    def test_the_documents_say_what_the_program_has(self):
        for path, old, new, says in (
                ('docs/player-guide.md', '| Sound | Volume |', '| Sound | Loudness |', 'the menu has no setting "Loudness" under Sound'),
                ('docs/player-guide.md', '| Sound | Volume | 0% to **100%** | loudness |\n', '', r'the setting "Volume" \(Sound\) is missing'),
                ('docs/player-guide.md', '0% to **100%**', '10% to **100%**', 'Volume: the menu has no "10% to '),
                ('docs/player-guide.md', '1x, 1.5x, 2x;', '1x, 2x;', 'Resolution Scale: the choice "1.5x" is missing'),
                ('docs/player-guide.md', '**4:3**, 16:9', '4:3, **16:9**', r'Aspect Ratio: the default is "4:3 \(Original\)", the bold choice is "16:9"'),
                ('docs/player-guide.md', '| W, arrow keys |', '| arrow keys |', r'no row for the key W \(Throttle\)'),
                ('docs/player-guide.md', '| Right trigger (R2) |', '| Left trigger (L2) |', r'no row for R \(Throttle\)'),
                ('docs/player-guide.md', '| `game/` |', '| `data/` |', 'does not name ~/Library/Application Support/Some Game/game'),
                ('README.md', '2.5 GB of free', '2 GB of free', 'free disk space of Some Game: 2.5 GB'),
                ('README.md', '| Tweaks |', '| Extras |', 'the menu has the sections'),
                ('README.md', 'Open the installer in', 'Open **Some Game Installer** in', 'write "the installer"'),
                ('installer/installer.json', '0.0.1', '0.0.2', 'installer.json says version 0.0.2'),
                ('games/sg/menu.json', '0.0.1', '0.0.0', 'menu.json is of version 0.0.0')):
            with self.subTest(says):
                shutil.rmtree(self.port)
                finished_port(self.port)
                self.edit(path, old, new)
                self.fails(says)

    def test_the_website(self):
        site = os.path.join(self.port, 'site')
        for old, new, says in (('', '', ''), ('Some Game', 'Another', 'does not have the title "Another"'), ('2.5 GB', '2 GB', 'the installer needs 2.5 GB'),
                               ('a1' * 20, 'c3' * 20, 'the checksum c3c3'), ("port: 'sg'", "port: 'other'", '0 pages for 1 games')):
            with self.subTest(says):
                write(site, 'games/_ports.ts', "{ id: 'sg', repo: 'some-game' }")
                write(site, 'games/some-game.ts', SITE_PAGE.replace(old, new) if old else SITE_PAGE)
                write(site, 'src/data/releases.json', '{"some-game": {"version": "0.0.1"}}')
                rc, out = self.check('--site', site)
                self.assertEqual(rc, 1 if says else 0, out)
                self.assertIn(says, out)

    def test_logs_may_hold_anything(self):
        write(self.port, 'docs/PORTING-sg.md', "TODO(port) p99 play test, the movie's owner, trademarks of their owners\n")
        rc, out = self.check('--release')
        self.assertEqual(rc, 0, out)

    def test_facts_not_who_did_what(self):
        for text in ("The owner's play test", 'Owner play test 5', 'an owner recording', 'Fixed (owner, 2026-12-16)',
                     'the owner saw noise', 'ask\nthe owner', "without the owner's OK", 'played by the owner'):
            with self.subTest(text):
                write(self.port, 'docs/PORTING-sg.md', 'One.\n' + text + ' here\n')
                rc, out = self.check()
                self.assertEqual(rc, 1, out)
                self.assertIn('docs/PORTING-sg.md:2: say the fact, not who did it', out)

    def test_warnings(self):
        self.edit('README.md', '## About\n', '## About\n\nAn amazing Hor+ view. Press A / Cross.\nWord ' + 'word ' * 15 + '\n' + 'word ' * 14 + 'word.\n')
        os.remove(os.path.join(self.port, 'docs/screenshots/sg/compare-scale-4x.webp'))
        write(self.port, 'docs/screenshots/sg/shot.webp', 'x')
        write(self.port, 'docs/screenshots/sg/compare-view-wide.webp', 'x' * 600 * 1024)
        rc, out = self.check()
        self.assertEqual(rc, 0, out)
        for why in ('amazing', 'A / Cross', r'Hor\+', '31 words', 'compare-scale', 'shot.webp', 'wide.webp: 600 KB'):
            self.assertRegex(out, r'(warning|picture): .*' + why)
        self.assertNotRegex(out, 'wide.webp: the name')
        self.assertRegex(out, r'README \d+ words')

    def test_code_is_not_prose(self):
        self.edit('README.md', 'cd Some Game', 'cd Some Game   # [x](gone.md) ' + 'word ' * 1300)
        rc, out = self.check()
        self.assertEqual(rc, 0, out)


if __name__ == '__main__':
    unittest.main()
