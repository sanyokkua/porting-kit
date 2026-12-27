# SPDX-License-Identifier: MIT
# @GAME_TITLE@ (Xbox): what engine/CMakeLists.txt builds for -DGAME=@GAME_ID@.
# TODO(port): add the game's own sources here, and from the engine, once their addresses are known: src/common/steplock.c
# (step lock; then drop the three stubs in game.c), src/common/wideview.c (wider picture).
set(GAME_TARGET @GAME_ID@_recomp)
set(GAME_PREFIX @PREFIX@)
set(GAME_HOOKS_SRC ${GAME_DIR}/hooks.c)
set(GAME_SOURCES
    ${GAME_HOOKS_SRC}
    ${GAME_DIR}/game.c
    ${CMAKE_CURRENT_SOURCE_DIR}/src/common/boot.c
    ${CMAKE_CURRENT_SOURCE_DIR}/src/common/diag.c
    ${CMAKE_CURRENT_SOURCE_DIR}/src/xdk/xdk_hooks.c
)
set(GAME_OPTIONS_SRC ${GAME_DIR}/options.cpp)
set(GAME_PAD_SRC ${CMAKE_CURRENT_SOURCE_DIR}/src/common/xbox_pad.cpp)
# TODO(port): the highest Resolution Scale step measured smooth in the heaviest scene (docs/settings-audit-<id>.md); 0 = no cap.
set(GAME_SCALE_SMOOTH_MAX 0)
