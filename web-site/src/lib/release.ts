// SPDX-License-Identifier: MIT
import releases from '../data/releases.json' with { type: 'json' };
import { portOf } from '../data/games.ts';
import type { Game, Release } from '../data/types.ts';
import { GITHUB_URL } from '../site.ts';

const byRepo: Partial<Record<string, Release>> = releases;

/** The repository of a released game. A game can still be in development in a port that has one. */
const repoOf = (game: Game) => (game.status === 'In development' ? null : portOf(game).repo);

/** Whether there is an installer for the game: Download, version and "Which disc" depend on it. */
export const isReleased = (game: Game) => repoOf(game) !== null;

/** The newest release that installs the game. */
export function releaseOf(game: Game): Release | undefined {
  const repo = repoOf(game);
  return repo === null ? undefined : byRepo[repo];
}

export function repoUrl(game: Game): string | undefined {
  const repo = repoOf(game);
  return repo === null ? undefined : `${GITHUB_URL}/${repo}`;
}
