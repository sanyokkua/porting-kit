# macOS and Apple Silicon specifics

What differs on the Mac, for both the developer's build and the player's install. See also
[pitfalls.md](pitfalls.md) (Host and build) and [release-and-installer.md](release-and-installer.md).

## Toolchain for anything the player's Mac runs

The player has only the Command Line Tools. The installer therefore uses:

- **Apple clang** from the Command Line Tools, with `-isysroot $(xcrun --show-sdk-path)`. Not Homebrew LLVM. Keep the
  release build's `-O3` on the link line, and do not `strip -S` objects (it moves code).
- **`/usr/bin/python3`** (3.9 on macOS 15 Command Line Tools) for the recompiler and helper scripts. Do not use features newer than that, and do not
  assume Homebrew Python.
- Archive recompiled code with `libtool -static` so overrides resolve the same way as in a dev build.

## Dependencies: build from source for a minimum macOS

Homebrew bottles only run on the macOS version of the build Mac. A release must run on the minimum macOS you promise
(15 here), so build SDL3, FFmpeg and what else you link from source with a deployment target (`tools/build_deps.sh`).
The minimum of any library: `minos` in `otool -l`. Check the finished app (`check_app.py`-style: every dylib's minimum version and linkage).

Copied dylibs lose a valid signature. **Re-sign ad hoc:** `codesign -f -s - <dylib>`. A broken signature shows up as a
dyld SIGKILL. The installer also re-signs the linked program it drops into the app bundle.

## Threads and stacks

- **SDL3 owns the main thread** (AppKit requires it): window, events, menu, pads.
- The game's own `main` is renamed and runs on a **pthread with a 64 MB stack**. Deep recursion in recompiled code
  needs it.
- Only the main thread may enumerate, open or close gamepads.
- **App Nap and timer coalescing** can delay a paced game thread enough for an occasional audio underrun in a long
  windowed run. Hold `[[NSProcessInfo processInfo] beginActivityWithOptions:NSActivityUserInitiated |
  NSActivityLatencyCritical reason:]` for the app's life (callable from C++ through `objc_msgSend`; link `objc` and
  Foundation) and run the game thread at `QOS_CLASS_USER_INTERACTIVE`. Measured in the PS1 NFS1 port (2026-12-04): a
  120 s race with 0 underruns after it, 1 before in a comparable run.

## Memory ordering

ARM64 has weak store ordering. x86 (original Xbox) is strongly ordered (TSO) and programs were seen to rely on it.
PowerPC is itself weakly ordered: the Xbox 360 breakage came from how barriers (`sync`, `lwsync`, `eieio`) are lowered
and from threads the console kept on one hardware thread now running in parallel. Lock-free handoffs, "flag then data" patterns and polling loops can break.

- Prefer restoring the console's ordering at the specific place (store data first, hold a worker, a ticketed wait
  queue).
- For an unknown glitch in busy scenes, compile the recompiled code with acquire loads and release stores for guest
  memory (a TSO mode) and A/B. It is the cheapest discriminator.
- TSO has a cost (acquire loads serialise loads, about 3.5 ns each). Keep it on globally. The old Xbox 360 stack exempted short leaf
  math and `memcpy` functions that touch no locks, barriers, MMIO or polled flags; the shared runtime has no such list, only its stack accesses are plain
  ([performance.md](performance.md#processor-and-waits)).

## Renderer: Metal directly

Every port draws with Apple's Metal, on all five platforms. The console's commands are executed into a Metal renderer, and its shaders become
Metal shaders made for each kind of draw. This gives control of what the translation layer hides: depth clip clamp, reading the picture that is
being drawn, when a picture is shown, and which pipelines are ready before play ([principles.md](principles.md)). What the change gave Hot Pursuit 2
is on the [PS2 page](platforms/ps2.md#10-make-it-fast).

Compile Metal shaders at an older language version if the system's default compiles far slower. In the Xbox ports a pixel shader took about
540 ms with the newest version and about 43 ms with 3.0 ([Xbox](platforms/xbox.md#6-renderer-nv2a-on-metal)).

**Only if a borrowed renderer still needs Vulkan** (older ports did, through MoltenVK): load `libMoltenVK.dylib` from
`@executable_path/../Frameworks` first; enable `VK_KHR_portability_enumeration` on the instance and `VK_KHR_portability_subset` on the device;
create the surface with `VK_EXT_metal_surface` from SDL's Metal view on the main thread. MoltenVK has no real framebuffer fetch, so draws that read
their own target are split with barriers. Khronos has deprecated MoltenVK (checked 2026-11-29) and its README recommends KosmicKrisp on Apple
Silicon: ship the exact library you tested, and plan the move to Metal.

## Retina and display size

- Window sizes in points are not pixels: a Retina display doubles them. Use the drawable's pixel size for render
  targets.
- Read the desktop mode with `SDL_GetDesktopDisplayMode` for native resolution and refresh rate.
- Lay out in the size of the drawable texture you actually got (after `nextDrawable`), not a size read earlier: SDL
  resizes the layer on the main thread when going full screen.
- With the display asleep no drawable is returned; compose into an offscreen texture when a screenshot switch is on.

- **Leaving full screen:** if the port gave the window the whole panel through AppKit, SDL does not know and its resize finds nothing to change; the
  window stayed 3456x2104 instead of 2560x1440. Set the content size and centre through AppKit too.
- **HDR on a CAMetalLayer:** first set the extended colour space on the main thread, then change the pixel format to RGBA16Float. Keep highlights below the
  screen's headroom (7 % below; 3 % cut them) and read the headroom again all the time, it follows the brightness. Without an extended space nothing
  above white. Build the menu's shaders for both formats at start ([Xbox renderer](platforms/xbox.md#6-renderer-nv2a-on-metal)). Not judged by eye on
  an HDR screen.
- A variable called `link` clashes with the system's `link()` when a file that uses `CADisplayLink` is compiled.
- A page printed to PDF can miss a picture that is still being decoded: wait for `decode()` of every picture.

## Shell and paths

- **Paths with spaces and apostrophes** (the player folder, "Application Support", user names): quote everything, use
  tab-separated job lines and `xargs -0`; validate AppleScript with `osacompile`.
- **zsh traps:** variables holding a command are not word-split; `$t:a` and `$t:shot` are modifiers, write `${t}`.
- `env -i` leaves a PATH without `/usr/sbin` (no `sysctl`).
- **`ARG_MAX`:** a long folder path times thousands of generated files exceeds it. Use `find ... | xargs`; BSD `find`
  has no `-exec ... {} dir +`, use `xargs -J %`.
- `set -o pipefail` with `ls *.o | wc` and no matches kills the script.
- **APFS clones, not symlinks:** C++ `recursive_directory_iterator` does not follow a symlinked game folder. Use
  `cp -c -R` for test copies of the game folder; they are instant and cost no space.
- Files written by an editor tool are not executable; `chmod +x` installer scripts.

## Diagnostics

- **Crash reports:** `~/Library/Logs/DiagnosticReports/<binary>-*.ips` after any abort (rc 134) or crash.
- **`sample <pid>`** shows where a hung process waits. It slows the game while it runs, so do not use it to measure
  speed ([performance.md](performance.md)); use per-thread CPU time instead.
- **Screen Recording permission:** `screencapture` and similar tools need it and grab the whole desktop. Use the
  runtime's own frame dumps (convert PPM with `sips`) or the settings overlay's screenshot switch, which includes the
  menu. Frame-buffer readbacks of guest memory can be black under Metal; use the renderer's dump.
- The OS shader cache is shared by all unbundled programs. `$(getconf DARWIN_USER_CACHE_DIR)com.apple.metal` holds it.
  A fresh `HOME` does not give a cold Metal cache.

## Player folder

Created by the host, no separate launcher: `~/Library/Application Support/<Game>/`. The folders are in the table in
[project-structure.md](project-structure.md#5-player-folder). An upgrade migrates an
older layout once. Test upgrades by copying a real folder into a throwaway `HOME`.

## Gatekeeper

Releases are not notarised in this model (marked unverified for any later change). On macOS 15 and later, right-click >
Open no longer bypasses Gatekeeper: tell players to use **System Settings > Privacy & Security > Open Anyway**. Put this
in the README and the DMG's read-me file. The steps with three pictures are in the template's `docs/troubleshooting.md`; the
pictures (`docs/screenshots/macos/`) are the same files in every port.

## Free disk space

Three clean installs plus test clones filled a disk once; a full disk makes later frame dumps black or truncated and
installs fail. Check free space before release tests and delete test folders afterwards.
