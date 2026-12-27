// SPDX-License-Identifier: MIT
import type { GameEntry } from '../src/data/types.ts';

export default {
  game: {
    port: 'nfs-undercover',
    series: 'Need for Speed',
    title: 'Need for Speed: Undercover',
    short: 'Undercover',
    year: 2008,
    platform: 'Xbox 360',
    genre: 'Racing',
    status: 'Playable',
    text: 'You are the police now, deep inside a gang of car thieves, with long highway chases and filmed scenes.',
    state:
      'The first missions, from the opening chase into the open city, have been played. Not yet played from start to finish.',
    needs: 'Your own disc image, USA Xbox 360 release, or a folder copied from that disc',
    disk: '7 GB free while installing',
    also: [],
  },
  info: {
    about: [
      'A police story told through street racing. You are an officer working in secret among racing crews, earning their trust by winning races, delivering cars and doing risky jobs, all while other police officers, who do not know who you are, chase you.',
      'The action takes place in the Tri-City Bay area, a large coastal region with city streets, highways and mountain roads that you can drive around. Events are picked from a map. Money buys better cars and upgrades, and filmed scenes with real actors move the story along.',
    ],
    story:
      'An undercover officer infiltrates street racing gangs to expose a ring that smuggles stolen cars.',
    play: [
      'Open world with about 109 miles of road.',
      'Police chases become tougher as you progress.',
      'Jump to events straight from the map.',
      'Speedbreaker slows time for tight moves.',
      'Story told with live-action film scenes.',
    ],
    adds: [
      {
        t: '60 frames a second',
        b: 'Optional smoother motion at the same race speed; the original 30 is the default.',
      },
      {
        t: 'Higher resolution',
        b: 'Draws up to 5 times the console’s size, with optional smoother edges, sharper roads and detail kept farther away.',
      },
      {
        t: 'Wide screens',
        b: '16:10, 21:9 and 32:9 screens show more of the world, while menus and gauges keep their shape.',
      },
      {
        t: 'Effects and colours',
        b: 'Turn motion blur, darkened corners or background blur off, set the glow, and tone the strong colours up or down.',
      },
      {
        t: 'Skip films and scenes',
        b: 'An optional setting lets a button end every film and scene, also the first time you see it.',
      },
      {
        t: 'Controllers and keys',
        b: 'Controller vibration and a keyboard with keys you can change.',
      },
    ],
    facts: [
      'Actress Maggie Q, known from Mission: Impossible III, plays your contact agent Chase Linh, and singer Christina Milian also appears.',
      'The design of the Tri-City Bay area was inspired by Miami.',
    ],
    studio: 'EA Black Box',
    publisher: 'Electronic Arts',
    released: 'November 2008',
    genre: 'Open-world street racing with police chases',
    world: 'Open city and highways',
    players: '1 player; online play is not tested on the Mac',
    original: { res: '1280 x 720', fps: '30' },
    sources: [
      { t: 'Wikipedia', u: 'https://en.wikipedia.org/wiki/Need_for_Speed:_Undercover' },
      {
        t: 'Game Developer',
        u: 'https://gamedeveloper.com/pc/ea-announces-i-need-for-speed-undercover-i-starring-mi3-actress',
      },
    ],
  },
  check: {
    image: {
      file: 'Need for Speed - Undercover (USA) (En,Fr,Es).iso',
      kind: 'SHA-1',
      value: '7cba195aa66d1f7f5e86a885c2bd97f7f40a47a0',
      bytes: 7835492352,
    },
    programs: [
      {
        file: 'default.xex',
        kind: 'SHA-256',
        value: '97ac0c072253d46458dc6d57c6609922adbd3b9658216940282c361ad575e221',
      },
    ],
  },
} satisfies GameEntry;
