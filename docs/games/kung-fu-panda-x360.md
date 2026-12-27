# Kung Fu Panda (Xbox 360)

| | |
|---|---|
| Platform | Xbox 360, see [Xbox 360 notes](../platforms/xbox360.md) |
| Engine | Luxoflux's own (2008); middleware: FMOD Event, Scaleform GFx, zlib, libjpeg, libpng |
| Region / edition | USA, Europe; English and French |
| Built on | the kit's own 360 runtime and Metal, started 2026-12-24 |
| Public repo | github.com/sanyokkua/kung-fu-panda-xbox360-port |
| Status, 2026-12-27 | the first level plays to its end and the second begins, saves load, 3x (3840x2160) at 60 pictures a second on an M1 Pro; 0.1.0 released |

## Disc and program (measured)
- Title id `415607F2`; `default.xex` SHA-256 `a4494164...`, 11,415,552 bytes, inner name `Panda_Final.exe`, XDK 6534 (Nov 2007).
- Image 0x82000000, size 0xCB0000, entry 0x823DA3A0; setjmp 0x826DB550, longjmp 0x826DB230; 23,013 functions, 588 jump tables. Data at the end of
  `.text` from 0x828DEC64 (`not_code` in hints.json).
- 530 files, 3.87 GB: `.str` (20-byte header `strm`, then one zlib stream), `.lxb`, `.apk` (`APKF`), `.fsb`/`.fev` (FMOD), `.gfx`, 28 `.wmv`.

## Time step (measured)
- One step for each picture, 0x828508F0: clock difference in 60ths of a second, smoothed (30 % of the change each time), at most 3. Stored in the
  settings object (0x82C24DD0, +352), multiplied there by two speed factors. Present interval 1: the console may run up to 60, so 60 needs no hook.
- On a Mac the game starts its pictures up to a quarter of a picture early or late though each is shown equally long, and the world moved unevenly: 13
  % of the steps were off by more than 5 %. The port gives even steps near 60 and keeps the difference to the clock (`games/kfp/steady_step.h`). Full
  screen at 3x, 137 s, 8220 pictures: every step within 0.2 % of 1. The first version made a saw-tooth (steps up to 1.79) when the rate was 1 to 10 %
  off 60.
- Unproven: jump height and attack timing at other rates (players of the PC version report a higher or lower jump).

## Shaders (measured)
- `global.str` holds an `APKF` archive with a chunk of 483 effects. Each effect holds its own shader containers (magic 0x102A11xx; bit 0x20: a second,
  depth-only shader in the same container): 1,040 distinct shaders with those of the program, at most 3,538 pairs.
- Scaleform brings shader source text and the console's compiler in the program. The port compiles these when the game makes them, before its menu
  (`gpu::prepare_now()`).

## Sound (measured)
XAudio of this SDK drives the XMA contexts by the device's registers (0x7FEA1800 up), not by the kernel's calls.

## Job race (fixed in the port)
The game waits for its last draw job (0x826FDD98) by reading "running" and then "queued"; a worker changes them in the same order, so both can read 0
while the job runs. The job then clears the next scene (0x82B09D24): crash in 0x826F5ED0. Reading "queued" first cures it (3 of 3 crashes before, 0 of
3 after, with a pause put between the reads).

## Sound read without a buffer (fixed in the port)
FMOD's mixer asks for 512 frames, the XMA decoder always gives 2048 bytes; FMOD reads it through a buffer (codec +176, size +188). While a codec is
closed or set up the size is 0, the read goes straight to the decoder, a mono sound gives 1024 bytes too many, and the clear after a sound's end gets
the size -1024: zeros over the whole sound memory, a crash after 5 to 40 minutes of play. A hook on 0x822AEB88 ends such a sound. Seen once in plain
play after the fix (after 8 minutes), without a crash.

## Picture (measured)
- Scene 1280x720 without extra samples, pitch 1280; clears with 4 samples at pitch 640 in the same EDRAM, so depth must be carried between the two
  layouts.
- Depth is reversed: 1 is near (0.1), 0 is far (1000); units are metres; tangents 1.0264 and 0.57735.
- An alpha-only full-screen draw writes the glow's mask before the scene is copied. With more samples than the console's, its half-pixel offset leaves
  the first column and row unwritten: a bright band, cured by the shared code's edge fix.
- 0x82859598 draws the sun's rays (centre 0x829D6670, strength +16), not a motion blur. It is part of the glow's pass (0x828326E0) and is added with
  the glow's strength: without glow there are no rays (measured). Object distance for models, fades and cutoff: f11 at 0x82800744.
- Large faint shapes when the camera is inside a tree are its leaves, faded by the game.
- 22,670 pipelines from 964 shaders of the disc (three sample counts), 173 s; opened in 0.37 s; 215 used in the first level at 3x, none compiled in
  play.
- Cameras and menus copy the picture's shape when they are made: renew them when the Aspect row changes (0x826FBA10, 0x825F3288).
- The scene was once far too bright with a black depth picture: what was drawn through the layout with 4 samples was not carried to the other.
- A reference video is lighter (40 to 51, 104 to 129 of 255), on unlit pages too. The game's own Brightness slider (about 39 % at first) covers the
  range. Whether the video had it raised is not known.

## Tests
Mission and checkpoint names are CRC-32 values; the manager at 0x82C220E8 starts any mission (0x8279E238) or checkpoint (0x8279DF68), good for test
jumps. A text box freezes the scene completely: the place to compare settings picture by picture.

## Speed on an M1 Pro (measured)
First level at 3x, full screen, 16x filtering, Ambient Occlusion on: 12.6 ms of graphics time a picture, 0 of 8,220 pictures over 20 ms. A later run
of the 0.1.0 program over 219 s: 8 of 13,140 over 20 ms, none over 33.3.

At first a recorded frame of the garden took 20.6 ms, at 48.5 pictures a second. What brought it down (two notes give the middle values differently,
20.6 to 13.9 and 13.6 to 11.5, or 20.6 to 16.4 to 13.7; the 13.9 also held one rule that was taken out later):

| Step | Gain |
|---|---|
| Ambient occlusion on a small picture of the distances | the effect 5.5 to 1.8 ms |
| Direct3D's clears drawn into the large target | 13 passes fewer, 1.5 to 2 ms |
| a 1280 wide target 720 rows high, not 1280; depth pictures made at the copy | not measured alone |
| vertices wait only where they read what earlier work wrote (this game has vertex textures) | 13.6 to 11.5 ms |

How each works: [make it fast](../platforms/xbox360.md#37-passes-and-waits-between-them). What is left: scene 1.75 (vertices) and 4.0 (pixels),
shadows 1.0, copies 0.9, copies to memory 1.2, occlusion 1.4, depth pictures 0.7. 3x costs about 6 ms more than 2x, 16x filtering about 1 ms.

Once the game's own work took 19 to 28 ms in fights (62 of 8,211 pictures late); later runs did not show it. Cause not known.

## Open
Levels after the first, multiplayer. Memory export (64 shaders of the program, none drawn so far). Unproven hint: the 384-pixel water target must keep
its size.
