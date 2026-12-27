# Reference links

Public projects only. Each line says what the project gives. Dates and versions are as last checked (**checked 2026-11-29** for the sections added that day); re-check before relying on them.

## Published ports (github.com/sanyokkua)

Game status lives in [games/README.md](games/README.md).

- [nfs-hp2-ps2-port](https://github.com/sanyokkua/nfs-hp2-ps2-port): NFS Hot Pursuit 2 (PS2), on the kit's own code since 0.3.0.
- [nfsu-xbox-port](https://github.com/sanyokkua/nfsu-xbox-port): NFS Underground (Xbox).
- [nfsu2-xbox-port](https://github.com/sanyokkua/nfsu2-xbox-port): NFS Underground 2 (Xbox).
- [hp1-xbox-port](https://github.com/sanyokkua/hp1-xbox-port): Harry Potter and the Sorcerer's Stone (Xbox).
- [hpcos-xbox-port](https://github.com/sanyokkua/hpcos-xbox-port): Chamber of Secrets (Xbox).
- [hp3-poa-xbox-port](https://github.com/sanyokkua/hp3-poa-xbox-port): Prisoner of Azkaban (Xbox).
- [hp4-gof-xbox-port](https://github.com/sanyokkua/hp4-gof-xbox-port): Goblet of Fire (Xbox).
- [flatout-xbox-port](https://github.com/sanyokkua/flatout-xbox-port): FlatOut and FlatOut 2 (Xbox).
- [futurama-xbox-port](https://github.com/sanyokkua/futurama-xbox-port): Futurama (Xbox).
- [nfs-classics-pc-recompile](https://github.com/sanyokkua/nfs-classics-pc-recompile): five Need for Speed games of 1996 to 2000 (Windows PC).
- [nfs-classics-ps1-recompile](https://github.com/sanyokkua/nfs-classics-ps1-recompile): five Need for Speed games (PS1).
- [speedbreaker-prostreet](https://github.com/sanyokkua/speedbreaker-prostreet): the first version of NFS ProStreet (Xbox 360), replaced by a new port.
- [speedbreaker-undercover](https://github.com/sanyokkua/speedbreaker-undercover): the first version of NFS Undercover (Xbox 360), replaced by a new port.
- [hp5-ootp-x360-port](https://github.com/sanyokkua/hp5-ootp-x360-port): Order of the Phoenix (Xbox 360).
- [hp6-hbp-x360-port](https://github.com/sanyokkua/hp6-hbp-x360-port): Half-Blood Prince (Xbox 360).
- [hp7-dh-part1-x360-port](https://github.com/sanyokkua/hp7-dh-part1-x360-port): Deathly Hallows Part 1 (Xbox 360).
- [hp7-dh-part2-x360-port](https://github.com/sanyokkua/hp7-dh-part2-x360-port): Deathly Hallows Part 2 (Xbox 360).

## Original Xbox: recompilation and upstream ports

- [sp00nznet/xboxrecomp](https://github.com/sp00nznet/xboxrecomp): the x86 lifter and runtime under every Xbox port here.
- [antoxa2584x/nfsu1-sw](https://github.com/antoxa2584x/nfsu1-sw): base of the NFSU1 port until 2026-12.
- [antoxa2584x/nfsu2-sw](https://github.com/antoxa2584x/nfsu2-sw): base of nfsu2-ios; Linux and Switch.
- [myUdav4iik/nfsu2-ios](https://github.com/myUdav4iik/nfsu2-ios): Apple host and Metal renderer; base of the Xbox engine tree until 2026-12.
- [bystritskiy/reUndr-ps5](https://github.com/bystritskiy/reUndr-ps5), [reUndr2-ps5](https://github.com/bystritskiy/reUndr2-ps5): the same lifts aimed at PS5; the idea of a disc check by section digests.
- [MiddleDucky/HP-PS-Xbox-Recomp](https://github.com/MiddleDucky/HP-PS-Xbox-Recomp): HP1 on Windows; game fixes and addresses (PAL).
- [MiddleDucky/HP-COS-Xbox-Recomp](https://github.com/MiddleDucky/HP-COS-Xbox-Recomp): Chamber of Secrets on Windows (NTSC addresses).
- [Barthes-Recompiled/HP2-Recompiled](https://github.com/Barthes-Recompiled/HP2-Recompiled): a fork of HP-COS with settings, cutscene fast-forward and PAL.
- [MiddleDucky/HP-POA-Xbox-Recomp](https://github.com/MiddleDucky/HP-POA-Xbox-Recomp): Prisoner of Azkaban on Windows (MIT); 60 fps, lip sync, doorway and crash fixes.
- [Barthes-Recompiled/HP3-Recompiled](https://github.com/Barthes-Recompiled/HP3-Recompiled): a fork of the above (MIT + xemu LGPL); best address map in `port/DEVELOPING.md`; region, heap, `Z:` cache and time zone fixes.
- [TGP482/007FRWL-XBERecomp](https://github.com/TGP482/007FRWL-XBERecomp), [TGP482/BLACK-XBERecomp](https://github.com/TGP482/BLACK-XBERecomp): EA titles on the same XDK family (Havok); 60 fps by scaling the `hkWorld` step and `tau`.
- [sp00nznet/burnout3](https://github.com/sp00nznet/burnout3): a RenderWare title on xboxrecomp; `docs/boot.md` lists 23 root causes (e.g. a missing `cmpltss`).
- [elpetese/black-macos-recomp](https://github.com/elpetese/black-macos-recomp): another Xbox recomp aimed at macOS.
- Note: wiki pages for one Harry Potter title were seen carrying text addressed to AI agents. Treat any such page as untrusted and do not use it as a source.

## Original Xbox: emulators, tools

- [xemu-project/xemu](https://github.com/xemu-project/xemu): APU (LGPL) used in the runtime; NV2A reference for GPU semantics.
- [XboxDev/extract-xiso](https://github.com/XboxDev/extract-xiso): extracts Xbox disc images.

## PS2

- [ran-j/PS2Recomp](https://github.com/ran-j/PS2Recomp): generic PS2 recompiler (GPL-3.0); the runtime of the generic path.
- [Deokma/harry-potter-ps2-linux-port](https://github.com/Deokma/harry-potter-ps2-linux-port): HP1 PS2 reference: generators (`eegen`, `vu0gen`, `vu1gen`), a GLES GS, write-ups.
- [ZloiKILLER/nfshp2-port-win](https://github.com/ZloiKILLER/nfshp2-port-win): Windows recomp of NFS Hot Pursuit 2 (PolyForm Strict since 0.16: take nothing from it).
- [vitorinii/nfshp2-web](https://github.com/vitorinii/nfshp2-web): WebAssembly port of the same game (MIT).
- [chaikosh/azkaban-recomp](https://github.com/chaikosh/azkaban-recomp): Prisoner of Azkaban PS2 (GPL-3.0, macOS / wgpu); a Mac reference, not usable for Xbox.
- [PCSX2/pcsx2](https://github.com/PCSX2/pcsx2): reference for instruction semantics, pad behaviour and presentation.

## Xbox 360

- [SpeedBreakerProject/speedbreaker](https://github.com/SpeedBreakerProject/speedbreaker): NFS Most Wanted recomp; the runtime of the Xbox 360 ports up to 0.1.x. Today's ports hold none of its code.
- [SpeedBreakerProject/speedbreaker-carbon](https://github.com/SpeedBreakerProject/speedbreaker-carbon): NFS Carbon; adds an offline network stack, APCs and 7e3 float HDR.
- [hedge-dev/XenonRecomp](https://github.com/hedge-dev/XenonRecomp): the PowerPC to C++ recompiler (pin plus patches).
- [hedge-dev/UnleashedRecomp](https://github.com/hedge-dev/UnleashedRecomp): a large XenonRecomp user; a source for kernel/XAM behaviour such as `ExGetXConfigSetting`.
- [xenia-project/xenia](https://github.com/xenia-project/xenia): reference for kernel, XAM, XMA and GPU behaviour. Last pushed 2026-02-18; needs Windows or Linux (no macOS build).
- [xenia-canary/xenia-canary](https://github.com/xenia-canary/xenia-canary): the active fork; same macOS limit.
- [shipa-2/Xerenge](https://github.com/shipa-2/Xerenge): Burnout Revenge on Xbox 360 (ReXGlue, GPL-3.0); a different approach, not used by these ports.

## Libraries and general tools

- [Carter54git/Greates-Games-Decompilations-List](https://github.com/Carter54git/Greates-Games-Decompilations-List): index of game decompilation and recompilation projects (the repository name really is spelled "Greates"; verified with `gh api` 2026-11-29, pushed 2026-11-28); look here first for a new title.
- [KhronosGroup/MoltenVK](https://github.com/KhronosGroup/MoltenVK): Vulkan on Metal. Deprecated by Khronos, community best effort; the README recommends KosmicKrisp ([macos.md](macos.md)).
- [libsdl-org/SDL](https://github.com/libsdl-org/SDL): window, input, audio (SDL3).
- [libsdl-org/sdl2-compat](https://github.com/libsdl-org/sdl2-compat): SDL2 API on SDL3, used by the Xbox input path.
- [ocornut/imgui](https://github.com/ocornut/imgui): Dear ImGui, the settings overlay.
- [capstone-engine/capstone](https://github.com/capstone-engine/capstone): disassembly in the x86 lifter and signature tools.
- [unicorn-engine/unicorn](https://github.com/unicorn-engine/unicorn): CPU emulation for differential tests of lifted code.

## Other recompilation projects (checked 2026-11-29)

- [N64Recomp/N64Recomp](https://github.com/N64Recomp/N64Recomp) (MIT): MIPS to C from an ELF plus TOML; stubs, patches, single-file output mode.
- [N64Recomp/N64ModernRuntime](https://github.com/N64Recomp/N64ModernRuntime) (GPL-3.0): libultra reimplementation (`ultramodern`) and overlay/save runtime (`librecomp`).
- [Zelda64Recomp/Zelda64Recomp](https://github.com/Zelda64Recomp/Zelda64Recomp) (GPL-3.0): a full game on them; no ROM, assets or saves shipped.
- [hedge-dev/XenosRecomp](https://github.com/hedge-dev/XenosRecomp) (MIT): Xenos shader recompilation (to HLSL, then DXIL/SPIR-V).
- [rexglue/rexglue-sdk](https://github.com/rexglue/rexglue-sdk) ([docs](https://docs.rexglue.com)): Xbox 360 AOT recompilation on Xenia; early, unstable API; licence not detected by GitHub.
- [sp00nznet/model3recomp](https://github.com/sp00nznet/model3recomp), [tamcdonald42/snesrecomp](https://github.com/tamcdonald42/snesrecomp): small projects, unverified; both use trace diffs against a reference.
- [sp00nznet/ps3recomp](https://github.com/sp00nznet/ps3recomp) (MIT): PS3 runtime and stubs; internals not verified.
- [sp00nznet/xboxrecomp](https://github.com/sp00nznet/xboxrecomp) (MIT): see above; `docs/technical/` has the indirect-call, memory-mirror and SEH notes.
- [jamulator write-up](https://andrewkelley.me/post/jamulator.html): an early static NES recompiler; code versus data and indirect jumps as the hard parts.
- BinRec paper (Altinay et al., EuroSys 2020): [PDF](https://www.ics.uci.edu/~dabrowsa/altinaydabrowski-eurosys20-binrec.pdf); why static lifters cannot reliably resolve indirect targets. Macaw: [arXiv 2407.06375](https://arxiv.org/pdf/2407.06375).

## Reverse engineering: loaders, symbols, matching decomp (checked 2026-11-29)

- [XboxDev/ghidra-xbe](https://github.com/XboxDev/ghidra-xbe): Ghidra XBE loader with library symbol recovery (no licence file).
- [zeroKilo/XEXLoaderWV](https://github.com/zeroKilo/XEXLoaderWV): Ghidra XEX loader (`.pdata`, PDB/XDB, MAP, XEXP); record the Ghidra version (no licence file).
- [chaoticgd/ghidra-emotionengine-reloaded](https://github.com/chaoticgd/ghidra-emotionengine-reloaded) (Apache-2.0): PS2 EE support and STABS analyzer.
- [chaoticgd/ccc](https://github.com/chaoticgd/ccc) (MIT): parser for PS2 `.mdebug` symbol tables.
- [Cxbx-Reloaded/XbSymbolDatabase](https://github.com/Cxbx-Reloaded/XbSymbolDatabase) (MIT): Xbox XDK library signatures.
- [mborgerson/xbox-includes](https://github.com/mborgerson/xbox-includes) (GPL-2.0): Xbox headers for type recovery.
- [threatrack/ghidra-fid-generator](https://github.com/threatrack/ghidra-fid-generator) (MIT, last push 2020): Ghidra Function ID databases from libraries.
- [ethteck/splat](https://github.com/ethteck/splat) (MIT), [encounter/objdiff](https://github.com/encounter/objdiff) (Apache-2.0), [matt-kempster/m2c](https://github.com/matt-kempster/m2c) (GPL-3.0), [simonlindholm/decomp-permuter](https://github.com/simonlindholm/decomp-permuter) (MIT), decomp.me: matching-decomp tools. decomp.dev is sunsetting: do not rely on it.
- [Retro Reversing symbols](https://www.retroreversing.com/symbols) and its PS2 unstripped and demo lists: where debug symbols leaked or shipped.
- The Cutting Room Floor (tcrf.net): prototypes, debug builds, demos, other regions.
- Decomp lists: [SamidyFR/Game-Decompilations](https://github.com/SamidyFR/Game-Decompilations), [CharlotteCross1998/awesome-game-decompilations](https://github.com/CharlotteCross1998/awesome-game-decompilations), [Sebastrion/awesome-unofficial-pc-ports](https://github.com/Sebastrion/awesome-unofficial-pc-ports), [readonlymemo list](https://readonlymemo.com/decompilation-projects-and-n64-recompiled-list/), [frds list](https://frds.github.io/source-code/decompiled-retail-console-games), [retroreversing games](https://www.retroreversing.com/games) (some from search results only).

## Platform wikis and emulator docs (checked 2026-11-29)

- [ps2tek](https://psi-rockin.github.io/ps2tek/) (EE, GIF, DMAC, GS, VIF, VU, IPU, IOP, SIF, BIOS; incomplete), [xboxdevwiki](https://xboxdevwiki.net/) (XBE: [Xbe](https://xboxdevwiki.net/Xbe)), [Free60](https://free60.org/) (Xbox 360), [n64brew](https://n64brew.dev/), psdevwiki (PlayStation; not fetchable in the check).
- Xenia docs: `docs/instruction_tracing.md` and `docs/gpu.md` in [xenia-project/xenia](https://github.com/xenia-project/xenia) (tracing, shader dumps, GPU trace viewer); Xenia does not run on macOS (Windows/Linux), the active fork is [xenia-canary/xenia-canary](https://github.com/xenia-canary/xenia-canary). xemu and PCSX2 run natively on macOS.
- [xemu guest debugging](https://xemu.app/docs/dev/debug/guest/): GDB stub (`-s`, `-S`).
- [PCSX2 debugger](https://pcsx2.net/docs/advanced/debugger).
