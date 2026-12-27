# NetImmerse 4.2.1 as used by Futurama

One game so far: [Futurama (Xbox)](../games/futurama-xbox.md). Facts as of 2026-12-23, from the executable and from runs.

## Identity

- **NetImmerse 4.2.1.0** (Numerical Design Ltd), identified in the executable by its libraries and class names:
  NiMain, NiAnimation, NiPortal, NiSystem, NiXBoxRenderer.
- The developer, Unique Development Studios, added its own classes (`NiUDS...`) and outline classes (`NiOutline`).
- Scripts are compiled files (`scripts\*.Ful`); in-engine cutscenes are timeline data under `Cutscenes\`.
- Models, menus and HUD are NIF files inside `.img` packs; fonts are bitmap NIF fonts.
- D3D8 fixed function with a few per-material pixel shaders (their origin is open). No D3DX, XGRPH or XACT sections.
- Whether any of this holds for another NetImmerse game or version is **not checked**.

## Frame and step

- Fixed 1/60 s world step (0.02 on PAL) with an accumulator: at most 6 steps of backlog, the remainder carried.
- Per step: pad poll, sound update, state update, script VM. Per pass: render and one Swap. No explicit vblank wait.
- One timer for all game time, over XAPI `QueryPerformanceCounter`. Movie library and D3D statistics read it directly.
- One game thread.

## Camera and culling

- Camera modes keep a horizontal field of view (90° by default) and derive the vertical one with a factor 0.75. That
  constant also has gameplay readers: **do not patch it globally**.
- `NiCamera::Click` (`0x100CE0` here) is the one entry of every view: scene, sorted list, screen polygons.
  The renderer's `Do_SetCameraData` (`0x146A70`) builds the projection and the viewport.
- **Culling feeds game state.** The cull pass (`0x101AC0`) keeps a culled-frame counter on each node (+0xB2), and game
  code reads it (actor updates, pickup effects). We found no code that initialises it.
  - Widescreen: keep the camera's own frustum; widen only what the renderer gets, draw the extra objects in a second
    pass, and put back what that draw changes (transforms, bounds, switch and LOD state, billboards, skin vertices).
  - The same counters make any change of level-of-detail distances a gameplay-visible change. LOD is the standard
    `NiLODNode` with a camera factor (NiCamera+0x244) that no game code writes.
- A portal pass narrows the cull planes too (static reading only).

## HUD and 2D

- Each HUD widget is NIF geometry with its own camera and a view rectangle in 640×480 units. Widgets also own screen
  polygons, drawn from the level camera's list.
- An element holds some pictures in its own fields and others one level deeper (an icon inside a ring, a flash effect).
  A wide-screen mod must move both.
- Menus are 3D NIF scenes. Movies are a texture on a `NiScreenTexture` polygon.
- A full-screen 2D page is drawn without a clear; narrowing it leaves old frame contents at the sides. Clear both strips at the first such page of
  a frame, the right one 2/640 early (the game cuts the page to whole pixels).
- HUD and menus are drawn **with** depth test, so an effect that waits for the first draw without it (the shared bloom) never starts.

## Outlines

- `NiOutline` builds screen-space ribbons on the CPU every frame from silhouette edges: alpha blended, depth test on,
  depth write off, about 2.5 px wide at 640×480, fading at the ends of each run.
- Being CPU-projected, they must follow a widened projection.
- Their absence on characters is the game's look: a console video, 2003 press pictures and an emulator show the same, and the x87 compares in
  the builder lift correctly. The ribbon's corners are centred on the edge by design.
- In level 1-1 only the HUD head uses one; characters' `QDOutline` LOD nodes switch to a nearer model, not an outline.

## Sound and input

- DirectSound with a DSP image, I3DL2 reverb presets and 3D buffers; no mix-bin or speaker setup of its own.
- A streaming worker on an XAPI fiber: a static recompilation needs one C stack per guest fiber
  ([Xbox page](../platforms/xbox.md#threads-locks-and-events)). The worker's routine is only an immediate to `CreateFiber`: seed it.
- Pad: analog buttons as byte/256 with a press threshold of 30/256; sticks /32768 with a 0.4 dead zone, halved when the
  other axis is past 0.4, then rescaled by 1.3. The game has its own vibration option.

## For the next NetImmerse game

- Look for virtual functions named only by data or `mov` immediates (also `mov [mem], imm32`; 34 seeds here), for virtual functions longer than 64
  instructions, and for long script switches. About 10,000 static initialisers sit in one gap
  ([seeds](../platforms/xbox.md#3-missing-and-broken-functions-seeds-and-stubs-the-most-common-bug-class)).
- Pause: the level step asks "is Start held" twice; answer only the second question, the one that opens the pause menu. No other use of Start
  sees it, and pad recordings stay untouched.
- Check what reads the cull results before touching frustum or LOD.
- Check for uninitialised node fields when a replay differs by a few random draws.
- Survey the disc first; do not assume the version or the developer's changes match.
