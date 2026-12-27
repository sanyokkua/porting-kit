# Need for Speed: High Stakes (PS1)

| | |
|---|---|
| Platform | PlayStation, see [PS1 notes](../platforms/ps1.md) |
| Engine | EA Seattle NFS II engine, the generation after NFS III: [ea-seattle-nfs2](../engines/ea-seattle-nfs2.md) |
| Region / edition | USA, SLUS-00826 (image SHA-1 not cross-checked with Redump) |
| Built on | the NFS1-NFS III port's recompiler and runtime ([nfs3-ps1.md](nfs3-ps1.md)) |
| Public repo | [nfs-classics-ps1-recompile](https://github.com/sanyokkua/nfs-classics-ps1-recompile) (fourth game, folder `games/nfs4/`) |
| Version | 0.2.0, 2026-12-27 (all five games: Metal renderer, menu and installer of the kit); 0.1.0, 2026-12-09, drew with SwanStation on Vulkan. Notes below that name SwanStation or MoltenVK are about 0.1.0 |
| Port type | static recompile of the game program behind a loader, plus its front-end overlay (3,512 functions, 52 jump tables, 0 problems); the shared multi-game installer |

## Disc and executable facts

- Image: 1 data track MODE2/2352, **no CD audio**; 652 files. Music, speech and front-end data in EA `.VIV` (BIGF)
  archives; movies `/MOVIES/*.XA`.
- **Boot executable is a loader:** `SLUS_008.26` (30,720 B, at `0x801D0000`) only runs `cdrom:nfs4.exe`. The game is
  `NFS4.EXE` (1,245,184 B, t_addr `0x80010000`, entry `0x800E4C38`). **Overlay** `FRONT.BIN` (281,048 B, front end) at
  `0x80010000`, in the zero region at the start of `NFS4.EXE`. All three checked by SHA-1 at install; the importer
  matches the disc by the loader and extracts `NFS4.EXE` as `game.exe`.
- PsyQ `sys.c 1.140 1998/01/12`, libcd `bios.c 1.86`; memory card file `BASLUS-00826NFS4`.
- No `.MAP`/`.SYM` on the disc. App icon: `ZZZFE.VIV` member `ztitle.psh`, entry `back` (the icon tool reads a VIV member).
- Third-party recomps exist (C#, GPL-3.0; Rust, no licence): used for addresses only, checked on our build.

## Bring-up (2026-12-06, one day on the NFS III stack)

| Blocker | Fix |
|---|---|
| The boot executable is a loader | recompile `NFS4.EXE`; importer `boot_sha1` + `exe_name` + `exe_sha1` |
| Menus jump into zeros at `0x80010000` | `FRONT.BIN` overlay in `recomp.json` |
| Boot hangs in the game's own pad driver | it times the pad port with root counter 2, which never counted: Beetle counts only after a mode write, the game writes none and an HLE BIOS does not either. Entry hook writes the three counter modes |
| Crash at boot: unknown A0 call | HLE BIOS A0:26 `tolower` |
| Hang after loading, code interpreted | 7 switch tables with a far-set base; the finder returned only the `lui` half. Listed in `"jump_tables"` after sweeping interpreted `jr` sites |

## Timing, 60 fps and 16:9

- Race loop `0x800b7a20`, step `0x800b754c` at 64 per second on a 128 Hz root-counter-2 tick, picture `0x800b4170`
  (about 430,000 emulated cycles, less than a field). Original: one picture per step, so on 60 Hz 1 in 15 is never shown.
- **60 fps:** the NFS III method unchanged (CPU 4x, GPU 8x in the race, one picture per field placed by time, car and
  camera blended). Step lag K: the maximum over the last 32 steps (over the whole race it includes the countdown and
  pictures trailed 8.8 steps). Result: exactly 1 picture per field, 1.054-1.073 steps per field, shown camera motion
  change 1.0% (Original 24.0%).
- **16:9:** scaling the camera matrix row did nothing for the chase view; the view builder `0x80085a2c` output
  (camera-space X row in its struct) is scaled by 3/4 in the picture only.

## Test pass (2026-12-06, scripted runs, no hand play)

- Reached and working: intro movies, menus, options screens, single race, camera switch, memory card save and listing
  after a restart (load confirmation reached), software renderer, 16:9 and 60 fps, install from the DMG.
- Title "loading" about 15 s: the game probes both card ports with 1 s timeouts plus a fixed 1.5 s wait.
- At hardware 4x, JINC2, MSAA 4x, 16:9, 60 fps (M1 Pro): a new picture on every race field after the start, GPU waits
  median 0.15 ms, 0 audio underruns.
- On screen (display present times, 120 Hz, with the adaptive present lead): 0.7% of race picture gaps not 2 refreshes
  at heavy settings (xBR, MSAA 4x, post effects), 0.3% at JINC2.
- NeGcon: I accelerates, II brakes/reverses (the default gas button is right).
- Not reached: tournament to the end, pursuit, split screen, a finished lap.

## Lessons (candidates for lessons-learned.md)

- **A boot executable may be only a loader.** Check the boot file's size and strings first; recompile the program it
  loads and match the disc by the loader's hash.
- **Root counters do not run until their mode is written** (Beetle). A game that polls a counter without setting it
  hangs on an HLE BIOS; write the modes at entry as a real BIOS boot would.
- **Jump-table finder misses far-set bases:** when the base register is loaded far from the `jr`, the finder sees only
  the `lui` half. Sweep interpreted `jr` sites at run time and list the tables by hand.
- **Widescreen: scale where the view is built,** not in the stored camera, when the camera matrix is copied and
  rebuilt per view.

## 60/120 fps and pause (2026-12-09)

- The camera is computed inside the picture from mode words; a change of those words is treated as a cut (a distance or angle threshold missed it). A
  retried hooked function needs a0-a3 restored. After a fallback to the newest step the lag is ramped back at reduced speed.

## Since 0.2.0

- **Fences and walls near the car were badly bent:** the cause and the fix are NFS III's ([page](nfs3-ps1.md#since-020)).
- **Faster loading:** 1,594 fields at 1x, 1,281 at 4x. The state of the race at step 500 is equal at all speeds. The menu offers 2x and 4x.
