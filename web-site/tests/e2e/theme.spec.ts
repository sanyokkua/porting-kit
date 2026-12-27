// SPDX-License-Identifier: MIT
import { expect, test, type Page } from '@playwright/test';
import sharp from 'sharp';
import { addressOf, GAME, HOME, open } from './site.ts';

const DARK_PAGE = 'rgb(12, 14, 18)';
const LIGHT_PAGE = 'rgb(237, 241, 245)';
const button = (page: Page) => page.getByRole('button', { name: 'Switch between light and dark' });
const expectPage = (page: Page, color: string) =>
  expect(page.locator('body')).toHaveCSS('background-color', color);

test('it follows the system until the button is pressed, and then stays', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await open(page, HOME);
  await expectPage(page, DARK_PAGE);
  await page.emulateMedia({ colorScheme: 'light' });
  await expectPage(page, LIGHT_PAGE);
  await button(page).click();
  await expectPage(page, DARK_PAGE);
  await page.reload();
  await expectPage(page, DARK_PAGE);
  await button(page).click();
  await expectPage(page, LIGHT_PAGE);
});

test('a stored dark theme is dark from the first frame', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.addInitScript(() => {
    localStorage.setItem('theme', 'dark');
  });
  // The site's own code does nothing yet: this is what one sees before it
  const CODE = /\/assets\/index-[^/]+\.js$/;
  await page.route(CODE, (route) => route.fulfill({ contentType: 'text/javascript', body: '' }));
  await page.goto(HOME);
  await expectPage(page, DARK_PAGE);
  expect(await page.locator('#root').innerHTML()).toBe('');
  const { channels } = await sharp(await page.screenshot()).stats();
  for (const { max } of channels.slice(0, 3)) expect(max).toBeLessThan(60);

  await page.unroute(CODE);
  await open(page, HOME);
  await expectPage(page, DARK_PAGE);
});

test('another tab follows', async ({ page, context }) => {
  const other = await context.newPage();
  for (const tab of [page, other]) {
    await tab.emulateMedia({ colorScheme: 'light' });
    await open(tab, HOME);
    await expectPage(tab, LIGHT_PAGE);
  }
  await button(page).click();
  await expectPage(other, DARK_PAGE);
  await button(other).click();
  await expectPage(page, LIGHT_PAGE);
});

test('a browser without light-dark() stays light and has no theme button', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  // A function that no browser knows takes its place
  await page.route(/\.css$/, async (route) => {
    const response = await route.fetch();
    const css = await response.text();
    expect(css).toContain('light-dark(');
    await route.fulfill({ response, body: css.replaceAll('light-dark(', 'no-such-function(') });
  });
  await open(page, addressOf(GAME));
  await expectPage(page, LIGHT_PAGE);
  await expect(page.locator('body')).toHaveCSS('color', 'rgb(21, 23, 26)');
  await expect(page.locator('.th')).toBeHidden();
});
