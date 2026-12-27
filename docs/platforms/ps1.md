# PlayStation 1 (MIPS R3000A + GTE, GPU, SPU, MDEC, CD-ROM)

Hardware in one paragraph: a 33.8688 MHz MIPS R3000A (32-bit, MIPS I, branch and load delay slots, no FPU) with the GTE
(COP2) doing fixed-point 3D maths. The Sony GPU draws from a 1 MB VRAM through a GP0/GP1 command stream (no depth buffer,
integer vertices, 15-bit colour with dither). The SPU plays 24 ADPCM voices from 512 KB of its own RAM. The MDEC decodes
movie frames; the CD-ROM controller streams data and XA audio. 2 MB main RAM and a 1 KB scratchpad. The BIOS is a kernel
the game calls through the A0/B0/C0 tables and syscalls; games link the PsyQ SDK.

Status (2026-12-06): five ports in one repo, `[nfs-classics-ps1-recompile](https://github.com/sanyokkua/nfs-classics-ps1-recompile)`: [NFS 1](../games/nfs1-ps1.md) (engine
[../engines/ea-origami-nfs1.md](../engines/ea-origami-nfs1.md)), [NFS II](../games/nfs2-ps1.md),
[NFS III](../games/nfs3-ps1.md), [High Stakes](../games/nfs4-ps1.md) and [Porsche Unleashed](../games/nfs5-ps1.md).
Marked "unverified" where it was not proven. Release 0.0.7 (all five, one installer) built 2026-12-06, not published. Related:
[../recompiler-and-runtime.md](../recompiler-and-runtime.md), [../testing-and-debugging.md](../testing-and-debugging.md),
[../pitfalls.md](../pitfalls.md), [../settings-overlay.md](../settings-overlay.md),
[../release-and-installer.md](../release-and-installer.md), [../licensing-and-credits.md](../licensing-and-credits.md).

## 1. Start here: the stack that was built

No GPL-compatible PS1 static recompiler existed at the start (2026-12-04): the published ones were PolyForm
Noncommercial (psxrecomp and a per-game kit built on it) or emit C# (RecompOne, MIT). So this stack is built from parts:

| Part | What | Licence / origin |
|---|---|---|
| Recompiler | own, Python, `recomp/psxrecomp.py`: MIPS R3000A PS-X EXE -> C. Standard library only, runs on the Command Line Tools' Python 3.9 at install time | GPL-3.0-or-later |
| CPU runtime | `psx_rec.h` (state, memory with mirrors and scratchpad, unaligned access), `psx_cpu.c` (COP0, interrupt entry at poll points, `psx_dispatch`, `psx_call`, exe loading), `psx_interp.c` (a pure interpreter: fallback and test oracle) | GPL-3.0-or-later |
| HLE BIOS | the kernel emulated at high level, so no Sony BIOS image is needed; derived from PCSX-ReARMed's `psxbios.c` | GPL-2.0-or-later file inside a GPL-3.0-or-later runtime |
| Hardware | Beetle PSX (Mednafen PSX module), vendored per file: GPU software renderer, SPU, CD-ROM controller, MDEC, timers, DMA, IRQ, SIO (pads, cards), GTE. Own glue replaces its frontend and CPU (`hw.c`, `beetle_env.c`, `cd_image.c`) | GPL-2.0-or-later files only; libretro-common headers MIT |
| Hardware renderer | SwanStation's `GPU_HW_Vulkan` (libretro fork of DuckStation from before its licence change) as a shadow GPU: Beetle keeps timing and VRAM, SwanStation draws the shown picture at up to 8x with PGXP, texture filters and MSAA. Glue `runtime/render/swan/` (section 4b) | GPL-3.0; its Vulkan helpers (from Dolphin) GPL-2.0-or-later; one MIT header |
| Host | SDL3 window, input and audio; a Vulkan presenter on MoltenVK with post passes; the Dear ImGui overlay | GPL-3.0-or-later (shaders are own code) |

A second PS1 game reuses all of this; only `games/<id>/` differs (section 7).

## 2. Recompiler

Model, as built and measured on one executable (1,835 functions, 141,841 instructions, 33 jump tables, 0.8 s):

- **Function starts:** entry, every `jal` target, `lui`/`addiu` pairs and data words that point just after a `jr ra`
  plus its delay slot, plus per-game seeds. A start whose flow reaches an invalid instruction is data and is dropped
  (iterated until stable).
- **One C function per start;** flow-reachable code is copied into it (shared tails are duplicated). `jal` -> C call,
  `jr ra` -> return, `j` to another start -> tail call, `jr reg` -> a `switch` for jump tables or `psx_dispatch()`.
- **Delay slots:** condition first, then the delay slot, then the jump. **Load delay slots:** when the next instruction
  reads the loaded register it gets the old value; `lwl`/`lwr` merge with the pending load.
- **MIPS II trap encodings** (SPECIAL 0x30-0x36, emitted after signed divides) are treated as `break`.
- **Cycles:** +1 per instruction, flushed at block ends. **`PSX_POLL()` on backward branches** (`PSX_POLL_AT(addr)` in
  the generated code) runs events and IRQs; without it a busy-wait loop never sees its interrupt.
- **Config** (`games/<id>/recomp.json`): `seeds`, `not_functions`, `jump_tables`, `funcs_per_file`, `hooks`.
- **Jump tables whose base is either `addu` operand** (`addu t0,t0,v0` with the table in `v0`, NFS II): follow both
  operands, not only `rs`.
- **Jump tables whose base passes through moves** (`addu D,idx,B; addu E,D,zero; lw rX,0(E)`): follow the base register
  through `addu`, or the function falls to the interpreter (5 NFS1 functions did; fixed 2026-12-04, 34 tables).
- **A branch whose delay slot is `jr ra` and whose taken target is another `jr ra`** (a hand-written ctype routine in
  NFS1): emitted as an immediate return with the slot dropped. On the R3000 the caller's instruction at `ra` would run
  twice; this matches the interpreter (once), and `cpu_diff` shows 0 differences. Any address with no compiled function
  still falls back to the interpreter (`psx_dispatch`), logged once per address; count those in a race: it must be 0.
- Compile: 5 files, clang -O1, 6.2 s on 10 cores. Generated code builds at `-O1 -w`.

### Hooks: `rec_<addr>` and `f_<addr>`

A function listed in `recomp.json` `"hooks"` is emitted as `rec_<addr>`; the game's own C in `games/<id>/hooks.c`
defines `f_<addr>` around it and the table points every call at `f_<addr>`. The hook sees every call, including calls
from other recompiled functions, and can set hardware state before and after the original runs:

```c
void f_8001819c(void) { hw_set_widescreen(on); rec_8001819c(); hw_set_widescreen(0); }
```

Two hooks were enough for one game: a loader wait (CD speed for the duration of one file load) and the race loop
(GTE widescreen hack on only while racing). Prefer a hook on a function that bounds the phase you want to change over a
global flag; the phase ends by itself.

### Recompiler vs interpreter spike

`cpu_diff` runs every recompiled function and the pure interpreter from the same random state (random RAM, the exe
loaded) with deterministic hardware, GTE and BIOS stubs, and compares registers, HI/LO, RAM, scratchpad, GTE and a hash
of every hardware interaction. 2026-12-04: 1,373 identical, 0 different, 273 loop on both sides, 190 crashed or timed out
on one side. The examined mismatches were test artefacts: random pointers walk past 2 MB, wrap through the RAM mirror
onto code, so the interpreter runs overwritten instructions and the compiled code does not. Run it as the first go/no-go
before building the runtime ([../testing-and-debugging.md](../testing-and-debugging.md)).

## 3. HLE BIOS

`runtime/bios/psx_bios.c`, from PCSX-ReARMed `libpcsxcore/psxbios.c` (GPL-2.0-or-later, pinned in the port). Kept: the
kernel RAM layout (table of tables at 0x100, ExCB/PCB/TCB/EvCB, A0/B0/C0 tables), interrupt chains and handlers,
events, heap, CD init, pad and card low level, the `bu` file functions, the exception handler. Left out: string, stdio,
thread, root-counter, Exec/Load and GPU DMA functions (add on demand). Changes that were needed:

- **No interpreter loop:** `softCall()` becomes `psx_call()`. Exceptions are taken from C at poll points
  (`bios_exception()`), game handlers run with `psx_call()`, `ReturnFromException` `longjmp`s back.
- **Syscalls run directly** (no exception); critical-section calls use mask 0x401 because the SR is not pushed.
- **Waits advance time** (`R.cycles = R.next_event`) instead of re-running the HLE call.
- **Memory cards are images** the hardware layer attaches; an empty slot gives timeout events. `buopen` with FCREAT looks
  for free directory frames and writes the full 32-bit size; `realloc` follows the kernel (copy, then free).
- Pads: the vblank read takes buttons from the host.
- NFS II added A0 string/memory/stdio (`strlen`, `strcmp`, `memcpy`, `printf`, ...), `setjmp`, B0 `puts`, `GetC0Table`,
  `GetB0Table` and the card file calls `rename`/`delete`/`undelete`: a second game on the same SDK family needed 22 more.
- Calls the game made that PCSX lacks: `exit`, `_ioabort` (ignored), `AddDrv`/`DelDrv` (no-ops, return values unverified).
  Unimplemented calls log `bios: unimplemented A0:xx` once and return 0.

**The game used 44 BIOS functions including the memory-card file system** (`bu00:` open, read, write, firstfile,
nextfile, format) and event-driven card I/O: an HLE BIOS has to cover card events, not only heap and interrupts.

## 4. Hardware: Beetle PSX

Vendored as plain files at their upstream paths at a pinned commit (71 files, no history); the frontend, CPU core, GL and
Vulkan renderers, PGXP, Video CD, CHD/PBP/CCD readers, threaded CD reader, save states and cheats are not taken. Our code
replaces them: `hw.c` (event order and memory decode rewritten for 64-bit CPU cycles, IRQ line, DMA halt), `beetle_env.c`
(fixed options, software-renderer-only hooks, PGXP off, no VCD, stdio for card files), `cd_image.c` (`.cue`/`.bin`, raw
2352-byte tracks, synchronous reads, sub-Q synthesised). `-fwrapv`. **Build with `HAVE_THREADS`** (and libretro-common's
`rthreads`, MIT): without it Beetle's GPU thread compiles to its inline variant and the software renderer runs on the game
thread. With it and `GPU_ThreadSelect(-1)` once per frame (band lanes on the performance cores) an NFS1 race at 4x +
60 fps went 65 -> 169 fps headless (M1 Pro), and the audio underruns stopped. The full file
list with hashes is in the port's `docs/upstream-patches/beetle-psx.md`; keep that file for every vendored set.

- **GPU:** the software renderer, with an internal resolution factor (1x, 2x, 4x; see section 8 for 8x), on its own
  thread with band lanes (above). It is the console's reference picture; the shown picture is normally SwanStation's
  (4b).
- **SPU, CD/XA, MDEC, timers, DMA, IRQ, SIO:** as Beetle. Movies are STR files (Form-1 MDEC video, Form-2 XA audio).
- **GTE:** Beetle's, including its **widescreen hack** (RTPS/RTPT screen X = OFX + IR1 * (H/SZ) * 0.75, integer Q16).
  It reaches only what goes through RTPS/RTPT. Count the game's GTE command sites before relying on it: NFS1 has 4 and
  projects its track on the CPU, so the hack alone stretched the road while narrowing the cars
  ([../engines/ea-origami-nfs1.md](../engines/ea-origami-nfs1.md), "Projection and widescreen").
- **Whole pictures (port patch):** a game that flips (GP1(05h)) mid-field tears, because the software scanout reads VRAM
  line by line. Deferring the flip to vblank is wrong when the game starts the next picture in the old buffer at once.
  The port re-reads a field with a flip at its end from the buffer shown last (`GPU_PortRescanDisplay`): one distinct
  image per game picture, measured.
- **One local patch in the vendored files** (an `#include <stdio.h>`), marked in the file; a getter
  `GPU_get_display_hrange` for the GP1(06h) display range was added.
- **Licences:** read each file's header. Of the 71 files, 16 say GPL-2.0-or-later, 15 are MIT (libretro-common), 39 carry no
  header (their only statement is the repo's `COPYING`, GPL v2 text without an "only" clause). Unverified with the
  authors. Never take DuckStation (CC BY-NC-ND 4.0) code, and never psxrecomp (PolyForm Noncommercial): read them as
  black boxes only ([../licensing-and-credits.md](../licensing-and-credits.md)).
- **Upstream Beetle's hardware renderer (`rhi/`, researched 2026-12-04, not used):** the other `rhi/*` files have no
  licence header under a GPL v2 `COPYING` (possibly GPL-2-only), and MoltenVK lacks `shaderStorageImageMultisample`.
  SwanStation was taken instead (4b).

- **Pads: the NFS games read the pad port themselves** (2026-12-06). NFS1, NFS II and NFS III poll the controller
  through the SIO port, not through BIOS `InitPAD`; an HLE BIOS pad record is never read. To offer an analog pad, set
  the device in Beetle's FrontIO (`FrontIO_SetInput(..., "negcon" | "dualshock", data)`) and fill its data block with
  **uint32 axis magnitudes** (NeGcon: twist, I, II, L). NeGcon gives analog twist steering in all three games.
  DualShock is not worth offering: NFS III ignores the stick and NFS1/NFS II change menu paths for it. The NeGcon
  accelerator differs per game: NFS1 uses II, NFS II and NFS III use I (in NFS III, II brakes and reverses), so the
  trigger mapping is set per game. Changing the controller type in a race pauses the game (it sees a pad swap).

## 4b. Hardware renderer: SwanStation as a shadow GPU (2026-12-05)

Built for NFS1 and shared by every game of the repo (the rows live in the host, not in `games/<id>/`).

- **Shape.** A hook in Beetle's `GPU_Write` and `GPU_WriteDMA` passes every GP0/GP1 word (with the RAM address for
  DMA) to SwanStation's `GPU_HW_Vulkan`. Beetle keeps everything the game can observe: timing, interrupts, GPUSTAT,
  VRAM reads at 1x. SwanStation only draws. Nothing in the game's behaviour depends on the renderer, so the
  determinism gate and the software renderer stay valid references.
- **One device, one queue.** SwanStation's `Vulkan::Context::CreateFromExistingInstance` makes the VkDevice on the
  presenter's instance (without ownership); both sides submit to the same queue under one mutex (SwanStation's submit
  and idle wait are patched to take it; the presenter's submit, present and overlay take it). The picture of each field
  is copied into one of three hand-off images; the presenter samples the newest (`SHADER_READ_ONLY_OPTIMAL`).
- **Settings at field end.** Changes are queued from any thread and applied after the field's commands, between
  `ResetGraphicsAPIState` and `RestoreGraphicsAPIState`. Applied mid-frame, a texture-filter change crashed MoltenVK
  (render pass open). SwanStation re-reads VRAM when its resolution changes: give it Beetle's exact 1x VRAM
  (`ReadVRAM`), or textures vanish.
- **Crop** `DisplayCropMode::Borders` gives the same picture as the software path (frame-for-frame match at 1x).
- **Flush the batch before showing the field.** SwanStation collects primitives into a batch and draws it when it is full
  or the VRAM state changes; DuckStation flushes at vblank, the libretro glue does not. Call `FlushRender()` before
  `UpdateDisplay()` at each field end, or the last primitives of a picture (often its text) are missing or blink (NFS II
  car showcase; VRAM, textures and CLUT were identical to the software renderer, only the shown picture lacked them).
- **GPU slower than the display.** With an expensive setting (4x + xBR + MSAA 4x on an M1 Pro: 22.7 ms per field in a
  race) the game thread waits on SwanStation's command buffer fence, the emulation falls behind and the sound breaks up.
  Use 3 command buffers (the GPU may run two fields behind before the game waits), and let a game that can leave out a
  picture do so when the host is late (field ended more than 4 ms after its time) or the field-end submit waited more
  than 10 ms (`hw_running_late`). NFS II, play-test settings: underruns 185 -> 15. Do not ask the fence instead: MoltenVK
  signals completion late, and at 2x (normal field-end waits 2-8 ms) one picture in seven was left out.
- **Refresh the VRAM read copy per primitive, not per texture page.** Textured draws sample a copy of VRAM; SwanStation
  refreshed it when the texture page changed and the page overlapped anything drawn since the last refresh. Each
  refresh ends the render pass and (with MSAA) resolves the dirty area. NFS II's HUD draws small pieces inside the
  frame buffer: about 20 refreshes a field, GPU waits up to 29 ms and 58 pictures left out per 80 s race at 4x + MSAA
  4x + JINC2. The same check missed draws into the page already in use, so the rear-view mirrors (drawn, then used as
  a texture) were grey or black at every hardware setting. Fix: from the primitive's vertex words still in the FIFO
  (the command word is already popped), take its UV bounds plus 2 texels, convert to VRAM x by the texture depth
  (4-bit u/4, 8-bit u/2), and refresh only if that box or the palette touches the dirty area; whole page for a texture
  window or a wrapping/flipped sprite. After: 0.56 refreshes a field, no wait over 8 ms, no picture left out; frames
  before the mirror appears byte-identical to the old check (2026-12-06).
- **JINC2 drew 1:1 copies black.** Its weight `sin(x·a)·sin(x·b)/x²` is 0/0 = NaN where a pixel centre lands exactly on
  a texel centre, and `mix(nan, limit, 1.0)` keeps the NaN. Bilinear and xBR were fine. Select the limit (`a·b`)
  instead. SwanStation ships the shaders as SPIR-V: keep the patched GLSL template in the repo and rebuild the variants
  with glslangValidator (check first that the unpatched template rebuilds byte-identical).
- **Quit.** Free SwanStation's GPU, shader cache and context explicitly before the presenter destroys the instance
  (after the game thread has stopped). Left to static destructors they ran after `vkDestroyInstance`: a crash on every
  quit (`EXC_BAD_ACCESS` in `MVKQueue::waitIdle` from `~Context`), found by the smoke gate's exit-code check.
- **Cost** (100 s race, user CPU, M1 Pro): software 4x 58 s; hardware 4x 18 s, 8x 21 s, 8x + 60 fps + 16:9 25 s at
  61 fps; 0 audio underruns. KosmicKrisp (Mesa Vulkan on Metal, macOS 26+) gave the same picture and CPU with a slower
  start; MoltenVK kept.
- **PGXP keyed by the screen word.** A recompiled game has no emulated CPU to tag registers, and many PS1 engines
  project on the CPU (NFS1: six functions, GTE only for cars). Record precise values in a table keyed by the 32-bit
  word that goes into the primitive (`y << 16 | x`), from the GTE (Beetle's PGXP values via a hook) and from hooks on
  the game's CPU projectors that redo the maths in floats. Entries live 3 fields; a newer field overwrites; two values
  for one word in one field mark it ambiguous. NFS1: about 66k found, 10k not (2D HUD), 8k ambiguous per 60 fields;
  affine texture warp on road and car gone.
- **Rows** (host, Graphics page): Renderer (hardware default, next start), Internal Resolution 1/2/4/8 (software
  clamped to 4x), Dithering, Precise Vertices, Texture Filtering (nearest/bilinear/JINC2/xBR), Anti-Aliasing (2/4).
  The FPS counter is drawn by the presenter, not burnt into the game picture (the hardware picture never passes
  through the CPU).
- **Settings from the overlay must not deadlock with the renderer.** The presenter applies overlay rows while holding
  the shared queue lock; the game thread held the config lock while `UpdateSettings` took the queue lock: quick changes
  to 8x / xBR / MSAA 4x in a race hung both threads (NFS II round 2). The field end now copies the pending config under
  its lock, releases it, then applies. Test: `NFSC_TEST_SET="frame:key=value,...;+ms:..."` applies rows by settings.ini
  key from the presenter at a frame and then after wall-clock offsets; `NFSC_TEST_CFG_SLOW_MS` slows each apply. Before:
  hung (killed by timeout) with a 300 ms apply and changes 100 ms apart; after: two runs finished, applies 59-552 ms.

## 4c. Widescreen 2D placement, 120 fps, intro skip (2026-12-08, all five NFS PS1 games)

- **HUD at 16:9/16:10 without touching the game's draw code.** A hook at the start of each GPU linked-list DMA (channel
  2, `CHCR` start with linked-list mode) lets the game hook walk the list (packet header: next address + word count,
  end `0xFFFFFF`) and mark packets per RAM word: "narrow" (HUD: keep 4:3 shape and place) or "edge fill" (a cockpit
  dashboard: the middle 60 % of each half narrowed, the outer 40 % stretched to the edge). The marks travel with the
  DMA words into the shadow GPU (spare high bits of the FIFO address) and only move vertex X there; the game, its
  timing and the software renderer see nothing. How to find the HUD in a list, per game: compare one picture's list at
  4:3 and 16:9 (3D packets differ, 2D packets are equal), then split by draw-environment packets (`E3`), a fixed
  packet shape, or a palette the HUD uses.
- **Boxes.** A minimap or dial drawn in its own small drawing area must be narrowed around the picture's centre, not
  the box's, and its scissor narrowed with it, or the content leaves its frame (drawn full-screen). Only for narrowed
  marks: an edge-filled mirror keeps its box.
- **The mirror stays stretched** when the game draws its 3D with the widened camera (NFS1, NFS II); an undistorted
  mirror needs the mirror's own camera, not found.
- **120 fps on a 60 Hz console.** The game renders two blended pictures per emulated field; after the first, the runtime
  publishes the picture on display in the middle of the field and the presenter shows it one refresh before the field's
  own picture. Only when the display is locked at two refreshes per field (120 Hz, VSync); elsewhere 60. The emulated
  GPU must draw 4x as fast. A game that flips inside its render call shows each picture one render late, so the
  second render's blend time is half a field ahead of the first.
- **Intro skip.** MDEC command writes (`0x1F801820`) mark "a movie is playing"; the game's own skip button is held
  4 fields in 8 while they come (NFS II ignores 2-3 field presses), until 20 s pass without one (NFS5 starts its
  second boot movie 10.5 s after the first; a menu with a video background, NFS4 and NFS5, writes MDEC too: check that
  the held button selects nothing there).
- **DualShock bytes.** The pad's analog reply is right X, right Y, left X, left Y; Beetle sends its stick 0 first, so
  stick 0 is the right stick. Sending them swapped made every DualShock test say "the game ignores the stick".

## 5. Timing and pacing

- **Pace the host by emulated time, not by the display refresh.** One NTSC progressive field is **566,121 cycles**
  at 33.8688 MHz (59.826 Hz, measured headless at boot and in a race). Pacing at 59.94 Hz ran 0.19 % fast and the audio
  queue overflowed (5 drops in 75 s).
- **Pace by the cycle at which each field ended, not by the CPU's clock.** At boot the CPU clock jumps 1 s (the CD
  spin-up wait) and about 58 fields end in a burst; pacing by the CPU clock let them through at once (10 audio drops and a
  black screen at a windowed start). The hardware layer records `ts_base + ts` at each field's end; the host paces by it:
  0 drops.
- **Display lock with VSync on (2026-12-05, NFS II round 2).** Paced by the 59.83 Hz clock against a 120 Hz screen,
  15 % of new pictures stayed on screen for one or three refreshes (measured on screen, below). When the refresh
  period is a whole fraction of a field within 1 % (60 or 120 Hz), the game thread starts each field on a refresh
  (k = 1 or 2 refreshes per field), the presenter presents only new pictures at k = 2, and each carries
  `VK_GOOGLE_display_timing` `desiredPresentTime` = the display time of its field's start refresh + k. The game then
  runs 0.29 % fast (60.00 Hz); the sound follows with `SDL_SetAudioStreamFrequencyRatio` (1 + 0.05 x queue error,
  clamped to ±2 %). Refreshes come from CVDisplayLink, numbered by output host time / period (not `videoTime /
  videoRefreshPeriod`, which counted 123.5 a second on a ProMotion panel). Off with VSync off, fast-forward, no tick for
  100 ms, or `NFSC_NO_DISPLAY_LOCK=1`. NFS II race, 2x: 100 % of new pictures two refreshes apart (85 % by clock), 0
  sound drops; 4x + xBR + MSAA 4x + full-screen post: 81 % (61 % by clock), the rest GPU load.
- **Measure smoothness on the screen:** `vkGetPastPresentationTimingGOOGLE` (MoltenVK) gives each present's actual time;
  count refreshes between consecutive new pictures (`NFSC_TRACE_PRESENT`: `vkpresent id N new 0|1`, `shown id N at ms`).
  Flip counts and frame hashes sampled in the game miss presentation-phase jitter.
- **Audio:** ignore the queue before the first frame; a full queue is cut back to the target in one go.
- **macOS App Nap and timer coalescing** cost an occasional underrun in a long windowed run. Hold an NSProcessInfo
  activity (user-initiated | latency-critical) for the app's life and run the game thread at user-interactive QoS
  ([../macos.md](../macos.md)). 120 s race at 4x + 60 fps, 3456x2100: 0 underruns, 0 drops, 0 fields later than 40 ms.
- **Count game frames as GP1(05h) display-area flips, not 60 Hz fields:** a 33 fps game must show 33-34, not 59.9.
- **Hand the frame to the display before pacing it:** pacing first held a frame up to a field. With the frame first and a
  2-image vsync swapchain, press-to-present went from 50-75 ms (plus a 3-image queue) to 33-58 ms (plus a 1-image queue).
- Whether a game is "uncapped" must be measured, not read from reviews: this one was a fixed-step simulation on a root
  counter ([../engines/ea-origami-nfs1.md](../engines/ea-origami-nfs1.md)). Check which root counter and which
  interrupt a game's loop waits on before any 30/60 fps work.

## 6. Picture: presenter and post passes

SDL3 window, Vulkan on MoltenVK ([../macos.md](../macos.md)); the software GPU's frame (as large as the internal
resolution) is uploaded and shown by a short chain of own shaders (`runtime/host/shaders/post_*.frag`, GPL-3.0-or-later):

1. scale (Nearest / Bilinear / Sharp Bilinear) into a picture-sized RGBA8 target;
2. for bloom: a dual-filter chain on the game picture (bright part with a soft knee, halved to about 16 lines, at most 6
   levels, RGBA16F, each up step adds the same-size down level);
3. a last pass into the window: contrast-adaptive sharpening (CAS-style), screen-blend bloom, vibrance and contrast
   ("Vivid"), scanlines or scanlines plus an aperture mask, and a vignette (the CRT looks).

- **Crop to the GP1(06h) display range.** The software scanout writes the whole 2800-clock line including overscan.
  Show only the display range: a race went 350 -> 320 px wide (14 px black on the left, 16 px stray VRAM on the right),
  menus 512 px. Without it, side strips show.
- **Aspect options** (4:3, stretch, integer scale) are the presenter's; the widescreen hack is the GTE's (section 4).
- The overlay (Dear ImGui) draws after the post chain ([../settings-overlay.md](../settings-overlay.md)); the idle mouse
  pointer is hidden after 2 s.
- **FXAA and colour grading** (2026-12-06): an own FXAA-style pass (luma edges, walk along the edge, blend) runs on the
  scaled picture before the last pass, so it also smooths the steps a low internal resolution leaves. The last pass
  grades colour (filmic curve, warm/cool balance, saturation, contrast, brightness, gamma, vignette) before the CRT
  look. Each row was proven on the same race frame by mean absolute difference (FXAA 0.95, brightness +3 21.1, a
  repeat run 0.00).
- **Cost:** the software renderer on one thread, M1 Pro, headless race: 4x internal resolution 119 fps (needs 59.8),
  8x 34 fps. Post effects added no audio underruns in 85 s runs with four instances at once.

### Typical render sizes (for Resolution Scale)

Typical, not measured per game. The PS1 GPU's display widths are 256, 320, 368, 512 and 640; heights are 240
(NTSC) or 256 (PAL) progressive, 480 or 512 interlaced. Pixels are not square: every mode is shown at 4:3.
- 3D games: mostly 320×240 (PAL 320×256); some 512×240 or 640×240.
- Menus, title screens and stills: sometimes 640×480 interlaced, while the races or levels use 240 lines.
- In the kit: NFS1 (PS1) draws 240 lines (its integer aspect mode shows 4 × 240 = 960).
- A base of 240 lines needs 6x for a 1440p monitor and more than 8x for a 4K TV (8x = 1920 lines).

Measure each game's own base at 1x and record it with its scale table in the game page
([games/README.md](../games/README.md#resolution-scale-table),
[settings-overlay.md](../settings-overlay.md#resolution-scale-2026-12-17)). These are starting guesses, not facts about
a game.

## 7. Several games in one repo

PS1 games share the recompiler and the runtime, so one repo can hold several: `recomp/` and `runtime/` shared,
`games/<id>/` per game (`recomp.json`, `hooks.c`, `main.c`, `disc.json`), docs per game (`RESEARCH-<id>.md`,
`PORTING-<id>.md`), one build per game (`-DNFSC_GAME=<id> -DNFSC_EXE=<path>`). The installer recognises the disc by the
SHA-1 of the boot executable listed in `disc.json`. See [../project-structure.md](../project-structure.md) section 10.
Code overlays are built (2026-12-05, NFS II): `recomp.json` `"overlays": [{"file", "base"}]` patches each overlay into
the image before functions are found (only an all-zero region may take one); the installer extracts each overlay listed
in `disc.json` with its SHA-1 next to `game.exe`. Find an overlay's base from its own `jal` targets: at the right base
nearly all internal calls land on function starts (NFS II: 1,561 of 1,563; the next best base 232). CD-DA: not needed
by NFS II after all (one data track; music streams from data files), still not built. A later game's other needs come
from its own disc survey, not from the family's.

## 8. Pitfalls with numbers

All measured 2026-12-04 on an M1 Pro unless noted.

| Symptom | Cause | Fix |
|---|---|---|
| Disc errors, `CdlGetlocL` finds the drive paused (error 80h), retries; boot fails | CD read speed above 2x: 5 errors at 3x, 7 at 4x, boot fails at 8x; 0 at 2x. GetlocL fails while the drive has no valid header (seeking after Setloc + ReadN); at 3x+ a sector of the old read arrives after the game started its next seek, and the game's per-sector callback calls GetlocL. A real drive is never faster than 2x, so hardware never shows it | speed up only inside the loader function (a hook) and only to 2x: race load 14 s -> 10 s |
| Memory-card saves lost: the game says "saved", the card file never changes | the HLE BIOS writes the card image in place; Beetle's `FrontIO_SaveMemcardToPath(..., false)` writes only when the device's own dirty count rose, which BIOS writes never raise | mark BIOS writes and force the save; flush the card when the game quits. Prove with a round trip: save, a second boot, load ("RECORDS LOADED"), and a blank card ("NOT FOUND") |
| Audio underruns at 4x; the FPS counter dips to 41-53 | Beetle's GPU thread compiled out (`HAVE_THREADS` unset) | build with threads and band lanes (section 4) |
| About 390 audio underruns in a race, the game runs slow | internal resolution 8x with the software renderer (34 fps headless, needs 59.8) | 8x only with the hardware renderer (4b); the software renderer clamps to 4x |
| Audio queue overflows over time | pacing at 59.94 Hz; the console field is 59.826 Hz | pace by cycles (section 5) |
| Audio garbage or drops in the first seconds | queue filled while the 1 s CD spin-up runs unpaced | ignore audio before the first frame |
| Black and stray-pixel strips at the sides | whole scanout line shown, overscan included | crop to the GP1(06h) display range |
| FPS counter shows 59.9 for a 33 fps game | it counted fields | count GP1(05h) flips |
| A saved setting is ignored at start | the row applied only when changed in the menu; or the host read the setting's variable before the overlay loaded `settings.ini` (Internal Resolution: every start ran at 1x) | apply every saved setting at start, and read what the rows set only after the settings are loaded ([../pitfalls.md](../pitfalls.md), "Host and build") |
| A press shows a frame late | frame handed over after pacing; 3-image vsync queue | hand over before pacing, 2 swapchain images |
| 100+ identical log lines `interpreting <addr>` | a function the recompiler left to the interpreter (jump table through a move, branch with `jr ra` in its slot) | log once per address, then recompile it (section 2) |
| Memory-card code hangs or fails | HLE BIOS lacked card events | cover `bu` functions and card events (section 3) |
| Cars off the road, objects cut in half, roadside sliding in 16:9 | GTE widescreen hack only; the engine projects the track on the CPU | scale camera-space X by 3/4 in the CPU projection paths too; prove with a GPU packet diff (every 3D primitive must change, HUD not) |
| A tear line in every moving race picture | the game flips mid-field (it does on hardware too) | re-read the field at its end from the buffer shown last; 810 -> 502 distinct images for 502 pictures |
| 60 fps: near road and roadside jump every few fields | an index the render reads (track slice) was not in the interpolation snapshot | blend test: at alpha 0 and 1 every picture must equal an Original one; take indices from the nearer step |
| 60 fps: the player's car blinks (missing in some pictures), most in the near chase view | the camera is placed from a value that wraps with the index (distance along the slice): the index came from the nearer step, the distance was not blended | snapshot and blend every value the camera reads, with the last step's advance across the wrap; count car-less pictures in a scripted race (13 of 100 -> 0 of 400) |
| Hardware renderer only: text in a menu pop-up missing or blinking | SwanStation's last batch of the picture not drawn before the field was shown | `FlushRender()` before `UpdateDisplay()` (4b) |
| 16:9: wedges of the clear colour at the edges next to the car, sky turning against the world | near-plane clip corners and the sky ring projected on the CPU, outside the GTE matrix narrowing | narrow camera-space X in every CPU projector too; find them by comparing a projector's input with 16:9 on and off (identical = not narrowed) |
| 60 fps by a faster console still judders (63-65 pictures per second on a 60 Hz screen) | the sim steps outrun the fields (63.8 vs 59.94): about four fields a second show two steps | one picture per field with state blended between steps; the sim position advances by the measured steps per field and is pulled gently towards half a step behind the newest |
| Frame drops and audio underruns in heavy scenes with the hardware renderer | the host GPU is fill-rate bound and the emulation waits for it | 3 command buffers; leave pictures out when late (4b); measure host time per field (`NFSC_TRACE_LOAD`) per setting |
| Crash on every quit with the hardware renderer (exit 139) | SwanStation's context and shader cache destroyed by static destructors after the presenter destroyed the VkInstance | free them explicitly, in order, before the instance (4b); check the exit code in the smoke gate |
| A texture-filter change in a race crashes MoltenVK | renderer settings applied with a render pass open | apply at field end in the reset state (4b) |
| A fatal message box makes a timed test hang until its timeout | the modal box waits for a click | only log fatal errors in timed runs (`NFSC_EXIT_AFTER`) |
| One-time GPU waits of 10-40 ms in the first race with the hardware renderer; a second run is clean | Metal compiles each pipeline variant on first use (the driver logs "AGX: exceeded compiled variants footprint limit"); a texture-filter or MSAA change mid-run recompiles all of them | expected; measure on a second run, and say so in the README known limits |
| 60 fps on a 120 Hz screen jerks with heavy renderer settings, though every field has its picture | the timed present (a lead of 2 refreshes) is reached by the CPU 22 ms early but the GPU work (xBR at 4x) finishes after it for a third of the pictures: shown one refresh late, the next on time (8 and 25 ms) | measure with the display's own present times; grow the lead by one refresh when more than 5 % come late (MoltenVK shows a timed present one refresh after the time asked: compare against the smallest delay seen) |
| Recompiled and interpreted CPU differ in a test | random pointers wrapping through the 2 MB RAM mirror onto code | a test artefact: keep pointers inside RAM, or ignore these cases |

## 9. Test hooks and methods

Names are per port (`NFSC_*` here); a new port keeps the same shapes with its own prefix
([../project-structure.md](../project-structure.md) section 4).

| Switch | What |
|---|---|
| `NFSC_SHOT_FRAMES=<list>` `NFSC_SHOT_DIR=<dir>` | window shots on chosen game frames (the same frame in every run) |
| `NFSC_PAD_SCRIPT=<script>` | scripted pad (headless and windowed) |
| `NFSC_EXIT_AFTER=<s>`, `NFSC_WINDOW_SIZE=<WxH>` | bound a run, fix the window size for shots |
| `NFSC_RAMDUMP` | dump RAM at chosen frames |
| `NFSC_PEEK=addr,...` | print RAM words every 60 vblanks |
| `NFSC_WATCH=addr` | name the function that changed a word (profiling build `-DPSX_PROFILE`) |
| `NFSC_FLIPS=1` | count game frames (GP1(05h) flips) |
| `NFSC_LATENCY` | press-to-present latency test |
| `NFSC_WIDESCREEN=1`, `NFSC_FAST_LOAD=<factor>`, `NFSC_DITHER`, `NFSC_FPS60=1` | force a setting before the menu runs |
| `NFSC_FPS60_ALPHA=<0..1>` | render every interpolated picture at that blend factor (blend test) |
| `NFSC_STEPDUMP=<steps>:<dir>` | RAM right after chosen sim steps (state compare between settings at equal steps) |
| `NFSC_RT=<step>` (debug build `-DPSX_READTRACE`) | the RAM words that step changed and the next picture read: the state an interpolated picture must blend |
| `NFSC_TRACE_LOAD=1` | host time per field outside the pacing wait, every 60 fields (above 16.7 ms the game falls behind) |
| `NFSC_TRACE_SWAN_WAIT=1`, `NFSC_SWAN_BEHIND_MS=<ms>` | the hardware renderer's field-end wait for the GPU; the "behind" threshold |
| `NFSC_TRACE_FPS60=1`, `NFSC_NO_GPU_SKIP=1` | NFS II: per picture field, step, sim position, blend factor, pictures left out; never leave one out |
| `NFSC_TEARING=1` | show the original mid-field flips (no whole-picture readout) |
| `--profile FROM TO` (headless) | call counts with inclusive cycles and stack samples keyed by the last backward branch (`PSX_POLL_AT`) |
| `NFSC_OVERLAY_SCRIPT`, `NFSC_OVERLAY_SHOT` | overlay script and shots ([../settings-overlay.md](../settings-overlay.md)) |

Methods that worked:

- **Same-frame A/B shots:** run twice with equal settings first; the two shots must be byte-identical. Only then is a
  difference between "row on" and "row off" the row alone. Report the mean absolute difference per channel (0-255) at
  fixed frames (menu, loading screen, race). Details: [../testing-and-debugging.md](../testing-and-debugging.md).
- **RAM-dump diff to prove a GTE/projection hack leaves gameplay alone:** dump RAM at fixed frames of a driven race with
  the hack on and off; the dumps may differ only in GPU packet buffers (vertex X/Y and packet links), never in car or AI
  state. Measured: 1,212 words differ, all in two packet-buffer ranges.
- **Interpolation blend test:** force the blend factor (`NFSC_FPS60_ALPHA`). At 1 every interpolated picture must be
  byte-identical to a picture of the original frame rate, at 0 to the picture of the step before; any other picture
  names a render input missing from the snapshot (HUD digits and blink counters aside). It found the track-slice bug.
- **GPU packet diff:** log the GPU DMA linked-list packets of one field (address, words) for two settings; identical
  3D primitives show what a projection hack does not reach. Then `NFSC_WATCH` on a packet word names the writer, and
  its inputs lead to the projector.
- **Profile before optimising:** a 200-vblank profile of a race showed render at 46 M cycles and the sim step at 2.1 M.
- **Read-trace for interpolation state:** instead of guessing which RAM a picture depends on, build with a read map
  (every RAM read of the render sets a bit) and list the words a step changed that the render read. It found the car and
  camera blocks of NFS II in one run and showed which words change in jumps (not to be blended).
- **Judder as a number:** log the shown camera position per field and count fields whose move differs more than 30 %
  from the mean of its neighbours (NFS II: 186 of 1,099 with a picture per step, 11 with blended pictures).
- **Settings load matrix:** the same scripted windowed race with one setting changed at a time, host time per field and
  underruns for each; it showed the cost was the texture filter (xBR) at 4x, not post-processing.
- **A headless build** with frame dumps, a scripted pad and a frame hash is the base of every gate.

## 10. Release model

The same installer-kit model as the other platforms ([../release-and-installer.md](../release-and-installer.md)): the DMG
holds the recompiler, the runtime as objects or sources and the dependencies, never game code; the player picks the
disc image, the installer checks the boot executable by SHA-1, generates, compiles with the Command Line Tools clang and
assembles the app. Keep Beetle's and PCSX-ReARMed's licence texts and the "no game files" notice in the kit.

Built for NFS1 (2026-12-04): the kit is **static libraries** (CPU, BIOS, Beetle glue, Beetle, host with overlay; Release,
macOS 15, `-ffile-prefix-map`, `strip -S`), the Python recompiler (stdlib, Apple's `/usr/bin/python3`), each game's
`disc.json`, `recomp.json`, `hooks.c` and `main.c`, the headers, SDL3 and MoltenVK. One installer serves every game of the
repo: the disc says which. DMG 5.2 MB; install 10.6 s on an M1 Pro. The no-game-code test's name check is
`(f|rec)_80xxxxxx` (the recompiler's function names; the hooks file names 14) and the code windows skip the 2 KB PS-X
EXE header; it fails on a DMG with recompiled code under another name and on one with the executable renamed. SDL3 from
Homebrew targets the build Mac's macOS (minos 27.2 here): build it from source for macOS 15; MoltenVK 1.4.2 from
Homebrew targets 12.0.

Release 0.0.1 build (2026-12-05): the kit also carries `libswan_render.a`; DMG 6.0 MB; install 9 s. The app icon is made
at install from the player's disc: NFS1's title picture is an EA PSH file (`SHPP`, 8-bit entries with a BGR555
palette); `tools/disc_icon.py` decodes one entry, crops it square (per game in `disc.json` "icon"), `sips` and
`iconutil` make the `.icns`. The no-game-code test fails on any `.icns` in the DMG.
