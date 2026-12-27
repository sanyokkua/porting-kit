// SPDX-License-Identifier: MIT
// Asks GitHub for the newest release of every port and writes src/data/releases.json.
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { isDeepStrictEqual } from 'node:util';
import { PORTS } from '../games/_ports.ts';
import type { Release } from '../src/data/types.ts';
import { GITHUB_URL, OWNER } from '../src/site.ts';

const FILE = join(import.meta.dirname, '../src/data/releases.json');
const TIME_LIMIT_MS = 10_000;
const RETRIES = 2;
const PAUSE_MS = 2_000;

type Releases = Record<string, Release>;

interface Update {
  next: Releases;
  /** The repos whose newest release could not be read. */
  failed: string[];
  warnings: string[];
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/**
 * The release in GitHub's answer; null when it has no single .dmg or looks wrong. The address is the
 * stable one, which always gives the newest release: so the file must not have the version in its name.
 */
export function pickRelease(json: unknown, repo: string): Release | null {
  if (!isObject(json) || json['draft'] !== false || json['prerelease'] !== false) return null;
  const { tag_name: tag, published_at: published, assets } = json;
  if (typeof tag !== 'string' || typeof published !== 'string' || !Array.isArray(assets)) {
    return null;
  }
  const images = assets.filter(
    (asset: unknown) =>
      isObject(asset) && typeof asset['name'] === 'string' && asset['name'].endsWith('.dmg'),
  ) as Record<string, unknown>[];
  const [image] = images;
  if (images.length !== 1 || !image) return null;
  const { browser_download_url: source, name, size: bytes } = image;
  const version = tag.replace(/^v/, '');
  const date = /^\d{4}-\d{2}-\d{2}(?=T)/.exec(published)?.[0];
  if (typeof name !== 'string' || !/^[\w.-]+$/.test(name) || name.includes(version)) return null;
  if (source !== `${GITHUB_URL}/${repo}/releases/download/${tag}/${name}`) return null;
  if (typeof bytes !== 'number' || bytes <= 0 || date === undefined) return null;
  const url = `${GITHUB_URL}/${repo}/releases/latest/download/${name}`;
  return { version, date, url, bytes };
}

const byNumber = new Intl.Collator('en', { numeric: true });

/** The new list for these repos. A repo that cannot be read keeps its old entry, with a warning. */
export async function updateAll(
  repos: string[],
  get: (repo: string) => Promise<unknown>,
  old: Releases,
): Promise<Update> {
  const results = await Promise.all(
    repos.toSorted().map(async (repo) => {
      let problem =
        'no usable release (needs one .dmg without the version in its name, not a draft or prerelease)';
      try {
        const release = pickRelease(await get(repo), repo);
        if (release) {
          const known = old[repo]?.version;
          if (known === undefined || byNumber.compare(release.version, known) >= 0) {
            return { repo, release };
          }
          const warning = `${repo}: the newest version ${release.version} is lower than the known ${known}`;
          return { repo, release, warning };
        }
      } catch (error) {
        problem = error instanceof Error ? error.message : String(error);
      }
      const kept = old[repo];
      const outcome = kept ? `kept ${kept.version}` : 'no earlier release to keep';
      return { repo, release: kept, failed: true, warning: `${repo}: ${problem}; ${outcome}` };
    }),
  );
  const next: Releases = {};
  const warnings: string[] = [];
  const failed: string[] = [];
  for (const { repo, release, warning, failed: hasFailed } of results) {
    if (hasFailed) failed.push(repo);
    if (release) next[repo] = release;
    if (warning !== undefined) warnings.push(warning);
  }
  return { next, failed, warnings };
}

/** One line about the result; "new" counts releases that differ from the old list. */
export function summary(
  old: Releases,
  { next, warnings }: Pick<Update, 'next' | 'warnings'>,
): string {
  const changed = Object.entries(next).filter(
    ([repo, release]) => !isDeepStrictEqual(old[repo], release),
  );
  return `${String(Object.keys(next).length)} releases, ${String(changed.length)} new, ${String(warnings.length)} warnings`;
}

/** A warning as a workflow command: GitHub shows it on the page of the run. */
export function annotation(warning: string): string {
  const escaped = warning.replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A');
  return `::warning::${escaped}`;
}

/** The token without the spaces around it; none when it could not be sent in a header. */
export function usableToken(raw: string | undefined): string | undefined {
  const token = raw?.trim();
  return token && /^[\x21-\x7e]+$/.test(token) ? token : undefined;
}

/** GitHub's answer about the latest release of a repo. */
export async function fetchLatest(repo: string, token?: string, get = fetch): Promise<unknown> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'web-site-build',
  };
  const usable = usableToken(token);
  if (usable) headers['Authorization'] = `Bearer ${usable}`;
  const response = await get(`https://api.github.com/repos/${OWNER}/${repo}/releases/latest`, {
    headers,
    signal: AbortSignal.timeout(TIME_LIMIT_MS),
  }).catch((error: unknown) => {
    // The text can hold the header, and it is printed. The first error is left out for the same reason
    const text = error instanceof Error ? error.message : String(error);
    throw new Error(usable ? text.replaceAll(usable, '***') : text);
  });
  if (!response.ok) throw new Error(`GitHub answered ${String(response.status)}`);
  return response.json();
}

/** Asks again after a pause when an answer does not come. */
export async function withRetries<T>(ask: () => Promise<T>, pause = PAUSE_MS): Promise<T> {
  for (let left = RETRIES; left > 0; left--) {
    try {
      return await ask();
    } catch {
      await setTimeout(pause);
    }
  }
  return ask();
}

async function read(file: string): Promise<string> {
  try {
    return await readFile(file, 'utf8');
  } catch (error) {
    if (isObject(error) && error['code'] === 'ENOENT') return '{}';
    throw error;
  }
}

/** Writes the list with sorted keys, only when it changed. Says whether it wrote. */
export async function save(file: string, releases: Releases): Promise<boolean> {
  const sorted = Object.fromEntries(
    Object.entries(releases)
      .sort(([a], [b]) => a.localeCompare(b, 'en'))
      .map(([repo, { bytes, date, url, version }]) => [repo, { bytes, date, url, version }]),
  );
  const text = `${JSON.stringify(sorted, null, 2)}\n`;
  if (text === (await read(file))) return false;
  await writeFile(file, text);
  return true;
}

/**
 * Brings the file up to date. False when a repo has no release at all, neither new nor known. On
 * GitHub also when a lookup failed: the known release can be older than the one on the site, or gone.
 */
export async function refresh(
  file: string,
  repos: string[],
  get: (repo: string) => Promise<unknown>,
): Promise<boolean> {
  const old = JSON.parse(await read(file)) as Releases;
  const update = await updateAll(repos, get, old);
  const isOnGitHub = process.env['GITHUB_ACTIONS'] === 'true';
  for (const warning of update.warnings) {
    console.warn(`warning: ${warning}`);
    if (isOnGitHub) console.log(annotation(warning));
  }
  if (isOnGitHub && update.failed.length > 0) {
    console.error(
      `releases: no usable answer about ${update.failed.join(', ')}. Nothing is published; the site stays as it is. Repair the release if it is the cause, then start the workflow again.`,
    );
    return false;
  }
  await save(file, update.next);
  console.log(`releases: ${summary(old, update)}`);

  const missing = repos.filter((repo) => !update.next[repo]);
  if (missing.length === 0) return true;
  console.error(
    `releases: no release known for ${missing.join(', ')}. In games/_ports.ts, repo stays null until the first release is public.`,
  );
  return false;
}

async function main(): Promise<void> {
  const repos = PORTS.flatMap(({ repo }) => (repo === null ? [] : [repo]));
  const token = process.env['GITHUB_TOKEN'];
  if (token && !usableToken(token)) {
    console.warn(
      'warning: GITHUB_TOKEN is empty or has signs that no token has, asking without it',
    );
  }
  if (!(await refresh(FILE, repos, (repo) => withRetries(() => fetchLatest(repo, token))))) {
    process.exitCode = 1;
  }
}

if (import.meta.main) await main();
