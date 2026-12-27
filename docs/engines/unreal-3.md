# Engine: Unreal Engine 3, Xbox 360 (Mirror's Edge, 2008)

The game's page: [Mirror's Edge](../games/mirrors-edge-x360.md).

Platform: [Xbox 360](../platforms/xbox360.md). One game so far, so what is Unreal and what is this game's own is sorted by judgement. Facts
are measured on the disc of the USA release unless marked. **Never open or use licensed or leaked engine source**: everything here comes
from the disc and public pages.

## How to recognise it

`CookedXenon/*.xxx` (packages), `*.tfc` (texture caches), `Coalesced.*` (all ini and text files in one, plain text behind big-endian
lengths). A package begins 9E2A83C1, then its version (low half) and the licensee's (high half): 536 and 41 here, engine 3716.

## Packages

- The head is readable; the rest lies in chunks of LZO1X blocks (128 KB unpacked). Public pages say LZX for this console: not here.
  Read the compression flag (2: LZO).
- Tables of names, imports and exports as public package tools describe them.
- No shader files on the disc. Each package's `SeekFreeShaderCache` holds all it draws with, and a map for each material: for every
  kind of mesh the vertex and pixel shaders that belong together. So the exact pairs come from the disc, none from a recorded run. The
  layout in full: `docs/PORTING-mirrors.md` of the Mirror's Edge port, "Packages".
- Pairs go by name: `<pass>PixelShader<light>` with `<pass>VertexShader<light>`, but for the endings `SkyLight` / `NoSkyLight` (pixel) and
  the fog's (vertex).
- It is a lot: 424,405 entries, 23,614 different, 28,940 pairs in 697 packages. Making every blend mode, format and sample count of each
  is out of the question: what a shader's type is for says which states it is drawn in. Built so: 29,616 pipelines, and none but the three
  of the program's own shaders was compiled on the first roof (2026-12-25).

## Time

- `bSmoothFrameRate` with a least and a greatest rate (22 and 62) in the ini files; the step is the frame's time. Physics (PhysX) divides a
  frame into steps of at most 0.02 s, 5 at most: two of 1/60 s at 30 pictures a second, one at 60. Above 60 the step changes.
- Cloth has its own fixed step of 0.02 s: at 60 and more it moves 50 times a second.
- The player's speed and jump at 30 and 60: measured, see `docs/settings-audit-mirrors.md` of the Mirror's Edge port.

## Starting

- The command line comes from the kernel's variable `ExLoadedCommandLine`. The kit's test switch `X360_COMMAND_LINE` adds words to it. The
  program knows `BENCHMARK`, `FIXEDSEED`, `DEMOPLAY`, `?LoadCheckpoint=`. `?LoadCheckpoint=` works in this release build; the others were not tried.

## Picture

- Depth-only pass first, then colour with an equal-depth test: a vertex must land on the same bits in every pass.
- Linear light in float targets; copies with a negative exponent, textures read with the gamma sign (3).
- Occlusion queries decide what is drawn: they need true counts.
