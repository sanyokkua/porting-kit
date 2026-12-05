# Engine: EA Seattle NFS II engine (Need for Speed II, PlayStation, 1997)

One game ported on it: Need for Speed II (PS1, SLUS-00276). Game page: [../games/nfs2-ps1.md](../games/nfs2-ps1.md).
Platform: [../platforms/ps1.md](../platforms/ps1.md). Facts read on that disc 2026-12-05; addresses are for that
executable only.

## Identity and how to recognise it

- Source paths in assertion strings: `game/common/colrdr.c`, `newton.c`, `r3dcar.c`, `simrdr.c`, `stmrd.c`,
  `game/psx/stmrdpsx.c`. Debug tags `AEL`, `AI-POACL`, `NEWTON-URI`. Enum names as strings: `GameSetup_kSingleRace`,
  `kTournament`, `kKnockOut`, `kSplitScreen`, `kModem`, `kNetWork`; key names `SC_*` (PC scancodes) next to `PSX_*`:
  a code base shared with the PC game (NFS II / II SE).
- **Not EA ORIGAMI** (no `oriload`/ORIGAMI strings): nothing engine-level carries over from NFS1; the PS1 runtime does.
- PsyQ about 1996-12 (`sys.c 1.129`). One code overlay (`FRONT.BIN`, the front end) over a zero region of the exe.

## File formats (names only)

`.TRK` / `.TRJ` / `.TRM` (track geometry, objects, streamed track data with interleaved music), `.COL`, `.QPS`, `.CAN`
(camera paths), `.GEO` / `.QDA` / `.QPS` per car, `.BNK` sound banks, `.MUS` + `.MAP` music, `.PSE`, `.VIV` speech,
`.PSH` EA shape files (types 0x40/0x41 indexed, 0x42 16-bit BGR555; the title picture `ZZTITLE.PSH` entry `back` is
512x256 16-bit), `/MOVIES/*.XA`.

## Hook points (SLUS-00276)

| Address | What | Used for |
|---|---|---|
| `0x80077c18` | race loop: fixed steps until processed tick `0x800e5d38` reaches timer tick `0x800f0180`, then one render `0x80073574`; drops ticks when more than 16 behind | 60 fps (faster CPU/GPU inside it), race-only settings |
| `0x80077848` | one simulation step | state compares (`NFSC_STEPDUMP`) |
| `0x80095e78` / `0x80095ea8` | SetRotMatrix / SetTransMatrix (all 3D goes through them, from `0x8008b2a0`) | 16:9 by scaling row 0 and TRX by 3/4 |
| `0x80095ec8` | SetGeomScreen; H kept at `0x800d59f4` | |
| `0x800a87a8` | CPU projector x·H/z + centre | not hooked |

Timing: the simulation runs on timer ticks (about 64 Hz), so the picture rate can rise without changing the race;
NFS1's ORIGAMI engine ties steps to pictures (33 Hz) and needed interpolation instead.
