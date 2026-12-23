/* SPDX-License-Identifier: MIT */
/* Copyright (c) @YEAR@ @AUTHOR@ and contributors. MIT License (see LICENSES/MIT.txt).
 *
 * game.c -- @GAME_TITLE@ (Xbox): identity and boot (engine/src/common/game_api.h). */
#include "common/boot.h"
#include "common/game_api.h"
#include "xdk/xdk_hooks.h"

const char *game_title(void) { return "@GAME_TITLE@"; }   /* the app's and the player folder's name */
const char *game_log_name(void) { return "@GAME_ID@"; }

/* TODO(port): 1 if a pad that never reaches the edge must still reach the game's full stick value. */
int game_stick_range(void) { return 0; }

/* No step lock yet: the game paces its own flips. TODO(port): with engine/src/common/steplock.c in game.cmake, define
 * game_steplock_addrs (common/steplock.h) and delete these three. */
int game_steplock_on(void) { return 0; }
void game_steplock_vblank(void) { }
unsigned game_steplock_flip(unsigned asked_interval) { return asked_interval; }

int game_main(void) { return recomp_boot("@GAME_TITLE@ (Xbox)", 0); }
