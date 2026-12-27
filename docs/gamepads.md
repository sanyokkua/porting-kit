# Gamepads: source consoles and the player's pad

Reference for mapping a console game's controller onto the pad the player has on the Mac. The rule is in
`principles.md` (Gamepad mapping): **map by position, not by label**. This page holds the facts behind it. Added
2026-12-14 from notes and photos of each pad, and checked against the template's `overlay/input/consoles.cpp`.

## 1. Positions across pads

SDL names the face buttons by position: `SOUTH`, `EAST`, `WEST`, `NORTH`. The template's `POS_*` names follow that.

| Position (template) | Xbox (original) | Xbox 360 | Xbox One / Series | PS1 / PS2 | PS3 | PS4 | PS5 |
|---|---|---|---|---|---|---|---|
| South (`POS_SOUTH`) | A | A | A | Cross | Cross | Cross | Cross |
| East (`POS_EAST`) | B | B | B | Circle | Circle | Circle | Circle |
| West (`POS_WEST`) | X | X | X | Square | Square | Square | Square |
| North (`POS_NORTH`) | Y | Y | Y | Triangle | Triangle | Triangle | Triangle |
| Left shoulder (`POS_L1`) | White (a face button) | LB | LB | L1 | L1 | L1 | L1 |
| Right shoulder (`POS_R1`) | Black (a face button) | RB | RB | R1 | R1 | R1 | R1 |
| Left trigger (`POS_LT`) | L trigger | LT | LT | L2 | L2 | L2 | L2 |
| Right trigger (`POS_RT`) | R trigger | RT | RT | R2 | R2 | R2 | R2 |
| Back (`POS_BACK`) | Back | Back | View | Select | Select | Share | Create |
| Start (`POS_START`) | Start | Start | Menu | Start | Start | Options | Options |
| Stick clicks | LS, RS | LS, RS | LS, RS | L3, R3 (PS2 and DualShock only) | L3, R3 | L3, R3 | L3, R3 |
| Home / system | none | Guide | Xbox | none (PS2 pads: Analog toggle) | PS | PS | PS |
| Extra | 2 memory unit slots | | Share (Series only) | | | Touchpad click | Touchpad click, Mute |

Consequences:
- **Original Xbox Black and White map to the host's RB and LB.** They are face buttons on the original pad, so a player
  with an Xbox 360 or newer pad presses a shoulder for them. Microsoft made the same move on the Xbox 360. The overlay's
  Controls table and the diagram must say "Black (RB)" / "White (LB)" style names, so a player can find them.
- **The open chord Back + Start** is View + Menu on an Xbox One/Series pad, Share + Options on a PS4 and Create +
  Options on a PS5. Help text names the player's own buttons (SDL `GetGamepadType`), not the source console's.
- **Home buttons (Guide, Xbox, PS) are never mapped to a game control**: the original consoles had none (Xbox, PS2) or
  kept them for the system.
- **Layout:** Xbox pads put the left stick at the top left and the D-pad below it. PlayStation pads put the D-pad on top and
  both sticks below. Position mapping ignores this, because SDL reports the D-pad and sticks as such, not by place.

## 2. Analog and digital controls

| Control | Xbox (original) | Xbox 360 / One | PS1 digital pad | PS2 (DualShock 2) | PS3 (DualShock 3) | PS4 / PS5 |
|---|---|---|---|---|---|---|
| Face buttons | analog 0..255 (A B X Y Black White) | digital | digital | pressure-sensitive | pressure-sensitive (SDL reports digital) | digital |
| Shoulders | (Black/White, analog) | digital | L1 R1 digital | pressure-sensitive | pressure-sensitive (SDL: digital) | digital |
| Triggers | analog 0..255 | analog | L2 R2 digital | pressure-sensitive | analog | analog |
| D-pad | digital | digital | digital | pressure-sensitive | pressure-sensitive (SDL: digital) | digital |
| Sticks | 2 | 2 | **none** | 2 | 2 | 2 |

Consequences:
- A modern pad gives a digital face button. A port of an analog-button game sends full pressure (255 on Xbox) on press
  and 0 on release, which is what the game saw from a hard press on the original. Do not invent partial pressure.
- Triggers stay analog end to end. The Xbox report uses 0..255. NFSU converts SDL's 0..32767 with `>> 7`.
- **The original PS1 digital pad has no sticks and no L3/R3.** The DualShock added them, so a PS1 game either reads only
  the digital pad, or supports analog mode. The PS1 ports read the D-pad. Whether a host stick may steer a digital-only
  PS1 game (stick → D-pad) is a per-game choice. It must be optional, and the default must keep the original feel. The
  template's PlayStation table lists sticks and L3/R3 for both PS1 and PS2, so a PS1 diagram for a digital-only game
  should hide them (done, see section 4).
- **Stick Y direction differs.** SDL reports up as negative. The Xbox (XInput) report wants up as positive. Each console
  conversion fixes the sign once, in the console layer, and a test pins it.

## 3. Physical placement notes (for the diagram)

- **Xbox Controller S** (photo, 2026-12-14): Black and White sit at the lower right of the face buttons, below B and A,
  with Black above White. The **"Duke"** (first, large Xbox pad) places them differently: not checked here, so the
  template diagram follows the Controller S.
- The original Xbox manual (NFS Underground, page 4) labels the pad: left thumbstick, Back, Start, directional pad,
  right thumbstick, A/B/X/Y, Black and White buttons, left and right triggers, and two expansion slots.
- **Xbox Controller S** D-pad: a cross. The **Duke** D-pad is a round disc. Both report as a 4-way D-pad.
- The PS2-style pads (and clones such as the Vilros retro pad) have an **Analog** button that switches the sticks on and
  off. Through SDL the pad reports sticks when they are on. Players may need to press it; mention this in README Known
  limits if a game needs sticks.

## 4. Template status (updated 2026-12-14)

Done in the template's overlay (`overlay/input/`, with unit tests in `overlay/tests/input_map_test.cpp`):
- **PS1 digital pad.** `CONSOLE_PS1` / `OV_PAD_PS1` has 14 controls: no sticks, no L3/R3, no pressure, L2/R2 as buttons
  (0 or 255). The diagram and the live test draw no sticks for it. The existing PlayStation table stays for PS2 and
  DualShock games. A host stick never produces a value for it. `OverlayGameInfo.stick_as_dpad` (default 0) is the
  port's opt-in: the left stick also presses the D-pad (half travel). It does nothing for a console that has sticks.
- **Host names in labels.** `control_label(console, control, family)` writes the console's name and the pad's own name
  when they differ: "Black (RB)" on an Xbox pad, "Black (R1)" on a PS4, "A" when both say A. Used by the diagram's
  shoulder and trigger pills and by the mapping table. Tested for every console x pad family x control.
- **Glyphs follow the connected pad.** `pad_glyph(family, glyph)` is a pure function (Accept, Close, Section prev and
  next, the open chord); the adapters set the family from `SDL_GetGamepadType` (SDL3) and `SDL_GameControllerGetType`
  (SDL2). Xbox 360: A/B, LB/RB, Back + Start. Xbox One: A/B, LB/RB, View + Menu. PS3: Cross/Circle, L1/R1,
  Select + Start. PS4: Share + Options. PS5: Create + Options. Switch: position-correct (south is B, east is A, L/R,
  "- + +"). Unknown: the Xbox words. Text uses the words Cross and Circle; the hint buttons on a PlayStation layout are
  drawn as symbols.
- **Not verified on a real pad:** only a PS4 pad was at hand on 2026-12-14. Xbox, Switch, PS3 and PS5 glyphs are
  unit-tested (the function and the menu text for PS4 and Xbox One types) but were not checked on a real pad. Check with
  an Xbox pad when one is available.

- **Raw axis range and exact consoles.** The adapters pass SDL's axis as value / 32767 without clamping (-32768 gives
  -1.00003). `ConsoleDef.exact` (the original Xbox) turns that back into the pad's own integer (trigger `axis >> 7`,
  Y `-1 - axis`), so a recompiled game reads the numbers it read before. Stick shaping (zone, learned range) is opt-in
  and off at zone 0.
- **Keys and pads.** Keys are SDL scancode names, lists with `|`, two lists for an axis; the keyboard is a port of its
  own (`keys_mode`), merged into the first pad only in the mode "with the first controller". A press latch keeps a tap that falls between two game reads. Rumble
  goes through `overlay_rumble(port, low, high)`. See `settings-overlay.md` section 6.

Still open:
- The original Xbox "Duke" placement of Black and White (section 3) is not checked; the diagram follows the Controller S.

## 5. Game-specific maps

Each game doc (`docs/games/<game>.md`) records the game's own controls from its manual or its in-game screen, with the
source. Example: NFS Underground (Xbox), manual page 5: right trigger throttle, left trigger brake/reverse, left stick and
D-pad steer, A e-brake, B nitrous, X shift up, Y shift down, Black look back, White change camera, Back reset car,
Start pause; in menus A select, B back, Y help. The right stick is not used.
