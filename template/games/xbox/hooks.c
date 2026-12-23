/* SPDX-License-Identifier: MIT */
/* Copyright (c) @YEAR@ @AUTHOR@ and contributors. MIT License (see LICENSES/MIT.txt).
 *
 * hooks.c -- @GAME_TITLE@'s overrides of lifted functions. engine/tools/regen.sh passes this file to the lifter: a
 * `void sub_XXXXXXXX(void)` here replaces the lifted function, `extern void sub_XXXXXXXX_gen(void);` keeps the lifted
 * body under that name so a wrapper can call it. */
#define RECOMP_GENERATED_CODE 1   /* the register names (eax, esp, ...) */
#include "recomp_funcs.h"
#include "xdk/xdk_hooks.h"

/* TODO(port): the XDK library's functions, whose bodies are in engine/src/xdk (xdk_hooks.h says what each needs): the
 * C runtime's memmove, D3D's fence wait, vblank handler, PGRAPH handler and DAC palette, DirectSound's DSP post and the
 * AC'97 reset. Find each address with tools/sigmatch.py from a finished port's XBE and compare the function with that
 * port's before using the body. */

/* TODO(port): the game's own hooks: the frame (D3D Swap), the pad read, the pause of the settings menu. */
