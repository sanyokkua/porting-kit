// SPDX-License-Identifier: MIT
import type { GameEntry } from '../src/data/types.ts';

export default {
  game: {
    port: 'hp4-gof',
    series: 'Harry Potter',
    title: 'Harry Potter and the Goblet of Fire',
    short: 'Goblet of Fire',
    year: 2005,
    platform: 'Xbox',
    genre: 'Adventure',
    status: 'Partly tested',
    text: 'A co-operative action game around the Triwizard Tournament, for up to three players at once.',
    state:
      'The first levels were played, up to the lessons and the forest. The Triwizard tasks, and two players with two real controllers, are not tested.',
    needs: 'Your own disc image, USA Xbox release, or a folder copied from that disc',
    disk: '1.6 GB free while installing',
    also: ['4'],
  },
  info: {
    about: [
      'An action game about Harry’s fourth year, built around teamwork. Instead of roaming the castle, you pick separate levels, reached through the Pensieve, such as the Quidditch World Cup, the Prefects’ bathroom and the greenhouses. Harry, Ron and Hermione fight creatures together and can combine their spells for more power.',
      'Along the way you pull in bouncing beans with magic, find cards that make you stronger and earn Triwizard Shields that unlock more levels. Some parts have you flying on a broom or swimming underwater. Friends can join in; on their own, the computer controls the other two.',
    ],
    story:
      'Harry is unexpectedly entered into the Triwizard Tournament, a dangerous contest between three wizarding schools.',
    play: [
      'Cast spells together for stronger magic',
      'Earn Triwizard Shields to unlock levels',
      'Collect beans and cards to boost your power',
      'Fly on a broom and swim underwater',
    ],
    adds: [
      {
        t: 'Sharper picture',
        b: 'Draws the game at up to eight times the Xbox’s detail; the starting step stops at four times.',
      },
      {
        t: 'Wide screen',
        b: 'Optional 16:9 or screen shape shows more at the sides; the original 4:3 is the default.',
      },
      {
        t: 'Smoother, richer image',
        b: 'Smoother edges and sharper ground and walls, with optional brighter or warmer colour, sharpening and experimental HDR.',
      },
      {
        t: 'Skip movies',
        b: 'Optional: skip the logo movies, and end story movies with Start or Back, which the original game did not allow.',
      },
      {
        t: 'Controller or keyboard',
        b: 'Play with a controller with rumble or with keys you can change, with a settings menu over the game.',
      },
    ],
    facts: [
      'The game dropped the free-to-explore castle of earlier entries in favour of separate levels.',
      'Its music was composed by Jeremy Soule and Julian Soule.',
    ],
    studio: 'EA UK',
    publisher: 'Electronic Arts',
    released: 'November 2005',
    genre: 'Action adventure',
    world: 'Separate levels',
    players: '1-3 on Xbox; this Mac version: 1-2 (two not tried with real controllers)',
    original: { res: '640 x 480', fps: '60' },
    sources: [
      {
        t: 'Wikipedia: Goblet of Fire (game)',
        u: 'https://en.wikipedia.org/wiki/Harry_Potter_and_the_Goblet_of_Fire_(video_game)',
      },
      { t: 'Nintendo World Report review', u: 'https://www.nintendoworldreport.com/review/4459' },
      { t: 'StrategyWiki', u: 'https://strategywiki.org/wiki/Harry_Potter_and_the_Goblet_of_Fire' },
    ],
  },
  check: {
    image: {
      file: 'Harry Potter and the Goblet of Fire (USA).iso',
      kind: 'SHA-1',
      value: '5aa62fd3d29b0e63110e4cfbf2f8f7a451e6fa49',
      bytes: 1140457472,
    },
    programs: [
      { file: 'default.xbe', kind: 'SHA-1', value: '494e91e24b789a2f87698d7b987b7b44a20301aa' },
    ],
  },
} satisfies GameEntry;
