# Website for the Mac game ports: design

The site is built; [docs/web-site.md](../../docs/web-site.md) says how it works and how to change it. This page keeps why it is
as it is. The look was approved on 2026-12-25.

## Why

The ports live in 21 GitHub repos. A person who wants to play has to find the right repo, the right file and the right
instructions. The site is one place where people without IT knowledge find a game, understand it, download the newest
installer, install it, change its settings and remove it, and get curious about the other games.

## Goals

- All 30 games, to download from 21 installers. A game in development can be shown too.
- Overview with search and filters (platform, series, genre, year, status); Download and GitHub on every card.
- A page per game with its own address, title and share preview.
- "How it works" (static recompilation in plain words) and "Install" (install, disc images, settings menu, remove,
  questions, which disc, checksums).
- Light and dark theme: follows the system, one button switches.
- Download always gives the newest release; nobody edits links by hand.
- The logo or title screen is each game's main picture; screens can be replaced by dropping files into a folder.
- Works on phones (320 px and up), tablets and desktops, in Safari, Chrome and Firefox.

- Adding a game is easy: one command makes the files from a template, one content file and one picture folder hold
  everything about it, and the build says what is missing. A skill explains it to AI agents.

## Not goals

No accounts, comments, analytics, cookies, own server, translations, blog or service worker. No live requests to GitHub from the
visitor's browser. No game files, links to game files, or advice on getting around copy protection.

## It would be a failure if

a visitor follows the steps with a supported copy and is refused; a download link is dead; the page claims more than was
tested; anything goes public early.

## Approaches

| Question | Chosen | Others, and why not |
|---|---|---|
| Addresses | Real paths (`/games/flatout-xbox/`). The build writes one HTML file per page with its own title, description and preview picture; React draws the content | `#` addresses: no share preview per game. Full server rendering: more parts for little gain |
| Newest release | A script asks GitHub during the build and writes `releases.json`; the site is rebuilt only when site files are pushed to `main` or by hand ("Run workflow"), never on a schedule. Download is GitHub's fixed address of the newest release (`releases/latest/download/<name>`), so it is right at once; version, size and date follow with the next build, so after a game's release run it once. On GitHub a lookup that still fails after two more attempts ends the run, so the site never goes back to an older version or a dead link | Asking from the browser: 60 requests per hour per address, slower, and tells GitHub about each visitor. |
| Pictures | Originals in `screenshots/<game>/`; the build makes small AVIF and WebP files | Hand-made sizes: easy to forget. An image service: another dependency |
| Game content | One typed file per game, `games/<slug>.ts`; lists, filters, counts and addresses come from the folder | One big list: several places to edit for one game. A CMS: a server or a service |
| Styles | Plain CSS with tokens for the colours | Tailwind or a component library: rewrites an approved look |

## Decisions

- **Folder** `web-site/` in `porting-kit`, self-contained (own `package.json`). Own code MIT.
- **Stack** React, TypeScript, Vite; React Router; Vitest, Playwright, axe; ESLint and Prettier. TypeScript stays at 6.0 with all
  strict rules, because typescript-eslint does not accept 7 yet (its peer range ends below 6.1, checked 2026-12-25).
- **Deploy** GitHub Actions to GitHub Pages, from `main` (this repo has no `master`). Address:
  `https://sanyokkua.github.io/porting-kit/`, so every path starts with `/porting-kit/`.
- **Closed gate** The deploy job runs only when the repository variable `WEB_SITE_DEPLOY` is `true`; only the maintainer sets it. The
  repo itself is public, so a push already shows the texts.
- **After a game's release** an agent may start the workflow itself, because the release was already approved. Pushing changed
  site files still needs the maintainer's OK.
- **Checksums** The installer's own value for the game's program, plus the whole disc image where one was hashed.
- **FlatOut and FlatOut 2** share one installer; both pages say so. The same goes for the five PC and the five PS1 games.
- **Status words** Playable, Partly tested (only some parts were played), In development.

## Screenshots

One folder per game, named like its address. Whoever adds a picture edits no code.

- `logo.png|jpg|webp`: the main picture, the game's logo or title screen, from the game itself (no art from the web).
  If missing, the first picture is used with the title written over it on cards.
- `NN-kind-short-name.png|jpg|webp`: shown by kind, then by number. `kind` is `gameplay`, `menu`, `settings` or `installer`.
- `captions.json`: one sentence per numbered picture, also read by screen readers. The logo needs none.
- Landscape, at least 1280 px wide, at most 3840 px and 3 MB. Low original resolution is fine, enlarged without blur.
  No personal data in the picture (user names in paths, notifications).
- `_shared/`: the help pages' pictures with fixed names (`SHARED_NAMES` in `scripts/images.ts`) and `social` (1200 x 630),
  the preview of the home page.

## Quality bar

| What | Limit |
|---|---|
| Lighthouse phone, median of 3 | performance 90 or more, accessibility, best practices and SEO 100 |
| JavaScript for the first page | 130 KB gzipped |
| Text contrast | 4.5:1 in both themes, also on glass over bright pictures |
| Touch targets | 44 x 44 px; inline text links excepted |
| Browsers | current Safari (WebKit), Chrome, Firefox. Without `light-dark()` the site stays light |
| Requests to other sites | none until the visitor clicks a link |

## What the reviews taught (must not come back)

1. Per-game disc needs: High Stakes (PC) needs an installed copy with VEG's Modern Patch, Porsche Unleashed (PC) an
   installed copy, version 3.5, whose `Porsche.exe` has the checksum on the game's page, plus the CD image for movies and
   music. Other 3.5 copies are refused, also ones updated with EA's patch. A shared sentence was wrong. Their cards and
   the place beside Download say it too (`notice`), so nobody downloads for nothing.
2. Search ignores apostrophe style, case and missing spaces, finds each word separately and knows other names (NFS, Philosopher's Stone,
   Road Challenge).
3. Filter menus stay on screen at every width; on short phones they scroll into view above the bottom bar.
4. The search text, filters and scroll place survive Back; menu links start at the top, and "Games" keeps the filter.
5. Focus goes to the new page's content, to a help section when linked, to the result count after "Clear".
6. In the picture viewer, Back closes only the viewer and stays on the game page. The page behind is locked; pictures can
   be swiped.
7. On a phone held sideways the bar must not cover Download, and content stays clear of the notch.
8. Copy says when it fails and selects the text.
9. Browser speed scores from a busy Mac vary (59 and 96 for the same page): measure three times on an idle machine.
