# Engine: EA Black Box (Need for Speed, 2002-2008)

One engine family under seven ports: Hot Pursuit 2 (PS2), Underground and Underground 2 (Xbox), Most Wanted, Carbon, ProStreet and Undercover (Xbox
360). Between the games, what carries over is the game structure, the *shape* of the hooks (frame time, D3D waits, mixer, projection) and the menu
systems. What does not carry over is every address and the platform layer: PS2, Xbox and Xbox 360 each have their own.

Platform pages: [PS2](../platforms/ps2.md), [Xbox](../platforms/xbox.md), [Xbox 360](../platforms/xbox360.md). Shared topics: [top
issues](../top-issues.md), [settings overlay](../settings-overlay.md), [release and installer](../release-and-installer.md).

## Identity and lineage

| Game | Platform | Lineage |
|---|---|---|
| Hot Pursuit 2 | PS2 | the `bWare` engine, "Underground's ancestor" |
| Underground | Xbox | on the kit's shared Xbox code since 0.2.5 |
| Underground 2 | Xbox | on the kit's shared Xbox code since 0.2.4 |
| [Most Wanted](../games/nfs-most-wanted-x360.md) | Xbox 360 | on the kit's own runtime (2026-12-24) |
| [Carbon](../games/nfs-carbon-x360.md) | Xbox 360 | the same runtime; its world clock adds seconds, Most Wanted's counts ticks |
| [ProStreet](../games/nfs-prostreet-x360.md) | Xbox 360 | Carbon's engine one year on |
| [Undercover](../games/nfs-undercover-x360.md) | Xbox 360 | ProStreet's successor |

## How to recognise it

- PS2: boot ELF `SLUS_203.62` (Hot Pursuit 2, USA).
- Xbox: `default.xbe` with title ids `0x45410047` (Underground) and `0x4541005A` (Underground 2).
- Xbox 360: `default.xex` with title ids `0x454107D9` (Most Wanted), `0x454107EC` (Carbon), `0x45410822` (ProStreet) and
  `0x45410876` (Undercover); NFS discs use normal (LZX) XEX compression, unlike the Harry Potter 360 discs (basic).
- Movies are VP6, decoded by the game on the 360 titles.

## Architecture (what a porter meets)

- Game logic is deterministic enough to gate on: HP2's five attract-mode demos replay with 0 differing world checksums. That gate guards every later
  step of that port.
- The Xbox 360 titles use a frame-time quantiser, a world-step loop and a D3D layer that spins while it waits for the GPU: [On the Xbox
  360](#on-the-xbox-360).
- The sound mixer has a CPU budget that must be re-pointed on a faster host.
- Projection code is where widescreen ("Fill Screen") is done: Hor+/Vert+ views by view id, front-end quads, mirror and picture-in-picture views.

## Hook patterns that repeat

| Hook | What it does | Where found (see game pages) |
|---|---|---|
| Frame-time lock | game time in whole display refreshes; quantiser and world-step functions | all four Xbox 360 games; ProStreet's was found by the shape of Carbon's code, Undercover's by ProStreet's |
| D3D GPU-wait back-off | sleep instead of spin on hang check and fence wait | one fence-wait function plus device offsets (ProStreet's device is 128 bytes bigger than Carbon's) |
| EA mixer CPU budget | cap the mixer's work per call | a mixer function and a config field |
| Fill Screen (widescreen) | rewrite projection per view id; front end; mirror and PIP | projection function, matrix cache |
| Language | switch the menu language | a `SetCurrentLanguage` function; speech lookup falls back to English when only one bank is on disc |

## The two game clocks (Underground and Underground 2, Xbox)

Both Xbox titles measure each pass of the main loop with the CPU counter and run one variable step per presented frame; the step turns the time into
whole 1/3600 s ticks with a rounding carry. Addresses differ ([NFSU1](../games/nfs-underground-xbox.md#game-clock-the-xbox-step-lock-2026-12-15),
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
- A race flips every 2 NTSC vblanks on an Xbox, so the lock gives each step the title's own flip interval; a race replays bit for bit at any host
  frame rate, scale or stall when the lock and a step clock for the counter readers are in place (NFSU1 over 5,365 steps, NFSU2 over 7,554).
- **60 fps changes the game** (one vblank per step; the integration step halves). NFSU1: physics about 1-3 % different. NFSU2: 0.39 % slower in wall
  time, acceleration 3 to 6 % later (to 60 and 100 km/h), and a collision at 60 that does not happen at 30, after which the race diverges. Offer it as a Tweak marked "changes
  game" with measured wording: the steady difference (acceleration, a clean lap) apart from the chaotic divergence after a contact.
- **120 fps is not reachable** where the title floors each step at 1/60 s: a 1/120 s `dt` is raised to 1/60 and the game runs at 2x. Check the floor
  before promising a 120 mode.
- **The shared random state is polluted by audio and render timers.** Sound code draws on the game's one random state when the sound hardware and the
  music stream say so; one car-render particle emitter does too. A proof run needs these on a state of their own. Find the draw sites by wrapping the
  draw function and printing the return address. Left as the title has it for players.
- **Where the speed came from** (both games, in order): one step per picture, even pictures on the 120 Hz panel, draws that wait for their shader
  instead of being skipped, less work per vertex, then measured scale caps (7x and 6x at 30 fps). The stutter fixes that helped HP1 gave nothing here.
  Numbers: [Underground](../games/nfs-underground-xbox.md#how-it-got-its-speed), [Underground 2](../games/nfs-underground-2-xbox.md#speed), method:
  [Xbox page](../platforms/xbox.md#make-it-fast).
- **Two locks in crossed order (Underground 2):** the main thread and the file thread take the streaming lock and a queue lock the other way round;
  the console's thread priorities hid it ([Xbox page](../platforms/xbox.md#threads-locks-and-events)).
- **Check the game's own widescreen:** NFSU2's 16:9 is Vert- (the vertical angle shrinks); offer "Game's own" and Hor+.

## On the Xbox 360

Most Wanted, Carbon, ProStreet and Undercover, all on the kit's own runtime. Addresses are on the game pages.

**Finding the places in a new game**

- **Script functions are registered by name.** The reference to "ForceAIControl" leads to the game's driver, others to race start, lap, finish and the
  time of day.
- **Effects:** search an effect's name in the program, then the pointers to it: that is the effects table. The table of effect parameters gives an
  offset for each constant, so every user of `cfBloomScale` is found.
- **Blend modes:** the callers of Direct3D's blend setters, found by the instruction `rlwimi r4,8,19,23`. Undercover names its states and keeps their
  values in the attribute database.
- **Comparing with a sibling** finds little when the compiler is newer: 4,974 of Carbon's 50,643 functions matched Most Wanted's by body, mostly CRT
  and middleware. ProStreet to Undercover went better.

**Hooks that every one of them needs**

| Hook | Why |
|---|---|
| frame's time in whole world steps | [two kinds of clock](#two-kinds-of-world-clock) |
| Direct3D's turn of a GPU wait: spin 20 us, then sleep 50 us | the console may spin; gain not measured |
| the mixer's drop of voices does nothing | an engine stays silent until the next gear when the mixer's thread was held up |
| the menu's matrix, sent again when the picture's shape changes | it goes out only when its address changes; also on the way back to 16:9 |
| size by which models are picked; bloom's constant; share of the blur | settings rows. ProStreet's blur function also draws the player's car |

These differ only in addresses, so a shared helper for frame steps, wait, mixer, driver and effect files would serve the next game; today each port
has its copy.

### Two kinds of world clock

- **Most Wanted counts ticks** of 1/4000 s: 1/60 s is 67, 67, 66 of them and the rest is kept. When it lies near a full step, pictures get 0, 2, 1
  steps. Hold the rest at a half.
- **Carbon, ProStreet and Undercover add seconds** until 1/60 s, after rounding the frame to milliseconds and to 1/3600 s. The adder cuts off: 3/60 as
  a float gives two steps. Hand over whole steps, clear the rests or hold them at a half, and give the adder a little more (Carbon 0.02 of a step).
- The quantiser also records, plays back and fixes times: act only on the ordinary path, by the return address. Undercover asks for frames of 1/15 s
  at times.
- The other rules (start, stalls, never ahead of the clock): [platform page](../platforms/xbox360.md#52-whole-steps-of-the-world).

**What goes by pictures, not by time, at 60**

- The nitrous light trail goes through a car's last three places: half as long at 60. Keep a list of your own and give the places two and four steps
  back (Carbon).
- Map cursors move a fixed way each picture: twice as fast.
- Most Wanted has both and a leaderboard timer; none of the three is checked there.
- Race points are counted once a world step and stay right. Two drives by the game's own driver differ too much to prove that by the score.

**Speed**

- All four copy 64-byte matrices with eight-byte accesses on four-byte borders. That was ProStreet's whole speed problem and a quarter of Undercover's
  main thread ([why](../platforms/xbox360.md#33-accesses-that-trap)).
- Carbon copies the scene 15 times a picture, Undercover three large shadow maps: [copies](../platforms/xbox360.md#35-copies-out-of-edram), [shadow
  maps](../platforms/xbox360.md#34-large-shadow-maps).
- No ambient occlusion in any of them: smoke or glass is in the scene before it could be added, or nothing changed.

**Ending films and scenes** (Undercover): answer the film's question "is it over" with yes. For scenes drawn by the game, run the scene's clock on in
its own steps of 10 ms within one picture, then stop its sound. Many times the speed over many pictures is wrong (132 against 87 mph afterwards), and
calling the end function at once loses events. Prove it by the scene's event log, the car's place and speed.

**Driving tests:** the game's own driver must come on only after the start signal, and scripted controls must be set before each **world step**, not
each picture ([testing](../testing-and-debugging.md#races-without-a-person)).

## Lessons that carry to the next game on this engine

1. **Fingerprint, do not guess.** A year-older sibling's hooks were found in the next game by matching function shapes. Addresses differ; shapes do
   not.
2. **Restoring a port's original menus** (any upstream that "PC-ified" a console game): first inventory every menu change (a `hook <name>` line or an
   in-memory screen edit at bundle load), classify each as *menu* (gate it) or *engine* (timing, renderer, physics, demos: keep), gate menu hooks with
   one flag that makes the hook call the original. Hidden couplings turned up only after gating: text patches in the language table, a forced language
   screen that changed the demo gate's key timing, an exit save that knew only PC profiles. Prove it with pictures, not only tests.
3. **Never copy memory with a GPU write pending.** An older port of Undercover blinked until that rule was kept.
4. **Buffers the game rewrites each frame stall the GPU** when they are read in place: ProStreet's two vertex buffers, Undercover's 256 KB colour
   table and its 600 KB vertex stream. The shared runtime copies pages that are written often.
5. **Check A/B settings before blaming a build.** "It feels slower" reports on HP2 were different `.ini` files.
6. **The faults of older ports of ProStreet and Undercover** (one wake for all waiting threads, a `memset` that left bytes unset) are fixed in the
   shared code: [kernel](../platforms/xbox360.md#10-kernel-xam-and-input), [recompiler](../platforms/xbox360.md#8-recompiler).
7. **A wide view can change the race.** In NFSU2 (Xbox) the game handles traffic it can see differently, so Hor+ changes races slightly while physics
   stay the same. Keep the game's own view as the default and mark the wide view as an option.
8. **A 60 fps mode changes the feel, not only the speed:** NFSU2 cars took about 3 to 6 % longer to reach 60 and 100 km/h in the benchmark race,
   because the physics steps are half-length. Say so in the setting's help.
9. **The race start moves with load timing** (a fraction of a moment either way), so traffic can differ between runs with the same seed. Player car
   and physics are unaffected. A proof run checks that the race starts at the same step.
10. **Straight light bands on the road were the port's own ambient occlusion** (Underground and Underground 2). Road light is also baked per vertex,
    with a per-piece headlight choice, so a draw-by-draw trace found straight edges in the game's data and took them for the cause. Switching ambient
    occlusion off removed the bands. Switch off every effect the port added before tracing the game's data.
11. **Menu pause through the overlay can be exact** (NFSU2: identical race to the pad Start pause at 30 and 60 fps).

## Games on this engine

| Game | Page | Public repo |
|---|---|---|
| Hot Pursuit 2 (PS2) | [page](../games/nfs-hot-pursuit-2-ps2.md) | github.com/sanyokkua/nfs-hp2-ps2-port |
| Underground (Xbox) | [page](../games/nfs-underground-xbox.md) | github.com/sanyokkua/nfsu-xbox-port |
| Underground 2 (Xbox) | [page](../games/nfs-underground-2-xbox.md) | github.com/sanyokkua/nfsu2-xbox-port |
| Most Wanted (Xbox 360) | [page](../games/nfs-most-wanted-x360.md) | github.com/sanyokkua/nfs-most-wanted-xbox360-port |
| Carbon (Xbox 360) | [page](../games/nfs-carbon-x360.md) | github.com/sanyokkua/nfs-carbon-xbox360-port |
| ProStreet (Xbox 360) | [page](../games/nfs-prostreet-x360.md) | github.com/sanyokkua/nfs-prostreet-xbox360-port |
| Undercover (Xbox 360) | [page](../games/nfs-undercover-x360.md) | github.com/sanyokkua/nfs-undercover-xbox360-port |

Other titles in the family (Shift, Hot Pursuit 2010) are other studios' engines (Slightly Mad, Criterion): the Xbox 360 runtime carries over, game
hooks and some renderer behaviour would be new work.
