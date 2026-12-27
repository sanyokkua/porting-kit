# Porting docs: console games to native Apple Silicon macOS

Knowledge from 21 ports with 30 games (PS1, PS2, original Xbox, Xbox 360, Windows PC) made by static recompilation. Generic guidance
first, then platform, engine and game facts.

Starting a port: the commands in order are in [start-a-new-port.md](start-a-new-port.md).

## Something is wrong: start here

| What you see | First | Then, for your console |
|---|---|---|
| It is slow | [the order of steps](skills/porting-console-games/SKILL.md#it-is-slow-the-order-of-steps-every-console), [performance.md](performance.md#method) | "Make it fast": [Xbox 360](platforms/xbox360.md#3-make-it-fast), [Xbox](platforms/xbox.md#make-it-fast), [PS2](platforms/ps2.md#10-make-it-fast), [PS1](platforms/ps1.md#11-make-it-fast), [PC](platforms/pc.md#make-it-fast) |
| The picture is wrong | [the order of steps](skills/porting-console-games/SKILL.md#the-picture-is-wrong-the-order-of-steps-every-console) | "Picture faults and their causes": [Xbox 360](platforms/xbox360.md#7-picture-faults-and-their-causes), [Xbox](platforms/xbox.md#picture-faults-and-their-causes), [PS2](platforms/ps2.md#11-picture-faults-and-their-causes), [PS1](platforms/ps1.md#12-picture-faults-and-their-causes), [PC](platforms/pc.md#picture-faults-and-their-causes) |
| The counter is high, yet it moves unevenly | [measure two rates](performance.md#the-counter-is-high-yet-it-moves-unevenly) | [Xbox 360](platforms/xbox360.md#5-even-pictures-and-even-movement), [Xbox](platforms/xbox.md#game-clock-and-presentation), [PS1](platforms/ps1.md#5-timing-and-pacing), [PC](platforms/pc.md#frame-rate) |
| Single stops | [a profile per thread](testing-and-debugging.md#finding-the-cause-of-a-hitch-per-thread) | [everything compiled ahead](platforms/xbox360.md#4-everything-compiled-ahead) (Xbox 360; the idea fits every console) |
| A crash, a hang, a feature that does nothing | [top-issues.md](top-issues.md), [crashes and hangs](testing-and-debugging.md#crashes-and-hangs) | Xbox: [missing functions](platforms/xbox.md#3-missing-and-broken-functions-seeds-and-stubs-the-most-common-bug-class), [kernel](platforms/xbox.md#5-kernel--xapi-pitfalls); Xbox 360: [recompiler](platforms/xbox360.md#8-recompiler), [kernel](platforms/xbox360.md#10-kernel-xam-and-input) |

## Read in this order

1. [principles.md](principles.md): the rules every port follows (installer, overlay, own code, MIT target).
   Then [strategy.md](strategy.md): recompilation vs emulation, other projects, choosing a base, reusing a finished port.
2. [process.md](process.md): phases of a port with "done when", the play-test loop, after-session routine.
   For an unknown platform or engine, then: [preparation.md](preparation.md) (research before code),
   [reverse-engineering.md](reverse-engineering.md) (tools, finding code), [recompiler-and-runtime.md](recompiler-and-runtime.md)
   (concepts every recomp shares).
3. The platform of the game: [platforms/ps1.md](platforms/ps1.md), [platforms/ps2.md](platforms/ps2.md),
   [platforms/xbox.md](platforms/xbox.md), [platforms/xbox360.md](platforms/xbox360.md); a Windows game of the 1990s:
   [platforms/pc.md](platforms/pc.md).
4. The engine, if a port of it exists: [engines/](#engines).
5. The closest finished game: [games/README.md](games/README.md).
6. Before you build the repo: [project-structure.md](project-structure.md), [documentation-standard.md](documentation-standard.md), [macos.md](macos.md),
   [licensing-and-credits.md](licensing-and-credits.md).
7. When the game plays: [settings-overlay.md](settings-overlay.md), then
   [release-and-installer.md](release-and-installer.md).

Keep open while debugging: [top-issues.md](top-issues.md), [pitfalls.md](pitfalls.md),
[testing-and-debugging.md](testing-and-debugging.md), [performance.md](performance.md).

AI agents: the skill [skills/porting-console-games/SKILL.md](skills/porting-console-games/SKILL.md) is the route
through these docs, phase by phase, with the output each phase must leave. To check or convert a port's documents:
[skills/updating-port-docs/SKILL.md](skills/updating-port-docs/SKILL.md). To write a release:
[skills/writing-release-notes/SKILL.md](skills/writing-release-notes/SKILL.md).

The website of the ports has its own guide, [web-site.md](web-site.md), and the skill
[skills/updating-web-site/SKILL.md](skills/updating-web-site/SKILL.md).

## All files

| File | What it holds |
|---|---|
| [principles.md](principles.md) | installer and overlay principles, gamepad mapping, own code first, licence target MIT |
| [migration.md](migration.md) | moving a port with another installer, menu or borrowed code to the kit: checklist, the clean-room rewrite |
| [start-a-new-port.md](start-a-new-port.md) | the commands from `new_port.sh` to the first menu; what the shared code gives on each platform |
| [strategy.md](strategy.md) | approach, base selection, reuse, engine survey |
| [process.md](process.md) | phases, play-test loop, rules for fixes |
| [preparation.md](preparation.md) | phases 0-1: identify platform/engine, hunt references and symbols, go/no-go, the research dossier |
| [reverse-engineering.md](reverse-engineering.md) | Ghidra loaders, signatures, emulator debuggers, finding variables, used and unused code |
| [recompiler-and-runtime.md](recompiler-and-runtime.md) | recompiler/runtime split, memory, control flow, FP, config, hooks, GPU strategies, new-CPU checklist |
| [documentation-standard.md](documentation-standard.md) | every port's README, `docs/`, AGENTS.md, pictures, GitHub topics; the checker `tools/docs_check.py` |
| [project-structure.md](project-structure.md) | port repo layout, what to commit/ignore, vendoring, naming, several games in one repo |
| [macos.md](macos.md) | Command Line Tools, SDK, deps, signing, threads, memory order, Metal, display and HDR, shell traps |
| [shared-code.md](shared-code.md) | the code every port carries unchanged: layers, the sync tool, how a shared fix travels |
| [settings-overlay.md](settings-overlay.md) | the overlay spec: layout, navigation, host API, input map and live test, the game table, testing |
| [gamepads.md](gamepads.md) | source-console pads vs the player's pad: positions, analog vs digital, Black/White, PS1 digital pad, open items |
| [release-and-installer.md](release-and-installer.md) | DMG + kit model, the installer app (screens, config, probe, step protocol, manifest, rollback), disc checks, release checklist, release notes (`tools/release_notes.py`) |
| [licensing-and-credits.md](licensing-and-credits.md) | MIT as the target, upstream licences, NOTICE, credits |
| [testing-and-debugging.md](testing-and-debugging.md) | gates, instruction tests, differential tests, A/B, recordings |
| [performance.md](performance.md) | finding the first bottleneck, measuring rules, known costs with numbers, uneven movement |
| [lessons-learned.md](lessons-learned.md) | the top cross-port lessons |
| [pitfalls.md](pitfalls.md) | traps by area |
| [top-issues.md](top-issues.md) | symptom → cause → fix table |
| [agent-workflow.md](agent-workflow.md) | working with AI coding agents on a port |
| [web-site.md](web-site.md) | the website of the ports: how it is built, commands, tests, deploy and its gate, checksums, failing checks |
| [audits/](audits/README.md) | engine audits: what is implemented, tested and checked against documentation, as work lists (Xbox: [audits/xbox-engine-2026-12/](audits/xbox-engine-2026-12/README.md)) |
| [references.md](references.md) | public links: recompilers, emulators, upstreams, published ports |
| [platforms/](platforms/) | one file per console |
| [engines/](#engines) | one file per engine family |
| [games/](games/README.md) | one file per ported game + status table |

### Engines

- [nfs-blackbox.md](engines/nfs-blackbox.md): NFS by EA Black Box (Hot Pursuit 2 → Undercover)
- [ea-origami-nfs1.md](engines/ea-origami-nfs1.md): Need for Speed 1 (EA ORIGAMI), PS1
- [ea-seattle-nfs2.md](engines/ea-seattle-nfs2.md): Need for Speed II (EA Seattle), PS1
- [warthog-hp1.md](engines/warthog-hp1.md): Harry Potter 1 (Warthog), PS2 and Xbox
- [eurocom-hp2.md](engines/eurocom-hp2.md): Harry Potter 2 (Eurocom), Xbox
- [ea-uk-tb-hp3.md](engines/ea-uk-tb-hp3.md): Harry Potter 3 (EA UK in-house engine; Tb = audio library), Xbox
- [renderware-studio-hp4.md](engines/renderware-studio-hp4.md): Harry Potter 4 (RenderWare Studio + EA UK), Xbox
- [ea-uk-x360-hp5-hp6.md](engines/ea-uk-x360-hp5-hp6.md): Harry Potter 5 and 6 (EA UK), Xbox 360
- [unreal-3.md](engines/unreal-3.md): Unreal Engine 3 (Mirror's Edge), Xbox 360
- [ea-bright-light-hp7.md](engines/ea-bright-light-hp7.md): Harry Potter 7 parts 1 and 2 (EA Bright Light), Xbox 360
- [bugbear-flatout.md](engines/bugbear-flatout.md): FlatOut and FlatOut 2 (Bugbear), Xbox
- [netimmerse-futurama.md](engines/netimmerse-futurama.md): Futurama (NetImmerse 4.2.1), Xbox

## Where a new fact goes

| Fact | File |
|---|---|
| a game's address, hook, disc fact, play-test result | `games/<game>.md` |
| something every game on one engine shares | `engines/<engine>.md` |
| a recompiler, kernel, renderer or input lesson for one console | `platforms/<console>.md` |
| a lesson for any port (method, tool, workflow) | `lessons-learned.md`, `pitfalls.md` or `testing-and-debugging.md` |
| a recurring symptom with a known cause | `top-issues.md` |
| macOS host, build or shell trap | `macos.md` |
| a change to the installer/overlay/own-code/licence rules | `principles.md` |
| overlay code or rows | `settings-overlay.md` |
| installer, DMG, release step | `release-and-installer.md` |
| a reverse-engineering tip or tool | `reverse-engineering.md` |
| a recompiler or runtime concept every port shares | `recompiler-and-runtime.md` |
| a research source or search method | `preparation.md` (links in `references.md`) |
| a rule for a port's documents | `documentation-standard.md`, with the template and `tools/docs_check.py` |
| a fix to a template file | `../template/` |
| a game's page on the website: status, texts, pictures, checksums | `../web-site/` (skill `skills/updating-web-site/SKILL.md`) |
| a change to the agent workflow (a new rationalization, phase output, red flag) | `skills/porting-console-games/SKILL.md` |
| the step-by-step log of one port | that port repo's `docs/PORTING-<id>.md` (not here) |

Rules: one fact in one place, link to it. Absolute dates. Mark what is unverified. No local paths, no personal notes,
no game data.
