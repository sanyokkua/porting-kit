// SPDX-License-Identifier: MIT
import type { GameEntry } from '../src/data/types.ts';

export default {
  game: {
    port: 'nfs-classics-pc',
    series: 'Need for Speed',
    title: 'Need for Speed II SE',
    short: 'Need for Speed II SE',
    year: 1997,
    platform: 'PC',
    genre: 'Racing',
    status: 'Partly tested',
    text: 'The PC Special Edition of the second game: supercars and concept cars from city streets to mountain roads.',
    state: 'Races were played and saved. Tournaments to the end and two players are not tested.',
    needs:
      'Your own disc image, PC CD-ROM release of the Special Edition, or a game folder with the same program NFS2SEA.EXE',
    disk: '1.5 GB free while installing',
    also: [],
  },
  info: {
    about: [
      'Need for Speed II swaps the police and serious simulation for fast, showy arcade racing. You pick a rare supercar or concept car and race around tracks themed on places across North America, Europe, Asia and Australia. Shortcuts and roadside sights reward curious drivers.',
      'This PC Special Edition adds more to the original release: a new track called Last Resort, extra cars and a looser Wild driving style. You can run a single race, a tournament for a bonus car, or Knockout, where the last driver to finish drops out.',
    ],
    play: [
      'Exotic cars such as the McLaren F1 and Ferrari F50',
      'Knockout mode removes the last place driver from each round',
      'Wild driving style for looser, more dramatic handling',
      'Special Edition adds the Last Resort track and extra cars',
      'No police chases in this game',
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
        t: 'Race options in menu',
        b: 'Rain, car detail, view distance, gauges, mirror and music can be changed from the settings menu.',
      },
      {
        t: 'Controller ready',
        b: 'A gamepad works from the first run, and its buttons and the keys can be changed.',
      },
    ],
    facts: [
      'Engine sounds were recorded with microphones fixed to the real cars.',
      'The Special Edition added support for 3dfx graphics cards, a popular add-on for PC gamers at the time.',
    ],
    studio: 'EA Seattle and EA Canada',
    publisher: 'Electronic Arts',
    released: 'October 1997',
    genre: 'Arcade racing',
    world: 'Closed tracks',
    players:
      '1-2, split screen (not checked on the Mac yet); network in the original (not supported in this port)',
    original: { res: '640 x 480', fps: 'about 64' },
    sources: [
      { t: 'Wikipedia: Need for Speed II', u: 'https://en.wikipedia.org/wiki/Need_for_Speed_II' },
      { t: 'MobyGames: Need for Speed II', u: 'https://www.mobygames.com/game/2045' },
    ],
  },
  check: {
    image: {
      file: 'Need for Speed II SE.iso',
      kind: 'SHA-1',
      value: '07beaf879ce3f5a33c2d96fa4783bf9fad34f751',
      bytes: 592379904,
    },
    programs: [
      { file: 'NFS2SEA.EXE', kind: 'SHA-1', value: 'b71687d01966171bcdd5d653a9beaaf028fc1e2d' },
    ],
  },
} satisfies GameEntry;
