// SPDX-License-Identifier: MIT
import type { GameEntry } from '../src/data/types.ts';

export default {
  game: {
    port: 'nfs-classics-ps1',
    series: 'Need for Speed',
    title: 'Need for Speed II',
    short: 'Need for Speed II',
    year: 1997,
    platform: 'PlayStation',
    genre: 'Racing',
    status: 'Partly tested',
    text: 'Concept cars and supercars on circuits around the world, with faster, looser arcade handling.',
    state: 'Races were played. Tournaments to the end and split screen are not tested.',
    needs: 'Your own disc image, USA PlayStation release: the .cue file with its .bin file',
    disk: '1.1 GB free while installing',
    also: ['ps1', 'psx'],
  },
  info: {
    about: [
      'Need for Speed II is bright, fast arcade racing with some of the most exotic cars of the 1990s. The police are gone, so the focus is on your line, your speed and the shortcuts. Tracks are themed on places in North America, Europe, Asia and Australia.',
      'You can run a single race with your choice of opponents and laps, enter a tournament to win a bonus car, or try Knockout, where the slowest driver is removed after each round. Two friends can race each other on one screen. The mood is light and quick to jump into.',
    ],
    play: [
      'Rare supercars and concept cars such as the McLaren F1',
      'Knockout mode removes the last place driver',
      'Tournament win unlocks a bonus car',
      'Tracks themed on countries around the world',
    ],
    adds: [
      {
        t: 'Much sharper 3D',
        b: 'The picture can be drawn at up to 8 times the console’s resolution; 4x is the default.',
      },
      {
        t: 'Widescreen races',
        b: 'Races can fill a 16:9 or 16:10 screen with a wider view; the mirrors in the cockpit view then look stretched.',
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
      'Engine sounds were recorded with microphones fixed to the real cars.',
      'From this game on, EA licensed cars directly from their makers instead of working with the magazine Road & Track.',
    ],
    studio: 'EA Canada',
    publisher: 'Electronic Arts',
    released: 'March 1997',
    genre: 'Arcade racing',
    world: 'Closed tracks',
    players: '1-2, split screen (not checked on the Mac yet)',
    original: { res: '320 x 240', fps: 'about 35-40' },
    sources: [
      { t: 'Wikipedia: Need for Speed II', u: 'https://en.wikipedia.org/wiki/Need_for_Speed_II' },
      { t: 'MobyGames: Need for Speed II', u: 'https://www.mobygames.com/game/2045' },
    ],
  },
  check: {
    image: {
      file: 'Need for Speed II (USA).bin',
      kind: 'SHA-1',
      value: 'a1162dfeb2b25e5ed29a77242d394dd66d8ca321',
      bytes: 445207728,
    },
    programs: [
      { file: 'SLUS_002.76', kind: 'SHA-1', value: '858fcbe5f4759bdab465020938267517e30a5c3a' },
    ],
  },
} satisfies GameEntry;
