// SPDX-License-Identifier: MIT
import { mkdir, mkdtemp, rm, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { checkBuild } from '../e2e/build.ts';

const SOURCES = [
  'index.html',
  'package-lock.json',
  'vite.config.ts',
  'scripts/pages.ts',
  'public/favicon.svg',
  'games/a.ts',
  'games/b.ts',
  'screenshots/a/logo.png',
  'src/pages/Home.tsx',
];
const FOLDERS = ['games', 'screenshots', 'screenshots/a', 'src', 'src/pages'];

let root: string;
const setTime = (path: string, second: number) => utimes(join(root, path), second, second);
async function write(path: string, second: number) {
  await mkdir(dirname(join(root, path)), { recursive: true });
  await writeFile(join(root, path), '');
  await setTime(path, second);
}

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'build-'));
  for (const file of SOURCES) await write(file, 1000);
  for (const folder of FOLDERS) await setTime(folder, 1000);
  await write('dist/sitemap.xml', 2000);
});
afterEach(() => rm(root, { recursive: true, force: true }));

const check = () => {
  checkBuild(root);
};

test('a build newer than its sources is fine, also when generated files are newer', async () => {
  await write('src/generated/games.json', 3000);
  await setTime('src', 1000);
  expect(check).not.toThrow();
});

test('a missing build is told', async () => {
  await rm(join(root, 'dist/sitemap.xml'));
  expect(check).toThrow('run "npm run build"');
});

test.each(SOURCES)('a newer %s is named', async (file) => {
  await setTime(file, 3000);
  expect(check).toThrow(`older than ${file}`);
});

test('a deleted source is noticed by its folder', async () => {
  await rm(join(root, 'games/b.ts'));
  expect(check).toThrow('older than games');
});
