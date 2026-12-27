# Licensing and credits

Not legal advice. This page is what the finished ports do; if your case is unusual (a different upstream licence, a
commercial use), ask a lawyer.

Related: [project-structure.md](project-structure.md), [release-and-installer.md](release-and-installer.md),
[../template/README.md](../template/README.md) (sample NOTICE, THIRD_PARTY_NOTICES, LICENSES/).

## 1. Rules

| Rule | Why |
|---|---|
| **Target: MIT.** Code that is fully ours is MIT (`SPDX-License-Identifier: MIT` at the top of each file). A port stays **GPL-3.0-or-later** while the game app or our own sources contain GPL code, and lists those GPL blockers in `docs/PORTING-<id>.md`. A build tool of its own with a GPL part (the Xbox 360 recompiler) keeps its licence and does not change the port's; `NOTICE` says so. | The most open licence we can reach, so anyone can reuse our code ([principles.md](principles.md#4-licence-target-mit)). Some upstreams are GPL-3.0 (SpeedBreaker, PS2Recomp), others are MIT (xboxrecomp, XenonRecomp, NFSU2Deadware). MIT files and permissive code (MIT, BSD, Zlib, Apache-2.0, ISC) can sit in a GPL project. |
| **New dependencies are permissive.** | A GPL or LGPL dependency needs a written reason in `docs/PORTING-<id>.md`. |
| Keep the **licence text and credit of code we really use**. | MIT, BSD, Apache and LGPL all require it. Ideas and public facts need neither (section 3). |
| **Original assets only.** | No game data in the repo or the release. Your own fonts, icons and screenshots, or ones with a licence you can show. |
| **No game code** in any commit or release. | The installer builds from the player's own disc ([release-and-installer.md](release-and-installer.md)). |
| **No code, no credit.** A project or person is named only while something of theirs is in the port: code, a library, a font. Each credit says where. (decided 2026-12-25) | A credit then means something, and the list shows what still stands between a port and MIT. |

## 2. Files every repo has

| File | Content |
|---|---|
| `LICENSE` | The text of the licence of the whole: MIT, or GPL-3.0 (row "Target: MIT" above). |
| `NOTICE` | Copyright line, GPL notice, who the code comes from, LGPL source offer, the legal notice (section 4). |
| `THIRD_PARTY_NOTICES.md` | One table: `Project`, `What it gives`, `Where`, `License` with the text in `LICENSES/`. `Where` names a path of the repository in backticks: the project's files, or the script that fetches or builds it. `docs_check.py` looks for that path. |
| `LICENSES/` | One text per dependency, named `<SPDX>-<project>.txt` as in the finished ports (`MIT-NFSU2Deadware.txt`, `MIT-imgui.txt`, `Apache-2.0-Roboto.txt`, `LGPL-2.1-xemu.txt`, `BSD-capstone.txt`, `MIT-xboxrecomp.txt`). Plain texts shared by several rows keep the bare SPDX name (`GPL-3.0.txt`, `Apache-2.0.txt`). Some ports still have `<project>-<SPDX>` names (`SDL3-Zlib.txt`): rename them when their docs are converted, with every reference. |
| README sections `Credits`, `License`, `Legal notice` | One row per project whose code is in the port, the licence in two to four sentences, the legal notice ([documentation-standard.md](documentation-standard.md#3-readme)). |

The installer app carries `LICENSES/` in its kit (`Contents/Resources/kit/licenses/`) and the installed app carries it in `Contents/Resources/licenses`, with a
README that names the version, source archive and SHA-256 of each library built for the app.

### Dependencies of the shared Xbox code

Checked against the files in `shared/` and `LICENSES/` on 2026-12-24. Full rows and credits:
[../THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md).

| Dependency | Licence | Used for | Changed by us |
|---|---|---|---|
| xboxrecomp (sp00nz) | MIT | Xbox lifter and runtime (`shared/xbox/engine/xboxrecomp`) | yes, heavily |
| xemu APU | LGPL, "2.1-or-later" in the notices; the file headers say "version 2 ... or any later version" | sound chip (`xboxrecomp/src/apu`); linked on the player's Mac | yes |
| Dear ImGui 1.92.9 | MIT | overlay drawing | no (not compared with the upstream release) |
| SDL3 3.4.16 and sdl2-compat 2.32.74 | Zlib (not verified here: the texts come with the archives, not the kit) | window, input, sound; fetched by `build_deps.sh`, pinned by SHA-256 | install names only |
| Capstone 5 (`capstone<6`) | BSD-3-Clause | the lifter's disassembler; fetched with pip, copied into the installer kit | no |
| Roboto Medium | Apache-2.0 | overlay font | no |

## 3. Provenance and upstream credits

What needs a credit and what does not ([principles.md](principles.md#3-our-own-code)):

| Thing | Credit and licence? |
|---|---|
| Code we vendor, link or adapt (a runtime, a recompiler, a library, a script adapted line by line) | Yes, for as long as it, or code adapted from it, is in the port. |
| Code we wrote ourselves after reading someone's code as a reference | No, nor a thank-you. Our code, MIT. Write it from the idea and the facts: no line-by-line translation, no copied comments, names or structure. |
| An idea, design or flow (an installer that builds on the player's Mac, a menu layout) | No. Ideas are free unless patented. |
| Public facts about a game version (addresses, function places, tables, formats, tweak values), wherever found | No credit, no licence. Write our own files from them; do not copy someone's source or data files whole. The game notes may link a page as the **source of a fact**; that is not a credit. |
| Assets (fonts, icons, images) | Yes, as their licence says. |

When our own code replaces someone's, remove their credit, `LICENSES/` text and `THIRD_PARTY_NOTICES.md` row in the
same commit. Never remove one while their code, or code adapted from it, is still in the port (`git grep` for the
project's name, its file headers, its function names and its comments first). A sentence that says "rewritten" is no proof: compare with the old code. What is translated
or adapted from theirs still counts as theirs. The history stays in the log `docs/PORTING-<id>.md` and in git, not in README, `NOTICE` or
`THIRD_PARTY_NOTICES.md`. An older release that still has the code keeps its credits at its tag.

- **Check the licence before copying code.** What the finished ports did with two upstreams that had no LICENSE file:
  NFS Hot Pursuit 2's base until 0.2.0 (ZloiKILLER/nfshp2-port-win) and the HP1 PS2 reference port (Deokma/harry-potter-ps2-linux-port,
  whose README states GPL-3.0) were both bundled with full credit and links and treated as GPL-compatible. A missing
  licence file is still a risk: ask the author to add one when you can, and say in NOTICE how the code is used.
- **Per-file headers when you copy code.** Keep the original header. Where you adapt a file, add a line:
  `Adapted from <project> (<licence>), <url>.` Files copied from another GPL project say so at the top.
- **Name the upstream in NOTICE** with its link, its licence and which version you started from.
- **Record how the upstream was imported** in `docs/upstream-patches/README.md`: version or commit, what was copied,
  what was patched. Your own changes are in git history ([project-structure.md](project-structure.md)).
- **NFSU2Deadware** (LeoDeadware, MIT): a port that ships scripts adapted from theirs (the ones in `template/other`, or older installer
  scripts) credits it and keeps `LICENSES/MIT-NFSU2Deadware.txt`. A port on the kit's own scripts does not.
- **Anyone reusing your code** should keep your credit and the links with it. Say so in NOTICE.
- **Fonts:** keep the font's licence (Roboto is Apache-2.0) and its trademark line.
- **Mixed licences inside one dependency:** list each (SDL3 is zlib, with HIDAPI and yuv2rgb under BSD; MoltenVK is
  Apache-2.0 with cereal under BSD-3-Clause; glslang has its own list). Add one text per licence.
- **A GPL-2.0-or-later part** (for example binutils' PowerPC disassembler inside a recompiler) stays in its own folder
  with its licence text; say so in the notices.

## 4. NOTICE: sample text

```text
<Game> for Mac
Copyright (C) <year> <Your name> and contributors
Built on <Upstream>, Copyright (C) <year> <upstream authors>

This program is free software: you can redistribute it and/or modify it under the terms of the GNU General Public
License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later
version (GPL-3.0-or-later). The full text of version 3 is in LICENSE. It is distributed in the hope that it will be
useful, but WITHOUT ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR
PURPOSE. See the GNU General Public License for more details.

The runtime (runtime/) is <Upstream>'s, by <authors> (<url>, <licence>), from <version>. Parts are adapted from
<Other project> (<licence>; each such file says so at the top). The recompiler is <Recompiler> (<licence>) with the
patches in patches/<name>. Their files keep their authorship. Where they came from is in docs/upstream-patches/README.md,
and this project's changes are in its git history. Anyone reusing this project's code: keep this credit, and the links
to their projects, with it.

[Only while the port ships them:] tools/kit.py and tests/dmg_no_game_code.sh adapt parts of NFSU2Deadware by LeoDeadware
(https://github.com/LeoDeadware/NFSU2Deadware, MIT, LICENSES/MIT-NFSU2Deadware.txt).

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

The short version for the README stands in the template ([../template/repo/README.md](../template/repo/README.md), `Legal notice`).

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

- `tools/publish_check.sh` fails if LICENSE is missing.
- Every dependency in the build has a row in `THIRD_PARTY_NOTICES.md` and a text in `LICENSES/`. Walk the vendored
  `third_party/` and the kit's library list against the table before each release.
- Every copied file keeps its header (grep for the upstream's name).
- NOTICE and the README name the same upstreams.
- The release page has the legal line ([release-and-installer.md](release-and-installer.md) section 10).
- The finished ports publish their own gameplay screenshots in the README; this is not legal advice. Never publish
  extracted textures, models, audio or movies.

## 7. README credits section

`Credits` is a table: one row per project whose code is in the port, in this order: the upstream runtime or recompiler; libraries
that matter to the player (SDL, FFmpeg, the overlay's drawing library, the font); adapted scripts, while the port ships them.
Ideas, research and testing have no row, there or in `NOTICE`. The "License" section
states GPL-3.0-or-later for the port while it has GPL blockers (MIT once it has none), says that files headed MIT are
MIT, and points to `LICENSE`, `NOTICE`, `THIRD_PARTY_NOTICES.md` and `LICENSES/`.
