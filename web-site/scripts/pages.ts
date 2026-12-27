// SPDX-License-Identifier: MIT
// Turns the built dist/ into one HTML file per page, with preview pictures, 404.html and
// sitemap.xml, and checks the size of the first download.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { gzipSync } from 'node:zlib';
import sharp from 'sharp';
import { GAMES, gameBySlug, portOf } from '../src/data/games.ts';
import { HELP_INTRO } from '../src/data/help.ts';
import { HOW_INTRO } from '../src/data/how.ts';
import type { Game, Pic, Text } from '../src/data/types.ts';
import shared from '../src/generated/shared.json' with { type: 'json' };
import { gameTitle } from '../src/lib/format.ts';
import { imagesOf, mainPicture } from '../src/lib/images.ts';
import { GITHUB_URL, PAGES, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '../src/site.ts';

const DIST = join(import.meta.dirname, '../dist');
const BASE = new URL(SITE_URL).pathname;
/** The first choice of homeGame(). */
const HOME_GAME = 'need-for-speed-underground-2-xbox';
const PREVIEW = { width: 1200, height: 630 };
/** Small logos are enlarged this much at most. */
const MAX_SCALE = 2;
const MAX_SCRIPT_BYTES = 130_000;

export interface Head {
  title: string;
  description: string;
  image: string;
  /** Left out for a page that has no address of its own. */
  canonical?: string;
  /** What a browser without JavaScript shows. `home`: also a link to the overview. */
  note: { text: string; link: string; home?: boolean };
}

type Page = Head & { canonical: string };

const titled = (title: string) => `${title} | ${SITE_NAME}`;
const plainText = (text: Text) =>
  typeof text === 'string'
    ? text
    : text.map((part) => (typeof part === 'string' ? part : Object.values(part).join(''))).join('');

/** Every address of the site, as React Router knows it. */
export function addresses(): string[] {
  const fixed = ['/', `/${PAGES.how}`, `/${PAGES.install}`];
  return [...fixed, ...GAMES.map(({ slug }) => `/games/${slug}`)];
}

/** The name of the preview picture of an address. */
const previewName = (address: string) =>
  address.startsWith('/games/') ? address.slice('/games/'.length) : 'home';

export function headFor(address: string): Page {
  const image = `${SITE_URL}og/${previewName(address)}.jpg`;
  // GitHub Pages serves the folder of a page with a slash at the end
  const canonical = address === '/' ? SITE_URL : `${SITE_URL}${address.slice(1)}/`;
  const fixed = (title: string, description: string): Page => ({
    title: titled(title),
    description,
    image,
    canonical,
    note: { text: `${title}. All games are listed on GitHub.`, link: GITHUB_URL },
  });
  if (address === '/') return fixed('Games', SITE_DESCRIPTION);
  if (address === `/${PAGES.how}`) return fixed('How it works', HOW_INTRO.b);
  if (address === `/${PAGES.install}`) return fixed('Install and help', plainText(HELP_INTRO.b));

  const slug = previewName(address);
  const game = gameBySlug(slug);
  if (!game?.text) throw new Error(`no game "${slug}", or it has no text`);
  const { repo } = portOf(game);
  return {
    title: titled(gameTitle(game)),
    description: game.text,
    image,
    canonical,
    note: {
      text: `${gameTitle(game)}. ${game.text}`,
      link: repo ? `${GITHUB_URL}/${repo}` : GITHUB_URL,
      home: true,
    },
  };
}

const ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};
const escape = (text: string) => text.replace(/[&<>"']/g, (sign) => ENTITIES[sign] ?? sign);

function replace(html: string, part: RegExp, name: string, value: string): string {
  if (!part.test(html)) throw new Error(`the template has no ${name}`);
  // A function, so that "$" in the value stays
  return html.replace(part, () => value);
}

/** The built index.html with the head and the noscript text of one page. */
export function render(template: string, head: Head): string {
  // A second run over the same dist/ would add every tag twice
  if (template.includes('property="og:')) throw new Error('the page is done, run vite build first');
  const meta = (key: 'name' | 'property', name: string, content: string) =>
    `<meta ${key}="${name}" content="${escape(content)}" />`;
  const { canonical, note } = head;
  const tags = [
    meta('property', 'og:type', 'website'),
    meta('property', 'og:title', head.title),
    meta('property', 'og:description', head.description),
    ...(canonical
      ? [
          meta('property', 'og:url', canonical),
          `<link rel="canonical" href="${escape(canonical)}" />`,
        ]
      : [meta('name', 'robots', 'noindex')]),
    meta('property', 'og:image', head.image),
    meta('property', 'og:image:width', String(PREVIEW.width)),
    meta('property', 'og:image:height', String(PREVIEW.height)),
    meta('property', 'og:image:alt', head.title),
    meta('name', 'twitter:card', 'summary_large_image'),
  ];
  let html = replace(
    template,
    /<title>[^<]*<\/title>/,
    '<title>',
    `<title>${escape(head.title)}</title>`,
  );
  html = replace(
    html,
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
    'description',
    meta('name', 'description', head.description),
  );
  html = replace(
    html,
    /<noscript>[\s\S]*?<\/noscript>/,
    '<noscript>',
    `<noscript><p>${escape(note.text)}</p><p><a href="${escape(note.link)}">On GitHub</a>${note.home ? ` · <a href="${BASE}">All games</a>` : ''}</p></noscript>`,
  );
  return replace(html, /<\/head>/, '</head>', `  ${tags.join('\n    ')}\n  </head>`);
}

async function write(path: string, content: string): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, content);
}

/** One index.html per address, 404.html and sitemap.xml, from the built dist/index.html. */
export async function writePages(dist: string): Promise<void> {
  const template = await readFile(join(dist, 'index.html'), 'utf8');
  const pages = addresses().map((address) => {
    try {
      return { address, head: headFor(address) };
    } catch (cause) {
      throw new Error(`pages: ${address}: ${String(cause)}`, { cause });
    }
  });
  for (const { address, head } of pages) {
    await write(join(dist, address, 'index.html'), render(template, head));
  }

  // GitHub Pages shows it for every address that has no file
  const missing = 'This page does not exist';
  await write(
    join(dist, '404.html'),
    render(template, {
      title: titled('Page not found'),
      description: `${missing}.`,
      image: headFor('/').image,
      note: { text: `${missing}.`, link: GITHUB_URL, home: true },
    }),
  );

  const urls = pages.map(({ head }) => `  <url><loc>${head.canonical}</loc></url>\n`).join('');
  await write(
    join(dist, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}</urlset>\n`,
  );
}

/** The whole picture in the middle of a blurred, darkened copy of itself. */
export async function makePreview(source: string, target: string): Promise<void> {
  const { width, height } = (await sharp(source).metadata()).autoOrient;
  const scale = Math.min(MAX_SCALE, PREVIEW.width / width, PREVIEW.height / height);
  const front = await sharp(source)
    .autoOrient()
    .resize(Math.round(width * scale), Math.round(height * scale))
    .png({ compressionLevel: 0 })
    .toBuffer();
  const back = await sharp(source)
    .autoOrient()
    .resize(PREVIEW.width, PREVIEW.height, { fit: 'cover' })
    .flatten()
    .blur(24)
    .modulate({ brightness: 0.45 })
    .png({ compressionLevel: 0 })
    .toBuffer();
  await mkdir(dirname(target), { recursive: true });
  await sharp(back)
    .composite([{ input: front }])
    .jpeg({ quality: 80 })
    .toFile(target);
}

/** The game that stands for the site while screenshots/_shared has no "social" picture. */
export function homeGame(games = GAMES): Game {
  const game =
    games.find(({ slug }) => slug === HOME_GAME) ??
    games.find(({ slug }) => imagesOf(slug).logo) ??
    games[0];
  if (!game) throw new Error('no game');
  return game;
}

/** The preview pictures, dist/og/, from the pictures that are already in dist/img/. */
export async function writePreviews(dist: string): Promise<void> {
  const { social } = shared as Partial<Record<string, Pic>>;
  await Promise.all(
    ['/', ...GAMES.map(({ slug }) => `/games/${slug}`)].map(async (address) => {
      const name = previewName(address);
      try {
        const pic = name === 'home' ? (social ?? mainPicture(homeGame().slug)) : mainPicture(name);
        const source = join(dist, 'img', `${pic.base}-${String(pic.width)}.webp`);
        await makePreview(source, join(dist, 'og', `${name}.jpg`));
      } catch (cause) {
        throw new Error(`pages: preview of ${name}: ${String(cause)}`, { cause });
      }
    }),
  );
}

/**
 * The gzipped size of the JavaScript that the first page loads: the entry and what it imports
 * statically, which Vite lists as modulepreload. Too much of it fails the build.
 */
export async function checkStartScripts(dist: string): Promise<number> {
  const html = await readFile(join(dist, 'index.html'), 'utf8');
  const files = [...html.matchAll(/<(?:script|link)\b[^>]*>/g)]
    .filter(([tag]) => tag.startsWith('<script') || /\brel="modulepreload"/.test(tag))
    .flatMap(([tag]) => /\b(?:src|href)="([^"]+\.js)"/.exec(tag)?.[1] ?? [])
    .map((url) => url.replace(BASE, ''));
  if (files.length === 0) throw new Error('pages: index.html has no script');

  let total = 0;
  for (const file of files) total += gzipSync(await readFile(join(dist, file))).length;
  if (total > MAX_SCRIPT_BYTES) {
    throw new Error(
      `pages: the first page loads ${(total / 1000).toFixed(1)} KB of JavaScript (gzipped), the limit is 130 KB. Load more of it with lazy() in src/routes.ts.`,
    );
  }
  return total;
}

async function main(): Promise<void> {
  const bytes = await checkStartScripts(DIST);
  await writePreviews(DIST);
  await writePages(DIST);
  console.log(
    `pages: ${String(addresses().length)} pages, first JavaScript ${(bytes / 1000).toFixed(1)} KB gzipped`,
  );
}

if (import.meta.main) await main();
