# Third-party notices

The porting kit's own code and documents are under the MIT license ([LICENSE](LICENSE)). Versions published before the change of
2026-12-26 remain under GPL-3.0-or-later. The work below is by others and keeps its own licence; the LGPL parts (xemu's sound
chip, FFmpeg, libmspack) and the one GPL part (binutils' disassembler, inside a build tool) stand in folders of their own. A port that
pulls a layer takes over that layer's rows and licence texts.

| Project | Layer and place | Changed here? | Licence |
|---|---|---|---|
| [xboxrecomp](https://github.com/sp00nznet/xboxrecomp) by sp00nz: the Xbox lifter (Python) and runtime | `shared/xbox/engine/xboxrecomp` | heavily; the lines that came from nfsu1-sw, nfsu2-sw and nfsu2-ios were written again by 2026-12 | MIT ([text](LICENSES/MIT-xboxrecomp.txt), [notice](LICENSES/NOTICE-xboxrecomp.txt)) |
| [xemu](https://github.com/xemu-project/xemu): the APU (MCPX sound) and its type shim; the shim `apu_shim.h` is (c) 2026 Burnout 3 Static Recompilation Project, based on xemu | `shared/xbox/engine/xboxrecomp/src/apu`, `src/nv2a/qemu_shim.h` | yes | LGPL-2.1-or-later ([text](LICENSES/LGPL-2.1-xemu.txt)) |
| [NFSU2Deadware](https://github.com/LeoDeadware/NFSU2Deadware) by LeoDeadware: parts of the example kit script and of the DMG test | `template/other/tools/kit.py`, `template/other/tests/dmg_no_game_code.sh` | yes | MIT ([text](LICENSES/MIT-NFSU2Deadware.txt)) |
| [XenonRecomp](https://github.com/hedge-dev/XenonRecomp) by hedge-dev and contributors: the Xbox 360 recompiler | `shared/xbox360/tools/recomp/xenonrecomp` | yes | MIT ([text](shared/xbox360/tools/recomp/xenonrecomp/LICENSE.md)) |
| inside it: [Xenia](https://github.com/xenia-canary/xenia-canary) by Ben Vanik and contributors | `shared/xbox360/tools/recomp/xenonrecomp/XenonUtils`: `xex_patcher.*`, `xbox/*.inc` | no | BSD-3-Clause ([text](LICENSES/BSD-xenia.txt)) |
| inside it: GNU binutils' PowerPC disassembler (`thirdparty/disasm`), libmspack's `lzxd.c`, simde, {fmt}, toml++, xxHash, tiny-AES-c, TinySHA1 | `shared/xbox360/tools/recomp/xenonrecomp/thirdparty` | no | GPL-2.0-or-later; LGPL-2.1; MIT; MIT; MIT; BSD-2-Clause; Unlicense; ISC (the texts are there) |
| [FFmpeg](https://ffmpeg.org) 9.0.3, the files of its XMA decoder | `shared/xbox360/third_party/ffmpeg` | yes (`xma.patch`) | LGPL-2.1-or-later (the text is there) |
| [Dear ImGui](https://github.com/ocornut/imgui) 1.92.9 by Omar Cornut, with stb by Sean Barrett and the Proggy fonts by Tristan Grimmer and Disco Hello inside | `shared/common/overlay/third_party/imgui`; Vulkan backend in `shared/vulkan` | no | MIT ([text](LICENSES/MIT-imgui.txt)) |
| [SMAA](https://github.com/iryoku/smaa) by Jorge Jimenez and others: the shader, translated to Metal, and its two tables | `shared/ps2/engine/ps2/metal/smaa` | yes | MIT ([text](shared/ps2/engine/ps2/metal/smaa/LICENSE.txt)) |
| [Roboto](https://fonts.google.com/specimen/Roboto) Medium | `shared/common/overlay/fonts` | no | Apache-2.0 ([text](LICENSES/Apache-2.0-Roboto.txt)) |

Fetched by a build, not in this repository:

| Project | Used for | Licence |
|---|---|---|
| [Capstone](https://github.com/capstone-engine/capstone) 5 | the lifter's x86 disassembler | BSD-3-Clause ([text](LICENSES/BSD-capstone.txt)) |
| [SDL3](https://github.com/libsdl-org/SDL) 3.4.16, [sdl2-compat](https://github.com/libsdl-org/sdl2-compat) 2.32.74 | window, input, sound (`shared/common/tools/build_deps.sh`, pinned by SHA-256) | Zlib |
