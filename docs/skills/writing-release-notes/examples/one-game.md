This update adds settings for the picture and the sound. It also fixes a stop on a black screen during movies. The game plays as in 0.2.5.

## Changes

### Game

- Fixed: the game could stop on a black screen in a movie.

### Settings

- New: **Sharpening**, **Saturation**, **Warmth** and **Mute**. The picture and the sound stay as they were until you change them.
- New: **HDR**, for screens that can show it. It is experimental and off.
- Changed: some settings have new names. **Picture** is now **Aspect Ratio**, **Effects** is **Bloom**, **60 fps** is **Frame Rate**. What you chose stays.

### Installer

- Fixed: if the new app cannot be copied completely, for example because the disk is full, the old app comes back.

### Technical

- Changed: parts of the engine are written again, and the port uses the newest shared code of the porting kit.
- Changed: the project is now under the MIT license, except xemu's sound chip files (LGPL-2.1-or-later).

## Install or update

**Update:** download the new installer, open it and choose **Rebuild with 0.2.6**. It does not ask for the disc again. Your saves and settings stay.

**First installation:** follow the [steps in the README](https://github.com/sanyokkua/nfsu-xbox-port#install). You need:

- a Mac with Apple Silicon and macOS 15 or newer
- your own disc image (ISO) of the **USA** Xbox version, or a folder copied from that disc. Other versions do not work
- 2.5 GB of free disk space
- Apple's free Command Line Tools. The installer tells you if they are missing and how to get them

macOS blocks the installer the first time. [How to open it](https://github.com/sanyokkua/nfsu-xbox-port/blob/v0.2.6/docs/troubleshooting.md#macos-blocks-the-installer).

**Good to know:**

- The first start after the update prepares the graphics again and can take a little longer.

## Download

| File | SHA-256 |
|---|---|
| [NFS-Underground.dmg](https://github.com/sanyokkua/nfsu-xbox-port/releases/download/v0.2.6/NFS-Underground.dmg) | `bc15d7465d6f59049238002f6aee49ed99ba4496af1c542fd93f7966f7287111` |

[Known issues](https://github.com/sanyokkua/nfsu-xbox-port#known-issues) · [Player guide](https://github.com/sanyokkua/nfsu-xbox-port/blob/v0.2.6/docs/player-guide.md) · [All changes in the code](https://github.com/sanyokkua/nfsu-xbox-port/compare/v0.2.5...v0.2.6)

No game code or data is included.
