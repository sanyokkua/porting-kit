# Engine: Unreal Engine 3, Xbox 360 (Mirror's Edge, 2008)

The game's page: [Mirror's Edge](../games/mirrors-edge-x360.md).

Platform: [Xbox 360](../platforms/xbox360.md). One game so far, so what is Unreal and what is this game's own is sorted by judgement. Facts are
measured on the disc of the USA release unless marked. **Never open or use licensed or leaked engine source**: everything here comes from the disc and
public pages.

## How to recognise it

`CookedXenon/*.xxx` (packages), `*.tfc` (texture caches), `Coalesced.*` (all ini and text files in one, plain text behind big-endian lengths). A
package begins 9E2A83C1, then its version (low half) and the licensee's (high half): 536 and 41 here, engine 3716.

## Packages

- The head is readable; the rest lies in chunks of LZO1X blocks (128 KB unpacked). Public pages say LZX for this console: not here. Read the
  compression flag (2: LZO).
- Tables of names, imports and exports as public package tools describe them.
- No shader files on the disc. Each package's `SeekFreeShaderCache` holds all it draws with, and a map for each material: for every kind of mesh the
  vertex and pixel shaders that belong together. So the exact pairs come from the disc, none from a recorded run. The layout in full:
  `docs/PORTING-mirrors.md` of the Mirror's Edge port, "Packages".
- Pairs go by name: `<pass>PixelShader<light>` with `<pass>VertexShader<light>`, but for the endings `SkyLight` / `NoSkyLight` (pixel) and the fog's
  (vertex).
- It is a lot: 424,405 entries, 23,614 different, 28,940 pairs in 697 packages. Making every blend mode, format and sample count of each is out of the
  question: what a shader's type is for says which states it is drawn in. Built so: 29,780 pipelines, none compiled on the first roof, two in 16
  minutes of play.
- **Traps in planning the states by a shader's name.** Shaders called `...QualityShaderName` look like a developer's view and are drawn (projected
  shadows). Marking shadows (`FModShadowMesh`) writes depth only, with the alpha test, inside a pass with a colour target. Skinned meshes are drawn
  once more for depth alone, with their colour shader and one sample. Distortion and velocity have formats and blends of their own. Log every miss
  with its full state and compare it with the plan.

## Time

- `bSmoothFrameRate` with a least and a greatest rate (22 and 62) in the ini files; the step is the frame's time. Physics (PhysX) divides a frame into
  steps of at most 0.02 s, 5 at most: two of 1/60 s at 30 pictures a second, one at 60. Above 60 the step changes.
- Cloth has its own fixed step of 0.02 s: at 60 and more it moves 50 times a second.
- **30 pictures a second is not in the engine:** the Direct3D device is created with a presentation interval of 2. A Frame Rate row changes only that.
- Round the measured step to whole sixtieths and carry the rest, also across a long frame; else moving things tremble, at 30 too.
- The player's speed and jump at 30 and 60: measured, see `docs/settings-audit-mirrors.md` of the Mirror's Edge port.

## Starting

- The command line comes from the kernel's variable `ExLoadedCommandLine`. The kit's test switch `X360_COMMAND_LINE` adds words to it. The program
  knows `BENCHMARK`, `FIXEDSEED`, `DEMOPLAY`, `?LoadCheckpoint=`. `?LoadCheckpoint=` works in this release build; the others were not tried.
- **The file reader makes its lock and event on its own new thread, and the main thread uses them at once.** On a console core the order is safe; on a
  busy Mac the start ended in a bus error. A hook at the first call after the thread's start waits until the reader has counted itself in (gives up
  after 10 s with a log line). Likely in every game of this generation. Proven by delaying the thread 1.5 s.
- **The game checks its ini files by a hash:** a changed `Coalesced.ini` ends with "disc cannot be read". Try engine settings through a hook where
  they are read (the port has `X360_ENGINE_SETTINGS`).

## Picture

- Depth-only pass first, then colour with an equal-depth test: a vertex must land on the same bits in every pass.
- Linear light in float targets; copies with a negative exponent, textures read with the gamma sign (3).
- The block `SystemSettings` is read once and a part of it is sent to the render thread every frame: the place for settings rows that act at once. Its
  fields were found by listing which function reads which offset.
- **Look at the copies first when it is slow.** The scene is copied before each see-through thing that reads what is behind it, 12 to 17 times a
  picture ([what helped](../platforms/xbox360.md#35-copies-out-of-edram)). When a lower scale changes nothing, the engine's render thread is the
  limit.
- Occlusion queries decide what is drawn: they need true counts.
