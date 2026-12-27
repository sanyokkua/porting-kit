// SPDX-License-Identifier: MIT
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { CopyButton } from '../../src/components/CopyButton.tsx';

const SUM = '6a9335758f8faa1bd9e910eb4db40b5aa279e968';

function show() {
  render(
    <p>
      <b>SHA-1</b> <span>{SUM}</span> <CopyButton text={SUM} label="Copy the checksum" />
    </p>,
  );
  return screen.getByRole('button', { name: 'Copy the checksum' });
}

const click = (button: HTMLElement) =>
  act(() => {
    fireEvent.click(button);
    return Promise.resolve();
  });

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  getSelection()?.removeAllRanges();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test('success is said aloud, then the button is ready again', async () => {
  const writeText = vi.fn(() => Promise.resolve());
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  const button = show();
  await click(button);
  expect(writeText).toHaveBeenCalledWith(SUM);
  expect(button.textContent).toBe('Copied');
  expect(screen.getByRole('status').textContent).toBe('Copied');
  act(() => {
    vi.runAllTimers();
  });
  expect(button.textContent).toBe('Copy');
  expect(screen.getByRole('status').textContent).toBe('');
});

test('a second click starts the time again and is said aloud again', async () => {
  vi.stubGlobal('navigator', { clipboard: { writeText: () => Promise.resolve() } });
  const button = show();
  await click(button);
  const first = screen.getByRole('status').firstChild;
  act(() => {
    vi.advanceTimersByTime(1500);
  });
  await click(button);
  expect(screen.getByRole('status').firstChild).not.toBe(first);
  act(() => {
    vi.advanceTimersByTime(1500);
  });
  expect(button.textContent).toBe('Copied');
  act(() => {
    vi.advanceTimersByTime(1000);
  });
  expect(button.textContent).toBe('Copy');
});

test.each([
  ['a rejecting clipboard', { clipboard: { writeText: () => Promise.reject(new Error('no')) } }],
  ['no clipboard', {}],
])('with %s the text is selected', async (_, navigator) => {
  vi.stubGlobal('navigator', navigator);
  const button = show();
  await click(button);
  expect(button.textContent).toBe('Selected, press ⌘C');
  expect(screen.getByRole('button', { name: /Selected, press ⌘C.*Copy the checksum/ })).toBe(
    button,
  );
  expect(screen.getByRole('status').textContent).toBe('Selected, press Command C to copy');
  expect(getSelection()?.toString()).toBe(SUM);
});
