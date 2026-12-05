# Need for Speed II (PS1)

| | |
|---|---|
| Platform | PlayStation, see [PS1 notes](../platforms/ps1.md) |
| Engine | EA Seattle NFS II engine: [ea-seattle-nfs2](../engines/ea-seattle-nfs2.md) |
| Region / edition | USA, SLUS-00276 (image SHA-1 not cross-checked with Redump) |
| Built on | the NFS1 port's recompiler and runtime ([nfs1-ps1.md](nfs1-ps1.md)); no game-specific upstream |
| Public repo | `nfs-classics-ps1-ports` (second game, folder `games/nfs2/`; repo private on 2026-12-05) |
| Latest release | none; version 0.0.2 (both games) built 2026-12-05, not published |
| Port type | static recompile of the PS-X EXE plus its front-end overlay merged into one image (1,984 functions, 0 problems); the shared multi-game installer |

## Disc and executable facts

- Image: 1 data track MODE2/2352, **no CD audio**; 437 files.
- Executable `SLUS_002.76`: 813,056 B, load `0x80010000`, size `0xC6000`, pc0 `0x8008C964`. SHA-1
  `858fcbe5f4759bdab465020938267517e30a5c3a`.
- **Overlay** `FRONT.BIN` (front end: menus, records, movies), 154,688 B, SHA-1
  `56b749b516b714e242122f327f0b61865c749e76`, loaded at `0x80010008` into a region of the executable that is zeros on the
  disc. Load address found from its own `jal` targets: at `0x80010008` 1,561 of 1,563 internal calls land on function
  starts, the next best base 232. Both files are checked by SHA-1 at install.
- PsyQ `sys.c 1.129 1996/12/25`; memory card file `BASLUS-00276`.
- Music: `ZZSHOW.MUS`/`.MAP` in the front end; in a race the music is interleaved in the track's `.TRM` stream with a
  rock or techno `.MAP` (`ZTRnnROK.MAP`, `ZTRnnTEC.MAP`). Movies: 13 `/MOVIES/*.XA` (MDEC).

## Bring-up (2026-12-05, one day on the NFS1 stack)

| Blocker | Fix |
|---|---|
| Menus jump into zeros at `0x80010008` | recompiler merges overlays into the image (`recomp.json` `"overlays"`) before finding functions; only zeros may take one |
| Crash at `0x80000000` after the first logo | HLE BIOS calls NFS1 never made: A0 string/memory/stdio, `setjmp`, B0 `puts`, `GetC0Table`/`GetB0Table`, card `rename`/`delete`/`undelete` |
| A jump table run by the interpreter | the base register is the *other* operand of the `addu`: follow both |
| `setjmp` return point interpreted | seed `0x80091838` |

## Timing, 60 fps and 16:9

- Race loop `0x80077c18` runs the fixed step `0x80077848` until the processed tick (`0x800e5d38`) catches the timer tick
  (`0x800f0180`, about 64 Hz), then draws once. Pictures: 35-40 per 60 fields, CPU and GPU bound.
- **60 fps without interpolation:** inside the race loop only, CPU at 1 cycle per instruction and GPU 8x faster: 64-65
  pictures per 60 fields. RAM at simulation steps 300 to 3,000: every word a step writes is equal except stack words.
- **16:9:** the GTE widescreen hack leaves the sides empty because the game culls in camera space against 4:3. Instead
  SetRotMatrix `0x80095e78` and SetTransMatrix `0x80095ea8` are hooked to scale matrix row 0 and TRX by 3/4 while racing.
  Known limit: on some stretches a thin wedge at the far edge next to the car is not drawn (cause not found).
- Projection distance H at `0x800d59f4` (set through SetGeomScreen `0x80095ec8`); a CPU projector at `0x800a87a8`
  (x·H/z plus centre) exists and is not hooked for PGXP.

## Settings, gate, release

Every settings row proven by same-frame A/B shots (port's `docs/settings-audit.md`). Gate per game
(`games/<id>/tests/gate.cmake`: frames, shot frame, seconds; NFS2 3,600 / 4,000 / 75): 5/5 for both games. DMG 0.0.2 with
both games passes the no-game-code test with code windows from the exe and the overlay; clean install of each disc in a
throwaway HOME about 9 s. Memory card round trip proven (save settings, reboot, setting restored).

Not checked: every track and car, tournament to the end, split screen, link cable, the 12 movies after the intro, a
play-test by hand.
