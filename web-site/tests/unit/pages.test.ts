// SPDX-License-Identifier: MIT
import { randomBytes } from 'node:crypto';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cleanup } from '@testing-library/react';
import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import {
  addresses,
  checkStartScripts,
  headFor,
  homeGame,
  makePreview,
  render,
  writePages,
  writePreviews,
} from '../../scripts/pages.ts';
import { GAMES, portOf } from '../../src/data/games.ts';
import { imagesOf, mainPicture } from '../../src/lib/images.ts';
import { GITHUB_URL, SITE_NAME, SITE_URL } from '../../src/site.ts';
import { open } from '../fixtures/open.tsx';

const TEMPLATE = await readFile(join(import.meta.dirname, '../../index.html'), 'utf8');
const [anyGame] = GAMES;
if (!anyGame) throw new Error('no game');
const { slug: SLUG, title: TITLE, platform: PLATFORM, text: TEXT } = anyGame;

let dist: string;
beforeEach(async () => {
  dist = await mkdtemp(join(tmpdir(), 'pages-'));
});
afterEach(async () => {
  cleanup();
  // Tried again: previews that are still being written when one fails
  await rm(dist, { recursive: true, force: true, maxRetries: 5 });
});

const read = (path: string) => readFile(join(dist, path), 'utf8');

describe('headFor', () => {
  test('a game has its title, its text, and full addresses', () => {
    expect(headFor(`/games/${SLUG}`)).toMatchObject({
      title: `${TITLE} (${PLATFORM}) for Mac | ${SITE_NAME}`,
      description: TEXT,
      image: `${SITE_URL}og/${SLUG}.jpg`,
      canonical: `${SITE_URL}games/${SLUG}/`,
    });
  });

  test('the home page is at the address of the site', () => {
    expect(headFor('/')).toMatchObject({ canonical: SITE_URL, image: `${SITE_URL}og/home.jpg` });
  });

  test('a game that does not exist is named', () => {
    expect(() => headFor('/games/nothing-here')).toThrow('nothing-here');
  });

  test('every title is the one that React sets on the page', async () => {
    for (const address of addresses()) {
      await open(address);
      expect(headFor(address).title, address).toBe(document.title);
      cleanup();
    }
  }, 30_000);
});

describe('render', () => {
  const head = {
    title: 'A "B" & <C>',
    description: "Tom's $& game",
    image: `${SITE_URL}og/a.jpg`,
    canonical: `${SITE_URL}a/?b&c`,
    note: { text: 'A & B', link: 'https://example.com/?a=1&b=2' },
  };

  test('escapes quotes and &', () => {
    const html = render(TEMPLATE, head);
    expect(html).toContain('<title>A &quot;B&quot; &amp; &lt;C&gt;</title>');
    expect(html).toContain('<meta name="description" content="Tom&#39;s $&amp; game" />');
    expect(html).toContain(
      '<meta property="og:title" content="A &quot;B&quot; &amp; &lt;C&gt;" />',
    );
    expect(html).toContain('<a href="https://example.com/?a=1&amp;b=2">');
  });

  test('adds the preview and the address, and keeps language and theme script', () => {
    const html = render(TEMPLATE, head);
    for (const part of [
      '<html lang="en">',
      "localStorage.getItem('theme')",
      `<link rel="canonical" href="${SITE_URL}a/?b&amp;c" />`,
      `<meta property="og:url" content="${SITE_URL}a/?b&amp;c" />`,
      `<meta property="og:image" content="${SITE_URL}og/a.jpg" />`,
      '<meta property="og:type" content="website" />',
      '<meta property="og:image:width" content="1200" />',
      '<meta property="og:image:height" content="630" />',
      '<meta property="og:image:alt"',
      '<meta name="twitter:card" content="summary_large_image" />',
    ]) {
      expect(html).toContain(part);
    }
    expect(html).not.toContain('noindex');
    expect(html.match(/<title>/g)).toHaveLength(1);
    expect(html.match(/<noscript>/g)).toHaveLength(1);
  });

  test('stops at a page that is rendered already', () => {
    expect(() => render(render(TEMPLATE, head), head)).toThrow('vite build');
  });

  test('stops when the template lacks a part', () => {
    expect(() => render('<html></html>', head)).toThrow('<title>');
  });
});

describe('writePages', () => {
  beforeEach(async () => {
    await writeFile(join(dist, 'index.html'), TEMPLATE);
    await writePages(dist);
  });

  test('writes one page per game plus three, 404.html and a sitemap of the same', async () => {
    const files = (await readdir(dist, { recursive: true })).filter((f) => f.endsWith('.html'));
    expect(files).toHaveLength(GAMES.length + 4);

    const listed = [...(await read('sitemap.xml')).matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
    const canonicals = await Promise.all(
      files
        .filter((file) => file !== '404.html')
        .map(async (file) => /rel="canonical" href="(.*?)"/.exec(await read(file))?.[1]),
    );
    expect(listed).toHaveLength(GAMES.length + 3);
    expect(listed.toSorted()).toEqual(canonicals.toSorted());
  });

  test('404.html is not for search engines and has no address of its own', async () => {
    const html = await read('404.html');
    expect(html).toContain('<meta name="robots" content="noindex" />');
    expect(html).toContain(`<title>Page not found | ${SITE_NAME}</title>`);
    expect(html).not.toContain('canonical');
  });

  test('without JavaScript a game is named and links to its repository', async () => {
    for (const game of GAMES) {
      const html = await read(`games/${game.slug}/index.html`);
      const noscript = /<noscript>([\s\S]*)<\/noscript>/.exec(html)?.[1];
      const { repo } = portOf(game);
      expect(noscript).toContain(`href="${repo ? `${GITHUB_URL}/${repo}` : GITHUB_URL}"`);
      expect(noscript).toContain('href="/porting-kit/"');
      const sent = new DOMParser().parseFromString(noscript ?? '', 'text/html').body.textContent;
      expect(sent).toContain(`${game.title} (${game.platform}) for Mac.`);
    }
  });

  test('without JavaScript the fixed pages link to GitHub, not to a page that is as empty', async () => {
    for (const page of ['index.html', 'how-it-works/index.html', 'install/index.html']) {
      const noscript = /<noscript>([\s\S]*)<\/noscript>/.exec(await read(page))?.[1];
      expect(noscript, page).toContain(`href="${GITHUB_URL}"`);
      expect(noscript, page).not.toContain('All games</a>');
    }
  });
});

describe('checkStartScripts', () => {
  const page = `<script type="module" crossorigin src="/porting-kit/assets/a.js"></script>
    <link rel="modulepreload" crossorigin href="/porting-kit/assets/b.js">`;
  const otherOrder = `<script src="/porting-kit/assets/a.js" type="module"></script>
    <link crossorigin href="/porting-kit/assets/b.js" rel="modulepreload" />`;

  async function build(second: Buffer | string, html = page) {
    await mkdir(join(dist, 'assets'), { recursive: true });
    await writeFile(join(dist, 'index.html'), html);
    await writeFile(join(dist, 'assets/a.js'), 'const a = 1;');
    await writeFile(join(dist, 'assets/b.js'), second);
    await writeFile(join(dist, 'assets/later.js'), randomBytes(200_000));
  }

  test('counts what the first page loads, gzipped, and nothing that comes later', async () => {
    await build('const b = 2;');
    expect(await checkStartScripts(dist)).toBeLessThan(100);
  });

  test.each([page, otherOrder])('fails over 130 KB, in any order of attributes', async (html) => {
    await build(randomBytes(131_000), html);
    await expect(checkStartScripts(dist)).rejects.toThrow('130 KB');
  });

  test('fails when it finds no script', async () => {
    await writeFile(join(dist, 'index.html'), TEMPLATE.replace(/<script[\s\S]*<\/script>/, ''));
    await expect(checkStartScripts(dist)).rejects.toThrow('no script');
  });
});

test('a preview is a 1200 x 630 JPEG with the whole picture on a darkened one', async () => {
  const source = join(dist, 'logo.png');
  const target = join(dist, 'og.jpg');
  await sharp({ create: { width: 320, height: 242, channels: 3, background: '#ffffff' } })
    .png()
    .toFile(source);
  await makePreview(source, target);

  const { data, info } = await sharp(target).raw().toBuffer({ resolveWithObject: true });
  expect(info).toMatchObject({ width: 1200, height: 630 });
  const light = (x: number, y: number) => data[(y * info.width + x) * info.channels] ?? 0;
  expect(light(600, 315)).toBeGreaterThan(240);
  // Twice its size at most: 640 x 484 in the middle
  expect(light(290, 80)).toBeGreaterThan(240);
  expect(light(270, 315)).toBeLessThan(160);
  expect(light(600, 60)).toBeLessThan(160);
});

describe('the preview of the home page', () => {
  const others = GAMES.filter(({ slug }) => slug !== homeGame().slug);

  test('falls back to the first game with a logo', () => {
    expect(homeGame(others)).toBe(others.find(({ slug }) => imagesOf(slug).logo));
  });

  test('is there even when no game has a logo', () => {
    const plain = others.slice(0, 1);
    const pictures = imagesOf(plain[0]?.slug ?? '');
    const { logo } = pictures;
    try {
      pictures.logo = null;
      expect(homeGame(plain)).toBe(plain[0]);
    } finally {
      pictures.logo = logo;
    }
  });
});

test('a missing picture of a preview is named by its game', async () => {
  const [missing, ...others] = GAMES;
  if (!missing) throw new Error('no game');
  const picture = await sharp({
    create: { width: 16, height: 10, channels: 3, background: '#808080' },
  })
    .webp()
    .toBuffer();
  for (const { slug } of [homeGame(), ...others]) {
    const { base, width } = mainPicture(slug);
    const file = join(dist, 'img', `${base}-${String(width)}.webp`);
    await mkdir(join(file, '..'), { recursive: true });
    await writeFile(file, picture);
  }
  await expect(writePreviews(dist)).rejects.toThrow(`preview of ${missing.slug}`);
}, 30_000);
