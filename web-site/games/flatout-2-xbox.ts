// SPDX-License-Identifier: MIT
import type { GameEntry } from '../src/data/types.ts';

export default {
  game: {
    port: 'flatout',
    series: 'FlatOut',
    title: 'FlatOut 2',
    short: 'FlatOut 2',
    year: 2006,
    platform: 'Xbox',
    genre: 'Racing',
    status: 'Playable',
    text: 'More of everything: derby, race and street cars, oval arenas and twelve stunt events with the driver as the ball.',
    state:
      'Playable: career races, a stunt and a derby work. Split-screen races have not been tested; Xbox Live is not included.',
    needs: 'Your own disc image, USA or Europe Xbox release, or a folder copied from that disc',
    disk: '3.5 GB free while installing',
    also: [],
  },
  info: {
    about: [
      'FlatOut 2 is the bigger, louder follow up to FlatOut. You race in three kinds of cars (derby, race and street), shove rivals into the scenery and leave a trail of broken fences, barrels and car parts behind you.',
      'Besides the races there are demolition derbies, where the last car running matters, oval arenas and twelve stunt events that fire your driver out of the car like a human ball. In the Career you buy cars and improve them part by part with the money you win in each event.',
    ],
    play: [
      'Three car classes: derby, race and street',
      'Twelve stunt events that throw your driver through the air',
      'Demolition derbies and oval arenas besides normal races',
      'Career money buys cars and upgrades, part by part',
      'Party mode lets friends take part on one machine',
    ],
    adds: [
      {
        t: 'Much sharper picture',
        b: 'The game can be drawn at up to 8 times the Xbox’s detail, and it starts at the best setting for your screen.',
      },
      {
        t: 'Wide screen',
        b: 'Choose 16:9 or your screen’s shape (up to 16:9) to see more of the track, with the race display at the edges.',
      },
      {
        t: 'Smoother edges, clearer road',
        b: 'Smoothing of jagged edges and sharper road surfaces in the distance are on from the start.',
      },
      {
        t: 'Colour choices',
        b: 'Keep the original colours or pick brighter or warmer ones, with sharpening and saturation; experimental HDR is off.',
      },
      {
        t: 'Optional 60 fps',
        b: 'Motion becomes smoother at the same speed, but rivals and crashes play out differently, so it is off by default.',
      },
      {
        t: 'Controller or keyboard',
        b: 'Use a controller or the keyboard with keys you can change, and open the settings menu during the game.',
      },
    ],
    facts: [
      'The soundtrack is full of well known rock bands, including Megadeth, Rob Zombie, Mötley Crüe, Fall Out Boy and Nickelback.',
      'The game promised more than 5,000 breakable objects on each track.',
      'The Xbox version won Best Racing Game in X-Play’s 2006 Game of the Year awards.',
    ],
    studio: 'Bugbear Entertainment',
    publisher: 'Empire Interactive',
    released: 'June 2006 in Europe, August 2006 in the USA',
    genre: 'Demolition racing',
    world: 'Closed tracks and arenas',
    players:
      '1 or more: split screen and party mode (split screen not tested on the Mac; no online or network play)',
    original: { res: '640 x 480', fps: '30' },
    sources: [
      { t: 'Wikipedia: FlatOut 2', u: 'https://en.wikipedia.org/wiki/FlatOut_2' },
      {
        t: 'WorthPlaying: FlatOut 2 soundtrack announcement',
        u: 'https://worthplaying.com/article/2006/5/31/news/33626-flatout-2-ps2xboxpc-rockin-soundtrack-revealed/',
      },
    ],
  },
  check: {
    image: {
      file: 'FlatOut 2 (USA, Europe) (En,Fr,De,Es,It).iso',
      kind: 'SHA-1',
      value: 'aebd9219d86f627dba865543b8470ca1912fe692',
      bytes: 2442461184,
    },
    programs: [
      { file: 'default.xbe', kind: 'SHA-1', value: '22936f1e5e4b71110a1cdc5a64bb65c96d192bfc' },
    ],
  },
} satisfies GameEntry;
