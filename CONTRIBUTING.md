# Contributing to DeadParallax

Contributions are welcome: bug reports, fixes, documentation improvements and translations.

## Before you start

- For bugs, [open an issue](https://github.com/kevinbism/deadparallax/issues) with the browser and version, a minimal
  HTML example and what you expected to happen.
- For new features or larger changes, open an issue first so the idea can be discussed before you spend time on it. The
  library is intentionally small: features that grow the bundle or add a JavaScript API need a strong reason.

## Local setup

Requires Node 22.12 or later and [pnpm](https://pnpm.io/) (npm and Yarn are not supported).

```bash
pnpm install
pnpm exec playwright install   # browsers for the end-to-end tests
pnpm dev                       # rebuilds the library on change and serves the website
```

Other useful commands:

```bash
pnpm build       # library and website
pnpm typecheck
pnpm test        # unit tests
pnpm test:e2e    # browser tests; run `pnpm build:lib` first, they use the built file
```

## Guidelines

- **No runtime dependencies** and no frontend frameworks, in the library or in the website.
- **Keep the public contract.** The library configures itself from HTML attributes only: no exports, no globals, no
  listeners or observers on pages without `.deadparallax` elements. The build fails if this is broken.
- **Mind the size.** The minified file must stay within the 5 KB gzip budget; `pnpm build:lib` writes the current size
  to `dist/size.json`.
- **Add tests.** Logic changes need unit tests (`tests/unit/`); behaviour visible in the browser needs an end-to-end
  test (`tests/e2e/`).
- **Never edit generated sizes or copies of the library.** The website uses the built file and fills in every size
  figure automatically.
- **Translations.** The website is in English and Italian. When you add or change English text in the website, update
  `src/site/i18n/it.ts` too; the build fails on a missing or unused translation key.
- **Code style.** TypeScript in strict mode. Format with [Prettier](https://prettier.io/) using the repository's
  `.prettierrc.json`.

## Commits and pull requests

- Use [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `docs:`, `refactor:`, `test:`,
  `chore:`, with an optional scope, for example `fix(i18n): ...`.
- Keep each pull request focused on one change, and describe what it changes and how you tested it.
- Before opening it, make sure `pnpm typecheck`, `pnpm test` and `pnpm build` pass. If you touched the library, run the
  end-to-end tests as well.
- Changes to scrolling behaviour should also be checked on a real Safari or iOS device when possible.

By contributing, you agree that your contributions are licensed under the MIT License.
