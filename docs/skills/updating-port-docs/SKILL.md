---
name: updating-port-docs
description: Use when the documents of a Mac port repo (README, docs/, AGENTS.md, screenshots, GitHub description and topics) must be checked, written, converted to the porting kit's documentation standard, or refreshed before a release; also when a README is too long, out of date, or different from the other ports.
---

# Updating a port's documents

## Overview

Every port has the same documents. The rules are in [documentation-standard.md](../../documentation-standard.md), the text to
start from is in `template/repo/`, and `tools/docs_check.py` finds what a script can find. Your work is the rest: **is
every sentence true, is it in the right document, and does its reader understand it.**

**Core principle:** the code and the disc are the source, the old document is only a hint. Old READMEs contain wrong
commands, removed features and old numbers.

Read the standard in full first. Paths starting with `tools/` and `template/` are in the porting kit.

## Choose the job

| Asked for | Do |
|---|---|
| a review, an audit, "what is wrong" | steps 1 to 3, change nothing, report |
| convert, write, bring to the standard | all steps |
| refresh after a change or before a release | steps 1, 3, 7, 8 for the documents the change touches ([section 10](../../documentation-standard.md#10-keeping-them-current)) |

## Steps

1. **Prepare.** Read the port's `AGENTS.md`. `git status` must be clean; work on a branch `docs-standard`. If another session
   works in this checkout, use a worktree. Run `/usr/bin/python3 -IB tools/docs_check.py <port>` and keep the output: it is the
   "before".

2. **Read everything there is:** README, all of `docs/`, CHANGELOG, `games/<id>/`, and the kit's
   page of the game. List every fact with its new place (the table below). Nothing useful is lost: what leaves the README goes to
   another document, not away.

3. **Check each fact against its source.**

   | Fact | Source |
   |---|---|
   | version, date | `VERSION`, `installer/installer.json`, `CHANGELOG.md`, `git tag`, `gh release list` |
   | settings, their choices and defaults | `games/<id>/menu.json`, which the game itself writes, else the options table (`games/<id>/options.cpp` and what it includes) ([how](../../documentation-standard.md#one-source-for-each-fact)) |
   | controls, default keys | the same file, else the input map in the code |
   | supported disc, checksum | `games/<id>/game.json`, the probe |
   | disk space | `game.json`, `installer.json`; the same number in the README and on the website |
   | folders, file names | the code that makes them |
   | a command | run it, or read the script's argument check; never copy it unread |
   | what a button or menu entry is called | the text in the installer's `ContentView.swift`, the overlay's `overlay_core.cpp`, the options table |
   | the game's own About text | its credits (`g_about`) must match `NOTICE` and the README; report a difference, it is code |
   | a known issue | the changelog and the log: fixed since then? |
   | credits, licence | the files themselves: a path for each credit, compared with the old code when a document says "rewritten" ([rule](../../licensing-and-credits.md#3-provenance-and-upstream-credits)). Unclear: keep the credit and report it |
   | developer, publisher, year | the kit's page of the game, the game's own credits, else a public reference; its link goes to the game notes |
   | default branch | `gh repo view <owner>/<repo> --json defaultBranchRef`; the template's `main` is only the value of a new port |
   | names | the game's full title and the app's name (installer, folder) can differ; the template uses one value for both |

   A fact with no source: leave it out and put it on the report's list. Never guess, and never copy a fact from a sibling port.

4. **Move the logs first,** in a commit of their own, with `git mv`: `docs/PORTING.md` to `docs/PORTING-<id>.md`, the same for
   `settings-audit` and `RESEARCH`. Search the whole repo for the old names and fix the references to **this** repo's files, one by one: a log can also name a sibling
   repo's `docs/PORTING.md`, and that stays. A shared file (listed in
   `kit.lock`) that names the old path is the kit's to fix: report it. Keep the content of the logs.

5. **Pictures.** Rename those that exist to the standard's names, look at each one, write its description, check the width
   (`sips -g pixelWidth docs/screenshots/<id>/*`). Delete those that break a rule of section 6. Take new ones only
   if you can run the game, with a throwaway `HOME`. A picture that does not exist: leave its row out and list it in the report. No
   placeholder, no picture from the web, no edited fake comparison.

6. **Write the documents** from the template, in this order: `docs/games/<id>.md`, `docs/player-guide.md`,
   `docs/troubleshooting.md`, `docs/development.md`, `docs/architecture.md`, `docs/README.md`, `README.md`, `AGENTS.md`. The details need a
   home before the README can get short. Keep the headings and the fixed sentences. The template's marks: a line that ends in
   `<!-- xbox -->`, `<!-- xbox360 -->`, `<!-- starter -->` (PS2 and others), `<!-- one game -->` or `<!-- several games -->` stays only in such a port; the lines between
   `<!-- each game -->` and `<!-- end -->` come once per game; `@NAME@` and `TODO(port)` are filled in. No mark stays.
   In `AGENTS.md` keep every rule and trap of the old file that is still true.

   | Old place, usual content | New place |
   |---|---|
   | README: every setting, defaults, sizes, speed, saves, folders | player guide |
   | README: install problems, how to report, long known issues | troubleshooting |
   | README: how it works, diagrams | architecture |
   | README: build, tests, variables | development |
   | README: disc hashes, game facts | game notes |
   | README: test stories, dates, measurements | the log, if it is not there already |
   | README, NOTICE: thanks for ideas or replaced code | out; what matters of the history stands in the log. `Credits` and the notices hold only what is in the port |
   | AGENTS.md: long explanations | the document they belong to, with a link |

7. **Check the result.** For a change of documents only, the checks named here are enough; no build is needed.
   - `tools/docs_check.py --release <port>` has no errors. Look at each warning; "runtime" in a developer's table is fine, in a
     player's sentence it is not.
   - `installer/dmg/papers.py <port> <folder>` makes the DMG's papers from these documents: read `Read me first.html` once as a player.
   - With `--site <web-site folder>` the website's page agrees too. The site is another session's: report a difference.
   - Read the README aloud as somebody who has never heard of recompilation. Rewrite what you must explain.
   - Compare with step 2: every fact has a place, or a reason why it left.
   - The port's own checks pass: `tools/kit_check.py`, `tools/publish_check.sh`, `installer/test.sh` when a file they read changed.
   - For a conversion: let a fresh agent compare the new documents with the code, without your notes. If you cannot start one, go
     through every table yourself once more and say so in the report.

8. **Finish.** Commit in small steps (logs moved, docs, README, AGENTS). What you learned for other ports goes into the kit:
   game facts, and also a rule or template that did not fit. Remove your scratch files. **No push, and no change of the GitHub
   description or topics without the maintainer's explicit approval**; give the ready command instead.

## Report

- before and after of `docs_check.py` (its last line also counts the README's words);
- what was wrong in the old documents (statement, truth, source);
- missing pictures, by file name;
- facts without a source, and open decisions;
- the `gh repo edit` command for description and topics;
- anything the kit has to change.

## Common mistakes

| Mistake | Instead |
|---|---|
| Shortening the old README sentence by sentence | Start from the template and fill it from the checked facts |
| "The old README says so" | Look in the code |
| Deleting test evidence because players do not need it | It belongs in the log |
| "Nothing is cut off", "always", "never" | Read the setting's own help text and its default first; say what the default does |
| A new section because the port is special | Player guide or game notes; the README's sections are fixed |
| Filling the known issues with "none" | Look in the log and in "Not tested"; say what nobody has tried |
| Copying the sibling port's player guide | The settings differ; go through this port's table row by row |
| Rewriting a fixed sentence to sound better | Change it in the template, for all ports, or not at all |
| Editing a file listed in `kit.lock` | Report it; the fix goes into the kit first |
