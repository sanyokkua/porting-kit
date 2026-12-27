// SPDX-License-Identifier: MIT
import { expect, test } from 'vitest';
import { bytes, day, gameTitle, megabytes } from '../../src/lib/format.ts';
import { ENTRIES } from '../fixtures/games.ts';

test('a day is the same in every time zone', () => {
  expect(day('2026-12-24')).toBe('24 Dec 2026');
  expect(day('2027-01-01')).toBe('1 Jan 2027');
});

test('sizes', () => {
  expect(megabytes(7_346_000)).toBe('7.3 MB');
  expect(megabytes(13_000_000)).toBe('13.0 MB');
  expect(bytes(1_383_661_568)).toBe('1,383,661,568 bytes');
});

test('the title of a page names the platform, which tells versions apart', () => {
  expect(gameTitle(ENTRIES['beta-one'].game)).toBe('Beta One (Xbox) for Mac');
});
