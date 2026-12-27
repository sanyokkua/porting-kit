// SPDX-License-Identifier: MIT
import type { GameEntry } from '../src/data/types.ts';

export default {
  game: {
    port: 'futurama',
    series: 'Futurama',
    title: 'Futurama',
    short: 'Futurama',
    year: 2003,
    platform: 'Xbox',
    genre: 'Platformer',
    status: 'Partly tested',
    text: 'Fry, a broken ship and a very long way home. A platform game that plays like a lost episode.',
    state:
      'The first level and the start of the second have been played. The later levels are not tested.',
    needs: 'Your own disc image, USA Xbox release, or a folder copied from that disc',
    disk: '1.6 GB free while installing, 1.2 GB afterwards',
    also: [],
  },
  info: {
    about: [
      'Futurama is a 3D action platform game based on the animated TV comedy. It looks like the cartoon, with flat colours and outlines, and you run, jump and fight your way through levels set in its colourful world of the far future, full of robots and aliens.',
      'You take turns as different characters. Fry’s levels are mostly about shooting, Bender’s are about jumping across platforms and Leela’s are about hand to hand fighting, with a short part for Dr. Zoidberg. Scenes with the show’s voice actors tie the levels together and carry the story along.',
    ],
    story:
      'Professor Farnsworth sells Planet Express to the scheming Mom, who ends up owning most of Earth and plans to turn the planet into a giant warship. Fry, Bender and Leela set out to stop her.',
    play: [
      'Fry shoots, Bender jumps and climbs, Leela fights with fists',
      'Zoidberg is playable for a short section',
      'Collect items in levels to earn extra lives',
      'Free hidden Nibblers to unlock movie clips and galleries',
      'One player only',
    ],
    adds: [
      {
        t: 'Much sharper picture',
        b: 'The game can be drawn at up to 8 times the Xbox’s detail, and it starts at the best setting for your screen.',
      },
      {
        t: 'Wide screen (experimental)',
        b: '16:9 or your screen’s shape shows more at the sides, but characters far to the side may freeze or slide.',
      },
      {
        t: 'Smoother, clearer image',
        b: 'Smoothing of jagged edges and sharper floors and walls are on from the start.',
      },
      {
        t: 'Light and colour',
        b: 'Optional brighter or warmer looks, colour strength, sharpening and experimental HDR.',
      },
      {
        t: 'Skip logos and movies',
        b: 'Optional settings, off by default, let you skip the logo screens and the two opening movies.',
      },
      {
        t: 'Controller or keyboard',
        b: 'Play with a controller or the keyboard, and open the settings menu over the game at any time.',
      },
    ],
    facts: [
      'The game’s story scenes, about 28 minutes of new animation, were later edited into a film called The Lost Adventure and released with a Futurama DVD in 2008. Show producer David X. Cohen called it the 73rd episode.',
      'The studio had closed by then, so the footage for that film had to be recorded from an Xbox playing the game.',
      'A hidden area in the very first level was only found by a YouTuber in 2019, sixteen years after release.',
      'It sold poorly, and original copies are now rare and expensive.',
    ],
    studio: 'Unique Development Studios',
    publisher: 'Vivendi Universal Games',
    released: 'August 2003',
    genre: '3D platform and shooter',
    world: 'Levels',
    players: '1',
    engine: 'Gamebryo',
    original: { res: '640 x 480', fps: '60' },
    sources: [
      {
        t: 'Wikipedia: Futurama (video game)',
        u: 'https://en.wikipedia.org/wiki/Futurama_(video_game)',
      },
      { t: 'The Infosphere: Futurama video game', u: 'https://theinfosphere.org/FVG' },
    ],
  },
  check: {
    image: {
      file: 'Futurama (USA).iso',
      kind: 'SHA-1',
      value: '104f968c954cbc0e15d2582bf4d5aa1310d0942e',
      bytes: 1281294336,
    },
    programs: [
      { file: 'default.xbe', kind: 'SHA-1', value: 'caa038cecaf1fdcb15dd5ca87d4f494f67df8278' },
    ],
  },
} satisfies GameEntry;
