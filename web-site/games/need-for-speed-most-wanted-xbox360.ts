// SPDX-License-Identifier: MIT
import type { GameEntry } from '../src/data/types.ts';

export default {
  game: {
    port: 'nfs-most-wanted',
    series: 'Need for Speed',
    title: 'Need for Speed: Most Wanted',
    short: 'Most Wanted',
    year: 2005,
    platform: 'Xbox 360',
    genre: 'Racing',
    status: 'Playable',
    text: 'Climb the Blacklist of fifteen rivals in an open city, with the most stubborn police of the series behind you.',
    state:
      'Career, quick races and split screen work, with saves. Not yet played from start to finish, and split screen not with two real controllers.',
    needs: 'Your own disc image, USA Xbox 360 release, or a folder copied from that disc',
    disk: '8.5 GB free while installing',
    also: ['nfsmw'],
  },
  info: {
    about: [
      'A racing game that mixes street races with long police chases. You drive freely around the city of Rockport, entering races and causing enough trouble to get noticed. The more you provoke the police, the harder they come after you, with roadblocks, spike strips and helicopters.',
      'To reach the top you must beat the Blacklist, a ranking of fifteen street racers, one after another. Each win opens new cars, parts and areas. A slow motion ability called Speedbreaker helps you steer through tight gaps when things get crowded.',
    ],
    story:
      'A newcomer loses their car to a rival called Razor after a rigged race, then climbs the Blacklist to get even.',
    play: [
      'Police chases grow fiercer as your heat level rises.',
      'Beat 15 Blacklist rivals one by one.',
      'Hide in safe spots to cool a chase down.',
      'Speedbreaker slows time for precise steering.',
      'Story scenes filmed with real actors.',
    ],
    adds: [
      {
        t: '60 frames a second',
        b: 'Optional smoother motion at the same race speed; a few displays run faster. The original 30 is the default.',
      },
      {
        t: 'Higher resolution',
        b: 'Draws the game at up to 5 times the console’s size, with optional smoother edges and sharper roads.',
      },
      {
        t: 'Fills your screen',
        b: 'Wide and ultrawide screens show more of the city without stretching.',
      },
      {
        t: 'Colour and effects',
        b: 'Adjust brightness, colour and ready-made looks, set how strong the glow is and turn motion blur off.',
      },
      {
        t: 'Farther detail',
        b: 'Full quality models can be kept visible up to 3 times farther ahead.',
      },
      {
        t: 'Controllers and keys',
        b: 'Controllers with vibration or a keyboard with your own keys.',
      },
    ],
    facts: [
      'It sold over 18 million copies worldwide, the most of any Need for Speed game.',
      'The story scenes are filmed with real actors, with computer graphics added to the cars and backgrounds.',
      'It was on sale as one of the early games for the Xbox 360 when that console arrived in late 2005.',
    ],
    studio: 'EA Canada and EA Black Box',
    publisher: 'Electronic Arts',
    released: 'November 2005',
    genre: 'Open-city street racing with police chases',
    world: 'Open city',
    players: '1-2, split screen; online for up to 4 has closed',
    original: { res: '1280 x 720', fps: '30' },
    sources: [
      {
        t: 'Wikipedia',
        u: 'https://en.wikipedia.org/wiki/Need_for_Speed:_Most_Wanted_(2005_video_game)',
      },
      { t: 'MobyGames', u: 'https://mobygames.com/game/20125' },
    ],
  },
  check: {
    image: {
      file: 'Need for Speed - Most Wanted (USA).iso',
      kind: 'SHA-1',
      value: 'bc855bdf277a46049493af4d2a20fdd75c365124',
      bytes: 7834892288,
    },
    programs: [
      {
        file: 'default.xex',
        kind: 'SHA-256',
        value: 'aebdf3c14d1e4e4ed2c130d94bc1a0e97bd6d5bf39bdfdef33c3909c9cc4ba4c',
      },
    ],
  },
} satisfies GameEntry;
