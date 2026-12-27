# Kung Fu Panda (Xbox 360)

| | |
|---|---|
| Platform | Xbox 360, see [Xbox 360 notes](../platforms/xbox360.md) |
| Engine | Luxoflux's own (2008); middleware: FMOD Event, Scaleform GFx, zlib, libjpeg, libpng |
| Region / edition | USA, Europe; English and French |
| Built on | the kit's own 360 runtime and Metal, started 2026-12-24 |
| Status, 2026-12-26 | the first level plays to its end and the second begins, saves load, 3x (3840x2160) at 60 pictures a second on an M1 Pro; 0.1.0 prepared |

## Disc and program (measured)
- Title id `415607F2`; `default.xex` SHA-256 `a4494164...`, 11,415,552 bytes, inner name `Panda_Final.exe`, XDK 6534 (Nov 2007).
- Image 0x82000000, size 0xCB0000, entry 0x823DA3A0; setjmp 0x826DB550, longjmp 0x826DB230; 23,013 functions, 588 jump tables. Data at the end of `.text`
  from 0x828DEC64 (`not_code` in hints.json).
- 530 files, 3.87 GB: `.str` (20-byte header `strm`, then one zlib stream), `.lxb`, `.apk` (`APKF`), `.fsb`/`.fev` (FMOD), `.gfx`, 28 `.wmv`.

## Time step (measured)
- One step for each picture, 0x828508F0: clock difference in 60ths of a second, smoothed (30 % of the change each time), at most 3. Stored in the settings object
  (0x82C24DD0, +352), multiplied there by two speed factors. Present interval 1: the console may run up to 60, so 60 needs no hook.
- On a Mac the game starts its pictures up to a quarter of a picture early or late though each is shown equally long, and the world moved unevenly: 13 % of
  the steps were off by more than 5 %. The port gives even steps near 60 and keeps the difference to the clock (`games/kfp/steady_step.h`). Full screen
  at 3x, 137 s, 8220 pictures: every step within 0.2 % of 1 (2026-12-26, final build).
- Unproven: jump height and attack timing at other rates (players of the PC version report a higher or lower jump).

## Shaders (measured)
- `global.str` holds an `APKF` archive with a chunk of 483 effects. Each effect holds its own shader containers (magic 0x102A11xx; bit 0x20: a second,
  depth-only shader in the same container): 1,040 distinct shaders with those of the program, at most 3,538 pairs.
- Scaleform brings shader source text and the console's compiler in the program. Whether it is called at run time is not checked.

## Sound (measured)
XAudio of this SDK drives the XMA contexts by the device's registers (0x7FEA1800 up), not by the kernel's calls.

## Job race (fixed in the port)
The game waits for its last draw job (0x826FDD98) by reading "running" and then "queued"; a worker changes them in the same order, so both can read 0 while
the job runs. The job then clears the next scene (0x82B09D24): crash in 0x826F5ED0. Reading "queued" first cures it (3 of 3 crashes before, 0 of 3
after, with a pause put between the reads).

## Sound read without a buffer (fixed in the port)
FMOD's mixer asks for 512 frames, the XMA decoder always gives 2048 bytes; FMOD reads it through a buffer (codec +176, size +188). While a codec is closed
or set up the size is 0, the read goes straight to the decoder, a mono sound gives 1024 bytes too many, and the clear after a sound's end gets the size
-1024: zeros over the whole sound memory, a crash after 5 to 40 minutes of play. A hook on 0x822AEB88 ends such a sound. Seen once in plain play after the
fix (after 8 minutes), without a crash.

## Picture (measured)
- Scene 1280x720 without extra samples, pitch 1280; clears with 4 samples at pitch 640 in the same EDRAM, so depth must be carried between the two layouts.
- Depth is reversed: 1 is near (0.1), 0 is far (1000); units are metres; tangents 1.0264 and 0.57735.
- An alpha-only full-screen draw writes the glow's mask before the scene is copied. With more samples than the console's, its half-pixel offset leaves
  the first column and row unwritten: a bright band, cured by the shared code's edge fix.
- 0x82859598 draws the sun's rays (centre 0x829D6670, strength +16), not a motion blur. It is part of the glow's pass (0x828326E0) and
  is added with the glow's strength: without glow there are no rays (measured). Object distance for models, fades and cutoff: f11 at 0x82800744.
- Large faint shapes when the camera is inside a tree are its leaves, faded by the game.
- 22,670 pipelines from 964 shaders of the disc (three sample counts); 215 used in the first level at 3x, none compiled in play.

## Tests
Mission and checkpoint names are CRC-32 values; the manager at 0x82C220E8 starts any mission (0x8279E238) or checkpoint (0x8279DF68), good for test jumps.
A text box freezes the scene completely: the place to compare settings picture by picture.

## Open
Levels after the first, multiplayer. Memory export (64 shaders of the program, none drawn so far). Unproven hint: the 384-pixel water target must keep its size.
