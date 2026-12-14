# Need for Speed: Underground (Xbox)

| | |
|---|---|
| Platform | Xbox, see [Xbox notes](../platforms/xbox.md) |
| Engine | EA Black Box: [nfs-blackbox](../engines/nfs-blackbox.md) |
| Region / edition | USA, title id `0x45410047` |
| Built on | antoxa2584x/nfsu1-sw `d597e08f` (v0.4.0; Linux/Switch; a fork of nfsu2-sw with the same `NFSU2_*` glue names), plus the Underground 2 port's engine ([NFSU2](nfs-underground-2-xbox.md)) |
| Public repo | github.com/sanyokkua/nfsu-xbox-port |
| Latest release | v0.1.4, 2026-11-28 (Motion Blur row removed). Earlier: 0.1.0 2026-11-19, 0.1.1 11-23, 0.1.2 11-24, 0.1.3 11-25 |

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

Not portable from NFSU2 without new reverse engineering (NFSU2 addresses): 120 fps clock, step lock, draw distance, car LOD,
cube schedule, hold-A skip, HUD widening, button glyph hashes. NFSU1 needs its own addresses for: 120 fps (title vblank
counter + step floor), a HUD mover for 16:10 Fill, draw distance.

## Problems found and fixes

| Symptom | Cause | Fix |
|---|---|---|
| 12 x87 loads wrong | lifter did not handle 80-bit (m80) loads | lifter fix (0.1.1) |
| Engine fixes from Chamber of Secrets missing | backport round | border colour, LB/RB, press latch, handle lock, read-after-close EOF, wake hand-off, feedback copy; stub check (79 seeds); pad hotplug abort fix (0.1.2) |
| Movie frames look held | sampled hash can miss swizzled texture changes | **checked 2026-11-26, no change:** NFSU1's `.mad` movies are *swizzled* 512x256 A8R8G8B8 textures, so the linear-texture full hash does not apply. A probe found 5 of 1301 frame changes missed, all on the `na_boot` logo (~0.2 s). A fix needs a new rule (full hash for often-changing swizzled textures) |
| (not a bug found here) | | nfsu1-sw already had the `ev_waiters` PulseEvent fix, which the other Xbox ports lack |
| (no visible change on the menu-to-race route) | PoA backports | MSL 3.0 shaders; round-5 renderer fixes (depth clamp per pixel, clip-range cull, stencil op 0 = ZERO, rounded alpha test, no fixed-function normal flip); data-call prune (13,009 functions before and after); `immscan` (331 exception-handler thunk hits, none seeded); `XC_FACTORY_AV_REGION` = NTSC-M (0.1.3) |
| Link fails ("Undefined symbols") | NFSU2 code declares two hooks weak; Mach-O needs a definition | weak no-op definitions in the runtime |
| Two Settings… items, Cmd+, goes to SDL's | SDL's menu already has a Settings… item that does nothing | take SDL's item over |
| Motion Blur row did nothing | blur skip uses NFSU2's surface addresses, which NFSU1 never draws | row hidden (0.1.4) |

## Settings overlay rows shipped

As [NFSU2](nfs-underground-2-xbox.md), plus **Picture** (restart; Fit by default); no Draw Distance, no Vibration row, no
Motion Blur; Frame Rate 60/30. See [settings overlay](../settings-overlay.md).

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

## Open

- 120 fps, HUD for 16:10, draw distance (all need new addresses).

## Controls (official manual, page 5)

Right trigger throttle; left trigger brake/reverse; left stick and D-pad steer; A e-brake (handbrake); B nitrous; X shift up; Y shift down; Black look back; White change camera; Back reset car; Start pause. Menus: up/down highlight, left/right change, A select, B back, Y help. The right stick is not used. Source: the 2003 Xbox manual, checked 2026-12-14. NFSU2's loading-screen pad picture (PS2) is a different game and differs.
