# Need for Speed: Undercover (Xbox 360)

| | |
|---|---|
| Platform | Xbox 360, see [Xbox 360 notes](../platforms/xbox360.md) |
| Engine | EA Black Box: [nfs-blackbox](../engines/nfs-blackbox.md) |
| Region / edition | USA (En, Fr, Es) |
| Built on | the kit's own Xbox 360 runtime (`shared/xbox360`, Metal), repo `nfs-undercover-xbox360-port`. It replaces an [older port](#the-old-port) |
| Public repo | github.com/sanyokkua/nfs-undercover-xbox360-port |
| Status, 2026-12-27 | from the first police chase into the open city, races, police, garage, saves; later missions not tried; 0.1.0 released |

## Disc and XEX facts

- `default.xex` SHA-256 `97ac0c07...e221` (truncated), title id `0x45410876`.
- Text 0x821E0000-0x83085E2C (15 MB). 119,419 functions, 920 jump tables, no unknown instruction. Two tables have a compare of another register
  nearest to them (0x8291FE44, 0x82B140BC). A table of 0x794 bytes after the import stubs is data (`not_code`).
- The disc names all it draws with, in archive 0: `EFFECTS\EFFECTSLIBRARY.BIN` (92 effects, 477 passes: shader functions, and blend, depth and raster
  states by name), `EFFECTS\USAGESLIBRARY.BIN` (vertex layouts), record 0x55483C87 (604 shaders by name). Compare names in lower case. **The values
  behind the blend names are in the attribute database, record 0x9775379A.**
- Shader containers are of 2008 (`0x102A11xx`). No memory export, no vertex textures. Alpha to mask is used.
- The sound library drives the XMA registers itself (0x7FEA1800 at start).

## Places in the program (USA)

| What | Where |
|---|---|
| World steps of exactly 1/60 s, two a picture at 30, told in three places | frame 0x82617660; quantiser 0x8262F438 (called from 0x826176A0; ticks 0x831EB71C, seconds 0x832652F8); world 0x8279DFF0 (rest 0x831EBE50). At most 4 a frame |
| One world step; the world's time | 0x8279DEC0; 0x831BB268 |
| Frames of 1/15 s: leave them at the console's two vblanks | byte 0x831EB7B1 |
| Front end: the renderer's list 10, pixels of 1280x720 with one matrix | 0x827699A8, r5 = 10 |
| Films, which do not go through it | 0x8275F080 draws with 0x82761310 (left, top, width, height in clip units) |
| World view; rear mirror; Direct3D's GPU wait and hang check; mixer; `GetExitCodeThread` | 0x823C5A38; 0x82741E58; 0x8291BAC8, 0x8291AB18; 0x829AA130; 0x82D5BCA8 |
| Script functions, group "Game" | ForceAIControl 0x825B1B18, PlayerSteer 0x825B26F8, PlayerGas 0x825B2760, PlayerBrake 0x825B27C8 |

## Problems found and fixes

| Symptom | Cause | Fix |
|---|---|---|
| 40 to 54 pictures a second in the first chase at 3x | three shadow maps of 1024x1024 (surface pitch 1040) copied each frame: 6 of 20 ms | drawn at most twice larger (`shadow_pitch`): 60 |
| About 55 pictures a second in full screen, 45 % even, although a window showed 59.6 | matrix copies that trap: 26 % of the main thread | shared runtime; with the new pacing 59 and 60 to 63 % even |
| 71 pipelines made during the first chase | blend values were taken from a recorded run; two states the game sets itself (a fading car, the second target of smoke); 8 unused bytes compared; Direct3D's own clear | all from the disc: 9,198 pipelines, one left that the game makes at run time, before the first picture |
| Passes missing from the recipe without a word | the effect table was read 4 bytes early: 363 of 477 lost | count what is read |
| The world ran at double speed for 0.17 s after a stall | the stall was paid off over several frames | one frame of 4 steps, the rest dropped |
| Fades and gauges wrong in other shapes | one matrix serves the front end, fades and backgrounds | scale only single quads of list 10; one that reaches from edge to edge keeps its size |
| Darker than a video of the original | the ramp for a TV; it is right ([platform page](../platforms/xbox360.md#74-is-it-the-port-or-the-game)) | none |
| Black screen or crash in job threads at boot | they index data by PCR+0x10C, which `KeSetAffinityThread` must set | runtime |

- The scene is 1280x720 with 4 samples in three tiles of 256 rows and begins with a clear whose scissor is open.
- No ambient occlusion: glass and smoke are in the scene before it could be added.
- Soft edges (alpha to mask) are a grid of dots above 1x until anti-aliasing is on.
- A scripted drive is equal step by step at 30 and 60 for 30 s; then traffic differs, as it does between two runs at 30.

## Speed on an M1 Pro

Open city, 60 chosen, full screen, 16x filtering:

| Resolution, Anti-Aliasing | Pictures a second | GPU, ms a picture |
|---|---|---|
| 3x | 59.8 | 12.5 |
| 3x, 2x | 59.9 | 14.2 |
| 3x, 4x | 57.0, slowest second 50 | 17.3 |
| 5x | 32 | 32 |

The rows with 4x and 5x are not from the final build; 4x ran with Resolution Scale Screen, Detail Distance 3x and the effects off. One film-like scene
at the opening runs at 57 to 58: the game draws the scene three times there. On the console's settings (1x, 30) a frame takes 16.6 ms of the GPU, with
25 colour copies (3.2 ms) and 9 depth copies (1.05 ms).

## Shadows of buildings after the garage (solved)

On loading a map section 0x82754590 joins its buildings into pieces that only the shadow maps draw (list at 0x831EBDAC, drawn by 0x82754C30, removed
by 0x82754998) and sets 0x04000000 in each joined instance's flags; 0x82847948 skips such instances in the shadow views 30 to 32. After the garage the
sections are joined again while models are still missing: those are left out but keep the old mark, and nothing draws their shadow (section 2045: 10
of 43 joined). The port clears the marks before each joining. Unverified: whether a console loses them too.

## Ending films and scenes

Films: the player's update 0x82869088 asks once a picture whether the film is over (r30 at 0x82869184); a yes takes the way of the last picture, for
every film. The game's own switch for unseen films (byte 0x831EB83F) leaves out the film after an escape. Scenes drawn by the game (NISActivity,
pointer 0x8370D7C0 minus 64, state +808, play object +972 with time +44 and end +52): the clock 0x827AD9D8 reads the time base (last time 0x8374A804)
and can be run on in steps of 10 ms within one picture. Many times the speed over many pictures is wrong: the physics drag the cars. The sound stream
(+2264) keeps its own time: stop it with 0x82292610. A skipped scene must leave the same world: its event log was equal, the speed to four digits, the
car within 0.18 to 0.31 m (two watched runs differ by 0.59 m). Calling the end function at once would lose events of the timeline: car control,
damage, time of day.

## Open

- Missions after the first ones.
- The share of even pictures moves between runs ([why](../platforms/xbox360.md#5-even-pictures-and-even-movement)).

## The old port

Reference only: github.com/sanyokkua/speedbreaker-undercover (0.1.3), a clone of the old ProStreet tree on SpeedBreaker and Vulkan. Its hooks and
settings rows do not apply. Facts that may still help:

- A rare crash at boot (about 1 in 40, `D3DDevice_Resolve` 0x82935280 with a null depth surface at device +0x30A8): the render thread and the render
  jobs (0x82751068) both run 0x8275A5B0, and only the console's frame handshake keeps them apart. Not seen in the new port.
- Single objects vanished for one frame there; the cause was never found. Ruled out: texture and vertex copies, occlusion, tiling, upscaling. Not seen
  in the new port.
- An old translation of the CRT's `memset` (0x82D33280, 2,269 callers) left bytes unset.
