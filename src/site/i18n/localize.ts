/**
 * Build-time localisation of the website pages. Pure string functions, used by
 * vite.site.config.ts (and unit-tested in Node).
 *
 * The English HTML is the source. Translatable content is marked with:
 *  - `data-i18n="key"`: the element's inner HTML is replaced with the translation,
 *  - `data-i18n-<attr>="key"`: the attribute `<attr>` is replaced (e.g. `data-i18n-alt`,
 *    `data-i18n-aria-label`, `data-i18n-content`, `data-i18n-data-title`).
 * The markers are removed from every output page, English included.
 *
 * Every other locale lives one directory deeper (`/it/`, `/it/docs/`), mirroring
 * the root: relative asset URLs gain one `../`, links between pages stay as written.
 */

export const LOCALES = ['en', 'it'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';

/** localStorage key holding the visitor's explicit language choice. */
export const LANG_STORAGE_KEY = 'deadparallax:lang';

/** Site pages, as directories relative to the site root of the default locale. */
export const PAGES = ['', 'docs/'] as const;
export type Page = (typeof PAGES)[number];

export type Dictionary = Readonly<Record<string, string>>;

const isLocale = (value: string): value is Locale => (LOCALES as readonly string[]).includes(value);

/** Directory of a page in a locale: ('docs/', 'it') → 'it/docs/'. */
export const pageDir = (page: Page, locale: Locale): string => (locale === DEFAULT_LOCALE ? page : `${locale}/${page}`);

/** Relative URL from one page directory to another: ('docs/', 'it/docs/') → '../it/docs/'. */
export const relativeUrl = (fromDir: string, toDir: string): string => {
  const depth = fromDir.split('/').filter(Boolean).length;
  return (depth ? '../'.repeat(depth) : './') + toDir;
};

/** Which page and locale an HTML file is, from its path relative to the site root. */
export const describePage = (file: string): { locale: Locale; page: Page } => {
  // Accepts 'docs/index.html', 'docs/' or 'docs' (the dev server may drop both).
  const dir = file
    .replace(/\\/g, '/')
    .replace(/^\.?\//, '')
    .replace(/(^|\/)index\.html$/, '$1')
    .replace(/([^/])$/, '$1/');
  const [first = '', ...rest] = dir.split('/');
  const locale = isLocale(first) && first !== DEFAULT_LOCALE ? first : DEFAULT_LOCALE;
  const page = locale === DEFAULT_LOCALE ? dir : rest.join('/');
  if (!(PAGES as readonly string[]).includes(page)) throw new Error(`Unknown site page: ${file}`);
  return { locale, page: page as Page };
};

const escapeAttribute = (text: string): string => text.replace(/&(?![#\w]+;)/g, '&amp;').replace(/"/g, '&quot;');

const lookup = (dict: Dictionary, key: string): string => {
  const value = Object.hasOwn(dict, key) ? dict[key] : undefined;
  if (value === undefined) throw new Error(`Missing translation for "${key}"`);
  return value;
};

/** Replaces the inner HTML of `data-i18n` elements (the closing tag is found by depth counting). */
const translateContent = (html: string, translate: ((key: string) => string) | null, used: Set<string>): string => {
  const open = /<([a-zA-Z][\w-]*)\b[^>]*?(\s+data-i18n="([^"]*)")[^>]*>/g;
  let out = '';
  let position = 0;
  for (let match = open.exec(html); match; match = open.exec(html)) {
    const [tag, name = '', marker = '', key = ''] = match;
    used.add(key);
    const contentStart = match.index + tag.length;
    out += html.slice(position, match.index) + tag.replace(marker, '');
    position = contentStart;
    if (!translate) continue; // Keep the content and keep scanning inside it.

    const boundary = new RegExp(`<(/?)${name}\\b[^>]*>`, 'g');
    boundary.lastIndex = contentStart;
    let depth = 1;
    let contentEnd = -1;
    for (let edge = boundary.exec(html); edge; edge = boundary.exec(html)) {
      if (edge[1]) depth--;
      else if (!edge[0].endsWith('/>')) depth++;
      if (!depth) {
        contentEnd = edge.index;
        break;
      }
    }
    if (contentEnd < 0) throw new Error(`Unclosed <${name} data-i18n="${key}">`);
    out += translate(key);
    position = contentEnd;
    open.lastIndex = contentEnd;
  }
  return out + html.slice(position);
};

/** Replaces attributes named by `data-i18n-<attr>="key"` markers. */
const translateAttributes = (html: string, translate: ((key: string) => string) | null, used: Set<string>): string =>
  html.replace(/<[a-zA-Z][^>]*\sdata-i18n-[\w-]+="[^"]*"[^>]*>/g, (tag) => {
    let result = tag;
    for (const [marker, attribute = '', key = ''] of tag.matchAll(/\s+data-i18n-([\w-]+)="([^"]*)"/g)) {
      used.add(key);
      result = result.replace(marker, '');
      if (!translate) continue;
      const target = new RegExp(`(\\s${attribute}=")[^"]*"`);
      if (!target.test(result)) throw new Error(`data-i18n-${attribute}="${key}" on a tag without ${attribute}`);
      const value = escapeAttribute(translate(key));
      result = result.replace(target, (_match, prefix: string) => `${prefix}${value}"`);
    }
    return result;
  });

/** A link to a page (directory URL or plain hash) rather than to a file. */
const isPageLink = (url: string): boolean => {
  const path = url.split('#')[0] ?? '';
  return path === '' || path.endsWith('/');
};

const deeper = (url: string): string => (url.startsWith('./') ? `../${url.slice(2)}` : url.startsWith('../') ? `../${url}` : url);

/**
 * Rewrites relative asset URLs for a page one directory deeper than its source.
 * Code inside `<template data-snippet>` is left untouched.
 */
export const rebaseAssetUrls = (html: string): string =>
  html
    .split(/(<template data-snippet[\s\S]*?<\/template>)/)
    .map((part) =>
      part.startsWith('<template data-snippet')
        ? part
        : part.replace(/(\s(src|href|srcset|imagesrcset)=")([^"]*)"/g, (_match, prefix: string, attribute: string, value: string) => {
            if (attribute === 'href') return `${prefix}${isPageLink(value) ? value : deeper(value)}"`;
            if (attribute === 'src') return `${prefix}${deeper(value)}"`;
            const candidates = value.split(',').map((candidate) => candidate.trim().replace(/^\S+/, deeper));
            return `${prefix}${candidates.join(', ')}"`;
          }),
    )
    .join('');

export interface LocalizeOptions {
  locale: Locale;
  page: Page;
  /** Translations for `locale`; ignored for the default locale. */
  dict: Dictionary;
  /** Collects every key referenced by the source, to detect unused translations. */
  usedKeys?: Set<string> | undefined;
  /** Production origin (no trailing slash) for canonical/hreflang links; omitted when unknown. */
  siteUrl?: string | undefined;
}

export const localizeHtml = (source: string, options: LocalizeOptions): string => {
  const { locale, page, dict, siteUrl } = options;
  const used = options.usedKeys ?? new Set<string>();
  const translate = locale === DEFAULT_LOCALE ? null : (key: string) => lookup(dict, key);
  const here = pageDir(page, locale);

  let html = translateAttributes(translateContent(source, translate, used), translate, used);

  if (locale !== DEFAULT_LOCALE) {
    const lang = /(<html\s+lang=")[^"]*"/;
    if (!lang.test(html)) throw new Error('Source page has no <html lang="…">');
    html = rebaseAssetUrls(html.replace(lang, (_match, prefix: string) => `${prefix}${locale}"`));
  }

  // Language switch (a button and a menu of links, from `data-lang-switch` to the
  // menu's `</ul>`): point every `data-lang-link` at its page, mark the current one
  // and show its name in the `data-lang-current` element of the button.
  // Attributes may be in any order and spread over several lines (formatters do that).
  const languageSwitch = /<[a-zA-Z][\w-]*\b[^>]*\sdata-lang-switch\b[\s\S]*?<\/ul>/;
  if (!languageSwitch.test(html)) throw new Error('Page has no data-lang-switch menu');
  html = html.replace(languageSwitch, (markup) => {
    const names = new Map<Locale, string>();
    let result = markup.replace(/<a\b([^>]*)>([\s\S]*?)<\/a>/g, (link, attributes: string, text: string) => {
      const value = /\sdata-lang-link="([^"]*)"/.exec(attributes)?.[1];
      if (value === undefined) return link;
      if (!isLocale(value)) throw new Error(`Unknown locale link "${value}"`);
      names.set(value, text.trim());
      const href = value === locale ? './' : relativeUrl(here, pageDir(page, value));
      return `<a${attributes} href="${href}"${value === locale ? ' aria-current="page"' : ''}>${text}</a>`;
    });
    const missing = LOCALES.filter((other) => !names.has(other));
    if (missing.length) throw new Error(`Language switch has no link for: ${missing.join(', ')}`);
    const current = /(<([a-zA-Z][\w-]*)\b[^>]*\sdata-lang-current\b[^>]*>)[\s\S]*?(<\/\2>)/;
    if (!current.test(result)) throw new Error('Language switch has no data-lang-current element');
    result = result.replace(current, (_match, open: string, _name: string, close: string) => `${open}${names.get(locale)}${close}`);
    return result;
  });

  // Head: return visitors to the language they chose, before anything renders.
  const others = Object.fromEntries(
    LOCALES.filter((other) => other !== locale).map((other) => [other, relativeUrl(here, pageDir(page, other))]),
  );
  const redirect =
    `<script>try{var l=localStorage.getItem(${JSON.stringify(LANG_STORAGE_KEY)}),m=${JSON.stringify(others)};` +
    `if(l&&Object.prototype.hasOwnProperty.call(m,l))location.replace(m[l]+location.hash)}catch(e){}</script>`;
  const links = siteUrl
    ? [
        `<link rel="canonical" href="${siteUrl}/${here}" />`,
        ...LOCALES.map((other) => `<link rel="alternate" hreflang="${other}" href="${siteUrl}/${pageDir(page, other)}" />`),
        `<link rel="alternate" hreflang="x-default" href="${siteUrl}/${pageDir(page, DEFAULT_LOCALE)}" />`,
      ]
    : [];
  const charset = /<meta\s+charset="[^"]*"\s*\/?>/;
  if (!charset.test(html)) throw new Error('Source page has no <meta charset>');
  return html.replace(charset, (meta) => [meta, redirect, ...links].join('\n    '));
};
