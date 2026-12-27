// SPDX-License-Identifier: MIT
import type { GameEntry } from '../src/data/types.ts';

export default {
  game: {
    port: 'flatout',
    series: 'FlatOut',
    title: 'FlatOut',
    short: 'FlatOut',
    year: 2004,
    platform: 'Xbox',
    genre: 'Racing',
    status: 'Playable',
    text: 'Old cars, dirt tracks and everything breakable. Crash hard enough and the driver leaves through the windscreen.',
    state: 'Playable: career races and saving work. Split-screen races have not been tested.',
    needs: 'Your own disc image, USA Xbox release, or a folder copied from that disc',
    disk: '3.5 GB free while installing',
    also: [],
  },
  info: {
    about: [
      'FlatOut is a racing game where crashing is half the fun. You drive battered old cars over dirt, gravel and tarmac, bumping rivals out of the way. Fences, barrels and stacks of tyres break apart and stay lying on the track for the next lap.',
      'In the Career you work through three classes of races, earn money and spend it on new cars and upgrades. Between races come bonus events such as the long jump, where you launch your own driver through the windscreen and see how far they fly.',
    ],
    play: [
      'A hard crash throws the driver out through the windscreen',
      'Broken scenery and debris stay on the track as obstacles',
      'Bonus events fire the driver for distance, height or a target',
      'Earn money in races, then buy cars and upgrades',
      '16 cars to drive, each with several paint styles',
    ],
    adds: [
      {
        t: 'Much sharper picture',
        b: 'The game can be drawn at up to 8 times the Xbox’s detail, and it starts at the best setting for your screen.',
      },
      {
        t: 'Wide screen',
        b: 'Choose 16:9 or your screen’s shape (up to 16:9) to see more at the sides, with the race display moved to the edges.',
      },
      {
        t: 'Smoother edges, clearer road',
        b: 'Smoothing of jagged edges and sharper road surfaces in the distance are on from the start.',
      },
      {
        t: 'Colour and glow',
        b: 'Brighter or warmer looks, sharpening and saturation; a soft glow and an experimental HDR setting are off by default.',
      },
      {
        t: 'Optional 60 fps',
        b: 'Motion becomes smoother at the same speed, but crashes and rivals play out a little differently, so it is off by default.',
      },
      {
        t: 'Controller or keyboard',
        b: 'Use a controller or the keyboard with keys you can change, and open the settings menu during the game.',
      },
    ],
    facts: [
      'The throw-the-driver crashes are the thing FlatOut is mostly remembered for, and they were turned into mini games of their own.',
      'Its Finnish developer, Bugbear, later made Wreckfest (2017), which is seen as a spiritual successor.',
      'In 2024 a virtual reality remake of the 2004 original was announced, so the game is still getting new life.',
    ],
    studio: 'Bugbear Entertainment',
    publisher: 'Empire Interactive',
    released: 'November 2004 in Europe, July 2005 in the USA',
    genre: 'Demolition racing',
    world: 'Closed tracks and arenas',
    players: '1-4, split screen (not tested on the Mac; no online or network play)',
    original: { res: '640 x 480', fps: '30' },
    sources: [
      {
        t: 'Wikipedia: FlatOut (video game)',
        u: 'https://en.wikipedia.org/wiki/FlatOut_(video_game)',
      },
      { t: 'Wikipedia: FlatOut series', u: 'https://en.wikipedia.org/wiki/FlatOut' },
      { t: 'Xbox Wiki: FlatOut', u: 'https://xbox.fandom.com/wiki/FlatOut' },
    ],
  },
  check: {
    image: {
      file: 'FlatOut (USA).iso',
      kind: 'SHA-1',
      value: 'ffdd2a1b1071758984f7ebf6fd00bb52e9eaea40',
      bytes: 1383661568,
    },
    programs: [
      { file: 'default.xbe', kind: 'SHA-1', value: '3757bfe280ec549482144adc1aee2e5eff005ca6' },
    ],
  },
} satisfies GameEntry;
