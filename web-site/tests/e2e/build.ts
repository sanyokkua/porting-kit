// SPDX-License-Identifier: MIT
import { readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = join(import.meta.dirname, '../..');
/** What dist/ is made from. src/generated/ comes from games/ and screenshots/ on every check. */
const SOURCES = [
  'index.html',
  'package-lock.json',
  'vite.config.ts',
  'scripts/pages.ts',
  'public/favicon.svg',
  'games',
  'screenshots',
  'src',
];

/** The files first, then their folders: the time of a folder tells that a file in it was deleted. */
function sourcesIn(path: string): string[] {
  if (!statSync(path).isDirectory()) return [path];
  const inside = readdirSync(path)
    .filter((name) => name !== 'generated' && !name.startsWith('.'))
    .flatMap((name) => sourcesIn(join(path, name)));
  return [...inside, path];
}

/** The browser tests look at dist/: stops when it is missing, or when a source is newer. */
export function checkBuild(root = ROOT): void {
  // The last file that the build writes
  const built = statSync(join(root, 'dist/sitemap.xml'), { throwIfNoEntry: false })?.mtimeMs;
  if (built === undefined) {
    throw new Error('dist/ is missing or not complete: run "npm run build" first');
  }
  const newer = SOURCES.flatMap((name) => sourcesIn(join(root, name))).find(
    (path) => statSync(path).mtimeMs > built,
  );
  if (newer) {
    throw new Error(`dist/ is older than ${relative(root, newer)}: run "npm run build" first`);
  }
}
