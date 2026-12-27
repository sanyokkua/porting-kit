// SPDX-License-Identifier: MIT
import type { GameEntry } from '../src/data/types.ts';

export default {
  game: {
    port: 'nfs-classics-ps1',
    series: 'Need for Speed',
    title: 'Need for Speed: High Stakes',
    short: 'High Stakes',
    year: 1999,
    platform: 'PlayStation',
    genre: 'Racing',
    status: 'Partly tested',
    text: 'Races with something to lose: damage costs money, and the car you bet can go to the winner.',
    state: 'Races were played. Tournaments to the end and split screen are not tested.',
    needs: 'Your own disc image, USA PlayStation release: the .cue file with its .bin file',
    disk: '1.7 GB free while installing',
    also: ['4', 'road challenge', 'ps1', 'psx'],
  },
  info: {
    about: [
      'High Stakes adds consequences to racing. Crashes now damage your car, changing its look and the way it drives, and fixing it costs money. You pick from affordable sports cars up to supercars and race through North American and European locations.',
      'The PlayStation version has its own set of challenges, split into required tournaments and optional special events. Police modes include Getaway, where you must shake off the police in time, and Time Trap, where you catch speeders as an officer. The High Stakes mode pits two players against each other for their cars.',
    ],
    play: [
      'Damaged cars handle worse until you pay for repairs',
      'High Stakes: two players race and the loser loses a car',
      'Getaway and Time Trap police modes',
      'Special events unlock made up bonus cars, Phantom and Titan',
    ],
    adds: [
      {
        t: 'Much sharper 3D',
        b: 'The picture can be drawn at up to 8 times the console’s resolution; 4x is the default.',
      },
      {
        t: 'Widescreen races',
        b: 'Races can fill a 16:9 or 16:10 screen with a wider view; menus stay 4:3, and 4:3 is the default.',
      },
      {
        t: 'Steadier, smoother picture',
        b: 'Shapes and textures shake less than on the console, and smoother edges and textures are optional.',
      },
      {
        t: '60 or 120 fps',
        b: 'An experimental setting makes racing look smoother; it is off by default and can be uneven.',
      },
      {
        t: 'DualShock and NeGcon',
        b: 'You can change the buttons, or pick an analog controller type so the stick steers gradually.',
      },
      {
        t: 'Quicker loading',
        b: 'Optional: races load faster, and the logo movies can be skipped.',
      },
    ],
    facts: [
      'The team spent a lot of time persuading car makers to let their cars get dented in a game.',
      'In Europe the game was called Road Challenge.',
    ],
    studio: 'EA Canada',
    publisher: 'Electronic Arts',
    released: 'March 1999',
    genre: 'Arcade racing',
    world: 'Closed tracks',
    players: '1-2, split screen (not checked on the Mac yet)',
    original: { res: '320 x 240', fps: 'up to 64' },
    sources: [
      {
        t: 'Wikipedia: Need for Speed: High Stakes',
        u: 'https://en.wikipedia.org/wiki/Need_for_Speed:_High_Stakes',
      },
      { t: 'Need for Speed Wiki: Titan', u: 'https://nfs.fandom.com/wiki/Titan' },
    ],
  },
  check: {
    image: {
      file: 'Need for Speed - High Stakes (USA).bin',
      kind: 'SHA-1',
      value: '72e5fc9254903797a08d56babbef689e30514fb8',
      bytes: 733165440,
    },
    programs: [
      { file: 'NFS4.EXE', kind: 'SHA-1', value: 'a5e2f0c5c4a630dc627509ed541907e9cd97c3a9' },
    ],
  },
} satisfies GameEntry;
