// SPDX-License-Identifier: MIT
import type { GameEntry } from '../src/data/types.ts';

export default {
  game: {
    port: 'hp3-poa',
    series: 'Harry Potter',
    title: 'Harry Potter and the Prisoner of Azkaban',
    short: 'Prisoner of Azkaban',
    year: 2004,
    platform: 'Xbox',
    genre: 'Adventure',
    status: 'Partly tested',
    text: 'Harry, Ron and Hermione together, each with their own magic, in a darker third year.',
    state:
      'Played from the train into Hogwarts and its first challenge rooms. The later chapters are not tested.',
    needs: 'Your own disc image, USA Xbox release, or a folder copied from that disc',
    disk: '2.3 GB free while installing',
    also: ['3'],
  },
  info: {
    about: [
      'A third-person adventure where, for the first time in these console games, you take turns playing Harry, Ron and Hermione. Each friend is good at different things, so you switch between them to get past puzzles. Harry is the best climber and jumper, Ron finds hidden passages, and Hermione has more spells and fits into small spaces.',
      'You learn new spells, fight magical creatures, explore Hogwarts and ride a Hippogriff through the sky. Side activities include a duelling club and owl racing. The Xbox, PlayStation 2 and GameCube versions are much alike, while the PC game is quite different.',
    ],
    story:
      'An escaped prisoner is on the loose and Dementors guard Hogwarts, while Harry learns more about his family’s past.',
    play: [
      'Switch between Harry, Ron and Hermione',
      'Solve puzzles that need each friend’s skill',
      'Freeze water with Glacius, pull blocks with Carpe Retractum',
      'Ride a Hippogriff, race owls and duel',
    ],
    adds: [
      {
        t: 'Sharper picture',
        b: 'Draws the game at up to eight times the Xbox’s detail; the starting step stops at three times.',
      },
      {
        t: '60 fps',
        b: 'Optional smoother motion, off at first; not fully tested, and movement differs a little from the Xbox.',
      },
      {
        t: 'Wide screen',
        b: 'Optional 16:9 or screen shape shows more at the sides; off at first and not fully tested.',
      },
      {
        t: 'Smoother, richer image',
        b: 'Smoother edges and sharper floors and walls, with optional brighter or warmer colour, sharpening and experimental HDR.',
      },
      {
        t: 'Skip the waiting',
        b: 'Optional switches skip logo movies and speed through cutscenes.',
      },
      {
        t: 'Controller or keyboard',
        b: 'Play with a controller with rumble or with keys you can change, with a settings menu over the game.',
      },
    ],
    facts: [
      'This was the first of these games where you could switch between all three friends.',
      'The PlayStation 2 version included camera mini-games that put the player on screen using Sony’s EyeToy.',
    ],
    studio: 'EA UK',
    publisher: 'Electronic Arts',
    released: 'June 2004',
    genre: 'Action adventure',
    world: 'Explorable Hogwarts with challenge areas',
    players: '1',
    engine: 'EA UK’s own engine (called Tb)',
    original: { res: '640 x 480', fps: '30' },
    sources: [
      {
        t: 'Wikipedia: Prisoner of Azkaban (game)',
        u: 'https://en.wikipedia.org/wiki/Harry_Potter_and_the_Prisoner_of_Azkaban_(video_game)',
      },
      {
        t: 'Common Sense Media',
        u: 'https://www.commonsensemedia.org/game-reviews/harry-potter-and-the-prisoner-of-azkaban-the-console-versions',
      },
    ],
  },
  check: {
    image: {
      file: 'Harry Potter and the Prisoner of Azkaban (USA).iso',
      kind: 'SHA-1',
      value: 'efa8e05cad2c7d18906b71842ef6a5c062b1be01',
      bytes: 2046885888,
    },
    programs: [
      { file: 'default.xbe', kind: 'SHA-1', value: '51b09e01169fda86f2cb7e5ce45ee80a10268918' },
    ],
  },
} satisfies GameEntry;
