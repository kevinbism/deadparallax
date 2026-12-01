# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

DeadParallax: a dependency-free, auto-initialising parallax library (`dist/deadparallax.min.js`, a single minified IIFE) configured only through HTML attributes (`class="deadparallax"`, `data-orientation`, `data-scale`, `data-delay`, `data-easing`), plus a framework-free demo/docs website that consumes the *built* library. pnpm only; no frontend frameworks.

## Commands

```bash
pnpm build:lib      # vite build -c vite.lib.config.ts → dist/deadparallax.min.js, then scripts/report-size.mjs → dist/size.json
pnpm build:site     # site → dist-site/ (requires build:lib first: it reads dist/)
pnpm build          # both
pnpm dev            # scripts/dev.mjs: lib build in watch mode + site dev server
pnpm preview        # serve dist-site/
pnpm typecheck      # tsc --noEmit (TypeScript 7, strict + noUncheckedIndexedAccess + exactOptionalPropertyTypes)
pnpm test           # Vitest unit tests (Node env)
pnpm test:e2e       # Playwright, 5 projects (chromium, firefox, webkit, mobile-safari, mobile-chrome)
pnpm art            # regenerate demo artwork (Playwright Chromium rasterises procedural SVG → WebP)
```

Single tests:

```bash
pnpm vitest run tests/unit/smoothing.test.ts -t "144 Hz"
pnpm exec playwright test --project=webkit -g "many mixed"
```

- E2E always runs against the **built** file: run `pnpm build:lib` after any change in `src/engine` or `src/lib` before Playwright. The Playwright `webServer` is `scripts/serve-test.mjs`, which only serves `dist/` and `tests/e2e/fixtures/`.
- Do not run the full `pnpm test:e2e` suite yourself (it takes minutes); the user runs it in their terminal. Run single targeted specs when needed.
- There is intentionally no benchmark tooling; don't add one. Bundle size reporting (`dist/size.json`, budget 5 KB gzip) is the only performance metric.

## Architecture

### Library (`src/engine/`, entry `src/lib/index.ts`)

- Pure, DOM-free modules (unit-tested in Node): `config.ts` (attribute parsing/validation/clamping: scale (1, 3], default 1.2; delay [0, 2] s, default 0; easing default `ease-out`; strict `Number()` parsing, so `"0.2s"` is invalid), `easing.ts` (CSS-exact cubic-bezier presets), `geometry.ts` (progress through viewport → offset within ±(scale−1)·size/2), `smoothing.ts`.
- `smoothing.ts` is the key design: delay/easing is a **superposition of eased steps** stamped with absolute timestamps (each change stamped at the midpoint of its frame interval), so motion is identical at 60/120/144 Hz and settles exactly `delay` s after the last change. Don't replace it with per-frame lerp or restart-a-tween-each-frame (both are refresh-rate dependent).
- DOM modules: `scheduler.ts` (one shared rAF loop; runs only while `tick` returns true → zero frames when idle), `targets.ts` (target setup), `init.ts` (observers + per-frame read phase then write phase).
- Two target modes, chosen by tag: `<img>` gets the transform directly; any other element is a **background target**: the library inserts `<div aria-hidden data-deadparallax-layer>` (clip box, `z-index:-1`) with a moving inner layer, copies computed `background-image/size/position/repeat` to it, sets inline `background-image:none` on the host (original inline value kept in `item.inline`), plus `position:relative` (if static) and `isolation:isolate`. On viewport resize, all background hosts are re-read in one batch so media-query/`image-set()` backgrounds stay responsive.
- `<img>` targets are measured with their own transform applied; the untransformed box is recovered by inverting translate+scale (`item.x/y/s` = what is currently in the DOM). Because browsers quantise geometry (Firefox: 1/60 px), `init.ts` applies a 0.1 px `DEAD_BAND` on target changes; without it the feedback loop keeps the animation from going idle.
- Triggers only schedule a frame: capturing passive `scroll` on `document` (covers nested scrollers), `resize`, `ResizeObserver`, `IntersectionObserver` (`rootMargin 25%`, defines the active set; `will-change` only on active items), `MutationObserver` on the four `data-*` attributes (live reconfiguration, used by the playground), reduced-motion `matchMedia` (reduce → no transform at all).
- Public contract: no exports, nothing on `window`, elements are scanned once at startup (late-added elements are ignored by design), zero listeners/observers when no `.deadparallax` exists. `vite.lib.config.ts` has an `artifactGuard` plugin that fails the build on extra chunks, runtime imports, exports or a top-level `var/let/const` global.

### Website (`index.html`, `docs/index.html`, `src/site/`)

- Both pages load the library as a classic `<script src="./deadparallax.min.js" defer>` (Vite's "can't be bundled without type=module" warning is expected). Never add a hand-maintained copy of the library or hand-typed size numbers.
- `vite.site.config.ts` plugins:
  - `libraryArtifact`: serves `dist/deadparallax.min.js` in dev, emits it byte-identical in the build, and replaces `{{dp:raw|gzip|brotli|raw-bytes|gzip-bytes|brotli-bytes|budget|budget-used}}` tokens in HTML from `dist/size.json` (unknown keys throw).
  - `snippets`: `<template data-snippet data-lang="html|css|text" data-title="…">raw code</template>` becomes an escaped, highlighted, copyable code block at build time (`src/site/highlight.ts`, also used by the playground at runtime). The regex stops at the first `>`, so `data-title` must not contain `<` or `>`.
- The playground (`src/site/playground.ts`) only writes `data-*` attributes on `#pg-target`; the library reacts through its MutationObserver, and the snippet is read back from the live element.
- Artwork lives in `src/site/assets/art/` (Vite-processed, referenced relatively, e.g. `./src/site/assets/art/…` from `index.html`, `../src/site/assets/art/…` from docs). It is original and generated by `scripts/render-art.mjs` (WebP q0.95, each width rasterised natively from the SVG). Because the parallax enlarges images, `sizes`/`image-set()` are written for the painted size (object-fit cover overflow × `data-scale` × DPR), not the frame size; keep them in sync when changing a frame, scale or artwork.
- Design tokens are in `src/site/styles/tokens.css` (always dark; muted reds; `--color-accent-text` for small accent text, for contrast). Fonts are self-hosted via `@fontsource` packages imported in `styles/site.css`.
- Background-target CSS note: overlays meant to sit above the moving layer but below content must use `::after` with `z-index:-1` (the layer is inserted as first child, so `::before` would paint under it).
