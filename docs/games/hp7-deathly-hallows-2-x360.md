# Harry Potter and the Deathly Hallows, Part 2 (Xbox 360)

| | |
|---|---|
| Platform | Xbox 360, see [Xbox 360 notes](../platforms/xbox360.md) |
| Engine | EA Bright Light, as Part 1 with a newer XDK: [ea-bright-light-hp7](../engines/ea-bright-light-hp7.md) |
| Region / edition | USA; the front end is `eng_gb` only |
| Built on | the kit's own Xbox 360 runtime (`shared/xbox360`, Metal) since 0.2.0; [before that](#the-old-port) on SpeedBreaker |
| Public repo | github.com/sanyokkua/hp7-dh-part2-x360-port |
| Status, 2026-12-27 | Gringotts played by hand, Hogsmeade and later levels seen in tests; 2x at 60 even, 3x at 60 with late pictures; 0.2.0 released |

## Disc and XEX facts

- Title `45410955`, media 0F058029, exe `Game_FINAL.exe`, **XDK 2.0.20500** (D3D device fields moved: present interval +13808 to +13872).
- `default.xex`: 7,479,296 bytes, SHA-256 `885309ad...3e247357` (truncated).
- 145 files, 5,473,867,610 bytes (143 installed), no Kinect data (code left in the exe).
- Movies: **WMV (wmv3, video only) through the XDK's XMV player**, which paces itself by its audio clock. Audio: Wwise; XMA only for title/story-text
  music; cutscene audio in `DH2_CS*.pck`. Movies open as `HD\<language>\<name>.wmv` first (not found), then `HD\<name>.wmv`.
- Cutscene skip in the game: **B, only for a movie this save has seen** (32-slot seen list at save+308).
- 17,281 functions, 131 jump tables; 6 of them have a `nop` before the jump. 21 of the 23 "inner entries" once listed by hand are exception handlers
  of scope tables, two are labels: no list is needed.
- Level files are read by the same code as Part 1's; Gringotts holds 240 passes, the character screen 454.
- The game's clock takes at most 100 ms for a picture (Part 1's does not).

## Places in the program (USA)

| What | Part 2 | Part 1 |
|---|---|---|
| Direct3D's presentation interval (device +13872) | 0x82382F20 | 0x82280BD0 |
| Interval packer: the hook for 60 | 0x823877E0 | 0x822853B0 |
| `SynchronizeToPresentationInterval`, swap | 0x82387C08, 0x82387C10 | 0x822857D8, 0x822857E0 |
| Game present | 0x8213DD48 | 0x820DBE88 |
| Clock update (step +72, ms +64) | 0x821CC870 | 0x821504A8 |
| Clock takes a time: the hook against rounding, only when called from 0x821CC91C | 0x821CC558 | not needed |
| Film picture (tells that a film plays) | 0x823C2BD8 | VP6 player |
| World projection; status display (from 0x822CD050); shadow coverage | 0x82188E08; 0x82152428; 0x82198660 | |
| The program's own shaders | 72 at 0x82609678 | 62 at 0x823C8950 |
| Direct3D's clear shaders | 0x8203DB30, 0x8203DB08 | 0x8202AEB0, 0x8202AE88 |
| Fatal halt; save loader (header 824 bytes) | 0x82365230; 0x821D7300 | 0x8226F758; 0x8215A1C0 |
| CRT `memset`, `memcpy` | 0x82541260, 0x82540D30 | 0x82355E40, 0x82355910 |
| List of films seen (32 slots at save+308); skip check | 0x8236F438; 0x822DE628 | |
| Loading thread that sleeps for ever on a missing file | 0x8236DFB4 | |

## Speed on an M1 Pro (Gringotts, 60 chosen)

| Setting | Pictures a second |
|---|---|
| 3x at first | 51.0 to 52.1, 19.4 ms |
| 3x with `large_copies_unread` and `shadow_pitch` 1040 (not timed apart) | 55.0 to 55.7, 18.0 ms |
| 3x, later shared runtime | 60.0, 16.7 ms, but 107 of 3,044 pictures late standing, 668 of 3,077 moving |
| 2x | 60, 0 of 3,181 late |

- So **2x is the default.** 3x has no room: any extra work costs a picture.
- At 3x, before the two savings of the second row: scene 4.6 ms (vertices) and 5.6 (pixels) in 8 passes, 21 colour copies 3.2, 10 depth pictures 2.6,
  full-screen 1.5 + 1.9, shadows 1.3 + 1.1, depth to memory 0.9. The stages overlap.
- The game draws its geometry five times: depth first, three shadow maps, then lit (Hogsmeade: about 1,700 draws, 4.8 million indices a picture).
- The first run at 2x had 22 stops of 60 to 100 ms; later runs none. Cause not known.
- 2,560 pipelines for the whole disc (10,206 for five level files before the states were narrowed).

## Problems found and fixes

| Symptom | Cause | Fix |
|---|---|---|
| The world runs 2.8 % slow at 57 pictures a second (1.4 % at 30, as on the console) | each picture's time is cut to whole milliseconds | at 60 the game adds half of what it adds for twice the time: 1.3 to 1.5 % |
| Aspect Ratio: wrong view, shadows end at the old edge | the angle goes from side to side; the shadows have a copy of the shape | three hooks; films and the main menu keep 16:9 |
| Skipping a film left its sound playing and the screen black | the end of the film file ends only the picture; the level waits for the scene's own time | the game's own B skip; the check "seen before" always says yes |
| The game ended at a message box or keyboard | the calls were stubs | answered |
| Endless loading screen after Hogsmeade | a level file missing in a partial test copy; no error is shown | whole copy |
| Pipelines compiled in play | draw states that the recipe lacked | [list](../platforms/xbox360.md#43-the-draw-states-the-part-no-shader-file-tells); `HAL9000` passes are drawn |

## Testing without a person

- The game's clock stands still during films, and loading shifts times: a scripted press came too late. Leave out pictures longer than a second.
- "Continue" in a script proves nothing without a picture of the menu.

## Open

- 3x without late pictures. Chapters after Hogsmeade played through.
- The settings menu does not pause the game (Part 1's does).
- Lamps: the same code as Part 1, without its option; no false glow was seen.
- A dotted bright edge on a sleeve at one sample (most likely plain aliasing), stripes on a coat once ([engine
  page](../engines/ea-bright-light-hp7.md#open-picture-faults)).
- No scene for vibration was checked on a real pad.

## The old port

Reference only. The first releases (0.1.x) ran on SpeedBreaker and Vulkan; their hooks, settings rows and speeds do not apply any more.
