# Engine: EA UK, Xbox 360 generation (Harry Potter: Order of the Phoenix and Half-Blood Prince, 2007-2009)

Both games link as `hp_unity_f.exe`, use the same archives and the same engine. Platform: [Xbox 360](../platforms/xbox360.md). See also [top
issues](../top-issues.md), [settings overlay](../settings-overlay.md), [release and installer](../release-and-installer.md).

## Identity (checked in the XEX, not from the web)

Web sources call it "RenderWare" or "Bright Light Halogen". Neither is right as stated. The decrypted XEX shows **EA UK's in-house engine, the same
package family as [Goblet of Fire](renderware-studio-hp4.md)**:

- `eauk_shadercore`, `eauk_lion`, `eauk_renderframework`, `eauk_gameframework`, `eauk_framework`.
- `RenderWare::EventHandler` (string-named messages): the only "RenderWare" left. No `Rp*`/`Rw*` scene graph, no `RWS::`.
- `rw::core::filesystem`, `rw::core::BigHandler` (BIGF archives), `rw::audio::core`. Audio differs: OotP mixes in software and uses **no XMA**; HBP
  drives XMA through its `XMA*` imports (about 600 enables in 335 s).
- RealCore 6.27.01, Tb audio (`TbMapStreamer`, `TbSoundManager`), Havok, `EA::Jobs` job threads, "Trinity" framework (`HPTrinityCore`,
  `TrinityCamera`).
- Not the engine of Deathly Hallows: [ea-bright-light-hp7.md](ea-bright-light-hp7.md).

## How to recognise it

BIGF `.big` archives (`data.big`, `data2.big`, `movies.big`, `music.big`): `.rpk` packages with chunk headers (STRM/AGRP/GHDR/ASET), `.sdt` speech,
`fingerpr.int`; paths like `chapters/<c>/zones/...`; VP6 movies in `movies.big`; one `.mus` music stream. Basic XEX compression. Linked as
`hp_unity_f.exe`.

| | OotP | HBP |
|---|---|---|
| Title id | 45410819 | 454107FA |
| `.text` | 0x82110000-0x826EB9C4 (6 MB) | 0x821E0000-0x8276BC74 |
| XDK | | 7776 |
| World step | 20 Hz (50 ms) | 25 Hz (40 ms) |
| Audio | `rw::audio`, software mix, no XMA | XMA through the `XMA*` imports |
| Display scaler | the game sets 1280x736 -> 1280x720 | never set (`VdInitializeScalerCommandBuffer` not called) |
| Extras | | `saves/` on disc (135 chapter checkpoints, 14,056 B each), `.XBMOVIE` section, 23 more imports |

D3D and XAPI are the same library builds at other addresses. Most functions do not match word for word: find hooks by unique byte patterns and call
chains, not whole-function hashes.

## Subsystems and engine-wide hooks

| Subsystem | Notes |
|---|---|
| World and picture clocks | the world (and Havok) runs at a fixed step; pictures are drawn between steps on a picture clock whose step is "vblanks per picture" (2 in levels, 1 for VP6 movies) / 60 Hz. The 30 fps lock is **D3D present interval TWO** from that 2 |
| 60 fps option | hook sets present interval ONE and a one-vblank picture step; game speed unchanged (measured at 30 and 60 fps) |
| VP6 movies | decoded by the game |

Hook addresses per game are on the game pages ([OotP](../games/hp5-order-of-the-phoenix-x360.md), [HBP](../games/hp6-half-blood-prince-x360.md)).

## Files, translation, clocks

"Read" means read in the program, not seen in a run.

- **Translation needs no lists by hand.** `tools/recomp/analyse.py` finds every function and jump table, leaves exception data alone, and keeps
  `memset` whole. OotP: 42,831 functions, 498 tables, no branch without a target. HBP: 44,661 and 377.
- **Shaders are all on the disc, ready to compile ahead.** OotP: 215 containers (`102A11xx`) inside `default.xex`, 4 vertex and 211 pixel, each with
  its source name (`...eauk_shadercore...updb`); none in its 597 packages. HBP keeps its pixel shaders in `shaders.rpk`. Look for `.updb` in the
  program first.
- **Packages:** `.rpk` is RefPack: bytes `15 FB`, unpacked size as a big-endian u32, then the stream, which starts with `STRM`. BIGF index: big-endian
  offset, size, name.
- **30 and 60:** the picture step and the present interval change together. Films named `OCC_*` keep "2 refreshes per picture" and shorten only the
  step (read), so a hook that goes by the refresh count alone would double their step at 30. The picture step must never exceed the world step: the
  scheduler stops the game on purpose.
- **`GetExitCodeThread` needs no hook** (read): the kit's thread object keeps the exit status at +0x140.

## Finding shaders and states

- **Blend states** stand in one table of 26 entries of 136 bytes that a function builds at the start: Order of the Phoenix 0x829E2748 by 0x823F8770,
  Half-Blood Prince by 0x824BDF28. In a sister game look for a long function that stores 07060706 again and again and calls one maker 26 times. A
  material's halfword at +4 (low 5 bits) picks the entry; the top bit of the word at +4 is the alpha test.
- **Shader names carry the pair** (Half-Blood Prince): the letters SHDW, FOGM, VCOL, NORM, BLND, LMAP, EXUV, BUMP are bits of the vertex shader's
  index; 125 of 125 seen pairs agreed. The rule needed five additions from play: world materials on things with bones, hair without bumps with the
  vertex shader that has them, shaders that write only depth or alpha with the mesh's own vertex shader, cloth on things without bones, and the masks
  F and 4.
- Flat pictures use the models' vertex shaders, with and without a depth surface.

## Films, steps and waits

- **Hook the picture step only when it is longer than one refresh,** remember exactly what you put there, and give the game's own bits back at 30. A
  hook that goes by "2 refreshes" doubles the step of `OCC_*` films at 30.
- **The main thread never sleeps:** when nothing is due it calls a busy delay (Half-Blood Prince 0x82567AD8 from the scheduler 0x82553EB0). Left
  alone; what it costs is not measured.
- **EndTiling without BeginTiling** happens 2 to 3 times around each film and load in Half-Blood Prince, not only after a long stop: the byte
  0x82A2005B ("tiling is open") stays set, why is not proven. The hook leaves out an End that has tiles (+12748) and no surface (+12724).
- **A stream of zeros** (a sparse copy of the disc) stops the game far from the cause: the sound parser reads empty blocks until the allocator is
  full.

## Picture

- Scene of 1 sample (Order of the Phoenix) or 2 (Half-Blood Prince), cleared through a layout with 4: the [platform
  page](../platforms/xbox360.md#72-edram-layouts) has the rules, and what they mean for
  [Anti-Aliasing](../platforms/xbox360.md#61-anti-aliasing-count-the-samples-of-your-scene).
- Half-Blood Prince draws in two tiles side by side; draws for the right one only were lost at first.
- A buffer of 1280x736: Order of the Phoenix programs the console's scaler to 1280x720, Half-Blood Prince never does.
- Nine small shadow pictures in the middle of the scene (Order of the Phoenix, Grimmauld Place) cut its pass:
  [open](../platforms/xbox360.md#37-passes-and-waits-between-them).

## For the next game on this engine

1. The engine already separates the world's fixed step from the pictures: look for it before scaling any time.
2. Find hooks by byte patterns and call chains between builds of the same engine.
3. Vibration: Half-Blood Prince's broom lesson sends it; no scene of Order of the Phoenix was seen to.
4. **Chapter jumps for tests:** change the name at the first step of the chapter loader (0x822C28A0, 0x8240FDE0 in Order of the Phoenix), not in the
   save.

## Games on this engine

| Game | Page | Public repo |
|---|---|---|
| HP5 Order of the Phoenix | [page](../games/hp5-order-of-the-phoenix-x360.md) | github.com/sanyokkua/hp5-ootp-x360-port |
| HP6 Half-Blood Prince | [page](../games/hp6-half-blood-prince-x360.md) | github.com/sanyokkua/hp6-hbp-x360-port |
