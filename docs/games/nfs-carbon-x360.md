# Need for Speed Carbon (Xbox 360)

| | |
|---|---|
| Platform | Xbox 360, see [Xbox 360 notes](../platforms/xbox360.md) |
| Engine | EA Black Box: [nfs-blackbox](../engines/nfs-blackbox.md) |
| Region / edition | USA, Collector's Edition. The standard edition has the same title id and another program |
| Built on | the kit's own Xbox 360 layer, Metal |
| Public repo | github.com/sanyokkua/nfs-carbon-xbox360-port |
| Status, 2026-12-27 | all kinds of race, career start, split screen, saves; 0.1.0 released |

## Disc and program

- 78 files, 5,738,581,376 bytes; `default.xex` SHA-256 `922c7a1a2fc77405c43aac5159ad67fb0414c872084abc3335c68dbb4bec1815`, title id `0x454107EC`. Base
  0x82000000, entry 0x82944510; setjmp 0x8279CE90, longjmp 0x8279B1E0. 72,610 functions, 788 jump tables.
- Archives as in Most Wanted (`ZDIR.BIN`, `ZZDATA*.BIN`). The 24 effect files are of a 2006 compiler (A3D70141); one pass has no name.

## Engine places (USA Collector's Edition)

| What | Where |
|---|---|
| Frame function, r3 = ms in 16.16 | 0x82452D78 |
| Quantiser: 1/3600 s at 0x82C64F88, seconds at 0x82C7ABCC, rest at 0x82C64F90; also records and plays back | 0x824680C8 |
| World steps: adds SECONDS until 1/60 s, 1 to 8 a frame, rest at 0x82C653B4 (Most Wanted counts steps) | 0x82529BE0 |
| Direct3D's hang check; mixer's budget | 0x826E0088; 0x826CDBD0 |
| Script functions registered by name; ForceAIControl(0 = first player) | 0x823FACF8; 0x82408648 |
| Effects table: 22 entries of 204 bytes, name at +196 | 0x82B7470C |

## Differences that the layer must carry

- The sound library reads and writes the XMA registers itself (0x7FEA1800 at start).
- The scene is drawn in 7e3 float; the HUD draws on the same EDRAM as 16_16_16_16.
- The ring is set twice at start.

## 60 pictures a second (2026-12-25)

- World steps are 1/60 s at both rates, so driving and drift points (0x8246A968, once a step) stay the same; canyon points (0x823DC248) go by the
  picture's time.
- Counted by pictures, so corrected by the port: the nitrous light trail (0x825AA5E0, a car's last three places), the World View cursor (0x822F3B08,
  15 a picture) and the map's cursor (0x822E5CC0). The cursors were found by reading the code and are not measured in play.

## Settings (2026-12-25)

- Motion blur is one function (0x825070F0); bloom is one constant of the final picture (cfBloomScale, set at 0x82507B00); models are picked by the
  size that 0x822CE870 gives.
- Wider pictures: the view's projection (0x822CED84), menus and gauges (0x8250ADC0), the mirror (0x825054C0), the shadows' area (0x824FCA68,
  0x824FD910), the movies' shape (0x820103C0).
- No ambient occlusion: the kit's shading at the depth copy runs but changed nothing in a captured race picture; not followed further.
- Anti-aliasing: the race scene has one sample on the console; `scene_pitch` gives it more. Split screen draws both halves right. The row did nothing
  in races until the port named the scene's pitch.
- Fifteen copies a picture made 3x slow: 47 pictures a second on an M1 Pro, 11.7 ms in copies. Drawn copies take 2.6 ms and bring 60 ([platform
  page](../platforms/xbox360.md#35-copies-out-of-edram)).
- The game rounds its time in three places (milliseconds, 1/3600 s, seconds of the world), so steps get lost at 60: give whole steps and clear the
  rests.
- The talking crew member's picture is placed like the mirror but by another function (0x825056F0): without its own hook it stood 28 lines too high
  and 1.11 times too tall at 16:10.
- The menu's matrix is sent only when it changes: clear the "last sent" mark when the shape changes. Plain covers end just past 16:9: `cover_to_edge`.
- Blend modes are read from the program when it prepares (0x824FF728, 0x825054E8); 22,104 pipelines, none compiled in play.
- Pursuit tag is offered for Xbox Live only.
- Gauges parked outside 16:9 (a ring at the bottom, the crew portrait's frame): corners from 0x824F0418, called by 0x824F0908; edge at 1 / (0.69,
  0.92).
- World steps: one per picture in 3,943 of 3,964; the port gives whole steps and clears the clock's rest (0x82C653B4), so Most Wanted's 0, 2, 1
  pattern cannot arise.

## Speed on an M1 Pro

3x, full screen, 60: a race of 90 s had 99.4 % of its pictures at 16.7 ms, 45.8 ms from controller to screen. Over 18 minutes of play the rate was
57.5 to 60; from minute to minute 56 to 100 % of the pictures were even. Why the share moves so much: [even
pictures](../platforms/xbox360.md#5-even-pictures-and-even-movement).

## Testing without a person

- `CARBON_TEST_DRIVE` gives gas, brake and steering by world step, counted from the car's first movement. At 30 and 60 the cars are 0.02 to 0.10 m
  apart up to the first wall; two runs at 30 agree to the centimetre. With the game's own driver the paths differ.
- **The game's driver must come on after the start signal.** Set during the race's set-up it put the player's car under the road, and in 16 of 18
  starts of a drift race no road was drawn (car height 111.87 instead of 112.94). Without the switch the road was always there.

## The game's own looks (no fault)

- The back of the player's car is very bright in sprint races: the headlights of cars close behind.
- A dark strip before a drift race: a low wall in front of the camera, the same at 1x.
- Neither was compared with a console.

## Open

- At 32:9 the dim layer behind a question covers only the middle.
- The corrected map cursors are not measured in play.
