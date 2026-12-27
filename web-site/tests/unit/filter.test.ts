// SPDX-License-Identifier: MIT
import { describe, expect, test, vi } from 'vitest';
import type { Game } from '../../src/data/types.ts';
import {
  NO_FILTER,
  counts,
  fromParams,
  matches,
  mixed,
  plain,
  toParams,
  type Filter,
} from '../../src/lib/filter.ts';
import allGames from '../fixtures/all-games.json' with { type: 'json' };

// A frozen list, so that a new game breaks no test
const games = allGames as Game[];
vi.mock('../../src/data/games.ts', async () => ({
  GAMES: (await import('../fixtures/all-games.json')).default,
}));

const found = (change: Partial<Filter>) =>
  games.filter((game) => matches(game, { ...NO_FILTER, ...change }));

describe('search', () => {
  test.each([
    ["mirror's", 1],
    ['mirror’s', 1],
    ['underground xbox', 2],
    ['nfs', 17],
    ['philosopher', 1],
    ['hot pursuit 3', 2],
    ['ps1', 5],
    ['ps2', 1],
    ['flatout2', 1],
    ['hotpursuit 2', 1],
    ['mirrorsedge', 1],
    // The end of one field and the start of the next are not a word
    ['xboxneed', 0],
    ['zz', 0],
    ['  FlatOut  ', 2],
    ['', 30],
  ])('"%s" finds %i', (q, n) => {
    expect(found({ q })).toHaveLength(n);
  });

  test('case, accents and marks do not count', () => {
    expect(plain('Mirror’s Édge: 2.0')).toBe('mirrors edge 20');
  });
});

describe('filters', () => {
  test('counts per platform and status', () => {
    expect([...counts(NO_FILTER, 'platform')]).toEqual([
      ['PC', 5],
      ['PlayStation', 5],
      ['PlayStation 2', 1],
      ['Xbox', 9],
      ['Xbox 360', 10],
    ]);
    expect([...counts(NO_FILTER, 'status').values()]).toEqual([15, 9, 6]);
  });

  test('a count ignores the choice of its own kind and follows the others', () => {
    const filter: Filter = { ...NO_FILTER, platform: ['PC'], genre: ['Racing'] };
    expect(counts(filter, 'platform').get('Xbox')).toBe(4);
    expect(counts(filter, 'genre').get('Adventure')).toBe(0);
  });

  test('years are in order', () => {
    const years = [...counts(NO_FILTER, 'year').keys()];
    expect(years).toEqual(years.toSorted());
  });

  test('two values of one kind widen, two kinds narrow', () => {
    expect(found({ platform: ['PC', 'PlayStation'] })).toHaveLength(10);
    expect(found({ platform: ['PC', 'PlayStation'], year: [1996] })).toHaveLength(2);
  });
});

describe('address', () => {
  test('a filter survives the way through the address', () => {
    const filter: Filter = {
      q: 'mirror’s & co ',
      platform: ['PC', 'Xbox 360'],
      series: ['Need for Speed'],
      genre: ['Racing'],
      year: [1996, 2005],
      status: ['In development'],
    };
    expect(fromParams(new URLSearchParams(toParams(filter).toString()))).toEqual(filter);
    expect(toParams(NO_FILTER).toString()).toBe('');
  });

  test('unknown values are dropped', () => {
    const params = new URLSearchParams(
      'platform=Dreamcast&platform=PC&year=1&year=x&status=&foo=bar',
    );
    expect(fromParams(params)).toEqual({ ...NO_FILTER, platform: ['PC'] });
  });
});

describe('order of the overview', () => {
  test('games in development come last', () => {
    const soon = mixed(games).map((game) => game.status === 'In development');
    expect(soon).toEqual(soon.toSorted());
    expect(soon).toHaveLength(games.length);
  });

  test('the series take turns', () => {
    const first = mixed(games).slice(0, 3);
    expect(new Set(first.map((game) => game.series)).size).toBeGreaterThan(1);
  });
});
