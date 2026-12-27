// SPDX-License-Identifier: MIT
import type { GameEntry } from '../src/data/types.ts';

export default {
  game: {
    port: 'hp7-dh-part1',
    series: 'Harry Potter',
    title: 'Harry Potter and the Deathly Hallows – Part 1',
    short: 'Deathly Hallows 1',
    year: 2010,
    platform: 'Xbox 360',
    genre: 'Adventure',
    status: 'Partly tested',
    text: 'Away from school and on the run: London, Grimmauld Place and the Forest of Dean, wand in hand.',
    state:
      'The first eight minutes of the story were played. Later chapters were only started and seen for a minute each.',
    needs: 'Your own disc image, USA Xbox 360 release, or a folder copied from that disc',
    disk: '7.2 GB free while installing',
    also: ['7'],
  },
  info: {
    about: [
      'This one plays very differently from the school years. It is a third-person action game where you fight with spells the way other games use guns: you duck behind walls, peek out and fire back while the cover slowly breaks. A spell wheel lets you change spells quickly.',
      'Some missions are about sneaking instead, using the Invisibility Cloak, Polyjuice Potion or a powder that makes darkness. As you play, Harry gains experience and his spells get stronger. The action goes far from Hogwarts, through chases in the sky and on the road, London streets and a quiet forest.',
    ],
    story:
      'Harry, Ron and Hermione leave school behind and go on the run, searching for the objects that keep Voldemort alive.',
    play: [
      'Take cover and fire spells at enemies',
      'Sneak past guards under the Invisibility Cloak',
      'Upgrade spells with experience',
      'Survive chases and fights away from school',
    ],
    adds: [
      {
        t: 'Wider screens',
        b: '16:10, 21:9, 32:9 or your screen’s shape show more of the world; films and the main menu stay 16:9.',
      },
      {
        t: 'Up to 5x detail',
        b: 'Draws at up to five times the original resolution, 2x by default; 4x and 5x are not tested in play.',
      },
      {
        t: '60 fps option',
        b: 'Play can run at 60 instead of 30; on an M1 Pro choose 2x resolution, as 3x falls below 60.',
      },
      {
        t: 'Picture settings',
        b: 'Smoother edges, sharpening, ready-made picture looks, brightness, contrast, gamma and color.',
      },
      {
        t: 'Menu and cutscenes',
        b: 'F1, or Back and Start, opens settings and pauses the game. Start or Back skips a cutscene.',
      },
      {
        t: 'Guided installer',
        b: 'An installer app builds the game from your own disc, and can later rebuild or remove it.',
      },
    ],
    facts: [
      'The studio scanned the heads of the main film actors in high detail to build the characters.',
      'The original Xbox 360 release also had extra Kinect missions where you cast spells by moving your arms.',
    ],
    studio: 'EA Bright Light',
    publisher: 'Electronic Arts',
    released: 'November 2010',
    genre: 'Action shooter with spells',
    world: 'Levels',
    players: '1',
    engine: 'A new engine by EA Bright Light',
    original: { res: '1152 x 720', fps: '30' },
    sources: [
      {
        t: 'Wikipedia: Deathly Hallows Part 1 (game)',
        u: 'https://en.wikipedia.org/wiki/Harry_Potter_and_the_Deathly_Hallows_%E2%80%93_Part_1_(video_game)',
      },
      {
        t: 'EA news',
        u: 'https://www.ea.com/news/harry-potter-and-the-deathly-hallows-part-1-videogame-available-worldwide',
      },
    ],
  },
  check: {
    image: {
      file: 'Harry Potter and the Deathly Hallows - Part 1 (USA) (En,Fr,De,Es,It).iso',
      kind: 'SHA-1',
      value: 'b58426bbbf46c59fc3519fb74dbf482303849e30',
      bytes: 7838695424,
    },
    programs: [
      {
        file: 'default.xex',
        kind: 'SHA-256',
        value: '6501874dbfafa238048eb1aaebe1c17d9c5a11f6c9e98fff0f714e64b335471e',
      },
    ],
  },
} satisfies GameEntry;
