# Research: the drawing library under the new overlay

Question: the new overlay ([principles.md](../principles.md#2-overlay-menu)) has a core of our own (layout, sections,
rows, navigation, help, settings file). What should draw it? Researched 2026-12-14 from the projects' GitHub pages and
the kit's ports. Status: **recommendation, waiting for the owner's choice.**

## What the ports draw on today

From a read of the 16 port repos on 2026-12-14:

| Group | Ports | Game renderer | SDL | Overlay today |
|---|---|---|---|---|
| Xbox | HP1, HP2, HP3, HP4, NFSU, NFSU2 | Metal (xboxrecomp NV2A Metal renderer) | SDL2 API on sdl2-compat | `overlay.mm`, Dear ImGui 1.92.9, `imgui_impl_metal` |
| Xbox 360 | HP5, HP6, HP7 parts 1 and 2, ProStreet, Undercover | Vulkan on MoltenVK (`presenter.cpp`) | SDL3 | SpeedBreaker's `ui.cpp`, Dear ImGui 1.92.9, `imgui_impl_sdl3` + `imgui_impl_vulkan` |
| PS1 and PC classics | NFS 1 to 5 (PS1, PC) | Vulkan on MoltenVK (own host) | SDL3 | kit overlay core + `overlay_vk.cpp` (a Metal backend is also kept) |
| PS2 | NFS Hot Pursuit 2 (HP1 PS2 not checked) | Vulkan on MoltenVK | SDL3 | kit overlay core + `overlay_vk.cpp` |

So any choice needs **a Metal backend and a Vulkan backend**, and must work with SDL2 and SDL3 input. Every port that
vendors Dear ImGui has the same version, 1.92.9. No port pauses the game from its overlay today (grep only).

## Candidates

| | Licence | Metal / Vulkan | Pad and keyboard navigation | Text | Upkeep | Verdict |
|---|---|---|---|---|---|---|
| **Dear ImGui** | MIT | official, both; already in every port | built in, mature | stb_truetype (FreeType optional), dynamic font sizes; Cyrillic needs the glyph range and a font that has it | very active (v1.93.1 seen 2026-12-14) | lowest risk |
| **Own minimal renderer** | ours (MIT) | we write both: one pipeline drawing textured triangles (rects, rounded rects, text quads, lines) | ours, small (our layout is fixed) | Core Text or stb_truetype atlas; we own scaling and crispness | ours | no dependency; most work |
| **Nuklear** | MIT or public domain | Vulkan demo only, no Metal; we write Metal | not built in (third-party add-on) | embeds stb_truetype; manual DPI | less active, no releases | no gain over ImGui |
| microui | MIT | none | none | none (we supply it) | frozen | too little |
| RmlUi | MIT | Vulkan yes, **no Metal** | spatial navigation | FreeType | active, large (C++17, HTML/CSS layout) | too heavy |
| NanoVG (+ MetalNanoVG) | zlib, MIT | unofficial forks only; Vulkan fork untested on MoltenVK | none | stb_truetype | "not actively maintained" | no |
| Clay | zlib | does not draw; layout only | none | we measure text | active | layout only; our layout is fixed, so not needed |

Sources: github.com/ocornut/imgui, github.com/Immediate-Mode-UI/Nuklear, github.com/rxi/microui, github.com/mikke89/RmlUi,
github.com/memononen/nanovg, github.com/ollix/MetalNanoVG, github.com/nicbarker/clay. Not verified: last-commit dates of
Nuklear, microui and NanoVG; the size estimates below.

## Recommendation

**Now: Dear ImGui as the drawing layer only, under our own core.** Our core does the layout, sections, rows, focus,
navigation, input mapping, help text, settings file and test script. ImGui is used only to draw: the draw list (filled
and rounded rects, lines, triangles, text) and its font atlas, through its official Metal and Vulkan backends. We do
not use its widgets, windows or navigation.

Why:
- MIT, so it fits the MIT target; it is a library, which [principles.md](../principles.md#3-our-own-code) says we keep.
- It is already vendored, at one version, in every port. Migration changes no build or licence files.
- Both backends are official and proven in our ports on Metal and on MoltenVK.
- Text, including Cyrillic, scaling and clipping, is the hardest part of an own renderer, and ImGui has it done.

**Later, if wanted: our own renderer behind the same draw calls.** The core's drawing goes through a handful of
functions of ours (`draw_rect`, `draw_round_rect`, `draw_line`, `draw_text`, `measure_text`, `push_clip`, `pop_clip`).
Swapping ImGui for our own Metal and Vulkan pipelines and a text atlas then touches one file per backend. Rough size,
not verified: 500 to 800 lines of core drawing, 150 to 300 lines per backend. It would remove the last overlay
dependency (ImGui) and the font's dependency on ImGui's copy.

Rejected: Nuklear (no Metal, no navigation, no gain), microui (no text or backends), RmlUi (no Metal, too heavy),
NanoVG (unmaintained, unofficial backends), Clay (layout only, which our fixed layout does not need).

Decision needed from the owner: **ImGui as the drawing layer now** (recommended) or **our own renderer from the
start**.
