import { existsSync, readFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { addCsp } from './src/site/csp.ts';
import { dedent, escapeHtml, highlight } from './src/site/highlight.ts';
import { it } from './src/site/i18n/it.ts';
import { describePage, localizeHtml, PAGES, type Locale } from './src/site/i18n/localize.ts';
import { uiString } from './src/site/i18n/ui.ts';
import { addSeo, robotsTxt, sitemapXml, type Project } from './src/site/seo.ts';

const root = import.meta.dirname;
const LIBRARY = resolve(root, 'dist/deadparallax.min.js');
const SIZE = resolve(root, 'dist/size.json');
const FILE_NAME = 'deadparallax.min.js';
/** English source of every page; the other locales are generated from these. */
const SOURCES = PAGES.map((page) => resolve(root, page, 'index.html'));
const PRODUCTION_HOST = process.env.VERCEL_PROJECT_PRODUCTION_URL;
/**
 * Production origin for canonical/hreflang links, Open Graph, schema.org, sitemap and robots.txt
 * (all need absolute URLs): `SITE_URL`, else the Vercel production domain at build time, else the
 * current production site. Preview deployments also point at production: that is the canonical copy.
 */
const SITE_URL = (process.env.SITE_URL ?? (PRODUCTION_HOST ? `https://${PRODUCTION_HOST}` : 'https://deadparallax.vercel.app')).replace(/\/+$/, '');

const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')) as {
  version: string;
  license: string;
  author: { name: string; url: string };
  repository: { url: string };
};
const PROJECT: Project = {
  name: 'DeadParallax',
  version: pkg.version,
  authorName: pkg.author.name,
  authorUrl: pkg.author.url,
  repositoryUrl: pkg.repository.url.replace(/^git\+/, '').replace(/\.git$/, ''),
  license: pkg.license,
};

/** Site-root files for crawlers, emitted by the build (and served in dev). */
const SEO_FILES: Record<string, string> = { 'sitemap.xml': sitemapXml(SITE_URL), 'robots.txt': robotsTxt(SITE_URL) };

const pageOf = (filename: string) => describePage(relative(root, filename));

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

const formatKb = (bytes: number, locale: Locale): string =>
  new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false }).format(bytes / 1024);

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
    handler(html, ctx) {
      const { locale } = pageOf(ctx.filename);
      const size = JSON.parse(readFileSync(SIZE, 'utf8')) as Size;
      const values: Record<string, string> = {
        raw: formatKb(size.raw, locale),
        gzip: formatKb(size.gzip, locale),
        brotli: formatKb(size.brotli, locale),
        'raw-bytes': String(size.raw),
        'gzip-bytes': String(size.gzip),
        'brotli-bytes': String(size.brotli),
        budget: formatKb(size.budgetGzip, locale),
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
    handler: (html, ctx) => {
      const copy = uiString(pageOf(ctx.filename).locale, 'copy');
      return html.replace(/<template data-snippet([^>]*)>([\s\S]*?)<\/template>/g, (_match, attributes: string, body: string) => {
        const attr = (name: string) => new RegExp(`data-${name}="([^"]*)"`).exec(attributes)?.[1];
        const lang = attr('lang') ?? 'html';
        const title = attr('title') ?? lang.toUpperCase();
        const id = attr('id');
        return (
          `<figure class="code"${id ? ` id="${id}"` : ''}>` +
          `<figcaption class="code__head"><span class="code__title">${escapeHtml(title)}</span>` +
          `<button type="button" class="copy-btn" data-copy>${copy}</button></figcaption>` +
          `<pre class="code__body"><code class="lang-${lang}">${highlight(dedent(body), lang)}</code></pre></figure>`
        );
      });
    },
  },
});

/**
 * Localised pages. The English HTML is the source: `it/index.html` and
 * `it/docs/index.html` are stubs whose content is replaced by their English
 * page translated with `src/site/i18n/it.ts` (see src/site/i18n/localize.ts).
 * Runs first, so translated snippet titles and `{{dp:…}}` tokens are handled
 * by the plugins after it. Also adds the SEO tags of each page (src/site/seo.ts),
 * read from its translated title and description, and emits sitemap.xml and robots.txt.
 */
const i18n = (): Plugin => {
  const used = new Set<string>();
  return {
    name: 'deadparallax-i18n',
    configureServer(server) {
      // A change to an English page also changes its translated copies.
      server.watcher.add(SOURCES);
      server.watcher.on('change', (file) => {
        if (SOURCES.includes(resolve(file))) server.ws.send({ type: 'full-reload' });
      });
      server.middlewares.use((req, res, next) => {
        const source = SEO_FILES[req.url?.split('?')[0]?.slice(1) ?? ''];
        if (source === undefined) return next();
        res.setHeader('Content-Type', req.url?.includes('.xml') ? 'application/xml; charset=utf-8' : 'text/plain; charset=utf-8');
        res.end(source);
      });
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        const { locale, page } = pageOf(ctx.filename);
        const source = locale === 'en' ? html : readFileSync(resolve(root, page, 'index.html'), 'utf8');
        const localized = localizeHtml(source, { locale, page, dict: it, usedKeys: used });
        return addSeo(localized, { locale, page, siteUrl: SITE_URL, project: PROJECT });
      },
    },
    generateBundle() {
      for (const [fileName, source] of Object.entries(SEO_FILES)) this.emitFile({ type: 'asset', fileName, source });
    },
    buildEnd(error) {
      if (error) return;
      const unused = Object.keys(it).filter((key) => !used.has(key));
      if (unused.length) this.error(`Unused translations in src/site/i18n/it.ts: ${unused.join(', ')}`);
    },
  };
};

/**
 * Content Security Policy `<meta>` with the hashes of each built page's inline scripts (src/site/csp.ts).
 * Build only: the dev server injects inline styles and scripts of its own (HMR).
 */
const csp = (): Plugin => ({
  name: 'deadparallax-csp',
  apply: 'build',
  transformIndexHtml: { order: 'post', handler: (html) => addCsp(html) },
});

export default defineConfig({
  root,
  base: './',
  plugins: [i18n(), snippets(), libraryArtifact(), csp()],
  build: {
    outDir: 'dist-site',
    emptyOutDir: true,
    target: ['es2020', 'safari14'],
    rollupOptions: {
      input: {
        main: resolve(root, 'index.html'),
        docs: resolve(root, 'docs/index.html'),
        it: resolve(root, 'it/index.html'),
        itDocs: resolve(root, 'it/docs/index.html'),
      },
    },
  },
});
