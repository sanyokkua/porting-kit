# Moving a port to the kit's installer and overlay

How a port made before 2026-12-14 moves to the rules in [principles.md](principles.md): the kit's installer app, the
new overlay, own code, and the MIT target. Specs: [release-and-installer.md](release-and-installer.md#2-the-installer-app),
[settings-overlay.md](settings-overlay.md).

## Order

The owner sets the order. The plan as of 2026-12-14:
1. One or two simpler ports first, to prove the template (a Vulkan/SDL3 port and a Metal/SDL2 Xbox port, so both
   backends and both SDL adapters are proven).
2. The other kit-overlay ports (Xbox, PS2, PS1/PC classics).
3. The SpeedBreaker Xbox 360 ports (ProStreet, Undercover, Harry Potter 5 to 7). This step also moves their player folder
   names and `settings.toml` into the shared layout, with a one-time migration of saves and settings.
4. New ports (for example NFS Most Wanted and Carbon) start on the template and need no migration.

One port per branch; one agent per port ([agent-workflow.md](agent-workflow.md)). A port takes its shared code with
`tools/kit_sync.py pull` and never edits it: [the shared-code rule](shared-code.md#the-rule).

## Checklist per port

**Installer**
- [ ] Take the shared `installer/` with `kit_sync.py pull`. Fill `installer.json`: title, prefix, platform, steps and weights, targets, and
      whether each target can move.
- [ ] Probe: split the old `mac/import_disc.py` into the read-only probe (verdicts from its exit codes 3, 4, 5) and
      the copy step.
- [ ] Install script: one step per old stage (CLT, disc, copy, translate, compile, app, finish), with `CREATED` for
      everything written. Reuse the port's `build_game.sh` and `assemble_app.sh`.
- [ ] "Already installed": name the old install marker in the config, so a player with the old installer gets Rebuild,
      not a new install.
- [ ] The game reads `paths.ini` for the game data, saves and logs, so moved targets work.
- [ ] Remove `install.sh`, `clt.sh`, `progress.js`.

**Overlay**
- [ ] Take the shared `overlay/` with `kit_sync.py pull`. Keep the backend and SDL adapter the port uses.
- [ ] Convert the options table (field mapping in [settings-overlay.md](settings-overlay.md#7-the-game-table-overlay_optionsh)):
      write `risk` for every row, set `tweak` on the rows that change the game, move rows to the five sections.
- [ ] Controls list: the game's function for each console button and the default keys. Build the runtime's pad report
      from `input_map_read()`.
- [ ] Hooks: pause, quit (the normal quit path), fullscreen, open folder.
- [ ] Prove every row again. Run the input test with the pads at hand (at least one PlayStation-layout pad and the
      keyboard). Fill `docs/settings-audit-<id>.md`.

**Credits and licence**
- [ ] Remove the credits, `LICENSES/` texts and `THIRD_PARTY_NOTICES.md` rows of code that left: NFSU2Deadware
      (installer scripts), SpeedBreaker (menu design). First `git grep` for their names, file headers and comments.
- [ ] Keep every credit of code still in the port (runtime, recompiler, libraries).
- [ ] New files carry `SPDX-License-Identifier: MIT`.
- [ ] List the GPL blockers in `docs/PORTING-<id>.md`.
- [ ] Update NOTICE, the README's Credits and License sections, and the About lines.
- [ ] Bring the documents to the standard: skill [updating-port-docs](skills/updating-port-docs/SKILL.md).

**Proof**
- [ ] `swift test` in `installer/`; the overlay's `tests/` in `ctest`.
- [ ] Headless clean install, Stop, Rebuild and Remove in a throwaway HOME, from the DMG. A file listing of HOME before
      and after Remove matches, except saves kept on purpose.
- [ ] Upgrade path: a copy of a real player folder from the old installer is offered Rebuild, and saves and settings
      survive.
- [ ] `tests/dmg_no_game_code.sh` and the release checklist ([release-and-installer.md](release-and-installer.md#9-release-checklist)).
- [ ] Record in `docs/games/<game>.md` the date the port moved, and anything the template needed. Fix the kit's
      shared code or template too.

## Removing other ports' code: the clean-room rewrite

Used on NFS Underground (Xbox) on 2026-12-14 and 2026-12-15 to remove code that came from other ports (a Mac host, a
Metal renderer and shader translator, picture effects, a pushbuffer executor, USB and pad code, guest kernel code).
Upstream MIT code of the base project (xboxrecomp) is not removed; recompilers, emulators and maintained MIT libraries
stay credited ([principles.md](principles.md#3-our-own-code)). Status: [games/nfs-underground-xbox.md](games/nfs-underground-xbox.md).

**Method, per package of files**
1. **Fact agent.** Reads the foreign code and writes a fact sheet: behaviour, boot order, constants, value ranges, env
   switches, log formats, the game's addresses, and what was proven. Every item is marked as inferred or unverified. It
   does not quote code or name the old file's private helpers. Then it **excises** the foreign hunks (found by blame
   against the import commit; the upstream text and our own lines stay), leaving a marker per hunk that points to a
   fact-sheet item. The tree still builds and the tests pass where possible.
2. **Writer.** A fresh agent that sees the fact sheet and the declarations of the rest of the tree, never the removed
   files, the git history before the removal, other repositories or upstream copies. Tests first, from the sheet.
3. **Name gate.** A script reports identifiers of the new files (code and string literals; comments, printf conversions
   and the strings of logging calls dropped) that occur in a **blocklist** taken from the old code and kept outside the
   repository. An **allowlist** holds the words that cannot be avoided (hardware register names, API names). Hits are
   renamed and the blocks around them rewritten in the writer's own structure. Target: 0 hits. The gate proves names
   only, not structure.
4. **Independent review.** A reviewer who did not take part compares new and old code by structure: 6-gram containment
   of token streams plus a `difflib` ratio, per file. The noise baseline between unrelated files of the same kind was
   containment 0.3-0.46 and ratio 0.4-0.56; only a file clearly above that is a finding. Findings go to a fresh writer.
   Repeat until the review is clean.
5. **Proof of behaviour.** The same route and static-frame comparisons as before the removal (a baseline binary built
   from the commit before the excision), unit tests that can fail, the game's determinism logs. Record what was
   changed on purpose and what is not proven.
6. **Docs.** Remove the credit and licence text of code that is gone (only when the gate and the review agree); keep the
   rest. The port's `docs/PORTING-<id>.md` says what was removed, what was taken from upstream, and what is not proven.

**Lessons**
- A first writer who saw the old code (as patches, or in the tree) produced a translation of it; a second writer who
  never saw it did not. Never give a writer the history.
- Detailed fact sheets force structure (order of passes, field layout of a shared struct, formula order). A reviewer
  counts forced structure as the same logic. Accept it where the sheet says the order is the hardware's or the game's,
  but **token-identical helpers and the old local names must be rewritten**.
- **Measure with rare 6-grams.** Plain 6-gram containment is 0.69 to 0.84 between unrelated C files, so a threshold on
  it hides copies or flags style. Leave out the 6-grams that also occur in the generic runtime (the shared base), then
  compare each file against a baseline of unrelated files of the same kind (NFSU2, 2026-12-16).
- A fact sheet that reads like a recipe (call order, log strings, fake return addresses, how the old author recognised
  rows) carries the old design over. A second person marks title facts against the old author's design before the
  writer sees the sheet.
- Keep the blocklist and its source outside the repository and out of the writer's reach.
- **The marking also checks the evidence.** For Chamber of Secrets (2026-12-19) a second model marked each sheet line
  FACT or DESIGN against the disassembly and the old notes. It found that the "3 of 3 freezes before, 3 of 3 passes
  after" written under a spawner guard from another project belonged to a different fix (a lost code tail, already
  fixed in the new lift). With no measured failure left and a change to retail behaviour, the guard was dropped instead
  of rewritten. Ask the marker to check that each proof belongs to the item it is written under.
- **Small tweaks still go through a writer, and the writer corrects the sheet.** The Skip Logo Movies writer (one hook,
  one pure function and its test, gate 0 hits; only the hook API idioms matched the old code) found the sheet's boot
  order wrong (the EA logo plays before Warner) and the names prefixed `D:\`.
- The gate's allowlist grows as the work goes on; note its state in the evidence.

**Order used, and merge conflicts**
1. Renderer (shader translator and effects first, then the rest of the Metal renderer), then the Mac host. These touch
   shared files, so they ran one after the other.
2. Pushbuffer executor, USB and pad code, and guest kernel code in parallel: one worktree and branch each, each with its
   own build directory, merged one by one.
3. Expect text conflicts in `NOTICE`, `THIRD_PARTY_NOTICES.md` (each branch removes credit rows) and `docs/PORTING-<id>.md`
   (each branch appends its section at the end). Keep every branch's section and remove each credit once. After the last
   merge run the gate, `ctest` and the smoke test again.
