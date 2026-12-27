# Licenses

One license text per dependency, named `<License>-<Project>.txt`. The installer copies this folder into the kit
(`Contents/Resources/kit/licenses/`), so whoever has the installer has every text. When a dependency is added, add its text
here and a row to `THIRD_PARTY_NOTICES.md`; when one is removed, remove both.

| File | For | Used by |
|---|---|---|
| `GPL-3.0.txt` | the GNU General Public License v3 (same text as `LICENSE`) | this project | <!-- starter -->
| `GPL-3.0.txt` | the GNU General Public License v3 | GNU binutils' PowerPC disassembler (GPL-2.0-or-later) in the recompiler, `tools/recomp/xenonrecomp/thirdparty/disasm`: a build tool, no part of the game | <!-- xbox360 -->
| `MIT-imgui.txt` | Dear ImGui by Omar Cornut | the settings menu (`overlay/third_party/imgui`) |
| `MIT-stb.txt` | stb by Sean Barrett, inside Dear ImGui | the settings menu (`overlay/third_party/imgui`) |
| `Apache-2.0-Roboto.txt` | Roboto Medium, the build shipped in Dear ImGui's [`misc/fonts`](https://github.com/ocornut/imgui/tree/master/misc/fonts) (Apache License 2.0; `overlay/fonts/LICENSE-Apache-2.0.txt` is the same text) | the settings menu's font |
| `MIT.txt` | the porting kit's own code (MIT) | `installer/`, `overlay/` and every file headed `SPDX-License-Identifier: MIT` |
| `MIT-NFSU2Deadware.txt` | NFSU2Deadware by LeoDeadware | `tools/kit.py`, `tests/dmg_no_game_code.sh` (adapted parts) | <!-- starter -->
| `MIT-xboxrecomp.txt`, `NOTICE-xboxrecomp.txt` | xboxrecomp by sp00nz | the lifter and runtime, `engine/xboxrecomp` | <!-- xbox -->
| `LGPL-2.1-xemu.txt` | xemu's APU and its type shim inside xboxrecomp | `engine/xboxrecomp/src/apu` | <!-- xbox -->
| `BSD-capstone.txt` | Capstone | the lifter's disassembler, in the installer's kit | <!-- xbox -->
| `MIT-XenonRecomp.txt` | XenonRecomp by hedge-dev and contributors | the recompiler, `tools/recomp/xenonrecomp` | <!-- xbox360 -->
| `BSD-xenia.txt` | Xenia by Ben Vanik and contributors (the files say 2021 and 2023) | `XenonUtils/xex_patcher.cpp` and `XenonUtils/xbox` in the recompiler | <!-- xbox360 -->
| `LGPL-2.1.txt` | FFmpeg (the XMA decoder); libmspack by Stuart Caie (`lzxd.c`) | the game's sound: `third_party/ffmpeg`, `libxma.dylib` in the app; unpacking the player's program, in the recompiler | <!-- xbox360 -->

The recompiler's other vendored parts carry their texts beside them, in `tools/recomp/xenonrecomp/thirdparty/`. <!-- xbox360 -->
TODO(port): add the text of every other library that ends up in the kit.
