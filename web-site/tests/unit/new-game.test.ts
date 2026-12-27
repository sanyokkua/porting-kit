// SPDX-License-Identifier: MIT
// @vitest-environment node
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import prettier from 'prettier';
import ts from 'typescript';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { checkContent } from '../../scripts/content.ts';
import { newGame, type NewGameOptions } from '../../scripts/new-game.ts';
import type { GameEntry, Port } from '../../src/data/types.ts';

const SITE = join(import.meta.dirname, '../..');
const SLUG = 'star-taxi-xbox';
const GAME = `games/${SLUG}.ts`;
const CAPTIONS = `screenshots/${SLUG}/captions.json`;
const PORTS_FILE = 'games/_ports.ts';

const OPTIONS = {
  slug: SLUG,
  title: "Star Taxi: Driver's Night",
  platform: 'Xbox',
  port: 'star-taxi',
  repo: 'star-taxi-xbox-port',
};
const WITHOUT_REPO = { slug: SLUG, title: OPTIONS.title, platform: 'Xbox', port: 'star-taxi' };

/** Not the real list, so that no port of the site can disturb these tests. */
const PORTS_TEXT = `// SPDX-License-Identifier: MIT
import type { Port } from '../src/data/types.ts';

export const PORTS: Port[] = [
  { id: 'known', repo: 'known-port' },
];
`;

let root = '';
const load = createRequire(import.meta.url);
const read = (file: string) => readFileSync(join(root, file), 'utf8');
const entry = () => (load(join(root, GAME)) as { default: GameEntry }).default;
const snapshot = () => [
  ...readdirSync(root, { recursive: true }).map(String).sort(),
  read(PORTS_FILE),
];

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'new-game-'));
  mkdirSync(join(root, 'games'));
  mkdirSync(join(root, 'screenshots'));
  writeFileSync(join(root, PORTS_FILE), PORTS_TEXT);
});
afterEach(() => {
  rmSync(root, { recursive: true });
});

/** The compiler's messages about the new files, with the rules of the site. */
function typeErrors(): string[] {
  symlinkSync(join(SITE, 'src'), join(root, 'src'));
  const { config } = ts.readConfigFile(join(SITE, 'tsconfig.json'), (path) =>
    ts.sys.readFile(path),
  ) as { config: { compilerOptions: object } };
  const { options } = ts.convertCompilerOptionsFromJson(
    { ...config.compilerOptions, types: [] },
    root,
  );
  const program = ts.createProgram([join(root, GAME), join(root, PORTS_FILE)], options);
  return ts
    .getPreEmitDiagnostics(program)
    .map(({ messageText }) => ts.flattenDiagnosticMessageText(messageText, '\n'));
}

describe('newGame', () => {
  test('makes the content file, the picture folder and the port', () => {
    expect(newGame(root, OPTIONS)).toEqual([GAME, CAPTIONS, PORTS_FILE]);
    expect(JSON.parse(read(CAPTIONS))).toEqual({});
    expect(entry().game).toMatchObject({
      port: 'star-taxi',
      title: 'Star Taxi: Driver’s Night',
      platform: 'Xbox',
      status: 'TODO',
    });

    const text = read(PORTS_FILE);
    expect(text.startsWith(PORTS_TEXT.replace(/\];\s*$/, ''))).toBe(true);
    expect(text).toMatch(
      /\n {4}id: 'star-taxi',\n {4}repo: 'star-taxi-xbox-port',\n {2}},\n\];\n$/,
    );
  });

  test('adds only the game when the port is there', () => {
    expect(newGame(root, { ...WITHOUT_REPO, port: 'known' })).toEqual([GAME, CAPTIONS]);
    expect(read(PORTS_FILE)).toBe(PORTS_TEXT);
    expect(entry().game.port).toBe('known');
  });

  test('a game whose port has no repository is in development', () => {
    newGame(root, { ...OPTIONS, repo: null });
    expect(read(PORTS_FILE)).toMatch(/id: 'star-taxi',\n {4}repo: null,/);
    expect(entry().game.status).toBe('In development');
  });

  // The compiler reads the whole library of types, which is slow on a busy machine
  test('the new files fit the types and the format', async () => {
    newGame(root, OPTIONS);
    expect(typeErrors()).toEqual([]);
    const config = await prettier.resolveConfig(join(SITE, GAME));
    for (const file of [GAME, CAPTIONS, PORTS_FILE]) {
      expect(await prettier.check(read(file), { ...config, filepath: file }), file).toBe(true);
    }
  }, 60_000);

  test('the content check lists everything that is still to do, once', () => {
    newGame(root, OPTIONS);
    const code = read(GAME).replace(/^ *\/\/.*$/gm, '');
    const open = code.match(/'TODO'/g)?.length;
    const port: Port = { id: OPTIONS.port, repo: OPTIONS.repo };
    const problems = checkContent({ [SLUG]: entry() }, [port]);
    expect(open).toBeGreaterThan(10);
    expect(problems.filter((p) => p.includes('TODO from the template'))).toHaveLength(open ?? 0);
    expect(problems.filter((p) => !p.includes('TODO')).sort()).toEqual([
      expect.stringContaining(`${GAME}: check.image.bytes: `),
      expect.stringContaining(`${GAME}: game.year: `),
    ]);
  });

  test.each<[string, RegExp, Partial<NewGameOptions>]>([
    ['a slug with capitals', /"Star-Taxi".*lower-case/, { slug: 'Star-Taxi' }],
    ['a slug that is a path', /lower-case/, { slug: '../star-taxi' }],
    ['no title', /title/, { title: ' ' }],
    ['a title with a TODO', /title/, { title: 'TODO' }],
    ['a title that breaks the file', /title/, { title: 'Star\\' }],
    ['an unknown platform', /"Abacus".*PlayStation 2/, { platform: 'Abacus' }],
    ['a port id with a space', /"star taxi".*lower-case/, { port: 'star taxi' }],
    ['an empty repository', /repository ""/, { repo: '' }],
    ['an address as repository', /only the name/, { repo: 'https://github.com/a/b' }],
  ])('refuses %s and changes nothing', (_, message, change) => {
    const before = snapshot();
    expect(() => newGame(root, { ...OPTIONS, ...change })).toThrow(message);
    expect(snapshot()).toEqual(before);
  });

  test('refuses an unknown port without a repository and changes nothing', () => {
    const before = snapshot();
    expect(() => newGame(root, WITHOUT_REPO)).toThrow(/no port "star-taxi".*--repo none/s);
    expect(snapshot()).toEqual(before);
  });

  test('refuses a repository for a port that is there and changes nothing', () => {
    const before = snapshot();
    expect(() => newGame(root, { ...OPTIONS, port: 'known' })).toThrow(/leave out --repo/);
    expect(snapshot()).toEqual(before);
  });

  test.each([GAME, `screenshots/${SLUG}`])('refuses when %s exists', (path) => {
    mkdirSync(join(root, path));
    const before = snapshot();
    expect(() => newGame(root, OPTIONS)).toThrow(`${path} is already there`);
    expect(snapshot()).toEqual(before);
  });
});
