# Settings audit

One row per row of the overlay menu (`overlay/example_options.c`, renamed for this port). A row ships only if it is proven in
this game: "it sets a variable" is not proof; the change must be seen (a frame, a log line, a measurement). Status: `proven`,
`partial` (say what is missing), `broken` (fix it or remove the row), `not tried`.

| Page | Row | What it does in this game | How proven | Status |
|---|---|---|---|---|
| Display | Display | Window or full screen; F11 switches it for this run | TODO(port): full screen on and off on the real display, the frame fills it | not tried |
| Display | Frame Rate | TODO(port) | TODO(port): frame times from the performance overlay at each value | not tried |
| Graphics | Anti-Aliasing | TODO(port) | TODO(port): two presented frames, A/B | not tried |
| Audio | Master Volume | TODO(port) | TODO(port): the output level at 0 and 100% | not tried |
| Input | Keyboard as Controller | TODO(port) | TODO(port): scripted keys reach the game | not tried |
| Advanced | Performance Overlay | frames per second and the slowest frame, top left | TODO(port) | not tried |
| Advanced | Logs | opens the logs folder in Finder | TODO(port) | not tried |

Also record here: rows whose value is only read at start (marked "restart" in the menu) and the ones that apply live; the
settings.ini keys; and every row removed because it did nothing.
