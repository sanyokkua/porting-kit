// SPDX-License-Identifier: MIT
// Copyright (c) @YEAR@ @AUTHOR@ and contributors
// @GAME_TITLE@: what the shared host and settings menu (engine/x360/host/host.h, overlay/overlay_options.h) ask of the game.
// TODO(port): prove each settings row in docs/settings-audit-@GAME_ID@.md, and give the controls the names of what they do, seen in the game.
#include "host/host.h"
#include "overlay.h"

// The game's own picture. TODO(port): measured in the running game; the best smooth Resolution Scale: 0 until it is measured.
static constexpr int WIDTH = 1280, HEIGHT = 720, SMOOTH_SCALE = 0;

const HostGame host_game = {"@GAME_TITLE@", nullptr};

static const OverlayControl CONTROLS[] = {
    {ov::X3_A, "A", "Space|Return|Keypad Enter", nullptr},
    {ov::X3_B, "B", "Escape|Backspace", nullptr},
    {ov::X3_X, "X", "Left Shift", nullptr},
    {ov::X3_Y, "Y", "F", nullptr},
    {ov::X3_LB, "Left bumper", "Q", nullptr},
    {ov::X3_RB, "Right bumper", "E", nullptr},
    {ov::X3_LT, "Left trigger", "S", nullptr},
    {ov::X3_RT, "Right trigger", "W", nullptr},
    {ov::X3_START, "Start", "P", nullptr},
    {ov::X3_BACK, "Back", "Tab", nullptr},
    {ov::X3_LCLICK, "Left stick click", "Z", nullptr},
    {ov::X3_RCLICK, "Right stick click", "C", nullptr},
    {ov::X3_UP, "D-pad up", "Up", nullptr},
    {ov::X3_DOWN, "D-pad down", "Down", nullptr},
    {ov::X3_LEFT, "D-pad left", "Left", nullptr},
    {ov::X3_RIGHT, "D-pad right", "Right", nullptr},
    {ov::X3_LSTICK_X, "Left stick", "D|Right", "A|Left"},
    {ov::X3_LSTICK_Y, "Left stick", "Keypad 8", "Keypad 2"},
    {ov::X3_RSTICK_X, "Right stick", "L", "J"},
    {ov::X3_RSTICK_Y, "Right stick", "I", "K"},
};

static void paths(OverlayPaths *out)
{
    out->game = player().game.c_str(), out->saves = player().saves.c_str(), out->logs = player().logs.c_str();
}
static const OverlayGameInfo INFO = {"@GAME_TITLE@", "Xbox 360", OV_PAD_X360, paths, 0};

static const char *const ABOUT[] = {
    "Translated with XenonRecomp (hedge-dev, MIT). Full credits: the README.",
    "Not affiliated with the game's developers or publishers or with Microsoft.",
    nullptr,
};

extern "C" {
const OverlayRow *overlay_game_rows(int *count)
{
    static const std::vector<OverlayRow> rows = host_rows(WIDTH, HEIGHT, SMOOTH_SCALE);
    *count = (int)rows.size();
    return rows.data();
}
const OverlayGameInfo *overlay_game_info(void) { return &INFO; }
const OverlayControl *overlay_game_controls(int *count) { *count = sizeof CONTROLS / sizeof CONTROLS[0]; return CONTROLS; }
const char *const *overlay_game_about(void) { return ABOUT; }
}
