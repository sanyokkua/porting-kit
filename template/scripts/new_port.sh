#!/bin/bash
# Start a port: <kit root>/work/<RepoName> with the files a port owns (template/) and the kit's shared code (shared/).
#
#   template/scripts/new_port.sh [options] <RepoName> "<Game Title>" <PREFIX> <platform>
#
#     RepoName   the new repository's folder and GitHub name, e.g. hp9-xyz-xbox-port (letters, digits . _ -)
#     Game Title the game's title as the player knows it: it becomes the app's name and the player folder's name under
#                ~/Library/Application Support/, so it must be a valid folder name (no / or :, not . or ..)
#     PREFIX     the environment-variable prefix, uppercase: HP9 gives HP9_IMPORT_ISO, HP9_NO_UI, HP9_OVERLAY_SCRIPT...
#     platform   xbox: the starter in games/<id>/ (template/games/xbox) and the shared engine, tools and tests
#                xbox360: the starter in games/<id>/ (template/games/xbox360) and the shared runtime, tools and tests; the port
#                     itself is MIT
#                ps2: the shared engine (engine/ps2) and starter tools to adapt (template/other); the overlay with its Metal backend
#                other: a console the kit has no platform file for yet. Needs --platform-name and --platform-company;
#                starter tools, the overlay with its Metal backend, and a generic .gitignore to extend
#
#   options:
#     --bundle-id <id>      the app's bundle identifier (default: com.example.<repo name in lowercase>)
#     --github-user <name>  the GitHub account that will own the repo (default: YOUR-GITHUB-USER)
#     --author <name>       the copyright holder in NOTICE (default: git's user.name, else YOUR NAME)
#     --platform-name <n>   with "other": the console's name, e.g. "GameCube"
#     --platform-company <c> with "other": who owns its trademark, e.g. "Nintendo"
#     --games <id[=Title]>,...  several games of one platform (shared engine, overlay and installer).
#                           <id>: a-z first, then a-z 0-9 _ -, not "common" and no word CMake reads as true or false
#                           (off, no, n, ignore...). The title (app name and player folder) defaults to the id. Each game
#                           gets the env prefix <ID in uppercase, - as _> and the bundle id <bundle id>.<id>; "Game Title"
#                           and PREFIX are the installer's. Ids, titles and prefixes must differ.
#                           Without it: one game, its id is PREFIX in lowercase
#
# No value may hold " \ $ a backtick, */ or an unprintable character: they go into JSON, C, Python and shell files as they are.
#
# Every port has games/<id>/game.json per game, also with one game, and installer/installer.json lists the same games.
# tools/kit_sync.py copies the shared code (committed state) and stages it with kit.lock; those files are never edited in
# the port. Placeholders are filled in the port's own files only: @GAME_TITLE@ @REPO@ @DMG_NAME@ @PREFIX@ @prefix@ @BUNDLE_ID@ @GAME_ID@
# @YEAR@ @DATE@ @PLATFORM@ @PLATFORM_NAME@ @PLATFORM_TRADEMARK@ @PLATFORM_COMPANY@ @GITHUB_USER@ @AUTHOR@. In games/<id>/ and in
# the games list of installer.json, title, prefix and bundle id are that game's. A line of template/ that ends in <!-- xbox -->,
# <!-- xbox360 --> or <!-- starter --> goes into that kind of port only (starter: the platforms of template/other),
# <!-- one game --> and <!-- several games --> likewise; the lines between <!-- each game --> and <!-- end -->, and a file with
# @GAME_ID@ in its name, come once per game.
# macOS bash 3.2 and python 3.9.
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
case "$REPO" in *[!A-Za-z0-9._-]*|""|.|..) die "RepoName may only hold letters, digits, . _ - (and is not . or ..)" ;; esac
case "$PREFIX" in [A-Z]*) ;; *) die "PREFIX must start with an uppercase letter" ;; esac
case "$PREFIX" in *[!A-Z0-9_]*) die "PREFIX may only hold A-Z, 0-9 and _" ;; esac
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

# ---- paths ----
HERE="$(cd "$(dirname "$0")" && pwd)"
KIT_ROOT="$(cd "$HERE/../.." && pwd)"
DEST="$KIT_ROOT/work/$REPO"
[ ! -e "$DEST" ] || die "$DEST already exists (remove it or pick another RepoName)"

if [ -z "$BUNDLE_ID" ]; then
  BUNDLE_ID="com.example.$(printf '%s' "$REPO" | tr 'A-Z_.' 'a-z--')"
fi
if [ -z "$AUTHOR" ]; then AUTHOR="$(git config user.name 2>/dev/null || true)"; fi
[ -n "$AUTHOR" ] || AUTHOR="YOUR NAME"

# ---- the values and the games, checked before anything is written; then the port's own files, filled in ----
/usr/bin/python3 -IB - "$KIT_ROOT" "$DEST" "$REPO" "$TITLE" "$PREFIX" "$PLATFORM" "$GAMES" "$BUNDLE_ID" "$GITHUB_USER" "$AUTHOR" \
  "$PLATFORM_NAME" "$PLATFORM_COMPANY" "$PLATFORM_TRADEMARK" <<'PY'
import os, re, shutil, subprocess, sys, time
kit, dest, repo, title, prefix, platform, spec, bundle, user, author, pname, company, trademark = sys.argv[1:]
xbox = platform == 'xbox'
kind = platform if platform in ('xbox', 'xbox360') else 'starter'       # which lines and starter files of template/ it gets


def die(message):
    sys.exit('new_port: ' + message)


def check(what, text, folder=False):
    """The templates take a value as it is; `folder`: it names a folder too."""
    if not text or not text.isprintable() or re.search(r'["\\$`]|\*/', text):
        die(what + ' must not be empty or hold " \\ $ a backtick, */ or an unprintable character')
    if folder and (re.search('[/:]', text) or text in ('.', '..')):
        die(what + ' becomes a folder name: no / or :, and not . or ..')


check('Game Title', title, folder=True)
for what, text in (('--bundle-id', bundle), ('--github-user', user), ('--author', author), ('--platform-name', pname),
                   ('--platform-company', company)):
    check(what, text)
# tools/make_dmg.sh names the DMG: the shared ones after the title, the starter after the repo
dmg = title.replace(' ', '-').replace("'", '') if kind != 'starter' else repo
values = {'GAME_TITLE': title, 'REPO': repo, 'DMG_NAME': dmg, 'PREFIX': prefix, 'prefix': prefix.lower(), 'BUNDLE_ID': bundle,
          'YEAR': time.strftime('%Y'), 'DATE': time.strftime('%Y-%m-%d'), 'PLATFORM': platform, 'PLATFORM_NAME': pname,
          'PLATFORM_COMPANY': company, 'PLATFORM_TRADEMARK': trademark, 'GITHUB_USER': user, 'AUTHOR': author}


def game_values(gid, name, env, bundle_id):
    return dict(values, GAME_ID=gid, GAME_TITLE=name, PREFIX=env, prefix=env.lower(), BUNDLE_ID=bundle_id)


if spec:
    games = []
    for item in spec.split(','):
        gid, eq, name = item.partition('=')
        if not gid:
            die('--games: an entry is empty (%s)' % spec)
        games.append(game_values(gid, name if eq else gid, gid.upper().replace('-', '_'), bundle + '.' + gid))
    games.sort(key=lambda g: g['GAME_ID'])
else:
    games = [game_values(prefix.lower(), title, prefix, bundle)]
# games/common/ is shared code; engine/CMakeLists.txt asks if(GAME), and CMake reads the other words as true or false
reserved = {'common', 'off', 'no', 'false', 'on', 'yes', 'true', 'n', 'y', 'ignore', 'notfound'}
for g in games:
    gid = g['GAME_ID']
    if not re.fullmatch('[a-z][a-z0-9_-]*', gid):
        die('--games: an id starts with a-z and holds only a-z 0-9 _ - (%s)' % gid)
    if gid in reserved:
        die("a game's id cannot be %s (use another PREFIX or --games)" % gid)
    check('--games: the title of ' + gid, g['GAME_TITLE'], folder=True)
for key, what in (('GAME_ID', 'id'), ('GAME_TITLE', 'title'), ('PREFIX', 'prefix')):
    seen = [g[key].casefold() for g in games]            # a Mac's folder names ignore case
    for g in games:
        if seen.count(g[key].casefold()) > 1:
            die('--games: the %s %s is there twice' % (what, g[key]))
values['GAME_ID'] = games[0]['GAME_ID']          # for the starter tools


def fill(text, v):
    """`text` without the lines of the other kinds of port, its blocks once per game, its placeholders filled."""
    text = re.sub('<!-- each game -->\n(.*?)<!-- end -->\n', lambda m: ''.join(fill(m.group(1), g) for g in games), text, flags=re.S)
    text = re.sub('.*<!-- %s -->\n' % ('one game' if len(games) > 1 else 'several games'), '', text)
    text = re.sub(' *<!-- (one game|several games) -->', '', text)
    text = re.sub('.*<!-- (?!%s )(xbox|xbox360|starter) -->\n' % kind, '', text)
    text = re.sub(' *<!-- %s -->' % kind, '', text)
    return re.sub('@([A-Za-z_]+)@', lambda m: v.get(m.group(1), m.group(0)), text)


def copy(top, to, v):
    """The files of template/<top>, as git sees them (no build output), into `to`; one with @GAME_ID@ in its name once per game."""
    top = os.path.join(kit, 'template', top)
    listed = subprocess.run(['git', '-C', top, 'ls-files', '-coz', '--exclude-standard'], check=True, stdout=subprocess.PIPE).stdout
    for p in sorted(set(listed.decode().split('\0')) - {''}):
        for w in games if '@GAME_ID@' in p else [v]:
            if os.path.exists(os.path.join(top, p)):
                target = os.path.join(to, p.replace('@GAME_ID@', w['GAME_ID']))
                os.makedirs(os.path.dirname(target), exist_ok=True)
                shutil.copy(os.path.join(top, p), target)
                if p.endswith('.webp'):                                # a picture: no placeholders
                    continue
                with open(target, encoding='utf-8') as f:
                    text = f.read()
                with open(target, 'w', encoding='utf-8') as f:
                    f.write(fill(text, w))


copy('repo', dest, values)
if kind == 'starter':
    copy('other', dest, values)
for g in games:
    copy('games/' + (kind if kind != 'starter' else 'other'), os.path.join(dest, 'games', g['GAME_ID']), g)
# the platform's .gitignore; the other variants go
shutil.move(os.path.join(dest, 'gitignore', platform + '.gitignore'), os.path.join(dest, '.gitignore'))
shutil.rmtree(os.path.join(dest, 'gitignore'))

# installer.json: the template's one entry of "games", once per game
path = os.path.join(dest, 'installer', 'installer.json')
with open(os.path.join(kit, 'template', 'repo', 'installer', 'installer.json'), encoding='utf-8') as f:
    head, entry, tail = re.fullmatch(r'(.*"games": \[\n)(.*)(\n  \]\n.*)', f.read(), re.S).groups()
text = fill(head, values) + ',\n'.join(fill(entry, g) for g in games) + tail
if xbox:
    text = text.replace('"iso", ', '"iso", "xiso", ')
elif kind == 'xbox360':
    text = text.replace('"iso", "bin", "cue"', '"iso", "xiso"').replace('Translate the game code to C"', 'Translate the game code to C++"')
with open(path, 'w', encoding='utf-8') as f:
    f.write(text)

# the Xbox engine's licence texts, from the kit's own LICENSES/
if xbox:
    for name in ('MIT-xboxrecomp.txt', 'NOTICE-xboxrecomp.txt', 'LGPL-2.1-xemu.txt', 'BSD-capstone.txt'):
        shutil.copyfile(os.path.join(kit, 'LICENSES', name), os.path.join(dest, 'LICENSES', name))
    os.remove(os.path.join(dest, 'LICENSES', 'GPL-3.0.txt'))
if kind == 'xbox360':
    shutil.copyfile(os.path.join(kit, 'LICENSES', 'BSD-xenia.txt'), os.path.join(dest, 'LICENSES', 'BSD-xenia.txt'))
    recompiler = os.path.join(kit, 'shared', 'xbox360', 'tools', 'recomp', 'xenonrecomp')
    shutil.copyfile(os.path.join(recompiler, 'LICENSE.md'), os.path.join(dest, 'LICENSES', 'MIT-XenonRecomp.txt'))
    shutil.copyfile(os.path.join(recompiler, 'thirdparty', 'libmspack', 'libmspack', 'COPYING.LIB'),
                    os.path.join(dest, 'LICENSES', 'LGPL-2.1.txt'))
# both kinds are MIT: an Xbox port holds no GPL code, an Xbox 360 port only its recompiler's disassembler, a build tool
if kind != 'starter':
    with open(os.path.join(dest, 'LICENSES', 'MIT.txt'), encoding='utf-8') as f:
        text = f.read()
    with open(os.path.join(dest, 'LICENSE'), 'w', encoding='utf-8') as f:
        f.write(re.sub('Copyright .*', lambda m: 'Copyright (c) %s %s and contributors' % (values['YEAR'], author), text, count=1))
PY

# ---- git and the shared code ----
( cd "$DEST" && { git init -q -b main 2>/dev/null || git init -q; } )
case "$PLATFORM" in
  xbox) LAYERS=common,xbox ;;
  xbox360) LAYERS=common,xbox360 ;;
  ps2) LAYERS=common,ps2 ;;
  other) LAYERS=common ;;
esac
/usr/bin/python3 -IB "$KIT_ROOT/tools/kit_sync.py" pull "$DEST" --layers "$LAYERS" ||
  die "the shared code could not be copied (see above); remove $DEST before the next try"

echo "new_port: $DEST"
echo "  title: $TITLE | env prefix: ${PREFIX}_ | platform: $PLATFORM_NAME | bundle id: $BUNDLE_ID"
echo "  games: $(cd "$DEST/games" && ls -d */ | grep -v '^common/' | tr -d '/' | xargs) | shared layers: $LAYERS | nothing is committed"
SYNC="/usr/bin/python3 -IB \"$KIT_ROOT/tools/kit_sync.py\""
cat <<NEXT

Next steps:
  1. cd "$DEST", then: git add -A && git commit
     Never edit a shared file there (kit.lock lists them): fix it in the kit's shared/, commit, then
     $SYNC pull "$DEST"
     (the kit's docs/shared-code.md).
  2. Fill in every TODO(port) of the port's own files:  git grep -n 'TODO(port)' -- . ':!engine' ':!overlay'
     First docs/RESEARCH-<id>.md, then games/<id>/game.json (title, disc, copy list, data_files, space) and installer/installer.json
     (the same titles and space).
NEXT
if [ "$PLATFORM" = xbox ]; then cat <<NEXT
  3. games/<id>/: the title id and sections in game.json, lift.env, seeds and hooks (engine/README.md). Then, for each game:
       brew install cmake ninja
       python3 -m venv .venv && .venv/bin/pip install 'capstone<6'          # the lifter's disassembler
       tools/build_deps.sh                                                  # SDL, into build/deps
       /usr/bin/python3 -IB mac/copy_disc.py --game <id> <your .iso> game/<id>   # what game.json's "copy" names
       GAME_XBE=game/<id>/default.xbe tools/build_release.sh <id>
       tools/play.sh <id>
       RECOMP_NO_DIALOG=1 tools/smoke.sh <id>
  4. NOTICE and THIRD_PARTY_NOTICES.md hold the shared engine's credits: add what this game brings.
NEXT
elif [ "$PLATFORM" = xbox360 ]; then cat <<NEXT
  3. games/<id>/: the title id, the SHA-256 of default.xex and the edition in game.json, recomp.toml, game.cpp. Then, for each game:
       /usr/bin/python3 -IB mac/copy_disc.py --game <id> <your .iso> game/<id>   # what game.json's "copy" names
       tools/build.sh <id>                                                  # makes SDL3 too (brew install cmake ninja)
       tools/play.sh <id>
     tests/host_test.py <folder> shows the window, the menu and a pad without a game.
  4. NOTICE and THIRD_PARTY_NOTICES.md hold the shared runtime's credits: add what this game brings.
NEXT
elif [ "$PLATFORM" = ps2 ]; then cat <<NEXT
  3. engine/ps2/ is the kit's (engine/ps2/README.md); it holds SMAA: add its row and licence text to THIRD_PARTY_NOTICES.md and LICENSES/.
  4. Adapt the starter tools (tools/, tests/, installer/probe.py) and write mac/ (mac/README.md). Write installer/install_steps.sh
     from installer/install_steps.example.sh. The overlay table: a copy of overlay/example_options.cpp in games/<id>/; set
     OVERLAY_BACKEND to metal and OVERLAY_SDL to 3 before including overlay/overlay.cmake.
NEXT
else cat <<NEXT
  3. Vendor the runtime and recompiler (engine/ or runtime/, thirdparty/); record where from in docs/upstream-patches/.
  4. Adapt the starter tools (tools/, tests/, installer/probe.py) and write mac/ (mac/README.md). Write installer/install_steps.sh
     from installer/install_steps.example.sh. The overlay table: a copy of overlay/example_options.cpp in games/<id>/.
NEXT
fi
if [ "$PLATFORM" = other ]; then cat <<NEXT
     The overlay here is Metal with SDL2: set OVERLAY_BACKEND to metal and OVERLAY_SDL to 2 before including overlay/overlay.cmake.
     For Vulkan with SDL3 instead:
     $SYNC pull "$DEST" --layers common,vulkan
     Start docs/platforms/<console>.md in the kit.
NEXT
fi
echo "  5. The docs follow the kit's docs/documentation-standard.md: /usr/bin/python3 -IB \"$KIT_ROOT/tools/docs_check.py\" \"$DEST\""
echo "  6. tools/publish_check.sh before any push."
