# Harry Potter and the Half-Blood Prince (Xbox 360)

| | |
|---|---|
| Platform | Xbox 360, see [Xbox 360 notes](../platforms/xbox360.md) |
| Engine | EA UK, same as Order of the Phoenix: [ea-uk-x360-hp5-hp6](../engines/ea-uk-x360-hp5-hp6.md) |
| Region / edition | USA |
| Built on | the kit's own Xbox 360 runtime (`shared/xbox360`, Metal) since 0.2.0; [before that](#the-old-port) on SpeedBreaker |
| Public repo | github.com/sanyokkua/hp6-hbp-x360-port |
| Status, 2026-12-27 | new game, saving, Continue, films, the flying lesson, the Burrow, duels and clubs at 60, also at 3x; 0.2.0 released |

## Disc and XEX facts

- `default.xex` SHA-256 `95adcb79...76acd11a` (truncated), 8,728,576 bytes, title **454107FA**, media 15BE2331, version 1, encrypted + basic
  compression.
- Image 0x82000000-0x82E40000, entry 0x823E9FC8; `.text` 0x821E0000-0x8276BC74; `.pdata` 0x821B1000-0x821D5B90.
- `saves/` on the disc: 135 chapter checkpoints, 14,056 bytes each. The installer copies them, so it must make folders.
- 44,661 functions, 377 tables, none without a bound. 0x823CF77C is a byte table without a compare: 12 real entries, more are read, all inside the
  function.
- XMA through the kernel's `XMA*` functions. The game never programs the display scaler for its 1280x736 buffer.

## Shaders and pipelines

- 461 pixel shaders with names in `shaders.rpk` (last entry of `data2.big`, RefPack; assets of type 7798, one container 102A1100 each): WORLD 241,
  BASE 78, SKIN 44, CLOTH 36, HAIR 36, FOLIAGE 12, and `shadertype_*` for bloom, depth of field, motion blur, fog, shadows. Vertex shaders (102A1101)
  are in the program from 0x820603A8, one table at 0x8278D878 (address and size).
- **The pixel shader's name leads to the vertex shader:** its feature letters are bits of the index (`games/hp6/shader_names.h` in the port; [engine
  page](../engines/ea-uk-x360-hp5-hp6.md)).
- **The rule grew with each kind of play:** first 476 pairs and 10,740 pipelines, now 921 pairs and 15,243, which cover 1,079 of 1,080 seen. Clubs,
  duels and a long session each found one more. A new adventure then compiled none.
- One pair is not explained: pixel shader 20e949fa94dd13ea with vertex shader fcecb3ee4854e09f, met once in the Clubs menu under the test switch.
- The scene has **2 samples**: Anti-Aliasing 4x does the same as 2x here. From 3x on, without it, the scene is drawn with 1.
- Preparing: 15,243 pipelines in 238 s beside other work; 12,764 in 17 min 44 s on a very busy Mac; 12,744 in 99 and 109 s on a loaded Mac with an
  empty shader cache, about 40 s with a warm one. Never measured on a quiet Mac.

## Places in the program (USA)

| What | Address |
|---|---|
| Frame scheduler; Direct3D's presentation interval | 0x82553EB0; 0x823AC3B8 (device +13596) |
| Vblanks for each picture; refresh; picture step; world step (40 ms, 25 a second); clocks | 0x8299C970; 0x8283596C; 0x82A92688; 0x82A92690; 0x82A92698 |
| The busy delay between steps | 0x82567AD8 |
| BeginTiling, EndTiling (tile count at device +12748, surface +12724); the game's "tiling is open" byte | 0x823BF2A0, 0x823BF940; 0x82A2005B |
| The 26 blend states are built by | 0x824BDF28 |
| Clubs (duels, flying, potions from the main menu): page; table of missions, 56 bytes each, top bit of word 8 = done; count | 0x8258A8F8; 0x827A4728; 0x82A86210. Missions 1080, 1140, 1100, 1120, 1179 or 1187, 1164 |
| Sound parser that reads empty blocks for ever | 0x82370C70 (the crash comes at 0x825644B0) |

- Tiles: two, 640 wide, 2 samples; selects 80000003 and 0000000C, draw masks A2 (left), A8 (right), AA. The scene's clear is one rectangle drawn as 4
  samples at pitch 320 over the same memory.
- Buttons, from the game's own hints: A use and choose, B back, X talk, Y wand, LT run and dodge left, RT dodge right, LB and RB previous and next,
  Back map.

## Problems found and fixes

| Symptom | Cause | Fix |
|---|---|---|
| Boot stops after 2 frames | the render thread released a semaphore and took it back itself; the main thread waited on it | a release goes to the threads that already wait, oldest first |
| Bus error at guest 0x24 in EndTiling | the engine skips BeginTiling while its "open" byte is set, but still calls EndTiling. 2 to 3 times around each film and load; why the byte stays set is not proven | an End with tiles and no surface is left out |
| 3D only in a slanted band | rectangle lists with the right angle at the second corner | runtime |
| Models blink or vanish, grey wedges over water | draws for the right tile only (mask A8) were skipped | runtime ([tiled scenes](../platforms/xbox360.md#71-tiled-scenes)) |
| A write to address 0 right after a film starts | the sound stream was zeros: a sparse test copy of the disc | whole copy |

**The game's own look:** a white book in one scene. The pixel shader adds four lights and doubles the sum, 1.6 to 1.7 times the paper. Not compared
with a console.

## Testing without a person

`X360_TEST_CLUBS=1` marks the six missions done (the game may save that: use an own player folder). `X360_TEST_CHAPTER=<name>` changes the chapter at
the loader's first step, only the place: from a save at the Burrow with `Hogwarts` the loading screen did not end within 100 s.

## Open

- Lessons, Quidditch matches, two-player duels and later chapters not played through.
- A grey rectangle of 4x2 pixels in one scene, cause not known. Harry has no motion blur in a scene where 0.1.2 had it; which is right on the console
  is not known.

## The old port

Reference only. The first releases (0.1.x) ran on SpeedBreaker and Vulkan; their hooks, settings rows and speeds do not apply any more.
