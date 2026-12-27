// SPDX-License-Identifier: MIT
// Copyright (c) @YEAR@ @AUTHOR@ and contributors
//
// @GAME_TITLE@: its part of games/common/tests/table_test.cpp.
static const char *const kPictureDefault = "4:3";   // TODO(port): the Aspect Ratio row's default, when the game has the row

static void game_table_checks(const OverlayRow *) {
  // Resolution Scale starts at the best step for the display, at 2x when the display is unknown
  g_disp_w = g_disp_h = 0;
  const OverlayRow *scale = find("Resolution Scale");
  CHECK(scale && !std::strcmp(scale->values[scale->def], "200"));
  g_disp_w = 3456; g_disp_h = 2234;
  // TODO(port): this game's own rows, its measured best steps, and the rows it leaves out
}
