// SPDX-License-Identifier: MIT
import type { GameEntry, Port } from '../../src/data/types.ts';

export const PORTS: Port[] = [
  { id: 'pair', repo: 'pair-port' },
  { id: 'single', repo: null },
];

const info: GameEntry['info'] = {
  about: ['A game about testing.'],
  play: ['Run the tests'],
  adds: [{ t: 'Sharper picture', b: 'More dots.' }],
  facts: ['It does not exist.'],
  studio: 'Studio',
  publisher: 'Publisher',
  released: 'May 2001',
  genre: 'Racing',
  original: { res: '640 x 480', fps: null },
  sources: [{ t: 'Example', u: 'https://example.com/game' }],
};

const game: GameEntry['game'] = {
  port: 'pair',
  series: 'Beta',
  title: 'Beta One',
  short: 'One',
  year: 2001,
  platform: 'Xbox',
  genre: 'Racing',
  status: 'Playable',
  text: 'The first one.',
  state: 'Playable.',
  needs: 'Your own disc image',
  also: [],
};

const sha1 = '0123456789'.repeat(4);
const sha256 = '01234567'.repeat(8);

export const ENTRIES = {
  'beta-one': {
    game,
    info,
    check: {
      image: { file: 'Beta One.iso', kind: 'SHA-1', value: sha1, bytes: 1000 },
      programs: [{ file: 'default.xbe', kind: 'SHA-1', value: sha1 }],
    },
  },
  'beta-zero': {
    game: { ...game, title: 'Beta Zero', short: 'Zero', year: 1999 },
    info,
    check: { programs: [{ file: 'default.xbe', kind: 'SHA-1', value: sha1 }] },
  },
  'alpha-xbox360': {
    game: {
      ...game,
      port: 'single',
      series: 'Alpha',
      title: 'Alpha',
      short: 'Alpha',
      year: 2005,
      platform: 'Xbox 360',
      status: 'In development',
      next: 'beta-one',
    },
    info,
    check: { programs: [{ file: 'default.xex', kind: 'SHA-256', value: sha256 }] },
  },
} satisfies Record<string, GameEntry>;
