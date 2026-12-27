# The website of the ports

One place where a player finds a game, reads what works, downloads the newest installer and learns how to install, set up and
remove it. Address: `https://sanyokkua.github.io/porting-kit/`. It is public only when the maintainer has
[opened the gate](#deploy-and-its-gate).

To change something, follow the recipes in [skills/updating-web-site/SKILL.md](skills/updating-web-site/SKILL.md): a new release, a new
game, pictures, texts. They are written for agents and work for people too. This page explains how the site works.

## How it is built

A React app without a server: the build makes plain files, and GitHub Pages serves them.

```mermaid
flowchart LR
  G["games/*.ts<br>games/_ports.ts"] -- "npm run content<br>checks" --> D["src/generated/"]
  S["screenshots/"] -- "npm run images<br>checks, small pictures" --> D
  S --> I["public/img/"]
  H["GitHub releases"] -- "npm run releases" --> R["src/data/releases.json"]
  D --> V["vite build"]
  I --> V
  R --> V
  T["src/"] --> V
  V -- "scripts/pages.ts<br>one HTML file per address" --> O["dist/"]
  O -- "workflow, gate open" --> P["GitHub Pages"]
```

- **Content.** `games/<slug>.ts` holds everything about one game: `game` (card, filters, state), `info` (long texts) and `check`
  (checksums). The file name is the address: `/games/<slug>/`. The list, filters, counts and sitemap come from the
  folder, so a new game needs no code.
- **When the disc is not enough.** `game.notice` says in a few words what else a player needs, such as "Needs an installed, patched
  copy". It stands on the game's cards and beside Download. `needs` explains it and begins with "Your disc alone is not enough".
- **Ports.** `games/_ports.ts` lists the installers. One port can install several games. `repo` is `null` until the first
  release is public.
- **Pictures.** `screenshots/<slug>/` holds the originals. The build makes AVIF and WebP files in up to four widths. The names carry a hash
  of the content, so only changed pictures are made again.
- **Releases.** The build asks GitHub for the latest release of each port and takes its only `.dmg`. Download uses
  GitHub's address of the newest release (`releases/latest/download/<name>`), so the file name must stay the same in every
  release, without the version. The build asks up to three times. If
  GitHub does not answer or the release has no single `.dmg`, then on your Mac the last known version stays, with a warning; in the
  workflow the run ends and names the port, and the site stays as it is. Visitors' browsers never ask GitHub.
- **Pages.** `scripts/pages.ts` writes an HTML file with its own title, description and preview picture for each address, then
  `404.html` and `sitemap.xml`. React draws the content in the browser.

## Folders

| In `web-site/` | What |
|---|---|
| `games/` | one content file per game, `_ports.ts` for the installers |
| `screenshots/` | original pictures and captions, [rules](../web-site/screenshots/README.md); `_shared/` for the help pages |
| `templates/` | the start of a new game's file |
| `scripts/` | `new-game`, `content`, `images`, `releases`, `pages` |
| `src/data/` | help and "how it works" texts, types, `releases.json` |
| `src/components/`, `src/pages/`, `src/lib/`, `src/styles/` | the app |
| `src/site.ts` | name, address and description of the site |
| `tests/unit/`, `tests/e2e/`, `tests/fixtures/` | tests, and invented or frozen games for them |
| `src/generated/`, `public/img/`, `dist/` | made by the build, not committed |

## Commands

In `web-site/`, with Node 26:

| Command | What it does |
|---|---|
| `npm ci` | installs the tools, once |
| `npm run dev` | the site at `http://localhost:5173/porting-kit/`, follows changes in `src/` |
| `npm run new-game -- <slug> ...` | makes the files of a new game; without arguments it prints its usage |
| `npm run content`, `npm run images` | check and prepare the content and the pictures; the next commands do both by themselves |
| `npm run releases` | asks GitHub for the newest installers |
| `npm run format` | puts the files in order |
| `npm run check` | Prettier, ESLint, TypeScript |
| `npm test` | unit tests |
| `npm run build` | check, then the site in `dist/` |
| `npm run preview` | shows `dist/` at `http://localhost:4173/porting-kit/` |
| `npm run e2e` | browser tests of `dist/`, so build first; once before: `npx playwright install` |
| `E2E_FONT=Verdana npm run e2e` | the same with a wide font. GitHub's machine and many visitors do not have Apple's font: run it too after a change of the layout |

After a change in `games/` or `screenshots/`, `npm run dev` needs `npm run content` or `npm run images` in a second window.

## Tests

- **Unit tests** (Vitest) check the scripts, the data and the pages. Tests that need certain games use `tests/fixtures/`,
  so a new game breaks none. The real content is checked too: no TODO, no missing field, a release for each repository.
- **Browser tests** (Playwright) open the built site: addresses, phone sizes, keyboard, themes, the picture viewer,
  accessibility, and that no other host is asked. Chromium opens every game; WebKit, Firefox and the two phones open one
  game of each kind. They stop when `dist/` is missing or older than the sources. Run one such job at a time on a Mac.

## Deploy and its gate

[`.github/workflows/web-site.yml`](../.github/workflows/web-site.yml) runs after a push of site files to `main`, or by hand (Actions,
"web-site", "Run workflow" on `main`). There are no scheduled builds: **after a release of a port, start it once.** Download
gives the new version at once; until the build the page shows the old version number, size and date.

It asks for the releases, checks, tests, builds, runs the browser tests and then deploys. The deploy happens only from `main` and
only with the gate open. **To open the gate, two things are needed, and only the maintainer does them:**

1. repository settings, Pages, source "GitHub Actions";
2. the repository variable `WEB_SITE_DEPLOY` with the value `true`.

While the variable is anything else, the workflow only tests. There is nothing to publish then, so nobody starts it.

| Who may | What |
|---|---|
| an agent, by itself | start the workflow after a release that the maintainer approved, while the gate is open |
| an agent, after the maintainer's OK, each time | push changed site files |
| only the maintainer | the Pages setting and the variable |

## Checksums

A game's page shows the files we tested with, so that players can compare theirs. `check` in the game's file takes them:

- **`image`:** the whole disc image, with its size in bytes.

  ```sh
  shasum "<image>.iso"          # SHA-1, 40 digits
  stat -f %z "<image>.iso"      # bytes
  ```

  Of a disc with several tracks take the first `.bin` and keep its full name. Without a measured image leave `image` out.
- **`programs`:** the game's main program. The kind, SHA-1 or SHA-256, is the one that the port's own installer checks. Take the
  value from the port's repository, as it is in the released version. Without a release, take it from the port's code or its
  `games/<id>/game.json`, or measure the program on your own disc:

  | Platform | Where the port keeps it | Kind until now |
  |---|---|---|
  | PC, PlayStation | `games/<id>/game.json`, `exe_sha1` | SHA-1 |
  | PlayStation 2 | `games/<id>/game.json`, `program.sha1` | SHA-1 |
  | Xbox 360 | `games/<id>/game.json`, `xex.sha256`; in older ports `mac/import_disc.py` or `config/` | SHA-256 |
  | Xbox | only sums of its sections, so measure the file | SHA-1 |

  To measure, copy the file out of the image into a scratch folder (Xbox: `default.xbe`), run `shasum <file>`, or
  `shasum -a 256 <file>` for SHA-256, then delete the copy. Where the repository has a value, both must be equal.

Never change, move or commit a disc image or a file from it.

## Specifics

- **Base path.** The site lives under `/porting-kit/`. It comes from `SITE_URL` in `src/site.ts`. Links inside the app go
  through React Router, which adds it.
- **TypeScript 6.0.** typescript-eslint did not accept 7 on 2026-12-25 (its range ends below 6.1). Update both together.
- **Scripts run with plain `node`.** What they import ends in `.ts`, JSON needs `with { type: 'json' }`, and `games/` and `src/data/` have no JSX.
- **Runtime packages** are `react`, `react-dom` and `react-router`. The first page loads at most 130 KB of JavaScript (gzipped), or the
  build stops.
- **Privacy.** No cookies, no requests to other hosts; the browser stores only `theme`.
- **`GITHUB_TOKEN`** is optional for `npm run releases`; without it GitHub allows 60 questions an hour. It is never printed.

## When a check fails

| Message | What to do |
|---|---|
| `games/<slug>.ts: <field> is missing`, `still has a TODO` | fill the field, or delete the line if the template calls it optional |
| `has forbidden words`, `has HTML` | the rules are `TEXT_RULES` in `scripts/content.ts`; write the sentence another way |
| `game.status: must be "In development"` | the port in `games/_ports.ts` has `repo: null`: right before the first release, otherwise set it |
| `game.port: no port`, `game.next: no game` | correct the id or the file name |
| `game.notice: write 1 to 40 letters ...` | shorten it and take the full stop away, or delete the line when the disc alone is enough |
| `<field> must be a list` | write it in `[ ]`, also when there is only one |
| `screenshots/<slug>: this folder is missing`, `needs a logo or a numbered picture` | add pictures |
| `screenshots/...: wrong name`, `no caption`, too large | [picture rules](../web-site/screenshots/README.md) |
| `images: low resolution` | a warning; replace the picture when there is a better one |
| `releases: no release known for <repo>` | its first release is not public or has no single `.dmg`; until then `repo: null` |
| `warning: <repo>: ...; kept 0.1.2` | GitHub did not answer or the release is not usable. On your Mac the build goes on with 0.1.2 |
| `releases: no usable answer about <repo>` | the same in the workflow, which ends: repair the release if it is the cause, then start it again |
| `the newest version ... is lower than the known` | a release was withdrawn or tagged wrongly; the lower one is taken. Check the port's releases |
| a unit test about `releases` for a new game | run `npm run releases` once |
| Prettier names files | `npm run format` |
| `the first page loads ... KB` | load new code with `lazy()` in `src/routes.ts` |
| the workflow is green but the site is old | the gate is closed, or the run was not on `main` |
