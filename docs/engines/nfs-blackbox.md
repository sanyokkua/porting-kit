# Engine: EA Black Box (Need for Speed, 2002-2008)

One engine family under five ports: Hot Pursuit 2 (PS2), Underground and Underground 2 (Xbox), ProStreet and Undercover
(Xbox 360). Between the games, what carries over is the game structure, the *shape* of the hooks (frame time, D3D waits,
mixer, projection) and the menu systems. What does not carry over is every address and the platform layer: each game here
sits on a different console stack.

Platform pages: [PS2](../platforms/ps2.md), [Xbox](../platforms/xbox.md), [Xbox 360](../platforms/xbox360.md).
Shared topics: [top issues](../top-issues.md), [settings overlay](../settings-overlay.md),
[release and installer](../release-and-installer.md).

## Identity and lineage

| Game | Platform | Lineage |
|---|---|---|
| Hot Pursuit 2 | PS2 | the `bWare` engine, "Underground's ancestor" |
| Underground | Xbox | a fork of the Underground 2 software port, same `NFSU2_*` glue names |
| Underground 2 | Xbox | the reference Xbox port: xboxrecomp lift plus an Apple host and a Metal NV2A backend |
| [Most Wanted](../games/nfs-most-wanted-x360.md) | Xbox 360 | on the kit's own runtime (2026-12-24) |
| (Carbon) | Xbox 360 | not ported here; SpeedBreaker's Carbon is the upstream of the next two |
| ProStreet | Xbox 360 | Carbon's engine one year on; Carbon's hooks found again by fingerprinting |
| Undercover | Xbox 360 | ProStreet's successor; ProStreet's tree cloned |

## How to recognise it

- PS2: boot ELF `SLUS_203.62` (Hot Pursuit 2, USA).
- Xbox: `default.xbe` with title ids `0x45410047` (Underground) and `0x4541005A` (Underground 2).
- Xbox 360: `default.xex` with title ids `0x45410822` (ProStreet) and `0x45410876` (Undercover); NFS discs use
  normal (LZX) XEX compression, unlike the Harry Potter 360 discs (basic).
- Movies are VP6, decoded by the game on the 360 titles.

## Architecture (what a porter meets)

- Game logic is deterministic enough to gate on: HP2's five attract-mode demos replay with 0 differing world checksums.
  That gate guards every later step of that port.
- The Xbox 360 titles use a frame-time quantiser, a world-step loop and a D3D layer that spins while it waits for the
  GPU. All three need hooks on a host that is not the console.
- The sound mixer has a CPU budget that must be re-pointed on a faster host.
- Projection code is where widescreen ("Fill Screen") is done: Hor+/Vert+ views by view id, front-end quads, mirror and
  picture-in-picture views.

## Hook patterns that repeat

| Hook | What it does | Where found (see game pages) |
|---|---|---|
| Frame-time lock | game time in whole display refreshes; quantiser and world-step functions | ProStreet: found by fingerprinting Carbon's code (Carbon's `frame_time.cpp` made macro-parameterised and `#include`d); Undercover: found by matching ProStreet's code |
| D3D GPU-wait back-off | sleep instead of spin on hang check and fence wait | one fence-wait function plus device offsets (ProStreet's device is 128 bytes bigger than Carbon's) |
| EA mixer CPU budget | cap the mixer's work per call | a mixer function and a config field |
| Fill Screen (widescreen) | rewrite projection per view id; front end; mirror and PIP | projection function, matrix cache |
| Language | switch the menu language | a `SetCurrentLanguage` function; speech lookup falls back to English when only one bank is on disc |
| `GetExitCodeThread` | the game reads KTHREAD fields the runtime does not fill | override by recording exit codes (Xbox 360) |

## The two game clocks (Underground and Underground 2, Xbox)

Both Xbox titles measure each pass of the main loop with the CPU counter and run one variable step per presented frame;
the step turns the time into whole 1/3600 s ticks with a rounding carry. Addresses differ ([NFSU1](../games/nfs-underground-xbox.md#game-clock-the-xbox-step-lock-2026-12-15),
[NFSU2](../games/nfs-underground-2-xbox.md#game-clock-what-the-step-does)).

| | Underground | Underground 2 |
|---|---|---|
| `dt` | wall time of the previous pass, times 1.0167 | counter time of the previous pass, no factor |
| clamp | 1/60 to 3/60 s | floor 1/60 s (1/30 s in scripted camera sequences, written by the title), cap 3 units |
| Xbox race tick sequence | 121/122/123 (mean 122) | 120/121 (mean 120.4667) |
| game clock | not recorded here | 1/4000 s counter (`0x428A20`) tied to `dt` exactly by the carry |
| video flag | not recorded here | non-zero = NTSC (a fact sheet had it reversed: check by the code) |
| random state | one shared state (its seeding is not recorded here) | one shared state, seeded once at boot from the counter, never per race |

Shared lessons:
- A race flips every 2 NTSC vblanks on an Xbox, so the lock gives each step the title's own flip interval; a race replays
  bit for bit at any host frame rate, scale or stall when the lock and a step clock for the counter readers are in
  place (NFSU1 over 5,365 steps, NFSU2 over 7,554).
- **60 fps changes the game** (one vblank per step; the integration step halves). NFSU1: physics about 1-3 % different.
  NFSU2: 0.39 % slower in wall time, acceleration 2-6 % later, and a collision at 60 that does not happen at 30, after
  which the race diverges. Offer it as a Tweak marked "changes game" with measured wording: the steady difference
  (acceleration, a clean lap) apart from the chaotic divergence after a contact.
- **120 fps is not reachable** where the title floors each step at 1/60 s: a 1/120 s `dt` is raised to 1/60 and the game
  runs at 2x. Check the floor before promising a 120 mode.
- **The shared random state is polluted by audio and render timers.** Sound code draws on the game's one random state when
  the sound hardware and the music stream say so; one car-render particle emitter does too. A proof run needs these on
  a state of their own. Find the draw sites by wrapping the draw function and printing the return address. Left as the
  title has it for players.
- **Check the game's own widescreen:** NFSU2's 16:9 is Vert- (the vertical angle shrinks); offer "Game's own" and Hor+.

## Lessons that carry to the next game on this engine

1. **Fingerprint, do not guess.** A year-older sibling's hooks were found in the next game by running parallel read-only
   agents that matched function shapes. Addresses differ; shapes do not.
2. **Restoring a port's original menus** (any upstream that "PC-ified" a console game): first inventory every menu change
   (a `hook <name>` line or an in-memory screen edit at bundle load), classify each as *menu* (gate it) or *engine*
   (timing, renderer, physics, demos: keep), gate menu hooks with one flag that makes the hook call the original. Hidden
   couplings turned up only after gating: text patches in the language table, a forced language screen that changed the
   demo gate's key timing, an exit save that knew only PC profiles. Prove it with pictures, not only tests.
3. **Never snapshot memory with a GPU write pending.** Copying a dynamic texture that the GPU itself draws into caused
   Undercover's blinking (0.66 to 0.01 flashes per second after the fix).
4. **Buffers the CPU rewrites each frame stall the GPU write guard.** ProStreet: two dynamic vertex buffers, 11-12 ms a
   frame; copy "dynamic" ranges (up to 512 KB) into the ring, sticky for 300 frames. Undercover: a 256 KB CPU-written 3D
   colour-grading texture (~10 ms a frame, same copy rule for textures), and a 600 KB streaming vertex buffer whose
   300-frame recheck cost one ~20 ms wait (each recheck that finds it still rewritten doubles the period, up to 64x).
5. **Check A/B settings before blaming a build.** "It feels slower" reports on HP2 were different `.ini` files.
6. **Ruled out on ProStreet's speed and picture work (do not redo):** tile skipping, scaled resolution, shadow-map
   lending, point sprites, memexport, front-buffer 1x fallback. Not applicable there: HDR highlights (8-bit scene),
   nitrous trails, movie pacing (VP6). Undercover's ruled-out list is a different one, for its object flicker (see its
   page).
7. **XenonRecomp 0019: `bdzlr`/`bdnzlr` do not end a function.** XenonAnalyse took them as `blr`, so the CRT `memset`
   (no `.pdata`) ended at its first `bdzlr` and left the last 1-2 bytes unset for lengths 2-3 bytes past a word: ProStreet
   `sub_82A28680` (1462 call sites), Undercover `sub_82D33280` (2269). Found in the Deathly Hallows Part 1 port as heap
   corruption; check any 360 title's `memset` for it.
8. **One condition variable per wait in the kernel dispatcher** (from the DH1 port): ProStreet's race went from 50.1 to
   59.0 fps under load (A/B on the same machine). `NFSMW_WAKE_ALL=1` restores the broadcast for A/B.
9. **A wide view can change the race.** In NFSU2 (Xbox) the game handles traffic it can see differently, so Hor+ changes
   races slightly while physics stay the same. Keep the game's own view as the default and mark the wide view as an
   option (decision 2026-12-16).
10. **A 60 fps mode changes the feel, not only the speed:** NFSU2 cars took about 3 to 6 % longer to reach 60 and
    100 km/h in the benchmark race, because the physics steps are half-length. Say so in the setting's help.
11. **The race start moves with load timing** (a fraction of a moment either way), so traffic can differ between runs
    with the same seed. Player car and physics are unaffected. A proof run checks that the race starts at the same step.
12. **Road light is baked per vertex** on large road pieces, with a per-piece headlight choice, so lit and dark patches
    have straight edges; this is the game's data (NFSU2 2026-12-17, renderer proven equal to the older build).
13. **Menu pause through the overlay can be exact** (NFSU2: identical race to the pad Start pause at 30 and 60 fps).

## Games on this engine

| Game | Page | Public repo |
|---|---|---|
| Hot Pursuit 2 (PS2) | [page](../games/nfs-hot-pursuit-2-ps2.md) | github.com/sanyokkua/nfs-hp2-ps2-port |
| Underground (Xbox) | [page](../games/nfs-underground-xbox.md) | github.com/sanyokkua/nfsu-xbox-port |
| Underground 2 (Xbox) | [page](../games/nfs-underground-2-xbox.md) | github.com/sanyokkua/nfsu2-xbox-port |
| Most Wanted (Xbox 360) | [page](../games/nfs-most-wanted-x360.md) | nfs-most-wanted-xbox360-port (not public yet) |
| Carbon (Xbox 360) | [page](../games/nfs-carbon-x360.md) | nfs-carbon-xbox360-port (not public yet) |
| ProStreet (Xbox 360) | [page](../games/nfs-prostreet-x360.md) | nfs-prostreet-xbox360-port (not public yet) |
| Undercover (Xbox 360) | [page](../games/nfs-undercover-x360.md) | nfs-undercover-xbox360-port (not public yet) |

Other titles in the family (Shift, Hot Pursuit 2010) are other studios' engines (Slightly Mad, Criterion): the Xbox 360
runtime carries over, game hooks and some renderer behaviour would be new work.
