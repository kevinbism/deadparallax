// Minimal static server for the E2E tests (no dependencies).
// Serves the built library (dist/) and the test fixtures.
import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const port = Number(process.env.PORT ?? 4321);
const allowed = ['dist', 'tests/e2e/fixtures'].map((dir) => join(root, dir) + sep);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
};

createServer((req, res) => {
  const path = normalize(join(root, decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname)));
  let size = 0;
  try {
    size = statSync(path).isFile() ? statSync(path).size : 0;
  } catch {
    size = 0;
  }
  if (!size || !allowed.some((dir) => path.startsWith(dir))) {
    res.writeHead(404).end('Not found');
    return;
  }
  res.writeHead(200, {
    'Content-Type': types[extname(path)] ?? 'application/octet-stream',
    'Content-Length': size,
    'Cache-Control': 'no-store',
  });
  createReadStream(path).pipe(res);
}).listen(port, () => console.log(`test server on http://localhost:${port}`));
