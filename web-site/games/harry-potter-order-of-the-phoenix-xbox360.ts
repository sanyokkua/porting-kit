// SPDX-License-Identifier: MIT
import type { GameEntry } from '../src/data/types.ts';

export default {
  game: {
    port: 'hp5-ootp',
    series: 'Harry Potter',
    title: 'Harry Potter and the Order of the Phoenix',
    short: 'Order of the Phoenix',
    year: 2007,
    platform: 'Xbox 360',
    genre: 'Adventure',
    status: 'Partly tested',
    text: 'A complete Hogwarts to walk through, and spells cast with the right stick.',
    state:
      'Played up to the Gryffindor common room in Hogwarts, about 6 % of the game. The story after that has not been tested.',
    needs: 'Your own disc image, USA Xbox 360 release, or a folder copied from that disc',
    disk: '7 GB free while installing',
    also: ['5', 'ootp'],
  },
  info: {
    about: [
      'A third-person adventure where much of Hogwarts is open to walk around. The team built the castle to look like the one in the films, and the Marauder’s Map helps you find your way without icons filling the screen. You cast spells by moving the right stick like a wand.',
      'Between story missions you can help around the school, earn Discovery points by trying spells on objects, and play wizard chess, Exploding Snap and Gobstones. There are duels too. You mostly play Harry, with duels near the end as two other well-known wizards.',
    ],
    story:
      'Back at a Hogwarts ruled by a strict new teacher, Harry secretly trains other students to defend themselves.',
    play: [
      'Wave your wand with the right stick',
      'Find your way with the Marauder’s Map',
      'Earn Discovery points by exploring with spells',
      'Play wizard chess, Exploding Snap and Gobstones',
    ],
    adds: [
      {
        t: 'Up to 5x detail',
        b: 'Draws at up to five times the original resolution, 3x by default; the 5x step is not tested.',
      },
      {
        t: '60 fps option',
        b: 'Levels and menus can run at 60 instead of 30; at the highest resolutions it is not even in Hogwarts.',
      },
      {
        t: 'Cleaner picture',
        b: 'Choose smoother edges and sharper floors and walls seen at a slant.',
      },
      {
        t: 'Color settings',
        b: 'Picture looks plus brightness, contrast, gamma, saturation, warmth and sharpening.',
      },
      {
        t: 'Menu and controls',
        b: 'F1, or Back and Start, opens settings in the game. Play with a controller or the keyboard and set your own keys.',
      },
      {
        t: 'Guided installer',
        b: 'An installer app builds the game from your own disc, and can later rebuild or remove it.',
      },
    ],
    facts: [
      'The designers visited the film sets to build the game’s Hogwarts.',
      'Many actors from the films lend their voices, and Rupert Grint, Evanna Lynch and Katie Leung visited the studio so their faces could be put in the game.',
    ],
    studio: 'EA UK',
    publisher: 'Electronic Arts',
    released: 'June 2007',
    genre: 'Action adventure',
    world: 'Open castle',
    players: '1',
    original: { res: '1280 x 720', fps: '30' },
    sources: [
      {
        t: 'Wikipedia: Order of the Phoenix (game)',
        u: 'https://en.wikipedia.org/wiki/Harry_Potter_and_the_Order_of_the_Phoenix_(video_game)',
      },
      {
        t: 'Worthplaying Xbox 360 review',
        u: 'https://worthplaying.com/article/2007/8/27/reviews/44581-xbox-360-review-harry-potter-and-the-order-of-the-phoenix/',
      },
      {
        t: 'Almar’s Guides controls',
        u: 'https://almarsguides.com/retro/walkthroughs/xbox360/games/harry-potter-and-the-order-of-the-phoenix/misc/controls/',
      },
    ],
  },
  check: {
    image: {
      file: 'Harry Potter and the Order of the Phoenix (USA).iso',
      kind: 'SHA-1',
      value: '133eb567b49020b4670c7fbb9be56f44d87b77ad',
      bytes: 7835492352,
    },
    programs: [
      {
        file: 'default.xex',
        kind: 'SHA-256',
        value: '9c59b114c4a7603050e0c7ae5d2a70965245ca8f50bb3814e330216f4fb88b00',
      },
    ],
  },
} satisfies GameEntry;
