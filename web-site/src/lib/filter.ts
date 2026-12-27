// SPDX-License-Identifier: MIT
import { GAMES } from '../data/games.ts';
import {
  GENRES,
  PLATFORMS,
  STATUSES,
  type Game,
  type Genre,
  type Platform,
  type Status,
} from '../data/types.ts';

export interface Filter {
  /** The search text as typed. */
  q: string;
  platform: Platform[];
  series: string[];
  genre: Genre[];
  year: number[];
  status: Status[];
}

export type FilterKey = Exclude<keyof Filter, 'q'>;

export const NO_FILTER: Filter = {
  q: '',
  platform: [],
  series: [],
  genre: [],
  year: [],
  status: [],
};

/** Everything one can choose, in the order it is shown. */
const VALUES: Omit<Filter, 'q'> = {
  platform: [...PLATFORMS],
  series: [...new Set(GAMES.map((game) => game.series))],
  genre: [...GENRES],
  year: [...new Set(GAMES.map((game) => game.year))].sort((a, b) => a - b),
  status: [...STATUSES],
};

const KEYS = Object.keys(VALUES) as FilterKey[];

/** Text for comparing: small letters, without accents, apostrophes and marks. */
export function plain(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f’'‘`:.,]/g, '');
}

/** "Need for Speed" is also found as "nfs". */
function initials(series: string): string {
  return series
    .split(' ')
    .map((word) => word.charAt(0))
    .join('');
}

function finds(game: Game, q: string): boolean {
  // Without spaces, so that "flatout2" is found too. One by one: two of them are not one word.
  const texts = [
    game.title,
    game.short,
    game.platform,
    game.series,
    initials(game.series),
    String(game.year),
    game.genre,
    ...game.also,
  ].map((text) => plain(text).replace(/\s+/g, ''));
  return plain(q)
    .split(/\s+/)
    .every((word) => texts.some((text) => text.includes(word)));
}

function allows(game: Game, filter: Filter, key: FilterKey): boolean {
  const chosen: readonly (string | number)[] = filter[key];
  return chosen.length === 0 || chosen.includes(game[key]);
}

/** Values of one kind widen the result, different kinds narrow it. */
export function matches(game: Game, filter: Filter): boolean {
  return finds(game, filter.q) && KEYS.every((key) => allows(game, filter, key));
}

/** How many games each value of one kind would show, next to the other choices. */
export function counts(filter: Filter, key: FilterKey): Map<string, number> {
  const others = GAMES.filter((game) => matches(game, { ...filter, [key]: [] }));
  return new Map(
    VALUES[key].map((value) => [
      String(value),
      others.filter((game) => game[key] === value).length,
    ]),
  );
}

/** The filter as the part of the address after "?"; what is not chosen is left out. */
export function toParams(filter: Filter): URLSearchParams {
  const params = new URLSearchParams();
  if (filter.q) params.set('q', filter.q);
  for (const key of KEYS) for (const value of filter[key]) params.append(key, String(value));
  return params;
}

/** Reads the filter from an address. Values that no game or list has are dropped. */
export function fromParams(params: URLSearchParams): Filter {
  const known = <T extends string | number>(key: FilterKey, values: T[]): T[] => {
    const asked = params.getAll(key);
    return values.filter((value) => asked.includes(String(value)));
  };
  return {
    q: params.get('q') ?? '',
    platform: known('platform', VALUES.platform),
    series: known('series', VALUES.series),
    genre: known('genre', VALUES.genre),
    year: known('year', VALUES.year),
    status: known('status', VALUES.status),
  };
}

/** The filter with one value chosen, or taken away when it was chosen. */
export function toggle(filter: Filter, key: FilterKey, value: string): Filter {
  const params = toParams(filter);
  if (params.getAll(key).includes(value)) params.delete(key, value);
  else params.append(key, value);
  return fromParams(params);
}

/**
 * The order of the overview: the series take turns, newest games first, so that the first screen
 * shows a bit of everything. Games in development come last.
 */
export function mixed(games: Game[]): Game[] {
  const soon = (game: Game) => Number(game.status === 'In development');
  const place = new Map<Game, number>();
  for (const series of new Set(games.map((game) => game.series))) {
    const own = games
      .filter((game) => game.series === series)
      .sort((a, b) => soon(a) - soon(b) || b.year - a.year);
    const released = own.filter((game) => !soon(game)).length;
    // Below 1 for released games, above 1 in development, Infinity for a series without a release
    own.forEach((game, i) => place.set(game, (i + 0.5) / released));
  }
  const placeOf = (game: Game) => place.get(game) ?? 0;
  // "|| 0": Infinity minus Infinity is not a number; those keep their order
  return games.toSorted((a, b) => placeOf(a) - placeOf(b) || 0);
}
