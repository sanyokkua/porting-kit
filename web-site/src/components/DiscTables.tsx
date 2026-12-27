// SPDX-License-Identifier: MIT
import { useLayoutEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { GAMES, loadDetails } from '../data/games.ts';
import type { HelpSection } from '../data/help.ts';
import type { Check, Game, Sum } from '../data/types.ts';
import { isReleased } from '../lib/release.ts';
import { DataTable } from './DataTable.tsx';
import { PageLink } from './PageLink.tsx';

type TableSection = Extract<HelpSection, { kind: 'discs' | 'checksums' }>;

/** The games that can be installed. */
const LISTED = GAMES.filter(isReleased);

function GameName({ game, link = true }: { game: Game; link?: boolean }) {
  return (
    <>
      {link ? (
        <PageLink to={`/games/${game.slug}/`} aria-label={`${game.title}, ${game.platform}`}>
          {game.title}
        </PageLink>
      ) : (
        game.title
      )}{' '}
      {/* The link's name has it already */}
      <small aria-hidden={link}>{game.platform}</small>
    </>
  );
}

/** Which edition each game needs. */
export function DiscTable({ section }: { section: TableSection }) {
  return (
    <DataTable
      labelledBy={section.id}
      head={section.head}
      rows={LISTED.map((game) => ({
        key: game.slug,
        cells: [<GameName key="game" game={game} />, game.needs, game.disk ?? 'Not measured yet'],
      }))}
    />
  );
}

/** The files of one game: the disc image first, then the programs. */
function filesOf({ image, programs }: Check): { name: string; sum: Sum; more: string[] }[] {
  const files = programs.map((sum) => ({ name: sum.file, sum, more: [] as string[] }));
  if (!image) return files;
  const more = image.note ? [image.file, image.note] : [image.file];
  return [{ name: 'Disc image', sum: image, more }, ...files];
}

/** The checksums of all games in a closed block. They are loaded when it opens. */
export function AllChecksums({ section }: { section: TableSection }) {
  const { hash } = useLocation();
  const box = useRef<HTMLDetailsElement>(null);
  const [checks, setChecks] = useState<{ game: Game; check: Check }[] | 'failed' | null>(null);

  // A link to the block opens it; App.tsx then focuses its line
  useLayoutEffect(() => {
    if (box.current && hash === `#${section.id}`) box.current.open = true;
  }, [hash, section.id]);

  const load = async () => {
    try {
      setChecks(
        await Promise.all(
          LISTED.map(async (game) => ({ game, check: (await loadDetails(game.slug)).check })),
        ),
      );
    } catch {
      setChecks('failed');
    }
  };

  return (
    <>
      {/* Not inside the summary: browsers hide a heading there from screen readers */}
      <h2 className="vh">Checksums</h2>
      <details
        ref={box}
        className="exp"
        onToggle={(event) => {
          if (event.currentTarget.open && !Array.isArray(checks)) void load();
        }}
      >
        <summary id={section.id}>{section.title}</summary>
        <p className="ld">{section.lead}</p>
        {checks === 'failed' && (
          <p role="alert">The checksums could not be loaded. Reload the page to try again.</p>
        )}
        {Array.isArray(checks) && (
          <DataTable
            labelledBy={section.id}
            head={section.head}
            rows={checks.flatMap(({ game, check }) =>
              filesOf(check).map(({ name, sum, more }, i) => ({
                key: `${game.slug} ${name}`,
                cells: [
                  <GameName key="game" game={game} link={i === 0} />,
                  <div key="file">
                    {name}
                    {more.map((line) => (
                      <small key={line}>{line}</small>
                    ))}
                  </div>,
                  <span key="sum" className="h">
                    {sum.kind}: <span>{sum.value}</span>
                  </span>,
                ],
              })),
            )}
          />
        )}
      </details>
    </>
  );
}
