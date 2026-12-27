// SPDX-License-Identifier: MIT
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { SITE_NAME } from '../../src/site.ts';
import { open } from '../fixtures/open.tsx';

vi.mock('../../src/data/games.ts', () => import('../fixtures/all-games.ts'));
vi.mock('../../src/lib/images.ts', () => ({
  imagesOf: () => ({ logo: null, shots: [], blur: 'data:,' }),
  mainPicture: () => ({ base: 'game/01', widths: [104], width: 104, height: 65 }),
}));
// The file of this page is gone, as after a new deploy
vi.mock('../../src/pages/Help.tsx', () => {
  throw new TypeError('Failed to fetch dynamically imported module');
});

beforeEach(() => {
  vi.stubGlobal('scrollTo', vi.fn());
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test('a page whose code is gone offers Reload and all games, inside the frame', async () => {
  const router = await open('/');
  await act(() => router.navigate('/install/'));
  const main = within(screen.getByRole('main'));
  expect(main.getByRole('heading', { level: 1 }).textContent).toBe('This page could not be loaded');
  expect(document.title).toBe(`Page not loaded | ${SITE_NAME}`);
  expect(screen.getByRole('navigation', { name: 'Main' })).toBeDefined();

  const reload = vi.spyOn(window.location, 'reload').mockImplementation(() => undefined);
  fireEvent.click(main.getByRole('button', { name: 'Reload' }));
  expect(reload).toHaveBeenCalledOnce();

  await act(async () => {
    fireEvent.click(main.getByRole('link', { name: 'See all games' }));
    await Promise.resolve();
  });
  expect(router.state.location.pathname).toBe('/');
  expect(main.queryByRole('heading', { name: 'This page could not be loaded' })).toBeNull();
});

test('it is also there when the visit starts on such a page', async () => {
  await open('/install/');
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
    'This page could not be loaded',
  );
});
