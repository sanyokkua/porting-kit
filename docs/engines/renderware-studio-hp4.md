# Engine: RenderWare Studio + EA UK libraries (Harry Potter and the Goblet of Fire, Xbox, 2005)

Called "HP4" or "GoF". Platform: [Xbox](../platforms/xbox.md). See also [top issues](../top-issues.md),
[settings overlay](../settings-overlay.md), [release and installer](../release-and-installer.md).

## Identity (checked in the binary)

- **RenderWare Studio game framework**, not the classic RenderWare Graphics scene graph: `RWS::`,
  `RenderWare::ClassFactory`, `RenderWare::CSeqProcessor`, `RWS_DESIGN_LEVEL`, `rwID_*` chunk ids, `.str` RenderWare
  streams (first chunk `0x71C`), "Core built at Aug 12 2004". No `RpWorld`, `RpClump`, `RpSkin`, `Rt*`.
- EA UK packages (`eauk_*`): `eauk_shadercore` + `eauk_renderframework` (rendering, `.xsh`/`.xpm`), `eauk_lion` (effects,
  particles, post), `eauk_rcmp` (VP6 video), `eauk_gameframework`, `eauk_apt_auxiliary`.
- **Havok** ("Havok Prime", `hkWorld`, `hkMopp*`), **Apt 0.19.03** (PoA has 0.14), RealCore 6.27 `big_vfs`, EA UK's "Tb"
  audio library (also in [PoA](ea-uk-tb-hp3.md), whose engine is EA UK's in-house one), LIBCPMT, TLS.
- Shares only 2-4% of `.text` with PoA, all SDK/CRT/audio. **No PoA game hook carries over.**
- The 360 games [OotP and HBP](ea-uk-x360-hp5-hp6.md) use the same `eauk_*` package family; OotP's RealCore is the same
  6.27.01 (HBP's version not checked).

## How to recognise it

A disc with only a few files: `default.xbe`, `data.big` (`.str` streams named by GUID), `music.big` (`.mus`), `movies.big`
(EA VP6 `.vp6` + `.asf` audio + `.stf` subtitles), `speech.big` (`.sdt`). Logo movies have no `.stf`, so a failing
`AVea.stf` open is normal. Title id `0x45410077`, all XDK libraries 1.0.5849.

## Subsystems that mattered

| Subsystem | Notes |
|---|---|
| RWS message system | string-hashed events (FNV); `LinkMsg` and a dispatcher that walks a handler list and calls `handler->vtbl[1]` |
| Clock | a nominal 100 Hz tick thread; it measures ~88 Hz because each wake re-arms a one-shot -10 ms timer (host wake latency adds to every period). A separate audio-synced movie/game clock absorbs it |
| Frame pacing | Present asks for 1 vblank and the game moves by real time: **no frame-rate hook needed** (same camera place at 30 and 60) |
| Widescreen | the game's own: aspect constant 16/9 is used when the present flags include widescreen. No 2D re-layout (menus and HUD are 4:3 art stretched, as on a 16:9 Xbox); movies stay 4:3 |
| VP6 player | update function holds a playing flag; clearing it ends the movie through the normal path |
| Worker job threads, save scan thread | save scan starts after Start |

## Hook patterns

- Movie open (thiscall, names like `AVea.VP6`): Skip Logo Movies and "No level movies".
- VP6 player update: Skip Cutscenes on Start/Back. **A skip must end the movie the way the game ends it** (same flags and
  return value), not call the teardown: the movie's owner runs it too (double release froze the loading screen).

## Lifter and kernel gaps this engine exposed (fixed; apply to other Xbox ports)

| What | Symptom | Fix |
|---|---|---|
| SSE compare predicates (`cmpltss`, `cmpnleps`...), `ldmxcsr`/`stmxcsr`, SSE2 word ops, `pxor`/`pand`/`por` on xmm, 4-lane `sqrtps`/`rsqrtps`/`rcpps`, MMX `pmulhuw` | unimplemented op or silent comment | lifter additions with tests |
| `jcc` into another function's body | "ret N" stub, esp off, handler `0xFFFFFFFD` | function alias pass |
| Audit seeds that fall inside function bodies | the above | removed |
| `NtSetTimerEx` empty stub | clock stuck, logos wait for timeout | periodic `SetWaitableTimer` |
| Callback after `ret 4`; skipped indirect call leaving esp 8 high | movie-player crash (`this` = a vtable) | seeds; immediate scan accepts `ret N` |
| No drawable while the display sleeps | scripted runs got no screenshots | offscreen compose in `present()` |
| DMG test sampled 64 windows | a 16 KB `.text` slice passed | 1024 windows |

## Lessons for the next port on this engine

- **Measure before fixing** (flips per second, frame-pointer changes, screenshots every 0.2 s with a hash, the source decoded
  by ffmpeg). Three of the first reports had a cause elsewhere: heavy settings (4x + ambient occlusion gave ~43 fps with
  uneven 60/30 pacing), a texture hash that missed dark-scene VP6 frames, and a hook that double-released an object.
- Linear textures must be hashed in full (VP6 frame changes missed by a 256-dword sample).
- `present()` must lay out in the drawable's own size: SDL resized for full screen between reading `drawableSize` and
  `nextDrawable`, leaving small first frames.
- Do not infer widescreen support from a HUD icon: check the aspect constant and its reader.
- Scripted runs are timing-sensitive: one at a time through menus; a pad press shorter than the game's poll interval is
  lost during loading (hold 400 ms). Scripted runs render offscreen, so full-screen and drawable bugs show only in real runs.
- **Dispatcher crash (handler `0xFFFFFFFD`)** was a bad seed, not game code: an audit seed at a loop head split a function,
  its `je` into the second half became a `ret 16` stub that skipped four pops, and a caller computed `this - 4` from
  esi = 1. Found with temporary hooks: a bad-handler check in `LinkMsg`, then callee-saved and esp-delta checks around
  callees (the callee that returns with esp off is the bug's frame). 118 of 123 stub-audit seeds lay inside function
  bodies; never seed inside a body. A trusted seed was also rejected as "mid-instruction" (disassembler fixed).
- The crash report names the faulting host pc (`sub_X + off`): a leaf or tail-called lifted function has no frame of its
  own in the backtrace.
- Telling the game it has a 4:3 TV unless Widescreen is on (`RECOMP_WIDESCREEN` default 0) started here and was copied to
  HP1, CoS and PoA, where Fit had stretched the picture.
- Some pages on game wikis carry prompt-injection text: do not feed them to an agent.

## Games on this engine

| Game | Page | Public repo |
|---|---|---|
| HP4 Goblet of Fire (Xbox) | [page](../games/hp4-goblet-of-fire-xbox.md) | github.com/sanyokkua/hp4-gof-xbox-port |
