// SPDX-License-Identifier: MIT
import { Fragment } from 'react';
import { gameBySlug } from '../data/games.ts';
import type { Game } from '../data/types.ts';
import { together, twin } from '../lib/related.ts';
import { isReleased } from '../lib/release.ts';
import { PAGES } from '../site.ts';
import { GameActions } from './GameActions.tsx';
import { PageLink } from './PageLink.tsx';
import { PlatformBadge } from './PlatformBadge.tsx';

/** `note` tells the link from others to the same game: in the sidebar and under "You may also like". */
const GameLink = ({ game, note }: { game: Game; note: string }) => (
  <PageLink to={`/games/${game.slug}/`} aria-label={`${game.title}, ${game.platform}, ${note}`}>
    {game.title}
  </PageLink>
);

/** What to do instead of a download, or what to know before it. */
function Start({ game }: { game: Game }) {
  if (!isReleased(game)) {
    const next = game.next === undefined ? undefined : gameBySlug(game.next);
    return (
      <p className="both">
        There is no download yet.
        {next && (
          <>
            {' '}
            Meanwhile, try <GameLink game={next} note="ready to play" />.
          </>
        )}
      </p>
    );
  }
  return (
    <p className="both">
      For Macs with an M1 chip or newer. macOS stops the first start, which is normal:{' '}
      <PageLink to={`/${PAGES.install}/`} hash="#install">
        see how to install
      </PageLink>
      .
    </p>
  );
}

/** "a", "a and b", "a, b and c" */
function separator(i: number, length: number): string {
  if (i === 0) return '';
  return i === length - 1 ? ' and ' : ', ';
}

function Bundle({ games }: { games: Game[] }) {
  return (
    <p className="both">
      <b>One installer, {games.length + 1} games.</b> The same download also installs{' '}
      {games.map((game, i) => (
        <Fragment key={game.slug}>
          {separator(i, games.length)}
          <GameLink game={game} note="same installer" />
        </Fragment>
      ))}
      . You need your own copy of each game you want to play.
    </p>
  );
}

/** The glass panel over the picture: what the game is, and how to get it. */
export function GamePanel({ game }: { game: Game }) {
  const bundled = together(game);
  const other = twin(game);
  return (
    <div className="pan gl">
      <div>
        <PlatformBadge platform={game.platform} />
        <h1>{game.title}</h1>
        <p>{game.text}</p>
        {game.notice && (
          <p className="req">
            <b>{game.notice}.</b> Your disc alone is not enough. Read “You need” below before you
            download.
          </p>
        )}
      </div>
      <GameActions game={game} />
      <Start game={game} />
      {bundled.length > 0 && <Bundle games={bundled} />}
      {other && (
        <p className="both">
          Also ported:{' '}
          <PageLink
            to={`/games/${other.slug}/`}
            aria-label={`the ${other.platform} version of ${other.title}`}
          >
            the {other.platform} version
          </PageLink>
          .
        </p>
      )}
    </div>
  );
}
