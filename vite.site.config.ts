import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { dedent, escapeHtml, highlight } from './src/site/highlight.ts';

const root = import.meta.dirname;
const LIBRARY = resolve(root, 'dist/deadparallax.min.js');
const SIZE = resolve(root, 'dist/size.json');
const FILE_NAME = 'deadparallax.min.js';

interface Size {
  raw: number;
  gzip: number;
  brotli: number;
  budgetGzip: number;
}

const readLibrary = (): Buffer => {
  if (!existsSync(LIBRARY)) throw new Error('dist/deadparallax.min.js is missing — run `pnpm build:lib` first.');
  return readFileSync(LIBRARY);
};

const formatKb = (bytes: number): string => (bytes / 1024).toFixed(2);

/**
 * Wires the real library artifact into the website:
 *  - dev: serves dist/deadparallax.min.js (rebuilt by scripts/dev.mjs) and reloads on change,
 *  - build: emits the exact same bytes next to the pages,
 *  - HTML: replaces `{{dp:raw|gzip|brotli|…}}` placeholders with measured numbers.
 */
const libraryArtifact = (): Plugin => ({
  name: 'deadparallax-library-artifact',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      if (!req.url?.split('?')[0]?.endsWith(`/${FILE_NAME}`)) return next();
      res.setHeader('Content-Type', 'text/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.end(readLibrary());
    });
    server.watcher.add(LIBRARY);
    server.watcher.on('change', (file) => {
      if (resolve(file) === LIBRARY) server.ws.send({ type: 'full-reload' });
    });
  },
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: FILE_NAME, source: readLibrary() });
  },
  transformIndexHtml: {
    order: 'pre',
    handler(html) {
      const size = JSON.parse(readFileSync(SIZE, 'utf8')) as Size;
      const values: Record<string, string> = {
        raw: formatKb(size.raw),
        gzip: formatKb(size.gzip),
        brotli: formatKb(size.brotli),
        'raw-bytes': String(size.raw),
        'gzip-bytes': String(size.gzip),
        'brotli-bytes': String(size.brotli),
        budget: formatKb(size.budgetGzip),
        'budget-used': String(Math.round((size.gzip / size.budgetGzip) * 100)),
      };
      return html.replace(/\{\{dp:([a-z-]+)\}\}/g, (_match, key: string) => {
        const value = values[key];
        if (value === undefined) throw new Error(`Unknown size placeholder {{dp:${key}}}`);
        return value;
      });
    },
  },
});

/**
 * Turns `<template data-snippet data-lang="html" data-title="…">raw code</template>`
 * into an escaped, highlighted, copyable code block at build time.
 * Authoring snippets as raw markup keeps them readable and impossible to mis-escape.
 */
const snippets = (): Plugin => ({
  name: 'deadparallax-snippets',
  transformIndexHtml: {
    order: 'pre',
    handler: (html) =>
      html.replace(/<template data-snippet([^>]*)>([\s\S]*?)<\/template>/g, (_match, attributes: string, body: string) => {
        const attr = (name: string) => new RegExp(`data-${name}="([^"]*)"`).exec(attributes)?.[1];
        const lang = attr('lang') ?? 'html';
        const title = attr('title') ?? lang.toUpperCase();
        const id = attr('id');
        return (
          `<figure class="code"${id ? ` id="${id}"` : ''}>` +
          `<figcaption class="code__head"><span class="code__title">${escapeHtml(title)}</span>` +
          `<button type="button" class="copy-btn" data-copy>Copy</button></figcaption>` +
          `<pre class="code__body"><code class="lang-${lang}">${highlight(dedent(body), lang)}</code></pre></figure>`
        );
      }),
  },
});

export default defineConfig({
  root,
  base: './',
  plugins: [snippets(), libraryArtifact()],
  build: {
    outDir: 'dist-site',
    emptyOutDir: true,
    target: ['es2020', 'safari14'],
    rollupOptions: {
      input: {
        main: resolve(root, 'index.html'),
        docs: resolve(root, 'docs/index.html'),
      },
    },
  },
});
