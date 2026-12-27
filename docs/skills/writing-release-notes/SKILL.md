---
name: writing-release-notes
description: Use when a Mac port repo gets a new version and its CHANGELOG section or GitHub release page must be written, converted to the porting kit's format, or checked; also when release notes are too technical, too long, read like advertising, or differ from the other ports.
---

# Writing release notes

## Overview

You write one thing: the newest section of the port's `CHANGELOG.md`. `tools/release_notes.py` makes the GitHub release page from it. The form and
the rules are in [release-and-installer.md, section 10](../../release-and-installer.md#10-release-notes): read it first. Paths starting with
`tools/` are in the porting kit.

**Core principle:** each line is a change a player of this port gets with this version, and you have seen its source.

Examples, made by the script: [one game](examples/one-game.md), [several games](examples/several-games.md), [first release](examples/first-release.md).

## Steps

1. **Collect.** The version before is the newest tag: `git tag --sort=-v:refname | head -1`. Then read everything since:

   | Source | Gives |
   |---|---|
   | `git log --format='%h %s%n%b' v<before>..HEAD` | every change; a commit that only brings the kit's shared code: look in the kit's log between the two commits of `kit.lock` |
   | `docs/PORTING-<id>.md` | what the player saw, the cause, in which game |
   | `git diff v<before>..HEAD -- games/*/options.cpp docs/player-guide.md` | new, renamed and removed settings, their defaults |
   | the log of the update over the released version | whether the installer offers **Rebuild** (`state: alreadyInstalled`) or asks for the disc (`state: choose`), and whether saves and settings stay |
   | `docs/troubleshooting.md` | what is still a known issue |

2. **Choose.** Keep what a player notices, and what changes the project (renderer, licence). Leave out tests, documents, refactoring without effect, and
   faults that came and went between the two releases.

3. **Sort** by area. With several games ask for each change: which games have it? Not known: look in the log or ask. Never put it under "All games" as a guess.

4. **Write** the lines, then the summary last. Compare each "Fixed" with the known issues: is it really gone?

5. **Update.** The script writes "choose **Rebuild** ... does not ask for the disc again. Your saves and settings stay." If the log of step 1 says anything
   else, add `### How to update` or `### Before you update`. No such log: say in your report that the sentence is not checked.

6. **Check and make the page:**

   ```sh
   /usr/bin/python3 -IB tools/docs_check.py --release <port>
   /usr/bin/python3 -IB tools/release_notes.py <port> <the .dmg> > notes.md
   ```

   Read the page as a player who knows nothing of the port's inside. The script cannot see whether a line is true.

7. **Publish only after the maintainer's explicit approval**, for this port and this version.

## Wording

| Not | But |
|---|---|
| "Major visual upgrade with stunning new options" | "New: **Sharpening** and **Warmth**." |
| "Various fixes and improvements" | name them, or leave the line out |
| "Fixed a race condition in the voice list" | "Fixed: the game could stop on a black screen in a movie." |
| "Fixed: lost key presses" while some still get lost | "Improved: far fewer key presses are lost ..." |
| "Tested on all five games" | nothing: it is not a change |
| "Changed: new settings names" | "Changed: **Effects** is now **Bloom**. What you chose stays." |

## Report

- the section and the page's title;
- lines whose source is weak, and changes you left out on purpose;
- what the update sentence is based on.
