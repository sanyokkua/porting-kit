# Engine: Bugbear (FlatOut, FlatOut 2, Xbox)

Games ported on it: [FlatOut](../games/flatout-xbox.md) and [FlatOut 2](../games/flatout-2-xbox.md), one repo.
Platform: [../platforms/xbox.md](../platforms/xbox.md). Read from both discs on 2026-12-16 to 2026-12-18; addresses
are in the game pages and differ per XBE. Both use XDK 5849, so the XDK hooks of the NFSU ports apply by signature.

## Identity

- The same Bugbear debug path in both executables, own physics (`Data.Physics.*`, `TimeStep`), a debug FPS counter.
- Scripting: Lua (5.0 in FlatOut, 5.1 in FlatOut 2). The menus are Lua files in the game's archive; the Settings
  table's `__index` / `__newindex` and other C functions are registered by pointer and must be seeded in the lift.
- Sound: FMOD 3.7x on DirectSound (3.75 in FlatOut 2); music in FSB banks. Video: XMV movies (NV2A overlay).
- Data: one archive (`flatout.bfs`, `flatout2.bfs`) with hashed names; tracks, `lods.ini`, `plants.ini`, per-track
  effect and gamma settings in it.

## Facts both games share

- **Physics:** a fixed 10 ms solver step; the race loop runs whole steps per frame from a stopwatch over the CPU counter
  and every present asks for 2 vblanks (30 fps). Frames over 40 ms are cut to 40; slow-motion and 5 ms step events
  change the step size. At 60 fps the steps stay 10 ms.
- **Step lock:** let each read by the race loop's own frame clocks add one present interval. Counting at the GPU trap or at Swap failed: a
  host-dependent number of presents falls between two stopwatch reads (4x ran 10 ms ahead at batch 23)
  ([Game clock](../platforms/xbox.md#game-clock-and-presentation)).
- **Lua uses setjmp for every protected call:** the runtime must forget the buffers of frames that have returned, or the first script error
  jumps into the middle of a function (shared `jmp_slots.h`).
- **Whole-session replays:** menus and loads follow host time and read the pad as fast as the host runs, so key menu presses by the time since the
  last change (FlatOut) or by read count (FlatOut 2) and race presses by race step. Restart the lock's clock and the seed at the first race
  frame, or the load time leaks into the race (clock -2970 against -2960, random index 354 against 267). Replays then held to ticks 926 and 1,221
  (3 of 3); longer recordings still left at menu timing.
- **One random stream:** an MT19937 twister for the simulation, AI, damage, particles, sound and Lua. The games draw
  random numbers once a picture, so 60 fps changes races (crashes, debris, the other cars); a seeded race is identical
  at every Resolution Scale and with every picture row that does not change what is drawn from the stream.
- **Detail distance:** every model's LOD list is built by one append function (FlatOut `0x15ECE0`, FlatOut 2
  `0x1E0710`, same code). Scaling all its distances by 4 changed no presented frame: far plane and fog hide the lever.
  Not offered in either port.
- **Picture:** 4:3 render; Hor+ by widening the frustum builders' views. A wider view can change the race through the
  culler that gates particles (FlatOut; see [lessons-learned](../lessons-learned.md)).

## FlatOut 2 differences

- Its own widescreen path (`XGetVideoFlags`): the game's 16:9 cuts the picture's height (Vert-), so Hor+ with the flag at
  4:3 is used instead.
- **A scan-out gamma ramp:** the game builds a per-track ramp from `Data.Effect.Gamma.xbox` and gives it to
  `SetGammaRamp`; the port applies it at present. FlatOut loads only the identity ramp.
- Its own bloom (track data: BloomIntensity, ColorBloom, MaxOverBrighting) is drawn by the game.
- One frame site in the timing code instead of two; the race timer on the heap.
