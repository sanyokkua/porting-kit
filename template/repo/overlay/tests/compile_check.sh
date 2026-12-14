#!/bin/sh
# SPDX-License-Identifier: MIT
# Copyright (c) 2026 The porting kit authors
#
# Compiles every source of the overlay with -Wall -Wextra -Werror, links each backend with each SDL adapter, and builds
# and runs the headless tests. Needs clang++ and, in /opt/homebrew/include, SDL2, SDL3 and the Vulkan headers.
# Usage: tests/compile_check.sh [build dir]        (default: a new folder in $TMPDIR)
set -eu

HERE=$(cd "$(dirname "$0")/.." && pwd)
BUILD=${1:-$(mktemp -d "${TMPDIR:-/tmp}/overlay_check.XXXXXX")}
BREW=${BREW_PREFIX:-/opt/homebrew}
IMGUI=$HERE/third_party/imgui
GEN=$BUILD/generated
mkdir -p "$BUILD" "$GEN"

WARN="-std=c++17 -Wall -Wextra -Werror"
OURS="-I$HERE -I$IMGUI -I$IMGUI/backends -I$GEN"
step() { printf '%s\n' "== $*"; }

step "font: overlay_font.inc from Roboto-Medium.ttf"
od -An -v -tx1 "$HERE/fonts/Roboto-Medium.ttf" | sed 's/ \([0-9a-f][0-9a-f]\)/0x\1,/g' > "$GEN/overlay_font.inc"

# ---- our sources, one by one, with warnings as errors ----
cc() {   # cc <name> <flags...> -- <source>
  name=$1; shift
  step "compile $name"
  clang++ $WARN "$@"
}
for src in core/overlay_core.cpp core/overlay_draw.cpp input/input_map.cpp input/consoles.cpp example_options.cpp; do
  cc "$src" $OURS -DOVERLAY_PREFIX='"CHECK"' -c "$HERE/$src" -o "$BUILD/$(basename "$src").o"
done
cc core/draw_imgui.cpp $OURS -c "$HERE/core/draw_imgui.cpp" -o "$BUILD/draw_imgui.o"
cc sdl/overlay_sdl3.cpp $OURS -I$BREW/include -c "$HERE/sdl/overlay_sdl3.cpp" -o "$BUILD/overlay_sdl3.o"
cc sdl/overlay_sdl2.cpp $OURS -I$BREW/include/SDL2 -c "$HERE/sdl/overlay_sdl2.cpp" -o "$BUILD/overlay_sdl2.o"
cc vulkan/overlay_vulkan.cpp $OURS -I$BREW/include -DIMGUI_IMPL_VULKAN_NO_PROTOTYPES -c "$HERE/vulkan/overlay_vulkan.cpp" -o "$BUILD/overlay_vulkan.o"
step "compile metal/overlay_metal.mm"
clang++ $WARN -fobjc-arc -x objective-c++ $OURS -c "$HERE/metal/overlay_metal.mm" -o "$BUILD/overlay_metal.o"
step "compile tests/link_stub.cpp"
clang++ $WARN $OURS -c "$HERE/tests/link_stub.cpp" -o "$BUILD/link_stub.o"

# ---- Dear ImGui and its backends (vendored: no -Werror) ----
for f in imgui imgui_draw imgui_tables imgui_widgets; do
  step "compile third_party/imgui/$f.cpp"
  clang++ -std=c++17 -c "$IMGUI/$f.cpp" -o "$BUILD/$f.o"
done
step "compile imgui_impl_vulkan.cpp"
clang++ -std=c++17 -I$IMGUI -I$BREW/include -DIMGUI_IMPL_VULKAN_NO_PROTOTYPES -c "$IMGUI/backends/imgui_impl_vulkan.cpp" -o "$BUILD/imgui_impl_vulkan.o"
step "compile imgui_impl_metal.mm"
clang++ -std=c++17 -Wno-deprecated-declarations -fobjc-arc -x objective-c++ -I$IMGUI -c "$IMGUI/backends/imgui_impl_metal.mm" -o "$BUILD/imgui_impl_metal.o"

# ---- every backend with every SDL adapter must link ----
CORE="$BUILD/overlay_core.cpp.o $BUILD/overlay_draw.cpp.o $BUILD/input_map.cpp.o $BUILD/consoles.cpp.o $BUILD/example_options.cpp.o $BUILD/draw_imgui.o"
IMGUI_OBJS="$BUILD/imgui.o $BUILD/imgui_draw.o $BUILD/imgui_tables.o $BUILD/imgui_widgets.o"
for backend in metal vulkan; do
  for sdl in 3 2; do
    step "link $backend + SDL$sdl"
    if [ "$backend" = metal ]; then
      BACKEND="$BUILD/overlay_metal.o $BUILD/imgui_impl_metal.o -framework Metal -framework QuartzCore -framework Foundation"
    else
      BACKEND="$BUILD/overlay_vulkan.o $BUILD/imgui_impl_vulkan.o"
    fi
    clang++ $CORE $IMGUI_OBJS $BACKEND "$BUILD/overlay_sdl$sdl.o" "$BUILD/link_stub.o" \
      -L$BREW/lib -lSDL$sdl -o "$BUILD/link_${backend}_sdl$sdl"
  done
done

# ---- the headless tests ----
TESTFLAGS="$WARN -I$HERE -DOVERLAY_PREFIX=\"TEST\""
step "build tests"
clang++ $TESTFLAGS "$HERE/tests/input_map_test.cpp" "$HERE/input/input_map.cpp" "$HERE/input/consoles.cpp" -o "$BUILD/input_map_test"
clang++ $TESTFLAGS "$HERE/tests/overlay_core_test.cpp" "$HERE/core/overlay_core.cpp" "$HERE/core/overlay_draw.cpp" \
  "$HERE/input/input_map.cpp" "$HERE/input/consoles.cpp" -o "$BUILD/overlay_core_test"
clang++ $TESTFLAGS "$HERE/tests/example_table_test.cpp" "$HERE/example_options.cpp" "$HERE/core/overlay_core.cpp" \
  "$HERE/core/overlay_draw.cpp" "$HERE/input/input_map.cpp" "$HERE/input/consoles.cpp" -o "$BUILD/example_table_test"
for t in input_map_test overlay_core_test example_table_test; do
  step "run $t"
  "$BUILD/$t"
done
step "all checks passed (build dir: $BUILD)"
