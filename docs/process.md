# The porting process

Phases, the play-test loop, working rules and the after-session routine. Strategy and base selection are in
[strategy.md](strategy.md); methods in [testing-and-debugging.md](testing-and-debugging.md); common traps in
[pitfalls.md](pitfalls.md) and [lessons-learned.md](lessons-learned.md).

## Fixed rules

- Static recompilation, not emulation.
- No game code or data in any commit or release: no discs, executables (`.xbe`, `.xex`, ELF), game files or generated
  code.
- Code that knows no game lives in the kit's `shared/`; follow [the shared-code rule](shared-code.md#the-rule).
- Self-contained repo: upstream vendored in `engine/` or `runtime/`, with the way it was made in `docs/upstream-patches/`. No clone
  or fetch at build time. Copy code with per-file provenance.
- Own code first, MIT target: write it ourselves where we can, keep credits only for code we really use
  ([principles.md](principles.md#3-our-own-code)).
- Original assets only. Engine fixes and optional tweaks are fine.
- Same UX in every port: the installer and overlay of [principles.md](principles.md), player folder, logs, README
  structure. Until they are migrated, ports on the SpeedBreaker Xbox 360 runtime keep its own menu (same keys) and
  `settings.toml`. Their player folder is
  `~/Library/Application Support/SpeedBreaker <Game>/` for ProStreet and Undercover, and
  `~/Library/Application Support/<full game title>/` (`game/`, `save/`, `settings.toml`, `logs/`, `build/`) for the Harry
  Potter Xbox 360 ports ([platforms/xbox360.md](platforms/xbox360.md)).
- Test in a throwaway `HOME` or player folder; copy saves, never write to the tester's own.
- Git: small commits; push over SSH and release only after the maintainer's explicit approval.

## Phases

| Phase | Done when | Notes |
|---|---|---|
| 0. Research | Base chosen, references listed | Look for a recomp of this exact game, a port of the same upstream, a public recomp with addresses (PAL or NTSC?). Use parallel read-only agents with `gh api`. Method and dossier: [preparation.md](preparation.md); ranking: [strategy.md](strategy.md). |
| 1. Disc facts | Hashes, title id, sections, SDK version noted | Note which region the references use. Plan the disc check: whole-file hash versus section digests (media patches change `.text` bytes between dumps). Identification checklist: [preparation.md](preparation.md). |
| 2. Generate | 0 fatal errors, 0 unhandled | Iterate the survey: jump tables, missed functions, unknown opcodes. Write instruction tests for every recompiler patch. Concepts: [recompiler-and-runtime.md](recompiler-and-runtime.md); tools and the "used and unused code" acceptance test (N seconds, zero unresolved indirect calls): [reverse-engineering.md](reverse-engineering.md). |
| 3. Build and link | The binary starts | Weak no-op definitions for optional hooks (Mach-O). |
| 4. Boot | Title screen | One blocker per log line. Read the reference recomp or emulator (Xenia, xemu, PCSX2) for each missing behaviour. |
| 5. Determinism / smoke gate | A scripted test passes repeatably | Keep it in `ctest`, run it after every change. Examples: a demo replay with 0 differing checksums; a boot-and-press-start smoke script. |
| 6. Play | A tester plays a level | Renderer gaps, input, saves, movies, sound. Play tests drive this phase. |
| 7. Features | Overlay rows, tweaks | Frame rate, widescreen, skips: only with a test that reaches the scene. Resolution Scale: measure the game's base render size at 1x, record the scale table in the game doc, and let the help name each step's size and the best step for the display ([settings-overlay.md](settings-overlay.md#resolution-scale-2026-12-17)). |
| 8. Release | DMG, clean install, docs, tag | [release-and-installer.md](release-and-installer.md). |

Reuse first: start from the nearest finished port (same platform stack, else same host). Copy and retarget names.

**Gates as milestones (the generic-recompiler PS2 port used them):** A generate and compile; B headless menu, same frames
in 3 runs (the determinism gate); C the GPU backend against the reference emulator; D play to a chosen early scene;
E DMG to installed app. Pin each gate's settings: a gate counted in presents changes when defaults change.

### How long it took (calendar dates, one agent-driven session series per port)

| Port | Start | First release or state | Notes |
|---|---|---|---|
| NFS ProStreet (X360) | by 2026-11-18 | prostreet-v0.1.0 by 2026-11-18 | fork of a finished runtime of the same engine family |
| NFS Undercover (X360) | 2026-11-18 | released later as undercover-v0.1.x | ProStreet's tree, hooks re-found by fingerprint |
| NFS Hot Pursuit 2 (PS2) | 2026-11-18 | v0.1.0 the same day | complete Windows recomp as the base |
| NFS Underground 2 (Xbox) | 2026-11-19 | v0.1.0 the same day | Apple host + Metal upstream existed |
| NFS Underground (Xbox) | 2026-11-19 | v0.1.0 the same day | first build on NFSU2's stack raced at 60 fps |
| HP1 Philosopher's Stone (PS2) | 2026-11-19 | playable 2026-11-20 (an unattended overnight run) | generic recompiler; not published |
| HP1 Sorcerer's Stone (Xbox) | 2026-11-20 | v0.1.0 2026-11-22 | replaced the PS2 port as the main HP1 path |
| HP2 Chamber of Secrets (Xbox) | 2026-11-22 | v0.1.0 2026-11-24 | seven play tests, each found about one bug class |
| HP3 / HP4 (Xbox) | 2026-11-24 / 11-25 | v0.1.0 by 2026-11-26 | |
| HP5 Order of the Phoenix (X360) | 2026-11-26 | v0.1.0 the same day | first Xbox 360 installer kit |
| HP6 / HP7 part 1 (X360) | 2026-11-27 | v0.1.0 2026-11-27 / 11-28 | HP7 part 1: a new engine found by disc survey |
| HP7 part 2 (X360) | 2026-11-28 | v0.1.0 the same day | ran on part 1's runtime to the title with no runtime fix |

A port on a proven stack took one to two days to a first release; play tests then found one main bug class each
(CoS: an 80-bit float lift, a border colour, an empty stub on a shared exit, in that order). A port on a new stack took
longer and needed most of the platform file's lessons first.

## The play-test loop (phase 6)

1. The tester runs the dev build with a dev-loop script (for example `tools/play_dev.sh`: a window, the log in the
   terminal, its own HOME; or `tools/run_watch.sh`, which shows only crashes, unresolved calls and loads and prints the
   crash block at exit). Give them the exact command; do not make them install a DMG to test a change.
2. They send a **screen recording** and the **terminal log**, with a list of what looked wrong.
3. **Analyse** both. Extract frames (contact sheets, see [testing-and-debugging.md](testing-and-debugging.md)), grep the
   log, correlate video time with log timestamps. Find anomalies the tester did not list.
4. **Reproduce** from a copy of their save, aligned at a level start (dev warps), not from the title: replays from the
   title diverge.
5. **Fix** the mechanism, with a test where one can reach the scene.
6. **Verify yourself** before handing a build back: before and after shots at the tester's places, from copies of
   their saves, several frames over time for anything that flickers.
7. Report short and plain: what was seen, the cause, the fix, the evidence, the exact run command, and **what is not
   verified**. Offer options with a recommendation when a decision is needed.

If a fix cannot be reached by a scripted test, say so and ask for a save at that spot (copy it, never write it).

## Rules that came from mistakes

- **A rejected fix is a wrong fix.** A change that removed a stall by removing the feature was refused; the mechanism
  (a forced end that skipped script events) had to be found and the feature kept.
- **Revert an unverified change on regression.** A tester-found regression has top priority. Do not layer another
  guess on top of a change that was never reproduced.
- **Confirm a visual fix at the exact place and conditions reported:** same save, same internal resolution and frame
  rate, camera still and then orbiting. A fix for something seen nearby is a different fix. Name the symptom each
  change was seen to fix, and write "not the cause of X" when a later report shows it.
- **An agent's "fixed" without a reproduced before/after is not done.** Send it back with the evidence it lacks.
- **Ask for env-toggle runs early.** One tester run per suspect (a switch on, then off) is faster than an automated hunt.
- **Locate the tester's screenshots inside the recording** (1 fps frames, small grey thumbnails, least absolute
  difference) to learn the exact place, time and whether a setting (AO, gamma) was on.
- **The reported symptom is not the cause.** "Always 30 fps" was a heavy setting at 43 fps; "logos hang" was the
  renderer; "logo stuck" was a timed screen. Reproduce with the tester's settings and saves, then measure.

## After each session

1. Add what was learned to the matching file under `docs/` (game facts in `docs/games/` and `docs/engines/`, stack
   lessons in `docs/platforms/`, generic lessons in [lessons-learned.md](lessons-learned.md) or [pitfalls.md](pitfalls.md)),
   per the index in [README.md](README.md). New symptom/cause pairs go in [top-issues.md](top-issues.md).
2. Update the port's own documents: which one for which change is in
   [documentation-standard.md](documentation-standard.md#10-keeping-them-current).
3. Update the status table (see [games/README.md](games/README.md)).
4. Remove test runs, logs, temporary installs and worktrees; keep build, release, dependency and play folders.
