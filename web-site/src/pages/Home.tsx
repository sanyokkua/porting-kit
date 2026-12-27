// SPDX-License-Identifier: MIT
import { useRef } from 'react';
import { Filters } from '../components/Filters.tsx';
import { GameCard } from '../components/GameCard.tsx';
import { SearchField } from '../components/SearchField.tsx';
import { GAMES } from '../data/games.ts';
import { NO_FILTER, mixed, toParams } from '../lib/filter.ts';
import { useFilter, usePageTitle } from '../lib/hooks.ts';
import { isReleased } from '../lib/release.ts';

const ALL = String(GAMES.length);
const RELEASED = GAMES.filter(isReleased).length;
const SOON = GAMES.length - RELEASED;
const SUMMARY =
  SOON === 0
    ? `${ALL} games to download`
    : `${ALL} games: ${String(RELEASED)} to download, ${String(SOON)} in development`;

export function Home() {
  usePageTitle('Games');
  const { filter, found, setFilter } = useFilter();
  const count = useRef<HTMLSpanElement>(null);
  const filtered = toParams(filter).toString() !== '';

  const clear = () => {
    setFilter(NO_FILTER);
    // The button goes away
    count.current?.focus();
  };

  return (
    <div className="ov">
      <h1>Classic games, at home on your Mac</h1>
      <p className="in">
        Your own discs from PC, PlayStation and Xbox, turned into native Apple Silicon apps. Free
        and open source.
      </p>
      <p className="you">
        You need a Mac with M1 or newer, macOS 15 or newer, and your own copy of each game.
        Unofficial fan projects, no game files offered.
      </p>
      <div className="mob">
        <SearchField placeholder={`Search ${ALL} games`} />
      </div>
      <p className="phone">To download, open this page on your Mac.</p>
      <Filters />
      <p className="tot">
        <span ref={count} tabIndex={-1} aria-live="polite">
          {filtered ? `${String(found.length)} of ${ALL} games` : SUMMARY}
        </span>
        {filtered && (
          <button type="button" onClick={clear}>
            Clear filters
          </button>
        )}
      </p>
      <h2 className="vh">Games</h2>
      <div className="grid">
        {mixed(found).map((game, i) => (
          <GameCard key={game.slug} game={game} priority={i < 3} />
        ))}
        {found.length === 0 && (
          <div className="none">
            <h3>No game matches these filters</h3>
            <p>Take one away, or start over.</p>
            <button type="button" className="btn" onClick={clear}>
              Clear filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
