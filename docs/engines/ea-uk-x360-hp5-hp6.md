# Engine: EA UK, Xbox 360 generation (Harry Potter: Order of the Phoenix and Half-Blood Prince, 2007-2009)

Both games link as `hp_unity_f.exe`, use the same archives and the same engine. Platform: [Xbox 360](../platforms/xbox360.md).
See also [top issues](../top-issues.md), [settings overlay](../settings-overlay.md),
[release and installer](../release-and-installer.md).

## Identity (checked in the XEX, not from the web)

Web sources call it "RenderWare" or "Bright Light Halogen". Neither is right as stated. The decrypted XEX shows **EA UK's
in-house engine, the same package family as [Goblet of Fire](renderware-studio-hp4.md)**:

- `eauk_shadercore`, `eauk_lion`, `eauk_renderframework`, `eauk_gameframework`, `eauk_framework`.
- `RenderWare::EventHandler` (string-named messages): the only "RenderWare" left. No `Rp*`/`Rw*` scene graph, no `RWS::`.
- `rw::core::filesystem`, `rw::core::BigHandler` (BIGF archives), `rw::audio::core`. Audio differs: OotP mixes in
  software and uses **no XMA**; HBP drives XMA through its `XMA*` imports (about 600 enables in 335 s).
- RealCore 6.27.01, Tb audio (`TbMapStreamer`, `TbSoundManager`), Havok, `EA::Jobs` job threads, "Trinity" framework
  (`HPTrinityCore`, `TrinityCamera`).
- Not the engine of Deathly Hallows: [ea-bright-light-hp7.md](ea-bright-light-hp7.md).

## How to recognise it

BIGF `.big` archives (`data.big`, `data2.big`, `movies.big`, `music.big`): `.rpk` packages with chunk headers
(STRM/AGRP/GHDR/ASET), `.sdt` speech, `fingerpr.int`; paths like `chapters/<c>/zones/...`; VP6 movies in `movies.big`; one
`.mus` music stream. Basic XEX compression. Linked as `hp_unity_f.exe`.

| | OotP | HBP |
|---|---|---|
| Title id | 45410819 | 454107FA |
| `.text` | 0x82110000-0x826EB9C4 (6 MB) | 0x821E0000-0x8276BC74 |
| XDK | | 7776 |
| World step | 20 Hz (50 ms) | 25 Hz (40 ms) |
| Audio | `rw::audio`, software mix, no XMA | XMA through the `XMA*` imports |
| Display scaler | the game sets 1280x736 -> 1280x720 | never set (`VdInitializeScalerCommandBuffer` not called) |
| Extras | | `saves/` on disc (135 chapter checkpoints, 14,056 B each), `.XBMOVIE` section, 23 more imports |

D3D and XAPI are the same library builds at other addresses. Most functions do not match word for word: find hooks by
unique byte patterns and call chains, not whole-function hashes.

## Subsystems and engine-wide hooks

| Subsystem | Notes |
|---|---|
| World and picture clocks | the world (and Havok) runs at a fixed step; pictures are drawn between steps on a picture clock whose step is "vblanks per picture" (2 in levels, 1 for VP6 movies) / 60 Hz. The 30 fps lock is **D3D present interval TWO** from that 2 |
| 60 fps option | hook sets present interval ONE and a one-vblank picture step; game speed unchanged (measured at 30 and 60 fps) |
| `GetExitCodeThread` (XAPI) | reads KTHREAD+0x140; without a hook the main thread spins in `SwitchToThread` after the attract movie |
| EndTiling without BeginTiling (HBP only) | after a long host stall HBP's engine skips BeginTiling (pass flag 0x400) but still calls EndTiling: guard it. OotP did not need the guard |
| VP6 movies | decoded by the game |
| Saves | autosave prompt; save copy works with a save-from override |

Hook addresses per game are on the game pages ([OotP](../games/hp5-order-of-the-phoenix-x360.md),
[HBP](../games/hp6-half-blood-prince-x360.md)).

## On the kit's own Xbox 360 layer (from 2026-12-25)

The lessons further down were learned on the earlier runtime. What changes on the kit's layer; "read" means read in the program, not seen in a run:

- **Translation needs no lists by hand.** `tools/recomp/analyse.py` finds every function and jump table, leaves exception data alone, and keeps `memset` whole.
  OotP: 42,831 functions, 498 tables, no branch without a target. The old exception ranges, hand tables and extra entries are not needed.
- **Shaders are all on the disc, ready to compile ahead.** OotP: 215 containers (`102A11xx`) inside `default.xex`, 4 vertex and 211 pixel, each with its source name
  (`...eauk_shadercore...updb`); none in its 597 packages. HBP keeps its pixel shaders in `shaders.rpk`. Look for `.updb` in the program first.
- **Packages:** `.rpk` is RefPack: bytes `15 FB`, unpacked size as a big-endian u32, then the stream, which starts with `STRM`. BIGF index: big-endian offset, size, name.
- **30 and 60:** the picture step and the present interval change together. Films named `OCC_*` keep "2 refreshes per picture" and shorten only the step (read), so a hook that
  goes by the refresh count alone would double their step at 30. The picture step must never exceed the world step: the scheduler stops the game on purpose.
- **`GetExitCodeThread` needs no hook** (read): the kit's thread object keeps the exit status at +0x140.

## Recompile lessons (Xbox 360, MSVC, C++ exceptions)

- **C++ exception functions:** `.pdata` entries with the ExceptionFlag bit have 8 data bytes right before them (handler +
  data pointer). XenonRecomp decoded them as code, creating overlapping bogus functions and hundreds of "switch case jumps
  outside its function" fatals. An EH-range script turns them into `data_ranges`. Expect this in every MSVC 360 game built
  with C++ EH (the NFS games had none).
- A `0xCC` debug-trap word inside a varargs stub needs a patch allowing `invalid_instructions` inside a function.
- A tail call `b` into a leaf with no function start was silently dropped: make it FATAL and add such targets as secondary
  entry points (this was a deterministic SIGSEGV 106 s into a new game).
- Basic-compressed XEXs: size the image buffer from the blocks, not from `imageSize` (a memcpy overrun on first run).
- **CRT `memset` cut short:** XenonRecomp read `bdzlr`/`bdnzlr` as a plain `blr` and ended the function there, so the
  tail stored 1 byte instead of 2-3. Patch (DH1's 0019): OotP 0015 (`sub_82564170`, 454 call sites), HBP 0016
  (`sub_823FEFB0`, 517 call sites).
- Result: 0 fatal, about 150 MB of C++ in 176-180 files; Apple Command Line Tools clang -O3 compiles it in about 50 s on 8 jobs.

## Rendering lessons

- **Progressive overexposure** (Little Whinging, Patronus tutorial): the scene is 1x, pitch 1280, 8_8_8_8; a 4x MSAA
  pitch-640 rectangle clears it each frame; EDRAM aliasing rules were needed.
- **One-frame vertex explosions at 60 fps:** the write watch opened a whole 16 KB host page while a neighbouring guest page
  still had a GPU read pending (a general runtime bug, about 100x likelier at 60 fps).
- **1-px light line along top/left edges at 2x/3x:** D3D9 half-pixel full-screen quads; snap the edges.
- **3D only in a slanted band:** rect lists with the right angle at v1, plus drawn-clear propagation over the whole
  untiled target.
- **Models blink or vanish, grey wedges:** per-tile bin masks: right-half draws (mask 0xA8) were skipped in tile 0 by
  predicate and in tile 1 by the untiled renderer. A tile-predicate rule fixed it. (A grey wedge first taken for pond water
  was the sky dome showing through the missing draws.)

## Kernel lesson

- **Boot stops after 2 frames** (HBP): a render thread released a semaphore and then took the release back itself, so
  the main thread waited forever. The NT kernel hands a release to the threads already waiting, oldest first: fix the
  runtime's wait order (applied to OotP in 0.1.1).

## Lessons for the next game on this engine

1. Before scaling dt or Havok for 60 fps, find what the world step is tied to: the EA UK engine already separates it from
   the picture rate.
2. Find hooks by byte patterns and call chains between builds of the same engine.
3. A 1280x736 front buffer shown whole gives thin side bars. Log whether the game programs the display scaler: OotP sets
   it to 1280x736 -> 1280x720 and is shown at that shape (16:9, no bars) since 0.1.2; HBP never sets it and is still shown
   whole.
4. Vibration: `XamInputSetState` is passed on. HBP's broom lesson sends rumble and it reaches the pad (overlay audit);
   no tested OotP scene asked for rumble. A real pad's motors are untried.
5. Never copy CMake build folders between repos: the caches hold absolute paths, and a rebuild of the copy compiled the
   source repo's files.

## Games on this engine

| Game | Page | Public repo |
|---|---|---|
| HP5 Order of the Phoenix | [page](../games/hp5-order-of-the-phoenix-x360.md) | github.com/sanyokkua/hp5-ootp-x360-port |
| HP6 Half-Blood Prince | [page](../games/hp6-half-blood-prince-x360.md) | github.com/sanyokkua/hp6-hbp-x360-port |
