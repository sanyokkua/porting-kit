// SPDX-License-Identifier: MIT
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { nextTheme, toggleTheme, watchTheme } from '../../src/lib/theme.ts';

const FOLLOW = 'light dark';

const meta = () => document.querySelector<HTMLMetaElement>('meta[name=color-scheme]')?.content;

function systemIs(scheme: 'light' | 'dark') {
  vi.stubGlobal('matchMedia', () => ({ matches: scheme === 'dark' }));
}

beforeEach(() => {
  document.head.innerHTML = `<meta name="color-scheme" content="${FOLLOW}">`;
});

afterEach(() => {
  vi.unstubAllGlobals();
});

test.each([
  [FOLLOW, false, { meta: 'dark', store: 'dark' }],
  ['dark', false, { meta: FOLLOW, store: null }],
  ['light', true, { meta: FOLLOW, store: null }],
  [FOLLOW, true, { meta: 'light', store: 'light' }],
  ['dark', true, { meta: 'light', store: 'light' }],
])('from "%s", system dark: %s', (now, systemDark, next) => {
  expect(nextTheme(now, systemDark)).toEqual(next);
});

test('the choice is stored, and forgotten when it is what the system shows', () => {
  systemIs('light');
  const setItem = vi.fn();
  const removeItem = vi.fn();
  vi.stubGlobal('localStorage', { setItem, removeItem });
  toggleTheme();
  expect(meta()).toBe('dark');
  expect(setItem).toHaveBeenCalledWith('theme', 'dark');
  toggleTheme();
  expect(meta()).toBe(FOLLOW);
  expect(removeItem).toHaveBeenCalledWith('theme');
});

test('the theme switches when storage is blocked', () => {
  systemIs('light');
  const blocked = () => {
    throw new DOMException('blocked', 'SecurityError');
  };
  vi.stubGlobal('localStorage', { setItem: blocked, removeItem: blocked });
  toggleTheme();
  expect(meta()).toBe('dark');
  toggleTheme();
  expect(meta()).toBe(FOLLOW);
});

test('a choice made in another tab is followed', () => {
  watchTheme();
  window.dispatchEvent(new StorageEvent('storage', { key: 'theme', newValue: 'dark' }));
  expect(meta()).toBe('dark');
  window.dispatchEvent(new StorageEvent('storage', { key: 'other', newValue: 'light' }));
  expect(meta()).toBe('dark');
  window.dispatchEvent(new StorageEvent('storage', { key: 'theme', newValue: null }));
  expect(meta()).toBe(FOLLOW);
  window.dispatchEvent(new StorageEvent('storage', { key: 'theme', newValue: 'dark' }));
  window.dispatchEvent(new StorageEvent('storage', { key: null, newValue: null }));
  expect(meta(), 'all storage cleared').toBe(FOLLOW);
});
