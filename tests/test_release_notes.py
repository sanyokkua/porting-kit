#!/usr/bin/python3
# SPDX-License-Identifier: MIT
# Copyright (c) 2026 sanyokkua and contributors
"""tools/release_notes.py: the release page made from a port's own files.   /usr/bin/python3 -IB tests/test_release_notes.py"""
import hashlib, os, shutil, subprocess, tempfile, unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'https://github.com/someone/some-port'
README = f'''# Some Game for Mac

## Install

**You need:**

- a Mac with Apple Silicon and macOS 15 or newer;
- your own disc image (ISO) of the **USA** Xbox version. Other versions do not work;
- 2 GB of free disk space;

| Game | Version |
|---|---|
| One | USA |

**Steps:**

1. Download [`Some-Game.dmg`]({URL}/releases/latest/download/Some-Game.dmg), always the newest version.
- not a need
'''
CHANGELOG = '''# Changelog

## Unreleased

## 0.2.0 (2026-12-27)

This update fixes the sound.

### Sound

- Fixed: the engine was silent
  after a crash.

### Good to know

- The first start takes longer.

## 0.1.0 (2026-12-01)

### Game

- Old text.
'''


class ReleaseNotes(unittest.TestCase):
    def setUp(self):
        self.port = os.path.realpath(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.port)
        self.write('README.md', README)
        self.write('VERSION', '0.2.0\n')
        self.write('CHANGELOG.md', CHANGELOG)
        self.write('games/one/game.json', '{}')
        self.dmg = self.write('Some-Game-0.2.0.dmg', 'x')

    def write(self, path, text):
        path = os.path.join(self.port, path)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, 'w', encoding='utf-8') as f:
            f.write(text)
        return path

    def notes(self, *args):
        return subprocess.run(['/usr/bin/python3', '-IB', os.path.join(ROOT, 'tools/release_notes.py'), self.port, *args],
                              capture_output=True, text=True)

    def test_an_update(self):
        r = self.notes(self.dmg)
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertIn('Some Game for Mac 0.2.0', r.stderr)                         # the title goes in GitHub's own field
        self.assertTrue(r.stdout.startswith('This update fixes the sound.\n\n## Changes\n\n### Sound\n'), r.stdout)
        self.assertIn('- Fixed: the engine was silent\n  after a crash.', r.stdout)
        self.assertIn('choose **Rebuild with 0.2.0**. It does not ask for the disc again.', r.stdout)
        self.assertIn('- 2 GB of free disk space\n', r.stdout)
        self.assertNotIn('not a need', r.stdout)
        self.assertIn('- The first start takes longer.', r.stdout.split('## Install or update')[1])
        self.assertIn(f'| [Some-Game.dmg]({URL}/releases/download/v0.2.0/Some-Game.dmg) | `{hashlib.sha256(b"x").hexdigest()}` |', r.stdout)
        self.assertIn(f'{URL}/compare/v0.1.0...v0.2.0', r.stdout)
        self.assertNotIn('Old text', r.stdout)

    def test_a_first_release(self):
        self.write('CHANGELOG.md', CHANGELOG.split('## 0.1.0')[0])
        out = self.notes(self.dmg).stdout
        self.assertIn('## What is in this version\n', out)
        self.assertIn('## Install\n\nFollow the [steps in the README]', out)
        for text in ('## Changes', 'Rebuild', '/compare/'):
            self.assertNotIn(text, out)

    def test_several_games(self):
        self.write('games/two/game.json', '{}')
        self.write('README.md', README.replace('USA** Xbox version', 'USA** Xbox version shown in the table'))
        out = self.notes(self.dmg).stdout
        self.assertIn('**Rebuild with 0.2.0** for each game.', out)
        self.assertIn('version shown in the README', out)                          # the page has no such table

    def test_another_way_to_update(self):
        self.write('CHANGELOG.md', CHANGELOG.replace('### Good to know', '### Before you update\n\n- Old saves do not load.\n\n'
                                                     '### How to update\n\n- Drop your disc image on the window.\n\n### Good to know'))
        install = self.notes(self.dmg).stdout.split('## Install or update')[1]
        self.assertNotIn('Rebuild', install)
        self.assertLess(install.index('Old saves do not load.'), install.index('Drop your disc image'))

    def test_without_the_file_the_checksum_is_open(self):
        self.assertIn('TODO', self.notes().stdout)

    def test_refused(self):
        self.write('VERSION', '0.3.0\n')
        r = self.notes(self.dmg)
        self.assertNotEqual(r.returncode, 0)
        self.assertIn('0.3.0', r.stderr)


if __name__ == '__main__':
    unittest.main()
