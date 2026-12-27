// SPDX-License-Identifier: MIT
import type { GameEntry } from '../src/data/types.ts';

export default {
  game: {
    port: 'kung-fu-panda',
    series: 'Kung Fu Panda',
    title: 'Kung Fu Panda',
    short: 'Kung Fu Panda',
    year: 2008,
    platform: 'Xbox 360',
    genre: 'Adventure',
    status: 'Partly tested',
    text: 'Po fights his way from daydream to Dragon Warrior, one dumpling at a time.',
    state:
      'Level 1 and the beginning of level 2 have been played. Later levels and multiplayer are not tested.',
    needs:
      'Your own disc image, English and French (USA, Europe) Xbox 360 release, or a folder copied from that disc',
    disk: '5.5 GB free while installing',
    also: [],
  },
  info: {
    about: [
      'Kung Fu Panda is a friendly action game based on the DreamWorks film, made so that children and newcomers can pick it up easily. You play Po, a big panda, and punch, kick and belly flop your way through crowds of enemies and big bosses.',
      'Between the fights you cross tightropes and moving platforms and keep your balance. Coins you collect buy stronger moves, more health and new outfits. Later you can also play as Master Shifu and the Furious Five, and there is a multiplayer mode with its own small games.',
    ],
    story:
      'A clumsy panda who dreams of kung fu is named the Dragon Warrior. He then has to face Tai Lung, a dangerous fighter who has escaped from prison and wants the Dragon Scroll.',
    play: [
      'Fight groups of enemies and bosses with kung fu combos',
      'Balance across tightropes and moving platforms',
      'Spend coins on new moves, more health and outfits',
      'Shifu and the Furious Five become playable',
      'Couch multiplayer with fights and mini games',
    ],
    adds: [
      {
        t: 'Sharper picture',
        b: 'Draws up to 5 times the original detail; 3 times (4K) is checked in the first level, 4 and 5 times are not tested.',
      },
      {
        t: 'Screen shapes',
        b: 'Pick your screen’s shape, 16:10 or very wide 21:9 and 32:9 to see more of the world without stretching.',
      },
      {
        t: 'Cleaner image',
        b: 'Optional smoothing of jagged edges and sharper surfaces, both left at the original setting until you change them.',
      },
      {
        t: 'Light and shadow',
        b: 'Optional soft shading in corners (off by default), longer detail distance, and control over the glow and sun rays.',
      },
      {
        t: 'Picture looks',
        b: 'Choose ready made colour styles or adjust brightness, contrast and colour yourself.',
      },
      {
        t: 'Controller or keyboard',
        b: 'Play with a controller or a keyboard with your own keys, with one settings menu over the game.',
      },
    ],
    facts: [
      'Po is not voiced by Jack Black here as in the films, but by Mick Wingert.',
      'Unlike the film’s Po, the game’s Po already knows some kung fu at the start, so you can fight right away.',
      'The game won the 2009 Annie Award, a major animation prize, for best animated video game.',
    ],
    studio: 'Luxoflux',
    publisher: 'Activision',
    released: 'June 2008',
    genre: 'Action platform game',
    world: 'Levels',
    players: '1, or up to 4 in the multiplayer mode (not tested on the Mac)',
    original: { res: '1280 x 720', fps: 'up to 60' },
    sources: [
      {
        t: 'Wikipedia: Kung Fu Panda (video game)',
        u: 'https://en.wikipedia.org/wiki/Kung_Fu_Panda_(video_game)',
      },
      { t: 'Wikipedia: Mick Wingert', u: 'https://en.wikipedia.org/wiki/Mick_Wingert' },
      {
        t: 'Co-Optimus: Kung Fu Panda co-op review',
        u: 'https://www.co-optimus.com/review/241/page/1/Kung_Fu_Panda_Co-Op_Review.html',
      },
    ],
  },
  check: {
    image: {
      file: 'DreamWorks Kung Fu Panda (USA, Europe) (En,Fr).iso',
      kind: 'SHA-1',
      value: '8884f89a1b8abc1618adae28cfaffc773012daad',
      bytes: 7835492352,
    },
    programs: [
      {
        file: 'default.xex',
        kind: 'SHA-256',
        value: 'a44941640f84b266ff2f2a7ab0dc58b2daa44222214e62bf1077f772ca247211',
      },
    ],
  },
} satisfies GameEntry;
