# mac/ (mostly not in the template: copy from the closest real port)

The scripts the installer's install steps (`installer/install_steps.sh`, written from `installer/install_steps.example.sh`)
run on the player's Mac. They are game- and stack-specific, so the template does not carry them; copy them from the port
closest to yours (PS2: nfs-hp2-ps2-port/mac; Xbox 360: hp7-dh-part2-x360-port/mac) and adapt. Their progress goes to the
installer as `PROGRESS`/`CREATED` lines through the install steps (the porting kit's docs/release-and-installer.md, section 2.4).
What the steps and `tools/make_dmg.sh` expect:

| Script | Called as | Must do |
|---|---|---|
| `import_disc.py` | `python3 -IB import_disc.py <iso> <game dir>` | the copy step (the read-only checks live in `installer/probe`): read the disc image (Xbox: XISO; PS2: ISO9660), copy the files, check each against the manifest. Exit 0 ok, 3 not a disc image of the right kind, 4 not this game, 5 an edition that is not supported. Stdlib only: it runs on Apple's `/usr/bin/python3`. |
| `build_game.sh` | `<kit build> <game dir> <kit libs> <work dir> <program out> <progress file>` | run the kit's recompiler on the player's executable, compile the output with clang, link with the kit's objects; write "N text" lines to the progress file; check the recompiled files against `recomp/ppc.sha256` when the port has it |
| `make_icon.sh` | `<main executable> <icns out>` | make the app icon from the disc's title image (never shipped in the DMG) |

`assemble_app.sh` (the `.app`: Info.plist from `games/<id>/game.json`, program, libraries, icon, ad-hoc codesign) and
`icon/squircle.swift` are shared code, already here; the header of the script says how to call it.
