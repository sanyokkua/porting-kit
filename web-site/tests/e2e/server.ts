// SPDX-License-Identifier: MIT
// Serves dist/ the way GitHub Pages does, for the browser tests.
import { readdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, relative } from 'node:path';
import { SITE_URL } from '../../src/site.ts';

const DIST = join(import.meta.dirname, '../../dist');
const BASE = new URL(SITE_URL).pathname;
/** Another font for the whole site, as on a computer without Apple's: E2E_FONT=Verdana */
const FONT = process.env['E2E_FONT'];
const TYPES: Record<string, string> = {
  '.avif': 'image/avif',
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.xml': 'application/xml',
};

// Only what is listed here is served, so no address leads out of dist/
const files = new Set(
  readdirSync(DIST, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(DIST, join(entry.parentPath, entry.name))),
);

const server = createServer((request, response) => {
  // Put together, not resolved: "//" would be read as the start of a host
  const { pathname, search } = new URL(`http://localhost${request.url ?? '/'}`);

  const send = async (status: number, file: string) => {
    let body = await readFile(join(DIST, file));
    if (FONT && file.endsWith('.css')) {
      body = Buffer.from(body.toString().replace('--f:', `--f:${FONT},`));
    }
    response.writeHead(status, {
      'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream',
      'Cache-Control': 'max-age=600',
    });
    response.end(body);
  };

  const path = `${pathname}/`.startsWith(BASE) ? pathname.slice(BASE.length) : undefined;
  if (path !== undefined && files.has(path)) return void send(200, path);
  if (path !== undefined && files.has(join(path, 'index.html'))) {
    if (pathname.endsWith('/')) return void send(200, join(path, 'index.html'));
    response.writeHead(301, { Location: `${pathname}/${search}` });
    return void response.end();
  }
  void send(404, '404.html');
});

server.listen(Number(process.env['PORT']), '127.0.0.1');
