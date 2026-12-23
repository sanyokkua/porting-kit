# Third-party notices

@GAME_TITLE@ for Mac (GPL-3.0-or-later, `LICENSE`) is built on the work below. The installer ships each one's license text in
`Contents/Resources/kit/licenses/`. One license text per dependency is in `LICENSES/` (see `LICENSES/README.md`).

TODO(port): one row per upstream and library the port really uses; remove the rows it does not. Link every project, pin
versions and commits, and say where its code lives in this repository or in the kit. The rows of the shared code are in the
porting kit's `THIRD_PARTY_NOTICES.md`: a port takes over those of its layers.

| Project | What it gives | Where | License |
|---|---|---|---|
| TODO(port): the runtime this port is built on (e.g. [SpeedBreaker](https://github.com/SpeedBreakerProject) by project(u), [nfsu2-sw](https://github.com/antoxa2584x/nfsu2-sw), [PS2Recomp](https://github.com/ran-j/PS2Recomp)) | the runtime: kernel, GPU, audio, input | `engine/` or `runtime/`, the kit's objects | TODO(port) |
| TODO(port): the recompiler (e.g. [XenonRecomp](https://github.com/hedge-dev/XenonRecomp) by hedge-dev, [xboxrecomp](https://github.com/sp00nznet/xboxrecomp) by sp00nz) | the game's program as C/C++ | `thirdparty/`, the kit's `bin/` | TODO(port) |
| [NFSU2Deadware](https://github.com/LeoDeadware/NFSU2Deadware) by LeoDeadware | checks adapted in the DMG no-game-code test | `tests/dmg_no_game_code.sh` | MIT (`LICENSES/MIT-NFSU2Deadware.txt`) |
| [Dear ImGui](https://github.com/ocornut/imgui) 1.92.9 by Omar Cornut | the overlay's drawing layer: draw list, font atlas, Metal or Vulkan backend (its widgets are not used) | `overlay/third_party/imgui` | MIT (`LICENSES/MIT-imgui.txt`) |
| [Roboto](https://fonts.google.com/specimen/Roboto) Medium, the copy shipped in Dear ImGui's [`misc/fonts`](https://github.com/ocornut/imgui/tree/master/misc/fonts) (byte-identical) | the settings menu's font, compiled in | `overlay/fonts` | Apache-2.0 (`LICENSES/Apache-2.0-Roboto.txt`) |
| [SDL3](https://github.com/libsdl-org/SDL) | window, input, gamepads, sound | `libSDL3.dylib` in the app | Zlib |
| TODO(port): MoltenVK, the Vulkan loader, glslang, SPIRV-Tools (Vulkan stacks); FFmpeg and libmspack (LGPL-2.1, relinked on the player's Mac, source published with each release); Capstone (lifter); toml++, fmt, xxHash... | | | TODO(port) |
