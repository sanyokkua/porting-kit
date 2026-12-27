// SPDX-License-Identifier: MIT
import type { CSSProperties } from 'react';
import { useLoaderData } from 'react-router';
import { GameCard } from '../components/GameCard.tsx';
import { GameInfo } from '../components/GameInfo.tsx';
import { GamePanel } from '../components/GamePanel.tsx';
import { Picture } from '../components/Picture.tsx';
import { Viewer, type ViewerPic } from '../components/Viewer.tsx';
import type { Details, Game as GameData } from '../data/types.ts';
import { day, gameTitle, megabytes } from '../lib/format.ts';
import { useCurrentGame, usePageTitle, useViewer } from '../lib/hooks.ts';
import { imagesOf } from '../lib/images.ts';
import { alike } from '../lib/related.ts';
import { isReleased, releaseOf } from '../lib/release.ts';
import { NotFound } from './NotFound.tsx';

export function Game() {
  const game = useCurrentGame();
  const details = useLoaderData<Details | null>();
  return game && details ? <GamePage game={game} details={details} /> : <NotFound />;
}

function GamePage({ game, details }: { game: GameData; details: Details }) {
  usePageTitle(gameTitle(game));
  const viewer = useViewer();
  const { logo, shots, blur } = imagesOf(game.slug);
  const pics: ViewerPic[] = logo
    ? [{ ...logo, caption: `The logo of ${game.title}, as the game shows it` }, ...shots]
    : shots;
  const [main, ...gallery] = pics;
  return (
    <article className="gp">
      {main && (
        <button
          type="button"
          className={logo ? 'big' : 'big fill'}
          style={{ '--amb': `url(${blur})` } as CSSProperties}
          onClick={(event) => {
            viewer.open(0, event.currentTarget);
          }}
        >
          <Picture
            pic={main}
            alt={main.caption}
            sizes="(max-width: 1000px) 100vw, 1080px"
            priority
          />
        </button>
      )}
      <GamePanel game={game} />
      {gallery.length > 0 && (
        <div className="row">
          {gallery.map((pic, i) => (
            <button
              key={pic.base}
              type="button"
              onClick={(event) => {
                viewer.open(i + 1, event.currentTarget);
              }}
            >
              <Picture
                pic={pic}
                alt={pic.caption}
                sizes={`(max-width: 640px) 74vw, ${String(Math.ceil(100 / gallery.length))}vw`}
              />
            </button>
          ))}
        </div>
      )}
      <State game={game} />
      <Facts game={game} />
      <GameInfo game={game} details={details} />
      <section className="more">
        <h2>You may also like</h2>
        <div className="grid">
          {alike(game, 3).map((other) => (
            <GameCard key={other.slug} game={other} />
          ))}
        </div>
      </section>
      {viewer.start !== null && (
        <Viewer
          pics={pics}
          start={viewer.start}
          onClose={viewer.close}
          onMove={viewer.move}
          label={`Pictures of ${game.title}, ${game.platform}`}
        />
      )}
    </article>
  );
}

/** How far the port is. A text that begins with the status word does not get it twice. */
function State({ game: { status, state } }: { game: GameData }) {
  const repeats = state.startsWith(status);
  return (
    <p className="st pn">
      <b>{repeats ? status : `${status}.`}</b>
      {repeats ? state.slice(status.length) : ` ${state}`}
    </p>
  );
}

function Facts({ game }: { game: GameData }) {
  const release = releaseOf(game);
  const facts: [string, string | undefined][] = [
    ['Made for', `${game.platform}, ${String(game.year)}`],
    ['You need', game.needs],
    ['Disk space', game.disk],
    [
      'Newest version',
      release && `${release.version}, ${day(release.date)}, ${megabytes(release.bytes)}`,
    ],
    [
      'Your Mac',
      isReleased(game)
        ? 'M1 or newer, with macOS 15 or newer'
        : 'Apple Silicon (M1 or newer), macOS 15 or newer',
    ],
  ];
  return (
    <dl className="fx">
      {facts.map(
        ([name, value]) =>
          value && (
            <div key={name} className="pn">
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ),
      )}
    </dl>
  );
}
