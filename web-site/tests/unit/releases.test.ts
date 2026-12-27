// SPDX-License-Identifier: MIT
import { mkdtemp, readFile, rm, stat, utimes } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import {
  annotation,
  fetchLatest,
  pickRelease,
  refresh,
  save,
  summary,
  updateAll,
  usableToken,
  withRetries,
} from '../../scripts/releases.ts';
import { GAMES, portOf } from '../../src/data/games.ts';
import { isReleased, releaseOf, repoUrl } from '../../src/lib/release.ts';
import { GITHUB_URL } from '../../src/site.ts';

const address = (repo: string, name: string, tag: string) =>
  `${GITHUB_URL}/${repo}/releases/download/${tag}/${name}`;

const asset = (repo: string, name: string, size = 10, tag = 'v0.1.3') => ({
  name,
  size,
  browser_download_url: address(repo, name, tag),
});

/** What GitHub answers for the latest release, with some fields changed. */
function answer(repo: string, changes: Record<string, unknown> = {}) {
  return {
    tag_name: 'v0.1.3',
    published_at: '2026-12-20T23:59:59Z',
    draft: false,
    prerelease: false,
    assets: [
      asset(repo, 'x-third-party-source.tar.xz', 1),
      asset(repo, 'x.dmg.sha256', 2),
      asset(repo, 'x.dmg', 3),
    ],
    ...changes,
  };
}

const release = (repo: string) => ({
  version: '0.1.3',
  date: '2026-12-20',
  url: `${GITHUB_URL}/${repo}/releases/latest/download/x.dmg`,
  bytes: 3,
});

describe('pickRelease', () => {
  test('takes the .dmg and drops the v of the tag', () => {
    expect(pickRelease(answer('a'), 'a')).toEqual(release('a'));
  });

  test.each<[string, unknown]>([
    ['no .dmg', answer('a', { assets: [asset('a', 'x.dmg.sha256')] })],
    ['two .dmg', answer('a', { assets: [asset('a', 'x.dmg'), asset('a', 'y.dmg')] })],
    ['a draft', answer('a', { draft: true })],
    ['a prerelease', answer('a', { prerelease: true })],
    ['the address of another repo', answer('a', { assets: [asset('b', 'x.dmg')] })],
    [
      'an address on another host',
      answer('a', {
        assets: [{ name: 'x.dmg', size: 1, browser_download_url: 'https://example.com/x.dmg' }],
      }),
    ],
    ['the version in the file name', answer('a', { assets: [asset('a', 'x-0.1.3.dmg')] })],
    ['no date', answer('a', { published_at: null })],
    ['no tag', answer('a', { tag_name: undefined })],
    ['no assets', { message: 'Not Found' }],
    ['no object', null],
  ])('gives null for %s', (_, json) => {
    expect(pickRelease(json, 'a')).toBeNull();
  });
});

describe('updateAll', () => {
  const old = { a: { ...release('a'), version: '0.1.2' }, gone: release('gone') };

  test('takes what GitHub answers and drops a repo that is no longer listed', async () => {
    const result = await updateAll(['b', 'a'], (repo) => Promise.resolve(answer(repo)), old);
    expect(result).toEqual({
      next: { a: release('a'), b: release('b') },
      failed: [],
      warnings: [],
    });
  });

  test('keeps the old entry and warns when GitHub does not answer', async () => {
    const get = () => Promise.reject(new Error('GitHub answered 503'));
    const result = await updateAll(['a'], get, old);
    expect(result.next).toEqual({ a: old.a });
    expect(result.failed).toEqual(['a']);
    expect(result.warnings).toEqual(['a: GitHub answered 503; kept 0.1.2']);
  });

  test('keeps the old entry and warns when the release cannot be used', async () => {
    const get = (repo: string) => Promise.resolve(answer(repo, { assets: [] }));
    const result = await updateAll(['a', 'new'], get, old);
    expect(result.next).toEqual({ a: old.a });
    expect(result.failed).toEqual(['a', 'new']);
    expect(result.warnings).toHaveLength(2);
    expect(result.warnings[0]).toMatch(/^a: .*one \.dmg.*; kept 0\.1\.2$/);
    expect(result.warnings[1]).toMatch(/^new: .*one \.dmg.*; no earlier release to keep$/);
  });

  test('takes a lower version than the known one, and warns', async () => {
    const get = (repo: string) =>
      Promise.resolve(
        answer(repo, { tag_name: 'v0.9.1', assets: [asset(repo, 'x.dmg', 3, 'v0.9.1')] }),
      );
    const result = await updateAll(['a'], get, { a: { ...release('a'), version: '0.10.0' } });
    expect(result.next['a']?.version).toBe('0.9.1');
    expect(result.failed).toEqual([]);
    expect(result.warnings).toEqual(['a: the newest version 0.9.1 is lower than the known 0.10.0']);
  });

  test('does not warn when the version goes from 9 to 10', async () => {
    const get = (repo: string) =>
      Promise.resolve(
        answer(repo, { tag_name: 'v0.10.0', assets: [asset(repo, 'x.dmg', 3, 'v0.10.0')] }),
      );
    const result = await updateAll(['a'], get, { a: { ...release('a'), version: '0.9.0' } });
    expect(result.warnings).toEqual([]);
  });
});

test('the summary counts the releases, the new ones and the warnings', () => {
  const old = { a: release('a'), b: { ...release('b'), version: '0.1.2' } };
  const next = { a: release('a'), b: release('b'), c: release('c') };
  expect(summary(old, { next, warnings: ['x'] })).toBe('3 releases, 2 new, 1 warnings');
});

test('a warning for the page of a GitHub Actions run is one escaped line', () => {
  expect(annotation('a: 50% %0A\r\nb')).toBe('::warning::a: 50%25 %250A%0D%0Ab');
});

test.each<[string | undefined, string | undefined]>([
  [undefined, undefined],
  ['', undefined],
  [' secret\n', 'secret'],
  ['sec ret', undefined],
  ['sec\nret', undefined],
  ['sec\u0000ret', undefined],
  ['sec\u007fret', undefined],
  ['s\u00e9cret', undefined],
])('the token %j is used as %j', (raw, token) => {
  expect(usableToken(raw)).toBe(token);
});

describe('fetchLatest', () => {
  const url = 'https://api.github.com/repos/sanyokkua/a/releases/latest';

  test('asks for the latest release as web-site-build, with the token when set', async () => {
    const get = vi.fn<typeof fetch>(() => Promise.resolve(Response.json({ ok: 1 })));
    await expect(fetchLatest('a', 'secret', get)).resolves.toEqual({ ok: 1 });
    await fetchLatest('a', undefined, get);
    expect(get.mock.calls[0]?.[0]).toBe(url);
    expect(get.mock.calls[0]?.[1]?.headers).toMatchObject({
      'User-Agent': 'web-site-build',
      Authorization: 'Bearer secret',
    });
    expect(get.mock.calls[0]?.[1]?.signal).toBeInstanceOf(AbortSignal);
    expect(get.mock.calls[1]?.[1]?.headers).not.toHaveProperty('Authorization');
  });

  test('asks without a token that cannot be sent, so no error can print it', async () => {
    const get = vi.fn<typeof fetch>(() => Promise.resolve(Response.json({})));
    await fetchLatest('a', 'sec\nret', get);
    expect(get.mock.calls[0]?.[1]?.headers).not.toHaveProperty('Authorization');
  });

  test.each(['sec\u0000ret', 'sec\u0001ret', 's\u00e9cret'])(
    'no output has the token %j',
    async (token) => {
      const said: string[] = [];
      const listen = (text: unknown) => {
        said.push(String(text));
      };
      for (const name of ['log', 'warn', 'error'] as const) {
        vi.spyOn(console, name).mockImplementation(listen);
      }
      // Fails like fetch, whose text about a header that cannot be sent has the header
      const get: typeof fetch = (_, init) => {
        const headers = init?.headers as Record<string, string>;
        const bad = Object.values(headers).find((value) => !/^[ -~]*$/.test(value));
        return Promise.reject(new TypeError(bad ? `invalid header ${bad}` : 'fetch failed'));
      };
      const file = join(tmpdir(), 'no-such-folder', 'releases.json');
      await refresh(file, ['a'], (repo) => fetchLatest(repo, token, get)).catch(listen);
      vi.restoreAllMocks();
      expect(said.join()).toContain('a: fetch failed');
      expect(said.join()).not.toContain(token);
    },
  );

  test('hides the token in an error of fetch', async () => {
    const get = () => Promise.reject(new TypeError('invalid header "Bearer secret"'));
    await expect(fetchLatest('a', 'secret', get)).rejects.toThrow('invalid header "Bearer ***"');
  });

  test('fails with the status GitHub answered', async () => {
    const get = () => Promise.resolve(new Response('', { status: 404 }));
    await expect(fetchLatest('a', undefined, get)).rejects.toThrow('GitHub answered 404');
  });
});

describe('withRetries', () => {
  test.each([0, 1, 2])('takes the answer after %i failures', async (failures) => {
    const ask = vi.fn(() =>
      ask.mock.calls.length > failures
        ? Promise.resolve('answer')
        : Promise.reject(new Error('GitHub answered 503')),
    );
    await expect(withRetries(ask, 0)).resolves.toBe('answer');
    expect(ask).toHaveBeenCalledTimes(failures + 1);
  });

  test('gives up after two more attempts, with the last error', async () => {
    const ask = vi.fn(() => Promise.reject(new Error('GitHub answered 503')));
    await expect(withRetries(ask, 0)).rejects.toThrow('GitHub answered 503');
    expect(ask).toHaveBeenCalledTimes(3);
  });
});

describe('the file', () => {
  let dir = '';
  // These tests also run on GitHub
  beforeEach(() => {
    vi.stubEnv('GITHUB_ACTIONS', '');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });
  beforeAll(async () => {
    dir = await mkdtemp(join(tmpdir(), 'releases-'));
  });
  afterAll(async () => {
    await rm(dir, { recursive: true });
  });

  test('writes sorted keys, and only when something changed', async () => {
    const file = join(dir, 'releases.json');
    await expect(save(file, { b: release('b'), a: release('a') })).resolves.toBe(true);
    const text = await readFile(file, 'utf8');
    expect(Object.keys(JSON.parse(text) as object)).toEqual(['a', 'b']);
    expect(text).toMatch(/"a": \{\n {4}"bytes": 3,\n {4}"date"/);
    expect(text.endsWith('}\n')).toBe(true);

    await utimes(file, 0, 0);
    await expect(save(file, { a: release('a'), b: release('b') })).resolves.toBe(false);
    expect((await stat(file)).mtimeMs).toBe(0);
  });

  test('refresh keeps the other releases, but fails for a repo without any', async () => {
    const error = vi.spyOn(console, 'error').mockReturnValue();
    vi.spyOn(console, 'warn').mockReturnValue();
    vi.spyOn(console, 'log').mockReturnValue();
    const file = join(dir, 'refresh.json');
    const get = (repo: string) =>
      repo === 'new'
        ? Promise.reject(new Error('GitHub answered 404'))
        : Promise.resolve(answer(repo));

    await expect(refresh(file, ['a', 'new'], get)).resolves.toBe(false);
    expect(error).toHaveBeenCalledWith(expect.stringMatching(/no release known for new\b/));
    expect(JSON.parse(await readFile(file, 'utf8'))).toEqual({ a: release('a') });
    await expect(refresh(file, ['a'], get)).resolves.toBe(true);
  });

  test('a lookup that fails keeps the known release here, but stops the run on GitHub', async () => {
    const error = vi.spyOn(console, 'error').mockReturnValue();
    vi.spyOn(console, 'warn').mockReturnValue();
    vi.spyOn(console, 'log').mockReturnValue();
    const file = join(dir, 'failed.json');
    await save(file, { a: release('a') });
    const get = () => Promise.reject(new Error('GitHub answered 503'));

    await expect(refresh(file, ['a'], get)).resolves.toBe(true);
    expect(error).not.toHaveBeenCalled();
    vi.stubEnv('GITHUB_ACTIONS', 'true');
    await expect(refresh(file, ['a'], get)).resolves.toBe(false);
    expect(error).toHaveBeenCalledWith(expect.stringMatching(/no usable answer about a\./));
    expect(JSON.parse(await readFile(file, 'utf8'))).toEqual({ a: release('a') });
  });
});

test('every released game has its release and repo address, the others have neither', () => {
  for (const game of GAMES) {
    const { repo } = portOf(game);
    const found = releaseOf(game);
    if (repo && isReleased(game)) {
      expect(repoUrl(game)).toBe(`${GITHUB_URL}/${repo}`);
      expect(found?.url).toMatch(`${GITHUB_URL}/${repo}/releases/latest/download/`);
    } else {
      expect(repoUrl(game)).toBeUndefined();
      expect(found).toBeUndefined();
    }
  }
});
