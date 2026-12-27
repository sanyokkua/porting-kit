// SPDX-License-Identifier: MIT
import { expect, test } from 'vitest';
import { PORTS as WRITTEN_PORTS } from '../../games/_ports.ts';
import { checkContent, checkText, loadEntries } from '../../scripts/content.ts';
import { GAMES, PORTS, gameBySlug, loadDetails } from '../../src/data/games.ts';
import { HELP, HELP_INTRO } from '../../src/data/help.ts';
import { HOW, HOW_INTRO, translation } from '../../src/data/how.ts';
import type { Game } from '../../src/data/types.ts';

function game(slug: string): Game {
  const found = gameBySlug(slug);
  if (!found) throw new Error(`no game ${slug}`);
  return found;
}

test('the real content has no problem', async () => {
  expect(checkContent(await loadEntries(), WRITTEN_PORTS)).toEqual([]);
});

test('every game file and port reaches the site', async () => {
  const slugs = Object.keys(await loadEntries());
  expect(GAMES.map((g) => g.slug).sort()).toEqual(slugs.sort());
  expect(PORTS).toEqual(WRITTEN_PORTS);
});

// These two name real games on purpose: their installer refuses what works for the other PC games
test('High Stakes for PC names its patch and says that a CD image is not enough', () => {
  const { needs, notice } = game('need-for-speed-high-stakes-pc');
  expect(needs).toMatch(/^Your disc alone is not enough\..*VEG’s Modern Patch.*checksum/);
  expect(notice).toMatch(/game folder.*patch/);
});

test('Porsche Unleashed for PC says that only one 3.5 program is accepted', async () => {
  const slug = 'need-for-speed-porsche-unleashed-pc';
  const { needs, notice } = game(slug);
  expect(needs).toMatch(/^Your disc alone is not enough\./);
  expect(needs).toMatch(/version 3\.5.*Porsche\.exe.*checksum.*disc image into this folder/);
  expect(notice).toMatch(/game folder.*3\.5/);
  expect((await loadDetails(slug)).check.programs).toHaveLength(1);
});

test('an unknown slug is no game', async () => {
  expect(gameBySlug('no-such-game')).toBeUndefined();
  await expect(loadDetails('no-such-game')).rejects.toThrow('no-such-game');
});

test('the details of a game are loaded by its slug', async () => {
  const entries = await loadEntries();
  const slug = GAMES[0]?.slug ?? '';
  const details = await loadDetails(slug);
  expect(Object.keys(details)).toEqual(['info', 'check']);
  expect(entries[slug]).toMatchObject(details);
});

test('the help and how texts are clean', () => {
  expect(checkText('help.ts', [HELP_INTRO, HELP])).toEqual([]);
  expect(checkText('how.ts', [HOW_INTRO, HOW])).toEqual([]);
});

test('a machine step is shown on the disc, in C and on the Mac', () => {
  const steps = translation({
    platform: 'PC',
    name: 'old PC',
    processor: 'Intel x86',
    disc: 'add eax, ecx',
    c: 'eax = eax + ecx;',
    mac: 'add w0, w0, w1',
  });
  expect(steps.map((step) => step.code)).toEqual([
    'add eax, ecx',
    'eax = eax + ecx;',
    'add w0, w0, w1',
  ]);
  expect(steps[0]).toMatchObject({
    label: 'On the disc: Intel x86',
    text: 'What the old PC understands',
  });
});
