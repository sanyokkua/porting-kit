# Need for Speed: Most Wanted (Xbox 360)

| | |
|---|---|
| Platform | Xbox 360, see [Xbox 360 notes](../platforms/xbox360.md) |
| Engine | EA Black Box: [nfs-blackbox](../engines/nfs-blackbox.md) |
| Region / edition | USA, title id 454107D9 |
| Built on | the kit's own Xbox 360 runtime (`shared/xbox360`, Metal). The first port on it |
| Public repo | github.com/sanyokkua/nfs-most-wanted-xbox360-port |
| Developer, publisher, year | EA Canada (Black Box), Electronic Arts, 2005 |
| Status, 2026-12-27 | menus, quick races to the finish, the career's start, saves; 0.1.0 released |

## Disc and XEX facts

- 49 files, 7,123,373,273 bytes. Image base 0x82000000, 0xCD0000 bytes, entry 0x8262E768; 366 imports, 13 of them variables.
- 56,072 functions, 532 jump tables; setjmp 0x826BF180, longjmp 0x826BCD30.
- USA, PAL Spain and PAL Germany share the title id: tell them apart by the SHA-256 of `default.xex`.

## Places in the program (USA)

| What | Address |
|---|---|
| Frame function, milliseconds in 16.16 | 0x823AFE20 |
| World step, always 1/60 s | 0x82468148; simulation time: float at 0x82A153B8 |
| Direct3D's turn of a GPU wait | 0x825A5B20 |
| Mixer's drop of voices when its time is used up | 0x82601788 |
| Table of the script functions (name, native function) | 0x8235E8A8 |
| The game's driver for a player on, off (r3: player from 1) | 0x82367150, 0x823671E8 |
| Race start, lap, finish | 0x82365788, 0x823644B0, 0x82364630 |
| Player's car; one interface of an object | 0x82366FD8; 0x8231AF60 (object +4; vehicle: 0x820E5248, its speed in m/s at +112) |

## Problems found and fixes

| Symptom | Cause | Fix |
|---|---|---|
| Crash as a race begins; picture in two halves | side-by-side tiles: the copy address holds the tile's place already, the runtime added it again and wrote into the command list | copy to the address as it is |
| 13 pictures a second in races | a writer waited for the GPU inside the lock of the write watch | wait outside it: 30 |
| 32 to 40 pictures a second in races at 3x, 40 ms at the start with smoke | texture order worked out in the shader for each sample, memory pages copied and compared again, too much work per draw | shared runtime: 59.6 to 60, the smoke 26 ms ([platform page](../platforms/xbox360.md#38-ambient-occlusion-and-smoke)) |
| 7.4 to 9.4 GB of memory at 3x, long pictures | cached texture views kept dropped textures alive | 1.2 to 1.7 GB; pictures over 50 ms 143 to 22 |
| Stops of up to 2.6 s in a first race | draws waited one after another for shaders to be compiled | all pipelines are built at install from the disc; none in play |
| Pictures 12.5 and 20.8 ms in turn at 60 on a 120 Hz screen | shown when ready | each picture has its time (`host/picture_pace.h`) |
| Red edges on dark buildings before a bright sunset sky | the game's own glow: its limit cuts each color by itself, so an orange sky leaves only red (recorded frame, numbers checked) | none |
| One bright picture where the career's first scene turns into the race | the game's own: 82223BB8 adds the float at +372 of the effect state to the brightness, 1.0 for one picture (recorded frame by frame) | none |
| Another car for a moment when cars are changed quickly | the game's own: the car that finishes loading is shown until the next one comes; seen in another port too | none |
| Uneven movement at an even 60: pictures with 0, 2 and 1 world steps in turn | the world clock (0x823A2348) counts 1/4000 s, so 1/60 s is 67, 67, 66 ticks; when the rest it keeps (+28) lies near a full step, the steps jump between pictures | the rest is held at a half where the clock counts a picture's whole steps; measure with `X360_MOTION_LOG=1` and `tools/motion_report.py` |
| A car without its body after a quick start of Quick Play | the brief (0x8255C598) draws the car in 30 turns, one per picture (+92); accepting earlier starts with the menu's unfinished car | accepting takes the last turn first |
| Letters and pictures beside the menus outside 16:9 | parked outside the console's picture; all go through 0x824457B0 (return to 0x82445D48) | cut at the edge (`host/picture_edge.h`) |
| Short white line at the top right outside 16:9 | 0x82445198 draws a hundred white spare squares from 1.2 to 1.3 | no area for them in another shape |
| Turquoise band behind loading and saving notes | a two-tile scene with clears only never told its tile size; the depth's clear value was copied as colour | `gpu/edram.mm`, with a test |
| Leaves as dots at 1x, nearly white tyre smoke | the game's own look | none |
| Fades that stop short of the sides at 21:9 and 32:9 | the cover is a quad with the white 32x32 texture that ends at .995 of the height | `cover_to_edge`, edge from .99 |

## Testing without a person

The game's own driver (`NFSMW_AUTOPILOT=1`) finishes races, so a full race needs no replay. Two runs never match exactly, even at one frame rate: from
the same start two runs at 30 differ by up to 3.2 m/s, a run at 30 and one at 60 by 0.8 to 3.2. A difference inside that spread proves nothing:
compare step length and ranges. With a held throttle the clock's fix was equal to the bit over 1,196 steps.

It gets lost in the career's second race (drives against a wall), so it cannot play the story. For the sunset, hold the time of day instead:
`NFSMW_TIME_OF_DAY=1` in a quick race (0 to 1; the game's `Game.SetCurrentTimeOfDay`, the number at `*(0x82A2C4F8) + 8`).

## Speed on an M1 Pro

Full screen, 60 chosen, 16x filtering: races at 3x hold 59.6 to 60. In the last long run 93.8 % of the pictures were even (the uneven ones in the
first 8 to 10 s of the race), in the race after it all 2,999. With 4x anti-aliasing at 3x about 52 (57 on another evening): measured before averaged
surfaces were kept ([platform page](../platforms/xbox360.md#36-surfaces-with-2-or-4-samples)), not since. Memory: 1.2 GB at 3x, 2.5 GB at 4x, 2.3 GB
at 5x. 12,290 pipelines, 20 s with nothing else running.

On 2026-12-25 the port was compared with an older one built on SpeedBreaker, same Mac, car and circuit, one race each, both in a window at 3x: moved
pictures a second 58.8 against 40.5 without anti-aliasing, 50.4 against 37.6 with each one's own. That compares the two; it is not the rate in full
screen.

## Open

- **Three things may go wrong at 60, not checked:** the nitrous light trail (half as long and brighter), the world map's cursor (twice as fast), a
  timer of the leaderboards. They run once a picture; Carbon needed a fix for the first two ([engine
  page](../engines/nfs-blackbox.md#on-the-xbox-360)).
- One start of about 130 stayed black and silent, cause unknown; 127 more did not show it. The log now lists what each thread waits for when no
  picture came within 15 s.
