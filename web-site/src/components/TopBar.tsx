// SPDX-License-Identifier: MIT
import { useMatch } from 'react-router';
import { toggleTheme } from '../lib/theme.ts';
import { PAGES } from '../site.ts';
import { PageLink } from './PageLink.tsx';

function Item({ to, children }: { to: string; children: string }) {
  const here = useMatch(to) !== null;
  const inside = useMatch('/games/:slug') !== null && to === '/';
  return (
    <PageLink to={to} aria-current={here ? 'page' : inside ? 'true' : undefined}>
      {children}
    </PageLink>
  );
}

/** Shows where it leads: the moon in the light theme, the sun in the dark one (layout.css). */
function ThemeButton() {
  return (
    <button
      type="button"
      className="th"
      aria-label="Switch between light and dark"
      onClick={toggleTheme}
    >
      <svg className="moon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />
      </svg>
      <svg className="sun" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
      </svg>
    </button>
  );
}

export function TopBar() {
  return (
    <div className="top">
      <nav className="gl" aria-label="Main">
        <Item to="/">Games</Item>
        <Item to={`/${PAGES.how}/`}>How it works</Item>
        <Item to={`/${PAGES.install}/`}>Install</Item>
        <ThemeButton />
      </nav>
    </div>
  );
}
