// SPDX-License-Identifier: MIT
import type { Game } from '../data/types.ts';
import { releaseOf, repoUrl } from '../lib/release.ts';

/** Download and GitHub, or the note that there is nothing to download yet. */
export function GameActions({ game }: { game: Game }) {
  const repo = repoUrl(game);
  if (repo === undefined) {
    return (
      <div className="act">
        <span className="soon">In development</span>
      </div>
    );
  }
  return (
    <div className="act">
      <a
        className="btn"
        href={releaseOf(game)?.url ?? `${repo}/releases`}
        aria-label={`Download ${game.title}, ${game.platform}`}
      >
        Download
      </a>
      <a className="btn o" href={repo} aria-label={`${game.title}, ${game.platform}, on GitHub`}>
        GitHub
      </a>
    </div>
  );
}
