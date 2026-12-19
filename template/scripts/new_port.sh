#!/bin/bash
# Start a port from the kit's template: copy template/repo/ to <kit root>/work/<RepoName> and fill in the placeholders.
#
#   template/scripts/new_port.sh [options] <RepoName> "<Game Title>" <PREFIX> <platform>
#
#     RepoName   the new repository's folder and GitHub name, e.g. hp9-xyz-xbox-port (letters, digits . _ -)
#     Game Title the game's title as the player knows it: it becomes the app's name and the player folder's name under
#                ~/Library/Application Support/, so it must be a valid folder name (no / : " \ $ or backtick)
#     PREFIX     the environment-variable prefix, uppercase: HP9 gives HP9_IMPORT_ISO, HP9_NO_UI, HP9_OVERLAY_SCRIPT...
#     platform   ps2 | xbox | xbox360 | other (picks the .gitignore; both overlay backends stay in overlay/).
#                "other" is for a console the kit has no platform file for yet: it needs --platform-name and
#                --platform-company, and gets a generic .gitignore to extend
#
#   options:
#     --bundle-id <id>      the app's bundle identifier (default: com.example.<repo name in lowercase>)
#     --github-user <name>  the GitHub account that will own the repo (default: YOUR-GITHUB-USER)
#     --author <name>       the copyright holder in NOTICE (default: git's user.name, else YOUR NAME)
#     --platform-name <n>   with "other": the console's name, e.g. "GameCube"
#     --platform-company <c> with "other": who owns its trademark, e.g. "Nintendo"
#     --games <id[=Title]>,...  a repo with several games of one platform (shared engine, overlay and installer):
#                           one games/<id>/game.json stub per game and an installer.json schema 2 listing them.
#                           <id>: a-z first, then a-z 0-9 _ -. The title (app name and player folder) defaults to the
#                           id. Each game gets the env prefix <ID in uppercase> and the bundle id <bundle id>.<id>;
#                           "Game Title" names the installer.
#                           Without it: one game, installer.json schema 1 (the default)
#
# Placeholders replaced in the copy: @GAME_TITLE@ @REPO@ @PREFIX@ @prefix@ @BUNDLE_ID@ @YEAR@ @DATE@ @PLATFORM@
# @PLATFORM_NAME@ @PLATFORM_TRADEMARK@ @PLATFORM_COMPANY@ @GITHUB_USER@ @AUTHOR@. Others in the tree (@KIT@, @PPC@, @FW@ in
# tools/kit.py) are the kit's own link-line tokens and stay. macOS bash 3.2 and BSD sed compatible.
set -euo pipefail

usage() { sed -n '2,/^set -euo/p' "$0" | sed -e '$d' -e 's/^# \{0,1\}//' ; }
die() { echo "new_port: $1" >&2; exit 1; }

BUNDLE_ID=""; GITHUB_USER="YOUR-GITHUB-USER"; AUTHOR=""; OPT_PNAME=""; OPT_PCO=""; GAMES=""
while [ $# -gt 0 ]; do
  case "$1" in
    --bundle-id)   [ $# -ge 2 ] || die "--bundle-id needs a value"; BUNDLE_ID="$2"; shift 2 ;;
    --github-user) [ $# -ge 2 ] || die "--github-user needs a value"; GITHUB_USER="$2"; shift 2 ;;
    --author)      [ $# -ge 2 ] || die "--author needs a value"; AUTHOR="$2"; shift 2 ;;
    --platform-name)    [ $# -ge 2 ] || die "--platform-name needs a value"; OPT_PNAME="$2"; shift 2 ;;
    --platform-company) [ $# -ge 2 ] || die "--platform-company needs a value"; OPT_PCO="$2"; shift 2 ;;
    --games)       [ $# -ge 2 ] || die "--games needs a value"; GAMES="$2"; shift 2 ;;
    -h|--help)     usage; exit 0 ;;
    --)            shift; break ;;
    -*)            die "unknown option $1 (see --help)" ;;
    *)             break ;;
  esac
done
[ $# -eq 4 ] || { usage >&2; exit 1; }
REPO="$1"; TITLE="$2"; PREFIX="$3"; PLATFORM="$4"

# ---- validate ----
case "$REPO" in *[!A-Za-z0-9._-]*|"") die "RepoName may only hold letters, digits, . _ -" ;; esac
case "$PREFIX" in [A-Z]*) ;; *) die "PREFIX must start with an uppercase letter" ;; esac
case "$PREFIX" in *[!A-Z0-9_]*) die "PREFIX may only hold A-Z, 0-9 and _" ;; esac
case "$TITLE" in *[/:\"\\\$\`]*|"") die "Game Title must not be empty or hold / : \" \\ \$ or a backtick" ;; esac
case "$PLATFORM" in
  ps2)     PLATFORM_NAME="PlayStation 2"; PLATFORM_COMPANY="Sony Interactive Entertainment"
           PLATFORM_TRADEMARK="PlayStation is a trademark of Sony Interactive Entertainment" ;;
  xbox)    PLATFORM_NAME="Xbox"; PLATFORM_COMPANY="Microsoft"
           PLATFORM_TRADEMARK="Xbox is a trademark of Microsoft" ;;
  xbox360) PLATFORM_NAME="Xbox 360"; PLATFORM_COMPANY="Microsoft"
           PLATFORM_TRADEMARK="Xbox 360 is a trademark of Microsoft" ;;
  other)   [ -n "$OPT_PNAME" ] && [ -n "$OPT_PCO" ] || die "platform other needs --platform-name and --platform-company"
           PLATFORM_NAME="$OPT_PNAME"; PLATFORM_COMPANY="$OPT_PCO"
           PLATFORM_TRADEMARK="$OPT_PNAME is a trademark of $OPT_PCO" ;;
  *) die "platform must be ps2, xbox, xbox360 or other" ;;
esac

# several games: "id[=Title],..." checked here, written after the copy
GAME_IDS=""
if [ -n "$GAMES" ]; then
  OLDIFS="$IFS"; IFS=','
  for g in $GAMES; do
    id="${g%%=*}"; t="${g#*=}"; [ "$t" != "$g" ] || t="$id"
    case "$id" in [a-z]*) ;; *) die "--games: an id must start with a-z ($g)" ;; esac
    case "$id" in *[!a-z0-9_-]*|"") die "--games: an id may only hold a-z 0-9 _ - ($g)" ;; esac
    case "$t" in *[/:\"\\\$\`]*|"") die "--games: a title must not be empty or hold / : \" \\ \$ or a backtick ($g)" ;; esac
    case " $GAME_IDS " in *" $id "*) die "--games: $id is listed twice" ;; esac
    GAME_IDS="$GAME_IDS $id"
  done
  IFS="$OLDIFS"
fi

# ---- paths ----
HERE="$(cd "$(dirname "$0")" && pwd)"
KIT_ROOT="$(cd "$HERE/../.." && pwd)"
SRC="$KIT_ROOT/template/repo"
DEST="$KIT_ROOT/work/$REPO"
[ -d "$SRC" ] || die "no template at $SRC"
[ ! -e "$DEST" ] || die "$DEST already exists (remove it or pick another RepoName)"

LOWER_PREFIX="$(printf '%s' "$PREFIX" | tr 'A-Z' 'a-z')"
if [ -z "$BUNDLE_ID" ]; then
  BUNDLE_ID="com.example.$(printf '%s' "$REPO" | tr 'A-Z_.' 'a-z--')"
fi
if [ -z "$AUTHOR" ]; then AUTHOR="$(git config user.name 2>/dev/null || true)"; fi
[ -n "$AUTHOR" ] || AUTHOR="YOUR NAME"
YEAR="$(date +%Y)"; DATE="$(date +%Y-%m-%d)"

# ---- copy ----
mkdir -p "$KIT_ROOT/work"
cp -R "$SRC" "$DEST"
find "$DEST" -name .DS_Store -delete
# the platform's .gitignore; the other variants go
cp "$DEST/gitignore/$PLATFORM.gitignore" "$DEST/.gitignore"
rm -rf "$DEST/gitignore"

# ---- placeholders ----
# A value as sed's replacement text: \ & and the delimiter | escaped.
esc() { printf '%s' "$1" | sed -e 's/[\\&|]/\\&/g'; }
S_TITLE="$(esc "$TITLE")";   S_REPO="$(esc "$REPO")";       S_PREFIX="$(esc "$PREFIX")"
S_LPREFIX="$(esc "$LOWER_PREFIX")"; S_BUNDLE="$(esc "$BUNDLE_ID")"; S_USER="$(esc "$GITHUB_USER")"
S_AUTHOR="$(esc "$AUTHOR")"; S_PNAME="$(esc "$PLATFORM_NAME")"; S_PCO="$(esc "$PLATFORM_COMPANY")"
S_PTM="$(esc "$PLATFORM_TRADEMARK")"
# text files that hold a placeholder; not the vendored third_party code and not the font
FILES="$(cd "$DEST" && grep -rIlE '@[A-Za-z_]+@' . --exclude-dir=third_party --exclude-dir=fonts --exclude-dir=.git || true)"
n=0
while IFS= read -r f; do
  [ -n "$f" ] || continue
  sed -i '' \
    -e "s|@GAME_TITLE@|$S_TITLE|g" \
    -e "s|@REPO@|$S_REPO|g" \
    -e "s|@PREFIX@|$S_PREFIX|g" \
    -e "s|@prefix@|$S_LPREFIX|g" \
    -e "s|@BUNDLE_ID@|$S_BUNDLE|g" \
    -e "s|@YEAR@|$YEAR|g" \
    -e "s|@DATE@|$DATE|g" \
    -e "s|@PLATFORM_NAME@|$S_PNAME|g" \
    -e "s|@PLATFORM_TRADEMARK@|$S_PTM|g" \
    -e "s|@PLATFORM_COMPANY@|$S_PCO|g" \
    -e "s|@PLATFORM@|$PLATFORM|g" \
    -e "s|@GITHUB_USER@|$S_USER|g" \
    -e "s|@AUTHOR@|$S_AUTHOR|g" \
    "$DEST/$f"
  n=$((n + 1))
done <<EOF2
$FILES
EOF2

# ---- Xbox-only helpers: the XDVDFS reader, the XBE check and the probe on them ----
if [ "$PLATFORM" != xbox ]; then
  rm -f "$DEST/mac/xdvdfs.py" "$DEST/mac/xbe_check.py" "$DEST/installer/probe_xbox.example.py" \
        "$DEST/tests/xdvdfs_build.py" "$DEST/tests/test_xdvdfs.py" "$DEST/tests/test_probe_xbox.py"
fi

# ---- several games: games/<id>/game.json stubs and installer.json schema 2 ----
if [ -n "$GAMES" ]; then
  /usr/bin/python3 -IB - "$DEST" "$GAMES" "$BUNDLE_ID" "$PLATFORM" <<'PY'
import json, os, sys
dest, spec, bundle, platform = sys.argv[1:5]
games = []
for item in spec.split(','):
    gid, _, title = item.partition('=')
    games.append({'id': gid, 'title': title or gid, 'prefix': gid.upper().replace('-', '_'),
                  'bundle_id': bundle + '.' + gid})
for g in games:
    stub = {'schema': 1, 'id': g['id'], 'title': g['title'], 'disc': g['title'] + ' (TODO region)',
            'prefix': g['prefix'], 'bundle_id': g['bundle_id'], 'ready': False,
            'not_ready_message': g['title'] + ' is recognised, but its port is not finished yet.'}
    if platform == 'xbox':   # read by mac/xbe_check.py: from the real disc, never a guess
        stub['xbe'] = {'title_id': '0x00000000', 'sections': []}
    stub.update({'copy': [], 'space_needed_mb': 0})
    os.makedirs(os.path.join(dest, 'games', g['id']))
    with open(os.path.join(dest, 'games', g['id'], 'game.json'), 'w') as f:
        json.dump(stub, f, indent=2)
        f.write('\n')
path = os.path.join(dest, 'installer', 'installer.json')
with open(path) as f:
    cfg = json.load(f)
for k in ('targets', 'space_needed_mb', 'legacy_install'):
    cfg.pop(k, None)
cfg['schema'] = 2
cfg['games'] = [dict(g, space_needed_mb=0) for g in games]
lines = ['{']
items = list(cfg.items())
for i, (k, v) in enumerate(items):
    end = ',' if i < len(items) - 1 else ''
    if k in ('steps', 'games'):
        rows = ',\n'.join('    ' + json.dumps(x) for x in v)
        lines.append('  %s: [\n%s\n  ]%s' % (json.dumps(k), rows, end))
    else:
        lines.append('  %s: %s%s' % (json.dumps(k), json.dumps(v), end))
lines.append('}')
with open(path, 'w') as f:
    f.write('\n'.join(lines) + '\n')
PY
fi

# ---- git ----
( cd "$DEST" && { git init -q -b main 2>/dev/null || git init -q; } )

TODOS="$(cd "$DEST" && grep -rI 'TODO(port)' . --exclude-dir=third_party --exclude-dir=.git | wc -l | tr -d ' ')"
LEFT="$(cd "$DEST" && grep -rIoE '@[A-Za-z_]+@' . --exclude-dir=third_party --exclude-dir=fonts --exclude-dir=.git | sed 's/^[^:]*://' | sort | uniq -c | tr '\n' ' ')"
case "$PLATFORM" in
  xbox) BACKEND="metal (overlay/metal/overlay_metal.mm + overlay/sdl/overlay_sdl2.cpp; the Xbox stack, SDL2)"; DROP="overlay/vulkan/ and overlay/sdl/overlay_sdl3.cpp" ;;
  xbox360) BACKEND="vulkan (overlay/vulkan/ + overlay/sdl/overlay_sdl3.cpp). A port on the SpeedBreaker runtime keeps that runtime's menu until it is migrated (docs/migration.md in the kit)"; DROP="overlay/metal/ and overlay/sdl/overlay_sdl2.cpp" ;;
  other) BACKEND="your choice: metal (overlay/metal/) or vulkan (overlay/vulkan/), with the SDL2 or SDL3 adapter in overlay/sdl/. Also start docs/platforms/<console>.md in the kit"; DROP="the backend and SDL adapter you don't use" ;;
  *)    BACKEND="vulkan (overlay/vulkan/ + overlay/sdl/overlay_sdl3.cpp; SDL3 + MoltenVK)"; DROP="overlay/metal/ and overlay/sdl/overlay_sdl2.cpp" ;;
esac

echo "new_port: $DEST"
echo "  $n files filled in; $TODOS TODO(port) markers; git repository initialised (nothing committed)"
echo "  title: $TITLE | env prefix: ${PREFIX}_ | platform: $PLATFORM_NAME | bundle id: $BUNDLE_ID"
[ -z "$GAMES" ] || echo "  games:$GAME_IDS (games/<id>/game.json, installer.json schema 2; set each title, disc, copy list and space)"
[ -z "$LEFT" ] || echo "  placeholder-like tokens left on purpose (kit.py's link-line tokens): $LEFT"
cat <<NEXT

Next steps:
  1. cd "$DEST" and read README.md of the kit (template/README.md): what is a stub and what is not.
  2. Vendor the runtime/recompiler (engine/ or runtime/, thirdparty/) and record where it came from in docs/upstream-patches/.
  3. Overlay backend for this platform: $BACKEND.
     Optional: delete the unused one ($DROP). overlay/overlay.cmake wires it into your CMake.
  4. Copy mac/ (disc import, build, icon, app scripts) from the closest real port: see mac/README.md.
     Write the installer's probe and install steps from installer/probe.example.py and install_steps.example.sh
     (installer/README.md); installer/test.sh runs the installer's own tests.
  5. Fill in every TODO(port):  grep -rn 'TODO(port)' . --exclude-dir=third_party
  6. Commit (git add -A && git commit), then run tools/publish_check.sh before any push.
NEXT
