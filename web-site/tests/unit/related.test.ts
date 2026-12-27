// SPDX-License-Identifier: MIT
import { expect, test, vi } from 'vitest';
import type { Game } from '../../src/data/types.ts';
import { alike, together, twin } from '../../src/lib/related.ts';
import { isReleased, releaseOf, repoUrl } from '../../src/lib/release.ts';
import { GAMES, gameBySlug } from '../fixtures/all-games.ts';

vi.mock('../../src/data/games.ts', () => import('../fixtures/all-games.ts'));

function game(slug: string): Game {
  const found = gameBySlug(slug);
  if (!found) throw new Error(`no game "${slug}" in the fixture`);
  return found;
}
const slugs = (games: Game[]) => games.map(({ slug }) => slug);

test('together: the other games of the same installer', () => {
  expect(slugs(together(game('flatout-xbox')))).toEqual(['flatout-2-xbox']);
  const classics = together(game('need-for-speed-se-pc'));
  expect(classics).toHaveLength(4);
  expect(new Set(classics.map(({ platform }) => platform))).toEqual(new Set(['PC']));
  expect(together(game('futurama-xbox'))).toEqual([]);
});

test('a game in development is not released, also when its installer is', () => {
  const second = game('flatout-2-xbox');
  const { status } = second;
  try {
    expect(isReleased(second)).toBe(true);
    second.status = 'In development';
    expect(isReleased(second)).toBe(false);
    expect(releaseOf(second)).toBeUndefined();
    expect(repoUrl(second)).toBeUndefined();
    expect(together(game('flatout-xbox'))).toEqual([]);
    expect(together(second)).toEqual([]);
  } finally {
    second.status = status;
  }
});

test('twin: the same game on another machine', () => {
  expect(twin(game('need-for-speed-3-pc'))?.slug).toBe('need-for-speed-3-ps1');
  expect(twin(game('need-for-speed-3-ps1'))?.slug).toBe('need-for-speed-3-pc');
  expect(twin(game('flatout-xbox'))).toBeUndefined();
});

test('alike: the nearest years of the series, then one of another series', () => {
  expect(slugs(alike(game('need-for-speed-underground-xbox'), 3))).toEqual([
    'need-for-speed-hot-pursuit-2-ps2',
    'need-for-speed-underground-2-xbox',
    'flatout-xbox',
  ]);
  for (const one of GAMES) {
    const found = alike(one, 3);
    expect(new Set(found).size, one.slug).toBe(3);
    expect(found.map(({ title }) => title)).not.toContain(one.title);
  }
});
