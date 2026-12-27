// SPDX-License-Identifier: MIT
import { expect, test, type Page } from '@playwright/test';
import { HELP } from '../../src/data/help.ts';
import { sharedPicture } from '../../src/lib/shared.ts';
import { addressOf, INSTALL, open, place, scrollTo, scrollY, VIEWER_GAME } from './site.ts';

const viewer = (page: Page) => page.getByRole('dialog');
/** The second picture of the game: the first one of the row. */
const picture = (page: Page) => page.locator('.row button').first();
const steps = (page: Page) => page.evaluate(() => history.length);

test.beforeEach(async ({ page }) => {
  await open(page, addressOf(VIEWER_GAME));
});

test('Back closes only the viewer, and it opens again', async ({ page }) => {
  const address = page.url();
  const before = await steps(page);
  // Again and again, without waiting for anything in between
  for (let i = 0; i < 3; i++) {
    await picture(page).click();
    await page.evaluate(() => {
      history.back();
    });
    await expect(viewer(page)).toHaveCount(0);
  }
  await picture(page).click();
  await expect(viewer(page)).toBeVisible();
  expect(page.url()).toBe(address);
  expect(await steps(page)).toBe(before + 1);

  await page.goBack();
  await expect(viewer(page)).toHaveCount(0);
  expect(page.url()).toBe(address);
  await expect(picture(page)).toBeFocused();
});

test('Forward opens it again', async ({ page }) => {
  await picture(page).click();
  await expect(place(page)).toHaveText(/^Picture 2 /);
  await page.goBack();
  await expect(viewer(page)).toHaveCount(0);
  await page.goForward();
  await expect(place(page)).toHaveText(/^Picture 2 /);
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(viewer(page)).toHaveCount(0);
});

test('a reload keeps the picture, and closing goes back one step', async ({ page }) => {
  const address = page.url();
  await picture(page).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(place(page)).toHaveText(/^Picture 3 /);
  await page.reload();
  await expect(place(page)).toHaveText(/^Picture 3 /);
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(viewer(page)).toHaveCount(0);
  expect(page.url()).toBe(address);
  await picture(page).click();
  await expect(place(page)).toHaveText(/^Picture 2 /);
});

test('the page behind stays where it is', async ({ page, isMobile }) => {
  test.skip(isMobile, 'no mouse wheel');
  await scrollTo(page, 120);
  // Not click() of the element, which may scroll by itself
  await page.mouse.click(800, 400);
  await expect(viewer(page)).toBeVisible();
  // Over the picture, and over the dark area around the viewer
  for (const [x, y] of [
    [720, 450],
    [5, 5],
  ] as const) {
    await page.mouse.move(x, y);
    await page.mouse.wheel(0, 600);
  }
  // Two frames, in which a page that is not locked would have moved
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(resolve));
      }),
  );
  expect(await scrollY(page)).toBe(120);

  // A click there closes it
  await page.mouse.click(5, 5);
  await expect(viewer(page)).toHaveCount(0);
  expect(await scrollY(page)).toBe(120);
  // The page scrolls again. WebKit can drop a wheel step in the moment the viewer closes, so there are several
  await expect
    .poll(async () => {
      await page.mouse.wheel(0, 100);
      return scrollY(page);
    })
    .toBeGreaterThan(120);
});

test('the viewer fits on the screen', async ({ page }) => {
  await page.locator('.big').click();
  for (const size of [
    { width: 320, height: 568 },
    { width: 844, height: 390 },
    { width: 1440, height: 900 },
  ]) {
    await page.setViewportSize(size);
    for (const name of ['Previous', 'Next', 'Close']) {
      await expect(page.getByRole('button', { name })).toBeInViewport({ ratio: 1 });
    }
    await expect(viewer(page).locator('img')).toBeInViewport({ ratio: 0.99 });
  }
});

test('the controls do not overlap when the text is twice as large', async ({ page }) => {
  await page.addStyleTag({ content: 'html { font-size: 200% }' });
  await page.setViewportSize({ width: 320, height: 568 });
  await page.locator('.big').click();
  await expect(viewer(page)).toBeVisible();
  const wrong = await viewer(page)
    .locator('.vb')
    .evaluate((bar) => {
      const parts = [...bar.children].map((part) => {
        const words = document.createRange();
        words.selectNodeContents(part);
        return { name: part.textContent, box: part.getBoundingClientRect(), words };
      });
      const cut = parts.filter(({ box, words }) => {
        const { left, right } = words.getBoundingClientRect();
        return left < box.left - 1 || right > box.right + 1 || box.left < 0 || box.right > 320;
      });
      const covered = parts.filter(({ box: a }, i) =>
        parts
          .slice(i + 1)
          .some(
            ({ box: b }) =>
              a.left < b.right - 1 &&
              b.left < a.right - 1 &&
              a.top < b.bottom - 1 &&
              b.top < a.bottom - 1,
          ),
      );
      return [...cut, ...covered].map(({ name }) => name);
    });
  expect(wrong).toEqual([]);
  for (const name of ['Previous', 'Next', 'Close']) {
    await page.getByRole('button', { name }).click({ trial: true });
  }
});

test('at an address with a section the page behind does not jump to its heading', async ({
  page,
}) => {
  await open(page, `${INSTALL}#install`);
  await expect(page.locator('#install')).toBeFocused();
  // A set of pictures, so that there is a next one
  const opener = page.locator('.pic.many button').first();
  await opener.evaluate((element) => {
    element.scrollIntoView({ block: 'center' });
  });
  // click() scrolls by itself when it has to try again, on a slow machine: the place is taken after
  // a trial, and the real click goes to a point of the screen
  await opener.click({ trial: true });
  const before = await scrollY(page);
  expect(before).toBeGreaterThan(100);
  const box = await opener.boundingBox();
  if (!box) throw new Error('the picture is not drawn');
  const stays = async (what: string) => {
    expect(Math.abs((await scrollY(page)) - before), what).toBeLessThanOrEqual(1);
  };
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(place(page)).toHaveText(/^Picture 1 /);
  await stays('opened');
  await viewer(page).getByRole('button', { name: 'Next' }).click();
  await expect(place(page)).toHaveText(/^Picture 2 /);
  await stays('next picture');
  await viewer(page).getByRole('button', { name: 'Close' }).click();
  await expect(viewer(page)).toHaveCount(0);
  await stays('closed');
  await expect(opener).toBeFocused();
  expect(page.url()).toMatch(/#install$/);
});

for (const { t, pictures = [] } of HELP.flatMap((section) =>
  section.kind === 'install' ? section.steps : [],
)) {
  if (!pictures.some(({ full }) => full !== undefined)) continue;
  test(`Install, "${t}": the pictures follow each other, a part opens as a whole`, async ({
    page,
  }) => {
    await open(page, INSTALL);
    await page.getByRole('button', { name: pictures[0]?.alt ?? '', exact: true }).click();
    for (const [i, { name, full = name, alt, caption = alt }] of pictures.entries()) {
      if (i > 0) await viewer(page).getByRole('button', { name: 'Next', exact: true }).click();
      await expect(place(page)).toHaveText(new RegExp(`^Picture ${String(i + 1)} of `));
      await expect(place(page).locator('..')).toContainText(caption);
      // Screen readers hear what is to see, not only the caption
      const img = viewer(page).getByRole('img', { name: alt, exact: true });
      const { base, width, height } = sharedPicture(full);
      await expect
        .poll(() => img.evaluate((shown: HTMLImageElement) => shown.currentSrc))
        .toContain(`/img/${base}-`);
      const box = await img.boundingBox();
      if (!box) throw new Error('the picture is not drawn');
      expect(Math.abs(box.width / box.height - width / height)).toBeLessThan(0.05);
    }
  });
}
