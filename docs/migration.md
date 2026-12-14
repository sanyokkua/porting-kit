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

One port per branch; one agent per port ([agent-workflow.md](agent-workflow.md)).

## Checklist per port

**Installer**
- [ ] Copy the template's `installer/`. Fill `installer.json`: title, prefix, platform, steps and weights, targets, and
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
- [ ] Copy the template's `overlay/`. Keep the backend and SDL adapter the port uses.
- [ ] Convert the options table (field mapping in [settings-overlay.md](settings-overlay.md#7-the-game-table-overlay_optionsh)):
      write `risk` for every row, set `tweak` on the rows that change the game, move rows to the five sections.
- [ ] Controls list: the game's function for each console button and the default keys. Build the runtime's pad report
      from `input_map_read()`.
- [ ] Hooks: pause, quit (the normal quit path), fullscreen, open folder.
- [ ] Prove every row again. Run the input test with the pads at hand (at least one PlayStation-layout pad and the
      keyboard). Fill `docs/settings-audit.md`.

**Credits and licence**
- [ ] Remove the credits, `LICENSES/` texts and `THIRD_PARTY_NOTICES.md` rows of code that left: NFSU2Deadware
      (installer scripts), SpeedBreaker (menu design). First `git grep` for their names, file headers and comments.
- [ ] Keep every credit of code still in the port (runtime, recompiler, libraries).
- [ ] New files carry `SPDX-License-Identifier: MIT`.
- [ ] List the GPL blockers in `docs/PORTING.md`.
- [ ] Update NOTICE, the README's Thanks and License sections, and the About lines.

**Proof**
- [ ] `swift test` in `installer/`; the overlay's `tests/` in `ctest`.
- [ ] Headless clean install, Stop, Rebuild and Remove in a throwaway HOME, from the DMG. A file listing of HOME before
      and after Remove matches, except saves kept on purpose.
- [ ] Upgrade path: a copy of a real player folder from the old installer is offered Rebuild, and saves and settings
      survive.
- [ ] `tests/dmg_no_game_code.sh` and the release checklist ([release-and-installer.md](release-and-installer.md#9-release-checklist)).
- [ ] Record in `docs/games/<game>.md` the date the port moved, and anything the template needed. Fix the template
      in the kit too.
