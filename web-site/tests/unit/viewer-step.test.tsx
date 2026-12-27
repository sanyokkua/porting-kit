// SPDX-License-Identifier: MIT
import { act, cleanup, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { scrollKey, useViewer } from '../../src/lib/hooks.ts';
import { click, open } from '../fixtures/open.tsx';

vi.mock('../../src/data/games.ts', () => import('../fixtures/all-games.ts'));

// The dialog itself is tested in a browser
function Page() {
  const viewer = useViewer();
  return (
    <>
      <button
        type="button"
        onClick={(event) => {
          viewer.open(2, event.currentTarget);
        }}
      >
        Picture
      </button>
      <button type="button" onClick={viewer.close}>
        Close
      </button>
      <button
        type="button"
        onClick={() => {
          viewer.move(3);
        }}
      >
        Next
      </button>
      <output>{viewer.start ?? 'closed'}</output>
    </>
  );
}

afterEach(cleanup);

const button = (name: string) => screen.getByRole('button', { name });
const shown = () => screen.getByRole('status').textContent;
const start = () => open('/?q=nfs', [{ path: '/', Component: Page }]);

test('the viewer is one step in the history, also after a double click', async () => {
  const router = await start();
  const page = router.state.location;

  await act(async () => {
    button('Picture').click();
    button('Picture').click();
    await Promise.resolve();
  });
  expect(shown()).toBe('2');
  expect(router.state.location).toMatchObject({ pathname: '/', search: '?q=nfs' });
  // The page behind keeps its place
  expect(scrollKey(router.state.location)).toBe(scrollKey(page));
  expect(document.activeElement?.textContent).toBe('Picture');

  await click(button('Close'));
  expect(router.state.location.key).toBe(page.key);
  expect(shown()).toBe('closed');
});

test('Back right after the click does not block the next one', async () => {
  const router = await start();
  await act(async () => {
    button('Picture').click();
    await router.navigate(-1);
  });
  expect(shown()).toBe('closed');
  await click(button('Picture'));
  expect(shown()).toBe('2');
});

test('the step remembers the picture that is shown, and stays one step', async () => {
  const router = await start();
  const page = router.state.location;
  await click(button('Picture'));
  await click(button('Next'));
  expect(shown()).toBe('3');
  expect(router.state.historyAction).toBe('REPLACE');
  // The page behind keeps its place
  expect(scrollKey(router.state.location)).toBe(scrollKey(page));
  await click(button('Close'));
  expect(router.state.location.key).toBe(page.key);
});
