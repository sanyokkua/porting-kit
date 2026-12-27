// SPDX-License-Identifier: MIT
// @vitest-environment node
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import {
  buildImages,
  checkFolder,
  checkShared,
  widthsOf,
  type FileInfo,
  type Folders,
} from '../../scripts/images.ts';
import type { GameImages, Pic } from '../../src/data/types.ts';

function file(name: string, change: Partial<FileInfo> = {}): FileInfo {
  return { name, bytes: 1_000_000, width: 1920, height: 1080, ...change };
}

const RACE = '01-gameplay-night-race.png';
const GOOD = [file('logo.png'), file(RACE)];
const CAPTIONS = { [RACE]: 'A race at night' };

describe('checkFolder', () => {
  test('finds nothing wrong with a logo and a picture with a caption', () => {
    expect(checkFolder('alpha', GOOD, CAPTIONS)).toEqual([]);
  });

  test('needs no logo when there is a picture, and no picture when there is a logo', () => {
    expect(checkFolder('alpha', [file(RACE)], CAPTIONS)).toEqual([]);
    expect(checkFolder('alpha', [file('logo.png')], {})).toEqual([]);
  });

  test.each<[string, string, RegExp, FileInfo[], Record<string, string>]>([
    ['a wrong name', 'shot1.png', /name/, [file('shot1.png')], {}],
    ['an unknown kind', '02-fun-x.png', /"fun"/, [file('02-fun-x.png')], {}],
    ['no caption', '02-menu-main.png', /no caption/, [file('02-menu-main.png')], {}],
    [
      'an empty caption',
      '02-menu-main.png',
      /no caption/,
      [file('02-menu-main.png')],
      { '02-menu-main.png': ' ' },
    ],
    [
      'a caption with forbidden words',
      'captions.json',
      /TODO/,
      [file('02-menu-main.png')],
      { '02-menu-main.png': 'TODO: one sentence' },
    ],
    [
      'a caption without a file',
      'captions.json',
      /09-menu-gone\.png/,
      [],
      { '09-menu-gone.png': 'x' },
    ],
    [
      'a number used twice',
      '01-menu-main.png',
      /number 01/,
      [file('01-menu-main.png')],
      { '01-menu-main.png': 'The main menu' },
    ],
    ['two logos', 'logo.webp', /logo/, [file('logo.webp')], {}],
    [
      'a file of 3.1 MB',
      '02-menu-main.png',
      /3 MB/,
      [file('02-menu-main.png', { bytes: 3_100_000 })],
      { '02-menu-main.png': 'The main menu' },
    ],
    [
      'a width of 4000 px',
      '02-menu-main.png',
      /3840 px/,
      [file('02-menu-main.png', { width: 4000 })],
      { '02-menu-main.png': 'The main menu' },
    ],
    [
      'a portrait picture',
      '02-menu-main.png',
      /landscape/,
      [file('02-menu-main.png', { width: 1080, height: 1920 })],
      { '02-menu-main.png': 'The main menu' },
    ],
  ])('reports %s once, with the file', (_, name, rule, files, captions) => {
    const problems = checkFolder('alpha', [...GOOD, ...files], { ...CAPTIONS, ...captions });
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain(`screenshots/alpha/${name}: `);
    expect(problems[0]).toMatch(rule);
  });

  test('says nothing about captions when captions.json is broken', () => {
    expect(checkFolder('alpha', GOOD, null)).toEqual([]);
  });

  test('reports a folder without any picture', () => {
    expect(checkFolder('alpha', [], {})).toEqual([
      expect.stringMatching(/^screenshots\/alpha: .*picture/),
    ]);
  });
});

const SHARED = [
  'installer-1-drop',
  'installer-2-found',
  'installer-3-build',
  'installer-remove',
  'mac-1-privacy-security',
  'mac-1-privacy-security-full',
  'mac-2-open-anyway',
  'mac-3-touch-id',
  'settings-1-graphics',
  'settings-2-controls',
  'settings-3-resolution',
  'settings-4-tweaks',
];
const SHARED_FILES = SHARED.map((name) => file(`${name}.png`));

describe('checkShared', () => {
  test('only a window of macOS may be higher than wide', () => {
    const high = (name: string) => {
      const files = SHARED_FILES.filter((f) => f.name !== name);
      return checkShared([...files, file(name, { width: 520, height: 660 })]);
    };
    expect(high('mac-2-open-anyway.png')).toEqual([]);
    expect(high('installer-1-drop.png')).toEqual([expect.stringMatching(/landscape/)]);
  });

  test('is fine with the fixed names, with or without social', () => {
    expect(checkShared(SHARED_FILES)).toEqual([]);
    expect(
      checkShared([...SHARED_FILES, file('social.png', { width: 1200, height: 630 })]),
    ).toEqual([]);
  });

  test.each<[string, string, FileInfo[]]>([
    ['a missing name', 'installer-1-drop', SHARED_FILES.slice(1)],
    ['an unknown name', 'other.png', [...SHARED_FILES, file('other.png')]],
    [
      'a name used twice',
      'installer-remove.webp',
      [...SHARED_FILES, file('installer-remove.webp')],
    ],
    ['a social picture of another size', 'social.png', [...SHARED_FILES, file('social.png')]],
  ])('reports %s', (_, name, files) => {
    const problems = checkShared(files);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain(`screenshots/_shared/${name}: `);
  });
});

test('pictures are never enlarged', () => {
  expect(widthsOf(320)).toEqual([104, 320]);
  expect(widthsOf(1120)).toEqual([104, 560, 1120]);
  expect(widthsOf(1600)).toEqual([104, 560, 1120, 1600]);
  expect(widthsOf(3840)).toEqual([104, 560, 1120, 1920]);
});

describe('buildImages', () => {
  let root: string;
  let folders: Folders;

  async function picture(path: string, width = 200, height = 100, color = 'red'): Promise<void> {
    const target = join(folders.screenshots, path);
    await mkdir(join(target, '..'), { recursive: true });
    await sharp({ create: { width, height, channels: 3, background: color } }).toFile(target);
  }

  async function captions(slug: string, value: unknown): Promise<void> {
    await writeFile(join(folders.screenshots, slug, 'captions.json'), JSON.stringify(value));
  }

  async function read<T>(name: string): Promise<T> {
    return JSON.parse(await readFile(join(folders.generated, name), 'utf8')) as T;
  }

  const output = async () =>
    (await readdir(folders.img, { recursive: true })).filter((f) => /\.\w+$/.test(f)).sort();

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'images-'));
    folders = {
      screenshots: join(root, 'screenshots'),
      img: join(root, 'img'),
      generated: join(root, 'generated'),
    };
    for (const name of SHARED) await picture(`_shared/${name}.png`);
    await picture('alpha/logo.png', 1300, 650);
    await picture(`alpha/${RACE}`);
    await captions('alpha', CAPTIONS);
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  test('writes the pictures and their lists', async () => {
    expect((await buildImages(['alpha'], folders)).problems).toEqual([]);

    const { alpha } = await read<Record<string, GameImages>>('images.json');
    expect(alpha?.logo).toMatchObject({
      widths: [104, 560, 1120, 1300],
      width: 1300,
      height: 650,
    });
    expect(alpha?.shots).toEqual([
      expect.objectContaining({ kind: 'gameplay', caption: 'A race at night', widths: [104, 200] }),
    ]);
    expect(alpha?.blur).toMatch(/^data:image\/webp;base64,/);
    expect(Object.keys(await read<Record<string, Pic>>('shared.json')).sort()).toEqual(SHARED);

    const files = await output();
    for (const type of ['avif', 'webp']) {
      expect(files).toContain(`${alpha?.logo?.base ?? ''}-560.${type}`);
    }
    const small = await sharp(join(folders.img, `${alpha?.logo?.base ?? ''}-560.webp`)).metadata();
    expect([small.width, small.height]).toEqual([560, 280]);
  });

  test('shows the game first, then menus and settings, each by number', async () => {
    const names = [
      '01-menu-main.png',
      '02-settings-graphics.png',
      '03-gameplay-a.png',
      '04-gameplay-b.png',
    ];
    await rm(join(folders.screenshots, 'alpha', RACE));
    for (const name of names) await picture(`alpha/${name}`);
    await captions('alpha', Object.fromEntries(names.map((name) => [name, name])));
    expect((await buildImages(['alpha'], folders)).problems).toEqual([]);
    const { alpha } = await read<Record<string, GameImages>>('images.json');
    expect(alpha?.shots.map(({ caption }) => caption)).toEqual([2, 3, 0, 1].map((i) => names[i]));
  });

  test('leaves unchanged pictures alone and removes old ones', async () => {
    await buildImages(['alpha'], folders);
    const before = await output();
    const times = async () =>
      Promise.all(before.map(async (f) => (await stat(join(folders.img, f))).mtimeMs));
    const first = await times();
    expect((await buildImages(['alpha'], folders)).written).toBe(0);
    expect(await times()).toEqual(first);

    await picture(`alpha/${RACE}`, 200, 100, 'blue');
    expect((await buildImages(['alpha'], folders)).written).toBe(4);
    const after = await output();
    expect(after).toHaveLength(before.length);
    expect(after).not.toEqual(before);
  });

  test('removes the output of a game that is gone, and files of an interrupted run', async () => {
    await picture('beta/logo.png');
    await buildImages(['alpha', 'beta'], folders);
    const kept = (await output()).filter((name) => !name.startsWith('beta/'));
    await writeFile(join(folders.img, 'alpha/logo-104.avif.tmp'), '');
    await writeFile(join(folders.img, 'alpha/logo-104.avif.999999999.tmp'), '');
    const busy = `alpha/logo-104.avif.${String(process.ppid)}.tmp`;
    await writeFile(join(folders.img, busy), '');

    await rm(join(folders.screenshots, 'beta'), { recursive: true });
    await buildImages(['alpha'], folders);
    expect(await output()).toEqual([...kept, busy].sort());
    expect(await readdir(folders.img)).not.toContain('beta');
  });

  test('two runs at the same time do not disturb each other', async () => {
    const script = join(import.meta.dirname, '../../scripts/images.ts');
    const code = `import { buildImages } from ${JSON.stringify(script)};
      await buildImages(['alpha'], ${JSON.stringify(folders)});`;
    const run = () => promisify(execFile)(process.execPath, ['--input-type=module', '-e', code]);
    await Promise.all([run(), run(), run()]);
    expect((await output()).filter((name) => name.endsWith('.tmp'))).toEqual([]);
    expect((await buildImages(['alpha'], folders)).written).toBe(0);
  });

  test('ignores the hidden files of the Finder', async () => {
    await writeFile(join(folders.screenshots, '.DS_Store'), '');
    await writeFile(join(folders.screenshots, 'alpha/.DS_Store'), '');
    await writeFile(join(folders.screenshots, '_shared/.DS_Store'), '');
    expect((await buildImages(['alpha'], folders)).problems).toEqual([]);
  });

  test('names a damaged picture', async () => {
    const damaged = '02-menu-main.png';
    const noise = { type: 'gaussian', mean: 128, sigma: 30 } as const;
    const whole = await sharp({
      create: { width: 200, height: 100, channels: 3, background: 'red', noise },
    })
      .png()
      .toBuffer();
    await writeFile(
      join(folders.screenshots, 'alpha', damaged),
      whole.subarray(0, whole.length / 2),
    );
    await captions('alpha', { ...CAPTIONS, [damaged]: 'The main menu' });
    expect((await buildImages(['alpha'], folders)).problems).toEqual([
      `screenshots/alpha/${damaged}: cannot be read as a picture`,
    ]);
  });

  test('reports broken captions once, not for every picture', async () => {
    await writeFile(join(folders.screenshots, 'alpha/captions.json'), '{');
    expect((await buildImages(['alpha'], folders)).problems).toEqual([
      expect.stringMatching(/^screenshots\/alpha\/captions\.json: must be /),
    ]);
  });

  test('lists every problem and then writes nothing', async () => {
    await picture('alpha/shot1.png');
    await picture('other/logo.png');
    await mkdir(join(folders.screenshots, 'gamma'));
    await writeFile(join(folders.screenshots, 'gamma/logo.png'), 'no picture');
    await writeFile(join(folders.screenshots, 'gamma/captions.json'), '[1');
    await writeFile(join(folders.screenshots, 'lost.png'), '');

    const { problems } = await buildImages(['alpha', 'beta', 'gamma'], folders);
    for (const start of [
      'screenshots/alpha/shot1.png: ',
      'screenshots/beta: ',
      'screenshots/gamma/captions.json: ',
      'screenshots/gamma/logo.png: ',
      'screenshots/lost.png: ',
      'screenshots/other: ',
    ]) {
      expect(problems.filter((p) => p.startsWith(start))).toHaveLength(1);
    }
    expect(problems).toHaveLength(6);
    await expect(readdir(folders.img)).rejects.toThrow();
    await expect(readdir(folders.generated)).rejects.toThrow();
  });

  test('names pictures of low resolution, without an error', async () => {
    const { problems, small } = await buildImages(['alpha'], folders);
    expect(problems).toEqual([]);
    expect(small).toContain(`alpha/${RACE} (200 px)`);
    expect(small.join()).not.toContain('alpha/logo.png');
  });
});
