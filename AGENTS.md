# AGENTS.md: porting console games to native Apple Silicon macOS

This repo is a **porting kit**: documentation and a project template for turning a console game (PS2, original Xbox,
Xbox 360) into a native macOS app by **static recompilation**. It is not tied to any game. A port is built in the
ignored `work/` folder and lives in its own repo; what was learned comes back into `docs/`.

Read before any work: [docs/README.md](docs/README.md) (index and reading order), then
[docs/strategy.md](docs/strategy.md) and [docs/process.md](docs/process.md). Agents follow the skill
[docs/skills/porting-console-games/SKILL.md](docs/skills/porting-console-games/SKILL.md) (linked into `.claude/skills/`,
so Claude Code started in this folder finds it; copy or link it into `~/.claude/skills/` to use it elsewhere).
Other consoles (GameCube, N64, PS3, …) follow the same route: [docs/preparation.md](docs/preparation.md) and
[docs/recompiler-and-runtime.md](docs/recompiler-and-runtime.md).

## How a port is made

1. **Static recompilation, not emulation.** A recompiler turns the game's executable into C/C++. A runtime replaces the
   console: kernel/OS calls, input on SDL3, audio, and the GPU on Metal or on Vulkan through MoltenVK.
2. **No game code or data in any commit or release.** The release is a DMG with an installer app and a kit (recompiler,
   runtime objects or sources, dependencies built for a minimum macOS). The player picks their own disc image; the
   installer checks it by hash, recompiles it, compiles with the Command Line Tools clang, and assembles the app.
   A test proves the DMG holds no game code. See [docs/release-and-installer.md](docs/release-and-installer.md).
3. **Self-contained port repo.** The upstream is vendored (pristine import commit first, then own changes), how it was
   made is in `docs/upstream-patches/`, nothing is cloned or fetched at build time. Generated code and game files are
   never committed. See [docs/project-structure.md](docs/project-structure.md).
4. **Clean ports.** Original assets only; engine fixes and optional tweaks are fine.
5. **Same UX in every port.** One native installer (drop or pick the disc image or game folder, show what was read and
   where it goes, step-by-step progress with Stop and rollback, Remove / Rebuild / Info on a second run) and one overlay
   layout (header; Graphics, Sound, Controls, Tweaks, Other on the left; rows with plain-language help on the right;
   Exit Game / Close Menu at the bottom; Back+Start, F1, Cmd+,). The player folder is
   `~/Library/Application Support/<Game>/`; logs and the README structure are shared too. The rules are in
   [docs/principles.md](docs/principles.md). When the kit's repos port one game on several platforms, `<Game>` (app name
   and player folder) ends in the platform, `<title> (PC)` / `<title> (PS1)`, and the bundle ids differ. Ports made
   before 2026-12-14 are migrated one by one. Until then the SpeedBreaker Xbox 360 ports keep their own menu (same keys)
   and `settings.toml`; their folder is `SpeedBreaker <Game>/` for ProStreet and Undercover and `<full game title>/`
   for the Harry Potter Xbox 360 ports ([docs/platforms/xbox360.md](docs/platforms/xbox360.md)).
6. **Licences.** The target is MIT. Code that is fully ours is MIT (`SPDX-License-Identifier: MIT`); a port stays
   GPL-3.0-or-later while it holds vendored GPL code, and lists those "GPL blockers". Code we really use keeps its
   credit and licence; a "no game files" notice. See [docs/principles.md](docs/principles.md#4-licence-target-mit) and
   [docs/licensing-and-credits.md](docs/licensing-and-credits.md).
7. **Own code first.** Write installers, overlays, lifters and tools ourselves; other projects are references, not
   code to copy. Ideas are free. Public facts about a game version (addresses, tables, formats) are not dependencies:
   no credit, no licence. A rewrite drops the credit of the code it replaced. Fewer dependencies, permissive ones only
   ([docs/principles.md](docs/principles.md#3-our-own-code)).

## Phases (details in [docs/process.md](docs/process.md))

0 research → 1 disc facts → 2 generate → 3 build and link → 4 boot → 5 smoke/determinism gate → 6 play → 7 features →
8 release. Each phase has a "done when". Reuse the nearest finished port; verify the engine by a disc survey before
forking from a port of a "similar" game.

## Starting a new port

All commands in order: [docs/start-a-new-port.md](docs/start-a-new-port.md).

```bash
git clone <this kit> porting-kit && cd porting-kit
template/scripts/new_port.sh <RepoName> "<Game Title>" <PREFIX> <ps2|xbox|xbox360|other>
```

Several games of one platform in one repo: add `--games <id>[=<Title>],...` (one installer, one binary per game;
[docs/project-structure.md](docs/project-structure.md#11-multi-game-repo)).

This creates `work/<RepoName>/`: the port's own files from `template/`, the shared code from `shared/`, and `games/<id>/`. Put disc images and upstream clones under `work/` too
(everything there is ignored). Then read the platform file in [docs/platforms/](docs/platforms/), the nearest engine in
[docs/engines/](docs/engines/), and the closest finished game in [docs/games/](docs/games/README.md). The template's
own guide: [template/README.md](template/README.md).

## Working rules

- Never commit or publish game data, disc images, executables (`.xbe`, `.xex`, ELF), or recompiler output.
- Test in a throwaway `HOME` or player folder. Never write to the player's real saves; work on copies.
- Small commits on a feature branch. Push and release only after the repo owner approves, explicitly and per action
  ([docs/agent-workflow.md](docs/agent-workflow.md)).
- Verify every fix yourself before handing it over: reproduce it, show before/after at the reported place, and say
  plainly what is not verified. A fix that removes a feature is not a fix.
- Measure before claiming (timestamps, profiles, the same frame before and after).
- **Shared code lives in `shared/` only.** Fix it in the kit, never inside a port: follow
  [the shared-code rule](docs/shared-code.md#the-rule).
- Use sub-agents for parallel read-only research and independent pieces; give each its own build dir. See
  [docs/agent-workflow.md](docs/agent-workflow.md).
- **Engine quality audit, every port.** During each new port (and each migration) of a platform, work the open rows
  of that platform's engine audit, starting with what the game uses: for the original Xbox,
  [docs/audits/xbox-engine-2026-12/](docs/audits/xbox-engine-2026-12/README.md) (CPU instructions, kernel exports,
  GPU, sound, input, timers, memory). Research each item in official documentation, write tests from an independent
  source (golden answers from real hardware; never Rosetta), fix, verify by replays, and mark the row. Measure the
  game's own use first (instructions, imports, GPU methods). When an area is verified, backport it to every port of the
  platform, and update the audit's log. Leave the tooling better than you found it.

## Feeding lessons back

After each port session, add what was learned to this kit (see "Where a new fact goes" in
[docs/README.md](docs/README.md)): game facts in `docs/games/`, engine facts in `docs/engines/`, platform lessons in
`docs/platforms/`, generic ones in `docs/lessons-learned.md`, `docs/pitfalls.md` or `docs/top-issues.md`, and template
fixes in `template/`. Write facts, not stories: no local paths, no personal notes, absolute dates, mark what is
unverified. Nothing from `work/` is committed here. Before committing to the kit, check for leaks:

```bash
grep -rnIE "$HOME|/Users/|@gmail|BEGIN (RSA|OPENSSH) PRIVATE KEY" --exclude-dir=work --exclude-dir=.git .
```
