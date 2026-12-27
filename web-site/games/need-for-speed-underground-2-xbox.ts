// SPDX-License-Identifier: MIT
import type { GameEntry } from '../src/data/types.ts';

export default {
  game: {
    port: 'nfsu2',
    series: 'Need for Speed',
    title: 'Need for Speed: Underground 2',
    short: 'Underground 2',
    year: 2004,
    platform: 'Xbox',
    genre: 'Racing',
    status: 'Playable',
    text: 'A whole city at night. Drive around Bayview between races and find shops, events and rivals on the way.',
    state: 'Playable: quick races, career and free roam. Split screen has not been tested.',
    needs: 'Your own disc image, USA Xbox release, or a folder copied from that disc',
    disk: '3.5 GB free while installing, 2.6 GB afterwards',
    also: [],
  },
  info: {
    about: [
      'The follow-up to Underground, and the first Need for Speed with an open city. You drive freely around Bayview at night, finding garages, shops, races and other drivers on your own, and then take part in whatever you like.',
      'Events include circuits, sprints, drift and drag races, plus Street X and Underground Racing League races. On the streets you can challenge a passing racer to an outrun contest, where you win by pulling far enough ahead. The money goes into body kits, paint, vinyl graphics, neon lights and performance parts.',
    ],
    story:
      'You arrive in the city of Bayview, where a driver called Rachel Teller shows you around a street racing scene run by a powerful rival crew.',
    play: [
      'Free driving around the whole city of Bayview.',
      'Shops and events are found by exploring.',
      'Outrun challenges against other racers on the open road.',
      'Huge range of visual changes for your car.',
      'Sports utility vehicles join the car list.',
    ],
    adds: [
      {
        t: 'Much sharper picture',
        b: 'Draws the game at up to 8 times the Xbox’s resolution, with smoother edges and clearer road textures.',
      },
      {
        t: 'Wider view',
        b: 'Play in 4:3, 16:9 or your screen’s shape up to 16:9, with an optional setting that shows more at the sides.',
      },
      {
        t: 'Optional 60 fps',
        b: 'Off by default: races look smoother, but cars take a few percent longer to speed up.',
      },
      {
        t: 'Detail and reflections',
        b: 'See detailed scenery farther away and, if you like, update car reflections every frame.',
      },
      {
        t: 'Effects and colour',
        b: 'Bloom glow, speed blur on or off, brighter or warmer looks, sharpening, saturation and an experimental HDR.',
      },
      {
        t: 'Comfort extras',
        b: 'A menu that pauses races, movies you can skip, kept volume levels, your own keys and controller support.',
      },
    ],
    facts: [
      'The guide Rachel Teller is voiced by Brooke Burke, then known as a television host.',
      'Electronic Arts reported over 8.4 million copies sold by the end of 2004.',
      'The story is told through comic book style scenes.',
    ],
    studio: 'EA Black Box',
    publisher: 'Electronic Arts',
    released: 'November 2004',
    genre: 'Open-city street racing',
    world: 'Open city',
    players: '1-2, split screen (not tested on the Mac; no online play)',
    original: { res: '640 x 480', fps: '30' },
    sources: [
      { t: 'Wikipedia', u: 'https://en.wikipedia.org/wiki/Need_for_Speed:_Underground_2' },
      {
        t: 'GameSpot review',
        u: 'https://www.gamespot.com/reviews/need-for-speed-underground-2-review/1900-6113360/',
      },
    ],
  },
  check: {
    image: {
      file: 'Need for Speed - Underground 2 (USA).iso',
      kind: 'SHA-1',
      value: '229046b1b583b74672355bf3de669ab96387c744',
      bytes: 2724986880,
    },
    programs: [
      { file: 'default.xbe', kind: 'SHA-1', value: '428b5a70b9400f19cc5be7679db6c72a6f80a1c9' },
    ],
  },
} satisfies GameEntry;
