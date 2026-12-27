// SPDX-License-Identifier: MIT
import type { GameEntry } from '../src/data/types.ts';

export default {
  game: {
    port: 'mirrors-edge',
    series: 'Mirror’s Edge',
    title: 'Mirror’s Edge',
    short: 'Mirror’s Edge',
    year: 2008,
    platform: 'Xbox 360',
    genre: 'Platformer',
    status: 'Partly tested',
    text: 'Run across the roofs of a bright, spotless city that wants you gone. Speed is the only weapon you need.',
    state:
      'Part of the training, the prologue and chapter 1’s office have been played. The whole story and the time trials were not.',
    needs: 'Your own disc image, USA Xbox 360 release, or a folder copied from that disc',
    disk: '8.5 GB free while installing',
    also: [],
  },
  info: {
    about: [
      'Mirror’s Edge is a first person game about running. You see the city through the eyes of Faith as she sprints across rooftops, runs along walls, climbs pipes, slides down cables and leaps between buildings, with her hands and feet always in view.',
      'The trick is to keep your speed and find a good route. Things you can use light up in red against a bright white city. You can fight or take a weapon, but guns slow you down, so escaping is usually the better choice. Time trials let you replay routes to beat the clock.',
    ],
    story:
      'In a clean, tightly controlled city, Faith works as a runner who carries messages out of sight of the authorities. When her twin sister, a police officer, is framed for a murder, Faith sets out to clear her name.',
    play: [
      'Run, jump, wall run, slide and climb in first person',
      'Red colour points out routes you can use',
      'Reaction Time slows the action so you can plan',
      'Weapons slow you down, so running is usually best',
      'Time trials challenge you to run routes faster',
    ],
    adds: [
      {
        t: 'Optional 60 fps',
        b: 'Twice as smooth at the same game speed; the original 30 is the default.',
      },
      {
        t: 'Sharper picture',
        b: 'Draws up to 5 times the original detail; on an M1 Pro, 60 fps fits 2 times, with drops in busy places.',
      },
      {
        t: 'Fills your screen',
        b: '16:10, 21:9 and 32:9 screens show more of the city instead of stretching it.',
      },
      {
        t: 'Cleaner image',
        b: 'Optional smoothing of jagged edges and sharper surfaces seen at an angle.',
      },
      {
        t: 'Light and colour',
        b: 'Optional shading in corners (off by default), adjustable glow and ready made colour looks.',
      },
      {
        t: 'Controller or keyboard',
        b: 'Keys can be changed, but there is no mouse look, so a controller is the better choice.',
      },
    ],
    facts: [
      'The story was written by Rhianna Pratchett, daughter of fantasy author Terry Pratchett.',
      'The storm drains in the third level were inspired by the huge underground flood tunnels near Tokyo.',
      'The team tried adding vehicles to drive, then dropped the idea.',
      'It had sold about 2.5 million copies by 2013, and its theme song Still Alive is sung by Lisa Miskovsky.',
    ],
    studio: 'DICE',
    publisher: 'Electronic Arts',
    released: 'November 2008',
    genre: 'First person action and free running',
    world: 'Levels across a city',
    players: '1',
    engine: 'Unreal Engine 3',
    original: { res: '1280 x 720', fps: '30' },
    sources: [
      { t: 'Wikipedia: Mirror’s Edge', u: 'https://en.wikipedia.org/wiki/Mirror%27s_Edge' },
      { t: 'Giant Bomb: Mirror’s Edge', u: 'https://giantbomb.com/wiki/Games/Mirrors_Edge' },
    ],
  },
  check: {
    image: {
      file: "Mirror's Edge (USA) (En,Fr,Es).iso",
      kind: 'SHA-1',
      value: 'ae16d77336dc00a97fb239cce986936998bb6720',
      bytes: 7835492352,
    },
    programs: [
      {
        file: 'default.xex',
        kind: 'SHA-256',
        value: 'a4e0b77ed2fef3635e77211aa288ea32bb1aa7ab4a1a8ef378e4a36100c798d6',
      },
    ],
  },
} satisfies GameEntry;
