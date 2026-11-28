import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, resolve, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { BookingStore } from './store.js';

const port = Number(process.env.PORT) || 3000;
const apiKey = process.env.API_KEY || null;
const store = new BookingStore({ file: process.env.DATA_FILE || null });
const api = createApp({ store, apiKey, log: (line) => console.log(line) });

// In production the same process serves the built React app from client/dist.
const STATIC_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '../../client/dist');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.json': 'application/json',
};

async function serveStatic(req, res) {
  const { pathname } = new URL(req.url, 'http://localhost');
  let file = resolve(STATIC_DIR, '.' + decodeURIComponent(pathname));
  if (file !== STATIC_DIR && !file.startsWith(STATIC_DIR + sep)) { res.writeHead(403); res.end(); return; }
  try {
    if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
  } catch {
    file = join(STATIC_DIR, 'index.html'); // single-page app fallback
  }
  try {
    const body = await readFile(file);
    const immutable = file.includes(`${sep}assets${sep}`);
    res.writeHead(200, {
      'Content-Type': TYPES[extname(file)] || 'application/octet-stream',
      'Cache-Control': immutable ? 'public, max-age=31536000, immutable' : 'no-cache',
    });
    res.end(body);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Client not built. Run "npm run build" first, or use "npm run dev".');
  }
}

const server = createServer((req, res) => {
  const path = req.url.split('?')[0];
  if (path.startsWith('/api/') || path === '/health' || req.method !== 'GET') return api(req, res);
  return serveStatic(req, res);
});

server.listen(port, () => {
  console.log(`Booking Studio running on http://localhost:${port}`);
  if (!apiKey) console.log('API_KEY is not set: write endpoints are open. Set API_KEY in production.');
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
