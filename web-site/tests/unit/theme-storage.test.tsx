// SPDX-License-Identifier: MIT
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, expect, test, vi } from 'vitest';
import { TopBar } from '../../src/components/TopBar.tsx';

afterEach(() => {
  vi.unstubAllGlobals();
});

test('the theme button works when the browser blocks storage', () => {
  document.head.innerHTML = '<meta name="color-scheme" content="light dark">';
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  const blocked = () => {
    throw new DOMException('blocked', 'SecurityError');
  };
  vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked, removeItem: blocked });
  render(<TopBar />, { wrapper: MemoryRouter });

  const theme = () => document.querySelector<HTMLMetaElement>('meta[name=color-scheme]')?.content;
  const button = screen.getByRole('button', { name: 'Switch between light and dark' });
  fireEvent.click(button);
  expect(theme()).toBe('dark');
  fireEvent.click(button);
  expect(theme()).toBe('light dark');
});
