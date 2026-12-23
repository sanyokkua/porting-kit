# Games: status and how to add a page

One page per port, plus [engine pages](../engines/) for what is shared by games on the same engine. Platform notes:
[PS1](../platforms/ps1.md), [PS2](../platforms/ps2.md), [Xbox](../platforms/xbox.md), [Xbox 360](../platforms/xbox360.md). Common problems:
[top issues](../top-issues.md). Overlay: [settings overlay](../settings-overlay.md). Packaging:
[release and installer](../release-and-installer.md).

## Status (2026-11-28; PS1 rows 2026-12-06; HP3, HP4 and Futurama rows 2026-12-23)

All repos are under github.com/sanyokkua/.

| Game | Platform | Engine | Public repo | Latest release | Main open items |
|---|---|---|---|---|---|
| [NFS 1 (Road & Track Presents)](nfs1-ps1.md) | PS1 | [EA ORIGAMI](../engines/ea-origami-nfs1.md) | [nfs-classics-ps1-recompile](https://github.com/sanyokkua/nfs-classics-ps1-recompile) | [0.1.0](https://github.com/sanyokkua/nfs-classics-ps1-recompile/releases/tag/v0.1.0) (2026-12-09) | playable; 60/120 fps experimental |
| [NFS II](nfs2-ps1.md) | PS1 | [EA Seattle NFS II](../engines/ea-seattle-nfs2.md) | [nfs-classics-ps1-recompile](https://github.com/sanyokkua/nfs-classics-ps1-recompile) | [0.1.0](https://github.com/sanyokkua/nfs-classics-ps1-recompile/releases/tag/v0.1.0) (2026-12-09) | playable; 60/120 fps experimental |
| [NFS III: Hot Pursuit](nfs3-ps1.md) | PS1 | [EA Seattle NFS II](../engines/ea-seattle-nfs2.md) | [nfs-classics-ps1-recompile](https://github.com/sanyokkua/nfs-classics-ps1-recompile) | [0.1.0](https://github.com/sanyokkua/nfs-classics-ps1-recompile/releases/tag/v0.1.0) (2026-12-09) | playable; 60/120 fps experimental |
| [NFS High Stakes](nfs4-ps1.md) | PS1 | [EA Seattle NFS II](../engines/ea-seattle-nfs2.md) | [nfs-classics-ps1-recompile](https://github.com/sanyokkua/nfs-classics-ps1-recompile) | [0.1.0](https://github.com/sanyokkua/nfs-classics-ps1-recompile/releases/tag/v0.1.0) (2026-12-09) | playable; 60/120 fps experimental |
| [NFS Porsche Unleashed](nfs5-ps1.md) | PS1 | Eden Studios own engine | [nfs-classics-ps1-recompile](https://github.com/sanyokkua/nfs-classics-ps1-recompile) | [0.1.0](https://github.com/sanyokkua/nfs-classics-ps1-recompile/releases/tag/v0.1.0) (2026-12-09) | playable; small visual problems; 60/120 fps experimental |
| [The Need for Speed SE](nfs1-pc.md) | PC (Win32, DirectDraw 8-bit, software 3D) | NFS1 PC code base (engine not surveyed against the PS1 build) | [nfs-classics-pc-recompile](https://github.com/sanyokkua/nfs-classics-pc-recompile) | [0.1.2](https://github.com/sanyokkua/nfs-classics-pc-recompile/releases/tag/v0.1.2) (2026-12-10) | playable; hung once in play-test; widescreen cockpit strip right of the map stretched; 60/120 fps experimental |
| [NFS II SE](nfs2-se-pc.md) | PC (Win32, 3Dfx Glide) | [EA Seattle NFS II](../engines/ea-seattle-nfs2.md) | [nfs-classics-pc-recompile](https://github.com/sanyokkua/nfs-classics-pc-recompile) | [0.1.2](https://github.com/sanyokkua/nfs-classics-pc-recompile/releases/tag/v0.1.2) (2026-12-10) | playable; 60/120 fps experimental |
| [NFS III: Hot Pursuit](nfs3-pc.md) | PC (Win32, 3Dfx Glide via THRASH `VOODOO2A.DLL`) | [EA Seattle NFS II](../engines/ea-seattle-nfs2.md) | [nfs-classics-pc-recompile](https://github.com/sanyokkua/nfs-classics-pc-recompile) | [0.1.2](https://github.com/sanyokkua/nfs-classics-pc-recompile/releases/tag/v0.1.2) (2026-12-10) | playable; View Distance Full advised (pop-in at Far); 60/120 fps experimental |
| [NFS High Stakes](nfs4-pc.md) | PC (Win32; supported: VEG's Modern Patch `nfs4.exe`, no copy protection; 3Dfx Glide 3 via THRASH `VOODOO2A.DLL`, drawn on the GPU) | [EA Seattle NFS II](../engines/ea-seattle-nfs2.md) | [nfs-classics-pc-recompile](https://github.com/sanyokkua/nfs-classics-pc-recompile) | [0.1.2](https://github.com/sanyokkua/nfs-classics-pc-recompile/releases/tag/v0.1.2) (2026-12-10) | playable; View Distance Full advised (default Far); only unprotected executables; 60/120 fps experimental |
| [NFS Porsche Unleashed](nfs5-pc.md) | PC (Win32; supported: EA's 3.5 `Porsche.exe`, no copy protection, the CD's protected executable refused; 3Dfx Glide 3 via THRASH `voodoo2z.dll`) | own Win32 lifter/runtime of the NFS PC ports | [nfs-classics-pc-recompile](https://github.com/sanyokkua/nfs-classics-pc-recompile) | [0.1.2](https://github.com/sanyokkua/nfs-classics-pc-recompile/releases/tag/v0.1.2) (2026-12-10) | playable (race start, sound, movies, gamepad fixed 2026-12-10); only unprotected executables; 60/120 fps experimental |
| [NFS Hot Pursuit 2](nfs-hot-pursuit-2-ps2.md) | PS2 | [Black Box](../engines/nfs-blackbox.md) | nfs-hp2-ps2-port | v0.2.0 (2026-11-19) | 0.3.0 in progress; lighting vs PCSX2 unchecked |
| [NFS Underground](nfs-underground-xbox.md) | Xbox | Black Box | [nfsu-xbox-port](https://github.com/sanyokkua/nfsu-xbox-port) | v0.2.0 (2026-12-15): first port on the kit's installer, overlay and own code; v0.2.1 (2026-12-17, NFSU2 backport); v0.2.2 (2026-12-19, FlatOut backport); [v0.2.3](https://github.com/sanyokkua/nfsu-xbox-port/releases/tag/v0.2.3) (2026-12-20, CoS speed fix); [v0.2.4](https://github.com/sanyokkua/nfsu-xbox-port/releases/tag/v0.2.4) (2026-12-21, HP1 engine and overlay/installer sync) | 120 fps |
| [NFS Underground 2](nfs-underground-2-xbox.md) | Xbox | Black Box | [nfsu2-xbox-port](https://github.com/sanyokkua/nfsu2-xbox-port) | v0.2.0 (2026-12-17): kit installer and overlay, Xbox step lock, own code; v0.2.1 (2026-12-19, FlatOut backport); [v0.2.2](https://github.com/sanyokkua/nfsu2-xbox-port/releases/tag/v0.2.2) (2026-12-20, CoS speed fix); [v0.2.3](https://github.com/sanyokkua/nfsu2-xbox-port/releases/tag/v0.2.3) (2026-12-21, HP1 sync) | Xbox Live account creation still quits (the title tears itself down first) |
| [FlatOut](flatout-xbox.md) | Xbox | [Bugbear](../engines/bugbear-flatout.md) | [flatout-xbox-port](https://github.com/sanyokkua/flatout-xbox-port) | v0.1.0 (2026-12-19); [v0.1.1](https://github.com/sanyokkua/flatout-xbox-port/releases/tag/v0.1.1) (2026-12-20, CoS speed fix), with FlatOut 2; [v0.1.2](https://github.com/sanyokkua/flatout-xbox-port/releases/tag/v0.1.2) (2026-12-21, HP1 sync) | playable; cosmetic loading bar; 60 fps changes the race |
| [FlatOut 2](flatout-2-xbox.md) | Xbox | Bugbear | [flatout-xbox-port](https://github.com/sanyokkua/flatout-xbox-port) | v0.1.0 (2026-12-19); [v0.1.1](https://github.com/sanyokkua/flatout-xbox-port/releases/tag/v0.1.1) (2026-12-20, CoS speed fix), with FlatOut; [v0.1.2](https://github.com/sanyokkua/flatout-xbox-port/releases/tag/v0.1.2) (2026-12-21, HP1 sync) | playable; cars very bright on their sunny side (not compared with an Xbox) |
| [NFS ProStreet](nfs-prostreet-x360.md) | Xbox 360 | Black Box | speedbreaker-prostreet | prostreet-v0.1.3 (2026-11-28) | not played start to finish; move to the installer model |
| [NFS Undercover](nfs-undercover-x360.md) | Xbox 360 | Black Box | speedbreaker-undercover | undercover-v0.1.3 (2026-11-28) | single-frame object flicker; installer model |
| [HP1 Philosopher's Stone](hp1-philosophers-stone-ps2.md) | PS2 | [Warthog](../engines/warthog-hp1.md) | not published | none (`VERSION` 0.1.0) | floor noise, spell check, publish |
| [HP1 Sorcerer's Stone](hp1-sorcerers-stone-xbox.md) | Xbox | Warthog | [hp1-xbox-port](https://github.com/sanyokkua/hp1-xbox-port) | v0.1.6 (2026-11-29); [v0.2.0](https://github.com/sanyokkua/hp1-xbox-port/releases/tag/v0.2.0) (2026-12-21): kit installer and overlay, Hor+, lake water, stutter fixes | 16:9, barrel shadows, Peeves fast-forward |
| [HP2 Chamber of Secrets](hp2-chamber-of-secrets-xbox.md) | Xbox | [Eurocom](../engines/eurocom-hp2.md) | [hpcos-xbox-port](https://github.com/sanyokkua/hpcos-xbox-port) | [v0.2.0](https://github.com/sanyokkua/hpcos-xbox-port/releases/tag/v0.2.0) (2026-12-20): kit installer and overlay, Xbox step lock, Hor+; [v0.2.1](https://github.com/sanyokkua/hpcos-xbox-port/releases/tag/v0.2.1) (2026-12-21, HP1 sync, proof-run load sync) | PAL; school year after the flying lesson unplayed |
| [HP3 Prisoner of Azkaban](hp3-prisoner-of-azkaban-xbox.md) | Xbox | [EA UK in-house engine (Tb = audio library)](../engines/ea-uk-tb-hp3.md) | hp3-poa-xbox-port | v0.1.2 (2026-11-28); 0.2.0 in test (2026-12-23): kit installer and overlay, step lock, wide picture and 60 fps experimental | crash in the sound decoder during a level load (cause not proven); PAL; later chapters unplayed |
| [HP4 Goblet of Fire](hp4-goblet-of-fire-xbox.md) | Xbox | [RenderWare Studio + EA UK](../engines/renderware-studio-hp4.md) | hp4-gof-xbox-port | v0.2.0 (2026-12-23): kit installer and overlay, step lock, wide picture | later levels, broom and two players unchecked |
| [Futurama](futurama-xbox.md) | Xbox | [NetImmerse 4.2.1](../engines/netimmerse-futurama.md) | futurama-xbox-port | v0.1.0 (2026-12-23): first release; kit installer and overlay, step lock | levels after the Sewers unplayed; 16:9 and Screen experimental |
| [HP5 Order of the Phoenix](hp5-order-of-the-phoenix-x360.md) | Xbox 360 | [EA UK, 360 generation](../engines/ea-uk-x360-hp5-hp6.md) | hp5-ootp-x360-port | v0.1.3 (2026-11-28) | later chapters unplayed; 60 fps lip sync/duels; vibration unseen |
| [HP6 Half-Blood Prince](hp6-half-blood-prince-x360.md) | Xbox 360 | EA UK, 360 generation | hp6-hbp-x360-port | v0.1.2 (2026-11-28) | lessons, Quidditch, duels unplayed; real-pad rumble untried |
| [HP7 Deathly Hallows 1](hp7-deathly-hallows-1-x360.md) | Xbox 360 | [EA Bright Light](../engines/ea-bright-light-hp7.md) | hp7-dh-part1-x360-port | v0.1.1 (2026-11-28) | 2x stays 38-50 fps in heavy scenes; one corrupt VP6 frame seen once; chapters after the Forest of Dean substation unplayed; no Language row; Kinect not ported |
| [HP7 Deathly Hallows 2](hp7-deathly-hallows-2-x360.md) | Xbox 360 | EA Bright Light | hp7-dh-part2-x360-port | v0.1.0 (2026-11-28) | chapters after Hogsmeade unplayed; 1.5x/2x under 60 fps; rumble unseen |

An engine fix found in one Xbox port is backported to the others (see [Xbox notes](../platforms/xbox.md)).

## How to add a game page

1. Name the file `<game>-<platform>.md` (for example `hp7-deathly-hallows-2-x360.md`), lower case, hyphens.
2. Check whether the engine already has a page in `../engines/`. If the game is on a new engine, write the engine page
   first: identity (verified in the binary, not from the web), how to recognise it on a disc, subsystems, hook patterns,
   lessons, games list. Then link both ways.
3. Use public repo names, never local paths. Use absolute dates. Mark unverified facts.
4. Add a row to the status table above.

Page template:

```
# <Game title> (<platform>)

| Platform | link to platform notes |
| Engine | link to engine page |
| Region / edition | |
| Built on | base tree and upstream, with pins |
| Public repo | github.com/<owner>/<repo> (or "not published") |
| Latest release | version and date |

## Disc and executable facts      title id, SDK version, sections, hashes, file layout, disc check
## Recompile                      patches, hand tables, result (fatal count, size, build time)
## Hooks and addresses            table: what | address | status
## Problems found and fixes       table: symptom | cause | fix
## Settings overlay rows shipped  pages and rows; what was hidden and why
## Resolution Scale               measured base render size, the scale table, best step per display (below)
## Verified                       what was proven, how
## Open                           what is not done or not checked
```

## Resolution Scale table

Every game page records what each Resolution Scale step gives in this game, so the overlay help, the README and the
settings audit can say it ([settings-overlay.md](../settings-overlay.md#resolution-scale-2026-12-17)):

- **Base render size**, measured in the running game at 1x (the 3D render target, not the console's video output),
  with the date and how it was measured. Note other sizes the game uses (menus, videos, split screen) and the picture's
  shape (4:3, 16:9). The platform's usual sizes in [platforms/](../platforms/) are only a starting guess.
- **Scale table**: one line per offered step, scale → size → tier.
- **Best step** for a MacBook Air 13" (2560×1664), a 1440p monitor (2560×1440) and a 4K TV (3840×2160).
- **Cost**: the highest step that holds the target frame rate on the Macs tested (frame times from a bench).

```
## Resolution Scale
Base: 640×480 (4:3), measured 2026-12-17 from the 1x render target log; menus the same.
| Scale | Size | Tier |
|---|---|---|
| 1x | 640×480 | SD |
| 2x | 1280×960 | HD 720p |
| ... | | |
Best step: MacBook Air 13" 4x, 1440p monitor 3x, 4K TV 5x. M1 Pro holds 60 fps up to 6x in a race.
```

The template's `resolution_scale_test` computes the same numbers; put the base into the port's options table
(`BASE_W`, `BASE_H` in the template's sample) so the overlay help shows them.

Keep each fact in one place: a lesson that applies to the whole engine goes on the engine page; one that applies to a
console goes in the platform notes; one that applies to any port goes in the top issues page.
