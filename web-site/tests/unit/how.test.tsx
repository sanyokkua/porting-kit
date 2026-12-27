// SPDX-License-Identifier: MIT
import { cleanup, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { HOW, type Machine } from '../../src/data/how.ts';
import { click, open } from '../fixtures/open.tsx';

vi.mock('../../src/data/games.ts', () => import('../fixtures/all-games.ts'));
vi.mock('../../src/lib/images.ts', () => ({
  imagesOf: () => ({ logo: null, shots: [], blur: 'data:,' }),
  mainPicture: () => ({ base: 'game/01', widths: [104], width: 104, height: 65 }),
}));

const main = () => within(screen.getByRole('main'));
const machines: Machine[] = HOW.flatMap((section) =>
  section.kind === 'machines' ? section.machines : [],
);

beforeEach(() => {
  vi.stubGlobal('scrollTo', vi.fn());
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test('each machine shows its own step', async () => {
  await open('/how-it-works/');
  const group = within(main().getByRole('group', { name: 'Machine' }));
  expect(group.getAllByRole('button')).toHaveLength(machines.length);
  for (const { platform, processor, disc, mac } of machines) {
    const button = group.getByRole('button', { name: platform });
    await click(button);
    expect(
      group.getAllByRole('button').filter((b) => b.getAttribute('aria-pressed') === 'true'),
    ).toEqual([button]);
    expect(main().getByText(`On the disc: ${processor}`)).toBeDefined();
    expect(main().getByText(disc)).toBeDefined();
    expect(main().getByText(mac)).toBeDefined();
  }
});

test('every section has an address that focuses its heading', async () => {
  for (const section of HOW) {
    await open(`/how-it-works/#${section.id}`);
    const heading = main().getByRole('heading', { level: 2, name: section.title });
    expect(document.activeElement).toBe(heading);
    cleanup();
  }
});

test('all words and cards are there, and the way to the games and the installation', async () => {
  await open('/how-it-works/');
  const text = screen.getByRole('main').textContent;
  for (const section of HOW) {
    if (section.kind === 'terms' || section.kind === 'cards') {
      for (const { t, b } of section.terms) expect(text).toContain(t + b);
    }
  }
  expect(main().getByRole('link', { name: 'Choose a game' }).getAttribute('href')).toBe('/');
  expect(main().getByRole('link', { name: 'How to install' }).getAttribute('href')).toBe(
    '/install/',
  );
});
