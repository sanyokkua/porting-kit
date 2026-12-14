// SPDX-License-Identifier: MIT
// Copyright (c) 2026 The porting kit authors
//
// input_map: the player's pad (by position) and keyboard -> the source console's controls.
// The runtime builds its pad report from input_map_read(); the input test shows the same values.
#ifndef OVERLAY_INPUT_MAP_H
#define OVERLAY_INPUT_MAP_H

#include <cstdint>
#include <string>
#include <vector>

namespace ov {

// The places on a standard pad, as SDL's gamepad API names them (never raw joystick buttons).
enum Pos {
  POS_SOUTH, POS_EAST, POS_WEST, POS_NORTH, POS_L1, POS_R1, POS_BACK, POS_START, POS_GUIDE, POS_LSTICK, POS_RSTICK,
  POS_DPAD_UP, POS_DPAD_DOWN, POS_DPAD_LEFT, POS_DPAD_RIGHT,
  POS_BUTTONS,                                   // count of buttons; they read 0 or 1
  POS_LT = POS_BUTTONS, POS_RT,                  // triggers, 0..1
  POS_LX, POS_LY, POS_RX, POS_RY,                // sticks, -1..1, y positive = down (as SDL)
  POS_COUNT
};
enum PadLayout { LAYOUT_XBOX, LAYOUT_PLAYSTATION, LAYOUT_NINTENDO };   // what the pad's face buttons say

// The family of the connected pad, from SDL's gamepad type (the adapters fill it); decides the glyphs and host names.
enum PadFamily { FAMILY_UNKNOWN, FAMILY_XBOX360, FAMILY_XBOXONE, FAMILY_PS3, FAMILY_PS4, FAMILY_PS5, FAMILY_SWITCH, FAMILY_COUNT };

struct InputPad {
  bool connected = false;
  int layout = LAYOUT_XBOX;
  int family = FAMILY_UNKNOWN;
  char name[64] = {};
  float v[POS_COUNT] = {};
};

// PS: PS2 and DualShock games (sticks, L3/R3, pressure). PS1: the digital pad only (no sticks, no L3/R3, no pressure).
// PC: an XInput game. PS1 comes last so the other values stay the same.
enum Console { CONSOLE_PS, CONSOLE_XBOX, CONSOLE_X360, CONSOLE_PC, CONSOLE_PS1, CONSOLE_COUNT };

// The controls of each console, in the order of its list. The enums are what a game table's `console_control` holds.
enum { PS_CROSS, PS_CIRCLE, PS_SQUARE, PS_TRIANGLE, PS_L1, PS_R1, PS_L2, PS_R2, PS_L3, PS_R3, PS_SELECT, PS_START,
       PS_UP, PS_DOWN, PS_LEFT, PS_RIGHT, PS_LSTICK_X, PS_LSTICK_Y, PS_RSTICK_X, PS_RSTICK_Y, PS_COUNT };
// CONSOLE_PS1: the digital pad's own list (a port with a PS1 table uses these, not PS_*).
enum { P1_CROSS, P1_CIRCLE, P1_SQUARE, P1_TRIANGLE, P1_L1, P1_R1, P1_L2, P1_R2, P1_SELECT, P1_START,
       P1_UP, P1_DOWN, P1_LEFT, P1_RIGHT, P1_COUNT };
enum { XB_A, XB_B, XB_X, XB_Y, XB_BLACK, XB_WHITE, XB_L, XB_R, XB_BACK, XB_START, XB_LCLICK, XB_RCLICK,
       XB_UP, XB_DOWN, XB_LEFT, XB_RIGHT, XB_LSTICK_X, XB_LSTICK_Y, XB_RSTICK_X, XB_RSTICK_Y, XB_COUNT };
enum { X3_A, X3_B, X3_X, X3_Y, X3_LB, X3_RB, X3_LT, X3_RT, X3_BACK, X3_START, X3_LCLICK, X3_RCLICK,
       X3_UP, X3_DOWN, X3_LEFT, X3_RIGHT, X3_LSTICK_X, X3_LSTICK_Y, X3_RSTICK_X, X3_RSTICK_Y, X3_COUNT };

struct ConsoleControl {
  const char *name;
  int pos;                  // the pad position it takes its input from by default
  bool pressure;            // the console reads a pressure byte: a digital press reads 255
};
struct ConsoleDef {
  const char *name;
  const ConsoleControl *controls;
  int count;
  bool y_up;                // positive stick Y is up (Xbox, Xbox 360); false: positive is down (PlayStation)
  bool digital_triggers;    // the triggers are buttons that read 0 or 255 (PS1 L2/R2)
};
const ConsoleDef &console_def(int console);
int control_for_pos(int console, int pos);   // the control that takes `pos` by default, or -1
bool control_is_axis(int console, int control);
std::string control_key_name(int console, int control);   // "cross", "left_stick_x": the settings.ini name

// Names on the player's own pad. host_pos_name: what the pad family prints at a position ("RB", "R1", "ZR").
// control_label: the console's name, plus the host name in brackets when they differ: "Black (RB)", "Black (R1)", "A".
const char *host_pos_name(int family, int pos);
std::string control_label(int console, int control, int family);

// On-screen prompts in the player's own pad's words; a pure function of the pad family.
enum Glyph { GLYPH_ACCEPT, GLYPH_CLOSE, GLYPH_SECTION_PREV, GLYPH_SECTION_NEXT, GLYPH_CHORD, GLYPH_COUNT };
const char *pad_glyph(int family, int glyph);   // an unknown family reads like an Xbox pad; an unknown glyph is ""

struct ConsoleValue {
  uint8_t down = 0;         // 0 or 1
  uint8_t value = 0;        // 0..255: pressure or trigger; a stick axis is centred on 128
  int16_t axis = 0;         // sticks only: -32767..32767 in the console's direction
};

struct InputMap {
  int console = CONSOLE_PS;
  float dead_zone = 0.10f;                 // of the stick's travel; applied here and nowhere else
  bool stick_as_dpad = false;              // a console without sticks: the host's left stick also drives the D-pad (opt-in)
  std::vector<std::string> key;            // bound key per control ("" = none)
  std::vector<std::string> default_key;
  std::vector<std::string> keys_down;      // keys held now (SDL key names)
};

void input_map_init(InputMap &m, int console);
void input_map_set_default(InputMap &m, int control, const char *key);   // sets the default and the binding
void input_map_bind(InputMap &m, int control, const char *key);          // a key already in use swaps with this control's
void input_map_reset_keys(InputMap &m);
void input_map_key_event(InputMap &m, const char *key, bool down);
bool input_map_key_is_down(const InputMap &m, const char *key);
// One value per control of the console (m.key.size() of them).
void input_map_read(const InputMap &m, const InputPad &pad, ConsoleValue *out);

}  // namespace ov

#endif
