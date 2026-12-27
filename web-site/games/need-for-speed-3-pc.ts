// SPDX-License-Identifier: MIT
import type { GameEntry } from '../src/data/types.ts';

export default {
  game: {
    port: 'nfs-classics-pc',
    series: 'Need for Speed',
    title: 'Need for Speed III: Hot Pursuit',
    short: 'III: Hot Pursuit',
    year: 1998,
    platform: 'PC',
    genre: 'Racing',
    status: 'Partly tested',
    text: 'The PC version of Hot Pursuit, with detailed cockpits, a rear-view mirror and road blocks to dodge.',
    state: 'Races were played and saved. Tournaments to the end are not tested.',
    needs:
      'Your own disc image, PC CD-ROM release, or a game folder with VEG’s Modern Patch, made by a fan',
    disk: '1.5 GB free while installing',
    also: ['3'],
  },
  info: {
    about: [
      'Hot Pursuit puts the police back into the series and makes them the star. You race exotic cars through deserts, country villages and snowy mountains, while officers try to stop you with roadblocks and spike strips. Most tracks hide shortcuts. The weather and scenery change the mood from race to race.',
      'On PC you can also swap sides. In the police role you drive a patrol car version of a sports car and try to stop the speeders. If you prefer plain racing, there are single races, tournaments and knockout events. Knowing where the shortcuts are often matters as much as raw speed.',
    ],
    play: [
      'Play as the racer or, on PC, as the police',
      'Spike strips and roadblocks in Hot Pursuit mode',
      'Hidden shortcuts on most tracks',
      'Winning police challenges unlocks more patrol sports cars',
    ],
    adds: [
      {
        t: 'Sharper picture',
        b: 'The game is drawn at three times the original 640 x 480 by default; you can choose one to four times.',
      },
      {
        t: 'Widescreen races',
        b: 'Races fill a 16:9 screen by default and show more at the sides; the cockpit picture is stretched to the width.',
      },
      {
        t: 'Smoother edges',
        b: 'Optional settings keep the road sharp far ahead and calm the edges of cars, trees and fences.',
      },
      {
        t: 'Picture effects',
        b: 'Optional bloom, sharpening, color looks and a CRT screen look, all off until you choose them.',
      },
      {
        t: 'Quicker loading',
        b: 'Races and movies start about a second sooner; this is on by default.',
      },
      {
        t: 'Controller ready',
        b: 'A gamepad works from the first run, and its buttons and the keys can be changed.',
      },
    ],
    facts: [
      'This was the first game in the series that let players drive a police car and chase racers, and only the PC version had it.',
      'It was named PC simulation game of the year at the Interactive Achievement Awards.',
    ],
    studio: 'EA Seattle',
    publisher: 'Electronic Arts',
    released: 'September 1998',
    genre: 'Arcade racing',
    world: 'Closed tracks with shortcuts',
    players:
      '1-2, split screen (not checked on the Mac yet); up to 8 over a network in the original (not supported in this port)',
    original: { res: '640 x 480', fps: '64' },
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
      file: 'Need For Speed III Hot Pursuit.iso',
      kind: 'SHA-1',
      value: '5370bb9e0d671fd97cacd008c6ff5ffdcfd28bac',
      bytes: 484501504,
    },
    programs: [
      { file: 'NFS3.EXE', kind: 'SHA-1', value: '87872783b8d09a27ae5a1b2a7de4f69b7fbb4a39' },
      {
        file: 'nfs3.exe, with VEG’s Modern Patch',
        kind: 'SHA-1',
        value: '93d46b5561d30ff74243facd5a2a608dc7f3e7d9',
      },
    ],
  },
} satisfies GameEntry;
