// SPDX-License-Identifier: MIT
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import sharp from 'sharp';
import { GAMES } from '../../src/data/games.ts';
import type { Game } from '../../src/data/types.ts';
import { imagesOf } from '../../src/lib/images.ts';
import { contrasts } from './contrast.ts';
import {
  addressOf,
  GAME,
  hasLogo,
  HOME,
  INSTALL,
  isReleased,
  KINDS,
  open,
  scrollTo,
} from './site.ts';

const THEMES = ['light', 'dark'] as const;

async function violations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  return violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ html }) => html).join(' ')}`);
}

for (const colorScheme of THEMES) {
  test.describe(colorScheme, () => {
    test.use({ colorScheme });

    for (const address of KINDS) {
      test(`${address} has no violation`, async ({ page }) => {
        await open(page, address);
        expect(await violations(page)).toEqual([]);
      });
    }

    test('neither have a menu, a filter without a result, the viewer and the checksums', async ({
      page,
    }) => {
      await open(page, `${HOME}?platform=PC`);
      await page.getByRole('button', { name: 'Year', exact: true }).click();
      await expect(page.getByRole('group', { name: 'Year' })).toBeVisible();
      expect(await violations(page), 'menu').toEqual([]);

      await open(page, `${HOME}?q=no+such+game`);
      expect(await violations(page), 'no result').toEqual([]);

      await open(page, addressOf(GAME));
      await page.locator('.big').click();
      await expect(page.getByRole('dialog')).toBeVisible();
      expect(await violations(page), 'viewer').toEqual([]);

      await open(page, `${INSTALL}#checksums`);
      await expect(page.getByRole('table', { name: /checksums/i })).toBeVisible();
      expect(await violations(page), 'checksums').toEqual([]);
    });
  });
}

test.describe('text on glass is readable, measured from pixels', () => {
  /** The games with the darkest and the brightest main picture. */
  const extremes = async (): Promise<Game[]> => {
    const measured = await Promise.all(
      GAMES.map(async (game) => {
        const { blur } = imagesOf(game.slug);
        const { channels } = await sharp(Buffer.from(blur.split(',')[1] ?? '', 'base64')).stats();
        return { game, light: channels.slice(0, 3).reduce((sum, { mean }) => sum + mean, 0) };
      }),
    );
    measured.sort((a, b) => a.light - b.light);
    return [measured[0], measured.at(-1)].flatMap((entry) => (entry ? [entry.game] : []));
  };
  /** Brings the first of them to the middle of the screen. */
  const show = (page: Page, selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((element) => {
        element.scrollIntoView({ block: 'center' });
      });
  const tooLow = async (page: Page, selector: string) => {
    const found = await contrasts(page, selector);
    expect(found, `no text in ${selector}`).not.toEqual([]);
    return found.filter(({ ratio }) => ratio < 4.5);
  };

  for (const colorScheme of THEMES) {
    test(`${colorScheme}: bar, sidebar and panel over the brightest and the darkest game`, async ({
      page,
      isMobile,
      browserName,
    }) => {
      test.skip(browserName !== 'chromium', 'other browsers leave the blur out of screenshots');
      await page.emulateMedia({ colorScheme });
      for (const game of await extremes()) {
        await open(page, addressOf(game));
        await page.locator('.big img').evaluate((img: HTMLImageElement) => img.decode());
        for (const part of ['.pan', '.st', '.fx', '.info']) {
          await show(page, part);
          expect(await tooLow(page, part), `${game.slug}, ${part}`).toEqual([]);
        }
        // On phones there is no sidebar, and the bar is solid
        if (isMobile) continue;
        expect(await tooLow(page, '.side'), `${game.slug}, sidebar`).toEqual([]);
        for (const y of [0, 60, 200, 400]) {
          await scrollTo(page, y);
          expect(await tooLow(page, '.top'), `${game.slug}, bar at ${String(y)}`).toEqual([]);
        }
      }
    });

    test(`${colorScheme}: a button under the mouse`, async ({ page, isMobile }) => {
      test.skip(isMobile, 'no mouse');
      await page.emulateMedia({ colorScheme });
      const game = GAMES.find(isReleased);
      test.skip(!game, 'no game to download');
      if (!game) return;
      await open(page, addressOf(game));
      for (const name of [/^Download/, /on GitHub$/]) {
        const button = page.locator('.pan').getByRole('link', { name });
        const before = await button.evaluate((link) => getComputedStyle(link).backgroundColor);
        await button.hover();
        await expect(button).not.toHaveCSS('background-color', before);
        expect(await tooLow(page, '.pan .btn:hover')).toEqual([]);
      }
    });

    test(`${colorScheme}: the title over the picture of a game without a logo`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme });
      const games = GAMES.filter((game) => !hasLogo(game));
      test.skip(games.length === 0, 'every game has a logo');
      await open(page, HOME);
      const cards = page.locator('.wm');
      await expect(cards).toHaveCount(games.length);
      for (const card of await cards.all()) {
        await card.scrollIntoViewIfNeeded();
        await card.locator('img').evaluate((img: HTMLImageElement) => img.decode());
      }
      for (let i = 0; i < games.length; i++) {
        await cards.nth(i).evaluate((card) => {
          card.scrollIntoView({ block: 'center' });
        });
        expect(await tooLow(page, '.wm')).toEqual([]);
      }
    });

    test(`${colorScheme}: the text of the overview on the coloured backdrop`, async ({
      page,
      isMobile,
    }) => {
      await page.emulateMedia({ colorScheme });
      // With a choice made and one in the open menu: they have colours of their own
      await open(
        page,
        `${HOME}?${new URLSearchParams({ platform: GAME.platform, genre: GAME.genre }).toString()}`,
      );
      const check = async (part: string) => {
        await show(page, part);
        expect(await tooLow(page, part), part).toEqual([]);
      };
      for (const part of ['.ov h1', '.ov .in', '.fc-platform', '.dds > .dd > button', '.ov .tot']) {
        await check(part);
      }
      if (isMobile) await check('.ov .phone');
      // It covers the lines below it, so it comes last
      await page.getByRole('button', { name: /^Genre/ }).click();
      await check('.dd .fc');
    });
  }
});
