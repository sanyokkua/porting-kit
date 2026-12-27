# Screenshots

One folder per game, named like its file in `games/`. Put the pictures here, run `npm run images`, then look at the site. No code
to change.

```
screenshots/
  need-for-speed-underground-xbox/
    logo.png
    01-gameplay-race-city.webp
    02-settings-graphics.webp
    captions.json
  _shared/
    installer-1-drop.webp
    ...
```

`captions.json` has one sentence for each numbered picture:

```json
{
  "01-gameplay-race-city.webp": "A night race in Olympic City",
  "02-settings-graphics.webp": "The settings menu over the game"
}
```

## Replace a picture

Run the commands in `web-site/`, the first time after `npm install`.

1. Put the new picture into the game's folder. If it has another name or ending (`.webp` instead of `.png`), delete the old file.
2. If the name or ending changed, change it in `captions.json` too. Check that the sentence still fits the picture.
3. Run `npm run images`. It lists everything that is wrong, or makes the new sizes.
4. Run `npm run dev` and look at the game's page and its card.

## Rules

`npm run images` checks the rules, except the last two rows. If something is wrong, it names the file and the rule and stops.

| What           | Rule                                                                                                                                                                                               |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Main picture   | `logo.png`, `logo.jpg` or `logo.webp`: the game's logo or title screen. It needs no caption. Without it, the first picture is used with the title written over it                                  |
| Other pictures | `NN-kind-short-name.png`, `.jpg` or `.webp`, lower case, for example `03-menu-garage.png`. Shown by kind (gameplay, menu, settings, installer), then by number; each number only once              |
| Kind           | `gameplay`, `menu`, `settings` or `installer`                                                                                                                                                      |
| Captions       | One sentence per numbered picture. Screen readers read it too, so say what is in the picture. Refused: a leftover TODO, HTML, local paths, and words about getting around the protection of a disc |
| Shape          | Landscape (wider than high), except the `mac-` pictures in `_shared`                                                                                                                               |
| Width          | At most 3840 px. Under 1280 px there is a warning, no error                                                                                                                                        |
| File size      | At most 3 MB                                                                                                                                                                                       |
| Every game     | Has a folder with a logo or at least one numbered picture                                                                                                                                          |
| Personal data  | None: no user names in paths, no notifications, no other windows                                                                                                                                   |
| Origin         | From the game itself or from our port, for the `mac-` pictures from macOS. No art from the web                                                                                                     |

## A good logo picture

- Start the port and take the title screen or the main menu, as soon as the logo is complete and nothing covers it.
- Set a high Resolution Scale and turn the FPS counter off.
- Take the game's picture only: no window frame, no black borders.
- If the logo is only in a movie of the game, take the frame where it is sharpest.
- If the original is small, enlarge it in whole steps (2x, 3x) without smoothing.

State on 2026-12-27: every game has a logo. They come from the ports' `docs/screenshots/`, except Need for Speed: Undercover and
Carbon: those are title screens of the released versions, cut to 16:10, because the ports' pictures are too dark or too low
for a card. Weak: Harry Potter and the Goblet of Fire (860 px wide).

## The folder `_shared`

Pictures of the help pages. The names are fixed; to change a picture, replace the file. No captions here: the texts are in
`src/data/help.ts`. Cut the `mac-` windows at their edge, without shadow and with transparent corners.

| Name                          | Shows                                                                                                                                          |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `installer-1-drop`            | the installer's first window                                                                                                                   |
| `installer-2-found`           | what the installer found on the disc image                                                                                                     |
| `installer-3-build`           | the installer at work                                                                                                                          |
| `installer-remove`            | the installer of an installed game, with Remove                                                                                                |
| `mac-1-privacy-security`      | macOS, Privacy & Security: the part with the first Open Anyway                                                                                 |
| `mac-1-privacy-security-full` | the whole window of it, for the picture viewer                                                                                                 |
| `mac-2-open-anyway`           | macOS, the dialog with the second Open Anyway                                                                                                  |
| `mac-3-touch-id`              | macOS, the dialog for Touch ID or the password                                                                                                 |
| `settings-1-graphics`         | the settings menu, Graphics                                                                                                                    |
| `settings-2-controls`         | the settings menu, Controls                                                                                                                    |
| `settings-3-resolution`       | the settings menu, Resolution Scale                                                                                                            |
| `settings-4-tweaks`           | the settings menu, Tweaks                                                                                                                      |
| `social`                      | the preview of the home page in chats and social networks, exactly 1200 x 630 px. Optional: until it exists, the logo of Underground 2 is used |
