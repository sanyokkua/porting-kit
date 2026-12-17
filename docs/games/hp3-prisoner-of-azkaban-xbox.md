# Harry Potter and the Prisoner of Azkaban (Xbox)

| | |
|---|---|
| Platform | Xbox, see [Xbox notes](../platforms/xbox.md) |
| Engine | EA UK in-house engine (Tb = audio library): [ea-uk-tb-hp3](../engines/ea-uk-tb-hp3.md) |
| Region / edition | USA, plain XISO |
| Built on | the [Chamber of Secrets](hp2-chamber-of-secrets-xbox.md) tree; references [MiddleDucky/HP-POA-Xbox-Recomp](https://github.com/MiddleDucky/HP-POA-Xbox-Recomp) `2c2fb7b` (MIT; same XBE, its addresses are ours) and [Barthes-Recompiled/HP3-Recompiled](https://github.com/Barthes-Recompiled/HP3-Recompiled) `ecd59ad` (best address map: its `port/DEVELOPING.md`) |
| Public repo | github.com/sanyokkua/hp3-poa-xbox-port |
| Latest release | v0.1.2, 2026-11-28 (Fit no longer stretched). 0.1.0 2026-11-25, 0.1.1 11-26 (Warner Bros. movie freeze fix) |

## Disc and XBE facts

- `default.xbe`: 3,190,784 B, SHA-1 `51b09e01169fda86f2cb7e5ce45ee80a10268918`, title `0x4541004C`, entry `0x111DB`, retail key.
- 13 sections: `.text` `0x11000`-`0x264C64`, D3D `0x264C80`, D3DX `0x278A20`, XGRPH `0x295480`, DSOUND `0x2B66E0`, XPP
  `0x2BF920`, `.rdata` `0x2C77C0`, `.data` `0x2F8F00`, DOLBY `0x3CBA80`, plus `$$XTINFO`, `$$XTIMAGE`, `$$XSIMAGE`, `.XTLID`.
- 120 kernel imports; all 7 XDK libraries 1.0.5849 (NFSU2's glue matches by signature). Disc check: section digests.
- No disc authentication (HP1's check is `#if 0` here). Debug path left in the binary: `D:\dev\POA\builds\applications\harrypotter\xbox_release\appharrypotter.exe`.
- PoA creates no DirectSound streams: 181 buffers (180 mono SFX, one 6-channel movie buffer).
- Files the console also misses (`fontsfonts.ini`, `texturessymbols.xsh`, `variablesthingvars.txt`) are not a port bug.
- Lift: 86 seeds first, 94 after the immediate scan; 21,740 functions, 0 stubs on real code; about 105 s lift, 19 s build.

## Hooks and addresses ("ours" = confirmed in this port's runtime)

| What | Address | Status |
|---|---|---|
| `D3D_BlockOnTime` (device pointer `0x275FE8`, write sequence `+0x2C`, semaphore `+0x30`) | `0x26C540` | ours |
| memmove; DSP command post; AC'97 reset | `0x13E2F0`/`0x13FF20`; `0x2B8B0D`; `0x2BE412` | ours |
| D3D vblank handler; PGRAPH handler | `0x26DF00`; `0x26E470` | ours (the reference's "vblank ISR `0x269C90`" is a swap routine) |
| `Swap`; CDevice::Init | `0x26A610`; `0x26B380` | reference |
| DirectSoundCreate | `0x2B874A` | reference |
| Clock tick `timeSetEvent` `0x222B90`; XAPI timer thread `0x247580` | `0x247768` | reference |
| XInput: Init, Open, Close, GetCapabilities, GetState, SetState | `0x2BFC0C`, `0x2C096C`, `0x2C09C2`, `0x2C09CE`, `0x2C0BA6`, `0x2C0C19` | ours |
| `XapiBootToDash` and its checks | `0x11735`; `0x117AB`, `0x1179A`, `0x116E0`, `0x12BCD`, `0x12869` | reference |
| `XGetVideoStandard`; QPC | `0x195024`; `0x195129` | reference |
| Frame timer (this `0x38BA6C`, floor at `+0x18`, 33 ms NTSC) | `0x1A7450` | ours |
| Movie player global; `PlayMovie` script call; player stop | `[0x364120]`; `0x1AC0A0`; `0x5DC90` | ours |
| FSCommand table (84 entries); `DebugMenu` | `0x30EF28`; `0x20310` | reference |
| Cutscene manager (`+0x8C` playing, `+0x99` skippable); forced skip | `0x365EA8`; `sub_00061520` | ours |
| Screen aspect `[0x30F948]+0x2E14`, `+0x34`; renderer init | `sub_00034750` | reference, for 16:9 |
| Seeds missed by the first scan | `0xFCC70`, `0x777F0`, `0xCBEE0`, `0x243390` | in the seed file |
| State-table members `0xB3AC0`, `0xB6170`, `0xB67A0`, `0xB97B0`, `0xF9AE0`; `0xB9390`; callbacks `0x1915C0`, `0x26E140` | filled at `0x260764` | ours (trunk hang fixed) |
| Shadow fade mask: texture `0x827C0000`; caster map `0x8277F000`; matrix via `SetTransform` `0x2672C0` | | ours |
| Stick poll: axis = `(v + 0.5) / 32767.5`, zero under 0.25 (`0x2ED468`) | `sub_00229F90` | read from the disassembly, not hooked |
| Player: character table `[0x3660C8]+0xE6`, object `[0x3BDCF0 + handle*4]`, position `+0x4EC` | | ours |

Threads: main start `0x11167`, main `0x1A5F0`, callback dispatcher `0x147CE0`, audio worker `0x14E9C0`, memory card worker `0x223A60`.

## Problems found and fixes

| Symptom | Cause | Fix |
|---|---|---|
| Boot spins in AC'97 reset | XDK glue | hook |
| DSOUND pool allocator split | a fake function decoded from XGRPH data | disassembler prune of data call targets |
| Game used the PAL 40 ms step | `XC_FACTORY_AV_REGION` (0x103) unanswered | kernel answers NTSC-M |
| Dormitory trunk: Harry searches forever | 8 functions referenced only by an immediate | immediate scan seeds |
| Full stick reading at 65 % push | fixed range 0.65 | learned per-direction range (min 0.60) |
| 51 fps, 170-600 ms hitches | shader compile | MSL 3.0: 43 ms vs 540 ms; worst first-run frame 5.5 s to 176 ms |
| Shadows on walls and ceilings; missing lock-on ring; light smears | three executor bugs in immediate mode: inline/`SET_VERTEX` batches drawn as screen positions (not through the fixed-function transform), `SET_VERTEX_DATA4F(3)` diffuse ignored, batches under 3 vertices dropped | executor fixes (`RECOMP_INLINE_FF=0` restores the old rule). Found with an F12 draw-log capture of the shadow fade mask and a dump of the mask surface (alpha `F` everywhere before, a ramp after) |
| Malfoy's face and hair blink orange | cutscene model second layer is its own texture; MODULATE2X squares it | skin matcher passes r0 through |
| "(" glyph on Options rows | game's Apt sizing picks 128 for a 139 px field | hook on `_ftol` returning to `0x1AE31C` |
| Subtitles cut | P8 textures rewritten in place not re-uploaded | hash every byte |
| Library rug cut | polygon offset slope vs render scale | slope x render scale |
| Rug and plank cut along a line; flat close-ups | depth clamped per vertex; near-plane cull with ZCLAMP_EN = CULL | per pixel clamp; pixel cull |
| Reflection/normal/sphere maps | texgen | implemented |
| Dementor scene stuck after skip | forced end skipped last events | Skip Cutscenes fast-forwards to the cutscene's own end |
| WB logo freezes up to 1.6 s (0.1.1) | linear YUY2 movie texture sampled hash | hash in full |
| Fit showed the 4:3 picture stretched to 16:9 (0.1.2) | `RECOMP_WIDESCREEN` defaulted to 1; PoA draws 4:3 whatever the flag | default 0 in `main.c`, as GoF |
| Floor shadow looks faint; floor blotches | measured a 10-15 % darkening matching xemu frames; blotches are the game's own character shadows | no change (not checked on a console) |

Their DSOUND/APU replacement and KTIMER fix were not needed here.

## Settings overlay rows shipped

**Display:** Display, Resolution Scale (1x (640x480) to 4x, default 3x), Picture (Fit 4:3 default / Fill), Frame Rate
(Original 30 fps, or 60 fps; the game clock follows real time; restart). **Graphics:** Anti-Aliasing (FXAA), Anisotropic
Filtering (little change at 2x scale and above), Effects (Bloom, Bloom + AO, Off), Gamma (Original, Modern, Warm). **Audio:**
Master Volume. **Input:** Vibration, Keyboard as Controller. **Tweaks:** Skip Logo Movies, Skip Cutscenes (unskippable ones
play to their own end about six times as fast, silent; also the levels' scripted scenes). **Advanced:** Performance Overlay,
Logs. See [settings overlay](../settings-overlay.md).

## Resolution Scale

Base 640×480 (4:3), as the overlay row states ("1x (640x480)"); not re-measured for this table. Steps offered: 1x to
4x. How the steps are explained: [settings-overlay.md](../settings-overlay.md#resolution-scale-2026-12-17).

| Scale | Size | Tier |
|---|---|---|
| 1x | 640×480 | SD |
| 2x | 1280×960 | HD 720p |
| 3x (default) | 1920×1440 | QHD 1440p |
| 4x | 2560×1920 | QHD 1440p |

Best step: MacBook Air 13" (2560×1664) 4x, 1440p monitor 3x, 4K TV 4x (the highest; 1920 of 2160 lines). Frame times
per step: not measured.

## Verified

Audio by RMS and spectrograms (0 underruns); game clock x1.000 at 30 and 60 fps; saves load. Release DMG 5.0 MB, no-game-code
test pass, clean install 3 min 13 s, installed app loads a save with a real pad.

## Pitfalls

- A level warp without a start point (`HPPOA_WARP=30`) leaves Harry outside every room: give one (`HPPOA_WARP=30:0`).
- SDL pads from two threads crash: only the event-pumping thread may open, close or enumerate pads.
- Run the stub check after every lift and again after seeding (a seed can split a function).

## Open

- The installer's Rebuild asks for the disc image again: its "already imported" check wants `game/resource/`, which this
  disc lacks (copied from HP1; seen 2026-11-29, fixed in Chamber of Secrets 0.1.4).
- Play past the Marauder's Map challenge: spells, fights, the Carpe Retractum ledge at 60 fps, lip sync at 60 fps (the
  reference's fixes for the last two are not ported).
- During the train level load the main loop spins without frames and game time jumps 80-150 s (no visible effect yet).
- Reference fixes to compare: rooms beyond doorways, crash guards (`sub_0003A260`, `sub_0012F4C0`), loader speed (`sub_0022EC00`).
- 16:9, PAL; specular lighting and LOD bias (xemu audit); AO near/far units; a possible "Character Shadows" toggle.
