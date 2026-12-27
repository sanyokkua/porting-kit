# Need for Speed: Porsche Unleashed (PS1)

| | |
|---|---|
| Platform | PlayStation, see [PS1 notes](../platforms/ps1.md) |
| Engine | Eden Studios (Lyon) own engine (`ed*` functions, `edStream.c`, `.GRP`/`.SCC`/`.PAK` files, Metrowerks overlays); not the EA Seattle NFS engine. Relation to Eden's V-Rally engine unverified |
| Region / edition | USA, SLUS-01104 (data track SHA-1 not cross-checked with Redump) |
| Built on | the NFS1-NFS4 port's recompiler and runtime ([nfs4-ps1.md](nfs4-ps1.md)) |
| Public repo | [nfs-classics-ps1-recompile](https://github.com/sanyokkua/nfs-classics-ps1-recompile) (fifth game, folder `games/nfs5/`) |
| Version | 0.2.0, 2026-12-27 (all five games: Metal renderer, menu and installer of the kit); 0.1.0, 2026-12-09, drew with SwanStation on Vulkan. Notes below that name SwanStation or MoltenVK are about 0.1.0 |
| Port type | static recompile of the executable plus 17 swapped code overlays (3,471 functions, 55 jump tables, 0 problems); the shared multi-game installer |

## Disc and executable facts

- Image: **15 tracks**: track 1 MODE2/2352 data, tracks 2-15 CD audio (2 s stored pregap each, in their own files). The
  ISO has `AUDIO/1.DA`-`14.DA` entries pointing at the audio tracks. Race music is CD audio; menu music is SPU data
  (`SND/ZIK/DZIK*.GRP`).
- Executable `SLUS_011.04` (378,880 B, t_addr `0x8005A800`, entry `0x8009F838`, gp set at run time `0x800BDE30`).
  PsyQ `sys.c 1.140 1998/01/12`.
- **17 code overlays** `CDEURO/BIN/*.BIN`, each loaded whole with its 0x30-byte Metrowerks "MWo1" header (+4 unique id,
  +8 load address); code starts at +0x40. Shared bases: 14 game-mode overlays at `0x80010000`, `INGAME`/`OUTGAME` at
  `0x80013000`, `GAMEINIT` at `0x801D3800`.
- Memory card file on the USA disc `BASLUS-01104GAME` (the executable also has the European `BESLES-02700*` names).
- App icon: `CDEURO/LOADING/DEBUT.TIM` (16-bit TIM, 512x240); the icon tool reads TIM pictures.

## Bring-up (2026-12-06, one day on the NFS4 stack)

| Blocker | Fix |
|---|---|
| Overlays share load addresses | recompiler "swapped" overlays: functions per overlay (`f_<addr>_<overlay>`), a residency check at dispatch |
| Residency by header words failed | the game writes into the loaded overlay's header (the mode name over the load address); key on two code words unique to the overlay at that address |
| Title froze (GPU timeout, `DrawOTag(4)`) | a DrawSync callback ran nested in another because our GPU finishes a VRAM upload at once; game hook defers the nested call by setting libgpu's "callback due" flag |
| Race load stuck | BIOS B0:0E/0F/10 threads (OpenTh, CloseTh, ChangeTh): HLE BIOS coroutines (ucontext, own host stack each) |
| Race renderer in the interpreter, then a stack overflow | a hand-written primitive renderer jumps through a handler table; the handlers end with `j` into a shared loop below their own start. Handlers seeded (one more installed at run time in INGAME); emitter fix: a function whose code reaches below its entry starts at its entry |
| Jump tables missed | base loaded before a loop (listed by hand); base built `lui v0` / `addiu v1,v0,lo` (finder now follows `addiu D,S,lo`) |
| Leaf functions reached through run-time pointers | seeded per overlay (`"<addr>_<overlay>"` seeds) |

## Timing

- Race: a fixed 1/30 s step per picture (the race clock at `0x800C1CE8` counts pictures), and the race loop does not
  wait for the display. Our CPU/GPU made a picture every 1.4 fields, so the race ran 1.4 times real time. Hook: VSync(2)
  before PutDispEnv while INGAME is resident: exactly 30 pictures per 60 fields, clock in real time.
- A faster emulated CPU or GPU gave 45 pictures a second, not 60.

## Polish (2026-12-06)

| Problem | Fix |
|---|---|
| Wrong textures, models, floating parts in races | the game rewrites 16-bit immediates in its own code (`lui at`/`addiu at` then `sh` into the instruction); psxrecomp finds such setters and the patched ALU instructions read their immediate from RAM (exe 37, INGAME 74 targets; NFS1-4 code unchanged) |
| Windowed crash at race start after that | the loader thread yields (ChangeTh) from the GPU DMA interrupt's DrawSync callback; the kernel abandons the handler, our coroutine resumed it. Now a thread that switched inside an exception returns from it with its TCB registers |
| 16:9 | race camera's aspect factor (0x800b6070, used by 0x80097658 on the view matrix's X row) times 3/4; projection and culling share it, no cut walls |
| NeGcon "brake holds the car" | game logic (II held at a standstill selects reverse); the pad no longer sends L2/R2/L1 for a NeGcon |

## 60 fps, first version (2026-12-06)

Replaced since: only positions and directions are blended now ([below](#60120-and-pause)).

The race picture (0x8004d738) is drawn twice per 30 Hz step: first with the state halfway between the steps, then the
true one, one field apart; the race keeps one step per two fields (2,320 of 2,320 steps headless). The state is found
without listing structures: RAM kept at the last three pictures; a data/heap word is blended only if its change is
smooth over two steps (32-bit, else per 16-bit half), never if a picture writes it (GPU ordering tables) and never in
whole multiples of 256 (packed byte fields). On a 120 Hz screen: 60 game pictures a second, 95.5-98.7% of gaps exactly
2 refreshes; 30.0 steps a second.

## Test pass (2026-12-06, scripted runs, no hand play)

- Reached and working: intro movies, title, main menu, Options, Quick Race on the French Riviera (3 laps) with CD audio
  music, memory card save ("SAVE COMPLETED") and load at the next boot, NeGcon (I accelerates, II selects reverse),
  install from the DMG in a throwaway HOME, `ctest` 6/6 (with a new multi-track disc test).
- Widescreen trial with the GTE hack (projected X times 3/4): near walls cut where the 4:3 view ended (the game culls
  against its own view). Not shipped.
- Not done: other game modes, hand play.

## Lessons (candidates for lessons-learned.md)

- **Overlays can share load addresses.** Detect which one is resident by code words unique to it, never by its header:
  the game may reuse the header as data after loading.
- **Hand-written code with handler tables** (renderers that `j` back into a shared loop) needs every handler as a
  function, and the emitter must enter a function at its start even when its body reaches lower addresses.
- **Check the race clock against fields.** A fixed-step game that does not wait for the display runs too fast on a
  faster emulated machine; pace it where the picture is shown.
- **The HLE BIOS may need threads**: a game can load on a second BIOS thread (OpenTh/ChangeTh).
- **Self-modifying immediates.** A game can store new 16-bit immediates into its own code; a static recompiler must
  find the setters and read those immediates from RAM. Symptom: wrong textures and models, no crash.
- **Generic 60 fps blending can work without knowing the structures**: blend only words that move smoothly over two
  steps; exclude words the picture itself writes (a blended GPU link list crashes the DMA) and byte-packed fields
  (changes in multiples of 256). Bisect bad words by address range on headless dumps.
- **ChangeTh inside an interrupt handler abandons the handler** (it is a syscall); coroutine threads must not resume
  the handler's frames.

## 60/120 and pause

- The pause panel runs inside the picture function, so extra pictures cancelled the pause at 60 and 120 (race clock kept running; Original and a
  speed-up alone paused fine). Extra pictures are gated on the step counter advancing and skipped in a step that changes the pause-state words.
  Headless check, 15,000 fields: 120.0 new pictures per 60 fields at 120, 60.0 at 60, no crash across a switch in the pause menu, a restart or a
  27,000-field demo loop. On a 120 Hz screen: 120 (3x, 16:9, full screen, M1 Pro); 0.1.0 often fell to about 80.
- Only identified matrices (positions and directions, 50 to 70 in a race) are blended, and always put back; history resets at loops, loads, race
  changes and pauses.

## 60/120 equal to Original; "experimental" dropped (2026-12-09)

The 32-44 words that still differed from Original at equal steps were classified (method:
[testing-and-debugging.md](../testing-and-debugging.md#proving-a-frame-rate-mode-equal-to-original)). Two leaks:

- **Field phase.** The 60/120 pace noted the last race picture's field only at 60/120, so after a switch every step ran
  one field early (libcd's command timeout 0x800bab78, `VSync(-1) + 960`, one count apart). Now noted at every rate;
  the step's true picture also sets libetc's VSync state (0x800abce4, 0x800abce0) as Original's `VSync(2)` does.
- **Camera.** The camera runs inside each picture: chase camera 0x80034ba8 (follow state in a controller, race
  0x800d1aac) and 0x80033b34 (motion +0xbc..+0xc0 = position minus the previous picture's). The race step reads the
  view translation and motion in 0x8008ffb4 for the cars' sound values. Extra pictures moved the follow state 2 or 4
  times a step and halved (quartered) the motion. Fix: the controller (0x30 bytes) and camera struct (0xc4 bytes,
  race 0x8011ec08) are saved before each extra picture and put back after it; restoring only the motion words was not
  enough.

Proof (headless, Original / 60 / 120 to race clock about 34,000, 169 dumps each): the four cars' world matrices
(0x800ea70c, 0x800f885c, 0x80104860, 0x80110b38) equal at every dump; the opponents' lap records change at the same
steps with the same values (3 laps and a 4th). What still differs is not race state: two POLY_FT4 per record in four
records (double-buffer parity), sound voice allocation (the same values with the speed-up alone, no extra pictures),
libcd's CD position and libgpu's queue position. Pause, a switch in the pause menu, Restart Race and the demo loop
re-checked; mid-race switch re-checked windowed: 0 back / 0 ahead, clock and scene nodes equal, one voice-table word at
one step at 120. Not covered: the player's own finish and results screen.

## Since 0.2.0

- **Single digits at the left edge at 16:9.** The game parks a panel of 2D digits just left of the picture; drawn narrower, it came into view. 2D that
  lies completely outside the console's drawing area is left out.
- **Faster loading:** 824 fields at 1x (13.7 s), 580 at 4x, 546 at 8x; no repeated reads in 52 files.

## Open

- **Thin light strips in the far road** with Precise Vertices on. They change in every picture, and the rear lights of a car ahead bend; with the
  setting off both are gone. Known: many rows of the road share one console pixel there, and the game projects the road one field before the cars, so
  at pixel (149, 98) of one field the road's corner (13,132 deep) was lost and only a car's point (6,236 deep) was left. Tried, and the strips stayed:
  a place of its own for each depth (it also made new light lines), and keeping the points of all fields of a picture. So the lost point is not the
  whole cause. Until then: Precise Vertices off.
- Motion can be uneven at 60 and 120; the cause is not known.
