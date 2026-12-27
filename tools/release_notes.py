#!/usr/bin/python3
# SPDX-License-Identifier: MIT
# Copyright (c) 2026 sanyokkua and contributors
"""Print the text of a port's GitHub release page.   /usr/bin/python3 -IB tools/release_notes.py <port> [<its .dmg>] > notes.md

The newest version in CHANGELOG.md gives the changes, README.md gives what the player needs, the .dmg gives the SHA-256 (without it: TODO).
The page's title goes to the error output. Reads only. The rules: docs/release-and-installer.md, section 10; the check: docs_check.py."""
import glob, hashlib, importlib.util, os, re, sys

spec = importlib.util.spec_from_file_location('docs_check', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'docs_check.py'))
docs_check = importlib.util.module_from_spec(spec)
spec.loader.exec_module(docs_check)


def page(port, dmg):
    """(title, text) of the release page."""
    readme, version = docs_check.read(os.path.join(port, 'README.md')), docs_check.read(os.path.join(port, 'VERSION')).strip()
    newest, before, summary, parts = docs_check.newest_changes(docs_check.read(os.path.join(port, 'CHANGELOG.md')))
    if newest != version:
        sys.exit('release_notes: the newest version in CHANGELOG.md is %s, VERSION says %s' % (newest or 'missing', version))
    link = re.search(r'\((https://github\.com/[^/\s)]+/[^/\s)]+)/releases/latest/download/([^)\s]+\.dmg)\)', readme)
    title, needs = re.search(r'^# (.+)', readme, re.M), re.search(r'^\*\*You need:\*\*\n(.*?)^\*\*Steps:', readme, re.M | re.S)
    if not (link and title and needs):
        sys.exit('release_notes: README.md has no title, no "**You need:**" or no link to releases/latest/download/<Name>.dmg')
    url, name = link.groups()
    needs = [re.sub(r'[;.]$', '', line).replace('shown in the table', 'shown in the README') for line in re.findall(r'^- .+', needs.group(1), re.M)]
    notes, several = dict(parts), len(glob.glob(os.path.join(glob.escape(port), 'games/*/game.json'))) > 1
    checksum = 'TODO'
    if dmg:
        with open(dmg, 'rb') as f:
            checksum = hashlib.sha256(f.read()).hexdigest()

    out = [summary, '## Changes' if before else '## What is in this version']
    out += ['### %s\n\n%s' % part for part in parts if part[0] not in docs_check.UPDATE_PARTS]
    out.append('## Install or update' if before else '## Install')
    if 'Before you update' in notes:
        out += ['**Before you update:**', notes['Before you update']]
    if 'How to update' in notes:
        out += ['**Update:**', notes['How to update']]
    elif before:
        out.append('**Update:** download the new installer, open it and choose **Rebuild with %s**%s. It does not ask for the disc again. '
                   'Your saves and settings stay.' % (version, ' for each game' if several else ''))
    out += ['%s the [steps in the README](%s#install). You need:' % ('**First installation:** follow' if before else 'Follow', url), '\n'.join(needs),
            'macOS blocks the installer the first time. [How to open it](%s/blob/v%s/docs/troubleshooting.md#macos-blocks-the-installer).' % (url, version)]
    if 'Good to know' in notes:
        out += ['**Good to know:**', notes['Good to know']]
    out += ['## Download', '| File | SHA-256 |\n|---|---|\n| [%s](%s/releases/download/v%s/%s) | `%s` |' % (name, url, version, name, checksum)]
    links = ['[Known issues](%s#known-issues)' % url, '[Player guide](%s/blob/v%s/docs/player-guide.md)' % (url, version)]
    if before:
        links.append('[All changes in the code](%s/compare/v%s...v%s)' % (url, before, version))
    out += [' · '.join(links), 'No game code or data is included.']
    return '%s %s' % (title.group(1).strip(), version), '\n\n'.join(out)


def main(args):
    if len(args) not in (1, 2) or args[0].startswith('-') or not os.path.isdir(args[0]):
        sys.exit(__doc__)
    title, text = page(args[0], args[1] if args[1:] else '')
    print('Title: ' + title, file=sys.stderr)
    print(text)


if __name__ == '__main__':
    main(sys.argv[1:])
