// SPDX-License-Identifier: MIT
import generated from '../generated/games.json' with { type: 'json' };
import type { Details, Game, Port } from './types.ts';

const content = generated as { games: Game[]; ports: Port[] };

export const GAMES = content.games;
export const PORTS = content.ports;

export function gameBySlug(slug: string): Game | undefined {
  return GAMES.find((game) => game.slug === slug);
}

export function portOf(game: Game): Port {
  const port = PORTS.find((p) => p.id === game.port);
  if (!port) throw new Error(`${game.slug}: no port "${game.port}"`);
  return port;
}

/** Each game has a file of its own for them. */
export async function loadDetails(slug: string): Promise<Details> {
  const files = import.meta.glob<Details>('../generated/info/*.json', {
    import: 'default',
  });
  const load = files[`../generated/info/${slug}.json`];
  if (!load) throw new Error(`no details for "${slug}"`);
  return load();
}
