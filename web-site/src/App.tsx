// SPDX-License-Identifier: MIT
import {
  ViewTransition,
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type MouseEvent,
} from 'react';
import {
  NavigationType,
  Outlet,
  ScrollRestoration,
  useLocation,
  useNavigationType,
  type Location,
} from 'react-router';
import { Sidebar } from './components/Sidebar.tsx';
import { TopBar } from './components/TopBar.tsx';
import { scrollKey, useCurrentGame } from './lib/hooks.ts';
import { imagesOf } from './lib/images.ts';
import { LEGAL } from './site.ts';

const isOnScreen = (element: Element) => {
  const { top, bottom } = element.getBoundingClientRect();
  return bottom >= 0 && top < window.innerHeight;
};

/** The frame around every page. */
export function App() {
  const location = useLocation();
  const { pathname } = location;
  const isPop = useNavigationType() === NavigationType.Pop;
  const game = useCurrentGame();
  const main = useRef<HTMLElement>(null);
  const shown = useRef<Location>(null);

  // A new page gets the focus, or the heading that the link names, also when it is clicked again.
  // A new query and the picture viewer, which have a state, change nothing.
  useLayoutEffect(() => {
    const before = shown.current;
    shown.current = location;
    const { hash, search } = location;
    const isNewPage = before?.pathname !== location.pathname;
    const isSameLink = !isPop && before?.search === search && location.state === null;
    if (!isNewPage && before.hash === hash && !isSameLink) return;

    const section = hash ? document.getElementById(hash.slice(1)) : null;
    // Back has already brought the old scroll place, which can be far from the heading
    if (section && (!isPop || isOnScreen(section))) {
      // The line of a closed block takes the focus by itself and stays reachable with Tab
      if (section.localName !== 'summary') section.tabIndex = -1;
      section.focus({ preventScroll: true });
    } else if (before && isNewPage) {
      main.current?.focus({ preventScroll: true });
    }
  }, [location, isPop]);

  const skip = (event: MouseEvent) => {
    event.preventDefault();
    main.current?.focus();
    main.current?.scrollIntoView();
  };

  const backdrop = game ? { '--amb': `url(${imagesOf(game.slug).blur})` } : {};
  return (
    <>
      <a className="skip" href="#m" onClick={skip}>
        Skip to content
      </a>
      <div className="amb" style={backdrop as CSSProperties} />
      <Sidebar />
      <TopBar />
      <main id="m" tabIndex={-1} ref={main}>
        {/* The key makes a new page fade in; a change of the query fades nothing */}
        <ViewTransition key={pathname} default="none" enter="auto" exit="auto">
          <Outlet />
        </ViewTransition>
      </main>
      <footer>
        <p className="legal">{LEGAL}</p>
      </footer>
      <ScrollRestoration getKey={scrollKey} />
    </>
  );
}
