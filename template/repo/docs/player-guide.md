# Player guide

How to use the port after it is installed. Installing: [README](../README.md#install). Something does not work:
[Troubleshooting](troubleshooting.md).

## Controls

A controller works as on the @PLATFORM_NAME@. Connect it before or while you play.

| Controller (Xbox / PlayStation) | In the game |
|---|---|
| TODO(port): one row per button | |

The keyboard works when no controller is connected. You can change this under **Controls** in the settings menu.

| Key | In the game |
|---|---|
| TODO(port): one row per key | |

## Settings menu

| | Controller | Keyboard and mouse |
|---|---|---|
| Open and close | **Back + Start** (Share + Options) | **F1** (**fn+F1** on a MacBook) or **Cmd+,** |
| Choose a section | up / down, then **A** | arrows, then Return, or the mouse |
| Choose a setting | up / down | arrows, or the mouse |
| Change it | left / right | arrows, or click the arrows |
| Go back | **B** | Esc |
| Jump to the sections | **LB** (L1) | Q |
| Jump to **Exit Game** and **Close Menu** | **RB** (R1) | E |

The game gets no input while the menu is open. TODO(port): does the game pause?

The choices rise from left to right; **Off** or the original stands first. Defaults are in **bold**.

| Section | Setting | Choices | What it does |
|---|---|---|---|
| Graphics | TODO(port): one row per setting, equal to the options table | | |

## Picture and speed

**Resolution Scale** draws the game with more detail than the original. Above the best step for your display you gain little,
and a slower Mac can lose speed.

| Scale | Picture size | Good for |
|---|---|---|
| 1x (original) | TODO(port) | |

TODO(port): measured speed, with the Mac it was measured on.

## Saving and quitting

TODO(port): how and where the game saves. To quit, choose **Exit Game** in the settings menu, press **Cmd+Q** or close the
window. Progress after your last save is lost.

## Files and folders

The installer accepts TODO(port): the file types and a folder of unpacked game files, equal to `accepts` in `installer/installer.json`. Before
installing you can change where the app, the game files, the saves and the logs go. **Stop** during the installation removes what was written.

Everything is in `~/Library/Application Support/@GAME_TITLE@/`, unless you chose other places in the installer. In Finder: <!-- one game -->
Each game has its own folder in `~/Library/Application Support/`, with the name of the game, unless you chose other places in the installer. In Finder: <!-- several games -->
**Go > Go to Folder**. The settings menu opens the game files, saves and logs too (**Other**).

| Folder | What is inside |
|---|---|
| `saves/` | your saves. Copy this folder to back them up. TODO(port): correct when the game saves elsewhere |
| `player/` | `settings.ini`, the choices of the settings menu |
| `game/` | the files from your disc |
| `logs/` | logs of the game and the installer |
| `cache/` | prepared graphics; made again when missing |
| `install.json`, `paths.ini` | where everything was installed. **Rebuild** and **Remove** need them: do not delete them |

## Update and remove

**Update:** download the new installer, open it and choose **Rebuild**. It does not ask for the disc again. Saves and settings
stay. An installer of the same version shows **Reinstall** instead.

**Remove:** open the installer and choose **Remove**. Your saves and settings stay unless you tick **Also delete my saves and settings**.

After installing you can delete the `.dmg` file and the installer. Keep your disc image: a new installation needs it. Download the installer again to update or remove the
game.
