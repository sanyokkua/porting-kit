// SPDX-License-Identifier: MIT
import { expect, test } from 'vitest';
import { contrast } from '../e2e/contrast.ts';

const WHITE = [255, 255, 255];
const BLACK = [0, 0, 0];

test('the contrast of WCAG', () => {
  expect(contrast(WHITE, 1, BLACK)).toBeCloseTo(21);
  expect(contrast(BLACK, 1, WHITE)).toBeCloseTo(21);
  expect(contrast([118, 118, 118], 1, WHITE)).toBeCloseTo(4.54, 2);
});

test('a see-through text takes on what is behind it', () => {
  expect(contrast(BLACK, 0, WHITE)).toBeCloseTo(1);
  // Black at half strength on white is the gray 127.5
  expect(contrast(BLACK, 0.5, WHITE)).toBeCloseTo(contrast([127.5, 127.5, 127.5], 1, WHITE));
});
