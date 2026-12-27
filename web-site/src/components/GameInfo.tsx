// SPDX-License-Identifier: MIT
import type { Details, Game, Info } from '../data/types.ts';
import { isReleased } from '../lib/release.ts';
import { PAGES } from '../site.ts';
import { Checksums } from './Checksums.tsx';
import { PageLink } from './PageLink.tsx';

const GLANCE = [
  ['studio', 'Made by'],
  ['publisher', 'Published by'],
  ['released', 'First released'],
  ['genre', 'Kind of game'],
  ['world', 'World'],
  ['players', 'Players'],
  ['engine', 'Game engine'],
] as const;

/** What the console or PC drew, as a sentence; empty when nothing is known. */
function original({ res, fps }: Info['original']): string {
  if (!res && !fps) return '';
  const picture = res ? `a picture of ${res} dots` : 'its picture';
  if (!fps) return `The original drew ${picture}. `;
  const speed = /^\d+$/.test(fps) ? `${fps} times a second` : `at ${fps} pictures a second`;
  return `The original drew ${picture}${res ? ',' : ''} ${speed}. `;
}

/** The long part of a game's page: the game, what the Mac version adds, checksums, sources. */
export function GameInfo({ game, details }: { game: Game; details: Details }) {
  const { info, check } = details;
  return (
    <div className="info pn">
      <section className="two about">
        <div>
          <h2>About the game</h2>
          {info.about.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          {info.story && (
            <>
              <h3>The story</h3>
              <p>{info.story}</p>
            </>
          )}
        </div>
        <div>
          <h3>How it plays</h3>
          <ul className="play">
            {info.play.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      </section>
      <section>
        <h2>What the Mac version adds</h2>
        <p className="ld">
          {original(info.original)}
          {isReleased(game)
            ? 'You choose what to use in the settings menu.'
            : 'The port is still in development; this is what works today.'}
        </p>
        <ul className="adds">
          {info.adds.map(({ t, b }) => (
            <li key={t}>
              <h3>{t}</h3>
              <p>{b}</p>
            </li>
          ))}
        </ul>
        <p className="nt">
          <PageLink to={`/${PAGES.how}/`} hash="#words">
            New to words like resolution or anti-aliasing? They are explained here.
          </PageLink>
        </p>
      </section>
      <section className="two">
        <div>
          <h2>Good to know</h2>
          <ul className="know">
            {info.facts.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
        </div>
        <div>
          <h2>At a glance</h2>
          <dl className="gla">
            {GLANCE.map(
              ([key, label]) =>
                info[key] && (
                  <div key={key}>
                    <dt>{label}</dt>
                    <dd>{info[key]}</dd>
                  </div>
                ),
            )}
          </dl>
        </div>
      </section>
      <Checksums check={check} platform={game.platform} released={isReleased(game)} />
      <p className="src">
        Read more about the original:{' '}
        {info.sources.map(({ t, u }, i) => (
          <span key={u}>
            {i > 0 && ', '}
            <a href={u}>{t}</a>
          </span>
        ))}
      </p>
    </div>
  );
}
