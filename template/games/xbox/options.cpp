// SPDX-License-Identifier: MIT
// Copyright (c) @YEAR@ @AUTHOR@ and contributors
//
// options.cpp: @GAME_TITLE@'s table for the settings overlay (overlay/overlay_options.h). These rows act only on the shared
// renderer, host and audio (games/common/engine_rows.inc). TODO(port): prove each row in docs/settings-audit-<id>.md, and write
// this game's own help text where the shared text speaks of cars and races (copy the row from engine_rows.inc and change it).
// TODO(port): an Aspect Ratio row (4:3, 16:9, Screen) once the game draws a wider view, and the game's own Tweaks, off by default.
#include <cstdlib>

#include "overlay.h"
#include "overlay_options.h"

using namespace ov;

#define COUNT(a) ((int)(sizeof(a) / sizeof((a)[0])))

extern "C" {
void nv2a_mtl_post_reload(void);
void xa2_set_master_volume(float v);
void xbox_pad_set_vibration(int on);   // common/xbox_pad.cpp
extern volatile int nv2a_mtl_fps_overlay, nv2a_mtl_fps_corner, nv2a_mtl_fps_size;
extern volatile int nv2a_vk_scale_pct, nv2a_vk_fxaa, nv2a_vk_aniso, nv2a_vk_square;
}

#include "../common/engine_rows.inc"

// TODO(port): the game's 3D size at 1x, measured in the running game, and its frame rate (docs/settings-audit-<id>.md).
#define GAME_BASE_W 640
#define GAME_BASE_H 480
#define GAME_FPS 30
#define GAME_SCREEN_DEFAULT "fit"   // no Aspect Ratio row: the host shows 16:9
#include "../common/scale_row.inc"

static void apply_vibration(int choice, int) { xbox_pad_set_vibration(choice); }

enum { ROW_SCALE_AT = 1 };   // Resolution Scale's place in the table
static OverlayRow g_rows[] = {
  ROW_DISPLAY
  ROW_SCALE_SIZED(OVERLAY_PREFIX, "Draws the game at a multiple of the Xbox's own size: real extra detail, not a stretched picture.",
                  "Each step costs more graphics power. Steps above the best one only smooth edges.")
  ROW_SHOW_FPS
  ROW_FPS_CORNER
  ROW_FPS_SIZE
  ROW_FXAA(OVERLAY_PREFIX)
  ROW_ANISO(OVERLAY_PREFIX)
  ROW_GAMMA
  ROW_BLOOM
  ROWS_LOOK
  ROW_VOLUME
  ROW_MUTE
  {OV_CONTROLS, 0, "Vibration",
   "Lets the game rumble your controller.", "You feel the pad shake when the game asks for it, as on the Xbox.",
   "None. Pads without motors never shake.",
   k_off_on, COUNT(k_off_on), 1, 0, 0, "RECOMP_VIBRATION", k_01, apply_vibration, 0, 0, 0, 0, 0},
  ROW_KEYBOARD("The keys are listed under Controls.")
};

static void game_paths(OverlayPaths *out) {
  out->game = std::getenv("RECOMP_GAME_DIR");
  out->saves = std::getenv("XDG_DATA_HOME");
}
static const OverlayGameInfo g_info = {"@GAME_TITLE@", "Xbox", OV_PAD_XBOX, game_paths, 0};

// Default keys by pad position. TODO(port): what each button does, seen in the game.
static const OverlayControl g_controls[] = {
  {XB_A, "A", "Space|Return|Keypad Enter", nullptr},
  {XB_B, "B", "Escape|Backspace", nullptr},
  {XB_X, "X", "Left Shift", nullptr},
  {XB_Y, "Y", "F", nullptr},
  {XB_WHITE, "White", "Q", nullptr},
  {XB_BLACK, "Black", "E", nullptr},
  {XB_L, "Left trigger", "Z", nullptr},
  {XB_R, "Right trigger", "X", nullptr},
  {XB_START, "Start", "P", nullptr},
  {XB_BACK, "Back", "Tab", nullptr},
  {XB_UP, "D-pad up", "Up", nullptr},
  {XB_DOWN, "D-pad down", "Down", nullptr},
  {XB_LEFT, "D-pad left", "Left", nullptr},
  {XB_RIGHT, "D-pad right", "Right", nullptr},
  {XB_LSTICK_X, "Left stick", "D|Right", "A|Left"},
  {XB_LSTICK_Y, "Left stick", "W|Up", "S|Down"},
  {XB_RSTICK_X, "Right stick", "L", "J"},
  {XB_RSTICK_Y, "Right stick", "I", "K"},
};

static const char *const g_about[] = {
  "Built on xboxrecomp (sp00nz, MIT) and parts of xemu (LGPL-2.1-or-later). Full credits: the README.",
  "Not affiliated with the game's developers or publishers or with Microsoft.",
  nullptr,
};

namespace ov {
bool settings_save();
}

extern "C" {
void game_settings_flush(void) { ov::settings_save(); }

const OverlayRow *overlay_game_rows(int *count) {
  scale_row_default(&g_rows[ROW_SCALE_AT]);
  *count = COUNT(g_rows);
  return g_rows;
}
const OverlayGameInfo *overlay_game_info(void) { return &g_info; }
const OverlayControl *overlay_game_controls(int *count) { *count = COUNT(g_controls); return g_controls; }
const char *const *overlay_game_about(void) { return g_about; }
}
