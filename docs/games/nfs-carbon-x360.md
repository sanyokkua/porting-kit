# Need for Speed Carbon (Xbox 360)

| | |
|---|---|
| Platform | Xbox 360, see [Xbox 360 notes](../platforms/xbox360.md) |
| Engine | EA Black Box: [nfs-blackbox](../engines/nfs-blackbox.md) |
| Region / edition | USA, Collector's Edition. The standard edition has the same title id and another program |
| Built on | the kit's own Xbox 360 layer, Metal |
| Status | in work since 2026-12-24, not released |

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

- World steps are 1/60 s at both rates, so driving and drift points (0x8246A968, once a step) stay the same; canyon points (0x823DC248) go by the picture's time.
- Counted by pictures, so corrected by the port: the nitrous light trail (0x825AA5E0, a car's last three places), the World View cursor (0x822F3B08, 15 a
  picture) and the map's cursor (0x822E5CC0). The cursors were found by reading the code and are not measured in play.

## Settings (2026-12-25)

- Motion blur is one function (0x825070F0); bloom is one constant of the final picture (cfBloomScale, set at 0x82507B00); models are picked by the size that
  0x822CE870 gives.
- Wider pictures: the view's projection (0x822CED84), menus and gauges (0x8250ADC0), the mirror (0x825054C0), the shadows' area (0x824FCA68, 0x824FD910), the
  movies' shape (0x820103C0).
- No ambient occlusion: the kit's shading at the depth copy runs but changed nothing in a captured race picture; not followed further.
- Anti-aliasing: the race scene has one sample on the console; `scene_pitch` gives it more. Split screen draws both halves right (kit 1103874).
- Fifteen copies a picture made 3x slow (47 pictures a second on an M1 Pro); drawn copies bring 60.
- Pursuit tag is offered for Xbox Live only.
- Gauges parked outside 16:9 (a ring at the bottom, the crew portrait's frame): corners from 0x824F0418, called by 0x824F0908; edge at 1 / (0.69, 0.92).
- World steps: one per picture in 3,943 of 3,964; the port gives whole steps and clears the clock's rest (0x82C653B4), so Most Wanted's 0, 2, 1 pattern cannot arise.
