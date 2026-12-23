# Licenses

One license text per dependency, named `<Project>-<License>.txt`. The installer copies this folder into the kit
(`Contents/Resources/kit/licenses/`), so a player who has the app has every text. When a dependency is added, add its text
here and a row to `THIRD_PARTY_NOTICES.md`; when one is removed, remove both.

| File | For | Used by |
|---|---|---|
| `GPL-3.0.txt` | the GNU General Public License v3 (same text as `LICENSE`) | this project |
| `MIT-imgui.txt` | Dear ImGui by Omar Cornut | the settings menu (`overlay/third_party/imgui`) |
| `Apache-2.0-Roboto.txt` | Roboto Medium, the build shipped in Dear ImGui's [`misc/fonts`](https://github.com/ocornut/imgui/tree/master/misc/fonts) (Apache License 2.0; `overlay/fonts/LICENSE-Apache-2.0.txt` is the same text) | the settings menu's font |
| `MIT.txt` | the porting kit's own code (MIT) | `installer/`, `overlay/` and every file headed `SPDX-License-Identifier: MIT` |
| `MIT-NFSU2Deadware.txt` | NFSU2Deadware by LeoDeadware | `tests/dmg_no_game_code.sh` (adapted checks) | <!-- not xbox -->
| `MIT-xboxrecomp.txt`, `NOTICE-xboxrecomp.txt` | xboxrecomp by sp00nz | the lifter and runtime, `engine/xboxrecomp` | <!-- xbox -->
| `LGPL-2.1-xemu.txt` | xemu's APU and its type shim inside xboxrecomp | `engine/xboxrecomp/src/apu` | <!-- xbox -->
| `BSD-capstone.txt` | Capstone | the lifter's disassembler, in the installer's kit | <!-- xbox -->

TODO(port): add the texts of the runtime's and recompiler's upstreams (MIT, LGPL-2.1, BSD, Zlib...) and of every library
that ends up in the kit, as the real ports do (`LICENSES/` of hp7-dh-part2-x360-port).
