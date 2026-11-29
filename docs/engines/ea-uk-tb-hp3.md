# Engine: EA UK in-house engine (Tb = audio library) (Harry Potter and the Prisoner of Azkaban, Xbox, 2004)

Called "HP3" in this kit. Platform: [Xbox](../platforms/xbox.md). See also [top issues](../top-issues.md),
[settings overlay](../settings-overlay.md), [release and installer](../release-and-installer.md).

## Identity (checked in the binary)

**Not RenderWare**, although early research tables said so. The Xbox binary has no RenderWare strings and the disc has no
`.txd`, `.dff`, `.bsp` or `.rws` files. What is there:

- EA UK's in-house **"Tb" library** (source names `TbFile.cpp`, `TbSoundCore.cpp`, `MemAlloc.cpp`). "Tb" is EA UK's *audio*
  library (`TbFile`, `TbSoundManager`, `MapStreamer`, `CBank`); later EA UK games link it too. It is not a game engine.
- EA containers: `.pkg` / `.pkgA` (magic `PKGH`), `.sdt` (sound banks, `BNKl`), `.mus` (streams, `SCHl` / `GSTR`) with
  `.mpf`, `.big` (`BIGF`), plus `.loc` and `.hpb`.
- Movies are `.mad`, decoded **on the CPU** (MAD codec inside the XBE) and drawn as YUY2 textured quads. No `.xmv`, no
  video overlay (unlike [Chamber of Secrets](eurocom-hp2.md)).
- Links libjpeg, libpng, zlib. D3DX vertex shader assembly (`xvs.1.1` text) is assembled at run time.
- The next game, Goblet of Fire, is a different engine: [renderware-studio-hp4.md](renderware-studio-hp4.md).

## How to recognise it

`.pkg`/`.pkgA`, `.sdt`, `.mus`, `.mpf`, `.big`, `.mad` files; title id `0x4541004C`; all seven XDK libraries 1.0.5849 (the
same as NFSU2, so NFSU2's XDK glue matches by signature).

## Subsystems that mattered

| Subsystem | Notes |
|---|---|
| Movie player | frame is one 512x512 YUY2 **linear** texture (format `0x24`, pitch 1024) rewritten every frame. A sampled texture hash missed 64 of 175 frame changes (the logo froze up to 1.6 s): hash linear textures in full |
| Frame timer | a global timer object with a floor at `+0x18` (33 ms NTSC). The kernel must answer the NTSC AV region, or the game uses the PAL 40 ms step |
| Cutscene manager | `+0x8C` playing, `+0x99` skippable. Almost no cutscene has the skippable flag |
| State table of function pointers | filled by immediate `mov` stores; invisible to a data scan. An immediate-operand scan found the 8 functions a dormitory trunk search needed (94 seeds in all) |
| Apt UI text | the game's own Apt sizing picks a font size 128 for a 139 px field, so a "(" glyph showed; hook on `_ftol` return |
| Shadow fade mask | a 16x32 target rebuilt once per level; caster map 256x256; matrix set by `SetTransform` |
| Stick poll | axis = `(v + 0.5) / 32767.5`, zero under 0.25 |

## Hook patterns

- Skip logo movies: the script call for `PlayMovie` and the player stop.
- Skip cutscenes: **fast-forward unskippable cutscenes to their own end.** A forced end skipped their last events and stuck
  the dementor scene.
- 60 fps: scale the frame floor and flip interval; measure the game clock (it stayed x1.000 at 30 and 60 fps).
- Debug menu and an FSCommand table (84 entries) give a warp.

## Lessons for the next port on this engine

1. **Verify the engine claim first.** Web and research notes called it RenderWare; the binary said otherwise.
2. **Immediate-operand scans** (`immscan`-style) find callbacks and state-table members that a pointer scan misses.
3. **Executor bugs in immediate mode** gave shadows on walls and ceilings, a missing lock-on ring and dormitory light smears
   from one root cause. Found with an F12 draw-log capture of the shadow fade mask: inline/`SET_VERTEX` batches were drawn
   as screen positions instead of through the fixed-function transform, `SET_VERTEX_DATA4F(3)` diffuse was ignored, and
   batches under 3 vertices (lines) were dropped. Fix the renderer rule, not the symptoms.
4. **Per-direction stick range:** a fixed range of 0.65 made a 65 % push read full; learn the range per direction (min 0.60).
5. **Shader compile with MSL 3.0** cut a shader from 540 ms to 43 ms and the worst first-run frame from 5.5 s to 176 ms.
6. **P8 textures rewritten in place** need every byte hashed or they are not re-uploaded (cut subtitles).
7. **Near-plane and depth clamp:** a rug and plank cut along a straight line when depth was clamped per vertex, not per
   pixel; flat close-ups came from a near-plane pixel cull when ZCLAMP_EN = CULL.
8. **MODULATE2X on a cutscene model's second layer** made skin blink orange; the skin matcher must pass r0 through.
9. Reference ports in this family can have a better address map than the repo that plays the game: compare both.
10. A dev warp needs a start point too: a level warp without one leaves Harry outside every room.

## Games on this engine

| Game | Page | Public repo |
|---|---|---|
| HP3 Prisoner of Azkaban (Xbox) | [page](../games/hp3-prisoner-of-azkaban-xbox.md) | github.com/sanyokkua/hp3-poa-xbox-port |
