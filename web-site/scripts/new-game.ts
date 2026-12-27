// SPDX-License-Identifier: MIT
// Makes the files of a new game: its content, its picture folder and, for a new port, its installer.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { parseArgs } from 'node:util';
import { PLATFORMS, type Port } from '../src/data/types.ts';
import { FILE_NAME, checkText } from './content.ts';

const ROOT = join(import.meta.dirname, '..');
const TEMPLATE = join(ROOT, 'templates/game.ts.txt');
const PORTS_FILE = 'games/_ports.ts';
const REPO = /^[\w.-]+$/;

const USAGE = `npm run new-game -- <slug> --title "<Title>" --platform "<Platform>" --port <port id> [--repo <repo>]

  slug        name of the files and of the address, for example need-for-speed-underground-xbox
  --platform  ${PLATFORMS.join(', ')}
  --port      an id from ${PORTS_FILE}; with --repo a new one
  --repo      only for a new port: its repository on GitHub, or "none" before the first release`;

export interface NewGameOptions {
  slug: string;
  title: string;
  platform: string;
  port: string;
  /** Only for a new port: its repository, or null while nothing is released. */
  repo?: string | null;
}

function checkOptions({ slug, title, platform, port, repo }: NewGameOptions): void {
  for (const [what, value] of [
    ['slug', slug],
    ['port id', port],
  ] as const) {
    if (!FILE_NAME.test(value)) {
      throw new Error(`${what} "${value}": use lower-case words joined by single dashes`);
    }
  }
  if (!title.trim() || /[\\\n]/.test(title) || checkText('', title).length > 0) {
    throw new Error(`title "${title}": write the name of the game as plain text`);
  }
  if (!PLATFORMS.some((known) => known === platform)) {
    throw new Error(`no platform "${platform}", use ${PLATFORMS.join(', ')}`);
  }
  if (typeof repo === 'string' && !REPO.test(repo)) {
    throw new Error(`repository "${repo}": write only the name, without the address`);
  }
}

/** The text of games/_ports.ts with one more port at the end. */
function addPort(text: string, id: string, repo: string | null): string {
  const entry = `  {
    id: '${id}',
    repo: ${repo === null ? 'null' : `'${repo}'`},
  },
`;
  const end = /\];\s*$/;
  if (!end.test(text)) throw new Error(`${PORTS_FILE}: must end with the list of ports`);
  return text.replace(end, (rest) => entry + rest);
}

/** Makes the files under root and names them. With a problem it throws and changes nothing. */
export function newGame(root: string, options: NewGameOptions): string[] {
  checkOptions(options);
  const { slug, title, platform, port: id, repo } = options;
  const game = `games/${slug}.ts`;
  const folder = `screenshots/${slug}`;
  for (const path of [game, folder]) {
    if (existsSync(join(root, path))) throw new Error(`${path} is already there`);
  }

  const portsPath = join(root, PORTS_FILE);
  const { PORTS } = createRequire(import.meta.url)(portsPath) as { PORTS: Port[] };
  const port = PORTS.find((known) => known.id === id);
  if (port && repo !== undefined) {
    throw new Error(`port "${id}" is already in ${PORTS_FILE}, leave out --repo`);
  }
  if (!port && repo === undefined) {
    throw new Error(
      `no port "${id}" in ${PORTS_FILE}. A new port needs --repo <repository>, or --repo none before its first release.
Known ports: ${PORTS.map((known) => known.id).join(', ')}`,
    );
  }

  const values: Record<string, string> = {
    port: id,
    title: title.trim().replaceAll("'", '’'),
    platform,
    status: (port ? port.repo : repo) === null ? "'In development'" : "'TODO' as never",
  };
  const content = readFileSync(TEMPLATE, 'utf8').replace(
    /\{\{(\w+)\}\}/g,
    (mark, name: string) => values[name] ?? mark,
  );
  const files: [string, string][] = [
    [game, content],
    [`${folder}/captions.json`, '{}\n'],
  ];
  if (!port) {
    files.push([PORTS_FILE, addPort(readFileSync(portsPath, 'utf8'), id, repo ?? null)]);
  }

  for (const [path, text] of files) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return files.map(([path]) => path);
}

function main(): void {
  try {
    const { values, positionals } = parseArgs({
      allowPositionals: true,
      options: {
        title: { type: 'string' },
        platform: { type: 'string' },
        port: { type: 'string' },
        repo: { type: 'string' },
      },
    });
    const [slug, ...more] = positionals;
    const { title, platform, port, repo } = values;
    if (!slug || more.length > 0 || !title || !platform || !port) throw new Error(USAGE);
    const files = newGame(ROOT, {
      slug,
      title,
      platform,
      port,
      ...(repo !== undefined && { repo: repo === 'none' ? null : repo }),
    });
    console.log(`new-game: wrote ${files.join(', ')}

Next:
1. Replace every TODO in games/${slug}.ts; npm run content lists what is left.
2. Put a logo or pictures into screenshots/${slug}/, with captions; npm run images checks them.
3. Go on with "Add a game" in docs/skills/updating-web-site/SKILL.md.`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}

if (import.meta.main) main();
