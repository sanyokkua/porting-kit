// SPDX-License-Identifier: MIT
// Copyright (c) 2026 The porting kit authors
//
// The SDL3 adapter: SDL events and gamepad state in, core input out. Build this or overlay_sdl2.cpp.
#include <SDL3/SDL.h>

#include <algorithm>
#include <cstdio>

#include "../overlay.h"
#include "sdl_common.h"

using namespace ov;

namespace {

SDL_Window *g_window = nullptr;
PadSet g_pads;
SDL_Gamepad *g_gamepad[PadSet::MAX] = {};
SDL_JoystickID g_id[PadSet::MAX] = {};

int mods_of(SDL_Keymod m) { return ((m & SDL_KMOD_SHIFT) ? MOD_SHIFT : 0) | ((m & SDL_KMOD_GUI) ? MOD_GUI : 0); }

void open_pad(SDL_JoystickID id) {
  for (int i = 0; i < PadSet::MAX; i++)
    if (g_gamepad[i] && g_id[i] == id) return;
  SDL_Gamepad *gp = SDL_OpenGamepad(id);
  int slot = gp ? g_pads.add() : -1;
  if (slot < 0) { if (gp) SDL_CloseGamepad(gp); return; }
  g_gamepad[slot] = gp;
  g_id[slot] = id;
}

void close_pad(SDL_JoystickID id) {
  for (int i = 0; i < PadSet::MAX; i++)
    if (g_gamepad[i] && g_id[i] == id) {
      SDL_CloseGamepad(g_gamepad[i]);
      g_gamepad[i] = nullptr;
      g_pads.remove(i);
    }
}

float axis(SDL_Gamepad *gp, SDL_GamepadAxis a) { return std::max(-1.0f, SDL_GetGamepadAxis(gp, a) / 32767.0f); }

// Which letters the pad's face buttons carry, from the pad itself (the label of its south button), else from its type.
int layout_of(SDL_Gamepad *gp) {
  switch (SDL_GetGamepadButtonLabel(gp, SDL_GAMEPAD_BUTTON_SOUTH)) {
    case SDL_GAMEPAD_BUTTON_LABEL_CROSS: return LAYOUT_PLAYSTATION;
    case SDL_GAMEPAD_BUTTON_LABEL_B: return LAYOUT_NINTENDO;
    case SDL_GAMEPAD_BUTTON_LABEL_A: return LAYOUT_XBOX;
    default: break;
  }
  switch (SDL_GetGamepadType(gp)) {
    case SDL_GAMEPAD_TYPE_PS3: case SDL_GAMEPAD_TYPE_PS4: case SDL_GAMEPAD_TYPE_PS5: return LAYOUT_PLAYSTATION;
    case SDL_GAMEPAD_TYPE_NINTENDO_SWITCH_PRO: case SDL_GAMEPAD_TYPE_NINTENDO_SWITCH_JOYCON_LEFT:
    case SDL_GAMEPAD_TYPE_NINTENDO_SWITCH_JOYCON_RIGHT: case SDL_GAMEPAD_TYPE_NINTENDO_SWITCH_JOYCON_PAIR:
    case SDL_GAMEPAD_TYPE_GAMECUBE: return LAYOUT_NINTENDO;
    default: return LAYOUT_XBOX;
  }
}

// The pad family for glyphs and host names, from SDL's gamepad type.
int family_of(SDL_Gamepad *gp) {
  switch (SDL_GetGamepadType(gp)) {
    case SDL_GAMEPAD_TYPE_XBOX360: return FAMILY_XBOX360;
    case SDL_GAMEPAD_TYPE_XBOXONE: return FAMILY_XBOXONE;
    case SDL_GAMEPAD_TYPE_PS3: return FAMILY_PS3;
    case SDL_GAMEPAD_TYPE_PS4: return FAMILY_PS4;
    case SDL_GAMEPAD_TYPE_PS5: return FAMILY_PS5;
    case SDL_GAMEPAD_TYPE_NINTENDO_SWITCH_PRO: case SDL_GAMEPAD_TYPE_NINTENDO_SWITCH_JOYCON_LEFT:
    case SDL_GAMEPAD_TYPE_NINTENDO_SWITCH_JOYCON_RIGHT: case SDL_GAMEPAD_TYPE_NINTENDO_SWITCH_JOYCON_PAIR: return FAMILY_SWITCH;
    default: return FAMILY_UNKNOWN;
  }
}

void fill(SDL_Gamepad *gp, InputPad &p) {
  static const struct { int pos; SDL_GamepadButton button; } buttons[] = {
    {POS_SOUTH, SDL_GAMEPAD_BUTTON_SOUTH}, {POS_EAST, SDL_GAMEPAD_BUTTON_EAST}, {POS_WEST, SDL_GAMEPAD_BUTTON_WEST},
    {POS_NORTH, SDL_GAMEPAD_BUTTON_NORTH}, {POS_L1, SDL_GAMEPAD_BUTTON_LEFT_SHOULDER}, {POS_R1, SDL_GAMEPAD_BUTTON_RIGHT_SHOULDER},
    {POS_BACK, SDL_GAMEPAD_BUTTON_BACK}, {POS_START, SDL_GAMEPAD_BUTTON_START}, {POS_GUIDE, SDL_GAMEPAD_BUTTON_GUIDE},
    {POS_LSTICK, SDL_GAMEPAD_BUTTON_LEFT_STICK}, {POS_RSTICK, SDL_GAMEPAD_BUTTON_RIGHT_STICK},
    {POS_DPAD_UP, SDL_GAMEPAD_BUTTON_DPAD_UP}, {POS_DPAD_DOWN, SDL_GAMEPAD_BUTTON_DPAD_DOWN},
    {POS_DPAD_LEFT, SDL_GAMEPAD_BUTTON_DPAD_LEFT}, {POS_DPAD_RIGHT, SDL_GAMEPAD_BUTTON_DPAD_RIGHT}};
  for (const auto &b : buttons) p.v[b.pos] = SDL_GetGamepadButton(gp, b.button) ? 1.0f : 0.0f;
  p.v[POS_LX] = axis(gp, SDL_GAMEPAD_AXIS_LEFTX);
  p.v[POS_LY] = axis(gp, SDL_GAMEPAD_AXIS_LEFTY);
  p.v[POS_RX] = axis(gp, SDL_GAMEPAD_AXIS_RIGHTX);
  p.v[POS_RY] = axis(gp, SDL_GAMEPAD_AXIS_RIGHTY);
  p.v[POS_LT] = std::max(0.0f, axis(gp, SDL_GAMEPAD_AXIS_LEFT_TRIGGER));
  p.v[POS_RT] = std::max(0.0f, axis(gp, SDL_GAMEPAD_AXIS_RIGHT_TRIGGER));
  p.connected = true;
  p.layout = layout_of(gp);
  p.family = family_of(gp);
  const char *name = SDL_GetGamepadName(gp);
  std::snprintf(p.name, sizeof p.name, "%s", name ? name : "controller");
}

}  // namespace

extern "C" {

void overlay_init(SDL_Window *window) {
  g_window = window;
  int n = 0;
  SDL_JoystickID *ids = SDL_GetGamepads(&n);
  for (int i = 0; ids && i < n; i++) open_pad(ids[i]);
  SDL_free(ids);
  core_init(core_now_ms());
}

int overlay_sdl_event(const SDL_Event *e) {
  switch (e->type) {
    case SDL_EVENT_KEY_DOWN: case SDL_EVENT_KEY_UP: {
      const char *name = SDL_GetKeyName(e->key.key);
      bool down = e->type == SDL_EVENT_KEY_DOWN;
      int mods = mods_of(e->key.mod);
      bool used = key_would_be_used(name, down, mods);
      if (!e->key.repeat) post_key(name, down, mods);      // the core does its own repeat
      return used ? 1 : 0;                                  // key-ups always pass, so the game sees keys released
    }
    case SDL_EVENT_MOUSE_BUTTON_DOWN: case SDL_EVENT_MOUSE_BUTTON_UP: {
      int w = 1, h = 1;
      if (g_window) SDL_GetWindowSize(g_window, &w, &h);
      if (e->button.button == SDL_BUTTON_LEFT)
        post_mouse_button(e->button.x / std::max(1, w), e->button.y / std::max(1, h), e->type == SDL_EVENT_MOUSE_BUTTON_DOWN);
      return core().open_mirror.load();
    }
    case SDL_EVENT_MOUSE_WHEEL:
      post_wheel(e->wheel.y);
      return core().open_mirror.load();
    case SDL_EVENT_MOUSE_MOTION:
      return core().open_mirror.load();
    case SDL_EVENT_GAMEPAD_ADDED: open_pad(e->gdevice.which); return 0;
    case SDL_EVENT_GAMEPAD_REMOVED: close_pad(e->gdevice.which); return 0;
    case SDL_EVENT_GAMEPAD_BUTTON_DOWN: return input_blocked() ? 1 : 0;   // releases always pass
    case SDL_EVENT_WINDOW_FOCUS_LOST: post_release_all(); return 0;
    default: return 0;
  }
}

void overlay_main_tick(void) {
  for (int i = 0; i < PadSet::MAX; i++)
    if (g_gamepad[i]) fill(g_gamepad[i], g_pads.now[i]);
  post_pad(g_pads.update());
  run_requests();
}

}  // extern "C"
