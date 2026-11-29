#!/bin/bash
# The complete source of the LGPL code in the installer's kit, published next to each release's DMG: the LGPL libraries
# (FFmpeg, libmspack, xemu's APU/NV2A parts...) are linked on the player's Mac, so the player must be able to get their exact
# source and relink. The rest of the kit's source (GPL-3.0-or-later and the permissive parts) is this repository at the
# release's tag.
#   tools/make_source_archive.sh  -> build/dmg/@REPO@-<version>-third-party-source.tar.xz (+ .sha256)
# Extracted from github.com/sanyokkua/hp7-dh-part2-x360-port's tools/make_source_archive.sh (GPL-3.0-or-later).
#
# TODO(port): list this port's LGPL components in the "components" block below (archive as released, pinned SHA-256, this
# project's patches, how it is built). With none, the script says so and exits 0 (nothing to publish).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT"
VERSION="$(cat VERSION)"
NAME="@REPO@-$VERSION-third-party-source"
OUT=build/dmg; STAGE="$OUT/src-stage"; DIR="$STAGE/$NAME"

# ---- components (TODO(port)): an example for FFmpeg, active only when the port has patches/ffmpeg/ ----
FF="ffmpeg-TODO(port).tar.xz"   # TODO(port): the FFmpeg tarball your tools/build_deps.sh pins, e.g. ffmpeg-<version>.tar.xz
FF_SHA="TODO(port)"             # TODO(port): its SHA-256, the same pin as in tools/build_deps.sh
FF_FILE=build/deps/downloads/$FF
HAVE=0
rm -rf "$STAGE" && mkdir -p "$DIR"
if [ -d patches/ffmpeg ]; then
  HAVE=1
  mkdir -p "$DIR/ffmpeg" build/deps/downloads
  [ -f "$FF_FILE" ] || { curl -fsSL -o "$FF_FILE.part" "https://ffmpeg.org/releases/$FF" && mv "$FF_FILE.part" "$FF_FILE"; }
  echo "$FF_SHA  $FF_FILE" | shasum -a 256 -c - >/dev/null || { echo "make_source_archive: $FF_FILE isn't FFmpeg's archive"; exit 1; }
  cp "$FF_FILE" patches/ffmpeg/*.patch "$DIR/ffmpeg/"
  [ -f scripts/build_ffmpeg.sh ] && cp scripts/build_ffmpeg.sh "$DIR/ffmpeg/"    # how the static build is configured
fi
# A library the recompiler carries (libmspack in XenonRecomp): copy its source as vendored.
# [ -d thirdparty/<recompiler>/thirdparty/libmspack ] && { HAVE=1; mkdir -p "$DIR/libmspack"; cp -R thirdparty/<recompiler>/thirdparty/libmspack/. "$DIR/libmspack/"; }
# ---- end of components ----

if [ "$HAVE" = 0 ]; then
  rm -rf "$STAGE"
  echo "make_source_archive: no LGPL component listed: nothing to publish (TODO(port): list yours if the kit has any)"
  exit 0
fi
cat > "$DIR/README.txt" <<TXT
@GAME_TITLE@ for Mac $VERSION - source code of the LGPL components
==============================================================

The installer's kit carries LGPL libraries by others, linked into the game on the player's Mac. Their complete source, as
built, is in this archive (one folder each, with the patches made to it and how it is built).

The rest of the kit's source (GPL-3.0-or-later, and the permissive licences in THIRD_PARTY_NOTICES.md) is the project's
repository at the tag v$VERSION: https://github.com/@GITHUB_USER@/@REPO@
TXT
# reproducible-ish: fixed owner and order
(cd "$STAGE" && COPYFILE_DISABLE=1 tar --uid 0 --gid 0 --uname root --gname wheel -cf - "$NAME" | xz -9 -T0 > "../$NAME.tar.xz")
rm -rf "$STAGE"
(cd "$OUT" && shasum -a 256 "$NAME.tar.xz" > "$NAME.tar.xz.sha256")
echo "source archive: $OUT/$NAME.tar.xz ($(du -h "$OUT/$NAME.tar.xz" | cut -f1))"
