/*
 * example_options.c -- @GAME_TITLE@'s rows in the overlay menu (overlay_options.h).
 * Extracted from github.com/sanyokkua/nfsu2-xbox-port (nfsu2_options.c) and github.com/sanyokkua/nfs-hp2-ps2-port
 * (hp2_options.cpp) (GPL-3.0-or-later), genericized: the rows below only set environment variables the runtime reads
 * (or ask the host for full screen); there is nothing game-specific in them.
 *
 * Names: on a port that shares an engine runtime, the rows use that engine's env names (for example the Xbox stack's
 * NFSU2_*), not @PREFIX@_*; only variables owned by this port take the port's prefix.
 *
 * TODO(port): rename this file (CMake: overlay.cmake), keep only the rows the port really has, and wire each one:
 *   - a row with `key` is kept in settings.ini: `apply(choice, at_start)` sets the environment the runtime reads at
 *     start (at_start 1; setenv without overwriting, so a variable set by hand wins for that run) or changes the live
 *     state (at_start 0);
 *   - a row with `key` NULL is the game's own: `get` and `set` read and write its options (see the PS2 port's
 *     hp2_options.cpp for a table that is all of this kind);
 *   - an action row has `action` and no choices.
 * These example rows only set environment variables, which the runtime reads at start, so they are marked `restart` 1;
 * make a row live by changing the runtime's state in `apply` (at_start 0) and setting restart to 0.
 * Every row needs a proof (docs/settings-audit.md): a row that does nothing in this game is removed, not shipped.
 */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#include "overlay_options.h"

#ifndef @PREFIX@_PORT_VERSION
#define @PREFIX@_PORT_VERSION "dev"
#endif
#ifndef @PREFIX@_PORT_COMMIT
#define @PREFIX@_PORT_COMMIT "local"
#endif

/* An environment variable the runtime reads: at start only where nothing set it by hand; on a change, always. */
static void env(const char *k, const char *v, int at_start)
{
    setenv(k, v, !at_start);
}

static const char *const k_onoff[] = { "Off", "On" };
static const char *const k_01[] = { "0", "1" };

/* Display */
static const char *const k_display[] = { "Window", "Full Screen" };
static void apply_display(int c, int at_start)
{
    if (at_start)
        env("@PREFIX@_FULLSCREEN", c ? "1" : "0", 1);
    else
        overlay_request(c ? OVERLAY_REQ_FULLSCREEN_ON : OVERLAY_REQ_FULLSCREEN_OFF);
}

static const char *const k_fps[] = { "60 fps", "30 fps (the original)" };
static const char *const k_fps_v[] = { "60", "30" };
static void apply_fps(int c, int at_start) { env("@PREFIX@_FPS_CAP", k_fps_v[c], at_start); }

/* Graphics */
static void apply_aa(int c, int at_start) { env("@PREFIX@_FXAA", c ? "1" : "0", at_start); }

/* Audio */
static const char *const k_pct[] = { "0%", "10%", "20%", "30%", "40%", "50%", "60%", "70%", "80%", "90%", "100%" };
static const char *const k_pct_v[] = { "0", "10", "20", "30", "40", "50", "60", "70", "80", "90", "100" };
static void apply_volume(int c, int at_start) { env("@PREFIX@_VOLUME", k_pct_v[c], at_start); }

/* Input */
static const char *const k_kbd[] = { "Without a controller", "Always", "Off" };
static const char *const k_kbd_v[] = { "1", "2", "0" };
static void apply_kbd(int c, int at_start) { env("@PREFIX@_KEYBOARD", k_kbd_v[c], at_start); }

/* Advanced */
static void apply_fps_counter(int c, int at_start) { env("@PREFIX@_FPS_COUNTER", c ? "1" : "0", at_start); }
static void open_logs(void) { overlay_request(OVERLAY_REQ_OPEN_LOGS); }

#define CHOICES(a) a, (int)(sizeof a / sizeof a[0])

/* page, label, help, where, choices+n, def, restart, key, values, apply, get, set, action, action_label */
static const OverlayOption k_options[] = {
    { "Display", "Display", "Full screen over the whole panel, or a window. F11 switches it for this run.",
      "The window: at once.",
      CHOICES(k_display), 0, 0, "fullscreen", k_01, apply_display },
    { "Display", "Frame Rate", "60 fps, or the console's own 30.",
      "Gameplay, from the next start.",
      CHOICES(k_fps), 0, 1, "fps", k_fps_v, apply_fps },

    { "Graphics", "Anti-Aliasing", "FXAA over the finished picture: smoother edges.",
      "The whole picture: from the next start.",
      CHOICES(k_onoff), 1, 1, "aa", k_01, apply_aa },

    { "Audio", "Master Volume", "The whole game's sound, before the Mac's volume.",
      "All the game's sound: from the next start.",
      CHOICES(k_pct), 10, 1, "volume", k_pct_v, apply_volume },

    { "Input", "Keyboard as Controller", "Arrows/WASD drive, Enter is A and Start, Esc is B.",
      "The keyboard in the game (not in this menu): from the next start.",
      CHOICES(k_kbd), 0, 1, "keyboard", k_kbd_v, apply_kbd },

    { "Advanced", "Performance Overlay", "Frames per second and the slowest frame, top left.",
      "Top left of the screen: from the next start.",
      CHOICES(k_onoff), 0, 1, "fps_counter", k_01, apply_fps_counter },
    { "Advanced", "Logs", "The game's and the installer's logs, in Finder (for a bug report).",
      "Opens a Finder window.",
      NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, open_logs, "Open" },
};

const OverlayOption *overlay_game_options(int *count)
{
    *count = (int)(sizeof k_options / sizeof k_options[0]);
    return k_options;
}

const char *overlay_game_title(void)
{
    return "@GAME_TITLE@";
}

const char *const *overlay_game_about(void)
{
    static const char *const lines[] = {
        "@GAME_TITLE@ for Mac v" @PREFIX@_PORT_VERSION " (" @PREFIX@_PORT_COMMIT "), built " __DATE__ ", macOS arm64",
        "Free software under the GPL-3.0-or-later, with no warranty. See NOTICE for the projects it is built on.",
        "Unofficial fan project. Your own disc, built on your Mac.",
        NULL,
    };
    return lines;
}
