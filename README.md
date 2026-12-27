# Console → macOS porting kit

Documentation, shared code and a project template for porting console games (PS1, PS2, original Xbox, Xbox 360) and Windows
PC games of the 1990s to native Apple Silicon macOS apps by **static recompilation**. Built from the experience of 21 ports
with 30 games: Need for Speed, Harry Potter, FlatOut, Futurama, Kung Fu Panda, Mirror's Edge. No game code or data is in this
repo, and no port depends on it at build time.

**A port is slow, draws something wrong or moves unevenly?** Start at [the table of symptoms](docs/README.md#something-is-wrong-start-here).

## Ports made with this kit

The site **[Mac Game Ports](https://sanyokkua.github.io/porting-kit/)** shows all games with pictures and downloads. The repositories:

**PC**

- [The Need for Speed SE, Need for Speed II SE, III: Hot Pursuit, High Stakes, Porsche Unleashed](https://github.com/sanyokkua/nfs-classics-pc-recompile)

**PlayStation**

- [The Need for Speed, Need for Speed II, III: Hot Pursuit, High Stakes, Porsche Unleashed](https://github.com/sanyokkua/nfs-classics-ps1-recompile)

**PlayStation 2**

- [Need for Speed: Hot Pursuit 2](https://github.com/sanyokkua/nfs-hp2-ps2-port)

**Xbox**

- [Need for Speed: Underground](https://github.com/sanyokkua/nfsu-xbox-port)
- [Need for Speed: Underground 2](https://github.com/sanyokkua/nfsu2-xbox-port)
- [Harry Potter and the Sorcerer's Stone](https://github.com/sanyokkua/hp1-xbox-port)
- [Harry Potter and the Chamber of Secrets](https://github.com/sanyokkua/hpcos-xbox-port)
- [Harry Potter and the Prisoner of Azkaban](https://github.com/sanyokkua/hp3-poa-xbox-port)
- [Harry Potter and the Goblet of Fire](https://github.com/sanyokkua/hp4-gof-xbox-port)
- [FlatOut and FlatOut 2](https://github.com/sanyokkua/flatout-xbox-port)
- [Futurama](https://github.com/sanyokkua/futurama-xbox-port)

**Xbox 360**

- [Need for Speed: Most Wanted](https://github.com/sanyokkua/nfs-most-wanted-xbox360-port)
- [Need for Speed: Carbon](https://github.com/sanyokkua/nfs-carbon-xbox360-port)
- [Need for Speed: ProStreet](https://github.com/sanyokkua/nfs-prostreet-xbox360-port)
- [Need for Speed: Undercover](https://github.com/sanyokkua/nfs-undercover-xbox360-port)
- [Harry Potter and the Order of the Phoenix](https://github.com/sanyokkua/hp5-ootp-x360-port)
- [Harry Potter and the Half-Blood Prince](https://github.com/sanyokkua/hp6-hbp-x360-port)
- [Harry Potter and the Deathly Hallows - Part 1](https://github.com/sanyokkua/hp7-dh-part1-x360-port)
- [Harry Potter and the Deathly Hallows - Part 2](https://github.com/sanyokkua/hp7-dh-part2-x360-port)
- [Kung Fu Panda](https://github.com/sanyokkua/kung-fu-panda-xbox360-port)
- [Mirror's Edge](https://github.com/sanyokkua/mirrors-edge-xbox360-port)

## What is here

| Path | Purpose |
|---|---|
| [AGENTS.md](AGENTS.md) | the process and rules, for people and AI agents (`CLAUDE.md` just includes it) |
| [docs/](docs/README.md) | knowledge base: strategy, process, platforms, engines, games, lessons, pitfalls, top issues, macOS, overlay, release, licences |
| [docs/skills/](docs/skills/porting-console-games/SKILL.md) | an agent skill: the phase-by-phase route through the docs (also linked in `.claude/skills/`) |
| [template/](template/README.md) | the files a new port starts with; `new_port.sh` adds the shared code |
| [shared/](docs/shared-code.md) | the code every port carries unchanged: overlay, installer, and an engine with its tools for each console |
| [tools/kit_sync.py](docs/shared-code.md#the-sync-tool) | brings the shared code into a port and checks it |
| `work/` | your working area, ignored by git: upstream clones, disc images, the port being built |

## Before you start

- An Apple Silicon Mac on macOS 15 or newer.
- Xcode or the Command Line Tools (`xcode-select --install`), Git, and the GitHub CLI `gh`.
- For dev builds (Homebrew): `cmake`, `ninja`, `llvm` (for the recompilers that need it), `python3`.
- For debugging and release work: `ffmpeg` (recordings), `cwebp` (screenshots), and `bsdtar` for PS2 ISOs (Xbox and Xbox 360
  images are read by the shared `mac/copy_disc.py`). See [docs/macos.md](docs/macos.md).
- Your own legally obtained copy of the game.

## Quick start

```bash
git clone <this repo> porting-kit
cd porting-kit
template/scripts/new_port.sh my-game-port "My Game" MYGAME xbox      # or xbox360, ps2, other
```

Then follow [docs/start-a-new-port.md](docs/start-a-new-port.md) (the commands), [AGENTS.md](AGENTS.md) and [docs/process.md](docs/process.md). The new port in `work/my-game-port/` gets
its own git repo and remote. When the port teaches you something, add it to `docs/` here (see "Where a new fact goes"
in [docs/README.md](docs/README.md)) and commit it to this kit (if you don't have write access: fork it and send the
lessons as a pull request).

## Legal

This kit contains no game files. Game names are used only to describe past work; trademarks belong to their owners.
You need your own legally obtained copy of any game you port. Licence: MIT ([LICENSE](LICENSE)). Third-party code keeps its own
licence, some of it LGPL or GPL, in its own folder: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Versions of the kit published
before the change of 2026-12-26 remain under GPL-3.0-or-later.
