#!/bin/bash
# SPDX-License-Identifier: MIT
# Copyright (c) 2026 The porting kit authors
# Every Python call and shebang in the template must use -IB. Apple's /usr/bin/python3 writes bytecode into
# ~/Library/Caches/com.apple.python even with -I, so -B is needed as well.
cd "$(dirname "$0")/.."
bad="$(grep -rnIE '(^#!.*python3?( |$)|python3? +-[A-Za-z]*I)' . --exclude-dir=.git --exclude-dir=.build --exclude=python_flags.sh \
  | grep -vE 'python3? +-IB( |$)' || true)"
bad="$bad$(grep -rnIE '^#!.*python3?$' . --exclude-dir=.git --exclude-dir=.build --exclude=python_flags.sh || true)"
[ -z "$bad" ] || { echo "python without -IB:"; echo "$bad"; exit 1; }
echo "python_flags: ok"
