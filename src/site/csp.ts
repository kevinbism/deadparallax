import { createHash } from 'node:crypto';

/**
 * Content Security Policy of the built pages, added as a `<meta http-equiv>` by the site build.
 *
 * It lives in the page rather than in `vercel.json` because it must list the SHA-256 of each
 * page's inline scripts (the language redirect in `<head>` differs per page): computed here,
 * it can never go stale. Directives a `<meta>` CSP ignores (`frame-ancestors`) are sent as a
 * header from `vercel.json`.
 *
 * Everything the site loads is same-origin: scripts, styles, self-hosted fonts, images and
 * Vercel Web Analytics (`/_vercel/insights/*`). `data:` covers the small fonts and SVG Vite inlines
 * into the CSS. `style-src 'self'` forbids `style="…"` in the markup; styles set from scripts
 * through `element.style` (the library, the site) are not affected.
 */

/** Script types the browser executes (an absent type is JavaScript); JSON-LD and other data blocks are not. */
const EXECUTABLE = new Set(['', 'text/javascript', 'application/javascript', 'module']);

const SCRIPT = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;

const HAS_SRC = /\ssrc(?=[\s=/]|$)/i;
const TYPE = /\stype\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i;

const scriptType = (attributes: string): string => {
  const match = TYPE.exec(attributes);
  return (match?.[1] ?? match?.[2] ?? match?.[3] ?? '').trim().toLowerCase();
};

/** `'sha256-…'` sources of the executable inline scripts of a page, in document order, without duplicates. */
export const inlineScriptHashes = (html: string): string[] => {
  const hashes = new Set<string>();
  for (const [, attributes = '', body = ''] of html.matchAll(SCRIPT)) {
    if (HAS_SRC.test(attributes) || !EXECUTABLE.has(scriptType(attributes))) continue;
    hashes.add(`'sha256-${createHash('sha256').update(body, 'utf8').digest('base64')}'`);
  }
  return [...hashes];
};

/** The policy for a page whose inline scripts have the given hash sources. */
export const contentSecurityPolicy = (scriptHashes: readonly string[]): string =>
  [
    "default-src 'self'",
    ["script-src 'self'", ...scriptHashes].join(' '),
    "style-src 'self'",
    "img-src 'self' data:",
    "font-src 'self' data:",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
  ].join('; ');

/**
 * Adds the page's CSP `<meta>` right after `<meta charset>`, before any script, so it covers all of them.
 * Throws if the page has no `<meta charset>` or already has a CSP.
 */
export const addCsp = (html: string): string => {
  if (/<meta\s[^>]*http-equiv\s*=\s*["']?content-security-policy/i.test(html)) throw new Error('The page already has a CSP <meta>.');
  const charset = /^([ \t]*)<meta\s[^>]*charset[^>]*>[^\S\n]*\n?/im.exec(html);
  if (!charset) throw new Error('The page has no <meta charset>: the CSP <meta> goes right after it.');
  const end = charset.index + charset[0].length;
  const newline = charset[0].endsWith('\n') ? '' : '\n';
  const meta = `${charset[1]}<meta http-equiv="Content-Security-Policy" content="${contentSecurityPolicy(inlineScriptHashes(html))}" />\n`;
  return html.slice(0, end) + newline + meta + html.slice(end);
};
