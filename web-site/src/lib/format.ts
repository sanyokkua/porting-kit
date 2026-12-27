// SPDX-License-Identifier: MIT
import type { Game } from '../data/types.ts';

const DAY = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

/** "2026-12-24" as "24 Dec 2026". */
export function day(date: string): string {
  return DAY.format(new Date(date));
}

export function megabytes(count: number): string {
  return `${(count / 1e6).toFixed(1)} MB`;
}

export function bytes(count: number): string {
  return `${count.toLocaleString('en-US')} bytes`;
}

/** The title of a game's page, without the name of the site. */
export function gameTitle({ title, platform }: Pick<Game, 'title' | 'platform'>): string {
  return `${title} (${platform}) for Mac`;
}
