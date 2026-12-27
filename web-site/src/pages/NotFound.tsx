// SPDX-License-Identifier: MIT
import { PageLink } from '../components/PageLink.tsx';
import { SearchField } from '../components/SearchField.tsx';
import { usePageTitle } from '../lib/hooks.ts';

export function NotFound() {
  usePageTitle('Page not found');
  return (
    <div className="pg">
      <div className="ph">
        <h1>This page does not exist</h1>
        <p>The address may be old or mistyped. Search for a game, or look through all of them.</p>
        <div className="find">
          <SearchField placeholder="Search games" />
          <PageLink className="btn" to="/">
            See all games
          </PageLink>
        </div>
      </div>
    </div>
  );
}
