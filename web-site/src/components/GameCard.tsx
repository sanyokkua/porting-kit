// SPDX-License-Identifier: MIT
import type { CSSProperties } from 'react';
import type { Game } from '../data/types.ts';
import { imagesOf, mainPicture } from '../lib/images.ts';
import { GameActions } from './GameActions.tsx';
import { PageLink } from './PageLink.tsx';
import { Picture } from './Picture.tsx';
import { PlatformBadge } from './PlatformBadge.tsx';

// One column on phones; the columns of the grid are 290 to 450 px wide on larger screens
const SIZES = '(max-width: 640px) calc(100vw - 36px), 400px';

/** `priority`: the picture is on the first screen and loads at once. */
export function GameCard({ game, priority = false }: { game: Game; priority?: boolean }) {
  const { logo, blur } = imagesOf(game.slug);
  return (
    <article className="card pn">
      <div
        className={logo ? 'logo' : 'logo wm'}
        style={{ '--amb': `url(${blur})` } as CSSProperties}
      >
        <Picture pic={mainPicture(game.slug)} alt="" sizes={SIZES} priority={priority} />
        {!logo && <b aria-hidden="true">{game.title}</b>}
      </div>
      <div className="b">
        <PlatformBadge platform={game.platform} />
        <h3>
          {/* The same game on two machines has the same title */}
          <PageLink to={`/games/${game.slug}/`} aria-label={`${game.title}, ${game.platform}`}>
            {game.title}
          </PageLink>
        </h3>
        <p className="m">
          {game.year}, {game.genre}
          {game.status === 'Partly tested' && '. Partly tested'}
          {game.notice && (
            <>
              . <b>{game.notice}</b>
            </>
          )}
        </p>
        <GameActions game={game} />
      </div>
    </article>
  );
}
