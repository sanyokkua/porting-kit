// SPDX-License-Identifier: MIT
import type { GameEntry } from '../src/data/types.ts';

export default {
  game: {
    port: 'hp1',
    series: 'Harry Potter',
    title: 'Harry Potter and the Sorcerer’s Stone',
    short: 'Sorcerer’s Stone',
    year: 2003,
    platform: 'Xbox',
    genre: 'Adventure',
    status: 'Partly tested',
    text: 'The first year at Hogwarts: lessons, secret passages, the grounds and the lake seen from a broom.',
    state:
      'Played from the start up to the flying lesson. Quidditch and the later chapters are not tested.',
    needs: 'Your own disc image, USA Xbox release, or a folder copied from that disc',
    disk: '2.2 GB free while installing',
    also: ['philosophers', '1'],
  },
  info: {
    about: [
      'This is a third-person adventure where you play Harry in his first year at Hogwarts. You walk around the school and its grounds, learn spells, and solve puzzles that open the way forward. Along the way you meet characters from the story, look for secret rooms and collect rewards.',
      'This version was made by Warthog for the newer consoles of 2003. It is a different game from the 2001 PlayStation and PC releases with the same name, and it follows the film more closely. There are lessons, flying, Quidditch and a few fights with magical creatures.',
    ],
    story:
      'Harry learns he is a wizard, starts at Hogwarts, makes friends and discovers that something valuable is hidden inside the school.',
    play: [
      'Learn spells and use them to solve puzzles',
      'Search Hogwarts for secret rooms and prizes',
      'Fly a broom and play Quidditch as Seeker',
      'Help Hagrid and face magical creatures',
    ],
    adds: [
      {
        t: 'Sharper picture',
        b: 'Draws the game at up to eight times the Xbox’s detail; the starting step stops at three times.',
      },
      {
        t: 'Wide screen',
        b: 'Starts in your screen’s shape, up to 16:9, and shows more at the sides, while menus and movies stay 4:3.',
      },
      {
        t: 'Smoother image',
        b: 'Anti-aliasing and sharper textures on floors and walls are on from the start.',
      },
      {
        t: 'Light and colour',
        b: 'Optional brighter or warmer looks, colour strength, sharpening, a soft glow and experimental HDR.',
      },
      {
        t: 'Skip the waiting',
        b: 'Optional switches skip logo movies, cutscenes and the extra pause on save messages.',
      },
      {
        t: 'Controller or keyboard',
        b: 'Play with a controller with rumble or with keys you can change, with a settings menu over the game.',
      },
    ],
    facts: [
      'In the US the game is called Sorcerer’s Stone, while elsewhere it is Philosopher’s Stone.',
      'It arrived in 2003, a year after the Chamber of Secrets game, even though it tells the story that comes first.',
      'It was nominated for a Golden Joystick Award for film adaptation of the year.',
    ],
    studio: 'Warthog Games',
    publisher: 'Electronic Arts',
    released: 'December 2003',
    genre: 'Action adventure',
    world: 'Hogwarts and grounds, mission by mission',
    players: '1',
    original: { res: '640 x 480', fps: '60' },
    sources: [
      {
        t: 'Wikipedia: Philosopher’s Stone (2003 game)',
        u: 'https://en.wikipedia.org/wiki/Harry_Potter_and_the_Philosopher%27s_Stone_(2003_video_game)',
      },
      {
        t: 'Common Sense Media',
        u: 'https://www.commonsensemedia.org/game-reviews/harry-potter-and-the-sorcerers-stone',
      },
    ],
  },
  check: {
    image: {
      file: "Harry Potter and the Sorcerer's Stone (USA) (En,Es).iso",
      kind: 'SHA-1',
      value: '52caaac149d254a4dca5d0258365b05922a1234f',
      bytes: 1940783104,
    },
    programs: [
      { file: 'default.xbe', kind: 'SHA-1', value: 'f6cb092f31d93a36ec4bb984b88edc8a18432a66' },
    ],
  },
} satisfies GameEntry;
