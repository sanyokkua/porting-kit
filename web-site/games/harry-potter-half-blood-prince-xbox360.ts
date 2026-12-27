// SPDX-License-Identifier: MIT
import type { GameEntry } from '../src/data/types.ts';

export default {
  game: {
    port: 'hp6-hbp',
    series: 'Harry Potter',
    title: 'Harry Potter and the Half-Blood Prince',
    short: 'Half-Blood Prince',
    year: 2009,
    platform: 'Xbox 360',
    genre: 'Adventure',
    status: 'Partly tested',
    text: 'Quidditch, duels and potions, with the whole castle open again in the sixth year.',
    state:
      'Played from the start into Hogwarts, with Quidditch practice, a duel and a potion. The later chapters are not tested.',
    needs: 'Your own disc image, USA Xbox 360 release, or a folder copied from that disc',
    disk: '5 GB free while installing',
    also: ['6', 'hbp'],
  },
  info: {
    about: [
      'A third-person adventure in Harry’s sixth year, set around an explorable Hogwarts. The three main activities are making potions, duelling and Quidditch. In potions you pour, stir and add ingredients by following the signs on screen. In duelling clubs around the school you can challenge other students.',
      'Harry is also captain of the Gryffindor Quidditch team, so you fly in tryouts and matches. Between these you can search the castle for 150 hidden crests, using spells to reveal many of them. Ron and Ginny each take over for one level.',
    ],
    story:
      'Harry gets hold of an old potions book full of notes, while Dumbledore prepares him for the struggle ahead.',
    play: [
      'Mix potions by following on-screen moves',
      'Duel students in clubs around the school',
      'Captain the Gryffindor Quidditch team',
      'Hunt for 150 crests around Hogwarts',
    ],
    adds: [
      {
        t: 'Up to 5x detail',
        b: 'Draws at up to five times the original resolution; it starts at the original, and 5x is not tested.',
      },
      {
        t: '60 fps option',
        b: 'Levels and menus can run at 60 instead of the original 30, at the same speed.',
      },
      {
        t: 'Cleaner picture',
        b: 'Sharpening, sharper floors and walls at a slant, and smoother edges from 3x resolution up.',
      },
      {
        t: 'Color settings',
        b: 'Picture looks plus brightness, contrast, gamma, saturation and warmth.',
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
      'The music by James Hannigan was recorded with London’s Philharmonia Orchestra at AIR Studios.',
      'The game was held back so it would come out close to the film in 2009.',
    ],
    studio: 'EA Bright Light',
    publisher: 'Electronic Arts',
    released: 'June 2009',
    genre: 'Action adventure',
    world: 'Explorable castle',
    players: '1; two can duel on one screen, only the first round tested',
    original: { res: '1280 x 720', fps: '30' },
    sources: [
      {
        t: 'Wikipedia: Half-Blood Prince (game)',
        u: 'https://en.wikipedia.org/wiki/Harry_Potter_and_the_Half-Blood_Prince_(video_game)',
      },
      {
        t: 'GamesRadar review',
        u: 'https://www.gamesradar.com/uk/harry-potter-and-the-half-blood-prince-review',
      },
    ],
  },
  check: {
    image: {
      file: 'Harry Potter and the Half-Blood Prince (USA) (En,Fr,Es).iso',
      kind: 'SHA-1',
      value: 'fee91bc77b349fb5da88fd0fa3ecdf2d8e02b353',
      bytes: 7835492352,
    },
    programs: [
      {
        file: 'default.xex',
        kind: 'SHA-256',
        value: '95adcb795a777baf92bf60eacc70ad2a101d5950da75d5b385aad1d776acd11a',
      },
    ],
  },
} satisfies GameEntry;
