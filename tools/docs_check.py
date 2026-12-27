#!/usr/bin/python3
# SPDX-License-Identifier: MIT
# Copyright (c) 2026 sanyokkua and contributors
"""Do a port's docs follow the kit's docs/documentation-standard.md, and do they say what the port really has?
  /usr/bin/python3 -IB tools/docs_check.py [--release] [--site <the kit's web-site folder>] <port>

error: breaks the standard. leftover: not filled in yet, an error with --release. picture, warning: look at it.
Reads only. The section names come from template/repo/. Exit code 1 when there is an error."""
import glob, json, os, re, subprocess, sys

TEMPLATE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'template', 'repo')
FILES = ['README.md', 'AGENTS.md', 'CLAUDE.md', 'CHANGELOG.md', 'VERSION', 'LICENSE', 'NOTICE', 'THIRD_PARTY_NOTICES.md',
         'docs/README.md', 'docs/player-guide.md', 'docs/troubleshooting.md', 'docs/architecture.md', 'docs/development.md']
SHARED_MENU = 'games/menu.json'                       # one menu for every game of the repository, else games/<id>/menu.json
GAME_FILES = ['docs/games/%s.md', 'docs/PORTING-%s.md', 'docs/settings-audit-%s.md']
PLAYER_PAGES = ['README.md', 'docs/player-guide.md', 'docs/troubleshooting.md']
WORDS, WORDS_PER_GAME, SENTENCE, AGENTS_LINES, PICTURE_KB = 1300, 150, 30, 200, 500
FIXED = {'README.md': ['This is an unofficial fan project, made in free time.', 'It is not an emulator.',
                       'The project is worked on when there is free time', '**Open Anyway**',
                       'contain no game code and no game files',
                       'To update, download the new installer, open it and choose **Rebuild**.',
                       'choose **Remove**. Your saves are kept unless you choose to delete them.',
                       'docs/screenshots/macos/2-open-anyway.webp'],
         'AGENTS.md': ['github.com/sanyokkua/porting-kit', '**The porting kit has what you learned:**', '**Cleaned up:**']}
LEFTOVER = r'TODO|TBD|@[A-Z]+(?:_[A-Z]+)*@|(?i:once a release exists|not released yet|to be measured)'
AVOID = (r'\b(?i:amazing|stunning|seamless(?:ly)?|breathtaking|blazing|ultimate|definitive|best way to play|play[- ]?test(?:s|ed)?|the owner|'
         r'headless|bit-identical|determinis\w+|runtime|lifter|guest)\b|\bHor\+|\bp(?:50|95|99)\b|\bPORTING \d')
OWNER = (r"(?i)\bowner(?:'s)?\s+(?:play|test|decision|decid|choice|choos|chose|call\b|request|report|record|session|sav(?:e|ed)\b|setting|race|OK\b|approv|"
         r"rule|want|saw|said|heard|felt|found|confirm|accept|asked|listen)|\b(?:ask|tell|by|for)\s+the\s+owner\b|\(owner[,)]")
TOPICS = ['macos', 'apple-silicon', 'static-recompilation', 'recompilation', 'game-port']
PLATFORM_TOPICS = {'xbox', 'xbox-360', 'ps1', 'ps2', 'windows'}
PICTURE_ORDER = ['menu', 'gameplay', 'settings', 'macos', 'compare-scale', 'compare-picture']      # then the rest
OPTIONAL = {'docs/player-guide.md': ['More pictures']}
CREDITS = 'Full list with license texts: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).'
IDEA_ONLY = r'(?i)\bnothing (?:of \S+ )?(?:is )?copied\b|\bideas?,? (?:only|no code)\b|\bideas? (?:behind|from)\b|\bfor (?:the )?ideas?\b'
KEYS = {'return': 'return|enter', 'escape': 'esc|escape', 'up': 'up|arrows|arrow keys', 'down': 'down|arrows|arrow keys', 'left': 'left|arrows|arrow keys',
        'right': 'right|arrows|arrow keys'}                 # a key's name in the menu: how a document may write it
PADS = {'L': 'left trigger', 'R': 'right trigger', 'LT': 'left trigger', 'RT': 'right trigger', 'Black': 'RB', 'White': 'LB', 'Select': 'Back',
        'Left stick X': 'left stick', 'Left stick Y': 'left stick', 'Right stick X': 'right stick', 'Right stick Y': 'right stick',
        'Up': 'D-pad', 'Down': 'D-pad', 'Left': 'D-pad', 'Right': 'D-pad'}
DISPLAY = 'best for your display'                           # a default that depends on the screen
BUTTONS = r'\b(?:A|B|X|Y|L[TB12]|R[TB12]|Back|Start) / (?:Cross|Circle|Square|Triangle|L[12]|R[12]|Share|Options)\b'
AREAS = ['Game', 'Graphics', 'Sound', 'Controls', 'Performance', 'Settings', 'Saves', 'Installer', 'Technical']      # release notes, in this order
ALL_GAMES, UPDATE_PARTS = 'All games', ['Before you update', 'How to update', 'Good to know']
CHANGE = r'(New|Improved|Changed|Fixed|Removed): '
GONE = r'LeoDeadware|NFSU2Deadware'                      # a project whose code no port holds any more
PROTECTION = r'(?i)\b(?:no[- ]?cd|safedisc|securom|copy[- ]protect\w+|crack(?:s|ed)?)\b'
EXAMPLE = 'The picture is an example: your installer has another name.'        # as the DMG's read-me
PICTURE = r'(logo|\d\d-(gameplay|menu|settings|installer)-[a-z0-9-]+|compare-scale-[0-9.]+x|compare-(?!scale-)[a-z0-9-]+)\.(webp|jpg|png)'


def read(path):
    with open(path, encoding='utf-8') as f:
        return f.read()


def blank_code(text):
    """The text without fenced code; the lines stay, so line numbers do too."""
    return re.sub(r'^```.*?^```', lambda m: '\n' * m.group(0).count('\n'), text, flags=re.S | re.M)


def headings(text, level='##'):
    return re.findall('^%s (.+?) *$' % level, blank_code(text), re.M)


def section(text, heading):
    m = re.search(r'^## %s *\n(.*?)(?=^## |\Z)' % re.escape(heading), text, re.S | re.M)
    return m.group(1) if m else ''


def newest_changes(changelog):
    """The newest version's part of CHANGELOG.md: version, the version before it ('' in a first release), summary, [(heading, text)]."""
    versions = [h for h in headings(changelog) if re.match(r'\d', h)]
    if not versions:
        return '', '', '', []
    summary, *parts = re.split(r'^### (.+?) *\n', section(changelog, versions[0]), flags=re.M)
    return versions[0].split()[0], versions[1].split()[0] if versions[1:] else '', summary.strip(), \
        [(h, text.strip()) for h, text in zip(parts[::2], parts[1::2])]


def tables(text):
    """Each table of a text: a list of rows, a row a list of cells; the first row is the head."""
    for block in re.findall(r'(?:^\|.*\n?)+', blank_code(text), re.M):
        yield [[c.strip() for c in line.strip().strip('|').split('|')] for line in block.strip().split('\n') if not re.fullmatch(r'[|\s:-]+', line)]


def plain(name):
    """A choice without what a document may leave out: bold, "(Original)" and the like, a leading +."""
    return re.sub(r' *\(.*?\)|^\+', '', name.replace('**', '')).strip().lower()


def anchors(text):
    return {re.sub(r'[^\w\- ]', '', h.lower()).replace(' ', '-') for h in headings(text, '#+')}


def links(text):
    """(line number, text, target, is a picture) of each link outside code."""
    text = re.sub(r'`[^`\n]*`', lambda m: 'c' * len(m.group(0)), blank_code(text))
    for n, line in enumerate(text.split('\n'), 1):
        for m in re.finditer(r'(!?)\[((?:[^\[\]]|!\[[^\]]*\]\([^)]*\))*)\]\(([^)\s]+)\)', line):
            yield n, m.group(2), m.group(3), bool(m.group(1))
        for m in re.finditer(r'<img\b[^>]*>', line):
            src, alt = re.search('src="([^"]*)"', m.group(0)), re.search('alt="([^"]*)"', m.group(0))
            yield n, alt.group(1) if alt else '', src.group(1) if src else '', True


def prose(text):
    """What a reader sees: no code, link targets, tags or comments."""
    text = re.sub(r'<!--.*?-->|<[^>\n]+>', '', blank_code(text), flags=re.S)
    return re.sub(r'!?\[([^\]]*)\]\([^)]*\)', r'\1', text)


def count(text):
    return len(prose(text).replace('|', ' ').split())


class Check:
    def __init__(self, port, release, site=''):
        self.port, self.release, self.site, self.found = port, release, site, []
        self.games = sorted(os.path.basename(os.path.dirname(p)) for p in glob.glob(os.path.join(glob.escape(port), 'games/*/game.json'))) or \
            sorted(os.path.basename(p)[:-3] for p in glob.glob(os.path.join(glob.escape(port), 'docs/games/*.md')))
        self.text = {}

    def say(self, kind, message):
        self.found.append((kind, message))

    def path(self, name):
        return os.path.join(self.port, name)

    def run(self):
        if not self.games:
            self.say('error', 'no game: neither games/<id>/game.json nor docs/games/<id>.md')
        for name in FILES + [p % g for g in self.games for p in GAME_FILES]:
            if os.path.isfile(self.path(name)):
                self.text[name] = read(self.path(name))
            else:
                self.say('error', name + ' is missing')
        for name in list(self.text):
            self.sections(name)
            self.fixed(name)
            if not name.startswith(('docs/PORTING-', 'docs/settings-audit-')):
                self.leftovers(name)
                if name.endswith('.md'):
                    self.links(name)
        for name in PLAYER_PAGES:
            self.wording(name)
        self.who_did_it()
        self.gone()
        self.readme()
        self.picture_order()
        self.credits()
        self.agents()
        self.changelog()
        self.index()
        self.pictures()
        self.installer()
        self.menu()
        if self.site:
            self.web_site()
        return self.found

    def sections(self, name):
        source = re.sub(r'games/[^/]+\.md$', 'games/@GAME_ID@.md', name)
        if name.startswith(('docs/PORTING-', 'docs/settings-audit-')) or not name.endswith('.md') or \
                name in ('CHANGELOG.md', 'THIRD_PARTY_NOTICES.md', 'CLAUDE.md'):
            return
        want, have = headings(read(os.path.join(TEMPLATE, source))), headings(self.text[name])
        if name == 'README.md':
            if want != have:
                self.say('error', 'README.md: the sections must be exactly: %s. They are: %s' % (', '.join(want), ', '.join(have) or 'none'))
            return
        missing = [h for h in want if h not in have]
        extra = [h for h in have if h not in want + OPTIONAL.get(name, [])]
        if len(set(have)) < len(have):
            self.say('error', '%s: a section stands there twice' % name)
        if missing:
            self.say('error', '%s: missing sections: %s' % (name, ', '.join(missing)))
        if extra:
            self.say('error', '%s: sections that are not in the template: %s' % (name, ', '.join(extra)))
        if not missing and [h for h in have if h in want] != want:
            self.say('error', '%s: the sections must stand in this order: %s' % (name, ', '.join(want)))

    def fixed(self, name):
        text = re.sub(r'\s+', ' ', self.text[name])
        for sentence in FIXED.get(name, []):
            if sentence not in text:
                self.say('error', '%s: the fixed text "%s" is missing' % (name, sentence))

    def leftovers(self, name):
        for n, line in enumerate(self.text[name].split('\n'), 1):
            m = re.search(LEFTOVER, line)
            if m:
                self.say('leftover', '%s:%d: %s' % (name, n, line.strip()[:110]))

    def links(self, name):
        for n, label, target, picture in links(self.text[name]):
            where = '%s:%d: ' % (name, n)
            if picture and not label.strip():
                self.say('error', where + 'a picture with no description: ' + target)
            if re.match(r'[a-z]+:', target):
                continue
            file, _, anchor = target.partition('#')
            full = os.path.normpath(os.path.join(self.port, os.path.dirname(name), file)) if file else self.path(name)
            if not os.path.exists(full):
                self.say('leftover' if picture else 'error', where + 'there is no ' + target)
            elif anchor and full.endswith('.md') and anchor not in anchors(read(full)):
                self.say('error', where + 'there is no heading for ' + target)

    def who_did_it(self):
        """Every document states facts, not who tested or decided."""
        for path in sorted(glob.glob(os.path.join(glob.escape(self.port), '*.md')) +
                           glob.glob(os.path.join(glob.escape(self.port), 'docs/**/*.md'), recursive=True)):
            text = read(path)
            for m in re.finditer(OWNER, text):
                self.say('error', '%s:%d: say the fact, not who did it: %s' % (os.path.relpath(path, self.port), text.count('\n', 0, m.start()) + 1,
                                                                              ' '.join(m.group(0).split())))

    def gone(self):
        """What must not be in a release: a credit whose code is gone, in any file but the changelog; the old text at the macOS picture."""
        for path in self.files():
            with open(path, 'rb') as f:
                text = f.read().decode('utf-8', 'replace')
            name = os.path.relpath(path, self.port)
            wrong = [] if name == 'CHANGELOG.md' else [(GONE, 'the credit goes, and the code it is for')]
            if name.endswith('.md') and name != 'CHANGELOG.md':
                wrong.append((r'(?i)\bshows?\s+(?:an\s+older\s+installer|the\s+installer\s+of\s+another\s+game)', 'write "%s"' % EXAMPLE))
            for pattern, message in wrong:
                for m in re.finditer(pattern, text):
                    self.say('leftover', '%s:%d: %s: %s' % (name, text.count('\n', 0, m.start()) + 1, ' '.join(m.group(0).split()), message))

    def files(self):
        """The files git knows; without git every file."""
        git = subprocess.run(['git', '-C', self.port, 'ls-files', '-z', '--cached', '--others', '--exclude-standard'], stdout=subprocess.PIPE,
                             stderr=subprocess.DEVNULL) if os.path.exists(self.path('.git')) else None
        names = git.stdout.decode().split('\0') if git and git.returncode == 0 else \
            [os.path.relpath(p, self.port) for p in glob.glob(os.path.join(glob.escape(self.port), '**/*'), recursive=True)]
        return sorted({self.path(n) for n in names if n and os.path.isfile(self.path(n))})

    def wording(self, name):
        for n, line in enumerate(prose(self.text.get(name, '')).split('\n'), 1):
            for m in re.finditer(AVOID, line):
                if m.group(0) == 'Hor+' and line.startswith('|'):      # a choice's own name in a table
                    continue
                self.say('warning', '%s:%d: a word to avoid: %s' % (name, n, m.group(0)))
            for m in re.finditer(BUTTONS, line):
                self.say('warning', '%s:%d: write a button as "A (Cross)", not "%s"' % (name, n, m.group(0)))

        text = re.sub(r'\n(?=[^\s|>#-])(?!\d+\. )', ' ', re.sub(r'^\|.*', '', prose(self.text.get(name, '')), flags=re.M))   # wrapped lines
        for sentence in re.split(r'(?<=[.!?:;])\s|\n', text):
            if len(sentence.split()) > SENTENCE:
                self.say('warning', '%s: a sentence of %d words: %s...' % (name, len(sentence.split()), sentence.strip()[:60]))

    def readme(self):
        text = self.text.get('README.md')
        if text is None:
            return
        words, most = count(text), WORDS + WORDS_PER_GAME * max(0, len(self.games) - 1)
        if words > most:
            self.say('error', 'README.md: %d words, at most %d: move details to docs/' % (words, most))
        version = self.text.get('VERSION', '').strip()
        if version and not re.search(r'(?<![\d.])%s(?!\.?\d)' % re.escape(version), text.split('\n## ')[0]):
            self.say('error', 'README.md: the top does not name version %s (VERSION)' % version)
        shown = [target for _, _, target, picture in links(text.split('\n## ')[0]) if picture]
        for g in self.games:
            if not any(re.search(r'(?:^|/)screenshots/%s/logo\.\w+$' % re.escape(g), target) for target in shown):
                self.say('leftover', 'README.md: no logo of %s at the top (docs/screenshots/%s/logo)' % (g, g))

    def picture_order(self):
        shown = []
        for _, _, target, picture in links(section(self.text.get('README.md', ''), 'Screenshots')):
            m = re.match(r'docs/screenshots/([^/]+)/(.*)', os.path.normpath(target))
            if picture and m:
                kind = 'macos' if m.group(1) == 'macos' else re.sub(r'^\d\d-', '', m.group(2))
                rank = next((i for i, k in enumerate(PICTURE_ORDER) if kind.startswith(k)), len(PICTURE_ORDER))
                scale = re.match(r'compare-scale-([\d.]+)x', kind)
                shown.append((m.group(1), (rank, float(scale.group(1)) if scale else 0)))
        for game in {g for g, _ in shown} - {'macos'}:
            ranks = [rank for g, rank in shown if g in (game, 'macos')]
            if ranks != sorted(ranks):
                self.say('error', 'README.md: the pictures of %s must stand in this order: %s, the rest' % (game, ', '.join(PICTURE_ORDER)))

    def credits(self):
        """A credit is for something that is in the repository or the installer, and says where."""
        notices = self.text.get('THIRD_PARTY_NOTICES.md', '')
        table = section(self.text.get('README.md', ''), 'Credits')
        for line in table.split('\n'):
            if line.strip() and not line.startswith('|') and line.strip() != CREDITS:
                self.say('error', 'README.md: Credits holds one table and the fixed sentence, not: ' + line.strip()[:80])
        if 'README.md' in self.text and not table.startswith('\n|'):
            self.say('error', 'README.md: Credits must begin with its table')
        for name, text in (('README.md', table), ('NOTICE', self.text.get('NOTICE', ''))):
            for url in sorted(set(re.findall(r'https://[^\s)>,;]+[^\s)>,;.]', text))):
                if 'github.com/sanyokkua/' not in url and url not in notices:
                    self.say('error', '%s: %s has no row in THIRD_PARTY_NOTICES.md' % (name, url))
        for name, text in (('README.md', table), ('NOTICE', self.text.get('NOTICE', '')), ('THIRD_PARTY_NOTICES.md', notices)):
            for m in re.finditer(IDEA_ONLY, re.sub(r'\s+', ' ', text)):
                self.say('error', '%s: a credit without code: "%s"' % (name, m.group(0)))
        where, rows = None, 0
        for line in notices.split('\n'):
            cells = [c.strip() for c in line.strip().strip('|').split('|')]
            if not line.startswith('|'):
                where = None
            elif 'Where' in cells:
                where = cells.index('Where')
            elif where is not None and not re.fullmatch(r'[|\s:-]+', line):
                rows += 1
                places = re.findall('`([^`]+)`', cells[where] if where < len(cells) else '')
                if 'TODO' not in line and not any(os.path.exists(self.path(p)) for p in places):
                    self.say('error', 'THIRD_PARTY_NOTICES.md: %s: no place in this repository' % cells[0][:60])
        if notices and not rows:
            self.say('error', 'THIRD_PARTY_NOTICES.md: no table with a column "Where"')
        listed = notices + self.text.get('NOTICE', '')
        if os.path.isfile(self.path('LICENSES/README.md')):
            listed += read(self.path('LICENSES/README.md'))
        have = {os.path.basename(p) for p in glob.glob(os.path.join(glob.escape(self.port), 'LICENSES/*.txt'))}
        for name in sorted(have - set(re.findall(r'[\w.+-]+\.txt', listed))):
            self.say('error', 'LICENSES/%s: no notice names it' % name)
        for name in sorted(set(re.findall(r'LICENSES/([\w.+-]+\.txt)', listed)) - have):
            self.say('error', 'LICENSES/%s is named in a notice and missing' % name)
        licence = 'MIT license' if self.text.get('LICENSE', '').lstrip().startswith('MIT') else 'GPL-3.0-or-later'
        if 'README.md' in self.text and 'LICENSE' in self.text and '[%s](LICENSE)' % licence not in self.text['README.md']:
            self.say('error', 'README.md: License must name what LICENSE holds: [%s](LICENSE)' % licence)

    def agents(self):
        if self.text.get('CLAUDE.md', '@AGENTS.md').strip() != '@AGENTS.md':
            self.say('error', 'CLAUDE.md must hold one line: @AGENTS.md')
        text = self.text.get('AGENTS.md')
        if text is None:
            return
        if text.count('\n') > AGENTS_LINES:
            self.say('error', 'AGENTS.md: %d lines, at most %d lines' % (text.count('\n'), AGENTS_LINES))
        row = {k: v for k, v in re.findall(r'^\| GitHub (description|topics) \| (.*) \|$', text, re.M)}
        if not 0 < len(row.get('description', '')) <= 350:
            self.say('error', 'AGENTS.md: the row "GitHub description" is missing or longer than 350 characters')
        topics = re.findall('`([^`]+)`', row.get('topics', ''))
        bad = [t for t in topics if not re.fullmatch('[a-z0-9][a-z0-9-]{0,49}', t)]
        missing = [t for t in TOPICS if t not in topics]
        if bad or missing or len(topics) > 20:
            self.say('error', 'AGENTS.md: GitHub topics: %d (at most 20); missing: %s; not allowed: %s' %
                     (len(topics), ', '.join(missing) or 'none', ', '.join(bad) or 'none'))
        if not PLATFORM_TOPICS & set(topics):
            self.say('leftover' if 'TODO' in row.get('topics', '') else 'error',
                     'AGENTS.md: GitHub topics: no original platform (%s)' % ', '.join(sorted(PLATFORM_TOPICS)))

    def changelog(self):
        text = self.text.get('CHANGELOG.md')
        if text is None:
            return
        versions = []
        for h in headings(text):
            m = re.fullmatch(r'(\S+) \(\d{4}-\d\d-\d\d\)(?: .*)?', h)
            if m:
                versions.append(m.group(1))
            elif not h.lower().startswith('unreleased'):
                self.say('error', 'CHANGELOG.md: "## %s" is not "## <version> (<date>)"' % h)
        version = self.text.get('VERSION', '').strip()
        if version and version not in versions[:1]:
            self.say('error', 'CHANGELOG.md: the newest version is %s, VERSION says %s' % (versions[0] if versions else 'missing', version))

        self.release_notes(text)

    def release_notes(self, text):
        """The newest version follows docs/release-and-installer.md, section 10: tools/release_notes.py makes the release page from it."""
        version, before, summary, parts = newest_changes(text)
        if not version:
            return

        def bad(message):
            self.say('error', 'CHANGELOG.md %s: %s' % (version, message))
        if not summary or re.search(r'^[-*] ', summary, re.M) or len(re.findall(r'[.!?](?=\s|$)', summary)) > 3:
            bad('needs a summary of one to three sentences under the version, then headings with "###"')
        for m in re.finditer(PROTECTION, summary + ''.join(h + t for h, t in parts)):
            bad('nothing about copy protection: ' + m.group(0))
        names, several = [h for h, _ in parts if h not in UPDATE_PARTS], len(self.games) > 1
        if not names:
            bad('no heading with changes')
        if [h for h, _ in parts] != names + [h for h in UPDATE_PARTS if h in dict(parts)]:
            bad('the order at the end is: ' + ', '.join(UPDATE_PARTS))
        if several:
            for h in set(names) & set(AREAS):
                bad('several games: the heading is "%s" or a game, not "%s"' % (ALL_GAMES, h))
            if ALL_GAMES in names[1:]:
                bad('"%s" stands first' % ALL_GAMES)
        else:
            for h in names:
                if h not in AREAS:
                    bad('"%s" is not an area: %s' % (h, ', '.join(AREAS)))
            known = [h for h in names if h in AREAS]
            if known != sorted(set(known), key=AREAS.index):
                bad('the order of the areas is: ' + ', '.join(AREAS))
        for h, body in parts:
            items = re.findall(r'^- (.+)', body, re.M)
            if not items:
                bad('"%s" is empty' % h)
            elif not body.startswith('- ') or re.search(r'^(?!- |  |$)', body, re.M):
                bad('"%s" holds only a list; a wrapped line starts with two spaces' % h)
            if h in UPDATE_PARTS:
                continue
            areas = []
            for item in items:
                area = re.match(r'\*\*(.+?)\.\*\* ', item) if several else None
                if several and (not area or area.group(1) not in AREAS):
                    bad('"%s": a line starts with its area, "**Graphics.** ": %s' % (h, item[:60]))
                    continue
                if several:
                    areas.append(AREAS.index(area.group(1)))
                if before and not re.match(CHANGE, item[area.end():] if area else item):
                    bad('"%s": a line starts with New, Improved, Changed, Fixed or Removed and a colon: %s' % (h, item[:60]))
            if areas != sorted(areas):
                bad('"%s": the order of the areas is: %s' % (h, ', '.join(AREAS)))

    def index(self):
        if 'docs/README.md' in self.text:
            listed = {os.path.normpath(target.split('#')[0]) for _, _, target, _ in links(self.text['docs/README.md']) if ':' not in target}
            for top, dirs, files in os.walk(self.path('docs')):
                dirs[:] = [d for d in dirs if d not in ('screenshots', 'dmg', 'upstream-patches')]
                for f in sorted(files):
                    p = os.path.relpath(os.path.join(top, f), self.path('docs'))
                    if f.endswith('.md') and p != 'README.md' and p not in listed and os.path.dirname(p) not in listed - {'.'}:
                        self.say('error', 'docs/README.md: docs/%s is not listed' % p)
        for g in self.games:
            notes = self.text.get('docs/games/%s.md' % g, '')
            if notes and not re.search(r'\b([0-9a-fA-F]{40}|[0-9a-fA-F]{64})\b', notes):
                self.say('leftover', 'docs/games/%s.md: no SHA-1 or SHA-256 of a supported program' % g)

    def pictures(self):
        used = {os.path.normpath(os.path.join(os.path.dirname(name), target)) for name in self.text if name.endswith('.md')
                for _, _, target, picture in links(self.text[name]) if picture}
        every = []
        for g in self.games:
            have = sorted(os.path.basename(p) for p in glob.glob(os.path.join(glob.escape(self.path('docs/screenshots')), g, '*'))
                          if not p.endswith('.json'))
            every += have
            for what, pattern in (('a logo', 'logo'), ('gameplay', r'\d\d-gameplay-'), ('a menu', r'\d\d-menu-'), ('the settings menu', r'\d\d-settings-')):
                if not any(re.match(pattern, p) for p in have):
                    self.say('picture', 'docs/screenshots/%s/: no picture of %s' % (g, what))
            for p in have:
                size = os.path.getsize(self.path('docs/screenshots/%s/%s' % (g, p)))
                if size > PICTURE_KB * 1024:
                    self.say('warning', 'docs/screenshots/%s/%s: %d KB, at most %d' % (g, p, size // 1024, PICTURE_KB))
                if not re.fullmatch(PICTURE, p):
                    self.say('warning', 'docs/screenshots/%s/%s: the name does not follow the standard' % (g, p))
                elif 'docs/screenshots/%s/%s' % (g, p) not in used:
                    self.say('warning', 'docs/screenshots/%s/%s is not shown in any document' % (g, p))
        for kind, least in (('compare-scale', 3), ('compare-picture', 2)):       # one game of a repo is enough
            if sum(p.startswith(kind) for p in every) < least:
                self.say('picture', 'fewer than %d pictures named %s-* (fine when the port has no such setting)' % (least, kind))

    def installer(self):
        """The installer's own facts (installer/installer.json) against the README and the player guide."""
        if not os.path.isfile(self.path('installer/installer.json')):
            return self.say('error', 'installer/installer.json is missing')
        self.config = json.loads(read(self.path('installer/installer.json')))
        if not os.path.isfile(self.path('installer/icon.svg')):
            self.say('leftover', 'installer/icon.svg is missing: the installer has no icon')
        elif 'TODO' in read(self.path('installer/icon.svg')):
            self.say('leftover', 'installer/icon.svg is the template\'s: draw one')
        if os.path.exists(self.path('docs/dmg')):
            self.say('error', 'docs/dmg/: remove it, the read-me is made from the README and the player guide (installer/dmg/)')
        if self.config['version'] != self.text.get('VERSION', '').strip():
            self.say('error', 'installer/installer.json says version %s, VERSION says %s' % (self.config['version'], self.text.get('VERSION', '').strip()))
        for name in PLAYER_PAGES:
            if re.search(r'\bInstaller(?:\*\*|\.app)', self.text.get(name, '')):
                self.say('error', name + ': the installer\'s name holds its version now: write "the installer", not its name')
        if self.config.get('platform') == 'Xbox 360' and not re.search(r'^\*\*First start:\*\* \S', section(self.text.get('README.md', ''), 'Install'), re.M):
            self.say('error', 'README.md: Install needs the paragraph "**First start:** ...": when the graphics are prepared, and how long it takes')
        folders = section(self.text.get('docs/player-guide.md', ''), 'Files and folders')
        for game in self.config['games']:
            needed = self.disk(game)
            if needed and not re.search(r'(?<![\d.])%s GB' % re.escape(needed), section(self.text.get('README.md', ''), 'Install')):
                self.say('error', 'README.md: Install must give the free disk space of %s: %s GB (installer/installer.json)' % (game['title'], needed))
            for what, target in sorted(game.get('targets', {}).items()):
                path = target['default'].replace('{title}', game['title'])
                top, last = os.path.split(path)
                if what != 'app' and folders and not (('`%s/`' % last in folders or '`%s`' % last in folders) and
                                                      (top in folders or len(self.config['games']) > 1 and os.path.dirname(top) in folders)):
                    self.say('error', 'docs/player-guide.md: Files and folders does not name %s of %s' % (path, game['title']))

    @staticmethod
    def disk(game):
        return '%g' % (round(game['space_needed_mb'] / 100) / 10) if game.get('space_needed_mb') else ''

    def menu(self):
        """The settings and controls of the program (menu.json, written by the program itself) against the player guide and the README."""
        guide, names = self.text.get('docs/player-guide.md', ''), [SHARED_MENU] if os.path.isfile(self.path(SHARED_MENU)) else ['games/%s/menu.json' % g for g in self.games]
        menus = []
        for name in names:
            if not os.path.isfile(self.path(name)):
                self.say('warning', name + ' is missing: the settings and controls are not compared with the program')
                continue
            menus.append(json.loads(read(self.path(name))))
            if menus[-1]['version'] != self.text.get('VERSION', '').strip():
                self.say('error', '%s is of version %s: run the game with <PREFIX>_OVERLAY_DUMP again' % (name, menus[-1]['version']))
        if len(menus) < len(names):
            return
        rows = {}                                               # (section, setting): its rows, one per game that has it
        for menu in menus:
            for row in menu['settings']:
                rows.setdefault((row['section'], row['name'] if 'choices' in row or 'action' in row else 'About'), []).append(row)
        listed = set()
        for table in tables(section(guide, 'Settings menu')):
            if table[0][:3] == ['Section', 'Setting', 'Choices']:
                for part, cell, choices, *_ in table[1:]:
                    for name in [cell] if (part, cell) in rows else re.split(r', (?![^(]*\))', cell):
                        name = name if (part, name) in rows else re.sub(r' \([^()]*\)$', '', name)
                        if (part, name) in rows:
                            listed.add((part, name))
                            self.choices(name, rows[part, name], choices)
                        else:
                            self.say('error', 'docs/player-guide.md: the menu has no setting "%s" under %s' % (name, part))
        for part, name in rows:
            if (part, name) not in listed:
                self.say('error', 'docs/player-guide.md: the setting "%s" (%s) is missing' % (name, part))
        shown = [t for t in tables(section(self.text.get('README.md', ''), 'Controls and settings')) if t[0][0] == 'Section']
        have, want = {r[0] for t in shown for r in t[1:]}, {part for part, _ in rows}
        if have != want:
            self.say('error', 'README.md: the menu has the sections %s, the table has %s' % (', '.join(sorted(want)), ', '.join(sorted(have)) or 'none'))
        self.controls(menus, section(guide, 'Controls'))

    def choices(self, name, rows, cell):
        """A row's choices as the guide gives them ("Off, **2x**", "0% to **100%**") against the menu's."""
        def bad(message):
            self.say('error', 'docs/player-guide.md: %s: %s' % (name, message))
        real = [r for r in rows if 'choices' in r]
        if not real:
            return
        every = {plain(c) for r in real for c in r['choices']}
        for first, last in re.findall(r'(\S+)(?<!\bup) to (\S+?)(?=[,;.]|\s|$)', cell):
            if not {plain(first), plain(last)} <= every:
                bad('the menu has no "%s to %s"' % (first, last))
        if not re.search(r'(?<!\bup) to ', cell):
            text = ' %s ' % re.sub(r'[*;,]|:(?!\d)', ' , ', cell.lower())
            for choice in sorted({c for r in real for c in r['choices']}):
                if not re.search(r'(?<![\w.%%])%s(?![\w.%%])' % re.escape(plain(choice)), text):
                    bad('the choice "%s" is missing' % choice)
        if DISPLAY not in cell:
            bold = {plain(c) for c in re.findall(r'\*\*(.+?)\*\*', cell)}
            for default in sorted({r['choices'][r['default']] for r in real}):
                if plain(default) not in bold:
                    bad('the default is "%s", the bold choice is "%s"' % (default, ', '.join(sorted(bold)) or 'none'))

    def controls(self, menus, text):
        keys = ' '.join(r[0] for t in tables(text) for r in t[1:]).lower() + ' ' + ' '.join(r[1] for t in tables(text) for r in t[1:] if t[0][1] == 'Keyboard').lower()
        pads = ' '.join(r[0] for t in tables(text) for r in t[1:]).lower()
        for control in {json.dumps(c, sort_keys=True): c for m in menus for c in m['controls']}.values():
            if control['does'].lower() in ('', 'not used'):
                continue
            pad = PADS.get(control['control'], control['control'])
            if not re.search(r'(?<!\w)(?:%s|%s)(?!\w)' % (re.escape(pad.lower()), re.escape(control['control'].lower())), pads):
                self.say('error', 'docs/player-guide.md: Controls: no row for %s (%s)' % (control['control'], control['does']))
            for key in filter(None, (control['keys'] + '|' + control['keys_negative']).split('|')):
                if not re.search(r'(?<!\w)(?:%s)(?!\w)' % KEYS.get(key.lower(), re.escape(key.lower())), keys):
                    self.say('error', 'docs/player-guide.md: Controls: no row for the key %s (%s)' % (key, control['does']))

    def web_site(self):
        """The site's data (web-site/games/<slug>.ts, src/data/releases.json in the kit) against this port."""
        repo = self.config['source'].rstrip('/').split('/')[-1]
        port = re.search(r"id: '([^']+)',\s*repo: '%s'" % re.escape(repo), read(os.path.join(self.site, 'games/_ports.ts')))
        if not port:
            return self.say('error', 'site: games/_ports.ts has no port with the repository ' + repo)
        pages = {}
        for path in sorted(glob.glob(os.path.join(glob.escape(self.site), 'games/[!_]*.ts'))):
            if re.search(r"\bport: '%s'" % re.escape(port.group(1)), read(path)):
                pages[os.path.basename(path)] = read(path)
        if len(pages) != len(self.config['games']):
            self.say('error', 'site: %d pages for %d games' % (len(pages), len(self.config['games'])))
        notes, space = ''.join(self.text.get('docs/games/%s.md' % g, '') for g in self.games).lower(), {self.disk(g) for g in self.config['games']}
        for name, page in pages.items():
            title = re.search(r"\btitle: (['\"])(.+?)\1,", page)
            if title and title.group(2).replace('\u2019', "'") not in self.text.get('README.md', '').replace('\u2019', "'"):
                self.say('error', 'site: %s: README.md does not have the title "%s"' % (name, title.group(2)))
            for value in re.findall(r"value: '([0-9a-f]{40,64})'", page.split('programs:')[-1]):
                if value not in notes:
                    self.say('error', 'site: %s: the game notes do not have the program with the checksum %s' % (name, value))
            disk = re.search(r"\bdisk: '[^']*?([\d.]+) GB", page)
            if not disk or disk.group(1) not in space:
                self.say('error', 'site: %s: the disk space is %s, the installer needs %s GB' % (name, disk.group(0) if disk else 'missing', ' or '.join(sorted(space))))
        release = json.loads(read(os.path.join(self.site, 'src/data/releases.json'))).get(repo, {})
        if release.get('version') != self.config['version']:
            self.say('warning', 'site: src/data/releases.json has version %s: start the site\'s workflow after the release' % release.get('version'))


def main(args):
    release = '--release' in args
    args = [a for a in args if a != '--release']
    site = ''
    if '--site' in args[:-1]:
        at = args.index('--site')
        site = args[at + 1]
        del args[at:at + 2]
    if len(args) != 1 or args[0].startswith('-') or not os.path.isdir(args[0]):
        sys.exit(__doc__)
    check = Check(os.path.abspath(args[0]), release, site)
    found = check.run()
    for kind, message in sorted(found, key=lambda f: ['error', 'leftover', 'picture', 'warning'].index(f[0])):
        print('%s: %s' % ('error' if release and kind == 'leftover' else kind, message))
    bad = sum(kind == 'error' or release and kind == 'leftover' for kind, _ in found)
    print('docs_check: %d errors, %d other notes, README %d words' % (bad, len(found) - bad, count(check.text.get('README.md', ''))))
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main(sys.argv[1:])
