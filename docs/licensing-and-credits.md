# Licensing and credits

Not legal advice. This page is what the finished ports do; if your case is unusual (a different upstream licence, a
commercial use), ask a lawyer.

Related: [project-structure.md](project-structure.md), [release-and-installer.md](release-and-installer.md),
[../template/README.md](../template/README.md) (sample NOTICE, THIRD_PARTY_NOTICES, LICENSES/).

## 1. Rules

| Rule | Why |
|---|---|
| Port code is **GPL-3.0-or-later**. | The project's decision for every port. Some upstreams are GPL-3.0 (SpeedBreaker, PS2Recomp), others are MIT (xboxrecomp, XenonRecomp, NFSU2Deadware). Permissive code (MIT, BSD, Zlib, Apache-2.0, ISC) can go into a GPL project. |
| Keep every upstream **licence text and credit**. | MIT, BSD, Apache and LGPL all require it. |
| **Original assets only.** | No game data in the repo or the release. Your own fonts, icons and screenshots, or ones with a licence you can show. |
| **No game code** in any commit or release. | The installer builds from the player's own disc ([release-and-installer.md](release-and-installer.md)). |
| **Say who made what.** | Credits are cheap and keep upstream projects visible. |

## 2. Files every repo has

| File | Content |
|---|---|
| `COPYING` (or `LICENSE`) | The GPL-3.0 text. |
| `NOTICE` | Copyright line, GPL notice, who the code comes from, installer-model credit, LGPL source offer, the legal notice (section 4). |
| `THIRD_PARTY_NOTICES.md` | A table of every third-party project: name and copyright, what it does here, licence, link to the text in `LICENSES/`. Split into runtime/recompiler, compiled into the game, libraries in the app, the installer. |
| `LICENSES/` | One text per dependency, named `<SPDX>-<project>.txt` as in the finished ports (`MIT-NFSU2Deadware.txt`, `MIT-imgui.txt`, `Apache-2.0-Roboto.txt`, `LGPL-2.1-xemu.txt`, `BSD-capstone.txt`, `MIT-xboxrecomp.txt`). Plain texts shared by several rows keep the bare SPDX name (`GPL-3.0.txt`, `Apache-2.0.txt`). Some later ports mix in `<project>-<SPDX>` names (`SDL3-Zlib.txt`, `FFmpeg-LGPL-2.1.txt`); use one scheme per repo. |
| README "Thanks", "License", "Legal notice" sections | Short credits, the licence in one line, the legal notice. |

The installer app carries `LICENSES/` in its kit (`Contents/Resources/kit/licenses/`) and the installed app carries it in `Contents/Resources/licenses`, with a
README that names the version, source archive and SHA-256 of each library built for the app.

## 3. Provenance and upstream credits

- **Check the licence before copying code.** What the finished ports did with two upstreams that had no LICENSE file:
  NFS Hot Pursuit 2's base (ZloiKILLER/nfshp2-port-win) and the HP1 PS2 reference port (Deokma/harry-potter-ps2-linux-port,
  whose README states GPL-3.0) were both bundled with full credit and links and treated as GPL-compatible. A missing
  licence file is still a risk: ask the author to add one when you can, and say in NOTICE how the code is used.
- **Per-file headers when you copy code.** Keep the original header. Where you adapt a file, add a line:
  `Adapted from <project> (<licence>), <url>.` Files copied from another GPL project say so at the top.
- **Name the upstream in NOTICE** with its link, its licence and which version you started from.
- **Record how the upstream was imported** in `docs/upstream-patches/README.md`: version or commit, what was copied,
  what was patched. Your own changes are in git history ([project-structure.md](project-structure.md)).
- **Installer model credit:** if you reuse the installer kit of an earlier port, credit its origin (NFSU2Deadware by
  LeoDeadware, MIT, in the series' ports) and keep its licence text in `LICENSES/`.
- **Anyone reusing your code** should keep your credit and the links with it. Say so in NOTICE.
- **Fonts:** keep the font's licence (Roboto is Apache-2.0) and its trademark line.
- **Mixed licences inside one dependency:** list each (SDL3 is zlib, with HIDAPI and yuv2rgb under BSD; MoltenVK is
  Apache-2.0 with cereal under BSD-3-Clause; glslang has its own list). Add one text per licence.
- **A GPL-2.0-or-later part** (for example binutils' PowerPC disassembler inside a recompiler) is used under GPL-3.0;
  say so in the notices.

## 4. NOTICE: sample text

```text
<Game> for Mac
Copyright (C) <year> <Your name> and contributors
Built on <Upstream>, Copyright (C) <year> <upstream authors>

This program is free software: you can redistribute it and/or modify it under the terms of the GNU General Public
License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later
version (GPL-3.0-or-later). The full text of version 3 is in COPYING. It is distributed in the hope that it will be
useful, but WITHOUT ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR
PURPOSE. See the GNU General Public License for more details.

The runtime (runtime/) is <Upstream>'s, by <authors> (<url>, <licence>), from <version>. Parts are adapted from
<Other project> (<licence>; each such file says so at the top). The recompiler is <Recompiler> (<licence>) with the
patches in patches/<name>. Their files keep their authorship. Where they came from is in docs/upstream-patches/README.md,
and this project's changes are in its git history. Anyone reusing this project's code: keep this credit, and the links
to their projects, with it.

The installer model (a kit that builds the game on the player's Mac from their own disc) adapts NFSU2Deadware by
LeoDeadware (https://github.com/LeoDeadware/NFSU2Deadware, MIT, LICENSES/MIT-NFSU2Deadware.txt).

This project includes, and is built with, software by others under their own licenses: see THIRD_PARTY_NOTICES.md and
the LICENSES folder. The installer kit carries <LGPL libraries> under the GNU LGPL 2.1, as libraries linked on the
player's Mac. Their complete source code, at the versions used, is published next to the downloads of each release as
<Game>-<version>-third-party-source.tar.xz. If it is ever missing, ask through the project's issue tracker: for at least
three years after a release, a copy is provided at no charge.

No game code or data is part of this project or its releases: the game is built on the player's Mac from their own
disc image of the <platform> game, which you must own. <Game>, its characters, names and related indicia are trademarks
of and (C) <rights holder>; the game was developed by <developer> and published by <publisher>. <Platform> is a
trademark of <platform owner>. This is an unofficial fan project, not affiliated with or endorsed by any of them.
```

Short version for the README "Legal notice" section:

> No game code or data is part of this project or its releases. You need your own legally obtained copy of the game; the
> installer builds the app on your Mac from your disc image. All trademarks belong to their owners. This is an
> unofficial fan project, not affiliated with or endorsed by them.

## 5. LGPL obligations

LGPL libraries (FFmpeg, libmspack, an emulated audio unit) are satisfied by:

1. Keeping them replaceable: either **objects or static libraries** in the kit that the installer **links on the player's
   Mac** (the xemu APU in the Xbox ports, the PS2 static libs), or **separate dynamic libraries** in the app's
   `Frameworks/` (FFmpeg-xma and SDL3 in the Xbox 360 kit) that the player can swap. libmspack is linked into the prebuilt
   XenonRecomp that the Xbox 360 kit ships, and ProStreet/Undercover still ship prebuilt apps: for those, the published
   source archive and the relink right of the dynamic libraries carry the obligation.
2. Never linking an LGPL library statically into a program you distribute without its objects.
3. Publishing the **complete corresponding source** and your patches and build script next to each release, at the
   versions used.
4. Keeping the licence text in `LICENSES/` and the app.
5. The three-year source offer in NOTICE.

Build LGPL code without its GPL-only parts (for FFmpeg, no `--enable-gpl`). Say that in the notices.

## 6. Checks

- `tools/publish_check.sh` fails if LICENSE/COPYING is missing.
- Every dependency in the build has a row in `THIRD_PARTY_NOTICES.md` and a text in `LICENSES/`. Walk the vendored
  `third_party/` and the kit's library list against the table before each release.
- Every copied file keeps its header (grep for the upstream's name).
- NOTICE and the README name the same upstreams.
- The release page has the legal line ([release-and-installer.md](release-and-installer.md) section 10).
- The finished ports publish their own gameplay screenshots in the README; this is not legal advice. Never publish
  extracted textures, models, audio or movies.

## 7. README credits section

"Thanks" lists, in this order: the upstream runtime or recompiler project and its authors; the people whose research
documents the game's formats (link them); libraries that matter to the player (SDL, MoltenVK, FFmpeg, Dear ImGui); the
installer model's origin; testers. One line each, with a link. The "License" section states GPL-3.0-or-later and points
to `COPYING`, `NOTICE`, `THIRD_PARTY_NOTICES.md` and `LICENSES/`.
