// SPDX-License-Identifier: MIT
import generated from '../generated/images.json' with { type: 'json' };
import type { GameImages, Pic } from '../data/types.ts';

const images = generated as Partial<Record<string, GameImages>>;

export function imagesOf(slug: string): GameImages {
  const found = images[slug];
  if (!found) throw new Error(`no pictures for "${slug}"`);
  return found;
}

/** The logo or title screen; while a game has none, its first picture. */
export function mainPicture(slug: string): Pic {
  const { logo, shots } = imagesOf(slug);
  const pic = logo ?? shots[0];
  if (!pic) throw new Error(`no pictures for "${slug}"`);
  return pic;
}
