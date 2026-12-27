// SPDX-License-Identifier: MIT
import { expect, test } from '@playwright/test';
import { addressOf, GAME, heading, KINDS, open } from './site.ts';

test('a visit asks no other site and leaves only the theme behind', async ({ page, context }) => {
  const asked = new Set<string>();
  context.on('request', (request) => asked.add(new URL(request.url()).host));
  for (const address of KINDS) {
    await open(page, address);
    // Down to the end, for what loads late
    await page.keyboard.press('End');
    await page.getByRole('contentinfo').scrollIntoViewIfNeeded();
    await page.waitForLoadState('networkidle');
  }
  await page.getByRole('button', { name: 'Switch between light and dark' }).click();

  expect([...asked]).toEqual([new URL(page.url()).host]);
  expect(await context.cookies()).toEqual([]);
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual(['theme']);
  // React Router keeps the scroll places until the tab is closed
  expect(await page.evaluate(() => Object.keys(sessionStorage))).toEqual([
    'react-router-scroll-positions',
  ]);
});

test('the site works when the browser blocks storage', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    for (const name of ['localStorage', 'sessionStorage']) {
      Object.defineProperty(window, name, {
        get: () => {
          throw new DOMException('blocked by the test', 'SecurityError');
        },
      });
    }
  });
  await page.emulateMedia({ colorScheme: 'light' });
  await open(page, addressOf(GAME));
  const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const light = await background();
  await page.getByRole('button', { name: 'Switch between light and dark' }).click();
  await expect.poll(background).not.toBe(light);

  await page.getByRole('link', { name: 'How it works' }).click();
  await expect(heading(page)).toHaveText(/becomes a Mac app/);
  await page.goBack();
  await expect(heading(page)).toHaveText(GAME.title);
  expect(errors).toEqual([]);
});

test.describe('Copy', () => {
  test('selects the text when the browser does not allow copying', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: () => Promise.reject(new DOMException('', 'NotAllowedError')) },
      });
    });
    await open(page, addressOf(GAME));
    const row = page.locator('.ck > div').first();
    await row.getByRole('button').click();
    await expect(row.getByRole('button')).toHaveText('Selected, press ⌘C');
    await expect(row.getByRole('status')).toHaveText('Selected, press Command C to copy');
    const value = await row.locator('dd > span').first().textContent();
    expect(await page.evaluate(() => getSelection()?.toString())).toBe(value);
  });

  test('puts the checksum on the clipboard', async ({ page, context, browserName }) => {
    test.skip(browserName !== 'chromium', 'only Chromium lets a test read the clipboard');
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await open(page, addressOf(GAME));
    const row = page.locator('.ck > div').first();
    await row.getByRole('button').click();
    await expect(row.getByRole('button')).toHaveText('Copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      await row.locator('dd > span').first().textContent(),
    );
  });
});
