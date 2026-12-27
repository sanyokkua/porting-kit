#!/usr/bin/python3
# SPDX-License-Identifier: MIT
# Copyright (c) 2026 sanyokkua and contributors
"""Do a port's docs follow the kit's docs/documentation-standard.md?   /usr/bin/python3 -IB tools/docs_check.py [--release] <port>

error: breaks the standard. leftover: not filled in yet, an error with --release. picture, warning: look at it.
Reads only. The section names come from template/repo/. Exit code 1 when there is an error."""
import glob, os, re, sys

TEMPLATE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'template', 'repo')
FILES = ['README.md', 'AGENTS.md', 'CLAUDE.md', 'CHANGELOG.md', 'VERSION', 'LICENSE', 'NOTICE', 'THIRD_PARTY_NOTICES.md',
         'docs/README.md', 'docs/player-guide.md', 'docs/troubleshooting.md', 'docs/architecture.md', 'docs/development.md',
         'docs/dmg/read-me-first.txt']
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
BUTTONS = r'\b(?:A|B|X|Y|L[TB12]|R[TB12]|Back|Start) / (?:Cross|Circle|Square|Triangle|L[12]|R[12]|Share|Options)\b'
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
    def __init__(self, port, release):
        self.port, self.release, self.found = port, release, []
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
        self.readme()
        self.picture_order()
        self.credits()
        self.agents()
        self.changelog()
        self.index()
        self.pictures()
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


def main(args):
    release = '--release' in args
    args = [a for a in args if a != '--release']
    if len(args) != 1 or args[0].startswith('-') or not os.path.isdir(args[0]):
        sys.exit(__doc__)
    check = Check(os.path.abspath(args[0]), release)
    found = check.run()
    for kind, message in sorted(found, key=lambda f: ['error', 'leftover', 'picture', 'warning'].index(f[0])):
        print('%s: %s' % ('error' if release and kind == 'leftover' else kind, message))
    bad = sum(kind == 'error' or release and kind == 'leftover' for kind, _ in found)
    print('docs_check: %d errors, %d other notes, README %d words' % (bad, len(found) - bad, count(check.text.get('README.md', ''))))
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main(sys.argv[1:])
