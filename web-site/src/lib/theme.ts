// SPDX-License-Identifier: MIT
// The theme is the content of <meta name="color-scheme">; "light dark" follows the system.
// index.html applies the stored choice before the first paint.
const FOLLOW = 'light dark';
const KEY = 'theme';

interface Theme {
  meta: string;
  store: 'light' | 'dark' | null;
}

/** The other theme than the one on screen. Nothing is stored when it is what the system shows. */
export function nextTheme(meta: string, systemDark: boolean): Theme {
  const shown = meta === FOLLOW ? (systemDark ? 'dark' : 'light') : meta;
  const next = shown === 'dark' ? 'light' : 'dark';
  return (next === 'dark') === systemDark
    ? { meta: FOLLOW, store: null }
    : { meta: next, store: next };
}

function metaTag(): HTMLMetaElement {
  const tag = document.querySelector<HTMLMetaElement>('meta[name=color-scheme]');
  if (!tag) throw new Error('index.html has no color-scheme meta tag');
  return tag;
}

export function toggleTheme(): void {
  const tag = metaTag();
  const next = nextTheme(tag.content, matchMedia('(prefers-color-scheme: dark)').matches);
  tag.content = next.meta;
  try {
    if (next.store) localStorage.setItem(KEY, next.store);
    else localStorage.removeItem(KEY);
  } catch {
    // Storage is blocked: the choice lasts until the page is closed
  }
}

/** Follows a choice made in another tab. The key is null when all storage was cleared there. */
export function watchTheme(): void {
  window.addEventListener('storage', (event) => {
    if (event.key === KEY || event.key === null) metaTag().content = event.newValue ?? FOLLOW;
  });
}
