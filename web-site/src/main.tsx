// SPDX-License-Identifier: MIT
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
// This one can draw at once (flushSync), which the picture viewer needs
import { RouterProvider } from 'react-router/dom';
import { watchTheme } from './lib/theme.ts';
import { routes } from './routes.ts';
import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/components.css';
import './styles/overview.css';
import './styles/game.css';
import './styles/guide.css';

const root = document.getElementById('root');
if (!root) throw new Error('index.html has no #root');

watchTheme();
const router = createBrowserRouter(routes, { basename: import.meta.env.BASE_URL });

// Draw once, when the code of the first page is there
if (!router.state.initialized) {
  await new Promise<void>((resolve) => {
    const stop = router.subscribe((state) => {
      if (!state.initialized) return;
      stop();
      resolve();
    });
  });
}

createRoot(root).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
