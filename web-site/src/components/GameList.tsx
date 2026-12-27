// SPDX-License-Identifier: MIT
import { useEffect, useRef } from 'react';
import type { Game } from '../data/types.ts';
import { mainPicture } from '../lib/images.ts';
import { PageLink } from './PageLink.tsx';
import { Picture } from './Picture.tsx';

function Row({ game, current }: { game: Game; current: boolean }) {
  return (
    <PageLink to={`/games/${game.slug}/`} aria-current={current ? 'page' : undefined}>
      <Picture pic={mainPicture(game.slug)} alt="" sizes="52px" />
      <span>
        {game.short}
        <small>
          {game.platform}, {game.year}
        </small>
      </span>
    </PageLink>
  );
}

/** The games by series. The open one is marked and brought to the middle when its page opens. */
export function GameList({ games, current }: { games: Game[]; current: Game | undefined }) {
  const list = useRef<HTMLElement>(null);

  useEffect(() => {
    const row = list.current?.querySelector<HTMLElement>('[aria-current]');
    if (list.current && row) {
      list.current.scrollTop = row.offsetTop - list.current.clientHeight / 2;
    }
  }, [current]);

  return (
    <nav className="list" ref={list} tabIndex={-1} aria-label="All games">
      {games.length === 0 && <p className="no">No game found</p>}
      {[...new Set(games.map((game) => game.series))].map((series) => (
        <section key={series}>
          <h2>{series}</h2>
          {games
            .filter((game) => game.series === series)
            .map((game) => (
              <Row key={game.slug} game={game} current={game === current} />
            ))}
        </section>
      ))}
    </nav>
  );
}
