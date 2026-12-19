# mac/ (mostly not in the template: copy from the closest real port)

The template carries two read-only helpers for Xbox ports, with tests in `tests/` (`cd tests && python3 -IB -m unittest
discover -s . -p 'test_*.py'`; synthetic images and executables only, no game data):

| File | What |
|---|---|
| `xdvdfs.py` | Reads an Xbox XDVDFS image in place (`.iso`/`.xiso`, `.bin` with 2048 or 2352 byte sectors, `.cue`): list, read, stream files. Checks every offset; never writes. |
| `xbe_check.py` | Tells which game of `games/*/game.json` a `default.xbe` is: title id, then each section's name, size and stored SHA-1, and each section's data against its digest (only `.text` may differ: media patches). Exit 0 ok, 4 another game, 5 another build or a modified executable, 2 not an XBE. |

`installer/probe_xbox.example.py` is a complete probe on top of them (one game or several). `new_port.sh` removes these
files and their tests for other platforms.

The other scripts the installer's install steps (`installer/install_steps.example.sh`, filled in by the port) run on the
player's Mac. They are game- and stack-specific, so the template does not carry them;
copy them from the port closest to yours (Xbox: nfsu2-xbox-port/mac; PS2: nfs-hp2-ps2-port/mac; Xbox 360:
hp7-dh-part2-x360-port/mac) and adapt. Their progress goes to the installer as `PROGRESS`/`CREATED` lines through the install steps
(the porting kit's docs/release-and-installer.md, section 2.4). What the steps and `tools/make_dmg.sh` expect:

| Script | Called as | Must do |
|---|---|---|
| `import_disc.py` | `python3 -IB import_disc.py <iso> <game dir>` | the copy step (the read-only checks live in `installer/probe`): read the disc image (Xbox: XISO; PS2: ISO9660), copy the files, check each against the manifest. Exit 0 ok, 3 not a disc image of the right kind, 4 not this game, 5 an edition that is not supported. Stdlib only: it runs on Apple's `/usr/bin/python3`. |
| `build_game.sh` | `<kit build> <game dir> <kit libs> <work dir> <program out> <progress file>` | run the kit's recompiler on the player's executable, compile the output with clang, link with the kit's objects; write "N text" lines to the progress file; check the recompiled files against `recomp/ppc.sha256` when the port has it |
| `make_icon.sh` | `<main executable> <icns out>` | make the app icon from the disc's title image (never shipped in the DMG) |
| `assemble_app.sh` | `<program> <libs> <icon> <app out> <version>` | the `.app`: Info.plist (bundle id `@BUNDLE_ID@`), program, libraries, ad-hoc codesign |
