// SPDX-License-Identifier: MIT
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { loadDetails } from '../../src/data/games.ts';
import type { Check, Details, Game } from '../../src/data/types.ts';
import { releaseOf } from '../../src/lib/release.ts';
import { SITE_NAME } from '../../src/site.ts';
import { GAMES, gameBySlug } from '../fixtures/all-games.ts';
import { ENTRIES } from '../fixtures/games.ts';
import { open } from '../fixtures/open.tsx';

const FLATOUT = 'flatout-xbox';
const MOST_WANTED = 'need-for-speed-most-wanted-xbox360';
const HIGH_STAKES = 'need-for-speed-high-stakes-pc';

vi.mock('../../src/data/games.ts', async () => ({
  ...(await import('../fixtures/all-games.ts')),
  loadDetails: vi.fn(),
}));
vi.mock('../../src/data/releases.json', () => ({
  default: {
    flatout: {
      version: '1.0',
      date: '2026-12-24',
      url: 'https://example.com/FlatOut-1.0.dmg',
      bytes: 7_346_000,
    },
  },
}));
vi.mock('../../src/lib/images.ts', () => {
  const pic = (name: string) => ({ base: name, widths: [320], width: 320, height: 200 });
  const shots = ['one', 'two', 'three'].map((name) => ({
    ...pic(`game/${name}`),
    kind: 'gameplay',
    caption: `Picture ${name}`,
  }));
  return {
    imagesOf: (slug: string) => ({
      logo: slug === 'flatout-xbox' ? pic('game/logo') : null,
      shots,
      blur: 'data:,',
    }),
    mainPicture: () => pic('game/list'),
  };
});

const SHA1 = '0123456789'.repeat(4);
const SHA256 = '01234567'.repeat(8);
const image: Check['image'] = { file: 'Beta.iso', kind: 'SHA-1', value: SHA1, bytes: 1_234_567 };

function details(change: Partial<Details> = {}) {
  const { info, check } = ENTRIES['beta-one'];
  vi.mocked(loadDetails).mockResolvedValue({ info, check, ...change });
}
function game(slug: string): Game {
  const found = gameBySlug(slug);
  if (!found) throw new Error(`no game "${slug}" in the fixture`);
  return found;
}
const main = () => within(screen.getByRole('main'));
const text = () => screen.getByRole('main').textContent;
const hrefs = () =>
  main()
    .getAllByRole('link')
    .map((link) => link.getAttribute('href') ?? '');

beforeEach(() => {
  vi.stubGlobal('scrollTo', vi.fn());
  vi.mocked(loadDetails).mockReset();
  details();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test('a released game: installer, download, how to install, title', async () => {
  await open(`/games/${FLATOUT}/`);
  expect(main().getByRole('heading', { level: 1 }).textContent).toBe('FlatOut');
  expect(document.title).toBe(`FlatOut (Xbox) for Mac | ${SITE_NAME}`);
  expect(text()).toContain('One installer, 2 games');
  const download = main().getByRole('link', { name: 'Download FlatOut, Xbox' });
  expect(download.getAttribute('href')).toBe(releaseOf(game(FLATOUT))?.url);
  expect(hrefs()).toContain('/install/#install');
  expect(text()).toContain('1.0, 24 Dec 2026, 7.3 MB');
});

test('a game in development has no download and names another one to try', async () => {
  await open(`/games/${MOST_WANTED}/`);
  expect(main().queryByRole('link', { name: /^Download Need for Speed: Most Wanted/ })).toBeNull();
  const next = game(game(MOST_WANTED).next ?? '');
  const link = main().getByRole('link', { name: /ready to play/ });
  expect(link.textContent).toBe(next.title);
  expect(link.getAttribute('href')).toBe(`/games/${next.slug}/`);
  expect(text()).not.toContain('Newest version');
  expect(text()).toContain('In development.');
});

test('every fact a player needs is there', async () => {
  await open(`/games/${HIGH_STAKES}/`);
  const { needs, disk, state } = game(HIGH_STAKES);
  if (disk === undefined) throw new Error('the fixture has no disk space for this game');
  for (const fact of [needs, disk, state, 'macOS 15']) expect(text()).toContain(fact);
});

test('a game whose disc is not enough says so before Download', async () => {
  await open(`/games/${HIGH_STAKES}/`);
  const { notice, title } = game(HIGH_STAKES);
  if (notice === undefined) throw new Error('the fixture has no notice for this game');
  const says = main().getByText('Your disc alone is not enough', { exact: false });
  expect(says.textContent).toContain(notice);
  const download = main().getByRole('link', { name: `Download ${title}, PC` });
  expect(says.compareDocumentPosition(download)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  cleanup();

  await open(`/games/${FLATOUT}/`);
  expect(text()).not.toContain('Your disc alone is not enough');
});

test('only a game with an installer has its disc checked today', async () => {
  await open(`/games/${FLATOUT}/`);
  expect(text()).toContain('the installer checks the disc for you');
  cleanup();
  await open(`/games/${MOST_WANTED}/`);
  expect(text()).not.toContain('the installer checks the disc for you');
  expect(text()).toContain('no installer yet');
});

test('without a logo the first picture is shown once', async () => {
  await open(`/games/${HIGH_STAKES}/`);
  const pictures = main()
    .getAllByRole('button', { name: /^Picture/ })
    .map((button) => button.querySelector('img')?.alt);
  expect(pictures).toEqual(['Picture one', 'Picture two', 'Picture three']);
});

test('with a logo all pictures are in the gallery', async () => {
  await open(`/games/${FLATOUT}/`);
  expect(
    main().getByRole('button', { name: 'The logo of FlatOut, as the game shows it' }),
  ).toBeDefined();
  expect(main().getAllByRole('button', { name: /^Picture/ })).toHaveLength(3);
});

test('the same game on another machine is linked', async () => {
  await open('/games/need-for-speed-3-pc/');
  const link = main().getByRole('link', { name: /^the PlayStation version/ });
  expect(link.getAttribute('href')).toBe('/games/need-for-speed-3-ps1/');
});

test.each([FLATOUT, MOST_WANTED, HIGH_STAKES, 'need-for-speed-3-ps1'])(
  'every link on the page of %s has a name of its own',
  async (slug) => {
    await open(`/games/${slug}/`);
    const links = screen.getAllByRole('link');
    const names = links.map((link) => link.getAttribute('aria-label') ?? link.textContent);
    expect(names.filter((name, i) => names.indexOf(name) !== i)).toEqual([]);
    links.forEach((link, i) => {
      expect(names[i]).toContain(link.textContent);
    });
    expect(links.length).toBeGreaterThan(GAMES.length);
  },
);

test('what the original drew is one sentence, also when a part is unknown', async () => {
  const { info } = ENTRIES['beta-one'];
  const cases: [Details['info']['original'], string][] = [
    [
      { res: '640 x 480', fps: '30' },
      'The original drew a picture of 640 x 480 dots, 30 times a second. You',
    ],
    [{ res: '640 x 480', fps: null }, 'The original drew a picture of 640 x 480 dots. You'],
    [
      { res: null, fps: 'about 33' },
      'The original drew its picture at about 33 pictures a second. You',
    ],
    [{ res: null, fps: null }, 'What the Mac version addsYou'],
  ];
  for (const [original, sentence] of cases) {
    details({ info: { ...info, original } });
    await open(`/games/${FLATOUT}/`);
    expect(text()).toContain(sentence);
    cleanup();
  }
});

test('checksums: a value, a Copy button and its own command for each kind', async () => {
  details({
    check: { image, programs: [{ file: 'default.xex', kind: 'SHA-256', value: SHA256 }] },
  });
  await open(`/games/${MOST_WANTED}/`);
  expect(main().getByText(SHA1)).toBeDefined();
  expect(main().getByText(SHA256)).toBeDefined();
  expect(text()).toContain('Beta.iso, 1,234,567 bytes');
  expect(main().getByRole('button', { name: 'Copy the checksum of the disc image' })).toBeDefined();
  expect(main().getByRole('button', { name: 'Copy the checksum of default.xex' })).toBeDefined();
  expect(main().getByText('shasum').parentElement?.textContent).toMatch(/drag your disc image/);
  expect(main().getByText('shasum -a 256').parentElement?.textContent).toMatch(
    /inside your disc image/,
  );
  expect(text()).not.toContain('several tracks');
});

test('checksums: a PC program is not looked for inside the disc image', async () => {
  const programs: Check['programs'] = ['GAME.EXE', 'game.exe, patched'].map((file) => ({
    file,
    kind: 'SHA-1',
    value: SHA1,
  }));
  details({ check: { programs } });
  await open(`/games/${HIGH_STAKES}/`);
  expect(text()).toContain('Also accepted');
  expect(text()).toContain('from your installed copy');
  expect(text()).not.toContain('inside your disc image');
  expect(text()).toContain('We don’t have a checksum of the whole disc image yet');
});

test('checksums: a disc with several tracks says which file is meant', async () => {
  details({ check: { image: { ...image, file: 'Beta (Track 01).bin' }, programs: [] } });
  await open(`/games/${FLATOUT}/`);
  expect(text()).toContain('several tracks');
});

test('checksums: a note about the disc image stands beside its checksum', async () => {
  details({ check: { image: { ...image, note: 'The image alone does not work.' }, programs: [] } });
  await open(`/games/${HIGH_STAKES}/`);
  const row = main().getByText(SHA1).closest('div');
  expect(row?.textContent).toContain('The image alone does not work.');
});

test('typing in the search does not load the details again', async () => {
  await open(`/games/${FLATOUT}/`);
  const field = within(screen.getByRole('complementary')).getByRole('searchbox');
  await act(async () => {
    fireEvent.change(field, { target: { value: 'nfs' } });
    await Promise.resolve();
  });
  expect(screen.getByText(/^\d+ of \d+ games$/)).toBeDefined();
  expect(loadDetails).toHaveBeenCalledOnce();
});

test('another game brings its own details', async () => {
  const router = await open(`/games/${FLATOUT}/`);
  await act(() => router.navigate(`/games/${MOST_WANTED}/`));
  expect(vi.mocked(loadDetails).mock.calls).toEqual([[FLATOUT], [MOST_WANTED]]);
});
