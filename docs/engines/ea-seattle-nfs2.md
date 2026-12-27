# Engine: EA Seattle NFS II engine (Need for Speed II, PlayStation, 1997)

Three generations of it are ported on two platforms:

| | PlayStation | PC |
|---|---|---|
| Need for Speed II | [nfs2-ps1](../games/nfs2-ps1.md) | [II SE](../games/nfs2-se-pc.md) |
| Need for Speed III | [nfs3-ps1](../games/nfs3-ps1.md) | [nfs3-pc](../games/nfs3-pc.md) |
| High Stakes | [nfs4-ps1](../games/nfs4-ps1.md) | [nfs4-pc](../games/nfs4-pc.md) |

Porsche Unleashed is another program on each platform ([PS1](../games/nfs5-ps1.md), [PC](../games/nfs5-pc.md)). Platforms: [PS1](../platforms/ps1.md),
[PC](../platforms/pc.md). Except for the next section, all facts are of Need for Speed II (PS1, SLUS-00276), read on that disc 2026-12-05; addresses
are for that executable only.

## What the generations have in common, and where they differ

- **The race runs steps of 1/64 s from a timer and draws between them.** So the picture rate can rise without changing the race. How often a step
  brings new motion differs, and that decides whether pictures between steps help:

  | Game | Steps a second | What moves how often |
  |---|---|---|
  | NFS II (PS1) | 63.8 | every step |
  | NFS II SE (PC) | 32.5, each taken in two halves | every half: about 65 new pictures |
  | NFS III (PS1, PC) | 64 | every step |
  | High Stakes (PS1) | 64 | every step |
  | High Stakes (PC) | 64, in pairs on a 32 Hz tick | cars and camera only 32 times a second |

- **16:9 is done at the camera's own matrix,** before the game chooses sections and objects: NFS II `0x800bc324`, NFS III `0x800f7ab4` (row X). In
  High Stakes scaling the stored matrix does nothing for the chase view: scale the output of the function that builds the view (`0x80085a2c`).
- **Near polygons are cut in space enlarged four times** in NFS III and High Stakes (PS1): depths taken there are four times too large
  ([NFS III](../games/nfs3-ps1.md#since-020)).
- The PC versions swap pictures as fast as they can in menus, and count menu time in passes in some places: pace them ([PC notes](../platforms/pc.md)).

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
| `0x80077848` | one simulation step | state compares (`NFSC_STEPDUMP`); 60 fps snapshots |
| `0x80073574` | the race picture | 60 fps: one per field, blended state written around it |
| `0x80095e78` / `0x80095ea8` | SetRotMatrix / SetTransMatrix (all 3D goes through them, from `0x8008b2a0`) | 16:9 by scaling row 0 and TRX by 3/4 |
| `0x80095ec8` | SetGeomScreen; H kept at `0x800d59f4` | |
| `0x800a87a8` | CPU projector x·H/z + centre (from `0x80062ce8`: near-plane clip corners at z = 600, sky ring) | 16:9: input X times 3/4 |

Timing: the simulation runs on timer ticks (63.8 steps per second, two per tick of `0x800f0180`), so the picture rate
can rise without changing the race. A picture per step still judders on a 59.94 Hz display (steps outrun fields: about
four fields a second show two steps), so 60 fps blends cars and camera between steps once per field, as NFS1 does.
Car blocks: 8 of `0x678` from `0x8019a218` (position `+0x10`, matrix `+0x38`); camera at `0x800bc30c` (position) and
`0x800bc324` (matrix, 16.16).
