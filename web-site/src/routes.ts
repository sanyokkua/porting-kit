// SPDX-License-Identifier: MIT
import type { LoaderFunctionArgs, RouteObject } from 'react-router';
import { App } from './App.tsx';
import { gameBySlug, loadDetails } from './data/games.ts';
import { Broken } from './pages/Broken.tsx';
import { Home } from './pages/Home.tsx';
import { NotFound } from './pages/NotFound.tsx';
import { PAGES } from './site.ts';

/** Loads next to the code of the page. An unknown address has no details: the page says so. */
const details = ({ params: { slug = '' } }: LoaderFunctionArgs) =>
  gameBySlug(slug) ? loadDetails(slug) : null;

/**
 * The overview is in the first download. The other pages load with `lazy`, before the page
 * changes, so their content is there when the scroll place is restored.
 */
export const routes: RouteObject[] = [
  {
    path: '/',
    Component: App,
    children: [
      {
        // Inside the frame, so that the menu and the list stay
        ErrorBoundary: Broken,
        children: [
          { index: true, Component: Home },
          {
            path: 'games/:slug',
            loader: details,
            // Not for a change of the query or for the picture viewer
            shouldRevalidate: ({ currentParams, nextParams }) =>
              currentParams['slug'] !== nextParams['slug'],
            lazy: async () => ({ Component: (await import('./pages/Game.tsx')).Game }),
          },
          {
            path: PAGES.how,
            lazy: async () => ({ Component: (await import('./pages/How.tsx')).How }),
          },
          {
            path: PAGES.install,
            lazy: async () => ({ Component: (await import('./pages/Help.tsx')).Help }),
          },
          { path: '*', Component: NotFound },
        ],
      },
    ],
  },
];
