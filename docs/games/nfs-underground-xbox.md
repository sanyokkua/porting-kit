# Need for Speed: Underground (Xbox)

| | |
|---|---|
| Platform | Xbox, see [Xbox notes](../platforms/xbox.md) |
| Engine | EA Black Box: [nfs-blackbox](../engines/nfs-blackbox.md) |
| Region / edition | USA, title id `0x45410047` |
| Built on | the kit's shared Xbox code since v0.2.5. Version 0.1.x: antoxa2584x/nfsu1-sw `d597e08f` (v0.4.0; Linux/Switch; a fork of nfsu2-sw with the same `NFSU2_*` glue names), plus the Underground 2 port's engine ([NFSU2](nfs-underground-2-xbox.md)) |
| Public repo | github.com/sanyokkua/nfsu-xbox-port |
| Latest release | v0.2.6, 2026-12-27 (picture and sound settings, experimental HDR, the black screen in a movie fixed). Before: v0.2.5, 2026-12-24 (the shared code of the kit). v0.2.4, 2026-12-21 (HP1 engine and overlay/installer sync). v0.2.3 2026-12-20 (CoS speed fix). v0.2.2 2026-12-19 (FlatOut backport: lifter, kernel, renderer, sound, the three-zone menu). v0.2.1 2026-12-17 (NFSU2 backport), v0.2.0 2026-12-15 (the kit migration). Earlier: 0.1.0 2026-11-19, 0.1.1 11-23, 0.1.2 11-24, 0.1.3 11-25, 0.1.4 11-28 |
| Migration to the kit's installer, overlay and own code | done, released as v0.2.0 on 2026-12-15 (the pilot); method in [migration.md](../migration.md#removing-other-ports-code-the-clean-room-rewrite), summary below |

## The migration to the kit, in short (v0.2.0, 2026-12-14 to 2026-12-15)

The pilot for the kit's principles. What changed, in the order it was done, and where each lesson went:

1. **Installer:** the kit's SwiftUI app replaced the bash/JXA installer: read-only probe (XDVDFS read in place, 10 section
   digests), copy, translate, compile, app, finish; Stop rolls back; Rebuild keeps saves; legacy 0.1.x installs found by a
   marker. Saves moved out of `game/` (`Partition1\UDATA` rule). Template fixes: legacy keep list, app swapped in last,
   live step progress and "Show details" ([release-and-installer.md](../release-and-installer.md)).
2. **Overlay:** the kit's ImGui overlay with five sections, three-part help, a pad diagram and live test, keyboard map,
   Back+Start / F1 / Cmd+,; the game's pad report built from the overlay's input map; the game's own pause when opened in a
   race. Template fixes: rows hidden under the help panel, a pad exit from the controller test, folder feedback, a see-through
   FPS counter with corner and size ([settings-overlay.md](../settings-overlay.md), [pitfalls.md](../pitfalls.md)).
3. **Own code:** the Metal renderer and effects, the Mac host, the guest kernel and timing, the pushbuffer executor, USB and
   the game hooks were written again clean-room (fact sheet first, code from it alone, then a structure review); the other
   ports' code and credits left. The recompiler (xboxrecomp, MIT) and the audio chip (xemu, LGPL) stayed.
4. **Game clock:** the Xbox step lock: 30 Hz races exactly as the Xbox, the step clock (the game's counters follow steps, so
   a race replays the same), 60 fps as a tweak (1-3 % physics change). Proof tools: seeded races, pad input by race step,
   step logs (see "Game clock" below).
5. **Picture:** 4:3, 16:9 or the screen's shape, never cut (Fill was removed); Detail Distance (the game's LOD moved out);
   every setting live; Resolution Scale up to 8x.
6. **Real play** (four rounds, with recordings) found the renderer's clip-range bug, the overlay layout issues,
   the installer's silent steps, the Fill crop and the LOD swaps; each was fixed and re-tested before the next round.

Measured on the M1 Pro: install 133-135 s; races at a steady 30 fps (p99 34 ms, no stutters) at 4x with every effect; the
scale ladder in "Every setting live" below.

## How it got its speed

All on an M1 Pro with a 120 Hz screen, in the order the steps were made. The method for every Xbox port: [Make it
fast](../platforms/xbox.md#make-it-fast).

1. **Step lock.** One game step for each picture: 600 of 600 frames two vblanks apart at 30 fps, one apart with the 60 fps tweak; 29.99 and 60.0
   steps a second. Before it, the step followed the Mac's wall time, and nothing else could be measured.
2. **Even pictures.** At 30 fps a picture stood for 3, 4 or 5 refreshes (654, 4,244 and 396 of them); after the new pacing for 4 in 5,365 of 5,366.
   p95 37.5 to 33.3 ms, longest 79.2 to 33.3. At 60 fps 2 refreshes in 10,903 of 10,905 (before 485 / 10,176 / 242 at 1 / 2 / 3). The price: a picture
   comes 24.8 instead of 15.4 ms after its vblank (60 fps: 32.7 instead of 24.0).
3. **No skipped draws, no shader stalls.** Draws wait for their shader in a budget of 200 ms a frame. A 95 s route with an empty record: 0 draws
   skipped, 71 waits, longest 152 ms; later runs 100 and 1 ms. A warm start prepares 25 programs and 52 pipelines first.
4. **Less work per draw and vertex.** Equal draws are merged: 2,507-2,630 draws become 1,379-1,498 calls a frame, with about 1,130 instances. The
   vertex loop of the shared executor came from Chamber of Secrets. No time gain of either was measured here.
5. **Scale caps, measured** with ambient occlusion and Detail 8x (GPU p50 / memory): 1x 6.0 ms / 375 MB, 4x 9.7 / 517, 6x 20.4 / 707, 8x 37.8 /
   969 (28 fps). At 30 fps 7x holds (p99 33.5 and 33.7 ms), 8x does not. At 60 fps 2x is the best measured, but not a clean pass.

**No gain here:** the stutter fixes from HP1 (5 to 15 flips of 50 ms or more before, 5 to 6 after, five of them the test's own pictures; p99
33.5-33.9 ms both); culling (4 to 8 batches a frame, no time measured). **Not measured:** a 60 Hz or external display.

**Traps of the measurements:** a pad script that is not applied on the game's own thread splits two equal runs (applied there: 5,365 and 10,362 steps
identical, also with stalls of 150 to 300 ms). Once draws wait for shaders, a pad script by real time meets other frames, so pictures of
two such runs do not compare. An idle Mac kept a load average of 3 to 4: start a timed run at 75 % idle CPU or more instead.

## Disc facts

- Title id `0x45410047`, XDK 5558, entry `0x164356`, `.text` 1,819,996 bytes.
- Disc check by **10 section digests**, not a whole-file hash: this disc's `default.xbe` has a different SHA-256 than
  reUndr-ps5's reference, yet all ten stored section digests match; its `.text` was media-patched by the image tool
  (extract-xiso). The check compares title id, section sizes and digests, and every section's data but `.text` (the idea
  comes from reUndr-ps5).
- Lift: 82 s, 52 C files; 12,899 functions at first, 13,009 since 0.1.3 (stub check: 36 stubs).
- Player folder `NFS Underground`.
- The XBE imports no timer calls and has no linear CPU textures.

## How it was put together

1. The Underground 2 iOS port's generic delta over nfsu2-sw applied straight (same `nv2a_backend.h`); first build booted
   and raced at 60 fps.
2. The NFSU2 port's `engine/` rebuilt as a commit on that base, generic paths diffed and applied 3-way with
   `git apply --3way --binary`; the lifter stayed nfsu1-sw's: it has NFSU1's own fixes (D3D push-buffer immediates taken for function
   starts, jcc targets for gap prologues). Two conflicts by hand (vblank lock + fine wait; two
   pad hooks).
3. Video rows (Vulkan only upstream) enabled for Metal. **Picture: Fit by default**: Underground's HUD touches the 16:9
   edges and NFSU2's crop would cut it.

## Hooks and addresses

Not portable from NFSU2 without new reverse engineering (NFSU2 addresses): 120 fps clock, step lock, draw distance, car LOD, cube schedule,
hold-A skip, HUD widening, button glyph hashes. NFSU1 needs its own addresses for: 120 fps (title vblank counter + step floor). Draw distance and
car LOD were found on 2026-12-15 ("Detail distance" below). (The 16:10 picture no longer needs a HUD mover: see "Picture shape" below.)

## Problems found and fixes

| Symptom | Cause | Fix |
|---|---|---|
| 12 x87 loads wrong | lifter did not handle 80-bit (m80) loads | lifter fix (0.1.1) |
| Engine fixes from Chamber of Secrets missing | backport round | border colour, LB/RB, press latch, handle lock, read-after-close EOF, wake hand-off, feedback copy; stub check (79 seeds); pad hotplug abort fix (0.1.2) |
| Movie frames look held | sampled hash can miss swizzled texture changes | **checked 2026-11-26, no change:** NFSU1's `.mad` movies are *swizzled* 512x256 A8R8G8B8 textures, so the linear-texture full hash does not apply. A probe found 5 of 1301 frame changes missed, all on the `na_boot` logo (~0.2 s). A fix needs a new rule (full hash for often-changing swizzled textures) |
| (no visible change on the menu-to-race route) | PoA backports | MSL 3.0 shaders; round-5 renderer fixes (depth clamp per pixel, clip-range cull, stencil op 0 = ZERO, rounded alpha test, no fixed-function normal flip); data-call prune (13,009 functions before and after); `immscan` (331 exception-handler thunk hits, none seeded); `XC_FACTORY_AV_REGION` = NTSC-M (0.1.3) |
| Link fails ("Undefined symbols") | NFSU2 code declares two hooks weak; Mach-O needs a definition | weak no-op definitions in the runtime |
| Two Settings… items, Cmd+, goes to SDL's | SDL's menu already has a Settings… item that does nothing | take SDL's item over |
| Boot hangs with extended memory on | the Mac's memory query answers "free, size 0" for regions it does not know; the scan for a free run never moved on | size 0 = unknown; the fixed-address reservation decides |
| After full screen the window stays 3456x2104 instead of 2560x1440 | SDL does not know that AppKit gave the window the whole panel, so its resize finds nothing to change | set content size and centre through AppKit (shared Mac host) |
| Motion Blur row did nothing | blur skip uses NFSU2's surface addresses, which NFSU1 never draws | row hidden (0.1.4) |

## Settings overlay rows shipped

As [NFSU2](nfs-underground-2-xbox.md), plus **Picture** (4:3, 16:9 default, Screen; works at once) and **Detail Distance**
(Original, 2x, 4x default); no Vibration row, no Motion Blur; 60 fps is a Tweaks row (off; races run at the Xbox's 30).
See [settings overlay](../settings-overlay.md).

## Verified

- Quick Race at 60 fps (0.1.0); scripted Quick Race at 4x with bloom: 54-60 fps on an M1 Pro.
- Overlay audit 2026-11-28: all 15 rows reach the game; Picture Fit proven in a 16:10 window; with the default
  `RECOMP_WIDESCREEN=1` the game draws real 16:9.
- 0.1.4: DMG 5.0 MB, `dmg_no_game_code` PASS, headless clean install 129 s (2 min 17 s at 0.1.0). Release checks per
  [release and installer](../release-and-installer.md).

## Pitfalls

- `regen.sh` is not executable: run it with `bash`. It also needs nfsu2-ios's hunk that writes the analysis JSON first.
- `git apply` aborts the whole patch on a binary hunk without a full index: make the diff with `git diff --binary`.
- A patch with Dear ImGui is 3.6 MB, over the publish check's 2 MB limit: the patch record leaves `third_party/` out.
- Renaming `NFSU2_` names to `NFSU1_` also broke CMake's `-DNFSU2_GEN_DIR`: only regen's and the installer's names are
  `NFSU1_*`; the shared glue keeps `NFSU2_*`.

- **Stop in a logo movie (2026-12-27, 0.2.6; rare, old):** a stale idle report of the shared sound code (top issue 115); fixed in the kit.

## Game clock: the Xbox step lock (2026-12-15)

Facts of the Underground 1 title (addresses are for this XBE; the Underground 2 addresses differ):
- The main loop (`sub_0004DF80`) measures each iteration's wall time and passes it to `sub_001410D0(dt)`, which makes the
  game step: `t = dt x 1.0167 + carry`, clamped to 1/60-3/60 s, whole 1/3600 s ticks at `[0x2CA428]`, rounding carry at
  `[0x2CA430]`. With the Mac's wall time the physics step changed from run to run and with every hitch.
- On the Xbox the title flips every **2 NTSC vblanks in a race** (1 in the front end). One Xbox step is therefore 2 x
  1001/60000 s = 1001/30000 s: 122 ticks on average (121/122/123 by the carry), 29.97 steps a second.
- **Default (original game):** every step gets that frame time; flips are paced to the vblanks the steps owe (on time: the
  title's interval; late: 1 vblank until caught up; more than 4 steps behind: given up, a pause and never a burst). The
  carries `[0x2CA430]`, `[0x2CA42C]` are zeroed before a race's first step so every race starts in the same phase.
- **Tweak "60 fps"** (off, "changes game"): constant `dt` 0.01672076 s (float `0x3C88F9FC`), flipped every vblank. `dt x
  1.0167` is 68/4000 s, the carry stays 0, every step is 61 ticks. Physics differ **about 1-3 %** from the Xbox's
  122-tick steps. It was accepted as an experimental tweak (2026-12-15). No Frame Rate row; old `fps` settings
  lines are dropped on update so an old 60 cannot switch the tweak on.
- **Step clock (allow-list):** in a race, on the step thread only, the 11 counter reads that feed game state (an
  effect-element seed, frame deltas, timer stamps) read a counter driven by the steps; every other read (profiling,
  streaming, the loop's own frame time, the replay wait, other threads, menus) keeps the real counter. The list of
  readers is an allow-list found by tracing: a read not on it is never redirected. Without it the shared random state
  drifted in 2 of 4 full races (an extra draw when an effect element outlived its wall-clock seed), though no car changed.
  Readers of the stamps at +0x294, +0x238, +0x7C were not found; not seen to matter.
- Loading screens and the race intro flip at the title's own interval (2), as on the Xbox; menus stay at 1 vblank.

Proven by determinism runs (fixed seed, step-indexed pad script from the green light, M1 Pro; every racer's position and
velocity, the player's angular velocity and orientation, race clock, step and random state compared word by word): two
default runs identical over 5365 steps; two 60 fps runs over 10362; default runs with host stalls of 150-300 ms identical
to the run without; a run with the step clock off identical too (so the step clock guards the random state, not the
cars). Speed: 29.99 steps a second (default), 60.0 (tweak). Career, replays and split screen were not run with the lock.

## Pause from the settings menu (2026-12-15)

The overlay's menu pauses a race by making the game pause itself: after the title's own `XInputGetState`
(`sub_001ED1F7`, once per step; only the first successful read of a step counts) the first read after the menu opened
decides once. If the flow `[0x283434]` is 6 (driving) and the race clock `[[0x273868]+0x14]` is non-zero and changed since
the previous step, Start (`0x10`) is ORed into the returned buttons with an unseen packet number, for at most 3 reads,
and let go as soon as the clock stops. Otherwise nothing is sent: a stopped clock is never "driving", so the press can
not un-pause the game's own pause or act on the finish, and before the green light (clock 0) a button would skip the race
intro. The game's pause menu stays on close; the player drives on with Start. Back + Start (the chord that opens the menu)
is held back from the game until both are let go; Back or Start alone reach it 120 ms late.

Facts (found with `NFSU1_SEED`, `NFSU1_PAD_STEPS`, `NFSU1_STEP_LOG`):
- The race clock advances 120 or 160 a step while driving and stops while the game's pause menu is up; the game clock
  `[0x2CA448]` and the 60 Hz counter `[0x253144]` keep running; the random state does not change while paused.
- Start held 3 steps while driving: the clock stops 3-4 steps later. Start in the pause menu: it runs again 9 steps later.
- In the last 2 s of a drag race ended by a blown engine the clock runs but the game ignores Start; the menu does not
  pause there. Not run: a circuit or sprint finish, real pad play. With the menu never opened, step logs are identical
  before and after the change.
- 0.2.0 (2026-12-15): Quick Race played in several modes and Career at 30 and 60 fps with a PS4 pad, vibration
  included; physics felt unchanged at both rates. Play found the clip-range cull bug (road and garage floor
  missing near the camera, see [pitfalls](../pitfalls.md#renderer)), overlay rows out of view in Controls, no pad exit from
  the controller test, an opaque FPS box, and an installer that looked frozen while translating (2 min with no progress).
  All fixed before release.

## Open

- 120 fps (needs new addresses).
- One loading screen showed a flat yellow rectangle instead of its picture once (0.2.0); not reproduced on the
  test route or in the recording; unexplained. Soft, smeared light glares are the game's own halo and speed blur (also
  with Effects Off); not compared with a real Xbox.
- The menu pause before the green light: the title takes Start in the race intro and the countdown (see below), but no
  signal is known that tells its pause from a running intro, so the menu sends nothing there.

## Backport from NFS Underground 2 (0.2.1, 2026-12-17)

- **Lifter flag joins** ([xbox.md section 4](../platforms/xbox.md#4-lifter-bugs-found-so-far-check-every-new-title-for-the-same-class)):
  3 of 13,016 functions change, no warning left: `sub_00045D90` (a one-time race-start cue choice; the changed path is
  reached only with more than one player or special flags, inferred), `sub_000837D0` (toggle that also negates a pair of
  vectors in a car's frame; an event handler at `0x285218`, events 9-0xC, 0x22-0x25, 0x60; the screen is not identified)
  and `sub_001EF455` (XPP USB transfer completion). A probe build saw none of them run on boot, menus, Customize Ride or
  the Quick Race; races are identical to 0.2.0 at 30 fps (4,319 race steps) and 60 fps (9,267).
- **AO removed**: the AO view showed hard straight bands on flat road under an overpass; Effects is Off / Bloom.
- **Start before the green light** (pad-only, `NFSU1_PAD_REPLAY`): Start at race step 200 (fly-by) or 330 (countdown)
  opens the title's pause menu, the random state stops, the green light moves from race step 391 to 701 or 626. Unlike
  NFSU2, the intro is paused too. The random state also stands still on its own for up to 95 steps before the green light,
  so it cannot tell a pause; a RAM diff (paused vs running at the same race steps) found no anchored flag.
- Not needed here: NFSU2's HUD fixes (this port's per-draw HUD shift follows a Picture change and already sits at the
  edges: lap panel 3.3 % from the left at 16:9), the About and help text fixes (they fit at 960x720).
- New proof tools: `NFSU1_PAD_RECORD` / `NFSU1_PAD_REPLAY`, `NFSU1_SHOTS`.
- Played (2026-12-17, M1 Pro, pad, recorded): no glitches. With the 60 fps tweak 3x holds 60 fps; 4x dips to
  about 50 fps with many lights or particles (the step lock slows the game with it). At 30 fps 7x holds; 8x
  does not (28 fps). Same pattern as NFSU2 (3x steady at 60, 4x drops in heavy smoke).

## Picture shape (2026-12-15)

- Fill (zoom the 16:9 picture, cut the sides) hid the race display's edges and the pause menu on a 16:10 Mac. Replaced by
  drawing the game at the chosen shape: Picture = 4:3, 16:9 (default) or Screen (the display's, 4:3..16:9). One value,
  `xbox_video_aspect()`, drives every 16:9 constant: Hor+ projection m00 x 3/(4 x shape) in races (front end: m11 x
  shape x 3/4), the race 2D pass the same, HUD objects move by 320 x (shape x 3/4 - 1) (106.7 at 16:9, 64 at 16:10),
  FEng menus un-squeeze by shape x 3/4, square pixels widen 640 by the same. 16:9 keeps its exact factors.
- Verified with presented-frame shots in a scripted race and the pause menu at 16:9, 16:10-ish (1.547) and 4:3. Not
  checked: displays wider than 16:9, every front-end screen.

## Detail distance (2026-12-15)

- Objects that seem to "light up" or change as the car closes in (far road, barriers, buildings, a traffic pickup) are the
  game's own model swaps, not a renderer fault: it picks a model by the object's size on a 640x480 screen, which shows at
  Mac resolutions. Diagnosed from a 60 fps recording: whole objects change on one frame.
- Scenery: `sub_0004C0E0` (cdecl: view, centre, radius) returns the size; its only caller `sub_0004C1B0` takes the first of
  four models (+0x24) whose threshold (signed words at +0x18) the size reaches, else draws nothing. Cars: `sub_001298F0`
  steps down while the size is under the .rdata table {120, 45, 20, 0} at 0x2047F4; 18 at 0x204804 is the same measure.
  NFSU2's equivalents (`sub_001C6900`, `sub_001C69C0`, 0x35EBA4) do not match byte for byte: found by instruction shape.
- The port's Detail Distance (Original, 2x, 4x default, 6x, 8x) multiplies the scenery size and divides the car table. Drawing only:
  1544 race steps identical x1 vs x4 with the race seeded; no frame or GPU cost measured on an M1 Pro (4x scale, Bloom + AO,
  60 fps). The swaps still happen, farther out.

## Every setting live; scale up to 8x (2026-12-15)

- The Xbox widescreen flag does not change NFSU1's frames: with the flag on and the shape at 4:3 the race and front-end
  frames equal those with the flag off (difference 0), race steps equal. So the flag stays on and Picture switches live
  (`xbox_video_set_aspect`); every user of the shape reads it each frame; square-pixel surfaces are rebuilt on a change.
- 60 fps switches between races: the wanted mode is taken only outside a race (race step < 0), with the lock's timing
  state reset. Switched in the front end, the race equals one started at 60 fps (2055 steps).
- Resolution Scale up to 8x (5120x3840, about 6827 wide with square pixels; Apple GPU texture limit 16384). M1 Pro, race
  with AO: GPU p50 / memory 6.0 ms / 375 MB (1x), 9.7 / 517 (4x), 20.4 / 707 (6x), 37.8 / 969 (8x). At 8x the Mac makes
  28 fps and, as race steps are paced by frames, the game runs about 8 % slower. Race steps equal 1x at every scale.

## Resolution Scale

Base 640×480 (the 4:3 picture), from the 2026-12-15 scale runs (8x = 5120×3840); not re-measured
at 1x on its own. How the steps are explained: [settings-overlay.md](../settings-overlay.md#resolution-scale-2026-12-17).

| Scale | Size | Tier | M1 Pro race GPU p50 (with AO) |
|---|---|---|---|
| 1x | 640×480 | SD | 6.0 ms |
| 2x | 1280×960 | HD 720p | not measured |
| 3x | 1920×1440 | QHD 1440p | not measured |
| 4x | 2560×1920 | QHD 1440p | 9.7 ms |
| 5x | 3200×2400 | 4K UHD 2160p | not measured |
| 6x | 3840×2880 | 4K UHD 2160p | 20.4 ms |
| 7x (highest default) | 4480×3360 | 4K UHD 2160p | not measured; frame p99 33.5-33.7 ms at 30 fps |
| 8x | 5120×3840 | 4K UHD 2160p | 37.8 ms (28 fps) |

Best step at 16:9: MacBook Air 13" (2560×1664) 3x, 1440p monitor 3x, 4K TV 5x. Above that only edges get smoother; 6x and up
miss 60 fps on an M1 Pro (16.7 ms per frame). The menu's help shows the sizes since 0.2.4.

## Controls (official manual, page 5)

Right trigger throttle; left trigger brake/reverse; left stick and D-pad steer; A e-brake (handbrake); B nitrous; X shift up; Y shift down; Black
look back; White change camera; Back reset car; Start pause. Menus: up/down highlight, left/right change, A select, B back, Y help. The right
stick is not used. Source: the 2003 Xbox manual, checked 2026-12-14. NFSU2's loading-screen pad picture (PS2) is a different game and differs.
