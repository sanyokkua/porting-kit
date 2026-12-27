# Third-party notices

@GAME_TITLE@ for Mac (MIT, `LICENSE`) is built on the work below. The installer ships each one's license text in <!-- xbox -->
@GAME_TITLE@ for Mac (GPL-3.0-or-later, `LICENSE`) is built on the work below. The installer ships each one's license text in <!-- starter -->
@GAME_TITLE@ for Mac (MIT, `LICENSE`) is built on the work below. The installer ships each one's license text in <!-- xbox360 -->
`Contents/Resources/kit/licenses/`. One license text per dependency is in `LICENSES/` (see `LICENSES/README.md`).

TODO(port): one row per upstream and library the port really uses; remove the rows it does not. Link every project, pin
versions and commits, and say where its code lives in this repository or in the kit. The rows of the shared code are in the
porting kit's `THIRD_PARTY_NOTICES.md`: a port takes over those of its layers.

| Project | What it gives | Where | License |
|---|---|---|---|
| TODO(port): the runtime this port is built on (e.g. [PS2Recomp](https://github.com/ran-j/PS2Recomp)) | the runtime: kernel, GPU, audio, input | `engine/` or `runtime/`, the kit's objects | TODO(port) | <!-- starter -->
| TODO(port): the recompiler (e.g. [XenonRecomp](https://github.com/hedge-dev/XenonRecomp) by hedge-dev) | the game's program as C/C++ | `thirdparty/`, the kit's `bin/` | TODO(port) | <!-- starter -->
| [NFSU2Deadware](https://github.com/LeoDeadware/NFSU2Deadware) by LeoDeadware | parts of the kit script and of the DMG test, adapted | `tools/kit.py`, `tests/dmg_no_game_code.sh` | MIT (`LICENSES/MIT-NFSU2Deadware.txt`) | <!-- starter -->
| [xboxrecomp](https://github.com/sp00nznet/xboxrecomp) by sp00nz | the Xbox lifter (Python) and runtime: kernel, audio, input, graphics commands | `engine/xboxrecomp`; the kit's lifter and objects | MIT (`LICENSES/MIT-xboxrecomp.txt`, `LICENSES/NOTICE-xboxrecomp.txt`) | <!-- xbox -->
| [xemu](https://github.com/xemu-project/xemu) | the APU (MCPX sound) and its type shim inside xboxrecomp; the shim `apu_shim.h` is (c) 2026 Burnout 3 Static Recompilation Project, based on xemu | `engine/xboxrecomp/src/apu`, `engine/xboxrecomp/src/nv2a/qemu_shim.h`; the kit's objects, linked on the player's Mac | LGPL-2.1-or-later (`LICENSES/LGPL-2.1-xemu.txt`) | <!-- xbox -->
| [Capstone](https://github.com/capstone-engine/capstone) 5 | the lifter's x86 disassembler | `tools/kit.py` puts it into the installer's kit (`py/capstone`) | BSD-3-Clause (`LICENSES/BSD-capstone.txt`) | <!-- xbox -->
| [XenonRecomp](https://github.com/hedge-dev/XenonRecomp) by hedge-dev and contributors, with our changes | the recompiler: the game's program as C++; its header is compiled with that | `tools/recomp/xenonrecomp`; built on the player's Mac | MIT (`LICENSES/MIT-XenonRecomp.txt`) | <!-- xbox360 -->
| [Xenia](https://github.com/xenia-canary/xenia-canary) by Ben Vanik and contributors | reads and patches the player's program, and the names of the console's functions, inside the recompiler; no part of the game | `tools/recomp/xenonrecomp/XenonUtils/xex_patcher.cpp`, `tools/recomp/xenonrecomp/XenonUtils/xbox` | BSD-3-Clause (`LICENSES/BSD-xenia.txt`) | <!-- xbox360 -->
| GNU binutils' PowerPC disassembler | reads the program's code, inside the recompiler; no part of the game | `tools/recomp/xenonrecomp/thirdparty/disasm` | GPL-2.0-or-later (`LICENSES/GPL-3.0.txt`) | <!-- xbox360 -->
| [libmspack](https://www.cabextract.org.uk/libmspack/) by Stuart Caie, `lzxd.c` | unpacks default.xex, inside the recompiler; no part of the game | `tools/recomp/xenonrecomp/thirdparty/libmspack` | LGPL-2.1 (`LICENSES/LGPL-2.1.txt`) | <!-- xbox360 -->
| [FFmpeg](https://ffmpeg.org) 9.0.3, the files of its XMA decoder, with our patch | decodes the game's sound | `third_party/ffmpeg`; `libxma.dylib` in the app | LGPL-2.1-or-later (`LICENSES/LGPL-2.1.txt`) | <!-- xbox360 -->
| [simde](https://github.com/simd-everywhere/simde) | vector instructions of the translated program | `tools/recomp/xenonrecomp/thirdparty/simde` | MIT (`COPYING` there) | <!-- xbox360 -->
| [{fmt}](https://github.com/fmtlib/fmt), [toml++](https://github.com/marzer/tomlplusplus), [xxHash](https://github.com/Cyan4973/xxHash), [tiny-AES-c](https://github.com/kokke/tiny-AES-c), [TinySHA1](https://github.com/mohaps/TinySHA1) | parts of the recompiler; not in the game | `tools/recomp/xenonrecomp/thirdparty` | MIT, MIT, BSD-2-Clause, Unlicense, ISC (their texts are there) | <!-- xbox360 -->
| [Dear ImGui](https://github.com/ocornut/imgui) 1.92.9 by Omar Cornut | the overlay's drawing layer: draw list, font atlas, Metal backend. It holds [stb](https://github.com/nothings/stb) by Sean Barrett and the Proggy fonts by Tristan Grimmer and Disco Hello (MIT, their notices are in `imgui_draw.cpp`) | `overlay/third_party/imgui` | MIT (`LICENSES/MIT-imgui.txt`, `LICENSES/MIT-stb.txt`) |
| [Roboto](https://fonts.google.com/specimen/Roboto) Medium, the copy shipped in Dear ImGui's [`misc/fonts`](https://github.com/ocornut/imgui/tree/master/misc/fonts) (byte-identical) | the settings menu's font, compiled in | `overlay/fonts` | Apache-2.0 (`LICENSES/Apache-2.0-Roboto.txt`) |
| [SDL3](https://github.com/libsdl-org/SDL) | window, input, gamepads, sound | `tools/build_deps.sh` builds it; `libSDL3.0.dylib` in the app | Zlib (`licenses/SDL3/LICENSE.txt` in the installer's kit) |
| [sdl2-compat](https://github.com/libsdl-org/sdl2-compat) | SDL2's API on SDL3 (the runtime is written against SDL2) | `tools/build_deps.sh` builds it; `libSDL2-2.0.0.dylib` in the app | Zlib | <!-- xbox -->
| TODO(port): MoltenVK, the Vulkan loader, glslang, SPIRV-Tools (Vulkan stacks); FFmpeg and libmspack (LGPL-2.1, relinked on the player's Mac, source published with each release); toml++, fmt, xxHash... | | | TODO(port) | <!-- starter -->
