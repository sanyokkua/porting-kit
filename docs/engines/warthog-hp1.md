# Engine: Warthog (Harry Potter and the Philosopher's / Sorcerer's Stone, 2001-2003)

The console HP1 games are by **Warthog** (the PS2 engine is called "Tusk"). Data sits in `.hog` archives on both PS2
and Xbox. The same game was ported twice, to two different stacks.

Platform pages: [PS2](../platforms/ps2.md), [Xbox](../platforms/xbox.md). See also [top issues](../top-issues.md),
[settings overlay](../settings-overlay.md), [release and installer](../release-and-installer.md).

Both game names contain an **apostrophe**: quote it in response files, use `xargs -0`, and never put it in single-quoted
shell, AppleScript or JavaScript strings.

## How to recognise it

- Data in `.hog` files; cutscene archives `cut/hpmNN.hog`; movies `.PSS` (PS2) or `.thp` (Xbox).
- PS2 boot ELF `SLES_520.56`, byte-identical to the USA `SLUS-20826` and `SLES-52055` ones.
- Xbox title id `0x45410037`, XDK 5659.
- Not the engine of Chamber of Secrets (Eurocom): see [eurocom-hp2.md](eurocom-hp2.md).

## Subsystems that mattered

| Subsystem | What it taught |
|---|---|
| Script runner (Xbox `0x14D790`) | runs commands from a context; a command that answers 0 holds the script. Logging the longest-held command found what a fast-forward must release |
| Cutscene system | two kinds: `cut/hpmNN.hog` cuts (own skip routine and a per-cut "may skip" table) and scenes inside a level (letterbox up, game time counts ticks twice a frame, loop not paced by vblank) |
| Timed busy loops | 500/750 ms stopwatch loops before New Game and around saving: the console pauses too (not a port bug) |
| Level loader | `sub_00145B30(level)` loads a level by number (dev use: `HP1_START_LEVEL`) |
| Behaviour tables in `.data` | function pointers invisible to a code scan: one crash (Flipendo scene) was entry 17 of such a table |

## Engine-wide hook patterns

- Skip logo movies: the movie player returns at once for the splash and EA logo files; the boot state machine reads one
  flag that stays 1.
- Skip cutscenes: override the game's own skip question ("pressed" once per cut; the boats/sorting/Great Hall cut asks
  twice per update, so both calls must answer "pressed"); for in-level scenes, run the tick 8x; stop speech.
- Skip save messages: make the stopwatch-elapsed function return a huge value at the exact call sites (17 loops), matched by
  bytes.

## Lessons for the next port on this engine

1. **Do not widen a time hack to "everything per frame".** An 8x global frame step for the whole frame (Peeves scene)
   broke a later part of the game. Test the scene a hack is meant for.
2. **Put timestamps on both events before calling them related** (the 2 s pause was after the movie, not in it).
3. **A black-menu bug:** first check the frame's draws are all there (a draw-list capture). If they are, the renderer lost
   them (a surface rebuilt and cleared mid-frame; stale surfaces at reused addresses).
4. **A reference port's addresses may be another region's.** MiddleDucky's HP1 Xbox addresses are PAL: library sections
   after `.text` are NTSC = PAL + 0x20; `.text` functions shift by -0x5E0..+0x8E0 (match bytes).
5. A scan of every `.data`/`.rdata` dword that points into `.text` finds callback tables the lifter misses.
6. PS2 side: `SQRT.S` and `CVT.W.S` translation bugs and the DualShock pressure-byte order showed up only with a real
   controller; `MOVN`/`MOVZ` copy 128 bits where the EE copies 64 (open).
7. Dev loop: run the dev build in a window with logs in the terminal; building a DMG to test a change wastes time.
8. **A seed inside an instruction** splits a function in two; its switch cases become fake functions without their tables.
9. **Sample a video at 3 fps, not 1 fps**, around a slow moment, or you cannot see which part of the scene is slow.
10. **SDL pads on one thread only:** sdl2-compat's pad list has no lock. Only the thread that pumps SDL events may open,
    close or enumerate pads (a sleeping controller crashed a clean install).
11. Frame dumps at 4x are 11-20 MB each: dump sparsely, or the disk fills and later dumps come out black.
12. The DMG no-game-code test's 64-byte windows must skip runs of zero bytes (they gave false positives).

## Games on this engine

| Game | Page | Public repo |
|---|---|---|
| HP1 PS2 (Philosopher's Stone) | [page](../games/hp1-philosophers-stone-ps2.md) | not published |
| HP1 Xbox (Sorcerer's Stone) | [page](../games/hp1-sorcerers-stone-xbox.md) | github.com/sanyokkua/hp1-xbox-port |
