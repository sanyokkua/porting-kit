# AGENTS.md: porting console games to native Apple Silicon macOS

A **porting kit**: documentation, shared code and a project template that turn a console game (PS1, PS2, original Xbox,
Xbox 360, others alike) or an old Windows game into a native macOS app by **static recompilation**, not emulation. A port is built in the
ignored `work/` folder and lives in its own repo; what was learned comes back here.

## Read first

- [docs/README.md](docs/README.md) (index), [docs/strategy.md](docs/strategy.md), [docs/process.md](docs/process.md).
- Agents follow the skill [porting-console-games](docs/skills/porting-console-games/SKILL.md) (linked into
  `.claude/skills/`; copy or link it into `~/.claude/skills/` to use it elsewhere). To check, write or convert a port's
  documents: [updating-port-docs](docs/skills/updating-port-docs/SKILL.md). To write a release's changelog and page:
  [writing-release-notes](docs/skills/writing-release-notes/SKILL.md).
- Slow, a wrong picture, uneven movement, a crash: [the table of symptoms](docs/README.md#something-is-wrong-start-here).
- The website of the ports is in `web-site/`: [docs/web-site.md](docs/web-site.md), skill
  [updating-web-site](docs/skills/updating-web-site/SKILL.md) (a new release, a new game, pictures, texts).
- Another console: [docs/preparation.md](docs/preparation.md),
  [docs/recompiler-and-runtime.md](docs/recompiler-and-runtime.md).

## Every port

- A recompiler turns the game's executable into C/C++; our runtime replaces the console: OS calls, input (SDL), audio
  and the GPU. **Draw with Metal directly**, as every port does.
- **No game code or data in any commit or release.** The DMG holds an installer and a kit; the player's Mac builds the
  game from their own disc image, checked by hash. [docs/release-and-installer.md](docs/release-and-installer.md)
- **Self-contained repo:** vendored upstream (pristine import first, recorded in `docs/upstream-patches/`), nothing
  fetched at build time, no generated code committed. [docs/project-structure.md](docs/project-structure.md)
- **Clean, same UX:** original assets; one installer and one overlay layout; the same player folder and logs. Engine fixes and optional tweaks are fine.
- **Same documents:** README, `docs/`, AGENTS.md and pictures follow
  [docs/documentation-standard.md](docs/documentation-standard.md); check with `tools/docs_check.py <port>`.
- **Own code first:** no port starts from another person's port; other projects give ideas and facts, never code.
  Used code keeps its credit and licence; the target licence is MIT.
- The rules in full: [docs/principles.md](docs/principles.md) and
  [docs/licensing-and-credits.md](docs/licensing-and-credits.md).

## Phases ([docs/process.md](docs/process.md), each with a "done when")

0 research, 1 disc facts, 2 generate, 3 build and link, 4 boot, 5 smoke and determinism gate, 6 play, 7 features,
8 release. Reuse the nearest finished port; verify the engine by a disc survey before forking from a "similar" game.

## Start a new port ([docs/start-a-new-port.md](docs/start-a-new-port.md))

```sh
template/scripts/new_port.sh <RepoName> "<Game Title>" <PREFIX> <ps2|xbox|xbox360|other>   # --games <id>[=<Title>],... for several
```

It makes `work/<RepoName>/` from `template/`, `shared/` (committed state only) and `games/<id>/`. Keep disc images and
upstream clones under `work/` too. Then read the platform file in [docs/platforms/](docs/platforms/), the nearest engine
in [docs/engines/](docs/engines/), the closest game in [docs/games/](docs/games/README.md) and
[template/README.md](template/README.md).

## Working rules

- **Shared code lives in `shared/` only.** A fix goes into the kit first, with its test, then to the ports in batches
  (`tools/kit_sync.py`), never edited inside a port: [the rule](docs/shared-code.md#the-rule). Engine and runtime fixes
  are checked in the other ports.
- Never commit or publish game data, disc images, executables (`.xbe`, `.xex`, ELF) or recompiler output.
- Test in a throwaway `HOME` or player folder; never write to real saves.
- No physics or gameplay changes. A setting may only make the game better.
- Verify every fix yourself: reproduce, before and after at the reported place, say what is not verified. Measure before
  claiming. A fix that removes a feature is not a fix.
- Small commits on a feature branch. Push, tag and release only after the maintainer's explicit approval, per action
  ([docs/agent-workflow.md](docs/agent-workflow.md)). No attribution lines in commits.
- Sub-agents for parallel read-only research and independent pieces, each with its own build dir.
- **Engine audit, every new or migrated port:** work the open rows of the platform's audit, starting with what the game
  uses (Xbox: [docs/audits/xbox-engine-2026-12/](docs/audits/xbox-engine-2026-12/README.md)). Measure the game's use,
  research in official documentation, test against an independent source (never Rosetta), fix, verify by replays, mark
  the row, backport to every port of the platform.

## Feeding lessons back

After each session add what was learned, where [docs/README.md](docs/README.md) says ("Where a new fact goes"); template
fixes go in `template/`. Facts, not stories: absolute dates, unverified marked, no local paths or personal notes,
nothing from `work/`. Before a commit, check for leaks:

```sh
grep -rnIE "$HOME|/Users/|@gmail|BEGIN (RSA|OPENSSH) PRIVATE KEY" --exclude-dir=work --exclude-dir=.git --exclude-dir=node_modules .
```

Three hits are expected: this file, `docs/release-and-installer.md` and `docs/games/nfs-hot-pursuit-2-ps2.md`.
