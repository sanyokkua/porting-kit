// SPDX-License-Identifier: MIT
import type { GameEntry } from '../src/data/types.ts';

export default {
  game: {
    port: 'nfs-classics-pc',
    series: 'Need for Speed',
    title: 'Need for Speed: High Stakes',
    short: 'High Stakes',
    year: 1999,
    platform: 'PC',
    genre: 'Racing',
    status: 'Partly tested',
    text: 'The PC version of High Stakes, with car damage, a career and chases on both sides of the law.',
    state: 'Races were played and saved. The career and tournaments to the end are not tested.',
    needs:
      'Your disc alone is not enough. You need a game folder (the folder of the installed game) with VEG’s Modern Patch, made by a fan. Its nfs4.exe must have the checksum we list',
    notice: 'Needs a game folder with a fan patch',
    disk: '1.5 GB free while installing',
    also: ['4', 'road challenge'],
  },
  info: {
    about: [
      'High Stakes is about racing with something to lose. Cars now get damaged: crashes change how they look and how they drive, and repairs cost money. You race on roads in North America and Europe, in either direction, by day or night, sometimes in bad weather.',
      'The PC version has a career mode with tiers of events, where prize money pays for your cars. In High Stakes races the winner takes the loser’s car. Police chases return, and you can play either side. It also includes the tracks from Hot Pursuit.',
    ],
    play: [
      'Damage affects both looks and handling',
      'Career mode with tiers of events and prize money',
      'High Stakes races: the winner takes the loser’s car',
      'Chase or be chased, with roadblocks and spike strips',
      'Includes nine extra tracks from Hot Pursuit',
    ],
    adds: [
      {
        t: 'Sharper picture',
        b: 'The game is drawn at three times the original 640 x 480 by default; you can choose one to four times.',
      },
      {
        t: 'Widescreen races',
        b: 'Races fill a 16:9 screen by default and show more at the sides, in split screen too; 16:10 and 4:3 can be chosen.',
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
        t: 'High detail from the start',
        b: 'New players start with the game’s high graphics details.',
      },
      {
        t: 'Controller ready',
        b: 'A gamepad works from the first run, and its buttons and the keys can be changed.',
      },
    ],
    facts: [
      'The team spent a lot of time persuading car makers to let their cars get dented in a game.',
      'Computer Gaming World named the PC version its racing game of the year.',
      'Police radio chatter is spoken in the language of the country where you are racing.',
    ],
    studio: 'EA Seattle',
    publisher: 'Electronic Arts',
    released: 'June 1999',
    genre: 'Arcade racing',
    world: 'Closed tracks',
    players:
      '1-2, split screen (two controllers not tested on the Mac yet); up to 8 over a network in the original (not supported in this port)',
    original: { res: '640 x 480', fps: '64 or more' },
    sources: [
      {
        t: 'Wikipedia: Need for Speed: High Stakes',
        u: 'https://en.wikipedia.org/wiki/Need_for_Speed:_High_Stakes',
      },
      { t: 'MobyGames: High Stakes', u: 'https://www.mobygames.com/game/979' },
    ],
  },
  check: {
    image: {
      file: 'Need for Speed - High Stakes (USA) (En,Es).bin',
      kind: 'SHA-1',
      value: '8d3e182025bd43d230e8976740447232a230224c',
      bytes: 707164080,
      note: 'The CD image alone does not work: you need the installed game with VEG’s Modern Patch.',
    },
    programs: [
      {
        file: 'nfs4.exe, with VEG’s Modern Patch',
        kind: 'SHA-1',
        value: '42de6dfda4a5f86d7b83474bb4f64af8fa5e1b98',
      },
    ],
  },
} satisfies GameEntry;
