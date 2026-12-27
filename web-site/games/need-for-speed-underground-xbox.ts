// SPDX-License-Identifier: MIT
import type { GameEntry } from '../src/data/types.ts';

export default {
  game: {
    port: 'nfsu',
    series: 'Need for Speed',
    title: 'Need for Speed: Underground',
    short: 'Underground',
    year: 2003,
    platform: 'Xbox',
    genre: 'Racing',
    status: 'Playable',
    text: 'Night-time street racing in Olympic City: circuits, sprints, drift and drag, and a car you build up part by part.',
    state:
      'Playable: circuit, drift and drag races and saving work. The career has not been played to the end.',
    needs: 'Your own disc image, USA Xbox release, or a folder copied from that disc',
    disk: '2.5 GB free while installing',
    also: [],
  },
  info: {
    about: [
      'A street racing game set at night in the neon-lit Olympic City. You start as a newcomer with a modest car, win races against local crews and slowly build a reputation in a scene of tuned Japanese and other compact sports cars.',
      'Races come in several kinds: laps around a circuit, sprints from one point to another, drift events where sliding sideways scores points, and short drag races where good gear changes matter. Winnings buy engine parts and visual upgrades such as body kits, paint and decals. A loud hip-hop and rock soundtrack plays throughout.',
    ],
    story:
      'As the new driver in Olympic City, you get help from a local called Samantha and work your way up through rival racers toward the top of the underground scene.',
    play: [
      'Circuit, sprint, drift and drag races.',
      'Nitrous gives short bursts of extra speed.',
      'Stylish driving earns points that help unlock parts.',
      'Deep visual and performance tuning of your car.',
      'Career mode with a story, plus Quick Race.',
    ],
    adds: [
      {
        t: 'Much sharper picture',
        b: 'Draws the game at up to 8 times the Xbox’s resolution, with smoother edges and clearer road textures.',
      },
      {
        t: 'Widescreen',
        b: 'Play in 4:3, 16:9 or your screen’s shape up to 16:9; in races a wide picture shows more of the street at the sides.',
      },
      {
        t: 'Optional 60 fps',
        b: 'Off by default: races look smoother, but the cars handle a little differently, mostly by 1 to 3 %.',
      },
      {
        t: 'Detail farther away',
        b: 'Buildings, trees, signs and cars keep their detailed shapes at a greater distance.',
      },
      {
        t: 'Glow and colour',
        b: 'Brighter or warmer looks, sharpening and saturation; a soft glow and an experimental HDR setting are off by default.',
      },
      {
        t: 'Controllers and keys',
        b: 'Use an Xbox, PlayStation or many other controllers, or the keyboard with keys you can change.',
      },
    ],
    facts: [
      'Electronic Arts reported over 7 million copies sold by mid 2004, and the total later reached about 15 million.',
      'The visual effects were supervised by Habib Zargarpour, who had worked on the pod race in the film Star Wars: The Phantom Menace.',
      'It was the first Need for Speed to use nitrous boosts and to have a career built around a full story.',
    ],
    studio: 'EA Black Box',
    publisher: 'Electronic Arts',
    released: 'November 2003',
    genre: 'Street racing',
    world: 'Closed tracks in a night city',
    players: '1-2, split screen (not tested on the Mac)',
    original: { res: '640 x 480', fps: '30' },
    sources: [
      { t: 'Wikipedia', u: 'https://en.wikipedia.org/wiki/Need_for_Speed:_Underground' },
      {
        t: 'GameSpot review',
        u: 'https://www.gamespot.com/reviews/need-for-speed-underground-review/1900-6083739/',
      },
    ],
  },
  check: {
    image: {
      file: 'Need for Speed - Underground (USA).iso',
      kind: 'SHA-1',
      value: '8124f4614ca37ff5beb55ea52a1c387a3910fe67',
      bytes: 1884618752,
    },
    programs: [
      { file: 'default.xbe', kind: 'SHA-1', value: 'd40fce49a0a4eb98995ba5f745faafc0c7b39449' },
    ],
  },
} satisfies GameEntry;
