# @GAME_TITLE@ port log

@GAME_TITLE@ (@PLATFORM_NAME@) as a native Mac app, step by step. Newest decisions and findings at the end of their phase;
every number is measured, every claim has the run that showed it (no guesses written as facts). Status: in progress, not released.

## Sources (pinned)

| What | Where | Pin |
|---|---|---|
| Base (runtime) | TODO(port): repository, branch | commit |
| Recompiler | TODO(port) | commit |
| Disc | TODO(port): platform (template key: @PLATFORM@), region, title id, main executable, size | (the SHA of the main executable goes in the importer's manifest, not here) |

## 0. Import

TODO(port): when and how this tree was made from its base (`git archive` into a fresh folder, or a vendored upstream with
patches: see upstream-patches/README.md), and what was renamed (the game's identity: ids, paths, bundle `@BUNDLE_ID@`, env
prefix `@PREFIX@_`, player folder).

## 1. The disc and a survey

TODO(port): extract the disc (extract-xiso for Xbox/360, the ISO's own files for PS2); the main executable's sections,
imports, the toolchain/SDK version, the file formats; the disc manifest (names, sizes, SHA-256) and the importer
(the read-only `installer/probe` with its verdicts, and the copy step in the install steps).

## 2. Recompile

TODO(port): the recompiler's first run, every FATAL and how it was fixed (patch numbers, tests), jump tables, the
recompiler's output size and time on the Mac's clang (measure the compile time: it decides whether installing on the
player's Mac is practical).

## 3. Build and boot

TODO(port): the build, the first boot, what broke (window, GPU, audio, input), the first frame, the first level. Record the
dev loop (tools/play_dev.sh) and the boot gate (tools/smoke.sh).

## 4. Fixes found while playing

TODO(port): one entry per problem: symptom, how it was reproduced (script, seed, recording), cause, fix, how it was verified,
what else it fixed. Keep wrong turns: they save the next port a day.

## 5. The settings menu (overlay)

TODO(port): the backend picked (Metal or Vulkan), the rows and why each exists; docs/settings-audit.md holds the proof of
each row.

## 6. The installer and the kit

TODO(port): what the kit holds (tools/kit.py), the installer's flow and exit codes, the first clean install on a Mac with no
build tools, the DMG test (tests/dmg_no_game_code.sh), the LGPL source archive.

## 7. Release

TODO(port): the checklist as it was run (tools/publish_check.sh, a clean install from the DMG, the screenshots, README,
CHANGELOG, VERSION, the tag, the release notes), and the date.

## Pitfalls (each cost a run)

TODO(port): short list, newest first.
