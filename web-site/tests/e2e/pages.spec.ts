// SPDX-License-Identifier: MIT
import { expect, test } from '@playwright/test';
import { GAMES } from '../../src/data/games.ts';
import { HELP_INTRO } from '../../src/data/help.ts';
import { HOW_INTRO } from '../../src/data/how.ts';
import { SITE_DESCRIPTION, SITE_NAME } from '../../src/site.ts';
import { cutOff, missingPictures } from './layout.ts';
import {
  addressOf,
  downloadUrl,
  GAME,
  heading,
  HOME,
  HOW,
  INSTALL,
  isReleased,
  KINDS,
  open,
  OTHERS,
  SAMPLES,
  UNKNOWN,
} from './site.ts';

const SIZES = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
];

test('the HTML as sent has a title and a description for each address @every', async ({
  page,
  request,
}) => {
  await page.goto('favicon.svg');
  const pages: { address: string; title: string; description: unknown }[] = [
    { address: HOME, title: 'Games', description: SITE_DESCRIPTION },
    { address: HOW, title: 'How it works', description: HOW_INTRO.b },
    { address: INSTALL, title: 'Install and help', description: HELP_INTRO.b },
    ...GAMES.map((game) => ({
      address: addressOf(game),
      title: `${game.title} (${game.platform}) for Mac`,
      description: game.text,
    })),
  ];
  for (const { address, title, description } of pages) {
    const response = await request.get(address, { maxRedirects: 0 });
    expect(response.status(), address).toBe(200);
    const sent = await page.evaluate(
      (html) => {
        const sentPage = new DOMParser().parseFromString(html, 'text/html');
        const description = sentPage.querySelector<HTMLMetaElement>('meta[name=description]');
        return { title: sentPage.title, description: description?.content };
      },
      await response.text(),
    );
    expect(sent, address).toEqual({ title: `${title} | ${SITE_NAME}`, description });
  }
});

for (const { address, tag } of [
  ...KINDS.map((address) => ({ address, tag: [] })),
  ...OTHERS.map((address) => ({ address, tag: '@every' })),
]) {
  test(`${address} is whole at every size`, { tag }, async ({ page }) => {
    const problems: string[] = [];
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('console', (message) => {
      if (message.type() !== 'error') return;
      const { url } = message.location();
      // The browser itself notes that an unknown address has the status 404
      if (address === UNKNOWN && url.endsWith(UNKNOWN)) return;
      problems.push(`${message.text()} ${url}`);
    });

    page.on('response', (response) => {
      if (response.status() < 400 || response.url().endsWith(UNKNOWN)) return;
      problems.push(`${String(response.status())} ${response.url()}`);
    });

    const response = await open(page, address);
    expect(response?.status()).toBe(address === UNKNOWN ? 404 : 200);
    await expect(heading(page)).toHaveCount(1);
    for (const size of SIZES) {
      await page.setViewportSize(size);
      const at = `${String(size.width)} x ${String(size.height)}`;
      await expect.poll(() => page.evaluate(missingPictures), `pictures at ${at}`).toEqual([]);
      expect(await page.evaluate(cutOff), `layout at ${at}`).toEqual([]);
    }
    expect(problems).toEqual([]);
  });
}

test('every filter menu is on the screen at every desktop width', async ({ page, browserName }) => {
  // One browser looks at all widths: Firefox would need minutes for them
  const widths =
    browserName === 'chromium'
      ? Array.from({ length: 54 }, (_, i) => 860 + i * 20)
      : [860, 1000, 1200, 1400, 1600, 1920];
  await open(page, HOME);
  for (const name of ['Series', 'Genre', 'Year', 'Status']) {
    await page.getByRole('button', { name, exact: true }).click();
    const menu = page.getByRole('group', { name });
    const wrong: string[] = [];
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      const problems = await menu.evaluate((panel) => {
        const { left, right } = panel.getBoundingClientRect();
        const isCut = [...panel.querySelectorAll('span')].some(
          (text) => text.offsetWidth > (text.parentElement?.clientWidth ?? 0),
        );
        return [
          ...(left < 0 || right > document.documentElement.clientWidth
            ? [`${String(Math.round(left))} to ${String(Math.round(right))}`]
            : []),
          ...(isCut ? ['a choice is wider than its button'] : []),
        ];
      });
      wrong.push(...problems.map((problem) => `${String(width)}: ${problem}`));
    }
    expect(wrong, name).toEqual([]);
  }
});

test('an address without the last slash leads to the page', async ({ page, baseURL }) => {
  for (const address of [addressOf(GAME), HOW, INSTALL]) {
    await open(page, address.slice(0, -1));
    expect(page.url()).toBe(`${baseURL ?? ''}${address}`);
    await expect(heading(page)).not.toHaveText('This page does not exist');
  }
});

test('an address with two slashes gets an answer', async ({ request, baseURL }) => {
  const response = await request.get(`${new URL(baseURL ?? '').origin}//`);
  expect(response.status()).toBe(404);
});

test('an unknown address leads to all games, also by search', async ({ page }) => {
  await open(page, 'old/address');
  await expect(heading(page)).toHaveText('This page does not exist');
  await page.getByRole('main').getByRole('searchbox').fill(GAME.title);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main').getByRole('article').first()).toBeVisible();

  await open(page, 'old/address');
  await page.getByRole('link', { name: 'See all games' }).click();
  await expect(page.getByRole('main').getByRole('article')).toHaveCount(GAMES.length);
});

for (const game of SAMPLES) {
  test(`${game.slug}: Download leads to the file, or is not there yet`, async ({ page }) => {
    await open(page, addressOf(game));
    const download = page.getByRole('link', {
      name: `Download ${game.title}, ${game.platform}`,
      exact: true,
    });
    if (isReleased(game)) await expect(download).toHaveAttribute('href', downloadUrl(game));
    else await expect(download).toHaveCount(0);
  });
}

test.describe('the code of a page cannot be loaded', () => {
  const CODE = /\/assets\/(Game|How|Help)-[^/]+\.js$/;

  test('the way there shows a message, and Reload repairs it', async ({ page }) => {
    await open(page, HOME);
    await page.route(CODE, (route) => route.abort());
    await page.getByRole('link', { name: 'How it works' }).click();
    await expect(heading(page)).toHaveText('This page could not be loaded');
    // The frame is still there
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();

    await page.unroute(CODE);
    await page.getByRole('button', { name: 'Reload' }).click();
    await expect(heading(page)).toHaveText(HOW_INTRO.t);
  });

  test('so does a visit that starts there', async ({ page }) => {
    await page.route(CODE, (route) => route.fulfill({ status: 404, body: '' }));
    await open(page, addressOf(GAME));
    await expect(heading(page)).toHaveText('This page could not be loaded');
    await page.getByRole('link', { name: 'See all games' }).click();
    await expect(page.getByRole('main').getByRole('article')).toHaveCount(GAMES.length);
  });
});
