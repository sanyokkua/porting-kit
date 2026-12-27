// SPDX-License-Identifier: MIT
import { expect, test, type Page } from '@playwright/test';
import { GAMES } from '../../src/data/games.ts';
import { HELP } from '../../src/data/help.ts';
import {
  addressOf,
  GAME,
  HOME,
  HOW,
  INSTALL,
  open,
  place,
  scrollTo,
  scrollY,
  tab,
  VIEWER_GAME,
} from './site.ts';

const main = (page: Page) => page.getByRole('main');
const menu = (page: Page) => page.getByRole('navigation', { name: 'Main' });
const cards = (page: Page) => main(page).getByRole('article');
/** The element with the focus, by its id. */
const focusedId = (page: Page) => page.evaluate(() => document.activeElement?.id);

for (const address of [HOME, addressOf(GAME)]) {
  test(`${address}: typing in the search keeps the focus and the scroll place`, async ({
    page,
  }) => {
    await open(page, address);
    await scrollTo(page, 100);
    const search = page.getByRole('complementary').getByRole('searchbox');
    await search.click();
    await search.pressSequentially('flat');
    await expect.poll(() => new URL(page.url()).search).toBe('?q=flat');
    await expect(search).toBeFocused();
    await expect(search).toHaveValue('flat');
    expect(await scrollY(page)).toBe(100);
  });
}

test('typing in the search does not jump to the section of the address', async ({ page }) => {
  await open(page, `${INSTALL}#remove`);
  await expect(page.locator('#remove')).toBeFocused();
  await scrollTo(page, 100);
  const search = page.getByRole('complementary').getByRole('searchbox');
  await search.click();
  await search.pressSequentially('flat');
  await expect.poll(() => new URL(page.url()).search).toBe('?q=flat');
  await expect(search).toBeFocused();
  expect(await scrollY(page)).toBe(100);
});

test('the skip link leads to the content', async ({ page, browserName }) => {
  await open(page, addressOf(GAME));
  await tab(page, browserName);
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Enter');
  await expect(main(page)).toBeFocused();
  await tab(page, browserName);
  await expect(page.locator('.big')).toBeFocused();
});

test('a filter menu works without a mouse', async ({ page, browserName }) => {
  await open(page, HOME);
  const button = main(page).getByRole('button', { name: /^Genre/ });
  await button.focus();
  await page.keyboard.press('Enter');
  const choices = main(page).getByRole('group', { name: 'Genre' }).getByRole('button');
  await expect(choices.first()).toBeVisible();
  await tab(page, browserName);
  await expect(choices.first()).toBeFocused();
  await page.keyboard.press('Space');
  await expect(choices.first()).toHaveAttribute('aria-pressed', 'true');
  await expect(choices.first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(choices).toHaveCount(0);
  await expect(button).toBeFocused();

  // Clear goes away; what it changed takes the focus
  await page.getByRole('button', { name: 'Clear filters' }).focus();
  await page.keyboard.press('Enter');
  await expect(main(page).getByText(new RegExp(`^${String(GAMES.length)} games`))).toBeFocused();
});

test('the viewer keeps the focus, and gives it back', async ({ page, browserName }) => {
  await open(page, addressOf(VIEWER_GAME));
  const picture = page.locator('.row button').first();
  await picture.focus();
  await page.keyboard.press('Enter');
  await expect(place(page)).toHaveText(/^Picture 2 /);
  await page.keyboard.press('ArrowRight');
  await expect(place(page)).toHaveText(/^Picture 3 /);
  await page.keyboard.press('ArrowLeft');
  await expect(place(page)).toHaveText(/^Picture 2 /);
  // Never on something of the page behind; the body is the way through the browser's own bar
  for (let i = 0; i < 6; i++) {
    await tab(page, browserName);
    expect(
      await page.evaluate(
        () =>
          document.activeElement === document.body ||
          document.activeElement?.closest('dialog') !== null,
      ),
    ).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(picture).toBeFocused();
});

test('Back brings the filter, the search text and the scroll place', async ({ page }) => {
  await open(page, HOME);
  // Broad, so that enough games stay to scroll
  await main(page)
    .getByRole('button', { name: /^Xbox \d+$/ })
    .click();
  const search = page.getByRole('complementary').getByRole('searchbox');
  await search.fill('e');
  await expect.poll(() => new URL(page.url()).search).toBe('?q=e&platform=Xbox');
  const found = await cards(page).count();
  await cards(page).last().scrollIntoViewIfNeeded();
  const before = await scrollY(page);
  expect(before).toBeGreaterThan(200);

  await cards(page).last().getByRole('heading').getByRole('link').click();
  await expect(page.locator('.gp')).toBeVisible();
  expect(await scrollY(page)).toBe(0);
  await expect(main(page)).toBeFocused();
  await scrollTo(page, 700);

  await page.goBack();
  await expect(cards(page)).toHaveCount(found);
  await expect(search).toHaveValue('e');
  await expect(main(page).getByRole('button', { name: /^Xbox \d+$/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect.poll(async () => Math.abs((await scrollY(page)) - before)).toBeLessThanOrEqual(5);
});

test('menu links start at the top, and Games keeps the filter', async ({ page }) => {
  await open(page, `${HOME}?platform=PC`);
  const filtered = await cards(page).count();
  expect(filtered).toBeLessThan(GAMES.length);
  for (const name of ['How it works', 'Install']) {
    await scrollTo(page, 150);
    await menu(page).getByRole('link', { name }).click();
    await expect(menu(page).getByRole('link', { name })).toHaveAttribute('aria-current', 'page');
    await expect.poll(() => scrollY(page)).toBe(0);
    await expect(main(page)).toBeFocused();
  }
  await scrollTo(page, 150);
  await menu(page).getByRole('link', { name: 'Games' }).click();
  await expect(cards(page)).toHaveCount(filtered);
  await expect.poll(() => scrollY(page)).toBe(0);
});

test.describe('sections of a page', () => {
  const section = (page: Page, id: string) => page.locator(`#${id}`);
  /** Near the top of the screen, or as near as the end of the page allows. */
  const isShown = async (page: Page, id: string) => {
    await expect.poll(() => focusedId(page)).toBe(id);
    await expect(section(page, id)).toBeInViewport({ ratio: 1 });
  };

  test('every address with a section shows it and gives it the focus', async ({ page }) => {
    for (const { id } of HELP) {
      // Another page in between, so that each one is a first load
      await page.goto('about:blank');
      await open(page, `${INSTALL}#${id}`);
      await isShown(page, id);
    }
  });

  test('typed on the open page, clicked twice, and Back', async ({ page }) => {
    await open(page, `${INSTALL}#remove`);
    await isShown(page, 'remove');
    await page.goto(`${INSTALL}#questions`);
    await isShown(page, 'questions');

    await scrollTo(page, 0);
    const link = page.getByRole('navigation', { name: 'On this page' }).getByRole('link', {
      name: 'Settings menu',
    });
    await link.click();
    await isShown(page, 'settings');
    const settings = await scrollY(page);
    await scrollTo(page, 0);
    await link.click();
    await isShown(page, 'settings');
    expect(Math.abs((await scrollY(page)) - settings)).toBeLessThanOrEqual(5);

    // To a game and back: where one was, not where the heading is
    const game = section(page, 'which-disc').locator('xpath=..').getByRole('link').last();
    await game.scrollIntoViewIfNeeded();
    const before = await scrollY(page);
    await game.click();
    await expect(page.locator('.gp')).toBeVisible();
    await page.goBack();
    await expect(section(page, 'settings')).toBeAttached();
    await expect.poll(async () => Math.abs((await scrollY(page)) - before)).toBeLessThanOrEqual(5);
  });

  test('a link of another page leads to the section', async ({ page }) => {
    await open(page, addressOf(GAME));
    await page.getByRole('link', { name: /explained here/ }).click();
    await expect(page).toHaveURL(new RegExp(`${HOW}#words$`));
    await isShown(page, 'words');
  });

  test('the checksums of all games open and load', async ({ page }) => {
    await open(page, `${INSTALL}#checksums`);
    await isShown(page, 'checksums');
    await expect(page.getByRole('table', { name: /checksums/i })).toBeVisible();
  });
});
