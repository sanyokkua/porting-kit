# FlatOut 2 (Xbox)

| | |
|---|---|
| Platform | Xbox, see [Xbox notes](../platforms/xbox.md) |
| Engine | Bugbear's own, shared with FlatOut: [bugbear-flatout](../engines/bugbear-flatout.md). Page of the first game: [flatout-xbox](flatout-xbox.md) |
| Region / edition | USA/Europe disc (one disc, five languages), title id `0x454D0020` (`FlatOut2`), region 0x7, certificate version 0x2 |
| Image / XBE | trimmed xiso, XDVDFS at offset 0, 2,442,461,184 bytes; `default.xbe` 3,428,352 bytes, entry `0x0013216D`, kernel thunk `0x002DF020`. No copy protection (every section hash matches the header, normal media flags) |
| XDK | 5849 (D3D8 15, DSOUND 11, XMV, XONLINES 17, D3DX8, XGRAPHC 9; no WMADEC, no XVOCREC): the XDK hooks of FlatOut and the NFSU ports are found by byte signature |
| Repo | github.com/sanyokkua/flatout-xbox-port (one repo for FlatOut and FlatOut 2) |
| Status | **v0.1.3 released 2026-12-24** (v0.1.0 2026-12-19, v0.1.1 12-20, v0.1.2 12-21) (with FlatOut). Boots, movies, menus, Career, stunts, derbies, saves, settings menu with the game's own pause, Picture 16:9 (Hor+, edge HUD), the game's scan-out gamma, 60 fps (changes the race, off by default), Xbox Live refused offline without closing. Seven play tests (2026-12-17 to 2026-12-19), no open faults |

All facts read from the disc in place and from `default.xbe` (2026-12-16 to 2026-12-18). Addresses are for this XBE only.
Marks: **[read]** from the disc or the code, **[inferred]** concluded, not proven, **unverified** not tested.

## Disc

- Data: `flatout2.bfs` (6,299 files, names hashed), `Data/Songs1`, `Data/Songs2` (FMOD FSB), `Data/Sound`, `Data/Video`
  (52 XMV movies, 1.21 GB). Movies come per region: NTSC 720x480 and PAL 720x576 files [read]; the other letters of
  their names are not decoded.
- Engine strings: the same Bugbear debug path as FlatOut, Lua 5.1 (FlatOut: 5.0), FMOD 3.75, `Data.Physics.*`,
  `TimeStep`, a debug FPS counter, editions US, Europe, Germany. 144 kernel imports (FlatOut: 145).

## Shared library code

Masked byte signatures (26 to 68 bytes) made from FlatOut's XBE found every XDK function FlatOut hooks exactly once in
FlatOut 2 [read]: CRT memmove and SSE memcpy, the D3D fence wait, vblank handler, PGRAPH software method, present,
device create, EnableOverlay, the DirectSound DSP post and lock/unlock, the AC'97 rearm and reset (same code, the
hook's return offsets hold), XInputGetState, the XPP USB driver table, one XNET method reached by pointer. The game's
own engine code also matched: the frustum builder, the two 2D quad queue functions, the track object cull and the timer
read. The particle culler and Lua's `ipairs` (Lua 5.0 only) have no match.

## Lift and boot (2026-12-17)

FlatOut's lifter fixes were enough for 11,540 functions, none failed, 0 stubs into real code, 0 free targets. Four more
problems, all in the shared lifter or runtime:

| Problem | Cause | Fix |
|---|---|---|
| A call into real code stayed a stub | the function start (`push ecx; push edi; mov edi, ecx`) sits after switch tables the sweep decoded into; the seed landed inside an instruction | lifter: `push ecx` followed by a register save counts as a prologue (`push ecx` alone still does not) |
| A switch split in two | a lone `int3` between a `jmp` and the next case was taken as padding | lifter: a lone `int3` is padding only when the next function starts on a 16-byte boundary. FlatOut relifted: 34 wrong splits fewer |
| The loader waited forever at the Dolby movie | the movie reader's "primed" test asks for ring slot 5; reads finish at once here, so the XMV thread passes 5 between two polls | hook: a full current slot also counts as primed |
| Main menu crash; Options changed nothing; first race crashed | a vtable thunk reached only through a pointer after `int3` padding; 10 more functions reached only through Lua tables or callbacks (the Settings `__index` / `__newindex`, `GetValueMin`, callbacks) | seeds. The immediate scanner now checks every byte offset, so overlapping pushes are found |

## Game clock and step lock

- One game loop (state 1 frontend, 2 race) and one frame clock: an 8-frame average over the GameClock timer, the
  remainder added, whole 10 ms steps cut; under half a step it sleeps 1 ms; a frame over 40 ms is cut to 40. The step
  size follows events (40 ms slow motion, normal, 5 ms). The solver runs in substeps of at most 10 ms. Probe run: every
  timer reader reads once a frame at 33.3 ms: the game runs at 30 fps, as FlatOut [read].
- Differences from FlatOut: one frame site instead of two, a fourth counter call site (the average's reset), the
  race's timer on the heap, the twister an object.
- **The race start.** The game resets the frame average as a race begins; that reset keeps the carry and the step
  remainder from the menus and the load, and the loading screen draws from the twister. Two runs with the same seed then
  differed from race batch 0. The port restarts the lock's race clock on the reset, zeroes the remainder and, for
  proofs, reseeds the twister. The load still waits on the host after the reset (sound worker join, loading presents),
  so the race restarts at the next frame-clock tick after it (a recorded race replayed wrongly before).
- **Proof** (seed 1234, scripted pad by race batch, Pinegrove, 8 cars): two runs identical over 3,283 race batches
  (twister, all 8 cars' memory hashes); 99,600 ms of race clock in 2,985 batches = 33.37 ms a batch at 2 vblanks, 100 %
  speed; a 400 ms host stall identical. A recorded race (Desert Oil Field, 4 laps) replayed identical over
  11,540 batches; with a 1.5 s slower load, over 14,513 batches. Recordings made before the race start fix do not
  replay.
- Open: not checked: the pause menu opened during the countdown or the finish (**unverified**); a raw-TSC seed path
  (0x1DF360 -> 0x8CD60) on some game modes (**unverified**).

## 60 fps (2026-12-18)

- One vblank a present instead of two (the shared step lock). Race clock 16.683 ms a frame from batch 300: 100 % speed.
  The race clock moves in whole 10 ms steps at both rates (30 fps: 30 and 40 ms a frame; 60 fps: 10 and 20 ms).
- **The race differs from 30 fps.** With the same pad input by game time, all 8 cars are equal for the first second;
  the twister is apart from the start and the other cars drift within 2 s (5.8 m for the player's car, up to 104 m for
  the others at 30 s). The game draws random numbers once a picture, as FlatOut. Stated in the row's help; off by
  default; taken over in the menus only (a race keeps its rate).

## Picture: Hor+ and the game's own 16:9 (2026-12-17)

- FlatOut 2 has its own 16:9 path (FlatOut has none): `XGetVideoFlags` (the dashboard's widescreen flag) is read by the
  renderer init, the size getter returns 16:9, the cameras pass h/w as the frustum builder's aspect. The builder keeps
  left/right and scales top/bottom, so the game's own 16:9 cuts height (Vert-), shown in shots (the same width as 4:3
  with the top and bottom cut). It is not offered.
- The port reports 4:3 to the game (the flag hook) and the shared Hor+ widens the five seen views (race camera, main
  menu 3D, menu scene, sky dome, and a second menu scene) and squeezes the 2D to the 4:3 middle; the race HUD goes to
  the edges. Hor+ view addresses are in the port repo.
- Race at 4:3 against Hor+ 16:9: race clock, twister and the 8 cars' positions identical over 2,369 batches; the car
  hashes differ from batch 723 by one word, a heap pointer at car `+0x78` that the wider view's allocations move. The
  game's own widescreen flag on or off does not change the race either (2,643 batches). Unlike FlatOut, no particle
  culler had to be pinned (not found in this XBE; a candidate at 0x19A130 is **unverified**).
- Square Pixels row (2026-12-18): on by default (the renderer's behaviour before the row); races identical Off and On
  at 16:9.

## Screen gamma: the game's scan-out ramp (2026-12-17)

In play the sky and road looked over-bright ("like HDR"). It is not HDR: the game renders into 8-bit targets and
the port presents through an 8-bit layer; the game's bloom is drawn by the game and clamps as the NV2A does.

- **Cause:** `Data.Effect.Gamma.xbox` (RGB_Multiplier, RGB_Offset; defaults 1.0811 and -20.68, overridden per track) is
  turned into a ramp and given to `D3DDevice_SetGammaRamp`, which the vblank handler loads into the video DAC's palette
  (flags 0). The Xbox maps every pixel sent to the TV through that palette; the port showed the frame buffer as it is.
- **Measured ramp** (Pinegrove, every 16th level): red 0 6 23 40 57 74 90 107 124 141 158 174 191 208 225 241 255;
  green and blue 0 6 22 38 54 70 86 102 118 134 150 166 182 198 214 230 245. On the Xbox the race is about 10 levels
  darker in green and blue, warmer, and whites stop at 245.
- **Fix:** the shared XDK hook on the palette load hands the ramp to the video layer, and the present shaders apply it per
  level before the Gamma row's look. The Gamma row's Original means this curve. FlatOut loads only the identity ramp,
  so its picture is unchanged. Proof: presented pixels equal ramp(frame buffer) with a mean error of 2-3 levels from
  scaling the shot (5-10 without the ramp). Seeded races of both games identical to before.

## Settings audit (2026-12-18, summary)

Method: throwaway HOME, game files copied to scratch, the seeded race route with a step log (race batch, race clock,
twister, car positions); a changed row is compared line by line with the default run (car addresses and memory hashes
left out, they hold heap pointers); presented shots at fixed race batches.

- **Replay identical** over 2,368 to 2,664 batches: Resolution Scale (4x), Anti-Aliasing, Anisotropic Filtering, Gamma
  (Warm), Master Volume, Show FPS, Picture (16:9, Screen), Square Pixels. Warm: the presented frame is 10.3 levels
  darker on average. Anisotropic Off changes 23 to 32 % of the frame's bytes. **60 fps** is the only row that changes
  the race (above).
- **Rows:** Display mode, Resolution Scale (default: the display's best step, since 0.1.2), Picture, Show FPS, Anti-Aliasing, Anisotropic Filtering,
  Square Pixels, Gamma (Modern is not shot, **unverified**), 60 fps, Master Volume, Keyboard as Controller (partly
  proven: play-test races only).
- **Rows not offered:**
  - **Effects (Bloom).** The game draws its own bloom (its 160x120 glow targets appear as a race loads). The port's
    bloom pass ran in every frame, but the presented frame was identical to the last level (mean difference 0.00): the
    surface it picks is not the one shown.
  - **Detail Distance.** The LOD append at `0x1E0710` is the same code as FlatOut's `0x15ECE0`. All distances x4: race
    identical, presented frames at batches 400, 700 and 1,500 differ by 0.00, 0.02, 0.00 % of their bytes. The far
    objects already keep detailed models within the fog and far plane. `lods.ini` gives only the loose objects'
    ranges (0, 35, 60, 100 m); its static ranges and `plants.ini` are never read. Hook removed.
  - **Reflections.** Cars reflect cube maps loaded with the track; a race creates eight 128x128 targets (likely
    shadows) and two 160x120 glow targets, no six-face cube target. Nothing to refresh.

## Benchmarks (2026-12-18, MacBook Pro M1 Pro, Pinegrove, seeded, throttle held, about 60 s a row)

| Setting | Frames | Peak process memory | Game speed |
|---|---|---|---|
| 1x | 30 fps, p99 34.0 ms, no stutters | 0.26 GB | 100.1 % |
| 4x | 30 fps, p99 34.1 ms, 1 stutter | 0.28 GB | 100.1 % |
| 8x | 29.8 fps, p99 34.5 ms, 12 stutters | 0.34 GB | 99.4 % |
| 4x, 16:9 | 30 fps, p99 34.3 ms, 10 stutters | 0.29 GB | 100.1 % |
| 60 fps, 2x | 60 fps, p99 17.6 ms, no stutters | 0.27 GB | 100.1 % |
| 60 fps, 4x | 59.8 fps, p99 17.6 ms, 12 stutters | 0.28 GB | 99.8 % |
| 60 fps, 8x | 53.3 fps, p99 25.7 ms, 20 stutters | 0.34 GB | 86.1 % |

Older Macs and external displays not measured.

## Play tests

| Date | What | Result |
|---|---|---|
| 2026-12-17 | race 1, recorded | no glitches, sound fine; the replay did not match (the race start fix) |
| 2026-12-17 | race 2 (Desert Oil Field, 4 laps), recorded and replayed | no glitches; replay identical over 11,540 batches. Sky and road over-bright: the scan-out ramp |
| 2026-12-18 | DMG play test: races, a stunt | graphics, sound, races fine. Stunt hung at the launch: a lifter flag-join bug in the bit reader `0x1C6414` (a zero-flag join re-read `ecx` after a load), fixed. Race map road (`0xDE490`, drawn outside the 2D queue) stayed at its 4:3 place at 16:9, fixed with a hook |
| 2026-12-19 | play test 6 (recording): Career, upgrade shop, three races, High Jump, a derby, then Xbox Live | no glitch seen; the app closed at Xbox Live > New Account > YES: the dashboard hand-off (`HalReturnToFirmware(2)`, launch page type 1, reason 7) ended the process. Fixed in the shared kernel: the hand-off is refused, the game stays on SIGN IN |

The 2026-12-18 play test covered the gamma fix and Hor+ races; the stunt and map fixes are checked by scripted runs, not yet by a play test (**unverified**).

## Network (2026-12-19)

- Kernel reports no link (`PhyGetLinkState` 0). The Lua call `CableDisconnected` (`0xF8530`) reads it through
  `0x16F49D` (PhyInitialize, PhyGetLinkState): "disconnected". XOnline logon checks the PHY (`0x27807A`) and fails at
  once (`0x80151000`).
- Main Menu > Xbox Live: SIGN IN lists only New Account. YES to the dashboard question goes through XONLINE's launcher
  `0x273489` (online reasons only, above 5) and XWriteTitleInfoAndReboot `0x12FE2B`; a returning reboot call makes it
  return `RtlNtStatusToDosError(eax)` (`0x12FE67`). XGetLaunchInfo is `0x12FDC7`.
- Multiplayer: Party Mode and Splitscreen only, though the XBE has LAN session code (`CreateLanSession`,
  `StartSearchLanSessions`); whether the menu hides System Link because of `CableDisconnected` is not proven.
- Not reached offline: XOnline's `update.xbe` hand-off `0x273808`, a task poll without a bound `0x26D70C`.
