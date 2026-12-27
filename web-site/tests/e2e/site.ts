// SPDX-License-Identifier: MIT
// The pages of the site and what is expected of them, from the content files.
import { readFileSync } from 'node:fs';
import { expect, type Page } from '@playwright/test';
import { GAMES } from '../../src/data/games.ts';
import type { Details, Game } from '../../src/data/types.ts';
import { imagesOf } from '../../src/lib/images.ts';
import { together } from '../../src/lib/related.ts';
import { isReleased, releaseOf, repoUrl } from '../../src/lib/release.ts';
import { PAGES } from '../../src/site.ts';

export { isReleased };
export const hasLogo = (game: Game) => imagesOf(game.slug).logo !== null;
export const downloadUrl = (game: Game) =>
  releaseOf(game)?.url ?? `${repoUrl(game) ?? ''}/releases`;

export function detailsOf({ slug }: Game): Details {
  const file = new URL(`../../src/generated/info/${slug}.json`, import.meta.url);
  return JSON.parse(readFileSync(file, 'utf8')) as Details;
}

/** One game of each kind; a kind that no game is of any more is left out. */
export const SAMPLES: Game[] = [
  ...new Set(
    [
      GAMES.find((game) => isReleased(game) && hasLogo(game)),
      GAMES.find((game) => isReleased(game) && !hasLogo(game)),
      GAMES.find((game) => together(game).length > 0),
      GAMES.find((game) => detailsOf(game).check.image?.note !== undefined),
      GAMES.find((game) => !isReleased(game)),
    ].filter((game) => game !== undefined),
  ),
];

function gameWith(what: string, test: (game: Game) => boolean): Game {
  const game = GAMES.find(test);
  if (!game) throw new Error(`the browser tests need ${what}`);
  return game;
}
/** Any game, for what is the same on every page. */
export const GAME = gameWith('a game', () => true);
/** The tests of the viewer go from its second picture to the third. */
export const VIEWER_GAME = gameWith('a game with three pictures or more', ({ slug }) => {
  const { logo, shots } = imagesOf(slug);
  return shots.length + (logo ? 1 : 0) >= 3;
});

/** Addresses are relative to the base path of the config. */
export const addressOf = ({ slug }: Game) => `games/${slug}/`;
export const HOME = './';
export const HOW = `${PAGES.how}/`;
export const INSTALL = `${PAGES.install}/`;
export const UNKNOWN = 'games/no-such-game/';

/** Every kind of page. */
export const KINDS = [HOME, HOW, INSTALL, UNKNOWN, ...SAMPLES.map(addressOf)];
/** The other games: the same page again, so one browser is enough ("@every"). */
export const OTHERS = GAMES.filter((game) => !SAMPLES.includes(game)).map(addressOf);

export const heading = (page: Page) => page.getByRole('heading', { level: 1 });

/** Opens a page and waits until React has drawn it. */
export async function open(page: Page, address: string) {
  const response = await page.goto(address);
  await expect(heading(page)).toBeVisible();
  return response;
}

/** Safari's Tab skips links and buttons unless the visitor turned that on; with Alt it does not. */
export const tab = (page: Page, browserName: string) =>
  page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');

export const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));

/** Scrolls as the script of a page would, and waits until the page is there. */
export async function scrollTo(page: Page, y: number) {
  await page.evaluate((top) => {
    window.scrollTo(0, top);
  }, y);
  await expect.poll(() => scrollY(page)).toBe(y);
}

/** The place of the picture viewer in "Picture 2 of 5. ..." */
export const place = (page: Page) => page.getByRole('dialog').getByText(/^Picture \d+ of \d+/);
