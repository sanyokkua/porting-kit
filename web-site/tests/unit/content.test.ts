// SPDX-License-Identifier: MIT
import { describe, expect, test } from 'vitest';
import { checkContent, checkText, collect } from '../../scripts/content.ts';
import type { GameEntry } from '../../src/data/types.ts';
import { ENTRIES, PORTS } from '../fixtures/games.ts';

/** The fixture with one game changed. */
function changed(change: (entry: GameEntry) => void): Record<string, GameEntry> {
  const entry: GameEntry = structuredClone(ENTRIES['beta-one']);
  change(entry);
  return { ...ENTRIES, 'beta-one': entry };
}

describe('checkContent', () => {
  test('finds nothing wrong with good games', () => {
    expect(checkContent(ENTRIES, PORTS)).toEqual([]);
  });

  test.each<[string, string, (entry: GameEntry) => void]>([
    ['an unknown port', 'game.port', ({ game }) => (game.port = 'other')],
    ['a next game that does not exist', 'game.next', ({ game }) => (game.next = 'other')],
    ['a next game that is the game itself', 'game.next', ({ game }) => (game.next = 'beta-one')],
    ['a year before 1990', 'game.year', ({ game }) => (game.year = 1989)],
    ['a year after 2015', 'game.year', ({ game }) => (game.year = 2016)],
    [
      'a note without words',
      'check.image.note',
      ({ check }) =>
        (check.image = { file: 'a', kind: 'SHA-1', value: 'a'.repeat(40), bytes: 1, note: ' ' }),
    ],
    ['an unknown platform', 'game.platform', ({ game }) => (game.platform = 'Abacus' as never)],
    ['an unknown genre', 'game.genre', ({ game }) => (game.genre = 'Chess' as never)],
    ['an unknown status', 'game.status', ({ game }) => (game.status = 'Done' as never)],
    [
      'an image without a size',
      'check.image.bytes',
      ({ check }) => (check.image = { file: 'a', kind: 'SHA-1', value: 'a'.repeat(40), bytes: 0 }),
    ],
    ['no program checksum', 'check.programs', ({ check }) => (check.programs = [])],
    [
      'a program checksum of the wrong length for its kind',
      'check.programs.0.value',
      ({ check }) =>
        (check.programs = [{ file: 'a.exe', kind: 'SHA-256', value: '0123456789'.repeat(4) }]),
    ],
    [
      'an image checksum of the wrong length for its kind',
      'check.image.value',
      ({ check }) => (check.image = { file: 'a.iso', kind: 'SHA-1', value: '0123', bytes: 1 }),
    ],
    ['a notice without words', 'game.notice', ({ game }) => (game.notice = ' ')],
    ['a notice that is too long', 'game.notice', ({ game }) => (game.notice = 'a'.repeat(41))],
    ['a notice with a full stop', 'game.notice', ({ game }) => (game.notice = 'Needs more.')],
    [
      'a TODO left from the template',
      'game.text',
      ({ game }) => (game.text = 'TODO: one sentence'),
    ],
    [
      'a source without https',
      'info.sources.0.u',
      ({ info }) => (info.sources = [{ t: 'Example', u: 'http://example.com/' }]),
    ],
  ])('names the file and the field of %s', (_, field, change) => {
    const problems = checkContent(changed(change), PORTS);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain(`games/beta-one.ts: ${field}: `);
  });

  test('accepts a short notice', () => {
    const entries = changed(({ game }) => (game.notice = 'Needs an installed copy, version 3.5'));
    expect(checkContent(entries, PORTS)).toEqual([]);
  });

  test('refuses a game that is not in development while its port has no repo', () => {
    const one = ENTRIES['beta-one'];
    const early = { ...one, game: { ...one.game, port: 'single' } };
    const problems = checkContent({ ...ENTRIES, 'beta-one': early }, PORTS);
    expect(problems).toEqual([expect.stringContaining('games/beta-one.ts: game.status: ')]);
  });

  test.each(['Beta-One', 'beta_one', 'beta--one', '-beta'])('refuses the file name %s', (slug) => {
    const problems = checkContent({ ...ENTRIES, [slug]: ENTRIES['beta-one'] }, PORTS);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain(`games/${slug}.ts: file name: `);
  });

  test.each<[string, unknown]>([
    ['no default export', undefined],
    ['no game', { info: ENTRIES['beta-one'].info, check: ENTRIES['beta-one'].check }],
    ['no info', { game: ENTRIES['beta-one'].game, check: ENTRIES['beta-one'].check }],
    ['no check', { game: ENTRIES['beta-one'].game, info: ENTRIES['beta-one'].info }],
  ])('names a file with %s', (_, entry) => {
    expect(checkContent({ ...ENTRIES, 'beta-two': entry }, PORTS)).toEqual([
      'games/beta-two.ts: needs "export default" with game, info and check',
    ]);
  });

  test('names every missing field, and still finds the other problems', () => {
    const entry: GameEntry = structuredClone(ENTRIES['beta-one']);
    entry.game.text = 'TODO';
    Reflect.deleteProperty(entry.game, 'port');
    Reflect.deleteProperty(entry.game, 'year');
    Reflect.deleteProperty(entry.info, 'sources');
    Reflect.deleteProperty(entry.check, 'programs');
    expect(checkContent({ ...ENTRIES, 'beta-one': entry }, PORTS).sort()).toEqual([
      'games/beta-one.ts: check.programs is missing',
      'games/beta-one.ts: game.port is missing',
      'games/beta-one.ts: game.text: still has a TODO from the template: "TODO"',
      'games/beta-one.ts: game.year is missing',
      'games/beta-one.ts: info.sources is missing',
    ]);
  });

  test('names a field missing in a source or a checksum', () => {
    const { game, info } = ENTRIES['beta-one'];
    const entry = {
      game,
      info: { ...info, sources: [{ t: 'Example' }] },
      check: { image: { kind: 'SHA-1' }, programs: [{ file: 'a.exe' }] },
    };
    expect(checkContent({ ...ENTRIES, 'beta-one': entry }, PORTS).sort()).toEqual([
      'games/beta-one.ts: check.image.bytes is missing',
      'games/beta-one.ts: check.image.file is missing',
      'games/beta-one.ts: check.image.value is missing',
      'games/beta-one.ts: check.programs.0.kind is missing',
      'games/beta-one.ts: check.programs.0.value is missing',
      'games/beta-one.ts: info.sources.0.u is missing',
    ]);
  });

  test.each<[string, string, (entry: GameEntry) => void]>([
    [
      'a feature without text',
      'info.adds.0.b is missing',
      ({ info }) => (info.adds = [{ t: 'Sharper' }] as never),
    ],
    [
      'a feature that is null',
      'info.adds.1 is missing',
      ({ info }) => (info.adds = [...info.adds, null] as never),
    ],
    [
      'an original without fps',
      'info.original.fps is missing',
      ({ info }) => (info.original = { res: null } as never),
    ],
    [
      'a source that is null',
      'info.sources.1 is missing',
      ({ info }) => (info.sources = [...info.sources, null] as never),
    ],
    [
      'a source that is undefined',
      'info.sources.1 is missing',
      ({ info }) => (info.sources = [...info.sources, undefined] as never),
    ],
    [
      'a checksum that is null',
      'check.programs.1 is missing',
      ({ check }) => (check.programs = [...check.programs, null] as never),
    ],
    [
      'a checksum that is undefined',
      'check.programs.1 is missing',
      ({ check }) => (check.programs = [...check.programs, undefined] as never),
    ],
    [
      'sources that are a text',
      'info.sources must be a list',
      ({ info }) => (info.sources = 'https://example.com' as never),
    ],
    [
      'programs that are a text',
      'check.programs must be a list',
      ({ check }) => (check.programs = 'default.xbe' as never),
    ],
    [
      'facts that are a text',
      'info.facts must be a list',
      ({ info }) => (info.facts = 'One fact.' as never),
    ],
    [
      'other words that are a text',
      'game.also must be a list',
      ({ game }) => (game.also = 'nfs' as never),
    ],
    ['a port that is null', 'game.port is missing', ({ game }) => (game.port = null as never)],
    ['a year that is null', 'game.year is missing', ({ game }) => (game.year = null as never)],
    [
      'a source address that is null',
      'info.sources.0.u is missing',
      ({ info }) => (info.sources = [{ t: 'a', u: null as never }]),
    ],
    [
      'an unknown kind of checksum',
      'check.programs.0.kind: no "MD5", use SHA-1, SHA-256',
      ({ check }) =>
        (check.programs = [{ file: 'a', kind: 'MD5' as never, value: 'a'.repeat(32) }]),
    ],
  ])('says what is wrong with %s', (_, problem, change) => {
    expect(checkContent(changed(change), PORTS)).toEqual([`games/beta-one.ts: ${problem}`]);
  });

  test.each<[string, unknown]>([
    ['a text', 'Widescreen'],
    ['a number', 7],
    ['a list', ['Widescreen', 'Wide']],
  ])('names every list item that is %s instead of its fields', (_, item) => {
    const entries = changed(({ info, check }) => {
      info.adds = [...info.adds, item] as never;
      info.sources = [item] as never;
      check.programs = [item] as never;
    });
    expect(checkContent(entries, PORTS)).toEqual([
      'games/beta-one.ts: info.adds.1 must be { t, b }',
      'games/beta-one.ts: info.sources.0 must be { t, u }',
      'games/beta-one.ts: check.programs.0 must be { file, kind, value }',
    ]);
  });

  test('says one thing about a field that still has a TODO', () => {
    const entries = changed(({ game, check }) => {
      game.genre = 'TODO' as never;
      game.next = 'TODO';
      check.programs = [{ file: 'a.exe', kind: 'SHA-1', value: 'TODO' }];
    });
    const problems = checkContent(entries, PORTS);
    expect(problems).toHaveLength(3);
    for (const problem of problems) expect(problem).toContain('TODO from the template');
  });

  test('refuses two ports with the same id', () => {
    const problems = checkContent(ENTRIES, [...PORTS, { id: 'pair', repo: null }]);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('games/_ports.ts: 2.id: ');
  });

  test('also reads the texts of the ports', () => {
    const problems = checkContent(ENTRIES, [...PORTS, { id: 'x', repo: 'TODO' }]);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('games/_ports.ts: 2.repo: ');
  });
});

describe('checkText', () => {
  test.each([
    ['', 'Users', 'somebody', 'game.iso'].join('/'),
    ['TODO ', 'Volumes', 'somebody', 'game.iso'].join('/'),
    ['TODO ', 'private', 'tmp', 'somebody'].join('/'),
    'TODO ~/somebody/game.iso',
    'TODO https://example.com/secret',
    'TODO somebody@example.com',
  ])('does not repeat a path or an address (%#)', (text) => {
    const [problem, ...more] = checkText('a.ts', { deep: [text] });
    expect(more).toEqual([]);
    expect(problem).toMatch(/^a\.ts: deep\.0: [\w’ ]+$/);
    expect(problem).not.toMatch(/somebody|example/);
  });

  // Put together here, so that this file does not hold the words itself
  const CR = 'cr' + 'ack';

  test.each([
    ['No', 'CD'].join('-'),
    ['copy', 'protection'].join(' '),
    ['copy', 'protected'].join('-'),
    ['', 'Users', 'somebody', 'game.iso'].join('/'),
    `a ${CR}`,
    `two ${CR}s`,
    ...[
      ...['exe', '.exe', 'executable', 'copy', 'copies'],
      ...['game', 'games', 'version', 'versions'],
    ].map((word) => `a ${CR}ed ${word}`),
  ])('refuses forbidden words (%#)', (text) => {
    expect(checkText('a.ts', { deep: [text] })).toEqual([
      expect.stringContaining('a.ts: deep.0: '),
    ]);
  });

  test.each(['Road &amp; Track', 'Mirror&#39;s Edge', 'a <b>bold</b> word', 'the end</p>'])(
    'refuses HTML: %s',
    (text) => {
      expect(checkText('a.ts', { text })).toEqual([expect.stringContaining('a.ts: text: ')]);
    },
  );

  test.each(['ed windscreen', 'ling exhausts', 'ed roads and a new game', 'ed gamepad'])(
    'accepts an honest word (%s)',
    (rest) => {
      expect(checkText('a.ts', [CR + rest])).toEqual([]);
    },
  );

  test('accepts plain signs', () => {
    expect(checkText('a.ts', ['Road & Track', 'Settings > Privacy', '3 < 4'])).toEqual([]);
  });
});

test('collect puts the biggest series first, then sorts by series and year, and adds the slug', () => {
  const one = ENTRIES['beta-one'];
  const gamma = { ...one, game: { ...one.game, series: 'Gamma', year: 1995 } };
  expect(collect({ gamma, ...ENTRIES }).map((game) => game.slug)).toEqual([
    'beta-zero',
    'beta-one',
    'alpha-xbox360',
    'gamma',
  ]);
});
