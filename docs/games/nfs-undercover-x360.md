# Need for Speed: Undercover (Xbox 360)

| | |
|---|---|
| Platform | Xbox 360, see [Xbox 360 notes](../platforms/xbox360.md) |
| Engine | EA Black Box: [nfs-blackbox](../engines/nfs-blackbox.md) |
| Region / edition | USA (En, Fr, Es) |
| Built on | a clone of the [ProStreet](nfs-prostreet-x360.md) tree (SpeedBreaker runtime + XenonRecomp), standalone repo with full history |
| Public repo | github.com/sanyokkua/speedbreaker-undercover |
| Latest release | undercover-v0.1.3, 2026-11-28 (Deathly Hallows Part 2 backports, AA help text fix). First release undercover-v0.1.0, 2026-11-18 |
| Distribution | prebuilt binaries (not yet on the installer model) |

## Disc and XEX facts

- `default.xex` SHA-256 `97ac0c07...e221` (truncated), title id `0x45410876`.
- Text 0x821E0000-0x83085E2C (15 MB); 121,352 functions. Player folder `SpeedBreaker Undercover`.

## Recompile

4,041 fatals to 0: XenonRecomp patch 0011 (`vpkuwus128`), a disassembler fix (405 `mullhwu.` matched before `vsldoi128`),
`data_ranges` for an unreferenced 0x794-byte table after the import thunks, survey fallbacks for `bctr` tail calls, 8 hand
jump tables, 4 `b +4` stub bounds. The 8 bytes before each of the 89 exception-handling functions are marked as data
(`eh_data_ranges.py`), which removes 118 bogus starts and all 69 dropped branches. Recompiling takes 7 s.

## Hooks

| Hook | Address |
|---|---|
| Frame time: quantiser / world / mid-function patches | sub_8262F438 / sub_8279DFF0 / 0x826178DC, 0x8279E074, 0x8279E044 |
| Fill Screen | sub_823C5A38 (r29/f24/f2 at 0x823C5D60); views 1, 2, 5, 6, 39; view table 0x832261D0 (view id at +4); front end 0x8275C8E8; mirror sub_82741E58 |
| D3D waits | sub_8291BAC8 / sub_8291AB18 |
| EA mixer | sub_829AA130 (config +204) |
| GetExitCodeThread | sub_82D5BCA8 |
| Depth/resolve guard | sub_8275A5B0, in `runtime/game/undercover/d3d_resolve.cpp` |
| Language table | not found (row hidden). Shadow Resolution hidden (no pitch-1600 depth target) |

## Problems found and fixes

| Symptom | Cause | Fix |
|---|---|---|
| Crash at boot in job threads | job threads index per-processor data by PCR+0x10C; `KeSetAffinityThread` did not set it | set it in the runtime |
| Rare boot crash (about 1 boot in 40, first 2 s) in `D3DDevice_Resolve` (`sub_82935280`), reading a null depth-stencil surface at device +0x30A8 | the render thread (processor 0) and the render jobs (`sub_82751068`, processors 1, 3, 5) both run `sub_8275A5B0` (set depth-stencil + resolve); the console's frame handshake keeps them apart, a Mac does not | guarded skip of a null-source resolve (unproven: 60 boots, no crash, but the guard never fired) |
| Cars and road missing | texture fetch opcode 19 (`getWeights`) unimplemented | implemented |
| About 10 ms a frame stall | a 256 KB linear 3D LUT written by the CPU every frame under the guard | dynamic texture snapshots |
| Blinking | the snapshot rule also copied the scene resolve target before the resolve landed | never snapshot memory with a GPU write pending (0.66 to 0.01 flashes/s) |
| Free-roam guard stalls (~20 ms) | each 300-frame recheck of a copied 600 KB streaming vertex buffer (`sub_8291CD20`) waits once | recheck period doubles each time the range is still rewritten (up to 64x); vertex snapshot limit 1 MB |

**Backports from OotP (2026-11-27, released in undercover-v0.1.1):** write-watch neighbour pages (race present, not the flicker), drawn-clear propagation
(pattern present, no visible effect), edge snap (a line at 2x, fixed), `ExGetXConfigSetting`, XenonRecomp 0012-0014 plus an
EH-range script (69 dropped branches, all dead code, now 0).

| Release | From | Taken |
|---|---|---|
| undercover-v0.1.1 (11-27) | OotP, Half-Blood Prince | the above; kernel wait order, rectangle lists in both corner orders, per-tile bin masks (a predicate log showed 0 draws only the new rule runs, so not the flicker) |
| undercover-v0.1.2 (11-28) | Deathly Hallows Part 1 | XenonRecomp 0019: CRT `memset` `sub_82D33280` (2269 call sites) left 1-2 bytes unset; per-wait condition variables; resolve, occlusion and pipeline-wait fixes (frame rate unchanged: GPU-bound) |
| undercover-v0.1.3 (11-28) | Deathly Hallows Part 2 | `XamShowMessageBoxUIEx` / `XamShowKeyboardUI` answered; `NFSMW_VS_PLAIN`: GPU 18.1 -> 17.0 ms in the prologue chase; Anti-Aliasing help fix |

## Settings overlay rows shipped

The SpeedBreaker menu as in [ProStreet](nfs-prostreet-x360.md), including the 9-row Wheel page (proven with
`NFSMW_VIRTUAL_WHEEL`: 2,343 game rumble changes reached the wheel). Hidden: Smooth Motion, Cooler Colors, Shadow
Resolution (no 1600x1600 shadow map), Language (its table is not found), Check for Updates (`SB_HAS_RELEASES` 0), Screen
Resolution (iOS only). Audit fix (2026-11-28): the Anti-Aliasing help said "2x MSAA"; Undercover draws its scene with 4x.
Look: HDR Output on (2x) clips near-white; console-faithful is HDR off + Xbox 360 Display Gamma on. Use Auto internal
resolution (1.5x). See [settings overlay](../settings-overlay.md).

## Verified

GPU-bound on an M1 Pro, mostly resolution-independent overhead (720p already 13 ms): 60 fps in quieter scenes, 30-60 in busy
races and free roam (the console runs it at 30).

## Open

- **Single-frame object flicker** (signs, textures, reflections vanish for one frame). Ruled out by A/B runs: dynamic texture
  copies, vertex copies, scaled fuse, occlusion, untiled rendering, upscaling. Frame dumps hide it. Suspect game-side
  concurrency (render thread + render jobs).
- Smoke soft-particle depth still looks off.
- Never played start to finish; split screen not looked at; installer model not done.
