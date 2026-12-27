// SPDX-License-Identifier: MIT
import type { GameEntry } from '../src/data/types.ts';

export default {
  game: {
    port: 'hpcos',
    series: 'Harry Potter',
    title: 'Harry Potter and the Chamber of Secrets',
    short: 'Chamber of Secrets',
    year: 2002,
    platform: 'Xbox',
    genre: 'Adventure',
    status: 'Partly tested',
    text: 'The second school year: the Burrow and its gnomes, Diagon Alley, flying lessons and a castle to explore.',
    state:
      'Played from the Burrow up to the first flying lesson. The later chapters are not tested.',
    needs: 'Your own disc image, USA Xbox release, or a folder copied from that disc',
    disk: '2.7 GB free while installing',
    also: ['2'],
  },
  info: {
    about: [
      'A third-person adventure through Harry’s second year. You explore Hogwarts and other places from the story, learn new spells and use them to get past puzzles and creatures. The adventure moves along day by day, with classes, quests and free time in between.',
      'You can climb on a broom and fly above the school, play Quidditch, and hunt for collectible wizard cards. Early on you learn to aim spells at Ron’s house, where garden gnomes make handy practice targets. This Xbox version was made by Eurocom and is not the same game as the PC or original PlayStation versions.',
    ],
    story:
      'A mysterious voice and a series of attacks at Hogwarts send Harry looking for the truth about the hidden Chamber of Secrets.',
    play: [
      'Aim spells to solve puzzles and stun creatures',
      'Fly a broom freely, landing at set spots',
      'Play Quidditch',
      'Collect wizard cards through quests and exploring',
    ],
    adds: [
      {
        t: 'Sharper picture',
        b: 'Draws the game at up to eight times the Xbox’s detail; the starting step stops at seven times.',
      },
      {
        t: 'Wide screen',
        b: 'Starts in your screen’s shape, up to 16:9, and shows more at the sides; the title screen and movies stay 4:3.',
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
        t: 'Skip cutscenes',
        b: 'Optional: press Start or Back to run a cutscene quickly and silently to its end, and skip the logo movies.',
      },
      {
        t: 'Controller or keyboard',
        b: 'Play with a controller with rumble or with keys you can change, with a settings menu over the game.',
      },
    ],
    facts: [
      'The PlayStation 2 game of the same name was made by a different team. There you can land your broom anywhere, but on Xbox only at certain spots.',
      'The GameCube version could connect to the Game Boy Advance game to open a secret room.',
    ],
    studio: 'Eurocom, with EA UK',
    publisher: 'Electronic Arts',
    released: 'November 2002',
    genre: 'Action adventure',
    world: 'Explorable castle and grounds',
    players: '1',
    original: { res: '640 x 480', fps: '60' },
    sources: [
      {
        t: 'Wikipedia: Chamber of Secrets (game)',
        u: 'https://en.wikipedia.org/wiki/Harry_Potter_and_the_Chamber_of_Secrets_(video_game)',
      },
      {
        t: 'ImpulseGamer Xbox review',
        u: 'https://impulsegamer.com/igversion01/xbox/xboxharrypotterandthechamberofsecrets.htm',
      },
      {
        t: 'GameSpot review',
        u: 'https://www.gamespot.com/harry-potter-and-the-chamber-of-secrets/reviews/harry-potter-and-the-chamber-of-secrets-review-2908070/',
      },
    ],
  },
  check: {
    image: {
      file: 'Harry Potter and the Chamber of Secrets (USA).iso',
      kind: 'SHA-1',
      value: '3ab0ba95f24da09b278cf99f4db6c1eb5c0f64b0',
      bytes: 2635202560,
    },
    programs: [
      { file: 'default.xbe', kind: 'SHA-1', value: 'dd881f2c786464046f705bbe21f222e847d970ce' },
    ],
  },
} satisfies GameEntry;
