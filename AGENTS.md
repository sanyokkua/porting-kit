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
5. **Same UX in every port.** The settings overlay (Dear ImGui; Back+Start, F1, Cmd+,), the player folder
   `~/Library/Application Support/<Game>/`, logs, the README structure. When the kit's repos port one game on several
   platforms, `<Game>` (app name and player folder) ends in the platform, `<title> (PC)` / `<title> (PS1)`, and the
   bundle ids differ. See
   [docs/settings-overlay.md](docs/settings-overlay.md). Exception: ports on the SpeedBreaker Xbox 360 runtime keep its
   own menu (same keys) and `settings.toml`; their folder is `SpeedBreaker <Game>/` for ProStreet and Undercover and
   `<full game title>/` for the Harry Potter Xbox 360 ports ([docs/platforms/xbox360.md](docs/platforms/xbox360.md)).
6. **Licences.** GPL-3.0-or-later for port code; keep every upstream credit and licence; a "no game files" notice.
   See [docs/licensing-and-credits.md](docs/licensing-and-credits.md).

## Phases (details in [docs/process.md](docs/process.md))

0 research → 1 disc facts → 2 generate → 3 build and link → 4 boot → 5 smoke/determinism gate → 6 play → 7 features →
8 release. Each phase has a "done when". Reuse the nearest finished port; verify the engine by a disc survey before
forking from a port of a "similar" game.

## Starting a new port

```bash
git clone <this kit> porting-kit && cd porting-kit
template/scripts/new_port.sh <RepoName> "<Game Title>" <PREFIX> <ps2|xbox|xbox360|other>
```

This creates `work/<RepoName>/` from `template/repo/`. Put disc images and upstream clones under `work/` too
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
- Engine/runtime fixes found in one port are checked in the other ports on the same stack.
- Use sub-agents for parallel read-only research and independent pieces; give each its own build dir. See
  [docs/agent-workflow.md](docs/agent-workflow.md).

## Feeding lessons back

After each port session, add what was learned to this kit (see "Where a new fact goes" in
[docs/README.md](docs/README.md)): game facts in `docs/games/`, engine facts in `docs/engines/`, platform lessons in
`docs/platforms/`, generic ones in `docs/lessons-learned.md`, `docs/pitfalls.md` or `docs/top-issues.md`, and template
fixes in `template/`. Write facts, not stories: no local paths, no personal notes, absolute dates, mark what is
unverified. Nothing from `work/` is committed here. Before committing to the kit, check for leaks:

```bash
grep -rnIE "$HOME|/Users/|@gmail|BEGIN (RSA|OPENSSH) PRIVATE KEY" --exclude-dir=work --exclude-dir=.git .
```
