/**
 * Build-time SEO for the website pages. Pure string functions, used by the i18n
 * plugin in vite.site.config.ts (after localizeHtml) and unit-tested in Node.
 *
 * Every tag is derived from the already-translated page: the title and the meta
 * description are read back from `<title>` and `<meta name="description">`, so
 * they are written once (in the English HTML and in it.ts) and stay in sync with
 * Open Graph, Twitter cards and schema.org. Only the strings no page shows live here.
 *
 * Open Graph and schema.org need absolute URLs, hence the required `siteUrl`.
 */
import { DEFAULT_LOCALE, LOCALES, PAGES, pageDir, type Locale, type Page } from './i18n/localize.ts';

/** Project facts shared by every page (read from package.json by the build). */
export interface Project {
  name: string;
  version: string;
  authorName: string;
  authorUrl: string;
  repositoryUrl: string;
  /** SPDX identifier, e.g. "MIT". */
  license: string;
}

export interface SeoOptions {
  locale: Locale;
  page: Page;
  /** Production origin, no trailing slash. */
  siteUrl: string;
  project: Project;
}

/** Social preview image, one per locale (rendered by scripts/render-og.mjs into public/). */
export const OG_IMAGE = { width: 1200, height: 630, type: 'image/jpeg' } as const;
export const ogImagePath = (locale: Locale): string => `og-${locale}.jpg`;

const OG_LOCALE: Record<Locale, string> = { en: 'en_US', it: 'it_IT' };

/** Strings used only by search engines and link previews (nothing on the page shows them). */
const STRINGS: Record<Locale, { imageAlt: string; software: string; docs: string; category: string }> = {
  en: {
    imageAlt: 'DeadParallax logo and tagline “Parallax that weighs almost nothing” over a red halftone sun and a city skyline at night',
    software:
      'Dependency-free, auto-initialising parallax library for images and CSS backgrounds, configured entirely with HTML data attributes.',
    docs: 'Documentation',
    category: 'JavaScript library',
  },
  it: {
    imageAlt: 'Logo di DeadParallax e slogan “Parallax che non pesa quasi nulla” su un sole rosso a retino e lo skyline di una città di notte',
    software:
      'Libreria di parallax senza dipendenze e ad avvio automatico, per immagini e sfondi CSS, configurata solo con data-attribute HTML.',
    docs: 'Documentazione',
    category: 'Libreria JavaScript',
  },
};

const LICENSE_URL: Record<string, string> = { MIT: 'https://opensource.org/license/mit' };

const decodeEntities = (text: string): string =>
  text
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

const escapeAttribute = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** JSON safe inside `<script>`: no `</script>` or `<!--` can be formed. */
const jsonForScript = (value: unknown): string => JSON.stringify(value).replace(/</g, '\\u003c');

/** Absolute URL of a page in a locale. */
export const pageUrl = (siteUrl: string, page: Page, locale: Locale): string => `${siteUrl}/${pageDir(page, locale)}`;

/** Reads the (translated) title and meta description back from a page. */
export const readPageMeta = (html: string): { title: string; description: string } => {
  const title = /<title\b[^>]*>([\s\S]*?)<\/title>/.exec(html)?.[1];
  if (title === undefined) throw new Error('Page has no <title>');
  const meta = /<meta\b(?=[^>]*\sname="description")[^>]*>/.exec(html)?.[0];
  const description = meta && /\scontent="([^"]*)"/.exec(meta)?.[1];
  if (description === undefined) throw new Error('Page has no <meta name="description" content="…">');
  return { title: decodeEntities(title.trim().replace(/\s+/g, ' ')), description: decodeEntities(description.trim().replace(/\s+/g, ' ')) };
};

/** schema.org graph: the site, its author, the library itself and this page. */
export const structuredData = (options: SeoOptions & { title: string; description: string }): object => {
  const { locale, page, siteUrl, project, title, description } = options;
  const strings = STRINGS[locale];
  const url = pageUrl(siteUrl, page, locale);
  const home = pageUrl(siteUrl, '', locale);
  const image = `${siteUrl}/${ogImagePath(locale)}`;
  const id = {
    website: `${siteUrl}/#website`,
    author: `${siteUrl}/#author`,
    software: `${siteUrl}/#software`,
    page: `${url}#webpage`,
    breadcrumb: `${url}#breadcrumb`,
  };
  const breadcrumb =
    page === ''
      ? []
      : [
          {
            '@type': 'BreadcrumbList',
            '@id': id.breadcrumb,
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: project.name, item: home },
              { '@type': 'ListItem', position: 2, name: strings.docs, item: url },
            ],
          },
        ];
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': id.website,
        url: `${siteUrl}/`,
        name: project.name,
        inLanguage: [...LOCALES],
        publisher: { '@id': id.author },
      },
      { '@type': 'Person', '@id': id.author, name: project.authorName, url: project.authorUrl },
      {
        '@type': ['SoftwareApplication', 'SoftwareSourceCode'],
        '@id': id.software,
        name: project.name,
        description: strings.software,
        url: home,
        image,
        applicationCategory: 'DeveloperApplication',
        applicationSubCategory: strings.category,
        operatingSystem: 'Any',
        runtimePlatform: 'Web browser',
        programmingLanguage: 'JavaScript',
        softwareVersion: project.version,
        downloadUrl: `${siteUrl}/deadparallax.min.js`,
        codeRepository: project.repositoryUrl,
        license: LICENSE_URL[project.license] ?? project.license,
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
        author: { '@id': id.author },
        sameAs: [project.repositoryUrl],
      },
      {
        '@type': 'WebPage',
        '@id': id.page,
        url,
        name: title,
        description,
        inLanguage: locale,
        isPartOf: { '@id': id.website },
        about: { '@id': id.software },
        primaryImageOfPage: { '@type': 'ImageObject', url: image, width: OG_IMAGE.width, height: OG_IMAGE.height },
        ...(breadcrumb.length ? { breadcrumb: { '@id': id.breadcrumb } } : {}),
      },
      ...breadcrumb,
    ],
  };
};

/** Every SEO tag of a page's `<head>`, in output order. */
export const seoTags = (html: string, options: SeoOptions): string[] => {
  const { locale, page, siteUrl, project } = options;
  const { title, description } = readPageMeta(html);
  const url = pageUrl(siteUrl, page, locale);
  const image = `${siteUrl}/${ogImagePath(locale)}`;
  const imageAlt = STRINGS[locale].imageAlt;
  const meta = (key: 'name' | 'property', name: string, content: string) =>
    `<meta ${key}="${name}" content="${escapeAttribute(content)}" />`;
  return [
    `<link rel="canonical" href="${url}" />`,
    ...LOCALES.map((other) => `<link rel="alternate" hreflang="${other}" href="${pageUrl(siteUrl, page, other)}" />`),
    `<link rel="alternate" hreflang="x-default" href="${pageUrl(siteUrl, page, DEFAULT_LOCALE)}" />`,
    meta('name', 'robots', 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'),
    meta('name', 'author', project.authorName),
    meta('property', 'og:type', 'website'),
    meta('property', 'og:site_name', project.name),
    meta('property', 'og:title', title),
    meta('property', 'og:description', description),
    meta('property', 'og:url', url),
    meta('property', 'og:locale', OG_LOCALE[locale]),
    ...LOCALES.filter((other) => other !== locale).map((other) => meta('property', 'og:locale:alternate', OG_LOCALE[other])),
    meta('property', 'og:image', image),
    meta('property', 'og:image:type', OG_IMAGE.type),
    meta('property', 'og:image:width', String(OG_IMAGE.width)),
    meta('property', 'og:image:height', String(OG_IMAGE.height)),
    meta('property', 'og:image:alt', imageAlt),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', title),
    meta('name', 'twitter:description', description),
    meta('name', 'twitter:image', image),
    meta('name', 'twitter:image:alt', imageAlt),
    `<script type="application/ld+json">${jsonForScript(structuredData({ ...options, title, description }))}</script>`,
  ];
};

/** Inserts the SEO tags right after the page's `<meta name="description">`, next to the other metadata. */
export const addSeo = (html: string, options: SeoOptions): string => {
  const description = /<meta\b(?=[^>]*\sname="description")[^>]*>/;
  if (!description.test(html)) throw new Error('Page has no <meta name="description">');
  return html.replace(description, (tag) => [tag, ...seoTags(html, options)].join('\n    '));
};

/** sitemap.xml: every page in every locale, each listing its translations. */
export const sitemapXml = (siteUrl: string): string => {
  const entries = PAGES.flatMap((page) =>
    LOCALES.map((locale) => {
      const alternates = [
        ...LOCALES.map((other) => `<xhtml:link rel="alternate" hreflang="${other}" href="${pageUrl(siteUrl, page, other)}"/>`),
        `<xhtml:link rel="alternate" hreflang="x-default" href="${pageUrl(siteUrl, page, DEFAULT_LOCALE)}"/>`,
      ];
      return `  <url>\n    <loc>${pageUrl(siteUrl, page, locale)}</loc>\n    ${alternates.join('\n    ')}\n  </url>`;
    }),
  );
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' +
    `${entries.join('\n')}\n</urlset>\n`
  );
};

export const robotsTxt = (siteUrl: string): string => `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`;
