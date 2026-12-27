// SPDX-License-Identifier: MIT
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { loadDetails } from '../../src/data/games.ts';
import { HELP } from '../../src/data/help.ts';
import type { Details, Game } from '../../src/data/types.ts';
import { GAMES, portOf } from '../fixtures/all-games.ts';
import { ENTRIES } from '../fixtures/games.ts';
import { click, open } from '../fixtures/open.tsx';

vi.mock('../../src/data/games.ts', async () => ({
  ...(await import('../fixtures/all-games.ts')),
  loadDetails: vi.fn(),
}));
vi.mock('../../src/lib/images.ts', () => ({
  imagesOf: () => ({ logo: null, shots: [], blur: 'data:,' }),
  mainPicture: () => ({ base: 'game/01', widths: [104], width: 104, height: 65 }),
}));

const SHA256 = '01234567'.repeat(8);
const { info } = ENTRIES['beta-one'];
const check: Details['check'] = {
  image: {
    file: 'Beta.iso',
    kind: 'SHA-1',
    value: '89'.repeat(20),
    bytes: 1000,
    note: 'Not enough alone.',
  },
  programs: [{ file: 'default.xex', kind: 'SHA-256', value: SHA256 }],
};

const withRepo = GAMES.filter((game) => portOf(game).repo !== null);
const main = () => within(screen.getByRole('main'));
const title = (id: string) => HELP.find((section) => section.id === id)?.title ?? id;
/** The rows of the table with this title, without its head. */
const rows = (id: string) =>
  within(main().getByRole('table', { name: title(id) }))
    .getAllByRole('row')
    .slice(1);
const nameOf = (game: Game) => `${game.title}, ${game.platform}`;
const experts = () => {
  const box = main().getByText(title('checksums')).closest('details');
  if (!box) throw new Error('the checksums are not in a details element');
  return box;
};

beforeEach(() => {
  vi.stubGlobal('scrollTo', vi.fn());
  vi.mocked(loadDetails).mockReset();
  vi.mocked(loadDetails).mockResolvedValue({ info, check });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test('the disc table has every game with a repo, with platform and what it needs', async () => {
  await open('/install/');
  const shown = rows('which-disc');
  expect(shown).toHaveLength(withRepo.length);
  withRepo.forEach((game, i) => {
    const row = shown[i];
    if (!row) throw new Error(`no row for ${game.slug}`);
    const link = within(row).getByRole('link', { name: nameOf(game) });
    expect(link.getAttribute('href')).toBe(`/games/${game.slug}/`);
    for (const text of [game.platform, game.needs, game.disk ?? 'Not measured yet']) {
      expect(row.textContent).toContain(text);
    }
  });
});

test('every cell of a table names its column, for phones where the head is hidden', async () => {
  await open('/install/');
  for (const table of main().getAllByRole('table')) {
    const head = within(table)
      .getAllByRole('columnheader')
      .map((cell) => cell.textContent);
    for (const row of within(table).getAllByRole('row').slice(1)) {
      const cells = [...row.children].map((cell) => cell.getAttribute('data-l'));
      expect(cells).toEqual(head);
      expect(within(row).getAllByRole('rowheader')).toHaveLength(1);
    }
  }
});

test('removing a game keeps the saves unless the player ticks the box', async () => {
  await open('/install/');
  const section = main().getByRole('heading', { level: 2, name: title('remove') }).parentElement;
  expect(section?.textContent).toMatch(/download it again if you deleted it/i);
  expect(section?.textContent).toMatch(/saves and settings stay, unless/i);
});

test('a virus alert is not a damaged download', async () => {
  await open('/install/');
  const step = main().getByRole('heading', { name: 'Let macOS open it' }).parentElement;
  const [usual, special, ...more] = [...(step?.querySelectorAll('p') ?? [])].map(
    (paragraph) => paragraph.textContent,
  );
  expect(more).toEqual([]);
  // The message that everyone sees has the word too, and is no reason to stop
  expect(usual).toMatch(/free of malware.*may cause harm.*expected/);
  expect(usual).not.toMatch(/damaged|do not open/);
  const sentences = special?.split(/(?<=\.) /) ?? [];
  expect(sentences.find((s) => s.includes('damaged'))).toMatch(/download it again/);
  expect(sentences.find((s) => s.includes('malware'))).toMatch(/do not open.*exact message/);
});

test('every section has an address that focuses its heading', async () => {
  for (const section of HELP.filter(({ kind }) => kind !== 'checksums')) {
    await open(`/install/#${section.id}`);
    const heading = main().getByRole('heading', { level: 2, name: section.title });
    expect(document.activeElement).toBe(heading);
    cleanup();
  }
});

test('the menu of the page leads to its sections', async () => {
  await open('/install/');
  const menu = within(main().getByRole('navigation', { name: 'On this page' }));
  expect(menu.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual(
    HELP.filter((section) => section.menu).map((section) => `/install/#${section.id}`),
  );
  await click(menu.getByRole('link', { name: 'Remove' }));
  expect(document.activeElement?.textContent).toBe(title('remove'));
});

test('the menu link of the shown section brings the focus back to its heading', async () => {
  await open('/install/#remove');
  const menu = within(main().getByRole('navigation', { name: 'On this page' }));
  const link = menu.getByRole('link', { name: 'Remove' });
  link.focus();
  await click(link);
  expect(document.activeElement?.textContent).toBe(title('remove'));
});

test('typing a filter does not bring the focus back to the heading', async () => {
  await open('/install/#remove');
  const field = within(screen.getByRole('complementary')).getByRole('searchbox');
  field.focus();
  await act(async () => {
    fireEvent.change(field, { target: { value: 'nfs' } });
    await Promise.resolve();
  });
  expect(document.activeElement).toBe(field);
});

test('Back leaves a heading alone that is off the screen, and focuses one that is on it', async () => {
  const router = await open('/install/#remove');
  const place = vi.spyOn(HTMLHeadingElement.prototype, 'getBoundingClientRect');
  const backTo = async (top: number) => {
    await act(() => router.navigate('/'));
    place.mockReturnValue(new DOMRect(0, top, 300, 40));
    await act(() => router.navigate(-1));
    return document.activeElement;
  };
  expect(await backTo(-2000)).toBe(screen.getByRole('main'));
  expect(await backTo(100)).toBe(main().getByRole('heading', { name: title('remove') }));
  place.mockRestore();
});

test('the steps say what the two PC games that need a folder take, with a link', async () => {
  await open('/install/');
  const step = main()
    .getByRole('heading', { name: /^Drop your disc image/ })
    .closest('li');
  if (!step) throw new Error('no step');
  expect(step.textContent).toMatch(/folder of the installed game: High Stakes.*Modern Patch/);
  expect(step.textContent).toMatch(
    /Porsche Unleashed.*3\.5.*disc image inside this folder.*checksum/,
  );
  const links = main().getAllByRole('link', { name: title('which-disc') });
  expect(links.some((link) => step.contains(link))).toBe(true);
  for (const link of links) expect(link.getAttribute('href')).toBe('/install/#which-disc');
});

test('a deleted installer is no dead end: updating says to download it again', async () => {
  await open('/install/');
  const box = (name: string) => main().getByRole('heading', { name }).parentElement?.textContent;
  expect(box('Play')).toMatch(/download the newest installer/i);
});

test('the checksums have a heading of their own', async () => {
  await open('/install/');
  const heading = main().getByRole('heading', { level: 2, name: 'Checksums' });
  expect(heading.parentElement?.contains(experts())).toBe(true);
  expect(experts().contains(heading)).toBe(false);
});

test('step 2 shows the three windows of macOS in order, each saying what to press', async () => {
  await open('/install/');
  const step = main().getByRole('heading', { name: 'Let macOS open it' }).closest('li');
  if (!step) throw new Error('no step');
  const figures = within(step).getAllByRole('figure');
  expect(figures.map((figure) => figure.querySelector('figcaption')?.textContent)).toEqual([
    '1. Press Open Anyway',
    '2. Press Open Anyway again',
    '3. Touch ID or your Mac password',
  ]);
  const names = figures.map(
    (figure) => within(figure).getByRole('button').querySelector('img')?.alt ?? '',
  );
  expect(names[0]).toMatch(/Security.*Open Anyway/);
  expect(names[1]).toMatch(/Open Anyway/);
  expect(names[2]).toMatch(/Touch ID.*Use Password/);
});

test('the checksums stay closed and are not loaded', async () => {
  await open('/install/');
  expect(experts().open).toBe(false);
  expect(loadDetails).not.toHaveBeenCalled();
});

test('#checksums opens the block, focuses its line and keeps that reachable with Tab', async () => {
  await open('/install/#checksums');
  expect(experts().open).toBe(true);
  const line = main().getByText(title('checksums'));
  expect(line.tagName).toBe('SUMMARY');
  expect(document.activeElement).toBe(line);
  expect(line.getAttribute('tabindex')).not.toBe('-1');
});

test('the opened block shows the image and the programs of every game with a repo', async () => {
  await open('/install/');
  experts().open = true;
  await main().findAllByText(SHA256);
  expect(vi.mocked(loadDetails).mock.calls.map(([slug]) => slug)).toEqual(
    withRepo.map((game) => game.slug),
  );
  const shown = rows('checksums');
  expect(shown).toHaveLength(2 * withRepo.length);
  expect(shown[0]?.textContent).toContain('Disc image');
  expect(shown[0]?.textContent).toContain('Beta.iso');
  expect(shown[0]?.textContent).toContain('Not enough alone.');
  expect(shown[0]?.textContent).toContain(`SHA-1: ${check.image?.value ?? ''}`);
  expect(shown[1]?.textContent).toContain('default.xex');
  expect(shown[1]?.textContent).toContain(`SHA-256: ${SHA256}`);
});

test('checksums that cannot be loaded are said to be missing', async () => {
  vi.mocked(loadDetails).mockRejectedValue(new Error('offline'));
  await open('/install/');
  experts().open = true;
  await waitFor(() => {
    expect(within(experts()).getByRole('alert').textContent).toMatch(/could not be loaded/);
  });
});
