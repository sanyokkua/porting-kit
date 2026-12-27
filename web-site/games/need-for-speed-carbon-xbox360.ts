// SPDX-License-Identifier: MIT
import type { GameEntry } from '../src/data/types.ts';

export default {
  game: {
    port: 'nfs-carbon',
    series: 'Need for Speed',
    title: 'Need for Speed: Carbon',
    short: 'Carbon',
    year: 2006,
    platform: 'Xbox 360',
    genre: 'Racing',
    status: 'Playable',
    text: 'Take a night city block by block with your crew, and settle it with duels down the canyon.',
    state:
      'Career races, canyon duels, drift and pursuits have been played. Not yet played from start to finish; the later career, Autosculpt and a whole split-screen race are untested.',
    needs:
      'Your own disc image, or a folder copied from that disc, USA Collector’s Edition for Xbox 360',
    disk: '7 GB free while installing',
    also: [],
  },
  info: {
    about: [
      'A night time racing game about crews fighting for control of the streets in Palmont City. You drive around the city, take over territory by winning races, and recruit teammates who race alongside you with their own jobs, such as blocking rivals or finding shortcuts.',
      'The most tense events are canyon duels on narrow mountain roads. First you chase your opponent and score by staying close, then the roles swap and you try to keep your lead. You can also reshape parts of your car and design its paintwork in great detail.',
    ],
    story:
      'A street racer returns to Palmont, where they were blamed for missing prize money, and builds a crew to take back the city.',
    play: [
      'Crew members block, scout or draft for you.',
      'Win races to take over city territory.',
      'Two-part canyon duels on mountain roads.',
      'Autosculpt reshapes car parts with sliders.',
      'Police chases and drift races too.',
    ],
    adds: [
      {
        t: '60 frames a second',
        b: 'Optional smoother motion at the same race speed; the original 30 is the default.',
      },
      {
        t: 'Higher resolution',
        b: 'Draws the game at up to 5 times the console’s size, with optional smoother edges and sharper roads.',
      },
      {
        t: 'Wide screens',
        b: '16:10, 21:9 and 32:9 screens show more of the world with nothing stretched.',
      },
      {
        t: 'Colour and effects',
        b: 'Adjust brightness and colours, set how strong the glow is and turn motion blur off.',
      },
      { t: 'Farther detail', b: 'Full quality models can be kept visible farther ahead.' },
      {
        t: 'Controllers and keys',
        b: 'Controller vibration and a keyboard with keys you can change.',
      },
    ],
    facts: [
      'It was the first game in the series to capture actors’ facial movements for its newer console and PC versions.',
      'Actress Emmanuelle Vaugier appears as Nikki and Tahmoh Penikett as Darius.',
      'The Collector’s Edition, the one this port uses, added extra cars, races, challenges and a making-of disc.',
    ],
    studio: 'EA Black Box',
    publisher: 'Electronic Arts',
    released: 'October 2006',
    genre: 'Open-city street racing',
    world: 'Open city with canyon roads',
    players: '1-2, split screen (a whole race is not tested on the Mac); no online play',
    original: { res: '1280 x 720', fps: '30' },
    sources: [
      { t: 'Wikipedia', u: 'https://en.wikipedia.org/wiki/Need_for_Speed:_Carbon' },
      { t: 'MobyGames', u: 'https://www.mobygames.com/game/24726' },
    ],
  },
  check: {
    image: {
      file: "Need for Speed - Carbon - Collector's Edition (USA).iso",
      kind: 'SHA-1',
      value: 'c16330119755d2f5089960391f28d06f7b83e498',
      bytes: 7834892288,
    },
    programs: [
      {
        file: 'default.xex',
        kind: 'SHA-256',
        value: '922c7a1a2fc77405c43aac5159ad67fb0414c872084abc3335c68dbb4bec1815',
      },
    ],
  },
} satisfies GameEntry;
