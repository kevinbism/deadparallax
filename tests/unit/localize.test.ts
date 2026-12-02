import { describe, expect, it } from 'vitest';
import { describePage, localizeHtml, rebaseAssetUrls, relativeUrl } from '../../src/site/i18n/localize.ts';

const SWITCH =
  '<div data-lang-switch><button aria-expanded="false"><span data-lang-current>English</span></button>' +
  '<ul hidden><li><a data-lang-link="en" lang="en">English</a></li><li><a data-lang-link="it" lang="it">Italiano</a></li></ul></div>';

/** A minimal page; every real page has the language switch, so it is added unless the body has one. */
const page = (body: string, head = '') =>
  `<!doctype html>\n<html lang="en">\n  <head>\n    <meta charset="utf-8" />${head}\n  </head>\n  <body>${
    body.includes('data-lang-switch') ? body : body + SWITCH
  }</body>\n</html>`;

const dict = {
  title: 'Titolo con <code>codice</code>',
  outer: 'Esterno <span class="x">annidato</span>',
  alt: 'Testo "alternativo"',
  label: 'Etichetta',
};

describe('describePage', () => {
  it('maps file paths to page and locale', () => {
    expect(describePage('index.html')).toEqual({ locale: 'en', page: '' });
    expect(describePage('docs\\index.html')).toEqual({ locale: 'en', page: 'docs/' });
    expect(describePage('it/index.html')).toEqual({ locale: 'it', page: '' });
    expect(describePage('it/docs/index.html')).toEqual({ locale: 'it', page: 'docs/' });
  });

  it('accepts directory paths with or without a trailing slash', () => {
    expect(describePage('')).toEqual({ locale: 'en', page: '' });
    expect(describePage('it')).toEqual({ locale: 'it', page: '' });
    expect(describePage('it\\docs')).toEqual({ locale: 'it', page: 'docs/' });
    expect(describePage('docs/')).toEqual({ locale: 'en', page: 'docs/' });
  });

  it('rejects unknown pages', () => {
    expect(() => describePage('blog/index.html')).toThrow(/Unknown site page/);
  });
});

describe('relativeUrl', () => {
  it('walks up from the source directory', () => {
    expect(relativeUrl('', 'it/')).toBe('./it/');
    expect(relativeUrl('it/', '')).toBe('../');
    expect(relativeUrl('docs/', 'it/docs/')).toBe('../it/docs/');
    expect(relativeUrl('it/docs/', 'docs/')).toBe('../../docs/');
  });
});

describe('localizeHtml', () => {
  it('replaces inner HTML, including elements with nested tags of the same name', () => {
    const html = localizeHtml(
      page('<h1 data-i18n="title">Title</h1><span class="a" data-i18n="outer">Outer <span>nested</span> text</span><span>after</span>'),
      { locale: 'it', page: '', dict },
    );
    expect(html).toContain('<h1>Titolo con <code>codice</code></h1>');
    expect(html).toContain('<span class="a">Esterno <span class="x">annidato</span></span><span>after</span>');
  });

  it('translates and escapes attributes', () => {
    const html = localizeHtml(page('<img src="/a.webp" alt="Alt" data-i18n-alt="alt"><template data-snippet data-title="T" data-i18n-data-title="label"></template>'), {
      locale: 'it',
      page: '',
      dict,
    });
    expect(html).toContain('<img src="/a.webp" alt="Testo &quot;alternativo&quot;">');
    expect(html).toContain('<template data-snippet data-title="Etichetta">');
  });

  it('throws on a missing key', () => {
    expect(() => localizeHtml(page('<p data-i18n="nope">x</p>'), { locale: 'it', page: '', dict })).toThrow(/Missing translation for "nope"/);
  });

  it('keeps English content, strips every marker and records used keys', () => {
    const used = new Set<string>();
    const html = localizeHtml(page('<p data-i18n="title">Title <b data-i18n="label">x</b></p><img alt="A" data-i18n-alt="alt">'), {
      locale: 'en',
      page: '',
      dict: {},
      usedKeys: used,
    });
    expect(html).not.toContain('data-i18n');
    expect(html).toContain('<p>Title <b>x</b></p><img alt="A">');
    expect([...used].sort()).toEqual(['alt', 'label', 'title']);
  });

  it('sets the language, the switch links, the current language and the redirect map', () => {
    const html = localizeHtml(page(''), { locale: 'it', page: 'docs/', dict });
    expect(html).toContain('<html lang="it">');
    expect(html).toContain('<a data-lang-link="en" lang="en" href="../../docs/">English</a>');
    expect(html).toContain('<a data-lang-link="it" lang="it" href="./" aria-current="page">Italiano</a>');
    expect(html).toContain('<span data-lang-current>Italiano</span>');
    expect(html).toContain('{"en":"../../docs/"}');
    expect(html).not.toContain('rel="canonical"');
  });

  it('finds links formatted over several lines, attributes in any order', () => {
    const markup = `<div
            class="lang-switch"
            data-lang-switch
          >
            <button type="button">
              <span
                data-lang-current
              >English</span>
            </button>
            <ul hidden>
              <li><a
                lang="en"
                data-lang-link="en"
              >
                English
              </a></li>
              <li><a data-lang-link="it"
                lang="it">Italiano</a></li>
            </ul>
          </div>`;
    const html = localizeHtml(page(markup), { locale: 'it', page: '', dict });
    expect(html).toMatch(/<a\s+lang="en"\s+data-lang-link="en"\s*href="\.\.\/">\s+English\s+<\/a>/);
    expect(html).toMatch(/<a data-lang-link="it"\s+lang="it" href="\.\/" aria-current="page">Italiano<\/a>/);
    expect(html).toMatch(/data-lang-current\s+>Italiano<\/span>/);
  });

  it('fails when the language switch is missing or incomplete', () => {
    const bare = '<!doctype html>\n<html lang="en"><head><meta charset="utf-8" /></head><body></body></html>';
    expect(() => localizeHtml(bare, { locale: 'en', page: '', dict })).toThrow(/no data-lang-switch menu/);
    const partial = '<div data-lang-switch><span data-lang-current></span><ul><li><a data-lang-link="en">English</a></li></ul></div>';
    expect(() => localizeHtml(page(partial), { locale: 'en', page: '', dict })).toThrow(/no link for: it/);
    const unknown = SWITCH.replace('data-lang-link="it"', 'data-lang-link="fr"');
    expect(() => localizeHtml(page(unknown), { locale: 'en', page: '', dict })).toThrow(/Unknown locale link "fr"/);
    const nameless = SWITCH.replace(' data-lang-current', '');
    expect(() => localizeHtml(page(nameless), { locale: 'en', page: '', dict })).toThrow(/no data-lang-current/);
  });

  it('adds canonical and hreflang links when the production origin is known', () => {
    const html = localizeHtml(page(''), { locale: 'en', page: 'docs/', dict, siteUrl: 'https://example.com' });
    expect(html).toContain('<link rel="canonical" href="https://example.com/docs/" />');
    expect(html).toContain('<link rel="alternate" hreflang="it" href="https://example.com/it/docs/" />');
    expect(html).toContain('<link rel="alternate" hreflang="x-default" href="https://example.com/docs/" />');
  });
});

describe('rebaseAssetUrls', () => {
  it('moves relative assets one level up and leaves page links alone', () => {
    const html = rebaseAssetUrls(
      '<link href="./src/site.css"><img src="../src/a.webp" srcset="./a-1.webp 1x, ./a-2.webp 2x">' +
        '<a href="./">h</a><a href="./docs/#bg">d</a><a href="../#demos">x</a><a href="#top">t</a>' +
        '<a href="./deadparallax.min.js" download>dl</a><link rel="icon" href="/favicon.svg">',
    );
    expect(html).toBe(
      '<link href="../src/site.css"><img src="../../src/a.webp" srcset="../a-1.webp 1x, ../a-2.webp 2x">' +
        '<a href="./">h</a><a href="./docs/#bg">d</a><a href="../#demos">x</a><a href="#top">t</a>' +
        '<a href="../deadparallax.min.js" download>dl</a><link rel="icon" href="/favicon.svg">',
    );
  });

  it('does not touch code inside snippet templates', () => {
    const snippet = '<template data-snippet data-lang="html"><img src="./x.webp"></template>';
    expect(rebaseAssetUrls(snippet)).toBe(snippet);
  });
});
