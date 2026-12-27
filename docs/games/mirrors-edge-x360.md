# Mirror's Edge (Xbox 360)

| | |
|---|---|
| Platform | Xbox 360, see [Xbox 360 notes](../platforms/xbox360.md) |
| Engine | [Unreal Engine 3](../engines/unreal-3.md), version 3716; Direct3D of the June 2008 XDK |
| Region / edition | USA; English, French, Spanish |
| Built on | the kit's own 360 runtime and Metal |
| Public repo | github.com/sanyokkua/mirrors-edge-xbox360-port |
| Status, 2026-12-27 | training and first roof played, saves load, every chapter started; 60 at 2x, about 50 at 3x on an M1 Pro; 0.1.0 released |

The port's own `docs/games/mirrors.md` has the addresses and hooks, its `docs/PORTING-mirrors.md` the log. Here: what other ports can use.

## Disc and program (measured)
- Title id `45410850`; `default.xex` SHA-256 `a4e0b77e...`; image 0x82000000, entry 0x829FAB98; 53,972 functions, 432 jump tables, no unknown
  instruction. 1,127 files, 5.8 GB.
- The block table of the program's file is shorter than the size in its header: the end is zeros that must be there, else the game hangs after the
  first picture.

## Time step (measured)
The engine measures each frame, waits for its own limit of 62 a second and moves everything by that time. It shows 30 only because the Direct3D device
has a presentation interval of 2. At 60 the interval is 1; the port rounds each step to whole sixtieths and carries the rest, else things tremble.
Proof: 4,369 of 4,372 steps were one sixtieth at 2x and 60. Speed and jump at 30 and 60, one run each: 439/432, 518/514, 567/565, 591/590 cm/s; jump
710/708.

## Picture (measured)
- Depth and base colour at 1280x720 with 2 samples, then see-through things at 1 sample, 16-bit float with exponent -3.
- **People.** Their depth is drawn into the 2x picture, moved by a quarter pixel so that the console's sample 0 lies on the 1x pixel centre; the game
  copies it, writes it back into a 1x depth and draws the colour where it is "nearer or equal". With Metal's own sample places whole triangles fail:
  holes in arms and faces. `gpu_options.first_sample_centred`.
- **Scene copies.** The scene is copied 12 to 17 times a picture, before each see-through thing that reads what is behind it. The game never reads the
  copies in memory: `gpu_options.large_copies_unread` leaves them on the GPU.
- Stencil and depth are cleared through a 4-sample layout of half the pitch, for the 2-sample and the 1-sample picture alike.

## Shaders
697 packages hold them; the installer pairs them by material and mesh and makes 29,780 pipelines (172 s on a quiet Mac). Two shaders of the program
itself are in no package. The way: [Unreal Engine 3](../engines/unreal-3.md).

## Speed on an M1 Pro (measured)
Start of Subway, one of the heavy places, full screen, 16x filtering, Ambient Occlusion Strong:

| Resolution | Pictures a second | Even pictures | GPU, ms a picture |
|---|---|---|---|
| 1x | 60 | 1,221 of 1,228 | 9.0 |
| 2x | 60 | 1,147 of 1,226 | 11.2 |
| 3x | 51 | 419 of 1,044 | 18.3 |

- The first roof runs at 47 at 3x. Over 16 minutes at 2x: 57.5 to 60.
- **What made it fast:** copies. They had been 31 of 51 ms at 3x (another note says 53). In order: a pass of its own for each copy 18.7 to 32 pictures
  a second, known loops 34, then shared pictures, late writes to memory, the old picture drawn instead of copied, partly filled pictures, no writing
  of full-size copies. A recorded frame, replayed without Ambient Occlusion, went from 39.2 to 25.4 ms; the cheaper
  clears made for Kung Fu Panda are in it. Each step: [copies out of EDRAM](../platforms/xbox360.md#35-copies-out-of-edram).
- **At 2x the office of chapter 1 is limited by the game:** 56 pictures a second, 49 in the worst seconds, the GPU at 12.7 ms; the game's render
  thread is busy all the time, in translated code. No fix is known.
- A replayed frame at 3x takes 25 to 29 ms where play measured 18.3. Not explained.

## Picture faults that are fixed (all in the shared code)
Scene far too dark, sky in bands: float textures marked signed. Exposure drifting: copies held finer values than the console. Clouds and glows through
walls: clears of the stencil alone brought old depth back. Blocky shadows on people from 2x: a partly copied picture was rebuilt from 1x memory. See
the [table](../platforms/xbox360.md#7-picture-faults-and-their-causes).

## Sound (measured)
Speech is in the centre channel only (the four dialogue groups have `VoiceCenterChannelVolume=1`). A two-speaker mix that takes the centre at 0.71
makes it 2.7 dB quieter against the music than the console does: the kit takes it at full level.

## Tests
- `X360_COMMAND_LINE="<map>?game=TdGame.TdSpStoryGame?LoadCheckpoint=<name>"` starts any checkpoint; names in `Coalesced`, `Checkpoints=`. The
  training is `Tutorial_p?game=TdGame.TdSpTutorialGame` and ignores checkpoints. Without the game type the picture stays white.
- Drive by the game's own time: wall-clock scripts fail when the Mac is busy or loads.

## Open
60 at 3x; the office at 2x; two pipelines compiled in 16 minutes of play (67 and 125 ms), in no package or not traced; chapters played to their end;
races; movies in other picture shapes.
