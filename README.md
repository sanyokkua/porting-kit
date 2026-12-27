# Console → macOS porting kit

Documentation and a project template for porting console games (PS2, original Xbox, Xbox 360) to native Apple
Silicon macOS apps by **static recompilation**. Built from the experience of 14 ports of Need for Speed and Harry Potter
games. No game code or data is in this repo, and no port depends on it at build time.

## What is here

| Path | Purpose |
|---|---|
| [AGENTS.md](AGENTS.md) | the process and rules, for people and AI agents (`CLAUDE.md` just includes it) |
| [docs/](docs/README.md) | knowledge base: strategy, process, platforms, engines, games, lessons, pitfalls, top issues, macOS, overlay, release, licences |
| [docs/skills/](docs/skills/porting-console-games/SKILL.md) | an agent skill: the phase-by-phase route through the docs (also linked in `.claude/skills/`) |
| [template/](template/README.md) | the files a new port starts with; `new_port.sh` adds the shared code |
| [shared/](docs/shared-code.md) | the code every port carries unchanged: overlay, installer, the whole Xbox engine and its tools |
| [tools/kit_sync.py](docs/shared-code.md#the-sync-tool) | brings the shared code into a port and checks it |
| `work/` | your working area, ignored by git: upstream clones, disc images, the port being built |

## Before you start

- An Apple Silicon Mac on macOS 15 or newer.
- Xcode or the Command Line Tools (`xcode-select --install`), Git, and the GitHub CLI `gh`.
- For dev builds (Homebrew): `cmake`, `ninja`, `llvm` (for the recompilers that need it), `python3`.
- For debugging and release work: `ffmpeg` (recordings), `cwebp` (screenshots), and the platform's disc tool
  (`extract-xiso` for Xbox/Xbox 360, `bsdtar` for PS2 ISOs). See [docs/macos.md](docs/macos.md).
- Your own legally obtained copy of the game.

## Quick start

```bash
git clone <this repo> porting-kit
cd porting-kit
template/scripts/new_port.sh my-game-port "My Game" MYGAME xbox
```

Then follow [AGENTS.md](AGENTS.md) and [docs/process.md](docs/process.md). The new port in `work/my-game-port/` gets
its own git repo and remote. When the port teaches you something, add it to `docs/` here (see "Where a new fact goes"
in [docs/README.md](docs/README.md)) and commit it to this kit (if you don't have write access: fork it and send the
lessons as a pull request).

## Legal

This kit contains no game files. Game names are used only to describe past work; trademarks belong to their owners.
You need your own legally obtained copy of any game you port. Licence: MIT ([LICENSE](LICENSE)). Third-party code keeps its own
licence, some of it LGPL or GPL, in its own folder: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Versions of the kit published
before the change of 2026-12-26 remain under GPL-3.0-or-later.
