// SPDX-License-Identifier: MIT
// Everything a game can be; the filters show the values in this order
export const PLATFORMS = ['PC', 'PlayStation', 'PlayStation 2', 'Xbox', 'Xbox 360'] as const;
export const GENRES = ['Racing', 'Adventure', 'Platformer'] as const;
export const STATUSES = ['Playable', 'Partly tested', 'In development'] as const;

export type Platform = (typeof PLATFORMS)[number];
export type Genre = (typeof GENRES)[number];
export type Status = (typeof STATUSES)[number];

export interface Port {
  id: string;
  /** The repository's name on GitHub; null while the port is in development. */
  repo: string | null;
}

export interface Game {
  slug: string;
  port: string;
  series: string;
  title: string;
  short: string;
  year: number;
  platform: Platform;
  genre: Genre;
  status: Status;
  text: string;
  state: string;
  needs: string;
  /** Only when the disc alone is not enough: what else, in a few words for the card and Download. */
  notice?: string;
  disk?: string;
  /** Other words people search for. */
  also: string[];
  /** The slug of a game to try while this one is in development. */
  next?: string;
}

export interface Info {
  about: string[];
  story?: string;
  play: string[];
  adds: { t: string; b: string }[];
  facts: string[];
  studio: string;
  publisher: string;
  released: string;
  genre: string;
  world?: string;
  players?: string;
  engine?: string;
  original: { res: string | null; fps: string | null };
  sources: { t: string; u: string }[];
}

export interface Sum {
  file: string;
  kind: 'SHA-1' | 'SHA-256';
  value: string;
}

export interface Check {
  /** `note`: what else a player has to know, for example that the image alone is not enough. */
  image?: Sum & { bytes: number; note?: string };
  programs: Sum[];
}

/**
 * A picture in several widths, as AVIF and WebP: `img/<base>-<width>.avif` and `.webp` under the
 * site's base path. `width` and `height` are the size of the largest one.
 */
export interface Pic {
  base: string;
  widths: number[];
  width: number;
  height: number;
}

/** The long texts and checksums of one game, loaded with its page. */
export interface Details {
  info: Info;
  check: Check;
}

export type ShotKind = 'gameplay' | 'menu' | 'settings' | 'installer';

/** The pictures of one game. `blur` is a tiny picture as a data URL, for the backdrop. */
export interface GameImages {
  logo: Pic | null;
  shots: (Pic & { kind: ShotKind; caption: string })[];
  blur: string;
}

/** The newest release of a port. */
export interface Release {
  version: string;
  /** The day it was published, YYYY-MM-DD. */
  date: string;
  /** The address of the newest .dmg. It has no version, so it stays right after later releases. */
  url: string;
  /** The size of the .dmg. */
  bytes: number;
}

/** One file in games/. The slug is the file name. */
export interface GameEntry {
  game: Omit<Game, 'slug'>;
  info: Info;
  check: Check;
}

/** Marked-up text: b is bold, k is a key, c is code, a links to a section of the Install page. */
export type Part =
  string | { b: string } | { k: string } | { c: string } | { a: string; hash: `#${string}` };
export type Text = string | Part[];
