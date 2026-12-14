#!/bin/bash
# SPDX-License-Identifier: MIT
# Copyright (c) 2026 The porting kit authors
# The port's install script. The installer app runs it with PORT_SOURCE, PORT_APP, PORT_DATA, PORT_SAVES, PORT_LOGS,
# PORT_KIT, PORT_WORK, PORT_MODE (install|rebuild|reinstall) and PORT_JOBS set, and reads its stdout lines
# (docs/release-and-installer.md section 2.4):
#   STEP <id>   PROGRESS <0-100> [text]   CREATED <absolute path>   LOG <text>   ERROR <plain message>   DONE <id>
# Every file or folder this script creates must be reported with CREATED, before it is used: the installer deletes
# exactly those paths when the install is stopped or fails. Only paths inside the four targets and PORT_WORK are
# accepted. stderr goes to the install log. Copy to kit/bin/install_steps.sh and fill every TODO(port).
set -u

fail() { echo "ERROR $1"; exit 1; }
created() { echo "CREATED $1"; }
make_dir() { [ -d "$1" ] || { mkdir -p "$1" || fail "Could not create $1."; created "$1"; }; }
run_step() { echo "STEP $1"; "step_$1"; echo "DONE $1"; }

step_clt() {
  # Apple's Command Line Tools: needed for clang.
  if ! { dir="$(xcode-select -p 2>/dev/null)" && [ -d "$dir" ] && xcrun --find clang >/dev/null 2>&1; }; then
    fail "Apple's Command Line Tools are missing. Open Terminal, type: xcode-select --install   Wait until it finishes, then press Try again."
  fi
}

step_disc() {
  [ "$PORT_MODE" = rebuild ] && return 0          # rebuild reuses the game data and needs no source
  # TODO(port): check the source again (the probe already said ok, but the player may have swapped the file).
  verdict="$("$PORT_KIT/bin/probe" "$PORT_SOURCE" | /usr/bin/python3 -I -c 'import json,sys; print(json.load(sys.stdin)["verdict"])')"
  [ "$verdict" = ok ] || fail "That disc image is not the one this port supports."
}

step_copy() {
  [ "$PORT_MODE" = rebuild ] && return 0
  make_dir "$PORT_DATA"
  make_dir "$PORT_WORK"
  # TODO(port): copy the game's files from PORT_SOURCE (image or folder) into PORT_DATA, one CREATED per top-level
  # file or folder, PROGRESS lines as it goes. Check each file against the port's hash list.
  echo "PROGRESS 100 TODO(port): copy the game files"
}

step_translate() {
  make_dir "$PORT_WORK"
  # TODO(port): run the recompiler on the main executable in PORT_DATA; write its output under PORT_WORK.
  echo "PROGRESS 100 TODO(port): run the recompiler"
}

step_compile() {
  # TODO(port): compile PORT_WORK's generated code with clang using PORT_JOBS jobs, link with the kit's objects in
  # PORT_KIT. Print PROGRESS lines. On failure: fail "The game code could not be compiled. ..."
  echo "PROGRESS 100 TODO(port): compile with $PORT_JOBS jobs"
}

step_app() {
  # the folder $PORT_APP sits in (for example ~/Applications) is made by the installer: do not announce it
  # TODO(port): assemble $PORT_APP (Info.plist, program, libraries, icon from the disc, ad hoc codesign).
  # The app is a folder: report it once with CREATED "$PORT_APP" before writing into it.
  make_dir "$PORT_SAVES"
  echo "PROGRESS 100 TODO(port): assemble the app"
}

step_finish() {
  # TODO(port): remove temporary build files that are not worth keeping (only paths you reported with CREATED).
  :
}

for id in clt disc copy translate compile app finish; do run_step "$id"; done
exit 0
