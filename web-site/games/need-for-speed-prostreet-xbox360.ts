// SPDX-License-Identifier: MIT
import type { GameEntry } from '../src/data/types.ts';

export default {
  game: {
    port: 'nfs-prostreet',
    series: 'Need for Speed',
    title: 'Need for Speed: ProStreet',
    short: 'ProStreet',
    year: 2007,
    platform: 'Xbox 360',
    genre: 'Racing',
    status: 'Playable',
    text: 'Racing goes legal: race days with grip, speed, drift and drag, and damage that you see and feel.',
    state:
      'Grip, drag, drift and speed events work, but only the start of the career has been played. Not yet played from start to finish.',
    needs: 'Your own disc image, USA Xbox 360 release, or a folder copied from that disc',
    disk: '7 GB free while installing, 5.3 GB afterwards',
    also: [],
  },
  info: {
    about: [
      'Unlike the earlier street racing games, this one moves to organised race days on closed tracks, many of them real circuits. You play Ryan Cooper, a driver moving from the street scene to official events, trying to beat the champions known as Kings.',
      'There are four main event types: grip races around a circuit, drag races in a straight line, drift events scored for sliding, and very fast speed runs. Crashes matter, because your car can be damaged or wrecked and repairs cost money. You can tune and reshape your car between events.',
    ],
    story:
      'Ryan Cooper, a former street racer, competes in showdown events to defeat the Kings and earn the title of Street King.',
    play: [
      'Grip, drag, drift and speed events.',
      'Cars take damage and need paid repairs.',
      'Many tracks are real-world racing circuits.',
      'Body shaping affects how the car performs.',
      'Handling is more realistic than earlier games, with optional assists.',
    ],
    adds: [
      {
        t: '60 frames a second',
        b: 'Optional smoother motion at the same race speed; the original 30 is the default.',
      },
      {
        t: 'Higher resolution',
        b: 'Draws the game at up to 5 times the console’s size, with optional smoother edges and sharper roads.',
      },
      {
        t: 'Wide screens',
        b: '16:10, 21:9 and 32:9 screens are filled without stretching, while menus and films stay 16:9.',
      },
      {
        t: 'Colour and effects',
        b: 'Ready-made looks such as Warm or Classic, plus controls for colour, glow and motion blur.',
      },
      { t: 'Farther detail', b: 'Detailed models can be kept visible farther ahead.' },
      {
        t: 'Controllers and keys',
        b: 'Controller vibration and a keyboard with keys you can change.',
      },
    ],
    facts: [
      'It was the first Need for Speed made mainly for high definition consoles.',
      'Its new driving physics drew on data recorded at a Porsche test track in Leipzig, Germany.',
      'The sound of the Nissan GT-R was put together from recordings of other cars.',
    ],
    studio: 'EA Black Box',
    publisher: 'Electronic Arts',
    released: 'November 2007',
    genre: 'Track racing',
    world: 'Closed tracks',
    players: '1-2, split screen (two controllers not tested on the Mac); no online play',
    original: { res: '1280 x 720', fps: '30' },
    sources: [
      { t: 'Wikipedia', u: 'https://en.wikipedia.org/wiki/Need_for_Speed:_ProStreet' },
      {
        t: 'Xbox Wire',
        u: 'https://news.xbox.com/en-us/2007/10/23/demo-need-for-speed-prostreet/',
      },
    ],
  },
  check: {
    image: {
      file: 'Need for Speed - ProStreet (USA) (En,Es).iso',
      kind: 'SHA-1',
      value: '94b78a9dd319b3ddf5c896142a06b718f6c1cf07',
      bytes: 7835492352,
    },
    programs: [
      {
        file: 'default.xex',
        kind: 'SHA-256',
        value: '4f8b623a2a1ed06555b57da4e70411574ac962bce4b81bb100629ecc518275c2',
      },
    ],
  },
} satisfies GameEntry;
