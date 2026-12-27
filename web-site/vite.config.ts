// SPDX-License-Identifier: MIT
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from './src/site.ts';

export default defineConfig({
  base: new URL(SITE_URL).pathname,
  // The oldest browsers that get the site; tsconfig's lib keeps newer calls out of the code
  build: { target: ['safari17', 'chrome117', 'firefox117'] },
  plugins: [
    react(),
    {
      name: 'site-name',
      transformIndexHtml: (html) =>
        html
          .replaceAll('%SITE_NAME%', SITE_NAME)
          .replaceAll('%SITE_DESCRIPTION%', SITE_DESCRIPTION),
    },
  ],
  test: {
    environment: 'happy-dom',
    include: ['tests/unit/**/*.test.{ts,tsx}'],
  },
});
