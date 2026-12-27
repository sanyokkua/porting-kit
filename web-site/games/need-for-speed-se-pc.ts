// SPDX-License-Identifier: MIT
import type { GameEntry } from '../src/data/types.ts';

export default {
  game: {
    port: 'nfs-classics-pc',
    series: 'Need for Speed',
    title: 'The Need for Speed SE',
    short: 'The Need for Speed SE',
    year: 1996,
    platform: 'PC',
    genre: 'Racing',
    status: 'Partly tested',
    text: 'The Special Edition for PC, with a proper dashboard for the cockpit view and a map on the console.',
    state:
      'Races were played and saved. Tournaments to the end and two players are not tested. The game stopped responding once; the cause is not known.',
    needs:
      'Your own disc image, PC CD-ROM release of the Special Edition, or a game folder with its Windows program NFS_WIN.EXE',
    disk: '1.5 GB free while installing',
    also: [],
  },
  info: {
    about: [
      'This is the first Need for Speed, in the fuller edition made for Windows PCs. You drive famous sports cars of the mid 1990s against a computer rival or a whole field, on roads with ordinary traffic. Police give chase, and getting caught too often ends your run.',
      'It tries to feel like real driving. You can sit behind the wheel with a working dashboard, and each car has its own handling and sound. Some races run from one place to another in stages, others are laps. Winning the tournament opens hidden extras.',
    ],
    play: [
      'Eight licensed sports cars, including Ferrari, Lamborghini and Porsche',
      'Police chases with tickets and arrests',
      'Traffic to dodge on open stretches of road',
      'Special Edition adds the Transtropolis and Burnt Sienna tracks',
      'Win every tournament race to unlock the Lost Vegas track',
    ],
    adds: [
      {
        t: 'Sharper 3D',
        b: 'The road and cars in a race can be drawn at up to four times the resolution; dashboard and texts stay as they were.',
      },
      {
        t: 'Widescreen races',
        b: 'Races can fill a 16:9 or 16:10 screen and show more at the sides; 4:3 is the default.',
      },
      {
        t: 'See further',
        b: 'An optional Long view distance draws the track and scenery about 1.6 times as far.',
      },
      {
        t: '60 or 120 fps',
        b: 'An experimental setting makes racing look smoother; it is off by default and can be uneven.',
      },
      {
        t: 'Picture effects',
        b: 'Optional bloom, sharpening, color looks and a CRT screen look, all off until you choose them.',
      },
      {
        t: 'Controller ready',
        b: 'A gamepad works from the first run, and its buttons and the keys can be changed.',
      },
    ],
    facts: [
      'The game was made together with the car magazine Road & Track, which helped the cars behave and sound like the real ones.',
      'It began on the 3DO, a console few people remember, before coming to PC and PlayStation.',
    ],
    studio: 'EA Seattle, EA Canada and Pioneer Productions',
    publisher: 'Electronic Arts',
    released: 'December 1996',
    genre: 'Racing',
    world: 'Point-to-point roads and closed tracks',
    players: '1; up to 8 over a network in the original (network play not supported in this port)',
    original: { res: '640 x 480', fps: 'about 33' },
    sources: [
      { t: 'Wikipedia: The Need for Speed', u: 'https://en.wikipedia.org/wiki/The_Need_for_Speed' },
      { t: 'MobyGames: The Need for Speed SE', u: 'https://www.mobygames.com/game/654' },
    ],
  },
  check: {
    image: {
      file: 'Need for Speed, The - Special Edition (1996)(Electronic Arts).iso',
      kind: 'SHA-1',
      value: 'bf471b5809d1e14eb1fba2bd2587afb68d298ef1',
      bytes: 541816832,
    },
    programs: [
      { file: 'NFS_WIN.EXE', kind: 'SHA-1', value: '1f35bdd742c12a9ce725e98f6a82217f76ed017e' },
    ],
  },
} satisfies GameEntry;
