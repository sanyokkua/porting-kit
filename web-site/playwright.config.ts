// SPDX-License-Identifier: MIT
import { defineConfig, devices } from '@playwright/test';
import { SITE_URL } from './src/site.ts';
import { checkBuild } from './tests/e2e/build.ts';

// Once, not again in every worker
if (process.env['TEST_WORKER_INDEX'] === undefined) checkBuild();

const PORT = '4183';
const ADDRESS = `http://127.0.0.1:${PORT}${new URL(SITE_URL).pathname}`;
const MINUTE = 60_000;
/**
 * GitHub's job ends after 20 minutes: a site that hangs has to fail before that, or there is no
 * report. A busy Mac needs more time: the first page of Firefox took over 90 seconds there.
 * A test that passes does not wait for any of these.
 */
const LIMITS = process.env['CI']
  ? { maxFailures: 10, globalTimeout: 12 * MINUTE, timeout: 1.5 * MINUTE, expect: 10_000 }
  : { maxFailures: 0, globalTimeout: 0, timeout: 4 * MINUTE, expect: 30_000 };
const DESKTOP = { viewport: { width: 1440, height: 900 } };
/** Every game, instead of one of each kind: one browser is enough. */
const EVERY = /@every/;
const PHONE = /(phone|a11y|viewer)\.spec\.ts/;
const NOT_PHONE = /phone\.spec\.ts/;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: process.env['CI'] !== undefined,
  workers: 3,
  maxFailures: LIMITS.maxFailures,
  globalTimeout: LIMITS.globalTimeout,
  timeout: LIMITS.timeout,
  expect: { timeout: LIMITS.expect },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: ADDRESS,
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'node tests/e2e/server.ts',
    env: { PORT },
    url: ADDRESS,
  },
  projects: [
    {
      name: 'chromium',
      testIgnore: NOT_PHONE,
      use: { ...devices['Desktop Chrome'], ...DESKTOP },
    },
    {
      name: 'webkit',
      testIgnore: NOT_PHONE,
      grepInvert: EVERY,
      use: { ...devices['Desktop Safari'], ...DESKTOP },
    },
    {
      name: 'firefox',
      testIgnore: NOT_PHONE,
      grepInvert: EVERY,
      use: { ...devices['Desktop Firefox'], ...DESKTOP },
    },
    {
      name: 'iphone',
      testMatch: PHONE,
      grepInvert: EVERY,
      use: { ...devices['iPhone 15'] },
    },
    {
      name: 'pixel',
      testMatch: PHONE,
      use: { ...devices['Pixel 7'] },
    },
  ],
});
