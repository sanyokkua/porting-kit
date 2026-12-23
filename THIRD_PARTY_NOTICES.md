# Third-party notices

The porting kit is GPL-3.0-or-later ([LICENSE](LICENSE)); files marked `SPDX-License-Identifier: MIT` are this project's own
code under MIT ([LICENSES/MIT.txt](LICENSES/MIT.txt)). The shared code in `shared/` holds the work below. A port that pulls a
layer takes over that layer's rows and licence texts.

| Project | Layer and place | Changed here? | Licence |
|---|---|---|---|
| [xboxrecomp](https://github.com/sp00nznet/xboxrecomp) by sp00nz: the Xbox lifter (Python) and runtime | `shared/xbox/engine/xboxrecomp` | heavily; the Xbox ports' `NOTICE` lists the parts written again | MIT ([text](LICENSES/MIT-xboxrecomp.txt), [notice](LICENSES/NOTICE-xboxrecomp.txt)) |
| [xemu](https://github.com/xemu-project/xemu): the APU (MCPX sound) and its type shim | `shared/xbox/engine/xboxrecomp/src/apu` | yes | LGPL-2.1-or-later ([text](LICENSES/LGPL-2.1-xemu.txt)) |
| [nfsu1-sw](https://github.com/antoxa2584x/nfsu1-sw) by antoxa2584x: how the game is recompiled; lifter and runtime fixes | `shared/xbox/engine` (from `d597e08f`); its guest kernel and timing code was written again in 2026-12 | yes | no licence file upstream; what remains is used under GPL-3.0-or-later, with credit |
| [nfsu2-ios](https://github.com/myUdav4iik/nfsu2-ios) by myUdav4iik: generic engine changes, as far as they remain | `shared/xbox/engine/xboxrecomp`; its Apple host and Metal renderer were replaced by our own in 2026-12 | yes | as above |
| [reUndr-ps5](https://github.com/bystritskiy/reUndr-ps5) by bystritskiy: the idea of a disc check by section digests | `shared/xbox/mac/xbe_check.py` (written here) | nothing copied | MIT |
| [nfsu1-android](https://github.com/cherepavel/nfsu1-android) by cherepavel: ideas behind the interrupt-hold, KeSetTimer and PulseEvent fixes | `shared/xbox/engine/xboxrecomp/src/kernel` (written here) | nothing copied | GPL-3.0-or-later |
| [Dear ImGui](https://github.com/ocornut/imgui) 1.92.9 by Omar Cornut | `shared/common/overlay/third_party/imgui`; Vulkan backend in `shared/vulkan` | no | MIT ([text](LICENSES/MIT-imgui.txt)) |
| [Roboto](https://fonts.google.com/specimen/Roboto) Medium | `shared/common/overlay/fonts` | no | Apache-2.0 ([text](LICENSES/Apache-2.0-Roboto.txt)) |

Fetched by a build, not in this repository:

| Project | Used for | Licence |
|---|---|---|
| [Capstone](https://github.com/capstone-engine/capstone) 5 | the lifter's x86 disassembler | BSD-3-Clause ([text](LICENSES/BSD-capstone.txt)) |
| [SDL3](https://github.com/libsdl-org/SDL) 3.4.16, [sdl2-compat](https://github.com/libsdl-org/sdl2-compat) 2.32.74 | window, input, sound (`shared/common/tools/build_deps.sh`, pinned by SHA-256) | Zlib |
