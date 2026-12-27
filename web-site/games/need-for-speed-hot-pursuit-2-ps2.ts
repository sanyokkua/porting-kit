// SPDX-License-Identifier: MIT
import type { GameEntry } from '../src/data/types.ts';

export default {
  game: {
    port: 'nfs-hp2',
    series: 'Need for Speed',
    title: 'Need for Speed: Hot Pursuit 2',
    short: 'Hot Pursuit 2',
    year: 2002,
    platform: 'PlayStation 2',
    genre: 'Racing',
    status: 'Playable',
    text: 'Coast roads, old towns and forest passes at full speed, with a police helicopter that does not give up.',
    state: 'Playable: races, menus, sound and saving work. Not yet played from start to finish.',
    needs: 'Your own disc image (.iso), USA PlayStation 2 release, version 1.00',
    disk: '3.6 GB free while installing, 2.9 GB afterwards',
    also: ['6', 'playstation2', 'ps2'],
  },
  info: {
    about: [
      'An arcade racing game about very fast sports cars on long, open roads through forests, coasts and deserts. Handling is simple and forgiving, so you can take corners at high speed and look for shortcuts without knowing anything about real cars.',
      'Its best known part is the police. In some events you are the racer trying to get away while police cars, roadblocks, spike strips and a helicopter try to stop you. In others you sit in the police car, chase speeders and ram them until they give up. Winning earns points that unlock more cars.',
    ],
    play: [
      'Play as the racer, or as the police officer chasing speeders.',
      'Officers can call for roadblocks, spike strips and a helicopter.',
      'Long shortcuts hide on many tracks.',
      'Championship and Hot Pursuit event trees unlock cars and bonus races.',
      'The PlayStation 2 version has desert tracks that other versions lack.',
    ],
    adds: [
      {
        t: 'Smoother motion',
        b: 'Play at 30 pictures a second as on the PS2, or at 60, 120 and more.',
      },
      {
        t: 'Sharp widescreen picture',
        b: 'Race in 4:3, 16:10, 16:9, 21:9 or your screen’s own shape, up to twice the resolution of your screen.',
      },
      {
        t: 'Cleaner graphics',
        b: 'Smoother edges, sharper road textures, soft corner shading, and settings for shadows, reflections and how far you can see.',
      },
      { t: 'Picture adjustments', b: 'Set brightness, contrast and gamma to suit your screen.' },
      {
        t: 'Cheats and choices',
        b: 'Unlock cars, police cars and tracks, switch on hidden extras, and choose whether a reset in a chase gets you caught.',
      },
      {
        t: 'Controllers and keys',
        b: 'Use an Xbox, PlayStation or other Mac controller with vibration, or a keyboard with your own driving keys.',
      },
    ],
    facts: [
      'The PlayStation 2 and PC versions were made by different studios, and reviewers generally liked the PlayStation 2 one more.',
      'It was the first Need for Speed with licensed rock songs in its soundtrack.',
      'The team consulted stunt drivers on how cars should behave and used motion capture for the arrest scenes.',
    ],
    studio: 'EA Black Box',
    publisher: 'Electronic Arts',
    released: 'October 2002',
    genre: 'Arcade racing with police chases',
    world: 'Closed tracks with shortcuts',
    players: '1-2, split screen (no two-player race played to its end on the Mac)',
    original: { res: '512 x 448', fps: '30' },
    sources: [
      { t: 'Wikipedia', u: 'https://en.wikipedia.org/wiki/Need_for_Speed:_Hot_Pursuit_2' },
      {
        t: 'GameSpot review',
        u: 'https://www.gamespot.com/reviews/need-for-speed-hot-pursuit-2-review/1900-2895260/',
      },
    ],
  },
  check: {
    image: {
      file: 'Need for Speed - 2002.10 - Need for Speed - Hot Pursuit 2 (USA) [SLUS-20362] (Version 1.00).iso',
      kind: 'SHA-1',
      value: '6a9335758f8faa1bd9e910eb4db40b5aa279e968',
      bytes: 3121184768,
    },
    programs: [
      { file: 'SLUS_203.62', kind: 'SHA-1', value: '6397d4425d55056678ed5a405cc81542f7d4d2ee' },
    ],
  },
} satisfies GameEntry;
