// SPDX-License-Identifier: MIT
// Stands in for src/data/games.ts: a frozen list, so that a new game breaks no test
import type { Details, Game, Port } from '../../src/data/types.ts';
import allGames from './all-games.json' with { type: 'json' };
import { ENTRIES } from './games.ts';

export const GAMES = allGames as Game[];

const inDevelopment = (id: string) =>
  GAMES.some((game) => game.port === id && game.status === 'In development');

/** Every port has a repo of the same name, except those in development. */
export const PORTS: Port[] = [...new Set(GAMES.map((game) => game.port))].map((id) => ({
  id,
  repo: inDevelopment(id) ? null : id,
}));

export function gameBySlug(slug: string): Game | undefined {
  return GAMES.find((game) => game.slug === slug);
}

export function portOf(game: Game): Port {
  const port = PORTS.find(({ id }) => id === game.port);
  if (!port) throw new Error(`no port "${game.port}"`);
  return port;
}

/** The same long texts for every game. */
export function loadDetails(): Promise<Details> {
  const { info, check } = ENTRIES['beta-one'];
  return Promise.resolve({ info, check });
}
