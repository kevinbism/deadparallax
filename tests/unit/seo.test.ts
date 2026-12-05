import { describe, expect, it } from 'vitest';
import { addSeo, readPageMeta, robotsTxt, sitemapXml, structuredData, type Project } from '../../src/site/seo.ts';

const project: Project = {
  name: 'DeadParallax',
  version: '1.2.3',
  authorName: 'Author',
  authorUrl: 'https://example.org/author',
  repositoryUrl: 'https://example.org/repo',
  license: 'MIT',
};
const site = 'https://example.com';

const head = (title: string, description: string) =>
  `<html lang="x"><head>\n    <meta charset="utf-8" />\n    <title>${title}</title>\n    <meta\n      name="description"\n      content="${description}"\n    />\n    <meta name="theme-color" content="#000" />\n  </head><body></body></html>`;

/** The JSON-LD graph embedded in a page. */
const graphOf = (html: string): Record<string, unknown>[] => {
  const json = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)?.[1];
  if (!json) throw new Error('no JSON-LD');
  return (JSON.parse(json) as { '@graph': Record<string, unknown>[] })['@graph'];
};

describe('readPageMeta', () => {
  it('reads and decodes the title and a multi-line description', () => {
    expect(readPageMeta(head('A &amp; B', 'Say &quot;hi&quot; {{dp:gzip}} KB'))).toEqual({
      title: 'A & B',
      description: 'Say "hi" {{dp:gzip}} KB',
    });
  });

  it('fails without a title or a description', () => {
    expect(() => readPageMeta('<meta name="description" content="x">')).toThrow(/no <title>/);
    expect(() => readPageMeta('<title>x</title>')).toThrow(/no <meta name="description"/);
  });
});

describe('addSeo', () => {
  it('adds canonical, hreflang, Open Graph and Twitter tags after the description', () => {
    const html = addSeo(head('Documentazione', 'Come integrare'), { locale: 'it', page: 'docs/', siteUrl: site, project });
    expect(html).toMatch(/content="Come integrare"\n    \/>\n    <link rel="canonical" href="https:\/\/example.com\/it\/docs\/" \/>/);
    expect(html).toMatch(/<\/script>\n    <meta name="theme-color"/);
    expect(html).toContain('<link rel="alternate" hreflang="en" href="https://example.com/docs/" />');
    expect(html).toContain('<link rel="alternate" hreflang="it" href="https://example.com/it/docs/" />');
    expect(html).toContain('<link rel="alternate" hreflang="x-default" href="https://example.com/docs/" />');
    expect(html).toContain('<meta property="og:title" content="Documentazione" />');
    expect(html).toContain('<meta property="og:description" content="Come integrare" />');
    expect(html).toContain('<meta property="og:url" content="https://example.com/it/docs/" />');
    expect(html).toContain('<meta property="og:locale" content="it_IT" />');
    expect(html).toContain('<meta property="og:locale:alternate" content="en_US" />');
    expect(html).toContain('<meta property="og:image" content="https://example.com/og-it.jpg" />');
    expect(html).toContain('<meta property="og:image:alt" content="Logo di DeadParallax');
    expect(html).toContain('<meta name="twitter:card" content="summary_large_image" />');
    expect(html).toContain('<meta name="twitter:image" content="https://example.com/og-it.jpg" />');
  });

  it('escapes attribute values and keeps JSON-LD inert inside <script>', () => {
    const html = addSeo(head('Say &quot;hi&quot; &lt;/script&gt;', 'd'), { locale: 'en', page: '', siteUrl: site, project });
    expect(html).toContain('<meta property="og:title" content="Say &quot;hi&quot; &lt;/script&gt;" />');
    expect(html.match(/<\/script>/g)).toHaveLength(1);
    const page = graphOf(html).find((node) => node['@type'] === 'WebPage');
    expect(page?.name).toBe('Say "hi" </script>');
  });

  it('fails on a page without a description', () => {
    expect(() => addSeo('<title>x</title>', { locale: 'en', page: '', siteUrl: site, project })).toThrow(/no <meta name="description">/);
  });
});

describe('structuredData', () => {
  it('describes the site, the author, the library and the page', () => {
    const graph = (structuredData({ locale: 'en', page: '', siteUrl: site, project, title: 'T', description: 'D' }) as { '@graph': Record<string, unknown>[] })['@graph'];
    expect(graph.map((node) => node['@type'])).toEqual(['WebSite', 'Person', ['SoftwareApplication', 'SoftwareSourceCode'], 'WebPage']);
    const software = graph[2];
    expect(software).toMatchObject({
      '@id': 'https://example.com/#software',
      softwareVersion: '1.2.3',
      downloadUrl: 'https://example.com/deadparallax.min.js',
      codeRepository: 'https://example.org/repo',
      license: 'https://opensource.org/license/mit',
      offers: { price: '0' },
    });
    expect(graph[3]).toMatchObject({ url: 'https://example.com/', name: 'T', description: 'D', inLanguage: 'en' });
    expect(graph[3]).not.toHaveProperty('breadcrumb');
  });

  it('adds a translated breadcrumb on the docs page', () => {
    const graph = (structuredData({ locale: 'it', page: 'docs/', siteUrl: site, project, title: 'T', description: 'D' }) as { '@graph': Record<string, unknown>[] })['@graph'];
    expect(graph[3]).toMatchObject({ '@id': 'https://example.com/it/docs/#webpage', inLanguage: 'it', breadcrumb: { '@id': 'https://example.com/it/docs/#breadcrumb' } });
    expect(graph[4]).toMatchObject({
      '@type': 'BreadcrumbList',
      itemListElement: [
        { position: 1, name: 'DeadParallax', item: 'https://example.com/it/' },
        { position: 2, name: 'Documentazione', item: 'https://example.com/it/docs/' },
      ],
    });
    expect(graph[2]).toMatchObject({ url: 'https://example.com/it/', applicationSubCategory: 'Libreria JavaScript' });
  });
});

describe('sitemap and robots', () => {
  it('lists every page in every locale with its alternates', () => {
    const xml = sitemapXml(site);
    for (const url of ['https://example.com/', 'https://example.com/docs/', 'https://example.com/it/', 'https://example.com/it/docs/']) {
      expect(xml).toContain(`<loc>${url}</loc>`);
    }
    expect(xml.match(/<url>/g)).toHaveLength(4);
    expect(xml.match(/hreflang="x-default" href="https:\/\/example.com\/docs\/"/g)).toHaveLength(2);
  });

  it('points robots.txt at the sitemap', () => {
    expect(robotsTxt(site)).toContain('Sitemap: https://example.com/sitemap.xml');
  });
});
