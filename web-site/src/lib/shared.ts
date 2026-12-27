// SPDX-License-Identifier: MIT
import type { Pic } from '../data/types.ts';
import generated from '../generated/shared.json' with { type: 'json' };

const pictures = generated as Partial<Record<string, Pic>>;

/** A picture from screenshots/_shared/, by its name. Only the help pages need these. */
export function sharedPicture(name: string): Pic {
  const pic = pictures[name];
  if (!pic) throw new Error(`no picture "${name}" in screenshots/_shared/`);
  return pic;
}
