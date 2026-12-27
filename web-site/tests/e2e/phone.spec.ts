// SPDX-License-Identifier: MIT
import { expect, test, type Page } from '@playwright/test';
import { GAMES } from '../../src/data/games.ts';
import { HELP } from '../../src/data/help.ts';
import { cutOff, smallTargets } from './layout.ts';
import {
  addressOf,
  GAME,
  HOME,
  HOW,
  INSTALL,
  isReleased,
  KINDS,
  open,
  place,
  SAMPLES,
  VIEWER_GAME,
} from './site.ts';

const UPRIGHT = [
  { width: 320, height: 568 },
  { width: 390, height: 664 },
];
const SIDEWAYS = [
  { width: 844, height: 390 },
  { width: 667, height: 375 },
];
const MENUS = ['Series', 'Genre', 'Year', 'Status'];
const bar = (page: Page) => page.getByRole('navigation', { name: 'Main' });
const download = (page: Page) => page.locator('.pan').getByRole('link', { name: /^Download/ });

/** What lies on top at the middle of the element belongs to it, so a tap reaches it. */
const isOnTop = (element: Element) => {
  const { x, y, width, height } = element.getBoundingClientRect();
  return element.contains(document.elementFromPoint(x + width / 2, y + height / 2));
};

for (const address of KINDS) {
  test(`${address}: everything to tap is 44 px or more`, async ({ page }) => {
    await open(page, address);
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 664 });
      expect(await page.evaluate(smallTargets), String(width)).toEqual([]);
    }
  });
}

test('the buttons of the menus and of the viewer are 44 px or more', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await open(page, `${HOME}?q=nfs`);
  for (const name of MENUS) {
    await page.getByRole('button', { name, exact: true }).tap();
    await expect(page.getByRole('group', { name })).toBeVisible();
    expect(await page.evaluate(smallTargets), name).toEqual([]);
  }
  await open(page, addressOf(GAME));
  await page.locator('.big').tap();
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(await page.evaluate(smallTargets), 'viewer').toEqual([]);
});

for (const size of [...UPRIGHT, ...SIDEWAYS]) {
  test(`every filter menu is on the screen at ${String(size.width)} x ${String(size.height)}`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    await open(page, HOME);
    for (const name of MENUS) {
      await page.getByRole('button', { name, exact: true }).tap();
      const menu = page.getByRole('group', { name });
      await expect(menu).toBeInViewport({ ratio: 1 });
      const bottom = await menu.evaluate((element) => element.getBoundingClientRect().bottom);
      const [barTop, isFixed] = await bar(page).evaluate((element) => [
        element.getBoundingClientRect().top,
        getComputedStyle(element.parentElement ?? element).position === 'fixed',
      ]);
      // Sideways the bar is part of the page, above the menus
      expect(isFixed).toBe(UPRIGHT.includes(size));
      if (isFixed) expect(bottom, name).toBeLessThanOrEqual(barTop);
      const last = menu.getByRole('button').last();
      await last.scrollIntoViewIfNeeded();
      expect(await last.evaluate(isOnTop), `${name}, last choice`).toBe(true);
    }
  });
}

for (const { game, tag } of GAMES.filter(isReleased).map((game) => ({
  game,
  tag: SAMPLES.includes(game) ? [] : '@every',
}))) {
  test(`${game.slug}: held sideways, the bar leaves Download free`, { tag }, async ({ page }) => {
    await open(page, addressOf(game));
    for (const size of SIDEWAYS) {
      await page.setViewportSize(size);
      await expect(download(page)).toBeInViewport({ ratio: 1 });
      expect(await download(page).evaluate(isOnTop)).toBe(true);
      const [button, menu] = [await download(page).boundingBox(), await bar(page).boundingBox()];
      if (!button || !menu) throw new Error('Download or the bar is not drawn');
      expect(menu.y + menu.height <= button.y || menu.y >= button.y + button.height).toBe(true);
    }
  });
}

for (const { address, isOffered } of [
  ...[HOME, HOW, INSTALL].map((page) => ({ address: page, isOffered: false })),
  ...SAMPLES.map((game) => ({ address: addressOf(game), isOffered: isReleased(game) })),
]) {
  test(`${address}: nothing is cut off when the text is twice as large`, async ({ page }) => {
    await open(page, address);
    await page.addStyleTag({ content: 'html { font-size: 200% }' });
    for (const size of [...UPRIGHT, ...SIDEWAYS, { width: 1440, height: 900 }]) {
      await page.setViewportSize(size);
      expect(await page.evaluate(cutOff), String(size.width)).toEqual([]);
      await expect(download(page)).toHaveCount(isOffered ? 1 : 0);
      // Only looks whether a click would arrive: the link leads to GitHub
      if (isOffered) await download(page).click({ trial: true });
    }
  });
}

test('the first game is on the first screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, HOME);
  const card = await page.getByRole('main').getByRole('article').first().boundingBox();
  const menu = await bar(page).boundingBox();
  if (!card || !menu) throw new Error('the first card or the bar is not drawn');
  expect(card.y).toBeLessThan(menu.y);
});

test('a path to copy is broken between its words, not inside one', async ({ page }) => {
  await open(page, INSTALL);
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 664 });
    const broken = await page.locator('.pth code').evaluateAll((paths) =>
      paths.flatMap((path) => {
        const words: string[] = [];
        const texts = document.createTreeWalker(path, NodeFilter.SHOW_TEXT);
        while (texts.nextNode()) {
          for (const { 0: word, index } of (texts.currentNode.nodeValue ?? '').matchAll(/\w+/g)) {
            const range = document.createRange();
            range.setStart(texts.currentNode, index);
            range.setEnd(texts.currentNode, index + word.length);
            const lines = new Set([...range.getClientRects()].map(({ top }) => top));
            if (lines.size > 1) words.push(word);
          }
        }
        return words;
      }),
    );
    expect(broken, String(width)).toEqual([]);
  }
});

test('a table that became a list still has its columns for screen readers', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await open(page, INSTALL);
  const [discs] = HELP.flatMap((section) => (section.kind === 'discs' ? [section] : []));
  if (!discs) throw new Error('no table of the discs');
  const table = page.getByRole('table', { name: discs.title });
  await expect(table.getByRole('columnheader')).toHaveText(discs.head);
  // The word on the screen in front of each cell is not read again
  const row = table.getByRole('row').nth(1);
  await expect(row.getByRole('cell')).toHaveCount(discs.head.length - 1);
  for (const word of discs.head.slice(1)) {
    await expect(row.getByRole('cell', { name: new RegExp(`^${word}`) })).toHaveCount(0);
  }
  const shown = await row
    .getByRole('cell')
    .first()
    .evaluate((cell) => getComputedStyle(cell, '::before').content);
  expect(shown).toContain(discs.head[1] ?? '');
});

test('a swipe changes the picture, a short or upright one does not', async ({
  page,
  browserName,
}) => {
  await open(page, addressOf(VIEWER_GAME));
  await page.locator('.row button').first().tap();
  await expect(place(page)).toHaveText(/^Picture 2 /);
  const box = await page.getByRole('dialog').locator('img').boundingBox();
  if (!box) throw new Error('the picture is not drawn');
  const from = { x: box.x + box.width / 2, y: box.y + box.height / 2 };

  const swipe = async (dx: number, dy: number) => {
    const points = [0, 0.25, 0.5, 0.75, 1].map((part) => ({
      x: from.x + dx * part,
      y: from.y + dy * part,
    }));
    if (browserName === 'chromium') {
      // A real touch, which the browser could also take for scrolling
      const devtools = await page.context().newCDPSession(page);
      for (const [i, point] of points.entries()) {
        const type = i === 0 ? 'touchStart' : 'touchMove';
        await devtools.send('Input.dispatchTouchEvent', { type, touchPoints: [point] });
      }
      await devtools.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await devtools.detach();
      return;
    }
    // Playwright has no swipe for the other browsers, only the events of one
    const img = page.getByRole('dialog').locator('img');
    for (const [i, { x, y }] of points.entries()) {
      const touches = [{ identifier: 0, clientX: x, clientY: y }];
      await img.dispatchEvent(i === 0 ? 'touchstart' : 'touchmove', {
        touches,
        changedTouches: touches,
        targetTouches: touches,
      });
    }
    const [end] = points.slice(-1);
    await img.dispatchEvent('touchend', {
      touches: [],
      changedTouches: [{ identifier: 0, clientX: end?.x, clientY: end?.y }],
      targetTouches: [],
    });
  };

  await swipe(-120, 10);
  await expect(place(page)).toHaveText(/^Picture 3 /);
  await swipe(120, 10);
  await expect(place(page)).toHaveText(/^Picture 2 /);
  await swipe(-30, 0);
  await swipe(-60, -90);
  // The next one counts from the same picture, so the two before changed nothing
  await swipe(-120, 0);
  await expect(place(page)).toHaveText(/^Picture 3 /);
});

test('held sideways, everything keeps clear of the notch', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'only Chromium can pretend to have a notch');
  const NOTCH = 59;
  const devtools = await page.context().newCDPSession(page);
  await devtools.send('Emulation.setSafeAreaInsetsOverride', {
    insets: { left: NOTCH, right: NOTCH, bottom: 21 },
  });
  await page.setViewportSize({ width: 844, height: 390 });
  for (const address of [HOME, HOW, INSTALL, addressOf(GAME)]) {
    await open(page, address);
    const under = await page.evaluate((notch) => {
      const inRow = (element: Element) => element.closest('.row') !== null;
      return [...document.querySelectorAll('h1, h2, h3, p, a, button, input, img, dd')]
        .filter((element) => element.checkVisibility() && !inRow(element))
        .filter((element) => !element.matches('.vh, .skip'))
        .filter((element) => {
          const { left, right } = element.getBoundingClientRect();
          // The text at the end of the page keeps clear by its padding
          const { paddingLeft, paddingRight } = getComputedStyle(element);
          const [before, after] =
            element.localName === 'p'
              ? [parseFloat(paddingLeft), parseFloat(paddingRight)]
              : [0, 0];
          return left + before < notch || right - after > innerWidth - notch;
        })
        .map((element) => `${element.localName} ${element.textContent.slice(0, 40)}`);
    }, NOTCH);
    expect(under, address).toEqual([]);
  }
});
