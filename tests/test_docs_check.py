#!/usr/bin/python3
# SPDX-License-Identifier: MIT
# Copyright (c) 2026 sanyokkua and contributors
"""tools/docs_check.py on a finished port made from the templates, then with one fault at a time.   /usr/bin/python3 -IB tests/test_docs_check.py"""
import contextlib, importlib.util, io, os, re, shutil, subprocess, tempfile, unittest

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
    write(port, 'LICENSE', 'MIT License\n')                              # as new_port.sh leaves an Xbox port
    os.remove(os.path.join(port, 'LICENSES/GPL-3.0.txt'))
    for path in PLACES + LICENCES:
        write(port, path, 'x')
    write(port, 'CHANGELOG.md', '# Changelog\n\n## Unreleased\n\n## 0.0.1 (2026-12-25)\n\nFixes:\n- one\n')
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
                               ('docs/dmg/read-me-first.txt', 'You need', 'You need TBD'),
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
