// SPDX-License-Identifier: MIT
import { PAGES } from '../site.ts';
import type { Platform } from './types.ts';

interface Term {
  t: string;
  b: string;
}

/** One tiny step of a game program, as each machine writes it. */
export interface Machine {
  platform: Platform;
  name: string;
  processor: string;
  disc: string;
  c: string;
  mac: string;
}

export type HowSection = { id: string; title: string; lead?: string; note?: string } & (
  | { kind: 'machines'; machines: Machine[] }
  | {
      kind: 'compare';
      emulator: Term;
      ports: Term;
      legend: { translating: string; playing: string };
    }
  | { kind: 'steps'; steps: Term[]; picture: { name: string; alt: string; caption: string } }
  | { kind: 'cards' | 'terms'; terms: Term[] }
  | { kind: 'links'; links: { text: string; to: string }[] }
);

export const HOW_INTRO: Term = {
  t: 'How an old game becomes a Mac app',
  b: 'A game disc holds a program written for one machine. Your Mac’s processor speaks another language, so it can’t run that program. We translate it once, the way you translate a book, and the result is a normal Mac app. This is called static recompilation.',
};

/** The way of one step from the disc to the Mac. */
export function translation(machine: Machine): { label: string; code: string; text: string }[] {
  return [
    {
      label: `On the disc: ${machine.processor}`,
      code: machine.disc,
      text: `What the ${machine.name} understands`,
    },
    {
      label: 'Translated: C, a common programming language',
      code: machine.c,
      text: 'The same step, written so that any computer can use it',
    },
    {
      label: 'On your Mac: Apple Silicon',
      code: machine.mac,
      text: 'What your Mac understands',
    },
  ];
}

export const HOW: HowSection[] = [
  {
    id: 'one-step',
    kind: 'machines',
    title: 'One tiny step, translated',
    lead: 'A game is millions of tiny steps. This one says “add these two numbers”. It looks different on every machine, and it means the same. Pick a machine.',
    note: 'Simplified example.',
    machines: [
      {
        platform: 'PC',
        name: 'old PC',
        processor: 'Intel x86',
        disc: 'add eax, ecx',
        c: 'eax = eax + ecx;',
        mac: 'add w0, w0, w1',
      },
      {
        platform: 'PlayStation',
        name: 'PlayStation',
        processor: 'MIPS',
        disc: 'addu $v0, $a0, $a1',
        c: 'v0 = a0 + a1;',
        mac: 'add w0, w1, w2',
      },
      {
        platform: 'PlayStation 2',
        name: 'PlayStation 2',
        processor: 'MIPS (Emotion Engine)',
        disc: 'addu $v0, $a0, $a1',
        c: 'v0 = a0 + a1;',
        mac: 'add w0, w1, w2',
      },
      {
        platform: 'Xbox',
        name: 'Xbox',
        processor: 'Intel x86',
        disc: 'add eax, ecx',
        c: 'eax = eax + ecx;',
        mac: 'add w0, w0, w1',
      },
      {
        platform: 'Xbox 360',
        name: 'Xbox 360',
        processor: 'PowerPC',
        disc: 'add r3, r4, r5',
        c: 'r3 = r4 + r5;',
        mac: 'add x0, x1, x2',
      },
    ],
  },
  {
    id: 'not-an-emulator',
    kind: 'compare',
    title: 'Not an emulator',
    emulator: {
      t: 'An emulator',
      b: 'Works like an interpreter who translates every sentence while you talk: it pretends to be the console, every time you play.',
    },
    ports: {
      t: 'Our ports',
      b: 'Work like a translated book: the whole game is translated once, during installation. After that your Mac just runs it.',
    },
    legend: { translating: 'Translating', playing: 'Playing' },
  },
  {
    id: 'installer',
    kind: 'steps',
    title: 'What the installer does',
    lead: 'You see these steps in the installer’s window. Everything happens on your Mac.',
    steps: [
      {
        t: 'Checks the tools',
        b: 'Apple’s free Command Line Tools have to be there. They are the kit that builds apps.',
      },
      {
        t: 'Checks your disc',
        b: 'It recognises the exact edition and refuses any other, so you don’t end up with a broken game.',
      },
      {
        t: 'Copies the game’s files',
        b: 'Cars, levels, music and movies go from your disc image to a folder on your Mac.',
      },
      {
        t: 'Translates the program',
        b: 'Every part of the game’s program is rewritten for your Mac. NFS Underground has 12,948 such parts.',
      },
      {
        t: 'Builds the program',
        b: 'Apple’s tools turn the translation into a program for Apple Silicon.',
      },
      {
        t: 'Makes the app',
        b: 'The program, our helper code and an icon made from your disc become one app in Applications.',
      },
    ],
    picture: {
      name: 'installer-3-build',
      alt: 'The installer window with its list of steps and a progress bar',
      caption: 'NFS Underground takes about 5 minutes on an M1 Pro.',
    },
  },
  {
    id: 'while-you-play',
    kind: 'terms',
    title: 'What happens while you play',
    lead: 'The game still thinks it is on its console. A small layer of our code, called the runtime, answers in place of the hardware.',
    terms: [
      { t: 'Processor', b: 'The translated program, running directly on your Mac' },
      { t: 'Operating system', b: 'macOS: files, saves and timers' },
      { t: 'Graphics chip', b: 'Your Mac’s graphics, at a higher resolution if you like' },
      { t: 'Sound chip', b: 'Recreated in software, through your speakers' },
      { t: 'Controller ports', b: 'Any controller macOS knows, or the keyboard' },
      { t: 'Disc drive', b: 'The files copied from your disc' },
    ],
  },
  {
    id: 'ours-and-yours',
    kind: 'cards',
    title: 'What is ours, and what is yours',
    terms: [
      {
        t: 'In our download',
        b: 'About 6 to 10 MB of tools: the translator, the runtime, the settings menu and the installer. Not one file of the game.',
      },
      {
        t: 'From your disc',
        b: 'The game itself: its program, cars, levels, voices, music and movies. That is why you need your own copy.',
      },
      {
        t: 'What we leave alone',
        b: 'The rules and the speed of the original. Sharper pictures and wide screens are added on top, and options that change how the game plays are off until you choose them.',
      },
    ],
  },
  {
    id: 'words',
    kind: 'terms',
    title: 'Words you will meet',
    terms: [
      {
        t: 'Disc image',
        b: 'A copy of a game disc: one file, or a set of files that belong together.',
      },
      {
        t: 'Installer',
        b: 'A small app that checks your disc image and builds the game on your Mac.',
      },
      {
        t: 'Port',
        b: 'A game made to run on another machine than its own. Ours run on the Mac.',
      },
      {
        t: 'Open source',
        b: 'Everyone may read the code of our ports, change it and share it.',
      },
      {
        t: 'GitHub',
        b: 'The website where our installers and their code are kept. You can report a problem there.',
      },
      {
        t: 'Partly tested',
        b: 'We played only some parts, for example the first chapters or single races. Other parts may have faults that we have not found yet.',
      },
      {
        t: 'Resolution',
        b: 'How many dots make up the picture. More dots, sharper picture. Old consoles drew about 640 by 480; a 4K screen shows 3840 by 2160.',
      },
      {
        t: 'Frames per second',
        b: 'How many pictures you see each second. 30 is what many old games used; 60 looks smoother.',
      },
      { t: 'Anti-aliasing', b: 'Smooths the little stair steps on slanted edges.' },
      {
        t: 'Anisotropic filtering',
        b: 'Keeps roads and floors sharp far ahead of you, where they used to turn to mush.',
      },
      { t: 'Bloom', b: 'A soft glow around bright things such as lamps and the sun.' },
      {
        t: 'Wide screen',
        b: 'Old games were made for square TVs. In most games the wide view shows more at the sides instead of stretching the picture.',
      },
      {
        t: 'Runtime',
        b: 'Our layer of code that answers when the game asks its old console for something.',
      },
    ],
  },
  {
    id: 'next',
    kind: 'links',
    title: 'Ready to try one?',
    links: [
      { text: 'Choose a game', to: '/' },
      { text: 'How to install', to: `/${PAGES.install}/` },
    ],
  },
];
