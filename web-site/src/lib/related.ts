// SPDX-License-Identifier: MIT
import { GAMES } from '../data/games.ts';
import type { Game } from '../data/types.ts';
import { isReleased } from './release.ts';

/** The other games that the installer of this one installs today. */
export function together(game: Game): Game[] {
  if (!isReleased(game)) return [];
  return GAMES.filter((other) => other !== game && other.port === game.port && isReleased(other));
}

/** The same game on another machine. */
export function twin(game: Game): Game | undefined {
  return GAMES.find((other) => other !== game && other.title === game.title);
}

/** `n` games to look at next: the nearest years of the same series, and one of another series. */
export function alike(game: Game, n: number): Game[] {
  const distance = (other: Game) => Math.abs(other.year - game.year);
  const otherGenre = (other: Game) => Number(other.genre !== game.genre);
  const others = GAMES.filter((other) => other.title !== game.title);
  const same = others
    .filter((other) => other.series === game.series)
    .sort((a, b) => distance(a) - distance(b));
  const rest = others
    .filter((other) => other.series !== game.series)
    .sort((a, b) => otherGenre(a) - otherGenre(b) || distance(a) - distance(b));
  return [...same.slice(0, n - 1), ...rest].slice(0, n);
}
