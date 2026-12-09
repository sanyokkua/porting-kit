# Need for Speed III: Hot Pursuit (PS1)

| | |
|---|---|
| Platform | PlayStation, see [PS1 notes](../platforms/ps1.md) |
| Engine | EA Seattle NFS II engine, one generation on: [ea-seattle-nfs2](../engines/ea-seattle-nfs2.md) |
| Region / edition | USA, SLUS-00620 (image SHA-1 not cross-checked with Redump) |
| Built on | the NFS1/NFS II port's recompiler and runtime ([nfs1-ps1.md](nfs1-ps1.md), [nfs2-ps1.md](nfs2-ps1.md)) |
| Public repo | `[nfs-classics-ps1-recompile](https://github.com/sanyokkua/nfs-classics-ps1-recompile)` (third game, folder `games/nfs3/`; repo private on 2026-12-06) |
| Latest release | none; version 0.0.7 (all five PS1 games) built 2026-12-06, not published |
| Port type | static recompile of the PS-X EXE plus its front-end overlay (2,434 functions, 46 jump tables, 0 problems); the shared multi-game installer |

## Disc and executable facts

- Image: 1 data track MODE2/2352, 224,690 sectors, **no CD audio**; 781 files.
- Executable `SLUS_006.20`: 1,144,832 B. **Overlay** `FRONT.BIN` (front end) 224,240 B, loaded at `0x80010008`, as in
  NFS II (2,156 of 2,167 internal calls land on function starts). Both checked by SHA-1 at install.
- PsyQ `sys.c 1.129 1996/12/25`, libcd `bios.c 1.86 1997/03/28`, "PS-X Control TAP Driver Ver 3.0"; memory card file
  `BASLUS-00620`.
- Music streamed from data files: `ZZMENUn.MUS`/`.MAP`, `ZZSHOW.MUS`, `ZZCREDIT.MUS` in the front end, the track's
  `.TRM` stream in a race. Movies: `/MOVIES/*.XA`. App icon: `ZZTITLE.PSH` entry `back` (16-bit, 512x256).

## Bring-up (2026-12-05, one day on the NFS II stack)

| Blocker | Fix |
|---|---|
| Menus jump into zeros at `0x80010008` | `FRONT.BIN` overlay in `recomp.json` |
| Crash at boot: unknown A0 calls | HLE BIOS A0 `index`/`strchr` (0x1c/0x1e), `rindex`/`strrchr` (0x1d/0x1f) |
| Menu screens empty, code interpreted | `setjmp` return point `0x800cc6f4` seeded |
| Menu dispatch interpreted | jump table `0x800f0388` with its base in `s7`, set far away: `recomp.json` `"jump_tables"` |
| Road drawn as a blue checkerboard | A0:24 `strstr` missing (track texture names not found) |

## Timing, 60 fps and 16:9

- Race loop `0x8009c4e8` runs step `0x8009bf24` at 64 per second (2 x a 32 Hz timer tick, plus catch-up by VSync count),
  then draws once. A picture costs about 640,000 emulated cycles, more than a field: Original shows 51-64 pictures per
  60 fields, unevenly.
- **60 fps:** the NFS1 method from the start: CPU 4x and GPU 8x faster in the race only, exactly one picture per field,
  placed by time (field end minus 3 steps) with the car and camera state of the two steps around it blended into RAM for
  the picture only. Tick times jitter (the interrupt is taken at the next event poll): fit them to a line.
- **16:9:** the NFS II way: row 0 of the camera matrix (`0x800f7ab4..bc`) scaled by 3/4 for the race picture only.

## Test pass (2026-12-06, scripted runs, no hand play)

- Reached and working: intro movies, every options screen, memory card save/load across restarts, single race, Hot
  Pursuit, tournament and knockout start, practice set-up, pause menu (sliders, restart, quit), race summary, attract
  demo, software renderer, 16:9 and 60 fps.
- Menu music stops while the Memory Card screen is open and comes back after it (the game stops its music stream for
  the card); not compared with a console.
- The Credits screen waits for Right on each card; not compared with a console.
- At hardware 4x, JINC2, MSAA 4x, 16:9, 60 fps (M1 Pro): a new picture on all 4,502 race fields, 0 audio underruns; GPU
  waits over 10 ms only on the first run (shader compiles) and at two menu screen changes (15-20 ms).
- NeGcon: twist steers by degrees; I accelerates, II brakes/reverses (NFS1 is the other way round).
- Not reached: a finished lap with real times, cop chases seen in Hot Pursuit, split screen, link cable.

## 60/120 fps and pause (2026-12-09)

- NFS III still uses its own copy of the frame-rate plan, so its picture order is not labelled in the trace (open). Its pause menu redraws about 7.5 times a field, so an FPS readout must count shown pictures. Late hosts repeat the last picture; one lag per frame-rate row.
