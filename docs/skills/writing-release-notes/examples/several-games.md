All five games have a new renderer, a new settings menu and a new installer. The update also fixes wrong or missing graphics in II SE, High Stakes and Porsche Unleashed. In The Need for Speed SE, pausing is more reliable.

## Changes

### All games

- **Graphics.** Changed: the games draw with Metal. Vulkan and MoltenVK are removed.
- **Settings.** New: a new settings menu. Your settings from 0.1.x are taken over.
- **Settings.** New: **Warmth**, **Mute in Background**, **Stick Dead Zone** and **Trigger Dead Zone**.
- **Settings.** Improved: **Show FPS** also shows the slowest picture of each second, in milliseconds. **FPS Corner** and **FPS Size** place the numbers.
- **Settings.** Changed: **Color Style** is now **Picture Look**, and **Resolution** is **Resolution Scale**.
- **Installer.** New: a new installer. It can take missing movies and music from a disc image inside the folder you choose.
- **Technical.** Changed: the translator, the Windows layer, the settings menu and the installer come from the porting kit's shared code.
- **Technical.** Changed: the project is now under the MIT license. Versions 0.1.0 to 0.1.2 stay under GPL-3.0-or-later.

### The Need for Speed SE

- **Controls.** Improved: far fewer presses of Esc, B and Start are lost when you pause a race or leave the pause menu.

### Need for Speed II SE

- **Graphics.** Fixed: texts of the pause menu and tire smoke were missing with **Cut-out Edges** on **Smooth**.

### Need for Speed: High Stakes

- **Graphics.** Fixed: new players got the lowest graphics details. They now get high details. Low settings from 0.1.x that you never changed are raised once.
- **Graphics.** Fixed: the tint of car windows was missing with **Cut-out Edges** on **Smooth**.
- **Performance.** Improved: the game draws faster at 4x.

### Need for Speed: Porsche Unleashed

- **Graphics.** Fixed: new players got the lowest graphics details. They now get high details. Low settings from 0.1.x that you never changed are raised once.
- **Performance.** Improved: the game draws faster at 4x.

## Install or update

**Update:** download the new installer, open it and choose **Rebuild with 0.2.0** for each game. It does not ask for the disc again. Your saves and settings stay.

**First installation:** follow the [steps in the README](https://github.com/sanyokkua/nfs-classics-pc-recompile#install). You need:

- a Mac with Apple Silicon and macOS 15 or newer
- your own disc image or game folder of the game, in the version shown in the README
- Apple's free Command Line Tools. The installer tells you if they are missing and how to get them

macOS blocks the installer the first time. [How to open it](https://github.com/sanyokkua/nfs-classics-pc-recompile/blob/v0.2.0/docs/troubleshooting.md#macos-blocks-the-installer).

## Download

| File | SHA-256 |
|---|---|
| [nfs-classics-pc-recompile.dmg](https://github.com/sanyokkua/nfs-classics-pc-recompile/releases/download/v0.2.0/nfs-classics-pc-recompile.dmg) | `2fd028d18d631208209565c714d2b7096b2da00fe59f54822123decc9024823f` |

[Known issues](https://github.com/sanyokkua/nfs-classics-pc-recompile#known-issues) · [Player guide](https://github.com/sanyokkua/nfs-classics-pc-recompile/blob/v0.2.0/docs/player-guide.md) · [All changes in the code](https://github.com/sanyokkua/nfs-classics-pc-recompile/compare/v0.1.2...v0.2.0)

No game code or data is included.
