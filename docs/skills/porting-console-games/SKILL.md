---
name: porting-console-games
description: Use when planning, starting or working on a port of a console game (PS1, PS2, Xbox, Xbox 360, GameCube, N64 or another platform) or an old Windows PC game to native macOS by static recompilation, or when debugging a recompiled game that crashes, hangs, renders wrong, runs slowly or moves unevenly; also when choosing a base project, identifying an unknown engine, finding missed or unused code, or preparing a release with no game code.
---

# Porting console games by static recompilation

## Overview

A port is a recompiler (game executable → C/C++) plus a runtime that replaces the console (kernel/OS, GPU, audio,
input). The kit's docs hold the method and the facts from the finished ports; this skill is the route through them.

**Core principle:** research before code, evidence before "fixed". Most lost days came from skipping the reference
hunt, trusting an engine guess, or calling a fix done from one run.

Docs paths below are relative to this file (`../../` is the kit's `docs/`).

**Start:** `template/scripts/new_port.sh <Repo> "<Title>" <PREFIX> <ps2|xbox|xbox360|other>` (from the kit root)
creates `work/<Repo>/` with `docs/RESEARCH-<id>.md` (the dossier) and `docs/PORTING-<id>.md` (the log). For a console the kit
has no file for: `new_port.sh --platform-name <name> --platform-company <owner> <Repo> "<Title>" <PREFIX> other`
(options first), start `platforms/<console>.md` in the kit, and
read [recompiler-and-runtime.md](../../recompiler-and-runtime.md) in full (§9 if no recompiler exists for the CPU).

All commands from there to the first menu: [start-a-new-port.md](../../start-a-new-port.md). A symptom and no plan yet:
[the table of symptoms](../../README.md#something-is-wrong-start-here).

**Shared code:** a port's copy of `shared/` is never edited in the port; follow
[the shared-code rule](../../shared-code.md#the-rule).

## The route: each phase has a required output

Do the phases in order. A phase is done only when its output exists. Write the outputs into the port repo
(`docs/RESEARCH-<id>.md`, `docs/PORTING-<id>.md`), not only into chat.

| Phase | Required output (fill it in) | Read |
|---|---|---|
| 0. Reference hunt | `docs/RESEARCH-<id>.md` references table: at least the 5 searches below, each with result or "searched, none found" + date | [preparation.md §3](../../preparation.md#3-hunt-for-references-in-priority-order) |
| 1. Identify | `RESEARCH-<id>.md` identity + disc facts: platform, SDK/XDK version (Xbox: XBE library version table), executable hash, region/edition, title updates | [preparation.md §1](../../preparation.md#1-identify-the-target) |
| 1b. Engine | `RESEARCH-<id>.md` engine evidence: strings, middleware versions, file formats, linked exe name — evidence, not a name guess | [preparation.md §2](../../preparation.md#2-identify-the-engine) |
| 1c. Decision | `RESEARCH-<id>.md` decision: base chosen and why, GPU approach, disc check (whole-file hash vs section digests), go/no-go, licences of what you will copy | [strategy.md](../../strategy.md), [preparation.md §5](../../preparation.md#5-feasibility-and-gono-go) |
| 2. Generate | 0 fatal / 0 unhandled-instruction markers; per-binary config (boundaries, stubs, jump tables) in the repo | [recompiler-and-runtime.md](../../recompiler-and-runtime.md), platform file |
| 3–4. Build, boot | Title screen; each blocker logged in `PORTING-<id>.md` with cause and fix | [platforms/](../../platforms/), [top-issues.md](../../top-issues.md) |
| 5. Gate | A scripted, repeatable test in `ctest` (replay or smoke), run after every change; unresolved indirect calls counted | [testing-and-debugging.md](../../testing-and-debugging.md), [reverse-engineering.md §7](../../reverse-engineering.md#7-finding-used-and-unused-code) |
| 6–7. Play, features | Before/after evidence per fix; the overlay in the shared layout (Graphics, Sound, Controls, Tweaks, Other), every row proven in the running game and with plain-language help | [process.md](../../process.md#the-play-test-loop-phase-6), [principles.md §2](../../principles.md#2-overlay-menu), [settings-overlay.md](../../settings-overlay.md) |
| 8. Release | The shared installer (what was read, paths, Stop and rollback, Remove/Rebuild); DMG with no game code (test passes), clean install in a throwaway HOME, notes; documents to the standard (skill [updating-port-docs](../updating-port-docs/SKILL.md)); GPL blockers listed in `PORTING-<id>.md` | [principles.md §1, §4](../../principles.md#1-installer), [release-and-installer.md](../../release-and-installer.md) |

### The five searches of phase 0 (run them, in parallel read-only agents if you can)

1. A recomp, decomp or source port of **this exact game**, any platform (`gh api search/repositories?q=<game>+recomp`,
   `...+decomp`, `...+port`; the decomp lists in [references.md](../../references.md)).
2. The **same game on another console** with a proven stack (HP1 went PS2 → Xbox), and a PC version.
3. A port or recomp of **the same engine** or another game on the **same SDK build**.
4. **Symbols**: demos, prototypes, debug builds (Retro Reversing symbols list, TCRF), PDB/MAP/STABS, SDK library
   signatures.
5. **Platform tooling**: recompilers for the CPU, emulator source for the GPU/kernel, platform wikis, the game's
   emulator issue-tracker entries.

## Rationalizations (each one cost real time)

| Thought | Do instead |
|---|---|
| "I don't know of a recomp for this game" | Knowing is not searching. Run search 1 and record the result. Example: an agent said "no base exists" for Burnout 3 (Xbox), yet the public sp00nznet/xboxrecomp uses it as its reference title. |
| "Same studio / similar name → same engine, fork the last port" | Survey the disc first (§1b). DH1 shared a publisher with OotP but not its engine. Fork the platform stack, not the game hooks. |
| "The user wants it booting tonight, research later" | Phase 0 is a few hours; a wrong base costs days. Tell the user that plainly. |
| "No recompiler for this CPU, so no-go" (or "so I'll write one now") | Check search 5 first; if none, the decision is a spike: lift one function and diff it against the emulator's interpreter, then decide. Put the spike's result in `RESEARCH-<id>.md`. |
| "Hash the whole executable for the disc check" | Dumps differ in media-patched bytes; decide whole-file vs section digests from evidence. |
| "Patch the generated C, it's faster" | Never hand-edit generated output. Fix the recompiler or add a hook/config entry and regenerate; last resort is a scripted post-lift patch kept in the repo and re-run on every lift. |
| "It worked once" / "looks fixed in a screenshot" | Reproduce at the reported place and conditions, several runs (races: 50+ boots), before/after shots. |
| "CPU-bound by game code" | Profile first; the first bottleneck has twice been the runtime. [performance.md](../../performance.md) |
| "Copy the upstream's installer/menu/tool, it already works" | Use it as a reference and write our own ([principles.md §3](../../principles.md#3-our-own-code)). Vendor only what we cannot reasonably write (a runtime, a recompiler, a library), and credit it. |
| "We read this address in someone's repo, so we must credit or license it" | Public facts about a game version are not code: no credit, no licence. Code copied from them is. |
| "Skipping the cutscene = ending it" | Fast-forward the game clock or use the game's own skip; ending it skips script events. |

## Debugging loop (phases 3–7)

1. Reproduce from the exact save/scene; script it if possible.
2. Check [top-issues.md](../../top-issues.md) for the symptom, then the platform file's pitfalls.
3. Classify: missed/broken code (unresolved call, empty stub, seed inside an instruction) → [reverse-engineering.md
   §7](../../reverse-engineering.md#7-finding-used-and-unused-code); wrong semantics (FP, ordering, instruction) →
   instruction/differential tests; renderer → bisect draws, dump targets, compare with the reference emulator;
   timing/race → many parallel runs, restore console ordering.
4. Measure before claiming; keep a "ruled out" list in `PORTING-<id>.md`.
5. Fix the cause, add a test that would have caught it, check the same bug in sibling ports on the same stack.

## It is slow: the order of steps (every console)

1. **Make the picture and the game right first;** then every speed-up is checked by equal pictures and an equal game.
2. **Find the limit:** scale to 1x. Rate goes up: graphics chip. It stays: processor. Then a profile sorted by owner, the runtime's share first
   ([performance.md, Method](../../performance.md#method)).
3. **Count late pictures on the screen, not the average** ([windowed pacing](../../testing-and-debugging.md#windowed-pacing)).
4. **Time it so that it counts:** full screen, idle Mac, worst scene, one change at a time, old and new in turn
   ([rules](../../performance.md#measure-without-disturbing-the-game)).
5. **Then the steps, by usual gain:** Metal instead of MoltenVK or CPU drawing; copies between surfaces; needless passes and samples; one short shader per draw
   instead of a general one; traps, locks and wake-ups in the runtime; work per vertex and draw ([findings](../../performance.md#findings-with-numbers)).
   Your console's own list is linked at the top of [performance.md](../../performance.md).
6. **Stops of single pictures:** compile everything before the menu ([how](../../platforms/xbox360.md#4-everything-compiled-ahead)), then a
   [profile per thread](../../testing-and-debugging.md#finding-the-cause-of-a-hitch-per-thread).
7. **The counter is high, yet it moves unevenly:** compare the changes of place with the pictures
   ([steps](../../performance.md#the-counter-is-high-yet-it-moves-unevenly)).
8. **Frame rate option:** measure the rate of the movement, not only of the pictures, before you decide on or remove a frame rate option
   ([why](../../lessons-learned.md#clocks-pacing-and-speed)).

## The picture is wrong: the order of steps (every console)

1. **Switch off what the port added** (occlusion, bloom, filters, wide view), with the settings of the report. Still there? Go on.
2. **Is it a fault?** Compare with the original (console video, emulator) and take a picture every 0.3 s: wipes and level of detail look like faults
   ([is it a fault, and whose](../../testing-and-debugging.md#rendering-bugs)).
3. **Look it up** in the console's fault table: [Xbox 360](../../platforms/xbox360.md#7-picture-faults-and-their-causes),
   [Xbox](../../platforms/xbox.md#picture-faults-and-their-causes), [PS2](../../platforms/ps2.md#11-picture-faults-and-their-causes),
   [PS1](../../platforms/ps1.md#12-picture-faults-and-their-causes), [PC](../../platforms/pc.md#picture-faults-and-their-causes); then
   [top-issues.md](../../top-issues.md).
4. **1x against the high scale, one sample against four.** Only at a high scale: half pixels, limits for the console's width, copies.
5. **Freeze or capture one frame** and leave draws out until the wrong one is found; then its shader, constants and textures.
6. **All draws there: the renderer lost them. Draws missing: the game** (visibility, a missed function).
7. **Prove the fix** on the same frame before and after, on frames of the sibling games, and in the running game at the reported place
   ([same-frame A/B](../../testing-and-debugging.md#same-frame-ab-of-a-setting-or-effect)).

## Red flags — stop and go back a phase

- No `RESEARCH-<id>.md` references table, yet a base was chosen.
- An engine named without strings/formats/SDK evidence.
- A hand edit inside generated output (not a scripted post-lift patch), or game files / generated code staged in git.
- "Fixed" without a before/after at the reported place.
- A settings row with no proof it does anything in this game, or with no plain-language help.
- A Resolution Scale row whose help does not say what each step gives in this game (its size and tier, from the
  game's measured base render size) and which step suits the player's display; or a base size taken from the
  platform instead of measured ([settings-overlay.md](../../settings-overlay.md#resolution-scale-2026-12-17)).
- Someone else's code copied in where we could write our own, or a new GPL/LGPL dependency with no written reason.
- A push or release without the maintainer's explicit approval for that action.

## After each session

Add what was learned to the kit: game facts → `games/`, engine → `engines/`, platform → `platforms/`, generic →
`lessons-learned.md` / `pitfalls.md` / `top-issues.md`. Rules: facts not stories, absolute dates, mark unverified, no
local paths. See [docs/README.md](../../README.md#where-a-new-fact-goes).
