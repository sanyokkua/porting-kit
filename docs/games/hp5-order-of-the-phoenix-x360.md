# Harry Potter and the Order of the Phoenix (Xbox 360)

| | |
|---|---|
| Platform | Xbox 360, see [Xbox 360 notes](../platforms/xbox360.md) |
| Engine | EA UK (eauk_* + rw::core): [ea-uk-x360-hp5-hp6](../engines/ea-uk-x360-hp5-hp6.md) |
| Region / edition | USA |
| Built on | the kit's own Xbox 360 runtime (`shared/xbox360`, Metal) since 0.2.0; [before that](#the-old-port) on SpeedBreaker |
| Public repo | github.com/sanyokkua/hp5-ootp-x360-port |
| Status, 2026-12-27 | from a new game to the Gryffindor common room, fights, lessons, saving and Continue; 60 at 3x; later chapters not played. 0.2.0 released |

## Disc and XEX facts

- Title `45410819`; `default.xex` SHA-256 `9c59b114...` (truncated), 7.7 MB, **basic** compression.
- Image 0x82000000, size 0xBA0000; `.text` 0x82110000-0x826EB9C4 (6 MB); entry 0x8258A060; 312 imports; no setjmp/longjmp.
- Files: `data.big`, `data2.big`, `data3.big` (BIGF: `.rpk`, `.sdt`; `en-us` only), `movies.big` + `movies2.big` (55 VP6), `music.big`. The game
  probes `data4/5.big`, `movies3.big` and a language-select `.rpk` that are not on the disc (harmless).
- PDB path `z:\phoenix\code\release_x360\game\built\x360\hp_unity_f.pdb`.
- 42,831 functions, 498 jump tables, no branch without a target. No list by hand is needed.
- The icon: the XEX2 resource list (optional header `0x000002FF`) gives the XDBF resource; namespace 2, id `0x8000` is the 64x64 title picture.

## Places in the program (USA)

| What | Address |
|---|---|
| Direct3D's presentation interval | 0x82594318 (device +13444) |
| Frame scheduler; picture step; world step (50 ms, 20 a second); clocks | 0x8236A1D0; 0x828E7460; 0x828E7468; 0x828E7470 |
| Vblanks for each picture; refresh | 0x827F40FC; 0x8278A318 |
| Present; `GetExitCodeThread` (needs no hook) | 0x824040D0; 0x8258AEB0 |
| Table of 26 blend states, 136 bytes each; the function that fills it | 0x829E2748; 0x823F8770 |
| Direct3D's own clear: vertex code (27 words), pixel code (9 words) | 0x8200D140; 0x8200D118 |
| Fight with the right stick; the stick | 0x82160B40; 0x82163248 |
| Chapter loader (name at +36, step at +608); it hands the name to | 0x822C28A0; 0x8240FDE0 |

## Picture and speed

- The scene has **one** sample, 1280 wide in memory: Anti-Aliasing did nothing until `gpu_options.scene_pitch = 1280` was set. The buffer is 1280x736,
  shown as 1280x720.
- 4 vertex and 211 pixel shaders, all in the program: 905 pairs, 33,908 pipelines. Flat pictures use the models' vertex shaders without a depth
  surface; they were missing at first, with 2 and 4 samples too.
- Share of pictures at 16.7 ms on an M1 Pro, courtyard, 48 s, 60 chosen: 2x 99.6 %, 3x 99.2 %, 4x 83 %. 3x with 4x anti-aliasing had 78 %, but a
  pipeline was still compiled during that run (229 ms).
- 3x with 4x anti-aliasing took 41 to 44 ms a picture until surfaces were averaged once, then 25 to 30 in a replay on a busy Mac
  ([how](../platforms/xbox360.md#36-surfaces-with-2-or-4-samples)). Graphics memory 1,247 MB.
- **Open for speed:** in Grimmauld Place nine shadow pictures of 256x256 are drawn in the middle of the scene and cut its pass into pieces: 17 passes,
  13 to 18 ms.

**The game's own looks, no faults** (none compared with a console): haze in the underpass ends in straight steps (flat sheets, the same at 1x); a
crouching figure has doubled outlines in a spell (the picture is copied over itself); Sirius is strongly green (same shaders as a normal coat, only
the first light's constant differs).

## Problems found and fixes

| Symptom | Cause | Fix |
|---|---|---|
| Progressive white, yellow, red overexposure (Little Whinging, Patronus lesson) | the scene (1 sample, pitch 1280) is cleared each frame through a layout with 4 samples and pitch 640 | carried between the layouts |
| A crash 106 s into a new game | a tail call to 0x825201C8, where no function was thought to start, was dropped | every start is found; a missing one stops the build |
| Main thread spins after the title | the exit code of a thread is read at KTHREAD+0x140 | filled by the runtime |
| Bright line at the top and left edge above 1x | Direct3D's half pixel | edge fix |
| Fight with the right stick never ends in a script | progress adds the way of the stick and loses a little all the time | move it from side to side every 0.1 s. A spell lesson wants down twice, then up twice |

## Testing without a person

- `HP5_TEST_CHAPTER=<name>` changes the chapter at the loader's first step. The name at 0x20 of a save is only shown in the menu; changing it there
  does nothing.
- 30 and 60 are found by the engine's fixed world step; fades take the same time at both.

## Open

- Later chapters (lessons, Dumbledore's Army, the Ministry) not played.
- No scene was seen that asks for vibration.

## The old port

Reference only. The first releases (0.1.x) ran on SpeedBreaker and Vulkan; their hooks, settings rows and speeds do not apply any more. Its vertex
"explosions" for one frame at 60 came from a write watch that opened a 16 KB page for a store to one 4 KB page: scanning a recording for one frame
that differs from both neighbours found them.
