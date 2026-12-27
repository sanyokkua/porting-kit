# Need for Speed: ProStreet (Xbox 360)

| | |
|---|---|
| Platform | Xbox 360, see [Xbox 360 notes](../platforms/xbox360.md) |
| Engine | EA Black Box: [nfs-blackbox](../engines/nfs-blackbox.md) |
| Region / edition | USA (En, Es), title id 45410822 |
| Built on | the kit's own Xbox 360 runtime (`shared/xbox360`, Metal), after [Most Wanted](nfs-most-wanted-x360.md). It replaces an older port that was built on another project |
| Public repo | github.com/sanyokkua/nfs-prostreet-xbox360-port |
| Status, 2026-12-27 | all kinds of race, split screen, saves; career not played past its first races; 0.1.0 released |

## Disc and XEX facts

- 57 files, 5,495,112,692 bytes. Image base 0x82000000, entry 0x82A679C8, code 0x82140000 to 0x82ADCED4; 349 imports; XDK 2.0.6132.
- 83,843 functions, 830 jump tables; setjmp 0x82A28DB0, longjmp 0x82A26C50.
- Title update 2 is a relinked program with other addresses. It is not used, so there are no downloadable cars.
- Movies are VP6, decoded by the game itself. Text in 15 languages, speech in English.

## Places in the program (USA)

| What | Address |
|---|---|
| Frame function, milliseconds in 16.16 | 0x825B6368 |
| One world step, always 1/60 s; simulation time | 0x822A9D00; float at 0x82B8F324 |
| The world's rest of a step, seconds, in 0x822A9E10 | float at 0x82BFD7E4 |
| Corners of a menu or gauge quad; the object they belong to | 0x82265CA8; 0x82403090 |
| Direct3D's turn of a GPU wait; mixer's drop of voices | 0x8286B308; 0x827F5860 |
| Table of the script functions | 0x825D9FD0 to 0x825DB800 |
| The game's driver for a player on, off (r3: player from 1) | 0x825E47D8, 0x825E4858 |
| Race start, lap, a racer's finish | 0x825E2C68, 0x825E1A68, 0x82514518 |
| Racers: pointer, 1472 bytes each from +32, car handle at +16 | 0x82BFE2DC |
| Shape: views, menus and gauges, signs above cars, mirror | 0x821DECCC, 0x82284184, 0x826D8568, 0x82276488 |
| Bloom, share of the motion blur, size by which models are picked | 0x82278070, 0x822835F8, 0x821DE7B8 |
| A texture's sampler word: what comes past the edge, x in bits 18 and 19, y in 16 and 17 (0 repeat, 1 mirrored, 2 last texel) | *(texture) + 8, read in 0x8226A538 |
| Straight into a race without menus (a leftover of the demo) | word 0x82BFCF88 = 1 before 0x825B6778 |

## Problems found and fixes

| Symptom | Cause | Fix |
|---|---|---|
| End after 0.9 s | the XAudio library of this SDK drives the XMA chip's registers itself | registers in the runtime |
| Cyan and black bands in the 3D menu | a tiled scene begins with a clear whose scissor is wide open; it was taken for the tile's size | runtime |
| Lower half of a split screen black | its view lies below the first tile, where Direct3D sets an empty scissor; the runtime draws everything in the first tile | runtime, with a test |
| 28 pipelines compiled in play, stops to 3.5 s | shaders were not known ahead | 39 effects read from the disc's files: 20140 pipelines made by the installer |
| The scripted drive differed between 30 and 60 | the controls were set once a picture | set before each world step: same drive at both rates |
| "MISSING STRING" above the pause menu in a taller picture | the game leaves texts just outside 16:9 | quads of menus and gauges cut at the old edge (`picture_edge.h`) |
| Three pictures in ten seconds without a step of the world at 60 | the frames' rounded times add up a little short of 1/60 s each | the rest of a step held at a half |
| Slow seconds after a race start at 3x (46.8 pictures a second at worst) | the game copies 64-byte matrices with eight-byte accesses on 4-byte borders; an ordered one that crosses 16 bytes traps, 44 % of the main thread stood in the signal handler | recompiler: two accesses of four bytes (56.3 at worst) |
| A crash when quitting, 1 in many | the memory of ended threads was cleared while another thread read it | runtime |
| A jump table with one target | the bound was taken from a compare of another register (0x8286ECE4: 1 entry instead of 64) | `analyse.py` |
| Films stretched in other shapes | the film is drawn by 0x822861C0 with fixed corners (0x82856C90) | scaled there |
| Back at 16:9 the menus keep the changed matrix | the matrix goes out only when its address changes (0x82BFD5C8) | clear it when the shape changes, also on the way back |
| Motion Blur Off took the player's car away | function 0x822832D8 draws both | only the share of the smeared picture is set to 0 (0x822835F8) |
| Bare strips beside fades, dialogs and loading pictures outside 16:9 | plain quads that end at the 16:9 edge | those that reach from edge to edge (.98 is enough: some are slightly turned) go on to the new one (`cover_to_edge`) and are never cut |
| The race day map ends at the 16:9 edge | its ground is one quad wider than the screen, not a 3D scene | drawn on past the edge, the texture mirrored |

Colors and brightness: the career menu's 3D scene and a loading picture were measured against a recording of the original at the same view, 12 and 11
places: at most 7 of 255 apart.

Not in this game, looked for: shadows gone after the garage (0x82270748 is never called), holes from a 2x depth copy (nothing of the scene is drawn
again after its depth is written back; the scene is 4x).

## Testing without a person

- `PROSTREET_AUTOPILOT=1`: the game's own driver finishes grip, speed and drag races; it always comes 4th in the career's first race. It leaves the
  course at a drift's start line: with a file `HANDS` in the folder of `X360_DUMP_DIR` the pad drives; after some metres, Reset Car and without the
  file it drives to the end.
- `PROSTREET_WIN=1`: the others' engines give up after 30 s (`BlowEngine(car)`, 0x825E46F8), so the career goes on after its first race.
  `Racer.ForceCoast` does nothing useful in a running race. Holding back their finish instead sends the game into endless recursion.
- `PROSTREET_RACE` starts a race without menus; the events of the career end in a crash that way, their data comes with the menus.

## Speed on an M1 Pro

Race of eight, 60 chosen, full screen, 16x filtering, Detail Distance 3x:

| Resolution, Anti-Aliasing | Pictures a second, mean / lowest | GPU, ms a picture |
|---|---|---|
| 3x | 60.0 / 59 | 11.4 |
| 3x, 2x | 60.0 / 59 | 12.9 |
| 4x | 52.9 / 49.5 | 19.0 |
| 4x, 2x | 41.8 / 33.0 (another run: 32.7 / 23.0) | 25.0 |
| 5x | 36.5 / 33.3 | 28.0 |

What limited 3x was the processor, not the graphics: the fix of the [trapping accesses](../platforms/xbox360.md#33-accesses-that-trap) brought 53.2 to
59.9. Cheaper copies and a cap on the shadow map (`shadow_pitch` 1600) gave nothing here.

## Open

- Career past its first races, crashes with a wrecked car.
- Two of four long runs at 3x had about 31 % of their pictures at 12.5 and 20.8 ms, two none
  ([why](../platforms/xbox360.md#5-even-pictures-and-even-movement)).
- Ambient Occlusion is not offered: hardly visible, and smoke is in the scene before it could be added.
