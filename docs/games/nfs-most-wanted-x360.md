# Need for Speed: Most Wanted (Xbox 360)

| | |
|---|---|
| Platform | Xbox 360, see [Xbox 360 notes](../platforms/xbox360.md) |
| Engine | EA Black Box: [nfs-blackbox](../engines/nfs-blackbox.md) |
| Region / edition | USA, title id 454107D9 |
| Built on | the kit's own Xbox 360 runtime (`shared/xbox360`, Metal). The first port on it |
| Public repo | none yet; it will be `nfs-most-wanted-xbox360-port` (decided 2026-12-25) |
| Developer, publisher, year | EA Canada (Black Box), Electronic Arts, 2005 |
| Status (2026-12-25) | installs from its DMG; menus, quick races to the finish, saves; not released |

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
| 13 pictures a second in races | a writer waited for the GPU inside the lock of the write watch | wait outside it |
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
| Leaves as dots at 1x, nearly white tyre smoke | the game's own look; the same in SpeedBreaker without its anti-aliasing | none |

## Testing without a person

The game's own driver (`NFSMW_AUTOPILOT=1`) finishes races, so a full race needs no replay. Two runs never match exactly, even at one frame
rate: compare step length and ranges, not bits.

It gets lost in the career's second race (drives against a wall), so it cannot play the story. For the sunset, hold the time of day instead:
`NFSMW_TIME_OF_DAY=1` in a quick race (0 to 1; the game's `Game.SetCurrentTimeOfDay`, the number at `*(0x82A2C4F8) + 8`).

## Against SpeedBreaker on the same Mac (2026-12-25)

M1 Pro, 120 Hz, 3x (4K), 16x anisotropic, 60 chosen, the same car and circuit, other work paused, one race of about 28 s each, both in a window (that compares them; it does not prove the rate in full screen). Every picture of the
window was recorded; one counts as moved when the road changed.

| | This port | SpeedBreaker |
|---|---|---|
| Moved pictures a second, anti-aliasing off | 58.8 | 40.5 |
| With each one's anti-aliasing (4 samples here; "On" there) | 50.4 | 37.6 |
| Gap of 14 to 19 ms, anti-aliasing off | 90 % | 12 % (79 % are 19 to 29 ms) |
| Press to changed pause menu, middle of 14 or 15 | 150 ms (with 4 samples) | 183 ms (anti-aliasing off) |

The press times hold the menu's own animation and the recorder's wait, so only their difference says something.
