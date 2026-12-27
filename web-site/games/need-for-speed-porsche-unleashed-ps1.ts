// SPDX-License-Identifier: MIT
import type { GameEntry } from '../src/data/types.ts';

export default {
  game: {
    port: 'nfs-classics-ps1',
    series: 'Need for Speed',
    title: 'Need for Speed: Porsche Unleashed',
    short: 'Porsche Unleashed',
    year: 2000,
    platform: 'PlayStation',
    genre: 'Racing',
    status: 'Partly tested',
    text: 'Fifty years of Porsche, in the version made for the PlayStation.',
    state:
      'Races were played; light strips can flicker in the far road. Evolution, Factory Driver and split screen are not tested.',
    needs: 'Your own disc image, USA PlayStation release: the .cue file with all its .bin files',
    disk: '1.5 GB free while installing',
    also: ['5', 'porsche 2000', 'ps1', 'psx'],
  },
  info: {
    about: [
      'A game devoted to Porsche, built separately for the PlayStation and quite different from the PC one. You drive models from the 1950s to 2000 on tracks set across Europe, learning how old and new cars behave.',
      'Evolution mode is a career that walks through the company’s history. Factory Driver makes you a test driver with tasks such as slaloms, stunts and delivery runs. A chase mode, found only on PlayStation, asks you to escape a police car before time runs out, and a friend can drive that police car.',
    ],
    story:
      'In Factory Driver mode you join Porsche as a test driver and try to prove yourself through a series of jobs.',
    play: [
      'Porsche cars from the 356 to the 996',
      'Career that travels through the decades from 1950',
      'Test driver tasks with slaloms, stunts and deliveries',
      'Police chase mode found only on PlayStation',
      'Split screen where one player drives the police car',
    ],
    adds: [
      {
        t: 'Much sharper 3D',
        b: 'The picture can be drawn at up to 8 times the console’s resolution; 4x is the default.',
      },
      {
        t: 'Widescreen races',
        b: 'Races can fill a 16:9 or 16:10 screen with a wider view; menus stay 4:3, and 4:3 is the default.',
      },
      {
        t: 'Steadier, smoother picture',
        b: 'Shapes and textures shake less than on the console, and smoother edges and textures are optional.',
      },
      {
        t: '60 or 120 fps',
        b: 'An experimental setting makes racing look smoother; it is off by default and can be uneven.',
      },
      {
        t: 'Analog steering',
        b: 'You can change the buttons, or pick the NeGcon mode so the stick steers gradually and the triggers are pedals.',
      },
      {
        t: 'Quicker loading',
        b: 'Optional: races load faster, and the logo movies can be skipped.',
      },
    ],
    facts: [
      'It began a 16 year deal that gave EA the exclusive right to put Porsche cars in its games.',
      'The PlayStation and PC versions were made by different studios, so their modes are not the same.',
    ],
    studio: 'Eden Studios',
    publisher: 'Electronic Arts',
    released: 'March 2000',
    genre: 'Racing',
    world: 'Tracks across Europe',
    players: '1-2, split screen (not checked on the Mac yet)',
    original: { res: '320 x 240', fps: '30' },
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
      file: 'Need for Speed - Porsche Unleashed (USA) (Track 01).bin',
      kind: 'SHA-1',
      value: '37563b1a92cddaf96d0519a882a15200adc3daec',
      bytes: 315850080,
    },
    programs: [
      { file: 'SLUS_011.04', kind: 'SHA-1', value: '5fdbfe88b9ece70c11db970e7bf78b2d1a8f3912' },
    ],
  },
} satisfies GameEntry;
