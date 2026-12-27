// SPDX-License-Identifier: MIT
import type { Text } from './types.ts';

interface Term {
  t: string;
  b: Text;
}

/** A picture from screenshots/_shared/, by its name. */
interface SharedPicture {
  name: string;
  alt: string;
}

export interface InstallStep extends Term {
  /** What to do when it does not go as usual, a paragraph of its own. */
  special?: Text;
  /** They follow each other in the viewer. `full` is the whole picture when this is a part of it. */
  pictures?: (SharedPicture & { caption?: string; full?: string })[];
}

/** The section's address is /install/#id; menu is its short name in the page's menu. */
export type HelpSection = {
  id: string;
  menu?: string;
  title: string;
  lead?: string;
  note?: string;
} & (
  | { kind: 'install'; needs: Term[]; steps: InstallStep[] }
  | { kind: 'terms' | 'questions'; terms: Term[] }
  | {
      kind: 'settings';
      open: { keys: Text; where: string }[];
      pictures: (SharedPicture & Term)[];
      table: { head: string[]; rows: string[][] };
    }
  | { kind: 'remove'; steps: Text[]; picture: SharedPicture }
  | { kind: 'discs' | 'checksums'; head: string[] }
);

export const HELP_INTRO: Term = {
  t: 'Install, set up and remove',
  b: 'All our games use the same installer and the same kind of settings menu.',
};

export const HELP: HelpSection[] = [
  {
    id: 'install',
    kind: 'install',
    menu: 'Install',
    title: 'Install',
    needs: [
      { t: 'Mac', b: 'Apple Silicon, M1 or newer' },
      { t: 'System', b: 'macOS 15 Sequoia or newer' },
      { t: 'Tools', b: 'Apple’s Command Line Tools, free, about 1 GB' },
      {
        t: 'Game',
        b: [
          'Your own copy, for most games a disc image. ',
          { a: 'Which disc do you need?', hash: '#which-disc' },
        ],
      },
    ],
    steps: [
      {
        t: 'Download the installer',
        b: [
          'Pick a game and press ',
          { b: 'Download' },
          '. You get one small file that ends in ',
          { c: '.dmg' },
          '. Open it with a double click. A window shows the installer and three short documents: open the installer there. You don’t need to copy it to Applications.',
        ],
      },
      {
        t: 'Let macOS open it',
        b: [
          'macOS stops apps that Apple has not checked, and ours are not. The usual message says that Apple could not verify that the app is free of malware. A later one says that the app may cause harm to your Mac. Both are expected for our installers. Close the first message (don’t move it to the Trash), open ',
          { b: 'System Settings > Privacy & Security' },
          ', scroll down and press ',
          { b: 'Open Anyway' },
          '. A dialog names the installer: press ',
          { b: 'Open Anyway' },
          ' again. Then use Touch ID, or ',
          { b: 'Use Password…' },
          ' with an administrator’s name and password. Do this only for an installer from our GitHub pages.',
        ],
        special:
          'Two other messages are different. If macOS says that the file is damaged, delete it and download it again. If macOS says that the app contains malware, do not open it: stop, and tell us on the game’s GitHub page with the exact message.',
        pictures: [
          {
            name: 'mac-1-privacy-security',
            full: 'mac-1-privacy-security-full',
            caption: '1. Press Open Anyway',
            alt: 'Privacy & Security, the part Security: the installer was blocked, next to it the button Open Anyway',
          },
          {
            name: 'mac-2-open-anyway',
            caption: '2. Press Open Anyway again',
            alt: 'A dialog asks if you want to open the installer. The buttons are Open Anyway, in blue, and Done',
          },
          {
            name: 'mac-3-touch-id',
            caption: '3. Touch ID or your Mac password',
            alt: 'A dialog asks for Touch ID. The buttons are Use Password… and Cancel',
          },
        ],
      },
      {
        t: 'Drop your disc image or game folder',
        b: [
          'Drag your own disc image onto the window, or press ',
          { b: 'Choose…' },
          '. PlayStation games are a set of files: choose the .cue. Two PC games need the folder of the installed game: High Stakes with VEG’s Modern Patch, and Porsche Unleashed in version 3.5, with your disc image inside this folder for the movies and music. For these two, the checksum of the game’s program must be the one on its page. ',
          { a: 'Which disc do you need?', hash: '#which-disc' },
          ' If Apple’s Command Line Tools, a free kit for building apps, are missing, the installer tells you how to get them.',
        ],
        pictures: [
          {
            name: 'installer-1-drop',
            alt: 'The installer window with a place to drop a disc image or game folder',
          },
        ],
      },
      {
        t: 'Check what it found',
        b: [
          'The window names the game and its region, and says if this port can use it. Press ',
          { b: 'Continue' },
          '. The next screen shows where the game and your saves go, and how much space is needed. Nothing is written until you press ',
          { b: 'Install' },
          '.',
        ],
        pictures: [
          {
            name: 'installer-2-found',
            alt: 'The installer shows the game it found on the disc image',
          },
        ],
      },
      {
        t: 'Press Install and wait',
        b: 'The installer copies the game’s files and builds the app on your Mac, once. On an M1 Pro this takes from half a minute to 12 minutes, depending on the game; a busy Mac takes longer. If you stop a first installation, everything it wrote is removed. If you stop an update, your installed game stays as it was.',
        pictures: [
          {
            name: 'installer-3-build',
            alt: 'The installer building the game, with a progress bar',
          },
        ],
      },
      {
        t: 'Play',
        b: [
          'The game is now a normal app in Applications. You can delete the downloaded installer. Keep the disc image: a new installation needs it. To update later, download the newest installer, open it and press ',
          { b: 'Rebuild' },
          '. It does not ask for the disc again, and your saves and settings stay.',
        ],
      },
    ],
  },
  {
    id: 'disc-images',
    kind: 'terms',
    menu: 'Disc images',
    title: 'What is a disc image?',
    lead: 'A copy of a game disc: one file, or a set of files that belong together. The installer reads the copy, not the disc itself.',
    terms: [
      {
        t: 'Xbox, Xbox 360, PlayStation 2',
        b: 'One file that ends in .iso. For Xbox and Xbox 360 a folder copied from the disc works too',
      },
      {
        t: 'PlayStation',
        b: 'A .cue file with its .bin files: the .bin files hold the disc, the small .cue file lists them. Keep them together and choose the .cue',
      },
      {
        t: 'PC',
        b: 'An .iso or .cue file, or the folder of an installed game. High Stakes needs the folder of the installed game with VEG’s Modern Patch, not an image. Porsche Unleashed needs the folder of the installed game, version 3.5; put your disc image into this folder for the movies and music. The checksum on the game’s page says which copy',
      },
    ],
    note: 'You make it from your own disc. For this you need a disc drive; for a Mac, an external one. An ordinary computer drive for CDs and DVDs reads PC, PlayStation and PlayStation 2 discs. It usually cannot read Xbox and Xbox 360 game discs: that takes special equipment. We cannot help with copying discs. We don’t offer game files or link to them.',
  },
  {
    id: 'settings',
    kind: 'settings',
    menu: 'Settings menu',
    title: 'Open the settings menu while you play',
    open: [
      {
        keys: [{ k: 'Back' }, ' + ', { k: 'Start' }],
        where:
          'on an Xbox controller (also called View and Menu). PlayStation controller: Share + Options',
      },
      { keys: [{ k: 'F1' }], where: 'on a keyboard. MacBook: fn + F1' },
    ],
    note: 'Some games keep running while the menu is open, so pause first. The pictures show NFS Underground. Other games have the same kind of menu with their own settings.',
    pictures: [
      {
        t: 'Graphics',
        b: 'Full screen, sharper resolution (up to 8x the original, depending on the game), picture shape, anti-aliasing and the FPS counter.',
        name: 'settings-1-graphics',
        alt: 'Graphics in the settings menu of NFS Underground',
      },
      {
        t: 'Controls',
        b: 'See what every button does, change the keys and test your controller.',
        name: 'settings-2-controls',
        alt: 'Controls in the settings menu of NFS Underground',
      },
      {
        t: 'Resolution',
        b: 'Each step shows its real size. Xbox games pick one that suits your display until you choose; other games start at a fixed step, and you can raise it.',
        name: 'settings-3-resolution',
        alt: 'Resolution in the settings menu of NFS Underground',
      },
      {
        t: 'Tweaks',
        b: 'Optional changes such as 60 fps. They are off until you turn them on. In some games 60 fps is under Graphics.',
        name: 'settings-4-tweaks',
        alt: 'Tweaks in the settings menu of NFS Underground',
      },
    ],
    table: {
      head: ['What', 'Controller', 'Keyboard'],
      rows: [
        ['Open or close the menu', 'Back + Start', 'F1 or ⌘ ,'],
        [
          'Choose a section',
          'D-pad (the cross-shaped button) up / down, then A (PlayStation: cross)',
          '↑ ↓, then Return, or the mouse',
        ],
        ['Choose a setting', 'D-pad up / down', '↑ ↓ or the mouse'],
        ['Change it', 'D-pad left / right', '← → or click the arrows'],
        ['Go back', 'B (PlayStation: circle)', 'Esc'],
        [
          'Jump to the sections',
          'LB, the upper left button on the front edge (PlayStation: L1)',
          'Q',
        ],
        [
          'Jump to Exit Game and Close Menu',
          'RB, the upper right button on the front edge (PlayStation: R1)',
          'E',
        ],
      ],
    },
  },
  {
    id: 'remove',
    kind: 'remove',
    menu: 'Remove',
    title: 'Remove a game',
    steps: [
      'Open the game’s installer again. Download it again if you deleted it.',
      ['Press ', { b: 'Remove…' }, ', then ', { b: 'Remove' }, '.'],
      'Your saves and settings stay, unless you tick the box to delete them too.',
    ],
    note: 'If you had version 0.1 of a Harry Potter game for Xbox 360: the new installer asks for your disc image once more. Remove leaves the old folder with the disc’s files; the game’s player guide on GitHub says how to delete it.',
    picture: {
      name: 'installer-remove',
      alt: 'The installer of an installed game, with the buttons Reinstall, Show info and Remove',
    },
  },
  {
    id: 'questions',
    kind: 'questions',
    menu: 'Questions',
    title: 'Questions',
    terms: [
      {
        t: 'Is this an emulator?',
        b: 'No. The game’s own program is translated into code for your Mac and built there as a normal app.',
      },
      {
        t: 'Where do I get the games?',
        b: 'From your own disc. We don’t offer, host or link to game files.',
      },
      { t: 'Does it work on Intel Macs?', b: 'No. You need a Mac with Apple Silicon.' },
      {
        t: 'Is there support?',
        b: 'These are experiments, worked on when time allows. Report a problem on the game’s GitHub page.',
      },
      {
        t: 'Will it change my game’s speed?',
        b: 'No. Games run at their original speed. Options such as 60 fps are extra, and where they can affect the game the menu says so.',
      },
      {
        t: 'Can I use it on my iPhone or iPad?',
        b: 'No, the games are Mac apps. You can read this page on a phone and open it on your Mac later.',
      },
    ],
  },
  {
    id: 'which-disc',
    kind: 'discs',
    menu: 'Which disc?',
    title: 'Which disc do you need?',
    lead: 'The installer accepts only these editions.',
    head: ['Game', 'Edition', 'Disk space'],
  },
  {
    id: 'checksums',
    kind: 'checksums',
    title: 'For experts: checksums of all games',
    lead: 'A checksum is a fingerprint of a file. Each game page shows how to compare it.',
    head: ['Game', 'File', 'Checksum'],
  },
];
