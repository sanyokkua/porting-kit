// SPDX-License-Identifier: MIT
import { useRef } from 'react';
import { useLocation } from 'react-router';
import { GAMES } from '../data/games.ts';
import { NO_FILTER } from '../lib/filter.ts';
import { useCurrentGame, useFilter } from '../lib/hooks.ts';
import { SITE_NAME } from '../site.ts';
import { GameList } from './GameList.tsx';
import { PageLink } from './PageLink.tsx';
import { SearchField } from './SearchField.tsx';

export function Sidebar() {
  const side = useRef<HTMLElement>(null);
  const { found, setFilter } = useFilter();
  const { pathname } = useLocation();
  const current = useCurrentGame();
  // The open game stays in the list even when the filter leaves it out
  const listed = GAMES.filter((game) => game === current || found.includes(game));

  const clear = () => {
    setFilter(NO_FILTER);
    // The button goes away; the list that it fills again takes the focus
    side.current?.querySelector('nav')?.focus();
  };

  return (
    <aside className="side gl" ref={side}>
      <div className="hd">
        <PageLink to="/">{SITE_NAME}</PageLink>
        <SearchField area="List of games" />
        {/* The overview has its own count */}
        <p className="tot" hidden={pathname === '/' || found.length === GAMES.length}>
          <span aria-live="polite">
            {found.length} of {GAMES.length} games
          </span>
          <button type="button" onClick={clear}>
            Clear
          </button>
        </p>
      </div>
      <GameList games={listed} current={current} />
    </aside>
  );
}
