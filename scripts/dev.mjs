// Development: rebuilds the real library artifact on change and serves the site.
// The site always loads dist/deadparallax.min.js — never the TypeScript source.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { build, createServer } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const reportSize = () =>
  execFileSync(process.execPath, [fileURLToPath(new URL('./report-size.mjs', import.meta.url))], { stdio: 'inherit' });

const watcher = await build({
  root,
  configFile: fileURLToPath(new URL('../vite.lib.config.ts', import.meta.url)),
  logLevel: 'warn',
  build: { watch: {} },
});

await new Promise((resolve) => {
  watcher.on('event', (event) => {
    if (event.code === 'END') {
      reportSize();
      resolve();
    } else if (event.code === 'ERROR') {
      console.error(event.error);
      event.result?.close();
    }
  });
});

const server = await createServer({
  root,
  configFile: fileURLToPath(new URL('../vite.site.config.ts', import.meta.url)),
});
await server.listen();
server.printUrls();
