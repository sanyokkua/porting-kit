# Harry Potter and the Deathly Hallows, Part 1 (Xbox 360)

| | |
|---|---|
| Platform | Xbox 360, see [Xbox 360 notes](../platforms/xbox360.md) |
| Engine | EA Bright Light (not the OotP/HBP engine): [ea-bright-light-hp7](../engines/ea-bright-light-hp7.md) |
| Region / edition | USA (En/Fr/De/Es/It), XGD2 |
| Built on | the [HBP](hp6-half-blood-prince-x360.md) tree (platform stack only; forked 2026-11-27), `SB_GAME=hp7`, program `hpdh1`. HBP's hooks were removed at the fork |
| Public repo | github.com/sanyokkua/hp7-dh-part1-x360-port |
| Latest release | v0.1.1, 2026-11-28 (Part 2 backports, help-text fix). v0.1.0, 2026-11-28 |

## Disc and XEX facts

- ISO: 242 files, 6,856,739,857 bytes, XGD2 (game partition at 0xFD90000). Extract with `extract-xiso -x <iso> -d <dir>`
  (options before the image name), then rename the folder to `files`.
- `default.xex`: 4,923,392 bytes, SHA-256 `6501874d...b335471e` (truncated), title **454108F9**, media 17BE1865, version 4,
  encrypted, **basic** compression. Compiler VS2010 (16.0.10224), XDK 2.0.11775.
- Image 0x82000000-0x825B0000, entry 0x82279740; `.rdata` 0x82000400-0x820A38AC, `.pdata` 0x820A3A00-0x820B5008, `.text`
  0x820C0000-0x823B4244, `.data` 0x823C0000-0x82500138.
- Audio: `Deathly_Hallows.pck`, `DH1_Streamed.pck`, `DH1_<Language>.pck`. Kinect: `kinect.xex`, `kinect/` (not ported, but in
  the install manifest so the disc check covers the whole disc). PIRS packages: `AvatarAssetPack`, `database.xmplr`,
  `nuiidentity.bin.be`, `nxeart`.
- 174 imports (43 XAM), none new; 9 stubbed: `KeInitializeDpc` (now implemented), `KeInsertQueueDpc`, `MmMapIoSpace` (never
  called), `NtReadFileScatter`, `ObCreateSymbolicLink`, `ObDeleteSymbolicLink`, `RtlFreeAnsiString`,
  `RtlUnicodeStringToAnsiString`, `XexGetProcedureAddress`.
- Install manifest: 240 files, 6,845,974,125 bytes (`$SystemUpdate` left out).
- CRT helpers: savegprlr 0x82355860, restgprlr 0x823558B0, savefpr 0x82355EE0, restfpr 0x82355F2C, savevmx 0x8235AD40/0x8235ADD4,
  restvmx 0x8235AFD8/0x8235B06C.

## Recompile (XenonRecomp patches 0016-0020)

VS2010 jump-table forms (60 found; the rest added by a missing-tables script), 18 new opcodes (first recompile: 966 FATALs),
CTR branches out of a function as conditional tail calls, `bdzlr`/`bdnzlr` not ending a function (CRT `memset` `sub_82355E40`),
and speed patches (`cache_registers`, `tso_exempt`, inlined save/restore). 11 leaf functions with jump tables found by a
leaf-bounds script. Result: 0 FATAL, 57 files, 69 MB after the speed patch 0020 (re-measured 2026-11-28; an earlier 102 MB reading was
wrong); full build 32 s wall on 10 cores;
`ctest` 95 of 95. `tso_exempt` has 12 functions (matrix multiplies, CRT `memcpy`, dequantize, mesh interpolation, CRT math,
box corners, min/max, compare/clamp): each pure math or copy, no spin loop, no integer flag store.

## Hooks and addresses (in `runtime/game/hp7/`)

| What | Address |
|---|---|
| D3D `SetRenderState_PresentInterval` (device +13808) | `sub_82280BD0`; called once at device creation (`sub_820DE618`, 0x820DE7D4) with TWO |
| `SynchronizeToPresentationInterval` -> `sub_822853B0(device, 0)` | `sub_822857D8`. **The present hook point** |
| Swap (only `VdSwap` caller); game present | `sub_822857E0`; `sub_820DBE88` (0x820DBF9C) |
| Flip handler / vblank handler | `sub_82285158` / `sub_82285038` (via `VdSetGraphicsInterruptCallback` -> `sub_8228A938`) |
| Real-time clock / game clock; update; stopwatch | 0x824A9A10 (main loop `sub_8226F7F8`) / 0x824A9A60 (`sub_82268C50`); `sub_821504A8`; `sub_820FE538` (dt at +72 s, total ms +48) |
| VP6 player frame / movie stop | `sub_8225D190` (player `[0x823E7FCC]`; +496 open stream, +644 frames decoded) / `sub_8225CEC8` (`lr 8226BBF8` = natural end) |
| Fatal halt (loops `Sleep(1)`) | `sub_8226F758` |
| Out of memory | `sub_820FA1D0`; heap manager 0x82455DB0 (object at `+8+4*index`: +0xC size, +0x10 base, +0x14 used) |
| Heaps | 0 virtual (remainder), 1 the 288 MB physical arena, 5 64 MB, 9 Wwise's physical |
| Wwise init / worker / thread wrapper | `sub_822B4D38` (from `sub_8213F2D8`) / `sub_822C7DD0` / `sub_822C3138` |
| Wwise allocator: Malloc / Malign / Free; pool table; audio frame | `sub_8231C5C8` / `sub_8231C668` / `sub_8231C6F8`; `[0x824F655C]` (80 B per pool, TLSF at +64); `sub_822C1570` |
| Wwise random container info / bit-array accessors / pick | `sub_82318CC0` / `sub_82318A90`, `AC8`, `B00`, `B40`, `B90`, `BC8`, `C00` / `sub_822F5590` |
| Save loader | `sub_8215A1C0` |
| Region check | `sub_8226F378` / `sub_8226F4D0` |
| D3D `GetData`; light query ring (count +640, index +644, 20-byte entries) | `sub_82287550`; `sub_820E25B0` (reads via 0x820DCF70) |
| XInput pad read / SetState <- vibrator vtable 0x8207F7FC slot 0 | `sub_82278998` / `sub_822789A8` <- `sub_823510C8` <- `SetVibration` `sub_82350BE8` <- pattern player `sub_82350F48` |
| XAudio XMA: kick / read-back / clear / context array / `0x606` reader | `sub_8236D8B0` / `sub_8236D740` / `sub_8236CF18` / `sub_8236CEB8` / `sub_823AE370` |
| Render worker / scene pass | `sub_82144DA8` (main waits `sub_82144CC8`, 0x8226B138) / `sub_820C2010` |
| Core-spinning thread `g21` | entry 0x8227B2F8 (`g19` in menus) |
| Dynamic vertex ring | three 1 MB buffers 0x0AC20780 / 0x0AE30880 / 0x0B040980, written by `sub_82355910` (memcpy) from render worker `g13` |
| Shadow cascades | 3 x 1024x1024 in one D24S8, resolved to a 3072x1024 `k_24_8` texture at 09B27000 (+0x20000 per cascade); EDRAM base 0x4C0, 1x, pitch 1040 |
| Lens-flare occlusion | 17 one-point draws a frame, reports at 0x076B3xxx; flare sprites `vs_8ecf0dd8bfef6e10`, test draws `vs_12047e14007765e9` |
| Strings | audio event `Skip_Cutscene` 0x82027998; debug flag `SkipSelectStart` 0x82028438 |

## How the bugs were found

- **Boot** (no game hooks needed; the 3 stops were generic kernel bugs): temporary `PPC_FUNC` probes (never committed), a
  helper that gives the `.pdata` function holding an address and its `bl` callers, a probe generator that hooks every
  direct callee of a function and logs those returning anything other than 1, and `NFSMW_TRACE=1`.
- **Combat crash after 3-4 min** (the `memset` bug): ruled out first: same-core concurrency (a per-processor lock),
  `SB_GUEST_TSO`, the XMA software path, LL/SC ABA, GPU-thread stores into Wwise's heap.
- **Glitch reports** ("(A) Talk" prompt, tunnel bands, wedding overexposure): compared with Xenia Canary and PS3
  reference shots, by luma percentiles (median 42 vs 48, p99 248 vs 254): all the game's own.

## Frame pacing and 60 fps

30 fps is the present interval TWO set once at device creation, not a 1/30 timestep. Hook (`frame_time.cpp`, rule in
`frame_time_rule.h`): in `sub_822853B0` swap TWO for ONE while Gameplay Frame Rate is 60 and no VP6 frame came in the last
250 ms. At Frame Rate 30, ONE is always used (TWO there gave 15 fps). The movie player has one frame per game frame (a 77.5 s
movie took 40.2 s at 60 before the movie rule). Frame Rate row hidden.

## Problems found and fixes

| Symptom | Cause | Fix |
|---|---|---|
| Bus error at guest 0x4C on Game_Load, 1.8 s in | `NtResumeThread` never wrote the previous suspend count; garbage (-1) made the wrapper close Wwise's worker; a loader used its freed singleton | write the previous count |
| No frame; main waits in the sound engine | Wwise wait-any on an XNotify listener that was not waitable | waitable `XamListener` |
| "Out of Memory ... heap 0" halt while loading | heap 0 sized from `MmQueryStatistics`; the runtime's 64 MB heap counted as the title's | available = 512 MB less kernel and title pages, runtime heap left out |
| Crash or hang after 3-4 min of combat (10 of 10 runs) | recompiled `memset` left the last 1-2 bytes unset; Wwise random-container bit arrays kept stale bits; bits past the block overwrote TLSF headers in pool 4 | XenonRecomp 0019: 2 of 2 runs of 490 s clean (unpatched: crash at 243.9 s) |
| "Load Failed. The save file appears to be damaged" | `XamContentGetCreator` ignored its XOVERLAPPED; the loader takes anything but 997 as failure | complete the overlapped, return 997 |
| 8-14 fps for 10 s entering the road chase | full waits for each new pipeline after a loading screen; cold MoltenVK 100-600 ms each | wait budget 50 ms a frame, 100 ms in all (worst wait 1521 to 51 ms) |
| XMA voices silent | XAudio drives XMA through MMIO registers (kick 0x650 at 0x7FEA1940 + 4*(index/32), lock 0x690, clear 0x6A0, context array 0x600) that were plain memory | MMIO hooks; 108,865 and 121,629 frames decoded in two 490 s runs (0 before) |
| Picture 10% too narrow | 1152x720 front buffer, scaler source 0x048002D0 to output 0x050002D0 | show a buffer of the scaler's source size at the output's shape |
| British English text on a USA disc | `XGetGameRegion` answered 0x03FF | USA answers 0xFF |
| Pop-in at the Burrow, 300 "draws skipped" for 40 s | draws wait for pipelines; cold compiles median 763 ms, p90 2.6 s | warm-up list: 0 draws skipped on a warm cache |
| Black screen 12-22 s at boot, 4 of 17 boots | `vkCreatePipelineCache` compiled every Metal library on the command processor's thread | cache loaded on its own thread: 0 of 40 boots |
| 60 fps reached only 44-52 | dispatcher woke every guest thread on every release (main thread 48% in `psynch`) | per-wait condition variable: dispatcher sync 9 of 19.2 ms to under 0.5; 1x 60 fps |
| Star-shaped lens flares through walls (60 fps, 2x) | game reads each light query once, two frames after Issue, and ignores the return value; `GetData` turns a pending query into 1 sample; at 2x the END report landed 30-40 ms late | provisional END report (last count, overwritten when the real one lands) |
| Hard-edged shapes sliding with the camera at night | cascades kept each other's depths: the split clear (4x rectangle at pitch 520 + 1x rectangle) was refused because alpha test was on, though a depth-only draw runs no pixel shader | `Draw::pixelShaderRuns` (GPU 12.7 to 13.4 ms at 1x) |
| Tent spot lights and coat shadows slid | `param_gen` unimplemented | `gpu/param_gen.h` (did not fix the night shadows above) |

## Performance (M1 Pro, wedding save, Gameplay Frame Rate 60)

Method: per-frame CPU / GPU / sync, fix the first bottleneck, repeat. `sample` slows the game (30-45 fps) and made the main
thread look 99% busy.

| Internal resolution | fps |
|---|---|
| 1x | 60 |
| 1.5x | about 60 |
| Auto (2x) | 38-50, GPU-bound in heavy scenes |

1. Dispatcher fix: main thread 52 to 60.0 fps at 1x.
2. Repeated resolves skip their copy (0.75 ms at 2x); a resolve covering a page or texture whole needs no refill (2.6 ms at 2x).
3. Recompiled code: main thread 9.1 to **5.2 ms** a frame. The `ldapr` loads under `SB_GUEST_TSO` cost about 3.5 ns each; the
   4x4 multiply took 245 ns a call (66 without TSO). `tso_exempt`, hidden symbol visibility (stubs 112 KB to 7.7 KB) and
   inlined save/restore did the rest.
4. The guard stall at 1.5x/2x is back-pressure (`g13` stores into the vertex ring while the GPU reads it), not a bug.

GPU at 2x: scene passes about 8.5 ms, scaled colour resolves about 0.3 ms each, draw clears about 0.9 ms. A blit cannot copy
the target into the scaled texture: DH1's colour resolves swap red and blue.

## Settings overlay rows shipped

As the other Xbox 360 HP ports ([OotP page](hp5-order-of-the-phoenix-x360.md), [settings overlay](../settings-overlay.md)),
except: no Frame Rate row; **Gameplay Frame Rate** (30 original / 60; levels and menus; cutscenes and movies stay at 30). Skip: **Start or Back
skips a cutscene** (the file layer answers the player's next read with EOF, so the movie ends its normal way; not for the
`E3_logo` nor the title's `01_`-`06_` movies; a press in the first second or from before the movie opened is ignored). The game has no skip of its own; there are no in-engine cutscenes.

## Verified

Scripted: logos, autosave notice, title, New Game, difficulty, loading, the Malfoy Manor cutscene and Seven Potters sky chase,
menu music, voices, effects, VP6 movies, autosave, a PS4 pad, Continue from the road-chase save. DMG 12.4 MB;
`dmg_no_game_code` passes (717 files, 261 known hashes, 1024 code windows); clean install 31 s. A 35-minute play at 2x/60 (sky
chase, road and tunnel, the Burrow, wedding, London, the cafe, Grimmauld Place, the Forest of Dean substation): no rendering
issues, 38-50 fps GPU-bound, long hitches were loads. The SDR tone matches Xenia Canary's; "(A) Talk" in the chase, yellow
bands in the tunnel walls and the wedding's white overexposure are the game's own.

## Open

- Auto (2x) stays under 60 fps in heavy scenes (GPU). Ideas not done: a colour version of the deferred shadow resolve, draw
  clears as `DONT_CARE` loads, shader cost of the 111-draw pass, one value for the 6 depth blits a frame.
- Thread `g21` spins a whole core in every state; `nfsmw-cp` uses 30%: looks like a polling wait.
- Vibration: the game's rumble reaches the pad (audit after the DH2 backports: 803 times); a real pad's motors are
  untried. No Language row (the game reads only config 3/0x000A and 3/0x0009; a French answer loaded
  `DH1_French.pck`). Kinect not ported.
- Tunnel texture sharpness versus console unconfirmed (suspects: per-axis gradient exponent, 16x anisotropy default).
- One frame of block corruption at a story movie start after a loading screen, seen once in a tester's recording, not
  reproduced.
- XMA: Xenia puts `loop_subframe_end` at dword 1 bits 12-13, this runtime reads bits 14-16 (no hardware loop used so
  far); register 0x606 (CurrentContextIndex) stays 0; not checked by ear.
- `MmMapIoSpace` is still a stub (called only when a voice-header flag is set; never seen).
- Back+Start opened during a cutscene can let Start reach the game first and skip the cutscene.
- Not checked: whether the game counts frames instead of time anywhere at 60; the other 45 movies' skip; chapters beyond the
  Forest of Dean. **Check that the cutscene's sound stops on skip** (DH2 found its Start/Back skip left the sound playing).
