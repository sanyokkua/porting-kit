# Where the vendored upstream comes from

Everything this port is built from is in this repository; nothing is cloned at build time. This page records where each
vendored part came from, so the credit and the history stay with it. Anyone reusing it: keep the credit.

## The runtime (`engine/` or `runtime/`)

TODO(port): the upstream, as a numbered history:

1. **<upstream project>** ([owner/repo](https://github.com/owner/repo), commit `abc1234`, date): what it is and its license.
2. **<intermediate ports>**, if this tree came by way of another port (name, commit, what was taken out).
3. **This port**: when it was forked or vendored, and how (`git archive` into a fresh history, or the upstream cloned,
   `git am` of the patches below, then imported as a plain tree).

## The patches (`NNNN-*.patch`, in this folder)

The patch set applied to the upstream, in order (`git am`), kept as the record. Say for each group who made it and under what
license, and what was left out (for a clean port: only the game's own assets, engine fixes welcome).

| Patches | By | License | What |
|---|---|---|---|
| 0001-... | | | |

Later changes to the vendored tree are in this repository's git history.

## The recompiler (`thirdparty/<recompiler>`)

TODO(port): upstream, commit, and the patches applied to it (`patches/<recompiler>/`).

## The installer, the overlay and the other shared code

`kit.lock` names the porting kit's commit and every file that came from it. Of those, the files headed
`SPDX-License-Identifier: MIT` are the kit's own code; the others (vendored projects, fonts) keep their authors' licences:
`THIRD_PARTY_NOTICES.md`.
`tests/dmg_no_game_code.sh` adapts checks from NFSU2Deadware by LeoDeadware (https://github.com/LeoDeadware/NFSU2Deadware, MIT, `LICENSES/MIT-NFSU2Deadware.txt`). <!-- not xbox -->
