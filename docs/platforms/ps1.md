# PlayStation 1 (MIPS R3000A + GTE, GPU, SPU, MDEC, CD-ROM)

Hardware in one paragraph: a 33.8688 MHz MIPS R3000A (32-bit, MIPS I, branch and load delay slots, no FPU) with the GTE
(COP2) doing fixed-point 3D maths. The Sony GPU draws from a 1 MB VRAM through a GP0/GP1 command stream (no depth buffer,
integer vertices, 15-bit colour with dither). The SPU plays 24 ADPCM voices from 512 KB of its own RAM. The MDEC decodes
movie frames; the CD-ROM controller streams data and XA audio. 2 MB main RAM and a 1 KB scratchpad. The BIOS is a kernel
the game calls through the A0/B0/C0 tables and syscalls; games link the PsyQ SDK.

Status (2026-12-27): five ports in one repo, [nfs-classics-ps1-recompile](https://github.com/sanyokkua/nfs-classics-ps1-recompile):
[NFS 1](../games/nfs1-ps1.md) (engine [../engines/ea-origami-nfs1.md](../engines/ea-origami-nfs1.md)), [NFS II](../games/nfs2-ps1.md),
[NFS III](../games/nfs3-ps1.md), [High Stakes](../games/nfs4-ps1.md) and [Porsche Unleashed](../games/nfs5-ps1.md). Marked "unverified" where it was
not proven. Release 0.1.0 is of 2026-12-09; version 0.2.0 (2026-12-26) draws with the kit's Metal renderer and has the kit's menu and installer.
Related: [../recompiler-and-runtime.md](../recompiler-and-runtime.md), [../testing-and-debugging.md](../testing-and-debugging.md),
[../pitfalls.md](../pitfalls.md), [../settings-overlay.md](../settings-overlay.md), [../release-and-installer.md](../release-and-installer.md),
[../licensing-and-credits.md](../licensing-and-credits.md).

**Look first at:** [1 the stack](#1-start-here-the-stack-that-was-built), [11 Make it fast](#11-make-it-fast),
[12 Picture faults and their causes](#12-picture-faults-and-their-causes).

## 1. Start here: the stack that was built

No GPL-compatible PS1 static recompiler existed at the start (2026-12-04): the published ones were PolyForm
Noncommercial (psxrecomp and a per-game kit built on it) or emit C# (RecompOne, MIT). So this stack is built from parts:

| Part | What | Licence / origin |
|---|---|---|
| Recompiler | own, Python, `shared/ps1/engine/ps1/recomp/psxrecomp.py`: MIPS R3000A PS-X EXE -> C. Standard library only, runs on the Command Line Tools' Python 3.9 at install time | MIT, in the kit |
| CPU runtime | in the kit: `psx_rec.h` (state, memory with mirrors and scratchpad, unaligned access), `psx_interp.c` (a pure interpreter: fallback and test oracle). In the port: `psx_cpu.c` (COP0, interrupt entry at poll points, `psx_dispatch`, `psx_call`, exe loading) | MIT; GPL-3.0-or-later |
| HLE BIOS | the kernel emulated at high level, so no Sony BIOS image is needed; derived from PCSX-ReARMed's `psxbios.c` | GPL-2.0-or-later file inside a GPL-3.0-or-later runtime |
| Hardware | Beetle PSX (Mednafen PSX module), vendored per file: GPU software renderer, SPU, CD-ROM controller, MDEC, timers, DMA, IRQ, SIO (pads, cards), GTE. Own glue replaces its frontend and CPU (`hw.c`, `beetle_env.c`, `cd_image.c`) | GPL-2.0-or-later files only; libretro-common headers MIT |
| Hardware renderer | the kit's own on Metal (`shared/ps1/engine/ps1/gpu`) as a shadow GPU: Beetle keeps timing and VRAM, it draws the shown picture at up to 8x with exact corners, texture filters and MSAA (section 4b) | MIT, in the kit |
| Host | SDL3 window, input and audio; the picture on Metal with effects (`engine/ps1/host/picture`); the kit's settings menu | GPL-3.0-or-later; the picture MIT, in the kit |

A second PS1 game reuses all of this; only `games/<id>/` differs (section 7).

## 2. Recompiler

Model, as built and measured on one executable (1,835 functions, 141,841 instructions, 33 jump tables, 0.8 s):

- **Function starts:** entry, every `jal` target, `lui`/`addiu` pairs and data words that point just after a `jr ra`
  plus its delay slot, plus per-game seeds. A start whose flow reaches an invalid instruction is data and is dropped
  (iterated until stable).
- **One C function per start;** flow-reachable code is copied into it (shared tails are duplicated). `jal` -> C call,
  `jr ra` -> return, `j` to another start -> tail call, `jr reg` -> a `switch` for jump tables or `psx_dispatch()`.
- **Delay slots:** condition first, then the delay slot, then the jump. **Load delay slots:** when the next instruction
  reads the loaded register it gets the old value; `lwl`/`lwr` merge with the pending load. An `lwl` before a use of its register merged
  with a wrong value until 2026-12-25: found by random programs against the interpreter (`tests/recomp_test.py`), not by cpu_diff: none
  of the five NFS games has such a place (generated code byte for byte the same before and after). So test a recompiler with random programs too, not
  only with the functions of the games at hand. A load's delay is followed into the next instruction only, not over a jump.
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

- **Calls must cost the time of the real kernel.** At no cost the game runs a little ahead. Constant costs per call and interrupt (values in 4d) are
  enough: the first 690 interrupts of NFS 1 then begin within 5 cycles of the older part's. Found by logging every call and interrupt with its cycle.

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
  thread with band lanes (above). It is the console's reference picture; the shown picture is normally the Metal renderer's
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
  SwanStation was taken instead until 2026-12-25, then the kit's own renderer (4b).

- **Pads: the NFS games read the pad port themselves** (2026-12-06). NFS1, NFS II and NFS III poll the controller
  through the SIO port, not through BIOS `InitPAD`; an HLE BIOS pad record is never read. To offer an analog pad, set
  the device in Beetle's FrontIO (`FrontIO_SetInput(..., "negcon" | "dualshock", data)`) and fill its data block with
  **uint32 axis magnitudes** (NeGcon: twist, I, II, L). NeGcon gives analog twist steering in all three games.
  DualShock is not worth offering: NFS III ignores the stick and NFS1/NFS II change menu paths for it. The NeGcon
  accelerator differs per game: NFS1 uses II, NFS II and NFS III use I (in NFS III, II brakes and reverses), so the
  trigger mapping is set per game. Changing the controller type in a race pauses the game (it sees a pad swap). NFS1 reads the type only when a race
  is loaded: a NeGcon plugged in during the race does nothing until the next one.
- **A trigger that is put on another button keeps its own row too.** With the right trigger on Square and R2 left as it is, one press accelerates and
  shifts: the car stands in neutral with the engine at its limit. Set R2's row to "No button" and say so on the controls page.

<a id="4b-hardware-renderer-swanstation-as-a-shadow-gpu-2026-12-05"></a>

## 4b. Hardware renderer: the kit's own, on Metal, as a shadow GPU (2026-12-25)

`shared/ps1/engine/ps1/gpu` (MIT; its README says how it works). It replaced SwanStation's Vulkan renderer, which release 0.1.0 of the five
NFS ports still has. Written from hardware documentation and a list of facts, never from that code.

- **Shape.** A hook where the emulated GPU takes its words (GP0, GP1, the RAM address for DMA) passes each one on. The emulated GPU keeps
  everything the game can observe: timing, interrupts, status, reads at 1x. The renderer only draws, so the determinism gate and the
  software picture stay valid references.
- **One texture for the picture memory,** 1024 x 512 times the scale squared, always readable: palettes, pages and movies come from it. A
  5-bit colour is kept as v * 8 and the mask bit in alpha, so uploaded words stay exact at every scale.
- **Passes end when a primitive reads what was drawn,** by its own texture box and palette, not by the page: games draw small pieces inside
  the frame buffer (about 20 a field in NFS II), and mirrors are drawn and then used as a texture.
- **Texture indices and palettes come from an unscaled copy.** Read from the enlarged picture memory they lie a whole scaled pixel apart. A compute pass
  keeps a 1024 x 512 copy (R16) of each area that was drawn, and the shaders read indices and palettes there. The texture filters then cost 20 to 32 %
  less at 6x and 8x, with the same pictures (recordings drawn again with `tools/replay --time N`; the scene is not recorded here).
- **Framebuffer fetch** instead of blend states: the four ways to blend, the mask bit and each texel's own transparency in one shader; 12
  pipelines, all made at the start. With several samples it runs per sample.
- **Give it the exact 1x memory when the scale changes,** or textures vanish.
- **Draw everything before showing the field.** Collected primitives left for the next field make text blink.
- **Exact corners leave gaps where a near polygon is cut into smaller ones:** the new corner misses the neighbour's long edge by a tenth of
  a pixel, and the background shines through (NFS 1: an orange line in the mirror's road, with every renderer that has exact positions).
  Put such a corner onto the edge at its first use (`DrawList::join`).
- **A game parks 2D beside the picture** (panels that slide in). 2D drawn narrower in a wide picture brings it into view: leave out what lies
  completely outside the console's drawing area (`WideMap::hides`; Porsche Unleashed: single digits at the left edge).
- **Many projected points fall on one pixel** (far road tiles, mirrors). On the console all of them stand on that pixel, so neighbours never come
  apart. Give each pixel word one exact place for every polygon of the picture (the nearest point there, fixed at its first use): a polygon that takes
  its own point opens cracks to the next one, whichever way it chooses (NFS 1: background dashes in the far road, a dotted seam on the car; NFS II).
  To fall back to the whole pixel instead kinks guard rails at their posts. How large the problem is: in one recording 1,227 of 7,430 corners stood
  more than 0.1 console pixel from their own point. Tried and not better: 4 points for each word within a window of depth (8 and 16 were worse), the
  nearest depth (the horizon stayed open), one place for each depth (new light lines).
- **One picture is drawn over several fields,** and the game projects the next one meanwhile. A place that is forgotten at a field's end
  splits the picture there: a light line across the near road (NFS II). Keep it until another part of the picture memory is shown (GP1 05).
- **The depth is chosen per polygon,** it only bends the texture. A game projects the corners of a polygon right after each other: take the
  points with the closest numbers (`PreciseTable`).
- **A game can project one scene at two scales.** NFS III and High Stakes cut near polygons in view space enlarged four times and project the new
  corners with an identity matrix: same place, four times the depth. Mixed in one polygon, walls and fences bend badly. Find the functions
  (depth ratio on the same pixel, by caller) and divide there (`hw_precise_enlarged` in the port).
- **A corner the game works out itself is never projected.** A far point on its pixel then gives it a wild depth. Corners more than four
  times apart in depth that were not projected near each other: no depth for that polygon. (Example: 11,619 beside 225 in one fence of NFS III.)
- **Still open:** thin light strips in the far road of [Porsche Unleashed](../games/nfs5-ps1.md#open); they go with Precise Vertices off.
- **Round filtered colours to 5 bits, do not cut them.** A kernel with negative weights swings a little below an even colour; cut off, that is a
  whole level darker: rings in dithered textures, bands in the sky.
- **JINC2 at a texel's centre** is 0/0: take the limit, or 1:1 copies are black.
- **Record and replay.** `NFSC_GPU_RECORD=<file>:<from>:<to>` (headless too) writes words, marks and exact corners with the memory before and
  after; `tools/replay` draws them again at any setting and compares 1x with the console's memory. Recordings hold game pictures: never in a repo.
- **GPU slower than the display.** Let a game that can leave out a picture do so when the field ended more than 4 ms late or the field's end
  had to wait for the card (`hw_running_late`). Underruns in NFS II with heavy settings went from 185 to 15 (2026-12-06).
- **Exact corners by the screen word.** A recompiled game has no emulated CPU to tag registers, and many PS1 engines project on the CPU
  (NFS1: six functions, GTE only for cars). Record exact values in a table keyed by the word that goes into the primitive
  (`y << 16 | x`), from the GTE and from hooks on the game's own projectors. The rules above say which value to take when several share a word and
  how long to keep it; the first version gave up on such words (NFS1: about 8k of 84k in 60 fields).
- **Checked** (NFS1, 60 fields each, 1x, against the console's memory): menu and movie equal; race 280 of 76,800 pixels differ, where a texture
  coordinate falls exactly on half a texel. The window at 4x against release 0.1.0: no pixel more than 16 of 255 apart.
- **Texture and colour steps** (measured on NFS1 against the emulated chip's memory, 2026-12-25): both step with 12 bits after the point, the rest cut
  off, from the triangle's leftmost corner plus one half. Of 56,687 opaque textured pixels this rule missed 1, exact arithmetic 214. A GPU's exact
  interpolation cannot match it at 1x; it does not matter above.
- **Lines** run through the middles of their pixels at every size. Built from the pixels' corners, sloping lines lost their last pixel at 1x.
- **Give the picture away only after its command buffer is committed.** The presenter could read a texture whose drawing was not yet queued. It also holds
  its own reference: the game's thread may free the texture when the size changes. (Found in a review, not seen on the screen.)
- **Not measured:** its cost against 0.1.0 (0.1.0: software 4x 58 s, SwanStation 4x 18 s, 8x 21 s of CPU per 100 s race, M1 Pro).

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
- **The mirror stays stretched** when the game draws its 3D with the widened camera (still so in NFS II). NFS1's is right since 0.2.0: the
  projection's centre tells the views apart (word 0x8001a484: 160 for the road, 38 for the mirror), and only the road's view is widened.
- **How much to widen.** The X row of the camera's matrix times 3/4 for 16:9 and 5/6 for 16:10.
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

## 4d. The kit's own parts instead of an emulator (2026-12-25)

`shared/ps1/engine/ps1` has every part of the console besides the CPU, MIT, written from public documentation (psx-spx) and
published console measurements, with tests (`tests/run.sh`) and no code of an emulator: `cpu/gte`, `hw/{gpu,dma,irq,timers,cd,spu,mdec,
pads,sio1,machine}`, `kernel/`. `machine` is the clock and the address map; the port's glue is one file of about 450 lines (devices,
callbacks, field hand-over, card files). NFS 1 boots, plays its movies and races on them alone.

How to replace a part, in the order that worked:
1. Write a fact sheet and the part from documentation only, without seeing the old code. Every guess gets a named constant.
2. The new part runs behind the old part's interface (a switch `old | both | own`), first beside it (both get the same calls, answers compared), then
   alone. Random input first: 10 million GTE commands equal, 20,000 blocks of the movie decoder; then the recorded traffic of a race; then the machine.
3. Differences are settled by documentation or by the original disc: what makes a game loop or wait for ever is wrong.

| Part | What only the comparison in a game showed |
|---|---|
| GTE | equal in every register; AVSZ4 takes 6 cycles by the documentation, the old part took 5: 5 kept, so that proofs stay equal |
| Timers | equal for a whole race, same cycle count |
| Kernel | **calls must cost time** (interrupt entry about 1184 cycles, each open event 8, pads 1596); at no cost the game runs ahead |
| CD drive | an acknowledged interrupt **keeps** its answer: the library acknowledges first, then reads; else it asks for ever |
| CD drive | long seeks are not documented: 104 cycles a sector and 9.95 million more from 2250 sectors on, fitted to 12 seeks |
| Sound chip | equal for 3.7 of 4 million samples, then 1 unit apart (reverb). The old part gives 3/4 of the level: kept, or players hear a change |
| Movie decoder | in the 8-bit output 91.7 % of the values equal, the others 1 apart; the published console pictures agree with ours |
| GPU, DMA, clock | menus and movies equal picture by picture; a race starts within 0.1 to 0.2 s of the run with the old GPU |

- **Loading differs, the race does not.** Our drive and kernel load NFS 1's race about 1.9 s sooner, so a script of buttons by field no
  longer matches. With input by **simulation step** (`NFSC_STEP_KEYS`, dumps with `NFSC_STEPDUMP`) the car's record was equal bit for bit
  at 69 points over 1360 steps, with steering, braking and wall hits. Look that the car really moves: a parked car is always equal.
- **Faster disc reading must wait for the game.** Sectors sent at 8 times the speed overtake the program; it sees a gap and reads again and
  again (Beetle's own speed-up does that too). The next sector may come early only when the last one is acknowledged and read,
  no command is under way and the game has left the drive alone for a moment (6,000 cycles; `psx_cd_speed`).
  With this rule our drive at 8 times the speed went from 2,782 disc errors in 4,500 fields to 0 in 4,200 (`shared/ps1/engine/ps1/hw/cd.c`). Sound from
  the disc (XA) keeps its speed. Beetle's drive at 8x: 122 errors in 4,500 fields. A limit of 2x only avoids the fault.
- **They are slower:** about 200 to 218 fields a second in a race without a window, the emulator's parts 600 to 700; the game needs 60. In the window
  every picture was still on time (1,500 of 1,500 at 60, 3,000 of 3,000 at 120, NFS 1). Why is not measured. The published app keeps the emulator's
  parts; ours are a build switch (`-DNFSC_OWN_HARDWARE=ON -DNFSC_OWN_BIOS=ON`).
- NFS 1 picks its loading picture by the clock: a few cycles more give another one in the old build as well. Not a fault.
- A picture taken at the vertical blank is always whole, so no "whole pictures" switch is needed.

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
  (k = 1 or 2 refreshes per field), the presenter presents only new pictures at k = 2, and each asks for the display time of its field's start
  refresh + k (Metal: `presentDrawable:atTime:`; 0.1.0 did it with `VK_GOOGLE_display_timing`). The game then
  runs 0.29 % fast (60.00 Hz); the sound follows with `SDL_SetAudioStreamFrequencyRatio` (1 + 0.05 x queue error,
  clamped to ±2 %). Refreshes come from CVDisplayLink, numbered by output host time / period (not `videoTime /
  videoRefreshPeriod`, which counted 123.5 a second on a ProMotion panel). Off with VSync off, fast-forward, no tick for
  100 ms, or `NFSC_NO_DISPLAY_LOCK=1`. NFS II race, 2x: 100 % of new pictures two refreshes apart (85 % by clock), 0
  sound drops; 4x + xBR + MSAA 4x + full-screen post: 81 % (61 % by clock), the rest GPU load.
- **120 fps: the second picture of a field must not wait for the presenter.** NFS 1 with heavy settings on a loaded Mac gave 46 new pictures a second
  at 120: the game's thread waited for the presenter in the middle of each field, and the display lock was dropped 9 times in 40 s and began anew each
  time. Now the hand-over does not wait and the lock stays through up to 30 bad fields. That alone gave 47.0 new pictures a second, 30 % of them evenly
  spaced, 75 that stood longer than 25 ms. The gain came from **stepping down:** the plan goes from 120 to 60 when 8 of the last 60 fields were late,
  for 2 s at first and up to 32 s when it happens again (`hw_field_plan`): 59.8 a second, 94 % evenly spaced, 2 that stood longer. Quiet Mac, 4x and
  16:9: 119.9 pictures a second on the screen at 120,
  60.0 at 60.
- **Measure smoothness on the screen:** ask the system when each picture appeared (Metal: `addPresentedHandler`, `presentedTime`);
  count refreshes between consecutive new pictures (`NFSC_TRACE_PRESENT`: `shown id N at ms`).
  Flip counts and frame hashes sampled in the game miss presentation-phase jitter.
- **Audio:** ignore the queue before the first frame; a full queue is cut back to the target in one go.
- **Audio follows the Mac's clock** (`shared/ps1/engine/ps1/host/sound_queue.h`). The console's clock and the Mac's differ by a fraction of a
  percent, so a plain queue runs empty or full in the end. Keep a cushion of 50 ms (120 ms at most) and play faster or slower by 5 % of the distance
  from it, 2 % at most; start over when the queue is far ahead. Its test uses a clock that is 0.3 % off; not measured in a game.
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

SDL3 window, Metal; the renderer's texture, or the software GPU's uploaded frame, is shown by a short chain of own shaders
(`shared/ps1/engine/ps1/host/picture_shaders.h`):

1. scale (Nearest / Bilinear / Sharp Bilinear) into a picture-sized RGBA8 target;
2. for bloom: a dual-filter chain on the game picture (bright part with a soft knee, halved to about 16 lines, at most 6
   levels, RGBA16F, each up step adds the same-size down level);
3. a last pass into the window: contrast-adaptive sharpening (CAS-style), screen-blend bloom, vibrance and contrast
   ("Vivid"), scanlines or scanlines plus an aperture mask, and a vignette (the CRT looks).

- **Crop to the GP1(06h) display range.** The software scanout writes the whole 2800-clock line including overscan.
  Show only the display range: a race went 350 -> 320 px wide (14 px black on the left, 16 px stray VRAM on the right),
  menus 512 px. Without it, side strips show.
- **Effects that count lines must count the console's lines** (240 or 480), not those of the enlarged picture. With the wrong count Integer Scale was
  half as large as possible, the CRT lines four times too fine and Lens Flare three times too strong. Each shown picture carries its line count; the
  picture in the middle of a field takes it from the field before.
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
`games/<id>/` per game (`recomp.json`, `hooks.c`, `main.c`, `game.json`), docs per game (`RESEARCH-<id>.md`,
`PORTING-<id>.md`), one build per game (`-DNFSC_GAME=<id> -DNFSC_EXE=<path>`). The installer recognises the disc by the
SHA-1 of the boot executable listed in `game.json`. See [../project-structure.md](../project-structure.md) section 10.
Code overlays are built (2026-12-05, NFS II): `recomp.json` `"overlays": [{"file", "base"}]` patches each overlay into
the image before functions are found (only an all-zero region may take one); the installer extracts each overlay listed
in `game.json` with its SHA-1 next to `game.exe`. Find an overlay's base from its own `jal` targets: at the right base
nearly all internal calls land on function starts (NFS II: 1,561 of 1,563; the next best base 232). CD-DA: not needed
by NFS II after all (one data track; music streams from data files); Porsche Unleashed plays its race music that way. A later game's other needs come
from its own disc survey, not from the family's.

## 8. Pitfalls with numbers

All measured 2026-12-04 on an M1 Pro unless noted.

| Symptom | Cause | Fix |
|---|---|---|
| Disc errors, `CdlGetlocL` finds the drive paused (error 80h), retries; boot fails | CD read speed above 2x: 5 errors at 3x, 7 at 4x, boot fails at 8x; 0 at 2x (Beetle's drive, NFS1). GetlocL fails while the drive has no valid header (seeking after Setloc + ReadN); at 3x+ a sector of the old read arrives after the game started its next seek, and the game's per-sector callback calls GetlocL. A real drive is never faster than 2x, so hardware never shows it | speed up only inside the loader function (a hook), and only as far as each game bears it (2x in NFS1 and II, 4x in High Stakes, 8x in III and Porsche): [Make it fast](#loading). Without a limit only a drive that waits for the game (4d) |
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
| A second race jumps into garbage at 60 or 120 | the step history still held the race before | start the history anew when the previous picture is not of the previous loop |
| Release 0.1.0's renderer only: text in a menu pop-up missing or blinking | SwanStation's last batch of the picture not drawn before the field was shown | `FlushRender()` before `UpdateDisplay()` (4b) |
| 16:9: wedges of the clear colour at the edges next to the car, sky turning against the world | near-plane clip corners and the sky ring projected on the CPU, outside the GTE matrix narrowing | narrow camera-space X in every CPU projector too; find them by comparing a projector's input with 16:9 on and off (identical = not narrowed) |
| 60 fps by a faster console still judders (63-65 pictures per second on a 60 Hz screen) | the sim steps outrun the fields (63.8 vs 59.94): about four fields a second show two steps | one picture per field with state blended between steps; the sim position advances by the measured steps per field and is pulled gently towards half a step behind the newest |
| Frame drops and audio underruns in heavy scenes with the hardware renderer | the host GPU is fill-rate bound and the emulation waits for it | 3 command buffers; leave pictures out when late (4b); measure host time per field (`NFSC_TRACE_LOAD`) per setting |
| Release 0.1.0 and older: crash on every quit with the hardware renderer (exit 139) | SwanStation's context and shader cache destroyed by static destructors after the presenter destroyed the VkInstance | free them explicitly, in order, before the instance (4b); check the exit code in the smoke gate |
| Release 0.1.0 and older: a texture-filter change in a race crashes MoltenVK | renderer settings applied with a render pass open | apply at field end in the reset state (4b) |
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
| `NFSC_TRACE_GPU_BUSY=1`, `NFSC_FORCE_LATE=...` | the wait for the GPU at a field's end; make chosen fields late to test the steps down from 120 |
| `NFSC_STEP_KEYS="step:buttons,..."` | buttons by simulation step: the same race with builds that load at other speeds |
| `NFSC_TRACE_CARS=1`, `NFSC_TRACE_PICTURES=1` | cars near the camera that a picture leaves out; the order of pictures |
| `NFSC_GPU_RECORD=<file>:<from>:<to>` | record the graphics commands; `tools/replay` draws them again, `--time N` measures |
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
- **One number for each picture:** how much it differs from the two beside it. The worst one of a race finds a single wrong picture; the game's own
  rate gives the limit (NFS1: worst 454 at Original, 2331 at 60 with a fault, 387 without it).
- **A rule found from a recording:** for a console rule nobody documents, write a tool that tries each candidate on the recorded commands and counts wrong
  pixels. The texture step rule in 4b was found so (1 of 56,687 wrong, exact arithmetic 214).
- **A headless build** with frame dumps, a scripted pad and a frame hash is the base of every gate.

## 10. Release model

The same installer-kit model as the other platforms ([../release-and-installer.md](../release-and-installer.md)): the DMG
holds the recompiler, the runtime as objects or sources and the dependencies, never game code; the player picks the
disc image, the installer checks the boot executable by SHA-1, generates, compiles with the Command Line Tools clang and
assembles the app. Keep Beetle's and PCSX-ReARMed's licence texts and the "no game files" notice in the kit.

Built for NFS1 (2026-12-04): the kit is **static libraries** (CPU, BIOS, Beetle glue, Beetle, host with overlay; Release,
macOS 15, `-ffile-prefix-map`, `strip -S`), the Python recompiler (stdlib, Apple's `/usr/bin/python3`), each game's
`game.json`, `recomp.json`, `hooks.c` and `main.c`, the headers, SDL3 and MoltenVK. One installer serves every game of the
repo: the disc says which. DMG 5.2 MB; install 10.6 s on an M1 Pro. The no-game-code test's name check is
`(f|rec)_80xxxxxx` (the recompiler's function names; the hooks file names 14) and the code windows skip the 2 KB PS-X
EXE header; it fails on a DMG with recompiled code under another name and on one with the executable renamed. SDL3 from
Homebrew targets the build Mac's macOS (minos 27.2 here): build it from source for macOS 15; MoltenVK 1.4.2 from
Homebrew targets 12.0.

Release 0.0.1 build (2026-12-05): the kit also carries `libswan_render.a`; DMG 6.0 MB; install 9 s. The app icon is made
at install from the player's disc: NFS1's title picture is an EA PSH file (`SHPP`, 8-bit entries with a BGR555
palette); `tools/disc_icon.py` decodes one entry, crops it square (per game in `game.json` "icon"), `sips` and
`iconutil` make the `.icns`. The no-game-code test fails on any `.icns` in the DMG.

**Refuse an image the game cannot read** (0.2.0): a cut-off file, sectors of 2,048 bytes instead of 2,352, a `.cue` with a byte order mark, a track
without `INDEX 01` or with a wrong number. The check of the installer uses the same rules as the game's own disc reader and says the reason.

## 11. Make it fast

All numbers from the NFS games, M1 Pro.

**Measure first**

1. Host time of a field outside the pacing wait (`NFSC_TRACE_LOAD=1`): a field has 16.7 ms.
2. Is it the processor or the graphics chip? A profile showed the picture at 46 million cycles of the console and the simulation step at 2.1 million
   in 200 fields: the game's own logic is never the problem.
3. One setting at a time in the same scripted race. In NFS II only the texture filter xBR at 4x and more cost much, not the effects after it.
4. The times at which pictures appear on the screen, in a second run (pipelines are made in the first).

**Then**

| Step | What was slow | What to do | Gain measured |
|---|---|---|---|
| 1. Draw on the GPU | the software renderer at 8x: 34 fields a second, the game needs 60 | a shadow GPU on Metal ([4b](#4b-hardware-renderer-the-kits-own-on-metal-as-a-shadow-gpu-2026-12-25)); the software one stops at 4x | 8x at full speed |
| 2. Threads for the software renderer | the emulator's drawing thread was compiled out | `HAVE_THREADS`, bands on the fast cores | 65 to 169 fields a second (4x, 60 fps) |
| 3. Never let a full GPU hold the game back | the emulation waited for the last picture: 22.7 ms a field in NFS II with heavy settings | three command buffers; leave a picture out when the field ended more than 4 ms late | 10.7 ms a field; sound gaps 185 to 15 |
| 4. Few passes | the readable copy of the picture memory was made new at each change of the texture page, about 20 times a field | end a pass only when a primitive reads what was just drawn | not measured alone |
| 5. Indices and palettes from an unscaled copy | texture filters at a high scale | [4b](#4b-hardware-renderer-the-kits-own-on-metal-as-a-shadow-gpu-2026-12-25) | filters 20 to 32 % cheaper at 6x and 8x |
| 6. 120 on a loaded Mac | the game's thread waited in the middle of a field, and most second pictures came late | do not wait, and step down to 60 while fields are late: [5](#5-timing-and-pacing) | 46 to 59.8 new pictures a second; without the step down only 47.0 |

What a player's Mac bears (full screen, 3x, 16:9): 60 at 60 fps and 120 at 120 fps in all games but NFS II (about 117). At 120 fps xBR needs 4x or
lower: at 6x with xBR NFS II and III fall to 60.

### Loading

Raise the disc's speed **only while the game loads a file** (a hook on its read function, `hw_set_cd_speed`), and find each game's own limit by its
disc errors and repeated reads:

| Game | Race load at 1x | Best useful speed | Why not more |
|---|---|---|---|
| NFS1 | 14 s | 2x: 10 s | errors from 3x on |
| NFS II | 540 fields | 2x: 451 | from 3x the game reads sectors again (43 repeated reads become 84 to 168) |
| NFS III | 705 fields | 8x: 478 | - |
| High Stakes | 1,594 fields | 4x: 1,281 | - |
| Porsche Unleashed | 824 fields | 8x: 546 | - |

The state of the race must be equal at every speed offered. Skipping the logo movies saves more than all of this: 98 s in NFS III, about 2 minutes in
NFS II.

### 60 and 120 pictures a second

- **More pictures, not more steps.** The race keeps its steps and pictures are placed between two of them (rules: section 9 and
  [lessons learned](../lessons-learned.md)). It is experimental: motion can still be uneven in NFS II to Porsche, cause not known.
- **A real 60 from half steps** was tried with NFS1 and is not in the port: see
  [its engine page](../engines/ea-origami-nfs1.md#a-real-60-from-half-steps).

## 12. Picture faults and their causes

| What is seen | Cause | Fix | More |
|---|---|---|---|
| Textures swim, corners shake | whole-pixel corners, textures without depth: the console does so | exact corners from the GTE **and** from the game's own projectors | [4b](#4b-hardware-renderer-the-kits-own-on-metal-as-a-shadow-gpu-2026-12-25) |
| Thin lines of sky between road tiles, bent guard rails | several exact points on one pixel | one place for each screen word in the whole picture | 4b |
| A light line over the near road | a place was forgotten at the end of a field while the picture was still being drawn | keep it until another part of the memory is shown | 4b, [NFS II](../games/nfs2-ps1.md) |
| Near walls and fences badly bent | the game cuts near polygons in space enlarged 4 times: the depth is 4 times too large; or a corner that was never projected | divide in the two cutting functions; no depth for such a polygon | 4b, [NFS III](../games/nfs3-ps1.md) |
| A coloured line in the road or the mirror beside a cut polygon | the new corner misses the neighbour's edge by a tenth of a pixel | put the corner on one of the last 64 edges | 4b |
| Thin light strips in the far road, changing in each picture (Porsche) | open; a lost far corner is part of it | Precise Vertices off | [Porsche](../games/nfs5-ps1.md#open) |
| Walls or road stretched over the view for one picture at 60 or 120 | a counter that only numbers the split pieces was put back after an extra picture | let it run on | [NFS1](../games/nfs1-ps1.md) |
| A car beside the camera is missing for one picture | the car counts for the track slice behind the camera | in extra pictures it stays in the camera's slice | [NFS1](../games/nfs1-ps1.md) |
| The player's car changes its size from picture to picture | the blended records are not the drawn places of the cars | blend the drawn places | [NFS II](../games/nfs2-ps1.md) |
| Mirror grey or black | the picture memory is read in the same page it was just drawn to | end the pass for such a read | 4b |
| Mirror black only with JINC2 | the filter's weight is 0/0 when a pixel lies on a texel's centre | take the limit; test filters with a 1:1 copy | 4b |
| Rings in dithered roofs, bands in the sky | filtered colours were cut to 5 bits | round them | 4b |
| Single digits at the left edge at 16:9 | 2D that the game parks beside the picture | leave out 2D that lies wholly outside the drawing area | 4b |
| Side strips, stray pixels | the whole scanned line is shown | crop to the display range | [6](#6-picture-presenter-and-post-passes) |
| CRT lines too fine, lens flare too strong, integer scale too small | effects counted the enlarged picture's lines | give them the console's line count | [6](#6-picture-presenter-and-post-passes) |
| Road wide, cars narrow at 16:9; wedges at the edges | only the GTE was widened | widen the game's own projectors and its culling matrix too | [8](#8-pitfalls-with-numbers) |
| Text blinks, textures vanish after a change of scale | primitives left for the next field; the renderer did not get the exact memory | draw everything before showing a field; load the 1x memory at a change | 4b |
