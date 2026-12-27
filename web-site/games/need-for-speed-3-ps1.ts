// SPDX-License-Identifier: MIT
import type { GameEntry } from '../src/data/types.ts';

export default {
  game: {
    port: 'nfs-classics-ps1',
    series: 'Need for Speed',
    title: 'Need for Speed III: Hot Pursuit',
    short: 'III: Hot Pursuit',
    year: 1998,
    platform: 'PlayStation',
    genre: 'Racing',
    status: 'Partly tested',
    text: 'The game that made police chases the main event, in its PlayStation version.',
    state: 'Races were played. Tournaments to the end and split screen are not tested.',
    needs: 'Your own disc image, USA PlayStation release: the .cue file with its .bin file',
    disk: '1.3 GB free while installing',
    also: ['3', 'ps1', 'psx'],
  },
  info: {
    about: [
      'Hot Pursuit mixes street racing with police chases. You drive high end sports cars through desert canyons, villages and snowy mountains, and most tracks hide at least one shortcut. In Hot Pursuit mode the police try to stop you while you try to win. Police radio and flashing lights keep the pressure on.',
      'There are also single races, tournaments and knockout events for those who prefer clean racing. Two players can share the screen. The PlayStation edition arrived months before the PC one and differs from it: only the PC lets you play as the police.',
    ],
    play: [
      'Outrun police during the race in Hot Pursuit mode',
      'Find hidden shortcuts on most tracks',
      'Single race, tournament and knockout modes',
      'Two players on one split screen',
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
        t: 'Analog steering',
        b: 'You can change the buttons, or pick the NeGcon mode so the stick steers gradually and the triggers are pedals.',
      },
      {
        t: 'Quicker loading',
        b: 'Optional: races load faster, and the logo movies can be skipped.',
      },
    ],
    facts: [
      'The PlayStation version came out about six months before the PC version in the USA.',
      'On PlayStation the Mercedes CLK GTR can be used in Hot Pursuit mode, which the PC version does not allow.',
    ],
    studio: 'EA Canada',
    publisher: 'Electronic Arts',
    released: 'March 1998',
    genre: 'Arcade racing',
    world: 'Closed tracks with shortcuts',
    players: '1-2, split screen (not checked on the Mac yet)',
    original: { res: '320 x 240', fps: 'about 51-64' },
    sources: [
      {
        t: 'Wikipedia: Need for Speed III',
        u: 'https://en.wikipedia.org/wiki/Need_for_Speed_III:_Hot_Pursuit',
      },
      {
        t: 'Giant Bomb: Need for Speed III',
        u: 'https://giantbomb.com/need-for-speed-iii-hot-pursuit/3030-5977/',
      },
    ],
  },
  check: {
    image: {
      file: 'Need for Speed III - Hot Pursuit (USA).bin',
      kind: 'SHA-1',
      value: 'a4c5e5a54f63e04d2a93b170749f9d5261afb879',
      bytes: 528470880,
    },
    programs: [
      { file: 'SLUS_006.20', kind: 'SHA-1', value: 'ef3c954325c7942d72d8e802662c2828e8fcc1ba' },
    ],
  },
} satisfies GameEntry;
