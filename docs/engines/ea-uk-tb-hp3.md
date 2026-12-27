# Engine: EA UK in-house engine (Tb = audio library) (Harry Potter and the Prisoner of Azkaban, Xbox, 2004)

Called "HP3" in this kit. Platform: [Xbox](../platforms/xbox.md). See also [top issues](../top-issues.md),
[settings overlay](../settings-overlay.md), [release and installer](../release-and-installer.md). Facts below are from
the 0.1.x port and its 0.2.0 migration (released 2026-12-23).

## Identity (checked in the binary)

**Not RenderWare**, although early research tables said so. The Xbox binary has no RenderWare strings and the disc has no
`.txd`, `.dff`, `.bsp` or `.rws` files. What is there:

- EA UK's in-house **"Tb" library** (source names `TbFile.cpp`, `TbSoundCore.cpp`, `MemAlloc.cpp`). "Tb" is EA UK's *audio*
  library (`TbFile`, `TbSoundManager`, `MapStreamer`, `CBank`); later EA UK games link it too. It is not a game engine.
- EA containers: `.pkg` / `.pkgA` (magic `PKGH`), `.sdt` (sound banks, `BNKl`), `.mus` (streams, `SCHl` / `GSTR`) with
  `.mpf` (PathFinder music), `.big` (`BIGF`), `.hpb` (compiled room scripts), `.loc`.
- Movies are `.mad`, decoded **on the CPU** (MAD codec inside the XBE) and drawn as YUY2 textured quads. No `.xmv`, no
  video overlay (unlike [Chamber of Secrets](eurocom-hp2.md)). UI is EA's Apt. Vertex shaders are assembled at run time
  from `xvs.1.1` text. Links libjpeg, libpng, zlib.
- The next game, Goblet of Fire, is a different engine: [renderware-studio-hp4.md](renderware-studio-hp4.md).

How to recognise it: the files above; title id `0x4541004C`; all seven XDK libraries 1.0.5849 (as NFSU2, so NFSU2's XDK
glue matches by signature).

## Clock, frame loop and step lock

- One task-runner pass (`0x115CE0`) is one tick. The frame timer `0x1A7450` moves by real time (QPC) with a floor of 33 ms
  (NTSC; 40 PAL) and a cap of 100 ms; no sub-steps. A script can set a fixed step (`+0x14`): the pause menu uses 25 ms,
  one train scene 20 ms (slow motion, the game's own). The kernel must answer the NTSC AV region or the game runs PAL.
- A level load spins the loop without presents, so game time ran 80-150 s ahead. Threads and timers follow the host.
- **Step lock:** the counter moves two NTSC vblanks per presented picture (`Swap` flags 0 or `&3`). A tick with no
  present since the last one gets one frame. The 100 Hz counters and the Tb sound deadlines (GetTickCount) follow the
  same time; a wait loop on the timed services moves the time so that what it waits for arrives.
- **Random state** (no `srand`, no time-based seed found): CRT `rand` (`0x13F750`; main thread starts at 0, not 1), the Tb
  generator `[0x385D74]` (seeded once from `rand`; the audio worker can draw from it too), Park-Miller `0x300E88`, a
  particle generator `0x300E38`, and MT19937 (seed `0x194760`, state `0x38ABB0`, default seed `0x1105`).
- Seeding and syncing other threads (archive reads, memory card, sound worker, APU) is for proof runs only. Sound is poor
  in such a run: the mixer runs in bursts and the APU drifts 0.1 % against the display.
- **Comparing runs:** the CRT sequence splits by the lock's phase within a 10 ms tick at the chapter start, so compare
  runs of the same phase. Player `+0x4F8` holds an absolute game time, so a hashed player object can differ by one offset
  although play is equal. An "identical" claim needs equal pad read counts at boot. Do not run a build or `leaks` beside
  a proof run.

## Camera, culling and 2D

- The game is **4:3 only**: renderer init writes aspect 4/3 and the field of view is horizontal, so widening is Hor+.
- Projection reaches the GPU two ways only: `SetTransform` `0x2672C0` and vertex constants `0x94..0x97` (`0x266BD0`), both
  from `0x2F520`. **Game code reads its own matrices:** `0x2A5C0` keeps view, projection and product at `0x2FA610`,
  `0x2FA650`, `0x2FA7C8`; culls made from them write object fields that gate timed steps. So never widen a kept matrix.
- **A wider cull is not draw-only.** The test `0x2B040` writes `obj+0x11C` and the "seen" bit `0x200000` of `obj+0xB8`;
  only seen objects get a new pose (`0x125A00`; bones are game state), while the animation tracks advance for all.
- Draw-only answer: repeat the test with the wide view for pieces (`0x41FD0`), whole objects (`0x2C950`, then put the two
  result words back) and doorways (`0x518D0`, own matrix `0x2FAA78`). For a posed object only the wide view sees, save
  bones and pose buffer, call `0x125A00`, draw, restore.
- The head turn (`0x212610`, bone 18) runs after the pose and advances the character's own angles, so it is left out at
  the sides.
- 2D goes through `0x32010` / `0x32270` in 640x480 units: keep it in the 4:3 middle, cut what is parked outside 0..640,
  let cutscene, menu and loading bars and the pause shade go full width. Refraction (`0x30B40`, renderer `+0x210`), glow
  (`0x24A9C0`), the map's small viewport and object-to-texture draws (`0x52FA0`..`0x52FE0`) need their own rule; those four
  were not all seen in a wide run.

## Other subsystems

| Subsystem | Notes |
|---|---|
| Movie player | one 512x512 YUY2 **linear** texture (format `0x24`, pitch 1024) rewritten every frame: hash it in full. A movie may wait for the TV's even field (port `0x80C0`) |
| Cutscene manager | `+0x8C` active cutscene, `+0x99` skippable (almost none). The wait `0x611F0` waits for a package load, not for a sound |
| Sound | worker `0x14E9C0`, about 100 Hz on the host, one sound lock `[0x307EF4]`. It frees voice slots and nodes the game thread takes, so logging only the game's status reads cannot replay sound (static reading) |
| State table of function pointers | filled by immediate `mov` stores; invisible to a data scan. An immediate-operand scan found the 8 functions a dormitory trunk search needed |
| Apt UI text | the game makes a texture of 128 texels for a quad of 139 pixels with WRAP, so a wrong "(" shows. The lifted function equals the original (differential test). Hook on `_ftol` in the builder: next power of two |
| Interactive music (PathFinder) | the library counts who is inside it (`0x3C82BC`); a second caller returns and does nothing. Timer function `0x22C5E0`, release `0x22AA40` from `0x209BA0`; stream table `0x383B28`. See lesson 11 |
| Shadow fade mask | a 16x32 target rebuilt once per level; caster map 256x256; matrix set by `SetTransform` |
| Stick poll | axis = `(v + 0.5) / 32767.5`, zero under 0.25 |
| Exceptions | one `throw` (XGraphics shader assembler); the runtime has no guest dispatch, so C++ EH handlers need no seeds |

## Hook patterns

- Skip logo movies: mark the movie at its start (`0x1AC0A0`), answer "finished" at the player's next ask (`0x5DE00`).
- Skip cutscenes: **run the scene's own steps without waiting for the display**, sound off, to its own end. A forced end
  drops the timeline's later events and stuck the dementor scene. Empty the sound output queue afterwards. Show a picture on a limit well
  clear of the display's 33.3 ms slot: with 30 ms every step was shown and the skip ran at normal speed.
- Pause for the settings menu: put a Start press into the pad state the game reads (`0x2C0BA6`, call returning to
  `0x22A029`) until the pause byte `[0x394FA0]` is set; only in play.
- 60 fps: present interval 1, clock floor 16 ms, halve fixed steps; compare the game clock against steps.
- Warp: the chapter start `0x115390` (chapter, room, start point); debug menu and an FSCommand table (84 entries).

## Lessons for the next port on this engine

1. **Verify the engine claim first.** Web and research notes called it RenderWare; the binary said otherwise.
2. **Immediate-operand scans** (`immscan`-style) find callbacks and state-table members that a pointer scan misses.
3. **Fix the renderer rule, not the symptoms:** three immediate-mode executor bugs gave wall shadows, a missing lock-on
   ring and light smears (inline batches must obey fixed-function mode; lines of 2 vertices must not be dropped).
4. **Shader compile with MSL 3.0** cut a shader from 540 ms to 43 ms.
5. **P8 textures rewritten in place** need every byte hashed (cut subtitles).
6. **Near-plane and depth clamp** are per pixel on the console; per vertex clamping cut a rug along a straight line.
7. **One image on two stages** can be squared by the title's own combiner setup; a matcher for it must compare only the
   fields the texture format reads.
8. Before widening a picture, list every reader of the camera matrices and every field a cull writes.
9. Reference ports in this family can have a better address map than the repo that plays the game: compare both.
10. A dev warp needs a start point too, or Harry can end up outside every room.
11. **The music library trusts thread priority.** On the console the timer function always finishes before the game's call. Here the release of the
    menu music met it inside, did nothing, and the game freed the memory of a stream that went on playing: the picture stood still after New Game
    (1 of 13 starts). The port's `music_gate.c` makes the call wait; the full account and the pattern to look for are on the
    [Xbox page](../platforms/xbox.md#threads-locks-and-events). A later EA UK title that links this library needs the same look.

## Open

The 0.2.0 port crashed once (2026-12-23): the sound decoder read an invalid address during a level load. The cause is not proven. Memory of a
stream that was freed and used again (lesson 11) gives such a read; so does the wide view's side pose. A guard stays. See the [game
page](../games/hp3-prisoner-of-azkaban-xbox.md#open).

## Games on this engine

| Game | Page | Public repo |
|---|---|---|
| HP3 Prisoner of Azkaban (Xbox) | [page](../games/hp3-prisoner-of-azkaban-xbox.md) | github.com/sanyokkua/hp3-poa-xbox-port |
