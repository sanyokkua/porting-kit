// SPDX-License-Identifier: MIT
import { PageLink } from '../components/PageLink.tsx';
import { usePageTitle } from '../lib/hooks.ts';

/** When the code of a page cannot be loaded, for example because a new version replaced it. */
export function Broken() {
  usePageTitle('Page not loaded');
  return (
    <div className="pg">
      <div className="ph">
        <h1>This page could not be loaded</h1>
        <p>The site may have a new version, or the connection was lost for a moment.</p>
        <div className="find">
          <button
            type="button"
            className="btn"
            onClick={() => {
              window.location.reload();
            }}
          >
            Reload
          </button>
          <PageLink className="btn o" to="/">
            See all games
          </PageLink>
        </div>
      </div>
    </div>
  );
}
