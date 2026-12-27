// SPDX-License-Identifier: MIT
import type { GameEntry } from '../src/data/types.ts';

export default {
  game: {
    port: 'nfs-classics-pc',
    series: 'Need for Speed',
    title: 'Need for Speed: Porsche Unleashed',
    short: 'Porsche Unleashed',
    year: 2000,
    platform: 'PC',
    genre: 'Racing',
    status: 'Partly tested',
    text: 'One maker, from the first 356 to the cars of 2000, with the most careful driving model of the classics.',
    state: 'Races were played and saved. Evolution and Factory Driver to the end are not tested.',
    needs:
      'Your disc alone is not enough. You need a game folder (the folder of the installed game) updated to version 3.5. Its Porsche.exe must have the checksum we list; other copies are refused. For the movies and music, put your disc image into this folder',
    notice: 'Needs a game folder, version 3.5',
    disk: '2.5 GB free while installing',
    also: ['5', 'porsche 2000'],
  },
  info: {
    about: [
      'This game is all about one car maker. You drive Porsche models from the 1950s up to 2000, on long winding roads through European countryside and mountains and on city circuits in Monte Carlo. The handling is more serious than in the arcade entries before it.',
      'Evolution mode is a career that moves through Porsche history, buying and tuning cars as the years pass. Factory Driver casts you as a company test driver with tasks such as slaloms, stunts, urgent deliveries and races. It is a good pick if you enjoy learning how one family of cars changed over fifty years.',
    ],
    story:
      'In Factory Driver mode you join Porsche as a test driver and try to prove yourself through a series of jobs.',
    play: [
      'Porsche cars from the 356 to the 996',
      'Career that travels through the decades from 1950',
      'Test driver tasks with slaloms, stunts and deliveries',
      'Fit cars with Porsche parts and upgrades',
      'No police chase mode in the PC version',
    ],
    adds: [
      {
        t: 'Sharper picture',
        b: 'The game is drawn at three times the original 640 x 480 by default; you can choose one to four times.',
      },
      {
        t: 'Widescreen races',
        b: 'Races fill a 16:9 screen by default and show more at the sides; 16:10 and 4:3 can be chosen.',
      },
      {
        t: 'Smoother edges',
        b: 'Optional settings keep the road sharp far ahead and calm the edges of cars, trees and fences.',
      },
      {
        t: 'Picture effects',
        b: 'Optional bloom, sharpening, color looks and a CRT screen look, all off until you choose them.',
      },
      {
        t: 'High detail from the start',
        b: 'New players start with the game’s high graphics details.',
      },
      {
        t: 'Gamepad in menus',
        b: 'The left stick or d-pad moves the pointer in menus, and races work on a gamepad without setup.',
      },
    ],
    facts: [
      'It began a 16 year deal that gave EA the exclusive right to put Porsche cars in its games.',
      'PC Gamer called the PC version the best racing game of 2000.',
    ],
    studio: 'EA Canada',
    publisher: 'Electronic Arts',
    released: 'March 2000',
    genre: 'Racing',
    world: 'Open roads and closed circuits',
    players: '1; network multiplayer in the original (not supported in this port)',
    original: { res: '640 x 480', fps: null },
    sources: [
      {
        t: 'Wikipedia: Porsche Unleashed',
        u: 'https://en.wikipedia.org/wiki/Need_for_Speed:_Porsche_Unleashed',
      },
      {
        t: 'MobyGames: Porsche Unleashed',
        u: 'https://www.mobygames.com/game/1398/need-for-speed-porsche-unleashed/',
      },
    ],
  },
  check: {
    image: {
      file: 'Need for Speed - Porsche Unleashed (USA).bin',
      kind: 'SHA-1',
      value: '7a514d87bc5b5571fa2afd26348f0692b21d54db',
      bytes: 684375552,
      note: 'The CD image is only for the movies and music: you also need the installed game, version 3.5.',
    },
    programs: [
      {
        file: 'Porsche.exe, version 3.5',
        kind: 'SHA-1',
        value: '2dc8a38aae19bf485deeb93ff72682466c655464',
      },
    ],
  },
} satisfies GameEntry;
