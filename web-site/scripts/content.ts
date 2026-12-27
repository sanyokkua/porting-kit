// SPDX-License-Identifier: MIT
// Reads games/, checks it and writes src/generated/ for the site.
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { PORTS } from '../games/_ports.ts';
import {
  GENRES,
  PLATFORMS,
  STATUSES,
  type Check,
  type Game,
  type GameEntry,
  type Info,
  type Port,
  type Sum,
} from '../src/data/types.ts';

const GAMES_DIR = join(import.meta.dirname, '../games');
const OUT_DIR = join(import.meta.dirname, '../src/generated');

/** A game's address, file and folder, and a port's id. */
export const FILE_NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const FIRST_YEAR = 1990;
const LAST_YEAR = 2015;
/** Two lines on the narrowest card. */
const NOTICE_LENGTH = 40;
const DIGITS: Record<Sum['kind'], number> = { 'SHA-1': 40, 'SHA-256': 64 };

type RequiredKey<T> = {
  [K in keyof T]-?: undefined extends T[K] ? never : K;
}[keyof T];
type Fields<T> = Record<RequiredKey<T>, true>;

/** What every file must have. The types keep these lists complete. */
const GAME: Fields<GameEntry['game']> = {
  port: true,
  series: true,
  title: true,
  short: true,
  year: true,
  platform: true,
  genre: true,
  status: true,
  text: true,
  state: true,
  needs: true,
  also: true,
};
const INFO: Fields<Info> = {
  about: true,
  play: true,
  adds: true,
  facts: true,
  studio: true,
  publisher: true,
  released: true,
  genre: true,
  original: true,
  sources: true,
};
const CHECK: Fields<Check> = { programs: true };
const SUM: Fields<Sum> = { file: true, kind: true, value: true };
const IMAGE: Fields<NonNullable<Check['image']>> = { ...SUM, bytes: true };
const SOURCE: Fields<Info['sources'][number]> = { t: true, u: true };
const ADDS: Fields<Info['adds'][number]> = { t: true, b: true };

type Loose<T> = { [K in keyof T]?: T[K] | null | undefined };

/** A file as it is written: every field can still be missing, and a list can be something else. */
interface Draft {
  game: Loose<GameEntry['game']>;
  info: Loose<Info>;
  check: { image?: Loose<NonNullable<Check['image']>> | null; programs?: unknown };
}

const TEXT_RULES: [RegExp, string][] = [
  [/\bTODO\b/, 'still has a TODO from the template'],
  [
    /no-cd|copy.?protect|\bcracks?\b|\bcracked\W+(exe(cutable)?|cop(y|ies)|games?|versions?)\b/i,
    'has forbidden words',
  ],
  [/\/Users\//i, 'has the path of a file on a Mac'],
  [/&#?\w+;|<\/?\w/, 'has HTML, write plain text'],
];

/** Not repeated in a message, which ends up in a public log: a path, a web or mail address. */
const PRIVATE = /\/(Users|Volumes|private)\/|~\/|:\/\/|@/i;

/** Checks the words of every text inside the value; a problem names the file and the field. */
export function checkText(file: string, value: unknown, field = ''): string[] {
  if (typeof value === 'string') {
    return TEXT_RULES.filter(([rule]) => rule.test(value)).map(
      ([, problem]) => `${file}: ${field}: ${problem}${PRIVATE.test(value) ? '' : `: "${value}"`}`,
    );
  }
  if (!isObject(value)) return [];
  return Object.entries(value).flatMap(([key, child]) =>
    checkText(file, child, field ? `${field}.${key}` : key),
  );
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function hasBlocks(value: unknown): value is Draft {
  return (
    isObject(value) &&
    isObject(value['game']) &&
    isObject(value['info']) &&
    isObject(value['check'])
  );
}

/** All problems of the games and ports, empty when everything is fine. */
export function checkContent(entries: Record<string, unknown>, ports: Port[]): string[] {
  const problems = checkText('games/_ports.ts', ports);
  const portIds = new Set<string>();
  ports.forEach(({ id }, i) => {
    if (portIds.has(id)) problems.push(`games/_ports.ts: ${String(i)}.id: "${id}" is used twice`);
    portIds.add(id);
  });

  for (const [slug, entry] of Object.entries(entries)) {
    const file = `games/${slug}.ts`;
    if (!hasBlocks(entry)) {
      problems.push(`${file}: needs "export default" with game, info and check`);
      continue;
    }
    problems.push(...checkGame(slug, file, entry, Object.keys(entries), ports));
  }
  return problems;
}

function checkGame(
  slug: string,
  file: string,
  entry: Draft,
  slugs: string[],
  ports: Port[],
): string[] {
  const { game, info, check } = entry;
  const problems = checkText(file, entry);
  const wrongTexts = [...problems];
  // One problem is enough for a field whose text is already refused, such as a TODO
  const report = (field: string, problem: string) => {
    const place = `${file}: ${field}: `;
    if (!wrongTexts.some((text) => text.startsWith(place))) problems.push(place + problem);
  };
  const checkFields = (field: string, value: object, required: object) => {
    const has = new Map<string, unknown>(Object.entries(value));
    for (const key of Object.keys(required)) {
      if (has.get(key) == null) problems.push(`${file}: ${field}.${key} is missing`);
    }
  };
  /** The items of a list with their fields' names; a list or an item that is missing is reported. */
  const listOf = (field: string, list: unknown): [string, unknown][] => {
    if (list == null) return [];
    if (!Array.isArray(list)) {
      problems.push(`${file}: ${field} must be a list`);
      return [];
    }
    return Array.from<unknown>(list).flatMap((item, i): [string, unknown][] => {
      const place = `${field}.${String(i)}`;
      if (item != null) return [[place, item]];
      problems.push(`${file}: ${place} is missing`);
      return [];
    });
  };
  /** The items of a list of objects; an item that is something else or lacks a field is reported. */
  const itemsOf = (field: string, list: unknown, required: object): [string, object][] =>
    listOf(field, list).flatMap(([place, item]): [string, object][] => {
      if (!isObject(item) || Array.isArray(item)) {
        problems.push(`${file}: ${place} must be { ${Object.keys(required).join(', ')} }`);
        return [];
      }
      checkFields(place, item, required);
      return [[place, item]];
    });
  const checkOneOf = (
    field: string,
    value: string | null | undefined,
    known: readonly string[],
  ) => {
    if (value != null && !known.includes(value)) {
      report(field, `no "${value}", use ${known.join(', ')}`);
    }
  };
  const checkSum = (field: string, { kind, value }: Loose<Sum>) => {
    checkOneOf(`${field}.kind`, kind, Object.keys(DIGITS));
    if (kind == null || value == null || !Object.hasOwn(DIGITS, kind)) return;
    const digits = DIGITS[kind];
    if (!new RegExp(`^[0-9a-f]{${String(digits)}}$`).test(value)) {
      report(`${field}.value`, `${kind} needs ${String(digits)} digits, 0-9 and a-f`);
    }
  };

  checkFields('game', game, GAME);
  checkFields('info', info, INFO);
  checkFields('check', check, CHECK);
  listOf('game.also', game.also);
  listOf('info.about', info.about);
  listOf('info.play', info.play);
  listOf('info.facts', info.facts);
  itemsOf('info.adds', info.adds, ADDS);
  // Both may be null when they are not known, but not left out
  const original: Loose<Info['original']> | null | undefined = info.original;
  for (const key of ['res', 'fps'] as const) {
    if (original && original[key] === undefined) {
      problems.push(`${file}: info.original.${key} is missing`);
    }
  }

  if (!FILE_NAME.test(slug)) report('file name', 'use lower-case words joined by single dashes');
  checkOneOf('game.platform', game.platform, PLATFORMS);
  checkOneOf('game.genre', game.genre, GENRES);
  checkOneOf('game.status', game.status, STATUSES);
  const port = ports.find(({ id }) => id === game.port);
  if (game.port != null && !port) {
    report('game.port', `no port "${game.port}" in games/_ports.ts`);
  }
  if (port?.repo === null && game.status != null && game.status !== 'In development') {
    report('game.status', `must be "In development" while port "${port.id}" has no repo`);
  }
  if (game.next != null && !slugs.includes(game.next)) {
    report('game.next', `no game "${game.next}"`);
  }
  if (game.next === slug) report('game.next', 'must be another game');
  if (game.year != null && (game.year < FIRST_YEAR || game.year > LAST_YEAR)) {
    report('game.year', `must be from ${String(FIRST_YEAR)} to ${String(LAST_YEAR)}`);
  }

  if (game.notice != null) {
    const { notice } = game;
    if (notice.trim() === '' || notice.length > NOTICE_LENGTH || notice.endsWith('.')) {
      report(
        'game.notice',
        `write 1 to ${String(NOTICE_LENGTH)} letters without a full stop, or leave it out`,
      );
    }
  }

  for (const [field, source] of itemsOf('info.sources', info.sources, SOURCE)) {
    const { u } = source as Loose<Info['sources'][number]>;
    if (typeof u === 'string' && !u.startsWith('https://'))
      report(`${field}.u`, 'must start with https://');
  }

  const { image, programs } = check;
  if (image) {
    checkFields('check.image', image, IMAGE);
    checkSum('check.image', image);
    if (image.bytes != null && image.bytes <= 0) {
      report('check.image.bytes', 'write the size of the file in bytes');
    }
    if (image.note?.trim() === '') report('check.image.note', 'write a sentence or leave it out');
  }
  if (Array.isArray(programs) && programs.length === 0) {
    report('check.programs', 'needs at least one checksum');
  }
  for (const [field, sum] of itemsOf('check.programs', programs, SUM)) {
    checkSum(field, sum);
  }
  return problems;
}

/** The list of games for the site: series with the most games first, then by name, then by year. */
export function collect(entries: Record<string, GameEntry>): Game[] {
  const games = Object.entries(entries).map(([slug, { game }]) => ({ slug, ...game }));
  const size = (series: string) => games.filter((game) => game.series === series).length;
  return games.sort(
    (a, b) =>
      size(b.series) - size(a.series) ||
      a.series.localeCompare(b.series, 'en') ||
      a.year - b.year ||
      a.slug.localeCompare(b.slug, 'en'),
  );
}

/** The names of the files in games/, sorted; files that start with _ are not games. */
export async function gameSlugs(): Promise<string[]> {
  return (await readdir(GAMES_DIR))
    .filter((file) => file.endsWith('.ts') && !file.startsWith('_'))
    .map((file) => file.slice(0, -'.ts'.length))
    .sort();
}

/** Reads every games/<slug>.ts, not checked yet. */
export async function loadEntries(): Promise<Record<string, unknown>> {
  const entries: Record<string, unknown> = {};
  for (const slug of await gameSlugs()) {
    const module = (await import(pathToFileURL(join(GAMES_DIR, `${slug}.ts`)).href)) as {
      default?: unknown;
    };
    entries[slug] = module.default;
  }
  return entries;
}

async function main(): Promise<void> {
  const loaded = await loadEntries();
  const problems = checkContent(loaded, PORTS);
  if (problems.length > 0) {
    console.error(problems.join('\n'));
    process.exitCode = 1;
    return;
  }

  const entries = loaded as Record<string, GameEntry>;

  const infoDir = join(OUT_DIR, 'info');
  await rm(infoDir, { recursive: true, force: true });
  await mkdir(infoDir, { recursive: true });
  const games = collect(entries);
  await writeFile(join(OUT_DIR, 'games.json'), JSON.stringify({ games, ports: PORTS }));
  for (const [slug, { info, check }] of Object.entries(entries)) {
    await writeFile(join(infoDir, `${slug}.json`), JSON.stringify({ info, check }));
  }
  console.log(`content: ${String(games.length)} games, ${String(PORTS.length)} ports`);
}

if (import.meta.main) await main();
