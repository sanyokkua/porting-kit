// SPDX-License-Identifier: MIT
import type { GameEntry } from '../src/data/types.ts';

export default {
  game: {
    port: 'hp7-dh-part2',
    series: 'Harry Potter',
    title: 'Harry Potter and the Deathly Hallows – Part 2',
    short: 'Deathly Hallows 2',
    year: 2011,
    platform: 'Xbox 360',
    genre: 'Adventure',
    status: 'Partly tested',
    text: 'The last battle, from the vaults of Gringotts to the streets of Hogsmeade.',
    state:
      'Gringotts was played. The missions after it and Challenge Mode have not been played by hand.',
    needs: 'Your own disc image, USA Xbox 360 release, or a folder copied from that disc',
    disk: '7 GB free while installing',
    also: ['8', '7'],
  },
  info: {
    about: [
      'The last film’s story as a third-person action game. You move forward through one battle after another, hiding behind cover and firing spells at Death Eaters, Snatchers and giants. Each face button holds a spell, and pressing it twice brings up a second one. Harry can also Apparate, vanishing from one spot to appear at another.',
      'Harry is not the only hero you control. At different points you play Ron, Hermione, Neville, Ginny, Seamus, Professor McGonagall and Mrs Weasley. The game is shorter and more direct than earlier ones, with no side missions to wander off into.',
    ],
    story:
      'Harry, Ron and Hermione hunt the last of Voldemort’s secrets, a search that leads from Gringotts bank back to Hogwarts.',
    play: [
      'Duel from behind cover',
      'Press a button twice for a second spell',
      'Apparate around the battlefield as Harry',
      'Play as eight different characters',
    ],
    adds: [
      {
        t: 'Wider screens',
        b: '16:10, 21:9, 32:9 or your screen’s shape show more of the world; films and the main menu stay 16:9.',
      },
      {
        t: 'Up to 5x detail',
        b: 'Draws at up to five times the original resolution, 2x by default; 4x and 5x are not tested.',
      },
      {
        t: '60 fps option',
        b: 'Play can run at 60 at the same game speed; busy places can drop, mostly at 3x and above.',
      },
      {
        t: 'Picture settings',
        b: 'Smoother edges, sharpening, ready-made picture looks, brightness, contrast, gamma and color.',
      },
      { t: 'Skip any film', b: 'Press B to skip a film, even the first time you see it.' },
      {
        t: 'Guided installer',
        b: 'An installer app builds the game from your own disc. A menu over the game holds the settings.',
      },
    ],
    facts: [
      'The game came out worldwide alongside the final film in July 2011.',
      'It was the last game by EA Bright Light, a British studio that EA closed soon after.',
    ],
    studio: 'EA Bright Light',
    publisher: 'Electronic Arts',
    released: 'July 2011',
    genre: 'Action shooter with spells',
    world: 'Levels, one after another',
    players: '1',
    engine: 'EA Bright Light’s own engine',
    original: { res: '1152 x 720', fps: '30' },
    sources: [
      {
        t: 'Wikipedia: Deathly Hallows Part 2 (game)',
        u: 'https://en.wikipedia.org/wiki/Harry_Potter_and_the_Deathly_Hallows_%E2%80%93_Part_2_(video_game)',
      },
      {
        t: 'GameSpot: EA Bright Light closure',
        u: 'https://gamespot.com/articles/ea-bright-light-shuttered-report/1100-6348279/',
      },
      {
        t: 'EA news',
        u: 'https://ea.com/en-ca/news/harry-potter-and-the-deathly-hallows-part-2-videogame-available-worldwide',
      },
    ],
  },
  check: {
    image: {
      file: 'Harry Potter and the Deathly Hallows - Part 2 (USA) (En,Fr,De,Es,It).iso',
      kind: 'SHA-1',
      value: 'ac65d5a512d8c24aeeeffcabed540940b62b9243',
      bytes: 7838695424,
    },
    programs: [
      {
        file: 'default.xex',
        kind: 'SHA-256',
        value: '885309ad787514674f35673287c74db0b2aced1906f2b4b962ec34ff3e247357',
      },
    ],
  },
} satisfies GameEntry;
