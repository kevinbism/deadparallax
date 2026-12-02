# DeadParallax

Ultra-lightweight, dependency-free parallax for images and CSS backgrounds — configured entirely with HTML attributes.

```html
<script src="/deadparallax.min.js" defer></script>

<div style="overflow: hidden; height: 60vh">
  <img src="/images/city.webp" alt="" class="deadparallax"
    data-orientation="vertical" data-scale="1.25" data-delay="0.15" data-easing="ease-out"
    style="display: block; width: 100%; height: 100%; object-fit: cover">
</div>
```

| Attribute | Values | Default |
|---|---|---|
| `data-orientation` | `vertical`, `horizontal` | `vertical` |
| `data-scale` | number > 1 (max 3) | `1.2` |
| `data-delay` | seconds, 0 – 2 | `0` |
| `data-easing` | `linear`, `ease`, `ease-in`, `ease-out`, `ease-in-out` | `ease-out` |

Full documentation lives in the website (`docs/index.html`).

## Development

Requires Node 22.12+ and pnpm.

```bash
pnpm install
pnpm exec playwright install   # browsers for the E2E tests and `pnpm art`
pnpm dev          # rebuilds dist/deadparallax.min.js on change + serves the site
pnpm build        # library (dist/) + size report + website (dist-site/)
pnpm build:lib    # dist/deadparallax.min.js and dist/size.json
pnpm build:site   # website, using the built library
pnpm preview      # serve dist-site/
pnpm typecheck
pnpm test         # unit tests (Vitest)
pnpm test:e2e     # browser tests (Playwright) — run `pnpm build:lib` first
pnpm art          # regenerate the original demo artwork (src/site/assets/art)
```

### Layout

```
src/engine/   config, easing, geometry, smoothing (pure) + scheduler, targets, init (DOM)
src/lib/      IIFE entry → dist/deadparallax.min.js
src/site/     website scripts and styles (no framework)
tests/unit/   Vitest, Node environment (engine modules are DOM-free)
tests/e2e/    Playwright specs + fixtures, always against the built file
scripts/      dev server, size report, artwork generator, static test server
```

The site never contains a copy of the library: `vite.site.config.ts` serves/emits `dist/deadparallax.min.js`
unchanged and fills every size figure from `dist/size.json`.

### Languages

The site is in English (`/`, `/docs/`) and Italian (`/it/`, `/it/docs/`). The English HTML is the only source:
translatable elements carry `data-i18n="key"` (inner HTML) or `data-i18n-<attr>="key"` (an attribute, e.g.
`data-i18n-alt`), and `src/site/i18n/it.ts` holds the Italian values. `it/index.html` and `it/docs/index.html` are
stubs the build fills with the translated pages. The build fails on a missing or unused key, so when you change or add
English text, update `it.ts` too. Strings produced by scripts live in `src/site/i18n/ui.ts`.

The header language switch (a button and a menu of links, not a native `<select>`, whose popup browsers close on scroll) stores the choice in `localStorage` (`deadparallax:lang`); an inline script in each page's
`<head>` sends returning visitors to their language before anything renders. Without a stored choice, the requested
page is shown, so English is the default.

### Deploying (Vercel)

`vercel.json` holds the whole setup: `pnpm build`, output `dist-site/`, trailing-slash redirects (the pages use
relative links), long-lived caching for the hashed files in `/assets/`. Import the repository with the root as the
project directory; nothing needs to be set in the dashboard. Canonical and `hreflang` links use the production domain
Vercel exposes at build time (`VERCEL_PROJECT_PRODUCTION_URL`), or `SITE_URL` if set.

## Manual Safari / iOS checklist

Playwright's WebKit is close to Safari but not identical to every release. Before a release, check on real hardware
(macOS Safari and iOS Safari, latest and previous major version):

- [ ] Momentum (inertial) scrolling on iOS: images keep moving smoothly and settle without a jump.
- [ ] Collapsing/expanding the iOS address bar while scrolling causes no visible jump.
- [ ] Background targets: layer stays behind content, rounded corners clip correctly, buttons inside are clickable.
- [ ] Responsive background (demo 03) switches art when rotating the device.
- [ ] Images with `srcset`, `loading="lazy"` start in the right position once decoded.
- [ ] Settings › Accessibility › Motion › Reduce Motion: nothing moves; turning it off resumes without reload.
- [ ] Playground: changing controls updates the image immediately.

## License

[MIT](LICENSE) © 2026 [Kevin Ramirez](https://github.com/kevinbism)
