// SPDX-License-Identifier: MIT
import { useLayoutEffect, useMemo } from 'react';
import { useLocation, useMatch, useNavigate, type Location } from 'react-router';
import { GAMES, gameBySlug } from '../data/games.ts';
import type { Game } from '../data/types.ts';
import { SITE_NAME } from '../site.ts';
import { fromParams, matches, toParams, type Filter } from './filter.ts';

/**
 * What a scroll place belongs to: a step in the history. A page opened by its address has the key
 * "default"; its place belongs to that address with its section, so typing another one leads there.
 */
export const scrollKey = ({ key, pathname, hash, state }: Location): string =>
  (state as { place?: string } | null)?.place ?? (key === 'default' ? pathname + hash : key);

/** The filter lives in the address, so the sidebar, the overview and Back all share it. */
export function useFilter() {
  const location = useLocation();
  const { search, hash } = location;
  const navigate = useNavigate();
  const filter = useMemo(() => fromParams(new URLSearchParams(search)), [search]);
  const found = useMemo(() => GAMES.filter((game) => matches(game, filter)), [filter]);

  /** Changes the address of this page in place: no new step for Back, no jump to the top. */
  const setFilter = (next: Filter) => {
    void navigate(
      { search: toParams(next).toString(), hash },
      // The same scroll place: preventScrollReset would still jump to the section of the address.
      // Drawn at once: the next change starts from the drawn filter and would lose this one
      { state: { place: scrollKey(location) }, replace: true, flushSync: true },
    );
  };

  return { filter, found, setFilter };
}

/** The game whose page is open. */
export function useCurrentGame(): Game | undefined {
  const slug = useMatch('/games/:slug')?.params.slug;
  return slug === undefined ? undefined : gameBySlug(slug);
}

/**
 * The picture viewer is a step in the history with the same address, so Back closes only the
 * viewer. The step remembers the picture: after a reload the viewer shows it again.
 */
export function useViewer() {
  const location = useLocation();
  const navigate = useNavigate();
  const start = (location.state as { viewer?: number } | null)?.viewer ?? null;
  const show = (picture: number, replace: boolean) => {
    void navigate(
      { search: location.search, hash: location.hash },
      // Drawn at once, so that a second click already meets the open viewer
      { state: { viewer: picture, place: scrollKey(location) }, replace, flushSync: true },
    );
  };

  /** `opener` gets the focus back; Safari does not focus a button that is clicked. */
  const open = (picture: number, opener: HTMLElement) => {
    if (start !== null) return;
    opener.focus({ preventScroll: true });
    show(picture, false);
  };
  const move = (picture: number) => {
    if (start !== null) show(picture, true);
  };
  const close = () => {
    void navigate(-1);
  };
  return { start, open, move, close };
}

export function usePageTitle(title: string): void {
  useLayoutEffect(() => {
    document.title = `${title} | ${SITE_NAME}`;
  }, [title]);
}
