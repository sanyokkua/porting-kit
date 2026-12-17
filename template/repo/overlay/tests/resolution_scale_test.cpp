// SPDX-License-Identifier: MIT
// Copyright (c) 2026 The porting kit authors
//
// Resolution Scale: step sizes, tier names, the picture's lines on a display and the recommended step
// (docs/settings-overlay.md, "Resolution Scale"). The worked examples of that section are checked here.
#include <string>

#include "../core/resolution_scale.h"
#include "test.h"

using namespace ov;

static bool has(const std::string &s, const char *part) { return s.find(part) != std::string::npos; }

int main() {
  // Tiers by vertical lines, wider variants in the same tier, "about" from 90% of a tier's lines
  CHECK(resolution_tier(240) == "below SD");
  CHECK(resolution_tier(431) == "below SD");
  CHECK(resolution_tier(448) == "about SD");
  CHECK(resolution_tier(480) == "SD");
  CHECK(resolution_tier(576) == "SD");
  CHECK(resolution_tier(600) == "SD");
  CHECK(resolution_tier(720) == "HD 720p");
  CHECK(resolution_tier(900) == "HD 720p");
  CHECK(resolution_tier(960) == "HD 720p");
  CHECK(resolution_tier(1080) == "Full HD 1080p");
  CHECK(resolution_tier(1200) == "Full HD 1080p");
  CHECK(resolution_tier(1344) == "about QHD 1440p");
  CHECK(resolution_tier(1440) == "QHD 1440p");
  CHECK(resolution_tier(1600) == "QHD 1440p");
  CHECK(resolution_tier(1920) == "QHD 1440p");
  CHECK(resolution_tier(1944) == "about 4K UHD 2160p");
  CHECK(resolution_tier(2160) == "4K UHD 2160p");
  CHECK(resolution_tier(3840) == "4K UHD 2160p");
  CHECK(resolution_tier(4320) == "8K 4320p");

  // Step text
  CHECK(scale_step_text(640, 480, 1) == "1x = 640×480 (SD)");
  CHECK(scale_step_text(640, 480, 2) == "2x = 1280×960 (HD 720p)");
  CHECK(scale_step_text(320, 240, 3) == "3x = 960×720 (HD 720p)");
  CHECK(scale_step_text(640, 480, 8) == "8x = 5120×3840 (4K UHD 2160p)");

  // The picture's lines: a 4:3 picture fills the height of a wide display, a narrow one limits it
  CHECK(picture_lines(2560, 1664, 4, 3) == 1664);            // MacBook Air 13" panel
  CHECK(picture_lines(2560, 1440, 4, 3) == 1440);
  CHECK(picture_lines(3840, 2160, 16, 9) == 2160);
  CHECK(picture_lines(1600, 1200, 16, 9) == 900);            // a 16:9 picture on a 4:3 screen
  CHECK(picture_lines(0, 1080, 4, 3) == 0);
  CHECK(picture_lines(1920, 1080, 0, 3) == 0);

  // Recommended step: the smallest whose height reaches the lines
  CHECK(recommended_scale(480, 1664, 8) == 4);               // Xbox 640×480 on a MacBook Air: 4x = 1920 lines
  CHECK(recommended_scale(480, 1440, 8) == 3);               // 1440p monitor: 3x = 1440 exactly
  CHECK(recommended_scale(480, 2160, 8) == 5);               // 4K TV: 5x = 2400
  CHECK(recommended_scale(240, 1664, 8) == 7);               // PS1 320×240 on a MacBook Air: 7x = 1680
  CHECK(recommended_scale(240, 1440, 8) == 6);
  CHECK(recommended_scale(240, 2160, 8) == 8);               // 9x would be needed, 8x = 1920 is the highest
  CHECK(recommended_scale(240, 2160, 4) == 4);
  CHECK(recommended_scale(480, 400, 8) == 1);
  CHECK(recommended_scale(0, 1080, 8) == 0);
  CHECK(recommended_scale(480, 0, 8) == 0);

  // Help text
  std::string h = scale_help(640, 480, 2, 8, 2560, 1440, 4, 3);
  CHECK(has(h, "2x = 1280×960 (HD 720p)."));
  CHECK(has(h, "Best for this display (2560×1440 pixels): 3x, the smallest step that fills its 1440 lines."));
  CHECK(!has(h, "only smooth edges"));
  h = scale_help(640, 480, 6, 8, 2560, 1440, 4, 3);
  CHECK(has(h, "Steps above it only smooth edges, at a cost."));
  h = scale_help(320, 240, 8, 8, 3840, 2160, 4, 3);
  CHECK(has(h, "8x, the highest step; the display has more lines."));
  h = scale_help(640, 480, 1, 8, 0, 0, 4, 3);
  CHECK(has(h, "1x = 640×480 (SD). The display size is unknown"));

  return TEST_RESULT();
}
