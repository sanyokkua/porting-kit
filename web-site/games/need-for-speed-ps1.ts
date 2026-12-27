// SPDX-License-Identifier: MIT
import type { GameEntry } from '../src/data/types.ts';

export default {
  game: {
    port: 'nfs-classics-ps1',
    series: 'Need for Speed',
    title: 'Road & Track Presents: The Need for Speed',
    short: 'The Need for Speed',
    year: 1996,
    platform: 'PlayStation',
    genre: 'Racing',
    status: 'Partly tested',
    text: 'Where the series started: exotic cars, long open roads and the police behind you, as the PlayStation played it.',
    state:
      'Races were played, also at 60 and 120 fps. Tournaments to the end and split screen are not tested. If the car does not move at the start of a race, shift up once with R1 (RB on an Xbox controller).',
    needs: 'Your own disc image, USA PlayStation release: the .cue file with its .bin file',
    disk: '1.5 GB free while installing',
    also: ['ps1', 'psx', '1'],
  },
  info: {
    about: [
      'This is where the series began: a racing game about driving expensive sports cars on real looking roads. You choose one of eight cars and race a computer opponent through cities, coast and mountains, weaving past everyday traffic. Speed too much and the police come after you. It rewards careful driving as much as courage.',
      'The PlayStation edition has the long point to point courses and also adds closed circuits for lap racing. Before driving, you can browse each car with its figures, commentary and video clips, a bit like reading a car magazine.',
    ],
    play: [
      'Eight licensed sports cars with their own handling',
      'Police chases with tickets and arrests',
      'Dodge normal traffic while you race',
      'Point to point stages plus circuits added for this version',
      'Unlock the Lost Vegas track by winning the tournament',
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
        b: 'An experimental setting makes racing look smoother and runs well in this game; it is off by default.',
      },
      {
        t: 'Analog steering',
        b: 'You can change the buttons, or pick the NeGcon mode so the stick steers gradually and the triggers are pedals.',
      },
      {
        t: 'Quicker loading',
        b: 'Races load faster by default, and the logo movies can be skipped.',
      },
    ],
    facts: [
      'The game was made together with the car magazine Road & Track, which helped the cars behave and sound like the real ones.',
      'It first appeared on the 3DO console in 1994 and reached the PlayStation more than a year later.',
      'In Japan it was sold under the name Over Drivin’.',
    ],
    studio: 'EA Canada and Pioneer Productions',
    publisher: 'Electronic Arts',
    released: 'March 1996',
    genre: 'Racing',
    world: 'Point-to-point roads and closed tracks',
    players: '1-2, split screen or two linked consoles (neither checked on the Mac yet)',
    original: { res: '320 x 240', fps: 'about 33' },
    sources: [
      { t: 'Wikipedia: The Need for Speed', u: 'https://en.wikipedia.org/wiki/The_Need_for_Speed' },
      { t: 'PSX Data Center', u: 'https://psxdatacenter.com/games/U/R/SLUS-00204.html' },
    ],
  },
  check: {
    image: {
      file: 'Road & Track Presents - The Need for Speed (USA).bin',
      kind: 'SHA-1',
      value: '514942662aee83d8332c7e2a312aaa7b48690743',
      bytes: 640143840,
    },
    programs: [
      { file: 'SLUS_002.04', kind: 'SHA-1', value: 'd8603521392560b763e03c2d1f77c276d14e3640' },
    ],
  },
} satisfies GameEntry;
