// SPDX-License-Identifier: MIT
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { App } from '../../src/App.tsx';
import { SITE_NAME } from '../../src/site.ts';
import { GAMES as allGames } from '../fixtures/all-games.ts';
import { open } from '../fixtures/open.tsx';

// A frozen list and one picture for all, so that a new game breaks no test
vi.mock('../../src/data/games.ts', () => import('../fixtures/all-games.ts'));
vi.mock('../../src/lib/images.ts', () => ({
  imagesOf: () => ({ logo: null, shots: [], blur: 'data:,' }),
  mainPicture: () => ({ base: 'game/01', widths: [104], width: 104, height: 65 }),
}));

const FLATOUT = 'flatout-xbox';

const list = () => within(screen.getByRole('navigation', { name: 'All games' }));
const field = () => within(screen.getByRole('complementary')).getByRole('searchbox');
const type = async (value: string) => {
  await act(async () => {
    fireEvent.change(field(), { target: { value } });
    await Promise.resolve();
  });
};

beforeEach(() => {
  vi.stubGlobal('scrollTo', vi.fn());
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test('typing filters the list and the address of this page, the open game stays', async () => {
  const router = await open(`/games/${FLATOUT}/`);
  await type('mirror');
  expect(router.state.location).toMatchObject({
    pathname: `/games/${FLATOUT}/`,
    search: '?q=mirror',
  });
  expect(router.state.historyAction).toBe('REPLACE');
  const links = list().getAllByRole('link');
  expect(links).toHaveLength(2);
  expect(links.find((link) => link.getAttribute('aria-current') === 'page')?.textContent).toMatch(
    /^FlatOut/,
  );
  expect(screen.getByText(`1 of ${String(allGames.length)} games`)).toBeDefined();
});

test('Clear brings all games back', async () => {
  const router = await open('/install/?q=zz&platform=PC');
  expect(screen.getByText('No game found')).toBeDefined();
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    await Promise.resolve();
  });
  expect(router.state.location.search).toBe('');
  expect(list().getAllByRole('link')).toHaveLength(allGames.length);
  expect((field() as HTMLInputElement).value).toBe('');
});

test('Enter opens the overview with the text, and Games keeps the filter', async () => {
  const router = await open(`/games/${FLATOUT}/?platform=Xbox`);
  await type('nfs');
  expect(screen.getByRole('link', { name: 'Games' }).getAttribute('href')).toBe(
    '/?q=nfs&platform=Xbox',
  );
  await act(async () => {
    fireEvent.submit(field());
    await Promise.resolve();
  });
  expect(router.state.location).toMatchObject({ pathname: '/', search: '?q=nfs&platform=Xbox' });
  expect(document.activeElement).toBe(screen.getByRole('main'));
});

test.each(['/games/flatout/', '/nothing/here'])('%s says that it does not exist', async (path) => {
  await open(path);
  const main = within(screen.getByRole('main'));
  expect(main.getByRole('heading', { level: 1 }).textContent).toBe('This page does not exist');
  expect(main.getByRole('searchbox')).toBeDefined();
  // Next to the search of the sidebar, which has a name of its own
  expect(screen.getAllByRole('search').map((form) => form.getAttribute('aria-label'))).toEqual([
    'List of games',
    null,
  ]);
  expect(main.getByRole('link', { name: 'See all games' }).getAttribute('href')).toBe('/');
  expect(document.title).toBe(`Page not found | ${SITE_NAME}`);
});

test('the list needs no Map.groupBy, which Safari 17.0 lacks', async () => {
  vi.stubGlobal('Map', class extends Map {});
  Object.defineProperty(Map, 'groupBy', { value: undefined });
  await open('/install/');
  expect(list().getAllByRole('heading', { level: 2 })[0]?.textContent).toBe('Need for Speed');
  expect(list().getAllByRole('link')).toHaveLength(allGames.length);
});

test('a change of the query leaves the focus and the title alone', async () => {
  await open('/install/');
  const title = document.title;
  field().focus();
  await type('nfs');
  expect(document.activeElement).toBe(field());
  expect(document.title).toBe(title);
});

test('a link with a hash focuses its section', async () => {
  const router = await open('/', [
    {
      path: '/',
      Component: App,
      children: [
        { index: true, element: <h1>Home</h1> },
        { path: 'install', element: <section id="remove">Remove a game</section> },
      ],
    },
  ]);
  await act(() => router.navigate('/install/#remove'));
  expect(document.activeElement).toBe(screen.getByText('Remove a game'));
});
