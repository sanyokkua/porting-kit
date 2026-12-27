// SPDX-License-Identifier: MIT
import type { Page } from '@playwright/test';
import sharp from 'sharp';

interface Line {
  text: string;
  color: number[];
  /** How much of the colour covers what is behind it, from 0 to 1. */
  strength: number;
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** The lines of text on the screen inside the elements that a selector finds. */
function linesOf(selector: string): Line[] {
  const lines: Line[] = [];
  const bar = document.querySelector('.top nav')?.getBoundingClientRect();
  for (const container of document.querySelectorAll(selector)) {
    const texts = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
    while (texts.nextNode()) {
      const { currentNode: node } = texts;
      const text = node.nodeValue?.trim();
      if (!text || !node.parentElement?.checkVisibility() || node.parentElement.closest('.vh'))
        continue;
      const shown = getComputedStyle(node.parentElement).color;
      if (!shown.startsWith('rgb')) throw new Error(`cannot read the colour ${shown}`);
      const [r = 0, g = 0, b = 0, alpha = 1] = shown.match(/[\d.]+/g)?.map(Number) ?? [];
      let strength = alpha;
      // A list that scrolls cuts its first and last line, and behind the rest is another surface
      const edge = { top: -Infinity, bottom: Infinity };
      for (let around: Element | null = node.parentElement; around; around = around.parentElement) {
        const { opacity, overflowY } = getComputedStyle(around);
        strength *= Number(opacity);
        if (overflowY === 'auto' || overflowY === 'scroll') {
          const box = around.getBoundingClientRect();
          edge.top = Math.max(edge.top, box.top);
          edge.bottom = Math.min(edge.bottom, box.bottom);
        }
      }
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const { left, top, right, bottom } of range.getClientRects()) {
        const isSeen = left >= 0 && top >= 0 && right <= innerWidth && bottom <= innerHeight;
        // Not what is scrolled away in the list, and not what the bar covers
        const isDrawn = document
          .elementsFromPoint((left + right) / 2, (top + bottom) / 2)
          .includes(node.parentElement);
        const isCut = top < edge.top || bottom > edge.bottom;
        const isCovered =
          bar !== undefined &&
          !container.closest('.top') &&
          bottom > bar.top &&
          top < bar.bottom &&
          right > bar.left &&
          left < bar.right;
        if (isSeen && isDrawn && !isCut && !isCovered) {
          lines.push({ text, color: [r, g, b], strength, left, top, right, bottom });
        }
      }
    }
  }
  return lines;
}

function luminance(color: number[]): number {
  const [r = 0, g = 0, b = 0] = color.map((value) => {
    const part = value / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The contrast of a text, which can be see-through, with one pixel behind it. */
export function contrast(color: number[], strength: number, behind: number[]): number {
  const mixed = behind.map((value, i) => value + ((color[i] ?? 0) - value) * strength);
  const [dark = 0, bright = 0] = [luminance(mixed), luminance(behind)].sort((a, b) => a - b);
  return (bright + 0.05) / (dark + 0.05);
}

/**
 * The contrast of each line of text with the worst pixel behind it, lowest first. The pixels come
 * from a picture of the screen without the text, because no rule can tell what glass shows.
 */
export async function contrasts(page: Page, selector: string) {
  const lines = await page.evaluate(linesOf, selector);
  const png = await page.screenshot({
    scale: 'css',
    animations: 'disabled',
    // Without underlines too: they have the colour of the text
    style:
      '* { -webkit-text-fill-color: transparent !important; text-decoration: none !important }',
  });
  const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return lines
    .map(({ text, color, strength, left, top, right, bottom }) => {
      let ratio = Infinity;
      for (let y = Math.floor(top); y < Math.min(Math.ceil(bottom), info.height); y++) {
        for (let x = Math.floor(left); x < Math.min(Math.ceil(right), info.width); x++) {
          const i = (y * info.width + x) * info.channels;
          ratio = Math.min(ratio, contrast(color, strength, [...data.subarray(i, i + 3)]));
        }
      }
      return { text, ratio: Math.round(ratio * 100) / 100 };
    })
    .sort((a, b) => a.ratio - b.ratio);
}
