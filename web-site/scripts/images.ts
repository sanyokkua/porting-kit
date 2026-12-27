// SPDX-License-Identifier: MIT
// Checks screenshots/ and turns it into small pictures (public/img/) and their lists (src/generated/).
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, extname, join, parse } from 'node:path';
import sharp from 'sharp';
import type { GameImages, Pic, ShotKind } from '../src/data/types.ts';
import { checkText, gameSlugs } from './content.ts';

const FOLDERS: Folders = {
  screenshots: join(import.meta.dirname, '../screenshots'),
  img: join(import.meta.dirname, '../public/img'),
  generated: join(import.meta.dirname, '../src/generated'),
};

const SMALL_WIDTHS = [104, 560, 1120];
const LARGEST_WIDTH = 1920;
// Effort 3 looks like the default 4 and is about four times faster.
const FORMATS = { avif: { quality: 55, effort: 3 }, webp: { quality: 78 } } as const;
/** Raise it when the way a picture is made changes (rotation, sharpening, a new sharp), not its settings. */
const REVISION = 1;
/** Part of every content hash: with another one all pictures get new file names and are made again. */
const SETTINGS = JSON.stringify([REVISION, SMALL_WIDTHS, LARGEST_WIDTH, FORMATS]);

const LOW_WIDTH = 1280;
const MAX_WIDTH = 3840;
const MAX_BYTES = 3_000_000;

const KINDS: readonly string[] = ['gameplay', 'menu', 'settings', 'installer'] satisfies ShotKind[];
const LOGO = /^logo\.(png|jpg|webp)$/;
const SHOT = /^(\d\d)-([a-z0-9]+)-[a-z0-9]+(-[a-z0-9]+)*\.(png|jpg|webp)$/;
const PICTURE = /\.(png|jpg|webp)$/;

const SHARED_DIR = '_shared';
const SOCIAL = 'social';
const SOCIAL_SIZE = { width: 1200, height: 630 };
const SHARED_NAMES = [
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

/** Width and height are 0 when the file is not a readable picture. */
export interface FileInfo {
  name: string;
  bytes: number;
  width: number;
  height: number;
}

/** A file with the name of its pictures: folder, own name and a hash of the content. */
interface Source extends FileInfo {
  path: string;
  base: string;
}

export interface Folders {
  screenshots: string;
  img: string;
  generated: string;
}

interface Result {
  problems: string[];
  /** Pictures of low resolution, to be replaced some day. */
  small: string[];
  /** How many picture files were made. */
  written: number;
}

function checkSize({ bytes, width, height }: FileInfo, mayBeHigh = false): string[] {
  if (width === 0) return ['cannot be read as a picture'];
  const problems: string[] = [];
  if (bytes > MAX_BYTES) problems.push('is larger than 3 MB');
  if (width > MAX_WIDTH) problems.push(`is wider than ${String(MAX_WIDTH)} px`);
  if (width <= height && !mayBeHigh) problems.push('must be landscape, wider than high');
  return problems;
}

/** All problems of one game's folder; captions are null when captions.json is broken. */
export function checkFolder(
  slug: string,
  files: FileInfo[],
  captions: Record<string, string> | null,
): string[] {
  const folder = `screenshots/${slug}`;
  if (files.length === 0) return [`${folder}: needs a logo or a numbered picture`];

  const captionsFile = `${folder}/captions.json`;
  const problems = checkText(captionsFile, captions);
  const seen = new Set<string>();
  for (const file of files) {
    const report = (problem: string) => {
      problems.push(`${folder}/${file.name}: ${problem}`);
    };
    const [, number, kind = ''] = SHOT.exec(file.name) ?? [];
    if (number !== undefined) {
      if (!KINDS.includes(kind)) report(`no kind "${kind}", use ${KINDS.join(', ')}`);
      else if (captions && !captions[file.name]?.trim()) report('has no caption in captions.json');
      if (seen.has(number)) report(`the number ${number} is used twice`);
      seen.add(number);
    } else if (LOGO.test(file.name)) {
      if (seen.has('logo')) report('there is another logo, keep one');
      seen.add('logo');
    } else {
      report('wrong name, use logo.png or NN-kind-short-name.png (or .jpg, .webp)');
      continue;
    }
    checkSize(file).forEach(report);
  }
  for (const name of Object.keys(captions ?? {})) {
    if (!files.some((file) => file.name === name)) {
      problems.push(`${captionsFile}: there is no file "${name}"`);
    }
  }
  return problems;
}

/** All problems of the help pages' pictures, which have fixed names. */
export function checkShared(files: FileInfo[]): string[] {
  const folder = `screenshots/${SHARED_DIR}`;
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const file of files) {
    const report = (problem: string) => {
      problems.push(`${folder}/${file.name}: ${problem}`);
    };
    const { name } = parse(file.name);
    if (!PICTURE.test(file.name) || ![...SHARED_NAMES, SOCIAL].includes(name)) {
      report('wrong name, see screenshots/README.md for the fixed names');
      continue;
    }
    if (seen.has(name)) report('there is another file with this name, keep one');
    seen.add(name);
    // The dialogs of macOS are higher than wide
    checkSize(file, name.startsWith('mac-')).forEach(report);
    const { width, height } = SOCIAL_SIZE;
    if (name === SOCIAL && file.width > 0 && (file.width !== width || file.height !== height)) {
      report(`must be ${String(width)} x ${String(height)} px`);
    }
  }
  for (const name of SHARED_NAMES) {
    if (!seen.has(name)) problems.push(`${folder}/${name}: is missing`);
  }
  return problems;
}

/** The widths made from a picture; it is never enlarged. */
export function widthsOf(width: number): number[] {
  return [...SMALL_WIDTHS.filter((w) => w < width), Math.min(width, LARGEST_WIDTH)];
}

const targetOf = (img: string, base: string, width: number, format: string) =>
  join(img, `${base}-${String(width)}.${format}`);

const exists = async (path: string) =>
  stat(path).then(
    () => true,
    () => false,
  );

/** Reads the files of one folder. A picture that is new or changed is decoded to the end. */
async function readFolder({ screenshots, img }: Folders, folder: string): Promise<Source[]> {
  const dir = join(screenshots, folder);
  const names = (await readdir(dir)).filter((n) => !n.startsWith('.') && n !== 'captions.json');
  return Promise.all(
    names.sort().map(async (name) => {
      const path = join(dir, name);
      const source = { name, path, base: '', bytes: (await stat(path)).size, width: 0, height: 0 };
      try {
        const content = await readFile(path);
        const hash = createHash('sha256').update(SETTINGS).update(content).digest('hex');
        source.base = `${folder}/${parse(name).name}-${hash.slice(0, 8)}`;
        const { width, height } = (await sharp(content).metadata()).autoOrient;
        const largest = Math.min(width, LARGEST_WIDTH);
        if (!(await exists(targetOf(img, source.base, largest, 'avif')))) {
          await sharp(content).stats();
        }
        return { ...source, width, height };
      } catch {
        return source;
      }
    }),
  );
}

/** The captions, or null when the file is there but is not a list of texts. */
async function readCaptions(folder: string): Promise<Record<string, string> | null> {
  const names = await readdir(folder);
  if (!names.includes('captions.json')) return {};
  try {
    const value: unknown = JSON.parse(await readFile(join(folder, 'captions.json'), 'utf8'));
    if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
    const entries = Object.entries(value).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string',
    );
    return entries.length === Object.keys(value).length ? Object.fromEntries(entries) : null;
  } catch {
    return null;
  }
}

/** Makes the missing sizes of one picture and notes all of its files in `made`. */
async function makePicture(source: Source, img: string, made: Map<string, boolean>): Promise<Pic> {
  const { base } = source;
  const widths = widthsOf(source.width);
  await mkdir(dirname(join(img, base)), { recursive: true });
  await Promise.all(
    widths.flatMap((width) =>
      Object.entries(FORMATS).map(async ([format, options]) => {
        const target = targetOf(img, base, width, format);
        const isNew = !(await exists(target));
        made.set(target, isNew);
        if (!isNew) return;
        // An interrupted run must not leave half a picture under the final name.
        const unfinished = `${target}.${String(process.pid)}.tmp`;
        await sharp(source.path)
          .autoOrient()
          .resize({ width })
          .toFormat(format as keyof typeof FORMATS, options)
          .toFile(unfinished);
        await rename(unfinished, target);
      }),
    ),
  );

  const width = Math.min(source.width, LARGEST_WIDTH);
  return { base, widths, width, height: Math.round((source.height * width) / source.width) };
}

/** Whether a run that is still going on writes this file. */
function isInWork(name: string): boolean {
  const pid = /\.(\d+)\.tmp$/.exec(name)?.[1];
  if (pid === undefined) return false;
  try {
    return process.kill(Number(pid), 0);
  } catch {
    return false;
  }
}

/** A tiny blurred picture for the backdrop, as a data URL. */
async function blurOf(source: string): Promise<string> {
  const data = await sharp(source)
    .resize(48, 30, { fit: 'fill' })
    .flatten()
    .blur(5)
    .modulate({ saturation: 1.5 })
    .webp({ quality: 40, effort: 6 })
    .toBuffer();
  return `data:image/webp;base64,${data.toString('base64')}`;
}

/** Checks everything first; with a problem it writes nothing. */
export async function buildImages(slugs: string[], folders: Folders): Promise<Result> {
  const { screenshots, img, generated } = folders;
  const problems: string[] = [];
  const entries = await readdir(screenshots, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name.startsWith('.') || entry.name === 'README.md') continue;
    if (!entry.isDirectory()) {
      problems.push(`screenshots/${entry.name}: put pictures into a game's folder`);
    } else if (entry.name !== SHARED_DIR && !slugs.includes(entry.name)) {
      problems.push(`screenshots/${entry.name}: there is no games/${entry.name}.ts`);
    }
  }
  const hasFolder = (name: string) => entries.some((e) => e.name === name && e.isDirectory());

  const sharedFiles = hasFolder(SHARED_DIR) ? await readFolder(folders, SHARED_DIR) : [];
  problems.push(...checkShared(sharedFiles));

  const games: { slug: string; files: Source[]; captions: Record<string, string> }[] = [];
  for (const slug of slugs) {
    if (!hasFolder(slug)) {
      problems.push(`screenshots/${slug}: this folder is missing, games/${slug}.ts needs it`);
      continue;
    }
    const files = await readFolder(folders, slug);
    const captions = await readCaptions(join(screenshots, slug));
    if (!captions) {
      problems.push(
        `screenshots/${slug}/captions.json: must be {"file name": "one sentence", ...}`,
      );
    }
    problems.push(...checkFolder(slug, files, captions));
    games.push({ slug, files, captions: captions ?? {} });
  }

  const small = [{ slug: SHARED_DIR, files: sharedFiles }, ...games].flatMap(({ slug, files }) =>
    files
      .filter(({ name, width }) => width < LOW_WIDTH && parse(name).name !== SOCIAL)
      .map(({ name, width }) => `${slug}/${name} (${String(width)} px)`),
  );
  if (problems.length > 0) return { problems, small, written: 0 };

  const made = new Map<string, boolean>();
  const make = (source: Source) => makePicture(source, img, made);

  const images = await Promise.all(
    games.map(async ({ slug, files, captions }): Promise<[string, GameImages]> => {
      const logo = files.find(({ name }) => LOGO.test(name));
      const kindOf = ({ name }: Source) => KINDS.indexOf(SHOT.exec(name)?.[2] ?? '');
      // The game itself comes first. Within a kind the order of the numbers stays
      const shots = files.filter((file) => file !== logo).toSorted((a, b) => kindOf(a) - kindOf(b));
      const backdrop = shots[0] ?? logo;
      return [
        slug,
        {
          logo: logo ? await make(logo) : null,
          shots: await Promise.all(
            shots.map(async (file) => ({
              ...(await make(file)),
              kind: SHOT.exec(file.name)?.[2] as ShotKind,
              caption: captions[file.name] ?? '',
            })),
          ),
          blur: backdrop ? await blurOf(backdrop.path) : '',
        },
      ];
    }),
  );
  const shared = await Promise.all(
    sharedFiles.map(async (file): Promise<[string, Pic]> => [
      parse(file.name).name,
      await make(file),
    ]),
  );

  await mkdir(generated, { recursive: true });
  await writeFile(join(generated, 'images.json'), JSON.stringify(Object.fromEntries(images)));
  await writeFile(join(generated, 'shared.json'), JSON.stringify(Object.fromEntries(shared)));

  for (const name of await readdir(img, { recursive: true })) {
    const path = join(img, name);
    const isOldFile = extname(name) !== '' && !made.has(path) && !isInWork(name);
    const isOldFolder = !name.includes('/') && name !== SHARED_DIR && !slugs.includes(name);
    if (isOldFile || isOldFolder) await rm(path, { recursive: true, force: true });
  }
  return { problems, small, written: [...made.values()].filter(Boolean).length };
}

async function main(): Promise<void> {
  const slugs = await gameSlugs();
  const { problems, small, written } = await buildImages(slugs, FOLDERS);
  if (small.length > 0) {
    console.warn(`images: low resolution, under ${String(LOW_WIDTH)} px: ${small.join(', ')}`);
  }
  if (problems.length > 0) {
    console.error(problems.join('\n'));
    process.exitCode = 1;
    return;
  }
  console.log(`images: ${String(slugs.length)} games, ${String(written)} new picture files`);
}

if (import.meta.main) await main();
