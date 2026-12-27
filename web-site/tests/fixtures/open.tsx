// SPDX-License-Identifier: MIT
import { act, fireEvent, render } from '@testing-library/react';
import { createMemoryRouter, type RouteObject } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { vi } from 'vitest';
import { routes } from '../../src/routes.ts';

/** Draws the site at an address. */
export async function open(address: string, pages: RouteObject[] = routes) {
  const router = createMemoryRouter(pages, { initialEntries: [address] });
  await vi.waitUntil(() => router.state.initialized);
  render(<RouterProvider router={router} />);
  return router;
}

/** A click, and the change of the address that it causes. */
export async function click(element: HTMLElement) {
  await act(async () => {
    fireEvent.click(element);
    await Promise.resolve();
  });
}
