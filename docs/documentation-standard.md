# Documentation standard for port repos

Every port has the same README, the same `docs/` folder and the same kind of `AGENTS.md`. A visitor who has read one port's
README finds everything in the next one. This page is the only place for these rules; other pages link here.

- **Templates:** `../template/repo/`. The headings there are the standard; the checker reads them from there.
- **Checker:** `/usr/bin/python3 -IB tools/docs_check.py <port>` ([section 9](#9-the-checker)).
- **Converting or reviewing a port:** the skill [updating-port-docs](skills/updating-port-docs/SKILL.md).

Adopted 2026-12-25. Ports made earlier are converted one by one.

## 1. Who reads what

| Reader | Reads | Wants |
|---|---|---|
| A player, no IT knowledge | `README.md`, `docs/player-guide.md`, `docs/troubleshooting.md` | what it is, does it work, how to install and play |
| A developer | `docs/development.md`, `docs/architecture.md`, `docs/games/<id>.md` | how to build, how it works, what is special |
| An AI agent | `AGENTS.md` first, then the developer pages and the logs | rules, commands, traps, what "done" means |

Write each page for its reader. When a text serves two readers, split it.

## 2. Files

```text
<port>/
  README.md                    for players; the same sections in every port (section 3)
  AGENTS.md                    for AI agents and developers (section 5)
  CLAUDE.md                    one line: @AGENTS.md
  CHANGELOG.md  VERSION        release-and-installer.md, section 10: also the source of the release page
  LICENSE  NOTICE  THIRD_PARTY_NOTICES.md  LICENSES/     licensing-and-credits.md
  docs/
    README.md                  index: every document and who it is for
    player-guide.md            how to: controls, every setting, speed, saves, folders, update, remove
    troubleshooting.md         install problems, game problems, known issues, logs, how to report
    architecture.md            how the port works, with diagrams
    development.md             build, run, test, diagnostics, installer, release
    games/<id>.md              game notes: supported discs and checksums, what is special, traps, addresses, fixes
    PORTING-<id>.md            the log: each problem, its cause, the fix, the evidence
    settings-audit-<id>.md     the proof of each settings row; the measured base picture size
    RESEARCH-<id>.md           optional in finished ports: the research before the port
    research/                  optional: longer studies
    screenshots/<id>/          pictures (section 6)
    upstream-patches/          where vendored code came from
```

- `<id>` is the folder name in `games/`. It is in the file names also when the port has one game.
- Other documents are allowed when a reader needs them. Each one is listed in `docs/README.md`.
- README files inside shared or vendored folders (`installer/`, `overlay/`, `engine/`) are not part of this standard.

## 3. README

These sections, these headings, this order. No others.

| Section | Holds | Goes to `docs/` instead |
|---|---|---|
| Title | logo; `# <Full game title> for Mac`; one sentence; links; the fan-project note; the table of game facts | version history, test status |
| `About` | the game in one or two sentences; what the port is; up to eight points it adds; the free-time sentence | how it works inside |
| `Screenshots` | in this order: main menu, gameplay, settings menu, the macOS security warning, the comparisons (section 6) | a larger gallery |
| `Install` | what you need; five steps; the macOS warning; on Xbox 360 the paragraph **First start:** (below); update and remove in two sentences | upgrade notes, headless install |
| `Controls and settings` | the main controls; how to open the settings menu; one table row per menu section | every key, every setting, defaults, sizes, speed |
| `Known issues` | up to five a player will meet, with what to do | causes, measurements, rare cases |
| `Build the installer yourself` | what you need; the commands from clone to `.dmg` | tests, diagnostics, variables |
| `What is in this repository` | one row per main folder; one row per main document; the porting kit link | internals |
| `Credits` | one table, one row per project whose code, library or font is in the port (small parts inside the translator stand only in the notices); then the fixed link line; no other text | history of replaced code (the log) |
| `License` | two to four sentences | blockers (the log), details (`NOTICE`) |
| `Legal notice` | the trademarks and their owners; the fixed text | |

**First start (Xbox 360):** after the steps, one paragraph that begins with `**First start:**` and says when the graphics (shaders) are prepared and how
long it takes. The installer does it at every install, update and Rebuild, so the first start is quick; after an update of macOS the game does it again before its menu,
once. Give the measured time and the Mac; a busy Mac takes longer. The DMG's read-me repeats this paragraph at the step "Play".

**Quitting:** the player guide's `Saving and quitting` says "To quit, ..." and, in the same paragraph, what happens to the progress in this game. The DMG's
read-me repeats it from there.

**The macOS picture** is the same in every port, so beside it stands: "The picture is an example: your installer has another name."

**Length:** 800 to 1300 words for one game, plus up to 150 for each further game. Code blocks do not count.

**Game facts:** game, developer and publisher, year and genre, ported from (platform and disc version), runs on, status and
version. Take them from the game's credits or box, or the kit's page of the game; else from a public reference, with its link in the game
notes. Never from memory.

**Status** is one of these words, with the version. The website uses the same ones.

| Status | Means |
|---|---|
| Playable | played in its main modes; no known problem stops the player |
| Partly tested | runs well as far as it was played; say how far |
| In development | not released |

**Several games in one repo:** the title names the collection. The facts become a table with one row per game: logo, title,
year, developer, status, link to the game notes. Screenshots stand in one `<details>` block per game, the first one open. The
comparisons are shown for one game. `Install` has one table row per game: which copy works, disk space. Controls and settings hold
what all games share; what differs is in the player guide.

**Fixed sentences.** The template holds them; do not rephrase them in a port:

- the fan-project note under the title: "This is an unofficial fan project, made in free time. No game files are included: you
  need your own copy of the game.";
- "It is not an emulator." and "The project is worked on when there is free time, so answers and fixes can take a while.";
- the macOS step ("Open Anyway") and the picture of the security warning;
- how to update and remove (**Rebuild**, **Remove**);
- the last line of `Credits`;
- the paragraph about game code in `Legal notice`.

The link to the website comes under the title once the website is public.

## 4. The other documents

The templates name the sections, and a page has these sections only, in this order. Only the player guide may end with one more, `More pictures`. A
port's special topic goes under a `###` heading of the section it belongs to. What belongs where:

- **Player guide:** the full keyboard and controller tables, one row per setting (what it does, choices, default), the
  picture sizes of Resolution Scale, measured speed, saves, folders, update and remove. Still plain words: a setting's effect,
  not its proof.
- **Troubleshooting:** symptom first, then what to do. Known issues say what the player sees. "Cause unknown" is a fine
  answer.
- **Architecture:** the two diagrams (from disc to app; while you play) and the parts behind them.
- **Development:** commands that were run as written. Every environment variable a developer needs, in one table.
- **Game notes:** facts about this game: discs with checksums, engine, clock, picture, addresses with how each is known, fixes in one
  line each with a link into the log. The kit's `docs/games/<game>.md` holds what other ports can learn from.
- **Logs** (`PORTING-`, `settings-audit-`, `RESEARCH-`): history and evidence. Dates, runs and measurements belong here. The status
  line at the top (version, date, state) is kept up to date; an old log without one gets one.
- **The papers in the DMG** are made from these documents ([what the DMG holds](release-and-installer.md#1-what-the-dmg-holds)). A port writes none.

## 5. AGENTS.md

Instructions, not documentation: under 200 lines, links instead of copies. The template's sections:

1. **This port:** id, platform, engine, branch, variables, sibling ports, GitHub description and topics (section 7).
2. **Read before you work:** game notes, troubleshooting, development, and the kit's pages for the platform, engine and game.
3. **Rules**, 4. **Shared code**, 5. **Commands**, 6. **Traps** (only those that cost time here).
7. **Done means:** the checklist an agent goes through before it says "done": evidence, tests, docs, **findings written
   into the porting kit**, **cleanup**, what was not checked.

## 6. Pictures

One folder per game: `docs/screenshots/<id>/`. The website uses the same names, so a picture is taken once.

| Name | What |
|---|---|
| `logo.webp` | the game's logo or title screen, from the game itself (no art from the web) |
| `NN-kind-short-name.webp` | `kind` is `menu`, `gameplay`, `settings` or `installer`; `NN` only keeps the names apart and sorts pictures of one kind |
| `compare-scale-1x.webp`, `-2x`, `-4x` | the same moment at three steps of Resolution Scale (1x is the original) |
| `compare-picture-4x3.webp`, `-16x9`, `-16x10` | the same moment in each picture shape the port offers; the original first (Xbox 360: usually 16:9, so `-16x9`, `-16x10`, `-21x9`) |
| `compare-<setting>-<choice>.webp` | another setting worth showing, for the player guide |

- **The order in every README** (the checker looks at it):
  1. main menu (then other menus of the game);
  2. gameplay, two or three pictures from different modes;
  3. settings menu;
  4. the macOS security warning (`macos/2-open-anyway.webp`, the same in every port);
  5. **Resolution Scale**: 1x, 2x, 4x;
  6. **Aspect Ratio**: the original first;
  7. anything else.

  The logo stands above the title. In a repo with several games, 1 to 3 stand in each game's block, 4 to 7 once below them. A port without a
  setting has no comparison for it. Files are not renamed only for the order.
- WebP (JPG and PNG are allowed), at least 1280 pixels wide (a picture of the installer's window: its own size), under 500 KB. Enlarge a small original by whole steps without
  blur (nearest neighbour), so a 1x picture shows real pixels.
- Compare the same frame: a replay or a paused game, only one setting changed.
- Without FPS counter, notifications, user names or paths. An older version's picture may stay while the current version looks the same;
  settings and installer pictures age first. A picture that breaks a rule is deleted: git keeps it.
- **Alt text** says what the picture shows, up to 155 characters: "Night race through the city", not "Screenshot 1". A short
  caption stands under the picture.
- **A missing picture:** leave its row or table out of the README. Never link a file that does not exist. The checker lists
  what is missing.
- `docs/screenshots/macos/` holds the three pictures of macOS blocking the installer. They are the same in every port: copy them from
  `template/repo/`, together with the section "macOS blocks the installer" of `docs/troubleshooting.md`.
- How to take them: [release-and-installer.md](release-and-installer.md), section 9, step 6.

## 7. GitHub description and topics

They stand in the "This port" table of `AGENTS.md`, so they can be reviewed. **Changing them on GitHub is a public change: only
after the maintainer's explicit approval, each time.**

- **Description:** `<Full game title> (<platform>) as a native Apple Silicon Mac app. Unofficial, no game files.` Up to 350
  characters.
- **Topics:** up to 20; lowercase letters, digits and hyphens; up to 50 characters each.

| Topics | Value |
|---|---|
| in every port | `macos` `apple-silicon` `static-recompilation` `recompilation` `game-port` |
| original platform | `xbox`; `xbox-360`; `ps1` and `playstation`; `ps2` and `playstation-2`; `windows` |
| series | `need-for-speed` and `nfs`; `harry-potter`; `flatout`; for a single game its own name |
| game | the title, for example `need-for-speed-underground-2` (not in a repo with more than two games) |
| only if true | `metal` when the port draws with Metal directly |

```sh
gh repo edit <owner>/<repo> --description "<description>" --add-topic macos,apple-silicon,...
```

## 8. Text

- **Most important first**, in the page, the section and the sentence.
- **Simple words, short sentences**, one idea in each. Aim for 20 words, never over 30. Write "you" and the present tense.
- **Explain or avoid technical terms** in the player's pages. Not: lift, hook, runtime, `Hor+`, p99, headless, determinism.
- **No advertising:** no "amazing", "seamless", "the best way to play". Say what it does.
- **Facts, not who did what**, in every document, code comment, changelog and commit: no "owner tested", "owner's decision", "the owner saw",
  "approved by", and no name of a tool or session that found something. Write "Decision (2026-12-16): ...", "Play test on a MacBook Pro 16-inch
  (M1 Pro): ...", "The game was tested by hand in several modes", "Push only after the maintainer's explicit approval".
- **No diary:** no play-test stories, dates of tests, names of testers, or "fixed in 0.2.1" outside the changelog and the logs.
- **Honest:** claim only what was checked. Write "not tested" when it was not. A number has the Mac it was measured on.
- **One fact in one place.** Elsewhere link to it. Numbers that must be repeated (disk space, version, install time) are the
  same everywhere.
- **Names:** the game's full title in headings; the app's name in **bold** where the player looks for it. "Settings menu", not
  "overlay". "Mac", "macOS", "Apple Silicon".
- **No leftovers** in a release: `TODO`, `TBD`, `@NAME@`, "not released yet", "once a release exists".
- **Buttons:** the Xbox name first, the PlayStation name in brackets: "A (Cross)", "Right trigger (R2)", "Start (Options)". Not "A / Cross".
- **Settings:** a row has the name and choices as the menu shows them. The default is **bold** among the choices: `Off, 2x, **4x**`, `0% to **100%**`.
  When it is not one of the ends, it follows a comma: `50% to 200%, **100%**`. A row that is a button has the button's text.
- **One name for one setting.** These names are the same in the menu of every port (decided 2026-12-25); only the label changed, the saved key
  and its values stay. A game's documents take the new name in the commit that changes its menu.

  | Name | Earlier name |
  |---|---|
  | Aspect Ratio | Picture |
  | Bloom | Effects with the choices Off, Bloom |
  | Frame Rate, with the rates as choices | 60 fps (Off, On) |
  | Mute in Background | Mute where it only acts while another app is in front. A Mute that turns the sound off at once keeps its name |
  | Skip Logo Movies | Skip Logos |
- Links inside the repo are relative.

## 9. The checker

```sh
/usr/bin/python3 -IB tools/docs_check.py <port>             # while working: leftovers are only listed
/usr/bin/python3 -IB tools/docs_check.py --release <port>   # before a release: leftovers are errors
```

It reports missing files, wrong headings, dead links, a wrong version, a README that is too long, missing fixed sentences, pictures in the
wrong order, credits without a place or a licence text, a wrong licence name, wrong topics, a missing logo at the top, credits of code that no port has any more, an Xbox 360 port without **First start**, a newest changelog section that does not follow the [release notes](release-and-installer.md#10-release-notes), facts that differ from their source (below), and leftovers as **errors**, and missing pictures, long sentences and words to avoid as **warnings**. It cannot see whether
a sentence is true: that is the reviewer's work ([the skill](skills/updating-port-docs/SKILL.md)).

### One source for each fact

Each fact has one source. The other places are made from it or checked against it, and a difference is an error:

| Fact | Source | Made from it | Checked against it |
|---|---|---|---|
| settings, choices, defaults; controls and keys | the program: `games/<id>/menu.json` | | player guide, the README's menu sections |
| disk space, folders, version | `installer/installer.json` | the installer | README, player guide, `VERSION`, website |
| install, controls, known issues, update | README, player guide | `Read me first.pdf` | |
| changes | `CHANGELOG.md` | release page, `What's new.txt`, the installer's "What changed" | |
| credits | README | `Credits and licenses.pdf` | `NOTICE`, `THIRD_PARTY_NOTICES.md`, `LICENSES/` |
| checksums of the supported programs | the game notes | | website |

- **`menu.json`** is written by the game, never by hand: run a build whose settings menu has the writer (`<PREFIX>_OVERLAY_DUMP=<absolute path>`) with a throwaway
  `HOME`. It writes the file and ends. Do it again for every version; the checker compares the version. When all games of a repository have one menu, one file
  `games/menu.json` is enough. Without the file the checker only warns: then compare the player guide with the options table by hand.
- **The website:** `--site <the kit's web-site folder>` compares its page of the game (title, disk space, checksums, version) with the port. The texts that praise or describe
  a game are not checked: read them.
- **How a table row may be written:** the name as in the menu; several names in one row with commas; a note in brackets after the name (`Bloom (FlatOut only)`); choices in full or as
  `0% to **100%**`; the default bold, or `**best for your display**` when it depends on the screen.

## 10. Keeping them current

| You changed | Update |
|---|---|
| something a player sees | `CHANGELOG.md`, and the player guide or troubleshooting; the README only when its text is now wrong |
| a setting or a control | `games/<id>/menu.json` (written by the game), the player guide's row, `settings-audit-<id>.md`, the README when a menu section changed |
| a bug: found or fixed | troubleshooting (known issues), game notes (fixes), the log |
| build, test, a variable | `development.md`, `AGENTS.md` commands |
| the supported discs | README, game notes, the website's page |
| a dependency | README credits, `NOTICE`, `THIRD_PARTY_NOTICES.md`, `LICENSES/` |
| anything another port can use | the kit ([where a new fact goes](README.md#where-a-new-fact-goes)) |
