---
name: updating-web-site
description: Use when a port got a new release and the ports website should offer it, when adding a game or a port to the website, or when changing its screenshots, logos, texts, status, checksums, install help, platforms, series or genres; also when `npm run content`, `npm run images`, `npm run releases` or the web-site workflow fails.
---

# Updating the website of the ports

## Overview

The site in `web-site/` is built from data: one content file per game (`games/<slug>.ts`), one picture folder per game
(`screenshots/<slug>/`), the installers (`games/_ports.ts`) and the newest releases from GitHub. Lists, filters, counts,
addresses and the sitemap follow from them.

**Core principle:** change the data, not the code. A new game needs no code and no test change; at most a sentence in
`src/data/help.ts` (recipe 2, step 7). The checks name the file, the field and the rule; do what they say.

Full guide (how it is built, commands, checksums, when a check fails): [web-site.md](../../web-site.md).

## Rules

- **Facts** come from the port's own README and `docs/`, its tests and measured files. General facts about the game come from public
  pages listed in `sources`, in your own words. What was not tested is not claimed.
- **No good public page for a fact:** leave the fact out. Delete an optional line, write fewer `facts`. List only pages that
  you opened and that say it; never invent a link.
- **Pictures** come from the game itself or our port, nothing from the web, no personal data in them.
- **Words** are plain and for players. `npm run content` refuses forbidden words and names the field; write the sentence
  another way.
- **Pushing needs the maintainer's OK, each time.** A push of site files to `main` publishes them. Commit on a branch and ask.
- **Starting the workflow** after a release that the maintainer approved needs no further question, but only while the
  repository variable `WEB_SITE_DEPLOY` is `true`. Otherwise the site is not public: do not start it.
- Never change `WEB_SITE_DEPLOY` or the Pages setting; they are the maintainer's.

## Which recipe

| What happened | Recipe |
|---|---|
| A port that is on the site has a new release | [1](#1-a-new-release) |
| A game is not on the site yet | [2](#2-add-a-game) |
| A game "In development" got its first release | [3](#3-a-game-leaves-in-development) |
| New or better pictures | [4](#4-pictures) |
| A text, status, checksum or the help changed | [5](#5-texts-status-checksums-help) |
| A new platform, series or genre | [6](#6-a-new-platform-series-or-genre) |

Recipes 2 to 6 run in `web-site/` with Node 26, after `npm ci` once. They all end with **the proof**:

```sh
npm run format && npm test && npm run build
npm run preview                                # http://localhost:4173/porting-kit/
```

Look at the changed page, in the light and the dark theme. Before asking for the push, run `npm run e2e` once (browser tests of
`dist/`; the first time `npx playwright install`). Run only one such job at a time.

## 1. A new release

Nothing to edit: the build asks GitHub for the newest version.

```sh
SITE=sanyokkua/porting-kit
gh variable get WEB_SITE_DEPLOY -R $SITE              # not found or not "true": stop, there is nothing to start
gh release view -R sanyokkua/<repo> --json tagName,isDraft,isPrerelease,assets   # exactly one .dmg, not a draft
gh workflow run web-site.yml --ref main -R $SITE
gh run list -w web-site.yml -L 1 -R $SITE             # after some seconds: the id of the run
gh run watch <id> --exit-status -R $SITE
gh run view <id> --log -R $SITE | grep -E 'releases: |warning: '
```

**Proof:** the run is green, no warning names your repo, and `https://sanyokkua.github.io/porting-kit/games/<slug>/` shows the new
version at "Newest version". If the run ends with "no usable answer about <repo>", GitHub did not answer
three times or the release has no single `.dmg`; the site stays as it was. Repair the release if it is the cause, start again.

If the release changed what the page says (status, features, accepted edition), do recipe 5 too.

## 2. Add a game

1. **Choose the names.** The slug is `<title>-<platform>`, lower case, for example `flatout-2-xbox`; it becomes the address, so
   it stays. The port id is short, for example `flatout`.
2. **Make the files** (quote titles with spaces):

   ```sh
   # a new port, already released
   npm run new-game -- flatout-xbox --title "FlatOut" --platform "Xbox" --port flatout --repo flatout-xbox-port
   # a new port without a public release
   npm run new-game -- mirrors-edge-xbox360 --title "Mirror’s Edge" --platform "Xbox 360" --port mirrors-edge --repo none
   # one more game of a port that is on the site
   npm run new-game -- flatout-2-xbox --title "FlatOut 2" --platform "Xbox" --port flatout
   ```

3. **Only for a new port:** look at its entry at the end of `games/_ports.ts`. The Install page describes the kit's shared
   installer; a port with another installer needs its own words there.
4. **Fill `games/<slug>.ts`.** A comment above each field says what it means, where the fact comes from, and gives an example.
   Delete optional lines that you cannot fill, then the comments. A finished neighbour of the same platform in
   `games/` shows the tone. Checksums: [how to measure](../../web-site.md#checksums).
   `npm run content` lists every TODO and missing field.
   `notice` is only for a game whose disc alone is not enough, such as an installed copy with a patch: a few words for the card
   and Download. `needs` then begins with "Your disc alone is not enough" and explains it. All other games: delete the line.
   For a game "In development", `adds` lists only what was seen working in the port, because the page calls it "what works
   today"; `state` says what is missing or untested; `next` names a similar game that can be downloaded.
5. **Add pictures:** recipe 4. At least a logo or one numbered picture.
6. **Released only:** `npm run releases` once, before the tests. It writes `src/data/releases.json`; commit it.
7. **Read the shared texts** in `src/data/help.ts` that speak about kinds of games: which file to
   drop. Correct them if the new game does not fit.
8. **The proof.** Then look:
   - **Search** finds the game by its title and by a word of `also`.
   - **Counts:** the line above the cards ("… games to download"; with a game in development "… games: … to download, … in development") has one game more. So have the
     number beside its platform, and the numbers in the menus Series, Genre and Status. In the menu Year its bar grew.
   - **Its page** has the pictures, "You need" and the checksums; Download with the version when released, no Download when
     in development.

Status "In development" needs no repository. "Playable" and "Partly tested" need a port with a repository.

## 3. A game leaves "In development"

After its first public release, with one `.dmg`:

1. `games/_ports.ts`: `repo: null` becomes `repo: '<repo>'`. All games of the port share this entry.
2. `games/<slug>.ts`: `status`, `state`, `needs`, `notice`, `disk`, `adds` as the port's README and player guide say now; delete `next`; checksums as in the
   released installer. `adds` can now list all that the release offers; `state` no longer names what is done.
3. Better pictures from the released version: recipe 4.
4. `npm run releases`, then steps 7 and 8 of recipe 2.

## 4. Pictures

1. Put them into `screenshots/<slug>/`: `logo.png` (title screen or logo) and `NN-kind-short-name.png`, kind `gameplay`, `menu`,
   `settings` or `installer`; `.jpg` and `.webp` work too. All rules: [screenshots/README.md](../../../web-site/screenshots/README.md).
2. One sentence per numbered picture in `captions.json`: `{ "01-gameplay-race-city.webp": "A night race in Olympic City" }`.
   The logo needs none. Ports keep their pictures under the same names in `docs/screenshots/<id>/`: copy the logo and the
   numbered ones, not `compare-*`. To replace a picture with another name, delete the old file and its caption.
3. `npm run images`, then the proof. Look at the page and at the card on the overview.

## 5. Texts, status, checksums, help

| What | Where |
|---|---|
| Everything about one game | `games/<slug>.ts` |
| Installer: repository | `games/_ports.ts` |
| Install and help | `src/data/help.ts` |
| How it works | `src/data/how.ts` |
| Name and description of the site, legal line | `src/site.ts` |

`games/` holds plain text. In `help.ts` a text can also be a list of parts: `{ b: 'Download' }` bold, `{ k: 'F1' }` a key,
`{ c: '.dmg' }` code, `{ a: 'Which disc do you need?', hash: '#which-disc' }` a link to a section of the Install page (its `id`).

Status: `Playable`; `Partly tested` when only the first hours were played; `In development`. Say in `state` what was not tested.
Then the proof.

## 6. A new platform, series or genre

- **Series:** write the new name in `series`. Same spelling in all its games. Nothing else.
- **Genre:** add it to `GENRES` in `src/data/types.ts`.
- **Platform:** this is the one case with code.
  1. Add it to `PLATFORMS` in `src/data/types.ts`. `npx tsc --noEmit` then names the drawing that is missing.
  2. Draw the machine in `src/components/PlatformBadge.tsx`: a simple shape of our own, not a logo.
  3. `src/data/how.ts`: a machine with its processor. `src/data/help.ts`: its kind of disc image under "What is a disc image?".

Then the proof; for a platform also look at How it works and Install.

## Common mistakes

| Mistake | Do instead |
|---|---|
| Changing code or a test because a new game "does not show" | Run the proof and read the first message: the data is incomplete |
| Copying a neighbour's checksum, disk space or `state` | Measure or read them for this game; unknown optional lines are deleted |
| Setting `repo` before the release is public | Leave `null` and "In development"; `npm run releases` fails otherwise |
| Editing `src/generated/`, `public/img/` or `dist/` | They are made by the build; edit the source |
| Editing `releases.json` by hand | `npm run releases` |
