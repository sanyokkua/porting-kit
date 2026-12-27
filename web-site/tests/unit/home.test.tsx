// SPDX-License-Identifier: MIT
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Game } from '../../src/data/types.ts';
import { GITHUB_URL } from '../../src/site.ts';
import { GAMES } from '../fixtures/all-games.ts';
import { click, open } from '../fixtures/open.tsx';

// The factories below run before the rest of this file
const { DMG, WITH_LOGO } = vi.hoisted(() => ({
  DMG: 'https://example.com/FlatOut-1.0.dmg',
  WITH_LOGO: 'flatout-xbox',
}));

vi.mock('../../src/data/games.ts', () => import('../fixtures/all-games.ts'));
// Only one port has a known release
vi.mock('../../src/data/releases.json', () => ({
  default: { flatout: { version: '1.0', date: '2026-12-24', url: DMG, bytes: 1 } },
}));
vi.mock('../../src/lib/images.ts', () => {
  const pic = { base: 'game/01', widths: [104], width: 104, height: 65 };
  return {
    imagesOf: (slug: string) => ({
      logo: slug === WITH_LOGO ? pic : null,
      shots: [pic],
      blur: 'data:,',
    }),
    mainPicture: () => pic,
  };
});

const main = () => within(screen.getByRole('main'));
const cards = () => main().queryAllByRole('article');
const menu = (name: RegExp) => main().getByRole('button', { name });
const isSoon = (game: Game) => game.status === 'In development';

function cardOf(slug: string) {
  const card = cards().find((c) => c.querySelector(`h3 a[href^="/games/${slug}/"]`));
  if (!card) throw new Error(`no card for ${slug}`);
  return card;
}
function first(test: (game: Game) => boolean): Game {
  const game = GAMES.find(test);
  if (!game) throw new Error('no such game in the fixture');
  return game;
}

beforeEach(() => {
  vi.stubGlobal('scrollTo', vi.fn());
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test('the address chooses the cards', async () => {
  await open('/?platform=PlayStation%202');
  expect(cards()).toHaveLength(1);
  expect(main().getByText(`1 of ${String(GAMES.length)} games`)).toBeDefined();
  expect(menu(/^PlayStation 2/).getAttribute('aria-pressed')).toBe('true');
});

test('without a filter all games are counted by status', async () => {
  await open('/');
  const soon = GAMES.filter(isSoon).length;
  expect(cards()).toHaveLength(GAMES.length);
  expect(
    main().getByText(
      `${String(GAMES.length)} games: ${String(GAMES.length - soon)} to download, ${String(soon)} in development`,
    ),
  ).toBeDefined();
  expect(main().queryByRole('button', { name: 'Clear filters' })).toBeNull();
});

test('Clear shows all games and focuses the count', async () => {
  const router = await open('/?platform=PlayStation%202&q=nfs');
  await click(main().getByRole('button', { name: 'Clear filters' }));
  expect(router.state.location.search).toBe('');
  expect(cards()).toHaveLength(GAMES.length);
  expect(document.activeElement).toBe(main().getByText(/^\d+ games: /));
});

test('an empty result offers Clear', async () => {
  await open('/?q=zz');
  expect(cards()).toHaveLength(0);
  const none = main().getByRole('heading', { name: 'No game matches these filters' });
  const box = none.parentElement;
  if (!box) throw new Error('no box');
  await click(within(box).getByRole('button', { name: 'Clear filters' }));
  expect(cards()).toHaveLength(GAMES.length);
  expect(document.activeElement).toBe(main().getByText(/^\d+ games: /));
});

test('a released game has Download and GitHub, one in development neither', async () => {
  await open('/');
  for (const game of GAMES) {
    const card = within(cardOf(game.slug));
    const names = card.getAllByRole('link').map((link) => link.textContent);
    expect(names).toEqual(isSoon(game) ? [game.title] : [game.title, 'Download', 'GitHub']);
    expect(card.queryAllByText('In development')).toHaveLength(isSoon(game) ? 1 : 0);
  }
  const card = within(cardOf('flatout-xbox'));
  expect(card.getByText('Download').getAttribute('href')).toBe(DMG);
  expect(card.getByText('Download').getAttribute('aria-label')).toBe('Download FlatOut, Xbox');
  expect(card.getByText('GitHub').getAttribute('href')).toBe(`${GITHUB_URL}/flatout`);
});

test('every link of the overview has a name of its own, which holds its visible text', async () => {
  await open('/');
  const links = screen.getAllByRole('link');
  const names = links.map((link) => link.getAttribute('aria-label') ?? link.textContent);
  expect(names.filter((name, i) => names.indexOf(name) !== i)).toEqual([]);
  links.forEach((link, i) => {
    expect(names[i]).toContain(link.textContent);
  });
  // All links are looked at: menu, sidebar, cards
  expect(links.length).toBeGreaterThan(2 * GAMES.length);
});

test('without a known release Download leads to the releases on GitHub', async () => {
  await open('/');
  const game = first((g) => !isSoon(g) && g.port !== 'flatout');
  const link = within(cardOf(game.slug)).getByText('Download');
  expect(link.getAttribute('href')).toBe(`${GITHUB_URL}/${game.port}/releases`);
});

test('a card says "Partly tested" only when that is so', async () => {
  await open('/');
  for (const game of GAMES) {
    const says = cardOf(game.slug).textContent.includes('Partly tested');
    expect(says, game.slug).toBe(game.status === 'Partly tested');
  }
});

test('a card says when the disc alone is not enough', async () => {
  await open('/');
  for (const game of GAMES) {
    const line = cardOf(game.slug).querySelector('.m')?.textContent;
    const parts = [
      `${String(game.year)}, ${game.genre}`,
      ...(game.status === 'Partly tested' ? [game.status] : []),
      ...(game.notice === undefined ? [] : [game.notice]),
    ];
    expect(line, game.slug).toBe(parts.join('. '));
  }
  expect(GAMES.some((game) => game.notice)).toBe(true);
});

test('the title is written over the picture of a game without a logo', async () => {
  await open('/');
  const over = (slug: string) => cardOf(slug).querySelector('.logo b')?.textContent;
  expect(over(WITH_LOGO)).toBeUndefined();
  const other = first((game) => game.slug !== WITH_LOGO);
  expect(over(other.slug)).toBe(other.title);
});

test('the first three pictures load at once, the others when they come near', async () => {
  await open('/');
  const pictures = main().getAllByRole('presentation');
  expect(pictures).toHaveLength(GAMES.length);
  const lazy = pictures.map((picture) => picture.getAttribute('loading') === 'lazy');
  expect(lazy).toEqual(pictures.map((_, i) => i >= 3));
  const high = pictures.map((picture) => picture.getAttribute('fetchpriority') === 'high');
  expect(high).toEqual(pictures.map((_, i) => i < 3));
});

test('a menu filters in place and says what is chosen', async () => {
  const router = await open('/?q=nfs');
  await click(menu(/^Year/));
  const year = first((game) => game.series === 'Need for Speed').year;
  const group = within(main().getByRole('group', { name: 'Year' }));
  await click(group.getByRole('button', { name: new RegExp(`^${String(year)}, `) }));
  expect(router.state.location.search).toBe(`?q=nfs&year=${String(year)}`);
  expect(router.state.historyAction).toBe('REPLACE');
  expect(menu(/^Year/).textContent).toBe(`Year: ${String(year)}`);
  expect(main().getByRole('group', { name: 'Year' }), 'stays open').toBeDefined();
  await click(group.getByRole('button', { pressed: true }));
  expect(router.state.location.search).toBe('?q=nfs');
});

test('a choice right after another one keeps both', async () => {
  const router = await open('/');
  await act(async () => {
    menu(/^Xbox \d+$/).click();
    // The address has changed, but no time has passed in which React would draw the page
    await vi.waitUntil(() => router.state.location.search !== '', { interval: 0 });
    fireEvent.change(main().getByRole('searchbox'), { target: { value: 'e' } });
    await Promise.resolve();
  });
  expect(router.state.location.search).toBe('?q=e&platform=Xbox');
});

test('two choices of one kind are counted on the menu', async () => {
  await open('/?genre=Racing&genre=Adventure');
  expect(menu(/^Genre/).textContent).toBe('Genre: 2');
});

test('one menu is open at a time', async () => {
  await open('/');
  await click(menu(/^Series/));
  await click(menu(/^Status/));
  expect(menu(/^Series/).getAttribute('aria-expanded')).toBe('false');
  expect(menu(/^Status/).getAttribute('aria-expanded')).toBe('true');
  expect(main().queryByRole('group', { name: 'Series' })).toBeNull();
  await click(menu(/^Status/));
  expect(main().queryByRole('group', { name: 'Status' })).toBeNull();
});

test('Escape closes the menu and brings the focus back to its button', async () => {
  await open('/');
  await click(menu(/^Genre/));
  main()
    .getByRole('button', { name: /^Racing/ })
    .focus();
  fireEvent.keyDown(document.body, { key: 'Escape' });
  expect(main().queryByRole('group', { name: 'Genre' })).toBeNull();
  expect(document.activeElement).toBe(menu(/^Genre/));
});

test('a menu closes on a click elsewhere and when the focus moves on', async () => {
  await open('/');
  await click(menu(/^Genre/));
  await click(main().getByRole('heading', { level: 1 }));
  expect(main().queryByRole('group', { name: 'Genre' })).toBeNull();

  await click(menu(/^Genre/));
  const link = main().getAllByRole('link')[0];
  fireEvent.blur(menu(/^Genre/), { relatedTarget: link });
  expect(main().queryByRole('group', { name: 'Genre' })).toBeNull();

  // Safari focuses the page, not the button, when a button is clicked
  await click(menu(/^Genre/));
  fireEvent.blur(menu(/^Genre/), { relatedTarget: screen.getByRole('main') });
  expect(main().getByRole('group', { name: 'Genre' })).toBeDefined();
});
