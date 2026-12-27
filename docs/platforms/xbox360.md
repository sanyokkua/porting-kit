# Xbox 360 (PowerPC Xenon + Xenos GPU): the kit's own runtime on Metal

All ten Xbox 360 ports run on `shared/xbox360`: the kit's own runtime (kernel, sound, input), its own Metal renderer, the shared overlay and
installer. This page is about that code, and about what the console does that a port must carry. The older ports built on SpeedBreaker and Vulkan are
gone from the list; what is still worth knowing from them is in [section 13](#13-the-old-stack-speedbreaker-vulkan).

Hardware in one paragraph: Xenon is a 3-core, 6-thread, big-endian PowerPC (VMX128 vector unit, 512 MB of shared RAM). The Xenos GPU has 10 MB of
EDRAM for render targets, a unified shader model with its own microcode, tiled rendering, and copies ("resolves") from EDRAM to memory. The kernel is
`xboxkrnl` plus the XAM system library; games are `default.xex` files (encrypted and compressed). Sound is XMA (a WMA-like codec) or middleware.

| You want to | Read |
|---|---|
| start a port | [1. Start here](#1-start-here-the-order-of-work) |
| know the parts | [2. How it works](#2-how-it-works) |
| get to 60 at a high scale | [3. Make it fast](#3-make-it-fast), [4. Everything compiled ahead](#4-everything-compiled-ahead), [5. Even pictures](#5-even-pictures-and-even-movement) |
| add settings rows | [6. Settings rows of the picture](#6-settings-rows-of-the-picture) |
| find a picture fault | [7. Picture faults and their causes](#7-picture-faults-and-their-causes) |
| fix the translation, a crash, a hang, the sound | [8. Recompiler](#8-recompiler), [10. Kernel, XAM and input](#10-kernel-xam-and-input), [11. Sound](#11-sound) |
| measure and test | [12. Tools and test switches](#12-tools-and-test-switches) |

Games: [table](../games/README.md). Engines: [EA Black Box](../engines/nfs-blackbox.md), [EA Bright Light](../engines/ea-bright-light-hp7.md), [EA
UK](../engines/ea-uk-x360-hp5-hp6.md), [Unreal Engine 3](../engines/unreal-3.md). General pages: [process](../process.md),
[testing](../testing-and-debugging.md), [pitfalls](../pitfalls.md), [performance](../performance.md), [settings overlay](../settings-overlay.md),
[installer](../release-and-installer.md), [macOS](../macos.md).

All times on this page: Apple M1 Pro, full screen, 120 Hz screen, unless it says otherwise. 3x means 3840x2160 for a 1280x720 game.

## 1. Start here: the order of work

1. **Disc.** `template/scripts/new_port.sh` makes the port's folder. `mac/copy_disc.py` copies the files out of the image; `--list` writes
   `games/<id>/files.json` (a hash of every file), which the installer checks. Test with a whole copy: a sparse or partial one gives faults that look
   like the port's (a missing head, an endless loading screen).
2. **Translate.** `tools/build.sh <id>` unpacks `default.xex`, finds functions and jump tables (`tools/recomp/analyse.py`), translates, compiles. No
   list of functions is written by hand; a game needs `games/<id>/recomp.toml` (the addresses of `setjmp` and `longjmp`, hooks inside functions) and
   sometimes `hints.json` (`not_code` for data inside `.text`). An unknown instruction stops the build ([section 8](#8-recompiler)).
3. **First run.** Every imported kernel function has a weak stand-in that logs its name once and answers 0, so the program links at any state and the
   log of the first run is the list of what is missing. If nothing appears for 15 s, the log says what each game thread waits for.
4. **Without preparing.** For a first look set `X360_NO_PREPARE=1`, or `X360_GPU_PREPARE_PART=1000` (every thousandth job only): the log then names
   every pipeline the game really draws with. One port's first start spent its whole minute on 20,072 pipelines and never reached the game.
5. **Picture.** Compare a captured frame drawn normally and tile by tile (`X360_GPU_TILES=1`), then at 1x, 2x and 3x ([section
   7](#7-picture-faults-and-their-causes)).
6. **Recipe.** Write `port_draw_recipe()`, until a run with an empty cache logs no `compiled during play` ([section 4](#4-everything-compiled-ahead)).
7. **Frame rate.** Find the function that turns time into world steps; prove 30 and 60 equal ([section 5](#5-even-pictures-and-even-movement)).
8. **Speed.** Follow [section 3](#3-make-it-fast) from its first step.
9. **Rows** ([section 6](#6-settings-rows-of-the-picture)), saves, installer, documents.

Look at the sibling ports before you search yourself: the same missing instruction, kernel call or hook has usually been solved in one of them.

Small traps of a new port:

- A value that a settings row sets belongs in `game.cpp`, not in `hooks.cpp`: the window test (`tests/host_test.py`) builds without the hooks and does
  not link otherwise. It happened in two ports.
- The template's default keys are a racing layout (W and S are triggers). An adventure game needs its own table: WASD walks.
- Set the port's `gpu_options` in `game.cpp` and check in the log or by timing that each one does something ([shadow maps](#34-large-shadow-maps)).
- When a shared fault is fixed in one port, look in its siblings the same day; when a port moves to a new base, take its list of fixed faults and
  check each again. Lamps shining through walls came back in exactly that way.

**Size of the job:** 23,013 functions (Kung Fu Panda) to 119,419 (Undercover). Translating takes seconds; see [compile time](#9-compile-time).

## 2. How it works

Static recompilation, not emulation: every PowerPC function becomes a C++ function on a 4 GB big-endian guest memory, compiled by Apple's clang on the
player's Mac from the player's disc.

| Part (`shared/xbox360/`) | What it does |
|---|---|
| `tools/recomp/` | unpacks the XEX, finds functions and tables, XenonRecomp translates |
| `engine/x360/cpu/` | guest memory, ordered accesses, the fault handler |
| `engine/x360/kernel/` | xboxkrnl and XAM: threads, waits, files, saves, time, network answers |
| `engine/x360/gpu/` | command processor, shader translation to Metal, EDRAM, textures, preparing ahead |
| `engine/x360/audio/` | XMA through FFmpeg, mixing, output |
| `engine/x360/host/` | window, pacing, settings rows, pad script, logs, taking over old saves |
| `mac/`, `installer/` | copying the disc, building, the installer's steps |
| `tests/` | one script per part, `gpu_play` (draws a captured frame again), `no_game_code.py` |

A port adds `games/<id>/`: addresses, hooks, settings, the shader recipe. A hook replaces a whole function, or sits inside one (`[[midasm_hook]]` in
`recomp.toml`; it acts only after a new translation, and `tools/build.sh` translates again by itself when that file changed).

**Memory.** Guest accesses are ordered by default (`X360_ORDERED=1`: loads acquire, stores release; the stack is plain), because the console does not
reorder loads and ARM does. Physical memory appears in three windows; the one at 0xE0000000 begins at physical 0x1000 and cannot be mapped with the
Mac's 16 KB pages, so the allocator never hands out such an address and the fault handler finishes an access there. Device registers (XMA) go through
the same handler. The write watch works in steps of 16 KB; its listener runs in a signal handler, so only atomics there.

**EDRAM as pictures.** Each layout of EDRAM (base, pitch, samples, format) is a Metal texture of its own. When a game looks at the same tiles through
another layout, `gpu/edram.mm` carries the content over: the samples of a multisampled surface lie like the pixels of one twice as high (4 samples:
also twice as wide). A copy to memory gives a picture on the GPU, and is written to the console's memory only when something reads it there.

**Tiled scenes.** A scene of 1280x720 with 4 samples does not fit into 10 MB, so the console draws it in tiles: three of 256 rows, or two side by
side. The runtime draws the whole scene once, in the first tile. The rules that follow from it are in [7.1](#71-tiled-scenes).

## 3. Make it fast

### 3.1 First find out what the limit is

Do this before you change anything: the first guess is often wrong.

1. **Is it the graphics chip or the processor?** Set Resolution Scale to 1x. If the rate goes up, the chip is the limit. If nothing changes, it is the
   processor. `X360_GPU_STATS=N` logs every N pictures where the time went: draws, submits, copies, bytes, waits, and GPU time for each kind of pass.
   Its line on the command thread says how long that thread waited for the game: a long wait means the game's own work is late.
2. **Chip: capture one frame and replay it.** `X360_GPU_CAPTURE=N` writes a frame; `tests/gpu_play <file> <folder> 240` draws it 240 times without the
   game and gives times per pass (`SCALE`, `AA`, `ANISO`, `AO`, `SCENE`, `SHADOW`, `UNREAD` set the options). It answers in seconds, the same scene
   every time. `EXACT=1` compares pictures instead of timing. Traps are in [12.2](#122-replaying-a-frame).
3. **Processor: profile the game's main thread, then its render thread,** for some seconds in the slow place (`sample`, or a library that samples from
   second X for Y; both slow the game, so read the shares, not the rate). Look at the runtime's share first, above all `_sigtramp`
   ([3.3](#33-accesses-that-trap)). ProStreet's slow seconds were first written down as "the game's own program is too slow"; the numbers were right,
   the reading was wrong: 44 % of the main thread stood in our signal handler.
4. **Count what the player sees, not the average.** `X360_PICTURE_LOG=1` gives the time of each picture on the screen, `X360_MOTION_LOG=1` with
   `tools/motion_report.py` the steps of the world in each picture. Part 2 of Deathly Hallows showed "60.0" at 3x while 107 of 3,044 pictures stayed
   too long standing still and 668 of 3,077 while moving; at 2x 0 of 3,181. Judge a scale by late pictures.
5. **Time in full screen,** started with `open`, the game in front, the screen unlocked, nothing else running, nobody at the Mac. A window lies in the
   port's favour: Undercover showed 59.6 in a window and about 55 with 45 % even pictures in full screen; Most Wanted 2,760 of 2,761 even against
   2,535 of 2,590.
6. **One change at a time, old and new in turn, at least 3 to 4 runs.** Two good runs in a row were luck more than once, and a merge of other
   ports' work hid a saving of 1 ms (Mirror's Edge: 28.56 before the merge, 29.18 after it, 28.17 with the change).

### 3.2 The steps, by what they gave

"Auto" is in the shared code for every port. "Port" is an option that `games/<id>/game.cpp` must set.

| Step | Where | Helped | Gave nothing |
|---|---|---|---|
| [Accesses that trap](#33-accesses-that-trap) | auto | ProStreet: 53 to 60 pictures a second, main thread 97 to 41 % busy. Undercover: 26 % of the main thread | Most Wanted at 60: no clear change |
| [Copies out of EDRAM](#35-copies-out-of-edram) | auto, one port option | Mirror's Edge 3x: 18.7 to 34. Carbon 3x: 47 to 60 | ProStreet (the processor was the limit); surfaces with 2 or 4 samples (their own step, below) |
| [A wait inside the write watch's lock](#39-work-of-the-processor) | auto | Most Wanted: 13 to 30 | |
| [Large shadow maps](#34-large-shadow-maps) | port | Undercover's first chase at 3x: 40-54 to 60 | ProStreet: no effect, removed |
| [Averaging 2 and 4 samples once](#36-surfaces-with-2-or-4-samples) | auto | Order of the Phoenix 3x with 4x: 41-44 to 25-30 ms; Undercover 4x 23.1 to 20.9 ms | scenes with one sample |
| [Fewer passes, fewer waits](#37-passes-and-waits-between-them) | auto | Kung Fu Panda 3x: 13.6 to 11.5 ms and 1.5 to 2 ms; Mirror's Edge 29.2 to 28.2 ms | games without vertex textures or half-size clears |
| [Cheaper ambient occlusion](#38-ambient-occlusion-and-smoke) | auto | Kung Fu Panda 3x: the effect 5.5 to 1.8 ms | rows not offered |
| [Plain textures and smoke](#38-ambient-occlusion-and-smoke) | auto | Most Wanted's race start 3x: 40 to 26 ms | |
| [Dropped pictures kept in memory](#39-work-of-the-processor) | auto | Most Wanted 3x: 7.4-9.4 GB to 1.2-1.7 GB, pictures over 50 ms 143 to 22 | |

What the finished ports reach (60 chosen, 16x filtering, first releases of December 2026):

| Game | Setting and scene | Pictures a second | GPU, ms a picture |
|---|---|---|---|
| Most Wanted | 3x, races | 59.6 to 60 | |
| Carbon | 3x, race of 90 s | 99.4 % of the pictures at 16.7 ms | |
| ProStreet | 3x / 3x + 2x AA / 4x / 5x, race of eight | 60 / 60 / 52.9 / 36.5 | 11.4 / 12.9 / 19.0 / 28.0 |
| Undercover | 3x / 3x + 2x AA, open city | 59.8 / 59.9 | 12.5 / 14.2 |
| Undercover, an earlier build | 3x + 4x AA / 5x | 57.0 / 32 | 17.3 / 32 |
| Kung Fu Panda | 3x, first level, 219 s | 60; 8 of 13,140 pictures over 20 ms, none over 33.3 | 12.6 (the build before) |
| Half-Blood Prince | 3x, Quidditch practice, 175 s | 60.0; 0.22 % of the pictures over 20 ms | 12.7 |
| Mirror's Edge | 1x / 2x / 3x, start of Subway, occlusion Strong | 60 / 60 / 51 | 9.0 / 11.2 / 18.3 |
| Order of the Phoenix | 3x / 3x + 4x AA / 4x, courtyard | 99.2 / 78 / 83 % of the pictures at 16.7 ms | |
| Deathly Hallows Part 1 | 2x / 3x, three places | 60 / 47 to 57 | under 16.7 / 17.5 to 21.3 |
| Deathly Hallows Part 2 | 2x / 3x, Gringotts | 60 / 60 with late pictures | 16.7 at 3x |

Steps that cost more than you expect: 3x instead of 2x about 6 ms and 16x filtering about 1 ms in Kung Fu Panda.

### 3.3 Accesses that trap

- **Seen:** slow seconds although the GPU has time left. In a profile `_sigtramp` stands high on a game thread.
- **Cause:** games copy 64-byte matrices with eight-byte loads and stores (`ld`, `std`) on four-byte borders. With ordered accesses, one that crosses
  16 bytes traps on Apple Silicon, and the signal handler finishes it at about a thousand times the cost.
- **Fix (auto):** eight bytes that are not aligned to eight go as two accesses of four (`cpu/x360_memory.h`, `tests/cpu_fault_test.cpp`). The console
  promises no single access there either. A port that takes this change must be built anew, and its prepared graphics are made again.
- **Gain:** ProStreet, the same 34 s of a race at 3x: mean 53.2 to 59.9, lowest 46.8 to 56.3; main thread 97 to 41 % busy; pictures with two world
  steps 15.9 to 0.1 %. Undercover: `_sigtramp` 1,972 to 55 samples in 10 s; the rate went from 55 to 59 together with the new pacing, the two were not
  timed apart.
- **Where:** all four EA Black Box games copy matrices so. Most Wanted already held 60 and showed no clear change; Carbon and Deathly Hallows were not
  timed.
- **Did not help:** faster copies and any other work on the renderer, as long as this was the limit.

### 3.4 Large shadow maps

- **Seen:** the GPU's time grows faster than the picture; `X360_GPU_STATS` shows big depth passes and depth copies. In Undercover three 1024x1024 maps
  were drawn 3072 wide at 3x, and copying them took about 6 of 20 ms.
- **Fix (port):** `gpu_options.shadow_pitch` names the maps' width **in EDRAM**; they are then drawn at most `most_shadow_scale` (2) times larger.
  Their edges are blurred anyway.
- **Gain:** Undercover's first chase at 3x 40-54 to 60 pictures a second, 12.5 ms. Deathly Hallows Part 2, together with `large_copies_unread` below:
  51.0-52.1 to 55.0-55.7, 19.4 to 18.0 ms. The pictures differ little: 52 to 70 dB in replayed frames.
- **Give the pitch, not the width of the texture:** a 1024 map has pitch 1040 in Undercover and both Deathly Hallows games. ProStreet named 1600 for
  its 1600x1600 map; nothing changed, the cause is not known, and the line was taken out. Check in the pass sizes that the option acts.

### 3.5 Copies out of EDRAM

On the console a copy is nearly free, so games copy often: Carbon 15 times a picture, Mirror's Edge 12 to 17 times (before each see-through thing that
reads what is behind it), Deathly Hallows 20 colour and 10 depth copies. Above 1x each one moves scale x scale as many pixels. In Carbon and Mirror's
Edge copies were more than half of the frame at 3x. **Look at the copies first.**

What the shared code does now, in the order it was found:

| Way | When it applies | Gain |
|---|---|---|
| **Share the texture.** A copy of a whole surface takes over the target's texture; the surface gets a new one only when it is drawn to again. A copy with an exponent too: the readers multiply | one sample, the same place in the picture, no 16-bit fixed point | 7 full-size copies a picture fewer in Mirror's Edge |
| **Draw the copy** with a render pass instead of a compute kernel | 8-bit pictures from 8-bit or float surfaces. Values of 10 and 16 bits would round another way | Carbon 3x: 15 copies 11.7 to 2.6 ms, races 47 to 60. Bit for bit the same at 1x, 2x, 3x, 5x |
| **A pass of its own, one thread for each host pixel,** where a kernel is needed | above 1x | five times faster at 3x than a thread that writes 9 pixels. Alone, 1280x720 of 16-bit floats: 2x 0.48 to 0.24 ms, 3x 3.25 to 0.63, 4x 5.8 to 1.4, 5x 9.4 to 2.3 |
| **The scale as a compile-time value** of the kernel, so its loops have a known length | copies that average into the console's memory | Mirror's Edge 3x: 5.2 to 3.3 ms a picture |
| **Write to the console's memory late:** when something reads that range or the work is sent; never when a later copy covers it whole | always | with the first row and the cheaper clears of [3.7](#37-passes-and-waits-between-them): 39.2 to 30.6 ms (Mirror's Edge, 3x, a replay without occlusion) |
| **Draw the old picture at the start of the next pass** instead of copying and loading it | a surface that was shared and is drawn to again | 31.4 to 26.7 ms (same) |
| **Fill a partly copied picture** from memory, do not rebuild it | a shadow map of which the game fills only a part | 26.7 to 24.7 ms, and sharp shadows |
| **Never write full-size pictures to memory:** `gpu_options.large_copies_unread` (port) | from 640x360 on, when the program never reads them there | 27.7 to 25.4 ms (Mirror's Edge, 3x) |
| **Leave out a repeated depth copy** when nothing was drawn or written since | depth only: ambient occlusion draws into colour without leaving a mark | not measured (Deathly Hallows copies depth five times a frame) |

The pass of its own and the known loops brought Mirror's Edge at 3x from 18.7 to 34 pictures a second (copies had been 31 of 51 ms); with everything
on this page the finished port reaches 51. In Undercover the same two gave 36 to 42.3 at 3x with 4x anti-aliasing and 29 to 31.8 at 5x; 3x alone
stayed at 60.

**Where it gave nothing:**

- ProStreet: the same time before and after. Its limit was the processor ([3.3](#33-accesses-that-trap)).
- Most Wanted at 3x with 4x anti-aliasing: 52 before, 52 after. Drawing and sharing need one sample; see [3.6](#36-surfaces-with-2-or-4-samples).
- Deathly Hallows Part 2: no clear difference (50.4-51.3 against 49.8-53.2).

**Before you set `large_copies_unread`:** replay captured frames with `UNREAD=1` and without (they must be equal to the bit), search the program for
readers, then play. A review names one risk that was not seen: a later draw at 1x that reads such a picture from memory would see old pixels.

**Do not do again:** counting a target whose content was overwritten through another layout as "cleared", to save the load. It blackened frames of
Mirror's Edge. What lies under another layout must be carried over. Test each new rule of the renderer on captured frames of other games too.

### 3.6 Surfaces with 2 or 4 samples

- **Seen:** anti-aliasing costs far more than its pixels. Order of the Phoenix at 3x with 4x: 41 to 44 ms a picture, 20 to 27 ms of it in four copies
  of the scene.
- **Cause:** each copy, and each strip of a tiled scene, read all samples again in a kernel, and the fast ways of 3.5 work only with one sample.
- **Fix (auto):** Metal averages the surface once in its tiles into a flat picture, which is kept until something is drawn to the surface; the fast
  ways then go on from it. It serves rows over the whole width with all their samples, 8-bit and float.
- **Gain:** Order of the Phoenix 41-44 to 25-30 ms (replay on a busy Mac). Undercover, whose scene is copied in three strips: the first form served
  only whole surfaces and gave nothing; with strips 2x went from 18.7 to 18.1 ms and 4x from 23.1 to 20.9; the final build holds 59.9 at 2x (14.2 ms).
  About 0.01 to 0.07 % of the colour values differ, nearly all by 1.
- Between two builds Undercover's 4x also went from 42 to 57 pictures a second; which change did it is not known.
- **Check for your game** that the fast way is really taken: count the copies by kind in `X360_GPU_STATS`.
- Look at the memory too: Order of the Phoenix uses 1,247 MB of graphics memory at 3x with 4x.

### 3.7 Passes and waits between them

A pass at 3x that only loads and stores a large target costs about as much as a small effect. List the passes of one frame and ask for each why it is
there.

- **Clears through a half-size layout (auto).** Direct3D clears a large 1x target as one of half the pitch with 4 samples. Carried over, that was 13
  extra passes a picture in Kung Fu Panda, 1.5 to 2 ms at 3x. Such a clear is now drawn into the large target (`clears_larger`). Known limits: edges
  may lie half a sample elsewhere (0.4 % of the pixels of one Mirror's Edge frame, not seen by eye), and a clear may be cut when the target grows
  later: look here first if the bottom of a picture is wrong.
- **A target that is too high (auto).** A 1280 wide target opened by a clear without a height became 3840x3840 at 3x. It now gets the scene's height.
  Found by reading the pass sizes in the statistics. With the clears above, a depth picture made at the copy itself, and the cheaper occlusion: 20.6
  to 13.9 ms in Kung Fu Panda (that build also held one rule that was taken out later).
- **Vertices that wait for pixels (auto).** Once any vertex shader had read a texture, every later pass waited with its vertices for all pixel work
  before it, for the rest of the session. Now only passes wait whose vertices read what earlier work wrote. Kung Fu Panda 13.6 to 11.5 ms. The log
  line `vertex shaders read what the GPU wrote: those passes wait for it` tells whether your game is concerned.
- **A depth carried to another layout** opens its pass together with the colour drawn next (auto). Mirror's Edge: 4 to 7 passes fewer a frame, 29.2 to
  28.2 ms; 1.7 ms had been expected.
- **A depth-only pass takes along the colour that follows** (auto): the runtime guesses it from the place in the frame and drops a guess that fails
  more than one time in three. Not measured alone. These steps add kinds of pipelines (a depth-only shader beside a colour target), so a narrow recipe
  must allow them.
- **Small targets in the middle of the scene (open).** In one room of Order of the Phoenix nine shadow pictures of 256x256 are drawn during the scene.
  Each ends the scene's pass: 17 passes, 13 to 18 ms at 3x with 4x. Drawing them before the scene is an idea, not tried; all nine lie at one address.
- **Not worth it:** joining small passes. The nine lens-flare pairs of Deathly Hallows Part 1 (55 to 37 passes) gave at most 0.3 ms.

### 3.8 Ambient occlusion and smoke

- **Ambient occlusion (auto, where a port offers it).** It cost 5.5 ms at 3x in Kung Fu Panda's garden (another note: 3.7): 44 reads of the full-size
  depth for each pixel. Now it works on a small picture of the distances, one cell for `max(2, scale)` pixels, with 12 samples on a spiral and four
  gathers to smooth. 1.8 ms; the picture changes by 0.15 of 255 in the mean.
- **Smoke, and any layered see-through things (auto).** Each sample decoded the texture's component order, sign and exponent in the shader, and layers
  of smoke multiply that. Component order is now a Metal texture view, and draws whose textures need none of it get a short shader
  (`XE_PLAIN_TEXTURES`). Most Wanted's race start with smoke at 3x: 40 to 26 ms. A console's texture handling imitated in the pixel shader is the
  first suspect when smoke slows a game.

### 3.9 Work of the processor

- **Never wait for the GPU while holding a lock that page faults need (auto).** One waiting writer stopped every thread that wrote to watched memory:
  Most Wanted 13 to 30.
- **Memory that the game writes often is copied, not read in place (auto, `settled()`).** A page counts as at rest only after it rested for a while;
  the watch pauses double up to 1,024 frames. A draw from a copy no longer counts as a read. With the texture views and the work per draw: Most
  Wanted's races at 3x 32-40 to 59.6-60.
- **Work per draw (auto):** tiles are marked once for draws in a row, only used vertex streams compared, sampler handles kept: a third less for each
  draw. It matters from thousands of draws a frame.
- **Dropped pictures stayed alive in cached texture views (auto).** Memory at 3x 7.4-9.4 GB, failed GPU work at 4x and many long pictures; 1.2 to 1.7
  GB after. Any Metal port that keeps texture views must drop them with their texture.
- **When the game's own code is the limit, stop.** Mirror's Edge in the office at 2x: 56 pictures a second, 49 in the worst seconds, the GPU at 12.7
  ms, its render thread 99 to 100 % busy, 94 % of that in translated code. Lower scales do not help. Untried: XenonRecomp's options that keep
  registers in local variables (`*_as_local`), all off in the kit. In the hot functions they leave out 13 to 31 % of the instructions; no build was
  ever timed.
- **Busy waits.** Consoles spin, a Mac should sleep. In Direct3D's turn of a GPU wait the Black Box ports spin 20 us, then sleep 50 us. EA UK's main
  thread spins between steps and was left alone. Neither was measured; expect less heat, not more pictures.
- **Not limits, though they looked so:** a render thread that spins on two flags (Undercover 0x8274AC20) is waiting, not working.

### 3.10 Where time still goes at 3x

For whoever goes on: these are open.

- **Deathly Hallows Part 1,** wedding, 21.6 ms: scene 13.7 in 8 passes, 20 colour copies 3.0, full-screen passes 2.6, shadow maps 1.7, depth copies
  1.65, showing the picture 0.4. To ask: why those copies are not shared, and what breaks the scene 8 times.
- **Part 2,** Gringotts, before the shadow maps were capped and the big copies left out: scene passes 4.6 (vertices) and 5.6 (pixels), 21 colour
  copies 3.2, 10 depth pictures 2.6, full-screen 1.5 + 1.9, shadows 1.3 + 1.1. The stages overlap, so the sum is more than the frame.
- **Mirror's Edge:** no single large pass among about 40. A replay of a frame gives 25 to 29 ms at 3x where the finished game measured 18.3; the
  difference is not explained, so do not compare replay times with play times.

## 4. Everything compiled ahead

A port compiles no shader and no pipeline while the game is played. Without this, a first race had stops of up to 2.6 s, and a first level of Kung Fu
Panda waited 1 to 1.5 s for each of about 50 shader pairs and looked like a hang.

### 4.1 How it works (`engine/x360/gpu/prepare.h`)

- **From the player's disc.** The port's `port_draw_recipe()` (`games/<id>/shaders.cpp`) reads the game's own effect files, pairs the vertex and pixel
  shaders as the effects' passes do, and takes the vertex layouts from the program. No shader and no recorded list is in a repository or DMG.
- **At install.** `<program> --prepare <game folder> <folder>` translates and compiles everything into Metal binary archives; the installer moves them
  into the player folder (`cache/gpu/prepared`) after the app is in place. It needs no Xcode: Metal's run-time compiler is part of macOS.
- **Stale is noticed.** The archives carry the program's build id, the macOS build, the GPU's name and every archive's size. When one differs, the
  game prepares again before its menu, with a progress bar. They are written beside the old ones and renamed into place; a lock keeps installer and
  game apart.
- **What is still missing** is compiled when it is drawn (the draw waits, so nothing wrong is shown), logged as `compiled during play`, counted at
  quit, and made before the menu at the next start.
- **Direct3D changes vertex shaders** at run time: it fills the vertex fetches in from the layout, sorts them, joins neighbours into mini fetches, and
  cuts exports the pixel shader does not read. `disc_shaders.cpp` does the first ahead, and at run time leads a changed shader back to the disc's own,
  so both give the same pipeline. The stride comes with the stream, not with the shader. The sorting stops where a jump lands, not at the end of a
  block. Which exports are cut or get another place is written in the containers (what both shaders know by usage and index): `linked()` does it for a
  pair that is not from one effect pass.
- **Shaders the game compiles itself** (Scaleform holds its shaders as source text) are in no file. A hook where the game makes them hands them to
  `gpu::prepare_now()`; they are compiled behind the game, seconds after its start and before its menu.
- **Other first-use costs** go before play as well: the XMA decoder's tables, the overlay's font and pipeline, the renderer's own kernels.

Rules for leading a changed shader back (each one missed pipelines once): an element that the layout lacks becomes a fetch of zeros; of several
fetches that overwrite the index all but the first become mini fetches; the last 8 bytes, which no instruction uses, hold anything, so zero them
before comparing; only exports to the pixel shader are cut, never the position; of two originals that fit equally, take the first (refusing the tie
made a full-screen effect compile in play).

**Do not do again:** a list of pipelines recorded from play sessions. It could hold only what a recorded run had drawn, and it was game data in the
port.

### 4.2 Finding the pairs

| Where the game says it | Example |
|---|---|
| effect files with passes | Black Box ([engine page](../engines/nfs-blackbox.md)), Kung Fu Panda (483 effects in one archive) |
| material and mesh maps in packages | [Unreal Engine 3](../engines/unreal-3.md) |
| a table in the program | [EA UK](../engines/ea-uk-x360-hp5-hp6.md), [Bright Light](../engines/ea-bright-light-hp7.md) (level files and a table) |
| the letters of a shader's name | Half-Blood Prince: a feature letter is a bit of the vertex shader's index |

**Containers** of the 2006 to 2008 compilers differ. `102A0Exx`: the shader's header at word 5, table at +44. `102A11xx` (June 2008): word 6, table at
+40, 64-byte literals may come before the code, up to 32 vertex inputs, and bit 0x20 of the first word means a second, depth-only shader in the same
container. Effect files of 2006 begin `A3D70141` and have one word more for each technique; a pass may have no name (FFFFFFFF). `disc_shaders.cpp`
reads all of them. Count what you read: Undercover's effect table was first read 4 bytes early and lost 363 of 477 passes without a word.

### 4.3 The draw states: the part no shader file tells

Blend mode, alpha test, write mask, sample count and target format are set by the game's code. Making every combination works for a small game (Most
Wanted: 12,290 pipelines in 20 s on a quiet Mac). For Mirror's Edge it would have been 90,753. **Read the states where the game keeps them, and say by kind of
shader which occur** (`DrawStates`, `DrawPass` in `prepare.h`).

- **Blend modes in the program's code.** Look for Direct3D's blend setters (`rlwimi r4,8,19,23`) and read the constants at their callers when
  preparing. Carbon does this; a list copied from Most Wanted could not be used. EA UK builds a table of 26 states at its start: a long function that
  stores 07060706 again and again. Undercover names them in the effects and keeps their values in its attribute database.
- **Narrowing, before and after:** Deathly Hallows Part 1 11,952 to 3,693 (six level files), Part 2 10,206 (five files)
  to 5,868 (six), Mirror's Edge 90,753 to about
  28,600. `gpu_options.only_chosen_samples` makes only the samples of the chosen Anti-Aliasing; another choice then prepares again at the next start.
- **Open form.** A vertex shader that reads its layout from a table at draw time serves every layout: 637 functions for all of Mirror's Edge. A draw
  takes it when its own layout was not prepared.

**States that every recipe forgot at first.** Check each before you trust yours:

| Forgotten | Seen in |
|---|---|
| passes without a depth surface: films, whole pictures | Order of the Phoenix |
| flat pictures drawn with the models' vertex shaders and the plainest pixel shader | Order of the Phoenix |
| **Direct3D's own clear.** Its two shaders lie raw in the program, in no container: 27 and 9 words (not 24 and 6: an empty instruction at the end counts), drawn as a rectangle list, with 1 and 4 samples whatever the Anti-Aliasing row says. Search for `30052003 00001200 c4000000`; of two places the right one has `00393a88` in its first fetch | every port |
| 2 and 4 samples for the blended flat pictures, not only for models | Order of the Phoenix |
| alpha alone (mask 4), and all four channels (mask F) in later levels | Order of the Phoenix, Half-Blood Prince |
| passes without a pixel shader: depth, shapes of lights | Deathly Hallows |
| single points without a pixel shader: a flare asks whether its lamp is seen (`points`) | Deathly Hallows |
| blended passes with the alpha test; one shader with and without alpha | Deathly Hallows |
| the float scene (7e3 or 16 bits: `float_scene`), two 16-bit floats for shadow maps (format 4) | Carbon, Half-Blood Prince |
| the second target of smoke, which keeps the blending of the draw before | Undercover |
| the depth pass of skinned meshes, and marking shadows inside the scene's pass | Mirror's Edge |
| pictures cut by planes in a mirror (`clip_planes`) | games with a mirror or reflections |
| passes left out because their name looks like a developer's view: `...QualityShaderName`, `HAL9000`. They are drawn | Mirror's Edge, Deathly Hallows Part 2 |

A few stay open for good: a pixel shader that reads a value no vertex shader writes has no pair (`linked()` gives none) and is compiled when it comes.

### 4.4 Proving it

- Play each kind of scene: duels, mini games, clubs, films, an adventure in a later level. Each new kind found one missing state in Half-Blood Prince;
  there the recipe went from 476 pairs to 921 (15,243 pipelines, 1,079 of 1,080 seen).
- **"0 compiled" can be false.** Delete `gpu_pipelines.bin` first (it already lists what an earlier run found); look that `X360_NO_PREPARE` is not set
  by a script (three long test runs of one port said nothing for that reason) and that the log prints how many were prepared; test the installed DMG,
  not the developer's build, whose cache knew more (5 to 7 were compiled in the first 25 s there). The counter may also miss work queued before a
  draw.
- **Check a recipe offline** against the `gpu_pipelines.bin` of any run: seconds instead of up to 20 minutes of preparing. Two ports wrote a small
  tool for it; it is not in the kit yet.

### 4.5 The time it takes

- **Pipelines of the finished ports:** Most Wanted 12,290 (20 s); Undercover 9,198; ProStreet 20,140; Carbon 22,104; Kung Fu Panda 22,670 (173 s beside other
  work); Mirror's Edge 29,780; Order of the Phoenix 33,908; Half-Blood Prince 15,243; Deathly Hallows Part 1 4,590 (206 s on a busy Mac), Part 2 2,560.
- **It is macOS's shader compiler that takes the time,** so load and its own cache decide. Mirror's Edge: 172 s on a quiet Mac, 1,857 s by the clock
  on a very busy one after an update of macOS. Half-Blood Prince: 15,243 in 238 s beside other work, 12,764 in 17 min 44 s on a very busy Mac. The bar
  can stand still for 40 s and more; that is not a hang. Always say load and cache with such a number.
- **What made it shorter:** eight shaders in one Metal source (32 give no more); Metal language 3.0 (0.06 s for each library, the newest version 0.6
  s); vertex functions compiled once and shared; the pipelines of one pixel shader kept together.
- **Archives of at most 200 pipelines** (`archive_pipelines`). Metal opens one in time that grows with about the square of its size: 2,800 take 7 s,
  200 take 0.03 s. Mirror's Edge's set opened in 87 s, now in 0.63 s. Opening them in parallel alone was not enough.
- **Metal leaves a working folder of 2 MB for every archive** and never deletes it (macOS 27.2): one Mac had 30 GB. `gpu/archive_folder.h` finds each
  by a function with a name used once, and removes it. An app's folders lie under its bundle name: the first fix worked in a bare program and not in
  the app, so test it as an app.
- **A covered window.** macOS slows a program whose window nobody sees (App Nap): preparing took 32 s instead of 8 to 11. The host opts out.
- The renderer takes its own kernels from the prepared library of the same build; `X360_GPU_ANY_PROGRAM` (keep a set after a rebuild) keeps the
  program's own, because another build's may lack one.

## 5. Even pictures and even movement

Two different things. Pictures can come every 16.7 ms while the world jumps, and the other way round. Measure both ([12.1](#121-logs)).

### 5.1 When a picture reaches the screen

- The window is woken when the GPU has **finished** a picture. Woken when it was handed over, it showed the one before: 12 ms late in Carbon at 3x.
  The change took the delay from controller to screen from 57-66 to 45-47 ms.
- Each picture has a planned time (`host/picture_pace.h`), the one before plus how long it stands. A screen takes a picture at its next possible time:
  every 8.3 ms, or every 4.2 ms when its rate is free (both seen on one Mac). A plan close to such a time falls to either side: 8 ms, then 25 ms; or
  12.5 and 20.8 in turn.
- So the plan runs even, and moves by a quarter of a refresh when at least three of 60 pictures slipped. If that is worse, it goes back and rests. A
  late picture at 30 costs no whole picture; a plan never goes ahead of a waiting picture; a changed screen mode is followed.
- **Do not steer by the last time on the glass:** with a free rate the screen follows the plan, and the two chase each other.

**Open: how far ahead to plan.** The kit plans 4 ms ahead (`MARGIN`). Two measurements say that this is often too little:

| Measured | Result |
|---|---|
| ProStreet, time ahead | 4 ms: about every second picture late. 7 ms: one in a hundred |
| logs of five games, whole runs: room from hand-over to the slot | 5 to 8 ms fall into the 12.5 / 20.8 rhythm by chance; from 8.5 ms 0 to 5.7 %, mostly under 1 % |
| Undercover, a test build, 4 and 8.5 ms in turn, one session of two runs | even pictures 68.3 to 93.8 % (undisturbed 34.3 and 99.9 to 99.6 and 99.7); with 8.5 ms of room or more 0 to 0.1 % of about 7,300 pictures in the rhythm; delay +0.4 ms in the middle, +7.2 ms for the slowest 5 %, and it stayed about 8 ms longer after a loading screen |

The code still has 4 ms. Against 8.5 ms speaks the longer delay after a loading screen. The 7 ms did not hold in long runs: together with the display
link (table below) 96.8 against 95.8 % even, with about 10 ms more delay; alone they were never compared. So this is not a proven improvement: measure
both, several runs each, before changing it. Load of the GPU is not the cause: runs with 2x anti-aliasing were more even than without. The same build
gives 50 to 100 % even pictures from run to run, by chance of the room it got.

**Tried and taken out:**

| Way | Even | Delay, middle | Why not |
|---|---|---|---|
| present at the planned time (kept) | 100, 92.7, 100 % | 43 to 44 ms | |
| `presentDrawable:afterMinimumDuration:` | 100 % | 56.7 ms | 12 ms more delay |
| without any planned time | 4.9 % | 40.4 ms | 12.5 and 20.9 in turn |
| through the window system ("composited") | 81.2 % | 43.2 ms | |
| each picture twice on 120 Hz | 99.8 to 100 % | 41 to 47 ms | one late picture holds back those after it; 1 picture lost in a test with stops |
| plan tied to a display link that asks for 120 Hz | 96.8 % against 95.8 % (four runs of 110 s each) | 95 % within 58-61 against 48-52 ms | no gain, less steady |
| a plan in the middle of half a refresh | 80.6 % | | on a free rate this is itself a slot |

One race of 90 s each, full screen, unless noted. A simulation had promised much for the display link; the screen did not agree.

### 5.2 Whole steps of the world

A console's program measures the time of each frame and turns it into steps. On a Mac each frame is measured a little early or late, so single
pictures get 0 or 2 steps although each stands equally long.

| Kind of clock | Games | What the port does |
|---|---|---|
| ticks of 1/4000 s, a step is 67, 67, 66 of them, the rest is kept | Most Wanted | holds the rest at a half, only where the clock counts this frame's whole steps. A third of the pictures had stood still, a third had jumped, for minutes: now 2 of 2,243 |
| rounded seconds added up until 1/60 s | Carbon, ProStreet, Undercover | gives whole steps at the top, and clears the rest or holds it at a half: 16 of 2,958 pictures without a step to 0 of 2,979 (ProStreet) |
| the measured time itself | Mirror's Edge, Kung Fu Panda | rounds to whole sixtieths and carries the difference: steps off by more than 5 % from 13 % to 0 of 8,220 pictures (Kung Fu Panda) |
| the measured time cut to whole milliseconds | Deathly Hallows Part 2 | at 60 adds half of what the game adds for twice the time; without it the world ran 2.8 % slow at 57 a second (1.4 % at 30, as the console) |

Rules that came out of the mistakes:

- Give each frame the **usual number of steps** and pay the difference to the counted vblanks slowly. Handing each frame its raw count, or snapping
  only close to a whole one, still jumps.
- **Start at the chosen rate,** also after a change of the row. An average that began at 1 gave three single steps at 30.
- **After a stall give one frame of four steps and drop the rest,** as the games do. Paying it off made the world run at double speed for 0.17 s.
- **At 60 the world must never run ahead of the clock:** always wait for the vblank.
- Leave alone what is not play: films, slow motion, recorded and played back times, frames that the game wants at a fixed length (Undercover's 1/15
  s).
- Carry the rest across a long frame. A smoothed step made a saw-tooth at rates 1 to 10 % off 60 in Kung Fu Panda's first version; a test on the clock
  of a recorded run found it.
- **Things counted by pictures** go wrong at 60: a light trail drawn through the last three places is half as long, a map cursor is twice as fast.
  List what runs once a picture and read each.
- **Films need the film's pace twice:** the game's present interval and the window's (`picture_vblanks`) from one flag, and the first picture of a
  film too.
- **Check the game's clock against real time** at 30 and at 60, over some minutes. In Part 2 nothing on the screen gave the slow world away.

A game that draws on its own thread hands pictures over a frame or two late: call `motion_log.frame()` at the end of the world's part, or the log
pairs the wrong ones (Undercover: 1.5 % without a step reported, really 0).

## 6. Settings rows of the picture

- **Without work in a port:** Picture Look, Brightness, Contrast, Gamma, Saturation, Warmth, Sharpening, Resolution Scale to 5x, Anisotropic
  Filtering.
- **With one look at the game first:** Anti-Aliasing ([6.1](#61-anti-aliasing-count-the-samples-of-your-scene)).
- **With hooks,** by flag in `host_rows`: `ROW_ASPECT`, `ROW_BLOOM`, `ROW_MOTION_BLUR`, `ROW_DETAIL_DISTANCE`, `ROW_OCCLUSION`. Set a flag only when
  its hook is proven.
- **HDR** needs a scene with more than 8 bits a colour. Most Wanted's and Undercover's scenes hold 8: no row.
- Shared help texts must be true for every game: no roads and cars, no "the console's 4x" where the scene has 1 or 2 samples. A port overrides a text
  in its `game.cpp`.
- **Proof of a row:** capture one frame and draw it with and without ([12.2](#122-replaying-a-frame)). Two runs of a race never show the same picture.
  Without a frame: change the row over one standing car or in a frozen scene and compare; the noise between two pictures was 0.1 to 0.9 of 255.
- **A row that also draws something else.** Leaving out ProStreet's blur function left out the player's car; Kung Fu Panda's "motion blur" was rays of
  the sun, and they are part of the glow's pass, so Bloom Off takes them away as well. Look at what a pass draws before you switch it off or name it.

### 6.1 Anti-Aliasing: count the samples of your scene

The renderer never gives a surface more samples than the console's own (`samples_for()` in `gpu/edram.mm`):

| Resolution Scale | Row at Original | Row at 2x or 4x |
|---|---|---|
| 1x | the console's samples | the same |
| 2x | 2, when the scene has more than one | at most the console's: 4 only for a scene of 4 |
| 3x and more | 1 | at most the console's: 2 for a scene of 2, 4 for one of 4 |

So look into the pass statistics or a captured frame for the samples of the **scene**, not of menus and mirrors:

- **1 sample** (Order of the Phoenix, Deathly Hallows Part 1, Kung Fu Panda, Carbon's races): the row does **nothing** until the port names the
  scene's width in EDRAM: `gpu_options.scene_pitch` (1280; Part 1: 1200). Then the scene gets the row's samples at every scale. Prepare the pipelines
  with 2 and 4 samples, and write your own help text ("the console has none").
- **2 samples** (Half-Blood Prince, Mirror's Edge): 4x does the same as 2x. Offer Original and 2x only. Below 3x the row changes nothing.
- **4 samples** (Most Wanted, ProStreet, Undercover): the row works from 2x on, without work.

With more samples than the console's, full-screen quads need the same edge fix as at a higher scale, or the first column and row keep old samples (a
glowing band in Kung Fu Panda; the shared code does it).

### 6.2 Aspect ratio

The game keeps drawing 16:9. Hooks multiply the projection and the matrix of menus and gauges by `host_picture_shape()`, and the host stretches the
picture to its shape. Go through this list:

1. **The world's projection.** Find out which angle the function takes. Bright Light's goes from side to side; a hook that took it for the vertical
   one was wrong. Do not widen the one number the renderer keeps for 16:9 before reading who uses it: there it would have cut top and bottom. Only
   players' views, not shadows and reflections.
2. **Shadow coverage** often has a second copy of the shape: else shadows end at the old edge.
3. **Mirror, sun glow, signs above cars, other small pictures.** They are placed by a common corner helper: hook that, or look for every caller.
   Carbon's talking crew member is placed like the mirror but by another function, and stood 28 lines too high and 1.11 times too tall at 16:10.
4. **Menus and gauges.** Their matrix is often sent only when its address changes. Clear the "last sent" address when the shape changes, **also on the
   way back to 16:9**. Where one matrix also serves fades and backgrounds, scale the single quads (Undercover's renderer list 10).
5. **Parked things.** Menus become smaller than the picture, so what a game parks just outside 16:9 comes into view: rings, letters, "MISSING STRING",
   spare white squares. `cut_at_edge` in `host/picture_edge.h` cuts a quad at the old edge: call it in a hook behind the function that makes the four
   corners, with the game's own scales. What reaches from edge to edge in one direction stays whole, as black bars that hide the rest (Carbon's race
   map).
6. **Covers.** Fades, grounds of dialogs and loading pictures end at the old edge or just short of it. `cover_to_edge` extends them. Recognise a plain
   one by the game's white 32x32 texture (places 1/64 to 63/64). They do not reach exactly to 1: ends at .995 and .989 were seen, so use a loose
   limit, .98 to .99, and never cut a cover.
7. **A ground that is one quad larger than the screen** (ProStreet's maps) is drawn on past the edge with the sampler set to mirrored; a clamped
   texture smears.
8. **Films and flat menus** keep 16:9: set `host_settings.own_shape` while they fill the picture, for a menu's film until the world is drawn again. Or
   scale the film's corners, where they are set in code.
9. **Change the row in the middle of a level.** Cameras and menus may keep a copy of the number made when they were created (Kung Fu Panda): renew
   them.
10. Look at 16:10, 21:9 and 32:9, in split screen too, in menus, dialogs, films, maps, the pause menu and the end of a race.

### 6.3 Ambient occlusion

- It fits only a game that draws smoke and glass **after** the place where the shading goes in; else things behind smoke get dark. No row in the four
  Black Box games: smoke is in the scene too early, or nothing changed.
- Two places: before the first copy of a multisampled scene, or, for a scene with one sample, where the game copies its depth
  (`gpu_scene_view.at_depth_copy`).
- The port tells how far away depth 0 and depth 1 are (`at_zero`, `at_one`). **Prove which one is near on a dumped depth picture:** many games reverse
  depth, and Kung Fu Panda's first version had the two swapped.
- A scene drawn in two halves, narrower than the view, was refused once (fixed): look that the row changes pixels.

## 7. Picture faults and their causes

Fixed in the shared code unless the third column says "port". Tests: `tests/gpu_metal_test.mm`, `tests/gpu_unit_test.cpp`.

| What is seen | Cause | Fix |
|---|---|---|
| A race crashes, or the picture is in two halves | the copy address of a tile already contains its place, in x and y, and it was added again | [tiled scenes](#71-tiled-scenes) |
| Cyan or black bands, cyan puddles, white patches below row 256 | a tiled scene begins with a clear whose scissor is wide open | [tiled scenes](#71-tiled-scenes) |
| Lower half of a split screen black | its view lies below the first tile, where Direct3D sets an empty scissor | such a view gets its own area |
| Models blink or miss, sky through the scene, lamps missing on one side | draws whose bin mask names only a later tile | they run with the first tile |
| Turquoise band behind loading notes | a tiled scene with only clears never told its tile size; the depth's clear value was copied as colour | tiles kept apart |
| The scene grows brighter each frame, or a clear reaches only part | Direct3D clears by drawing, through a layout with 4 samples and half the pitch | [EDRAM layouts](#72-edram-layouts) |
| First level far too bright, depth black (Kung Fu Panda) | what was drawn through the 4x layout was not carried to the 1x one | carried ("not carried over" in the log is the sign) |
| Clouds, glass, glows and sky drawn through walls | a stencil-only or depth-only clear through a 4x view brought back the old other half | a view writes back only what it wrote; a borrowed depth stays borrowed |
| Glows of lamps shine through people and walls | the game reads a visibility count too early | [occlusion queries](#73-occlusion-queries-read-too-early) |
| Holes in arms and faces, changing with the pose, at every scale | the game puts the console's first sample on the pixel centre with a quarter-pixel shift; Metal's samples lie elsewhere | port: `gpu_options.first_sample_centred`. Compare viewports: 639.75 against 640 |
| Bright line at the left and top edge above 1x or with more samples | Direct3D's half pixel: column 0 and row 0 stay unwritten | edge fix |
| Shadows of people blocky from 2x on | the game copies only a part of the picture, and the whole was rebuilt from 1x memory | the sharp part stays, the rest is filled. Sign: "textures by GPU" above 0 a frame |
| Exposure drifts, or a scene is too dark after a while | copies of 16-bit fixed targets held finer values than the console, so the adaptation came to rest elsewhere | copies hold steps of 32 / 32767. More exact than the console can be a fault |
| Those copies far too dark and signed | scaled by 1/32 | values kept; the copy's number type says signed or not |
| Scene far too dark, sky in coloured bands | a float texture marked "signed" went through the conversion for 8 bits | float textures are read as they are |
| Negative colours from blending in a 7e3 scene | the console's format holds 0 to 31.875, alpha 0 to 1 | outputs clamped |
| Things in a mirror that should be cut away | user clip planes | done in the vertex shader |
| Leaves and smoke edges as a grid of dots above 1x | alpha to mask, four offsets over 2x2 pixels | the console's own look; Anti-Aliasing removes it |
| Spot lights slide with the camera | the pixel's own position and face (`param_gen`) were not given to the shader | written into the register that `SQ_CONTEXT_MISC` names |
| Textures too sharp or too soft in some draws | a `tfetch` instruction carries filters of its own that replace the constant's | merged |
| Whole kinds of objects missing | a fetch opcode parsed and not done (`getWeights`, 19; 3D textures' small sizes) | done; grep the translator for outputs that nobody uses |
| A slanted band, a triangle of old frames | rectangle lists come in both corner orders | the right angle is opposite the longest edge |
| Black bars at the sides, picture too narrow | the front buffer is smaller than the display mode; the console's scaler stretches it (1152x720 to 1280x720) | shown at the scaler's output shape |
| One-frame spikes of geometry | vertex data that a copy on the GPU, or the game, was still writing | read in place, after the writer |
| Vertices shimmer between passes, "equal depth" fails | fast math; two shaders for one vertex | `MTLMathModeSafe`, `preserveInvariance`; 0 times anything is +0 |
| A draw fails that writes depth without a depth surface | Metal does not allow it | a second variant of the shader |
| Dark tones darker than the game's table says | the console reports an HDTV, so Direct3D bends the ramp. It is right | none ([below](#74-is-it-the-port-or-the-game)) |
| Strips beside menus, films stretched, shadows end early | another picture shape | port: [aspect ratio](#62-aspect-ratio) |

### 7.1 Tiled scenes

Two layouts occur: three tiles of 256 rows, or two side by side. The runtime draws the scene once, over its whole size, while the console's first tile
is on. Test both at 1x, 2x and 3x, and compare with `X360_GPU_TILES=1`.

- The copy address of each tile already contains its place. Adding it again wrote 80 KB past the picture, into the command list.
- The tile's size is learned from the scissors. A scissor taller than EDRAM holds is no tile. Before the tile's own draws, a clear with such a scissor
  covers the picture size that is known.
- Another surface (`RB_SURFACE_INFO`) is another scene. An open clear in a later scene of the same surface must not enlarge it: reflections became
  2560x2560.
- When the size is not known yet at the clear that opens a scene, the last scene's is used; else the clear takes in what another surface left below
  the first tile.
- State, copies and waits with a bin mask stay per tile; draws whose mask names any tile run with the first.
- The first attempt, drawing the open clear over everything and widening the tile with every scissor, was wrong.

ProStreet's menu frame went from 21.5 to 73.3 dB against tile by tile with these rules.

### 7.2 EDRAM layouts

Games overlap targets in EDRAM and expect one clear, or one drawing, to serve both. The runtime keeps each layout as its own picture and carries
content when another layout looks at it.

- Direct3D clears a 1x surface as a 4x one of half the pitch, sometimes only the stencil, sometimes only the depth. A depth-only rectangle is still a
  clear when the alpha test is on.
- A view that borrowed its depth keeps the loan when only a colour picture behind it is drawn.
- "Content lost" is never "cleared" ([3.5](#35-copies-out-of-edram)).
- Clears into the large target ([3.7](#37-passes-and-waits-between-them)) are the first suspect when only the bottom or an edge is wrong.

### 7.3 Occlusion queries read too early

- **Seen:** flares and glows of lamps through walls and people, only at 60, or at a high scale; in one game a star on a wall even at 1x and 30.
- **Cause:** the game asks how many samples of a point passed, reads the answer a fixed number of frames later and ignores "not ready". Direct3D gives
  a pending count (still the marker 0xFFFFFEED) as 1 = visible. A Mac's GPU can be more than two pictures behind.
- **Fix:** answer at once with the last count of the same address; the real one replaces it. The first use of an address stays pending. Part 1 of
  Deathly Hallows sets `gpu_options.last_counts_first`; that option is in this port's copy of the runtime only, not yet in the shared code. It cost
  nothing (52 against 50 pictures a second at the lifts, 3x).
- **Proof:** the same places in the old and new build, **and** lamps in the open that must still glow (1,554 of 3,130 questions said "seen"). Part 2
  has the same code path and does not set it: no false glow was seen there.
- Lights that vanish instead need real counts: Unreal 3 decides what to draw by them.

### 7.4 Is it the port or the game?

Many reported faults were the game's own look. Before searching the renderer:

- **Replay the frame at 1x and step through its draws** (`X360_GPU_SKIP=A-B`). Straight steps in a haze that are there at 1x are the game's flat
  sheets.
- **Read the constants** (`X360_GPU_CONSTANTS=<hash>`). A white book in Half-Blood Prince is four lights added and doubled: 1.6 to 1.7 times the
  paper. A green character in Order of the Phoenix uses the same two shaders as the others, only its first light is green.
- **Take a dense series of pictures** (every 0.3 s). White shapes before a race and a dark empty panel were the game's wipes and opening menus.
- **Darker than a video of the original?** Compare unlit flat pages first, tone by tone, and look for a brightness option in the game. The gamma ramp
  is right as it is: `VdGetCurrentDisplayGamma` answers type 2 (HDTV) and Direct3D bends the ramp for a TV. In Undercover the original film shows 20
  as 13, the port 15; answering type 1 would give 30. It was proposed from arithmetic and withdrawn after the comparison (that the video comes from a
  console is not proven). `X360_GAMMA_LOG` and `X360_DISPLAY_SRGB` help. A piecewise linear ramp (`DC_LUT_PWL_DATA`) is not implemented; the log says
  so if a game sets one.
- **Is the fault only in a replay?** Then it may be missing memory, see [12.2](#122-replaying-a-frame).

Open faults of one engine are on its page: fine stripes on coats in [Bright Light](../engines/ea-bright-light-hp7.md#open-picture-faults).

## 8. Recompiler

`tools/recomp/analyse.py` finds every function, entry and jump table and writes XenonRecomp's config; the translator guesses nothing. The vendored
XenonRecomp holds all fixes below. The numbers in brackets are those of the old patch series, which some game pages still name.

**Compile flags matter** (`mac/game.mk`): `-fwrapv` (the console's integers wrap), `-ffp-contract=off` (`a*b+c` fused gives other bits),
`-fno-strict-aliasing`.

- **Unknown instructions stop the build** (`translate.log`). A new compiler generation shows up here: VS2010 code brought `bdzf`, `addc`, `addme`,
  `subfze`, update loads and stores and `lvehx` (0017); XDK 20500 `ldux`, `stbux`, `stdux`, `vpkshss128`, `vpkswus128`, `vpkuhus128` (0021); others
  `vcmpgtuw`, `vpkuwus`, `vslo`, `vpkuwus128`, `vrfip`, `frsqrte` (the exact value), `dcbst` (does nothing) and `blrl` (C++ exception frames: read LR
  as the target before the return address goes into it). Write a test for each: from machine code to C++ to an answer from an independent model
  (`tests/recompiler_test.sh`). Mind the reversed vector layout.
- **The disassembler can match the wrong processor's instruction:** a PowerPC 405 multiply (`mullhwu.`) before Xenon's `vsldoi128`. Skip the 405
  forms.
- **`bdzlr` and `bdnzlr` do not end a function** (0019). The test is `(BO & 0x14) != 0x14`. The CRT's `memset` was cut after its first `bdzlr` and
  left 1 or 2 bytes unset; games crashed minutes later in a heap. It was a real bug in every game of that time. Prove such a CRT function alone: 9,632
  cases of length and alignment ran right after the fix.
- **A branch to an address where no function starts** must be an error, never a silent `return` (0014). 27 to 69 such places were found in released
  builds; most were bogus starts out of exception data.
- **Counted branches out of the function are tail calls** (0018).
- **Eight data bytes stand before each C++ function with exception handling** (handler and data). Decoded as code they give bogus starts and "case
  jumps outside its function" by the hundred (0011).
- **Data inside `.text`** (after the import stubs, or at its end): `not_code` in `hints.json`.
- **Kernel variables are not functions.** 13 of Most Wanted's 366 imports are variables; the runtime gives them memory of their own.
- **`setjmp` and `longjmp`** go into `recomp.toml`. CRT functions are byte-equal between games: match them with addresses masked.
- **Structured exceptions have no runtime:** code reached only from `.rdata` scope tables never runs, and `RtlUnwind` ends the program with a message.
  The ten games run without it.

**Jump tables.** `analyse.py` handles: the address built in halves with the shift between (VS2010); `nop`s in between (a `nop` is `ori r0,r0,0` and
must not count as a write of r0: 57 tables became 62); byte and halfword tables; bounds by compare or by mask. A compare bounds a table **only if it
tests the index**: the nearest one may be about another register (ProStreet: 1 entry instead of 64). It also looks past such compares and past a jump
(Undercover: 1 target became 15). A byte table without any compare may get more targets than it has, all inside the function: harmless.

To compare with an older tool's lists, compare sets: a table's distinct targets, and entries that are exception scope tables (from, to, filter,
target) are not functions.

**Unpacking.** The block table of a basic-compressed XEX can be shorter than the image size in the header; the rest is zeros that must be there
(0013). With 216,802 bytes missing Mirror's Edge hung after its first picture.

**Hooks.** A hook inside a function exists only after a new translation: look for its name in `gen/*.cpp`. The game's `recomp.toml` is appended after
the found functions, because it may end in tables.

**Decoding by hand:** llvm-mc skips words it cannot decode, and every later address shifts by 4: print them as `.long`.

## 9. Compile time

| Program | Generated C++ | Time on an M1 Pro |
|---|---|---|
| EA UK engine (Order of the Phoenix) | 151 MB, 176 files | about 50 s with 8 jobs at -O3 (the old stack; today `-O2`, one job for each fast core) |
| Black Box (Most Wanted), DMG to app, 7 GB disc copied, without the graphics | | 81 s with 8 jobs |
| the largest (Undercover) | about 260 MB | whole installation 7 to 8 minutes, graphics included |

A whole installation took 3 to 12 minutes in the first releases, more on a busy Mac. Translating itself takes 4 to 7 s. Apple's clang from the Command
Line Tools is enough for all ten games. When you plan a new game, measure the largest program first.

## 10. Kernel, XAM and input

What games expect, and what went wrong when it was missing. All of it is in `engine/x360/kernel/`.

**Threads and waits**
- **A signalled semaphore or auto-reset event goes to the threads already waiting, oldest first.** If the releasing thread can take its own release
  back, the main thread waits for ever (Half-Blood Prince stopped after 2 pictures). A release above a semaphore's limit adds nothing.
- **Wake only the threads that wait on the changed object.** One condition variable for all cost one game 48 % of its main thread's samples and 8
  pictures a second (52 to 60 at 1x).
- **Games read the thread object themselves:** its end and exit code must be in guest memory (`GetExitCodeThread`), and the processor at PCR+0x10C
  must follow `KeSetAffinityThread`, or job threads all index entry 0 and crash.
- **Quitting:** while the kernel stops, leave the stacks and blocks of ended threads alone. A worker still read a pointer on the cleared stack of a
  thread that had waited for it: a crash in 1 of 23 quits. The program ends with `_exit`, so nothing need be freed.
- **Two threads that the console keeps on one processor run in parallel on a Mac.** Races that never happened there: Unreal's file reader makes its
  lock on its own new thread, Kung Fu Panda reads "running" before "queued". To prove one, put a pause into the gap: a rare crash comes in seconds.
- `NtSuspendThread` and `NtResumeThread` give the previous count; a listener for notifications can be waited on; `KeInitializeDpc` and
  `KeInsertQueueDpc` carry Direct3D's command lists: one thread runs them in order, on the target processor.
- The process type (`KeSetCurrentProcessType`, kits of 2011) is a value of each thread, changed for a moment around a call.
- `InterlockedPushEntrySList` and its family: first, depth and pushes change as one 64-bit word; games also push inline.

**Memory and devices**
- `MmMapIoSpace` gives the physical window: Direct3D and XAudio map each 64-byte XMA context with it. A stand-in that answers 0 leaves a null address.
- `MmQueryStatistics`: games size their last heap from it.
- **The GPU's ring may be set twice at the same address** (Carbon): each setting starts the reader anew.

**Answers that decide something**

| Call | Answer |
|---|---|
| `XGetGameRegion` | 0xFF for a USA disc. 0x03FF ("all") made one title choose British text |
| `ExGetXConfigSetting` | the country is one byte; the secured AV region is its own category |
| `XamUserGetSigninState` | signed in for player 0 only |
| `XamUserCreateAchievementEnumerator` | an empty list that exists; "failed" ends some games at boot |
| `XGetAVPack` | 8 (HDMI) |
| `XexGetModuleHandle` | finds `default.xex` only; a game that asks for xam or the kernel looks for newer functions |
| `VdSetDisplayModeOverride` | 0 |
| `NtQueryInformationFile`, class 27 | invalid parameter |
| `XamContent*` with an overlapped | complete it and return 997 (pending); any other answer was "Load Failed" for every save |
| dialogs and the on-screen keyboard | a default answer, completed. As stubs they ended the game at its first save |

**Network.** `NetDll_WSACreateEvent` and the waits must be real kernel events even offline. A game's network thread waits on them from the start and
otherwise runs in circles on one core.

**Faults and crash reports.** The fault handler serves normal work too (device registers, split accesses). When one thread reports a crash, others
must go on being served until the report is written; else the report is cut, and macOS names a wrong thread. If a report has no "crash:" line of ours,
look for `on_fault` in the other threads.

**The menu pauses the game** when the port sends the console's own message: `void overlay_host_pause(int paused) { kernel_notify(9, paused); }` (9 is
XN_SYS_UI). The shared default does nothing. Deathly Hallows Part 1 does this and its clock stood still for more than 30 s with the menu open; Part 2,
Mirror's Edge and Undercover do not do it yet.

**Files.** A stream of zeros or a missing file rarely gives an error: the sound parser of EA UK reads blocks of size 0 until the allocator is full,
Bright Light's loader sleeps for ever. The installer checks a hash of every file; in tests log failed opens (`X360_FILES=1`) and use whole copies.

**Saves of an earlier version** are taken over by `host/import_old.cpp`; its rules are in the [installer page](../release-and-installer.md).

## 11. Sound

- **XMA has two ways in.** Some games call the XMA functions of the kernel (Half-Blood Prince), others program the device's registers themselves:
  Carbon, ProStreet, Undercover, Deathly Hallows Part 1, Kung Fu Panda. ProStreet ended after 0.9 s without them. The registers: 0x7FEA1800 address of
  the contexts, 0x7FEA1940 start, 0x7FEA1A40 lock, 0x7FEA1A80 clear.
- A register is read inside the fault handler, so nothing may lock there: the pool of contexts exists from the start, and only whole registers of 4
  bytes are taken. A read position that the game moved starts the frame again. The pool takes 20 KB of physical memory and moves later addresses.
- **The centre speaker goes into stereo at full level** (`audio/output.cpp`). Speech is often in the centre only. With the usual 0.71 it was 2.7
  dB too quiet: 4.9 dB under the music, where a recording of a console's stereo output has 2.2; now 1.9. Mirror's Edge was reported as having no
  dialogue at all. This is for the Xbox 360 only; the original Xbox mixes otherwise.
- **The queue to the device.** The game makes 256 samples every 5.33 ms by its own clock, the device takes pieces by another. Frames are made a little
  faster or slower to hold the queue, skipped when far over; a stop longer than 20 ms is forgotten; sound is used up also without a device, because
  the game waits for its mixer; opening a Bluetooth device can take seconds, so it has a thread of its own.
- **EA's mixer** drops voices when its thread was held up, and an engine then stays silent until the next gear: hook the drop (addresses on the game
  pages). It also polls for input without giving any; after repeated polls the ring is reported full (`break_dry_wait`, a precaution, not seen in
  play).
- **FMOD** can read a mono sound without its buffer and clear the whole sound memory ([Kung Fu Panda](../games/kung-fu-panda-x360.md)).
- **Thousands of gaps mean a busy Mac:** 2,185 gaps in 1,317 s under load, 1 in two minutes when quiet; 21,055 against 1 in another port. Repeat on a
  quiet Mac before you look for a fault.
- `X360_AUDIO_SPEAKERS` records the six speakers as the game mixed them: with it a missing voice was found in minutes, after two causes guessed from
  the code had been wrong.

## 12. Tools and test switches

All switches are environment variables of the development build and of the app. A wrong name is ignored without a word: check in the log that a switch
or a row acts.

### 12.1 Logs

| Switch | What it gives |
|---|---|
| `X360_GPU_STATS=N` | every N pictures: draws, submits, copies, bytes, waits, sizes of passes, GPU time by kind |
| `X360_PICTURE_LOG=1` | each picture's way: pad read, made, handed over, GPU done, planned, shown |
| `X360_MOTION_LOG=1` | the world's steps and movement in each picture; `tools/motion_report.py` sums it up. Works without a visible window |
| `X360_AUDIO_LOG=1`, `X360_AUDIO_COPY=<file>`, `X360_AUDIO_SPEAKERS=<file>` | loudest value a second; what the speakers get; the six channels before the mix |
| `X360_PAD_LOG=1` | each scripted press as the game reads it |
| `X360_KTRACE=1`, `X360_FILES=1` | kernel calls; files opened |
| `X360_GAMMA_LOG=1`, `X360_DISPLAY_SRGB=1` | the game's ramp; another display type, for comparisons |
| always on | pictures longer than 60 ms; `compiled during play`; after 15 s without a first picture, what each thread waits for |
| `kill -USR1 <pid>` | what every guest thread waits for, with its guest return addresses: a hang without a debugger |

### 12.2 Replaying a frame

| Switch | What it does |
|---|---|
| `X360_GPU_CAPTURE=N[/step]`, `X360_DUMP_DIR=<folder>` | writes a frame with the memory it read. A file named `CAPTURE` in the folder captures the next picture |
| `tests/gpu_play <file.gpu> <out> [repeats]` | draws it again: `SCALE`, `AA`, `SCENE=<pitch>`, `SHADOW=<pitch>`, `FIRST=1`, `UNREAD=1`, `ANISO`, `AO` with `VIEW=<at 0>,<at 1>,<tan x>,<tan y>[,<reach>]`, `DEPTH_COPY=1`, `EXACT=1` |
| `X360_GPU_TRACE=N` or `N-M`, `X360_GPU_SKIP=A-B`, `X360_GPU_CONSTANTS=<hash>` | numbers the draws; leaves some out; logs a shader's constants |
| `X360_GPU_DUMP=N`, `X360_GPU_DUMP_TARGETS=N` | pictures of the screen; every target of a frame. The first wrong target names the pass |
| `X360_GPU_TILES=1` | every tile as the console draws it |

Traps of a replay:

- **`AO` without `VIEW` shades nothing.** Check that the thing under test changed pixels.
- **A capture holds only the memory that the program read.** One made by a faulty build cannot prove the fix of missing draws: capture again.
- **Earlier frames are missing.** Exposure needs about 12 repeats to settle; a shadow map made earlier is rebuilt from 1x memory, so its edges have
  steps that the running game never shows.
- `gpu_test.sh` stops at the first failing test and then does not link `gpu_play` again: the old player draws.
- Captures hold game data: never publish one.

### 12.3 Driving the game

| Switch | What it does |
|---|---|
| `X360_PAD="3:START 5-9/0.5:A 12~40:RT"` | press at 3 s; every 0.5 s from 5 to 9; hold from 12 to 40. `2.<control>` is the second pad, `RSUP`, `RSLEFT`... the right stick. Its clock stands while the program is stopped |
| `X360_COMMAND_LINE` | words for the game's own command line |
| `X360_NO_PREPARE`, `X360_GPU_PREPARE_PART=N`, `X360_GPU_COLD`, `X360_GPU_ANY_PROGRAM` | no preparing; a part; as on a Mac that knows no shader; keep the set after a rebuild. **Take them out of run scripts before you measure** |
| `X360_ON_TOP`, `X360_NO_DIALOG`, `X360_LOG_STDERR` | keeps the window in sight; no message boxes; log to the terminal |

- **The game's own driver** plays whole races or levels ([how](../testing-and-debugging.md#races-without-a-person)); developer variables end missions,
  saves name the level ([Bright Light](../engines/ea-bright-light-hp7.md)). Switch it on only after the start signal: set during the race's set-up it
  put Carbon's car under the road, and in 16 of 18 starts no road was drawn.
- **A fault found with a test switch on** is first repeated with all of them off.
- **Dumps make hitches** of 67 to 150 ms each: no timing and no sound conclusions from such a run. They can also hide a fault of timing.
- **The player folder of a test keeps its `settings.ini`:** a run "with the defaults" may not be one.
- `a~b` holds, `a-b/step` repeats: three "faults" were a held START.

### 12.4 Typical render sizes

Many games render below 1280x720 or with odd heights and let the display scaler stretch the picture:

| Game | Drawn | Samples |
|---|---|---|
| Most Wanted, ProStreet, Undercover | 1280x720 | 4 |
| Carbon | 1280x720 (7e3 float) | 1 in races, 4 in menus |
| Kung Fu Panda | 1280x720 | 1 |
| Mirror's Edge | 1280x720 | 2, see-through things 1 |
| Order of the Phoenix, Half-Blood Prince | 1280x736, shown as 1280x720 | 1; 2 |
| Deathly Hallows Part 1 and 2 | 1152x720 (scene 1200 wide in memory), shown as 1280x720 | 1 (Part 1) |

Sizes such as 1024x600 or 1152x640 are common on this console (not measured here). Measure each game's own base at 1x and record it with its scale
table ([games](../games/README.md#resolution-scale-table), [overlay](../settings-overlay.md#resolution-scale-2026-12-17)). From 720 lines 2x fills a
1440p screen and 3x a 4K one.

## 13. The old stack (SpeedBreaker, Vulkan)

Old versions only: Harry Potter 5, 6 and 7 up to 0.1.x and the former ports of ProStreet and Undercover were forks of SpeedBreaker, with a Vulkan
renderer on MoltenVK and shaders translated at run time. No new work starts from it; the kit holds none of its code. Its switches begin `NFSMW_`, its
keys are F1, Cmd+, and Back+Start, its player folders hold `settings.toml`, `save/` and `logs/`.

Still useful:

- **What its fixes taught** about the console is in sections 7, 8 and 10. The one-frame vertex spikes at 60 there came from a write watch that opened
  a whole 16 KB page for a store to one 4 KB page.
- **Ordered loads cost time in leaf functions.** A 4x4 matrix multiply took 245 ns with ordered loads and 66 without; with registers in local
  variables and a hand-made list of functions without ordering, Part 1's main thread went from 9.1 to 5.2 ms a picture. The kit has no such list. Only
  leaf math and `memcpy` may be on one: no barriers, no spin loops, no flag that another thread polls.
- **Pipelines compiled in play** had to be bounded (50 ms a picture) and replayed at the next start; more workers did not help, because Metal's
  compiler is the limit. Preparing everything ahead replaced it.
- **Metal's own shader cache** is one for all programs without a bundle and can be evicted: a second run is not always warm.
- **A vertex shader without the rectangle-list code** saved 0.4 to 1.1 ms in games with 3,400 to 8,600 draws and cost time in smaller ones.
- **A flicker of single frames in the old Undercover** was never explained; the new port does not have that code.
