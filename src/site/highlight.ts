/**
 * Tiny syntax highlighter for the HTML and CSS snippets on the site.
 * Pure string functions: used at build time (vite.site.config.ts) and by the
 * playground at runtime. Output is escaped HTML with `tok-*` spans.
 */

export const escapeHtml = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const token = (kind: string, text: string): string => (text ? `<span class="tok-${kind}">${escapeHtml(text)}</span>` : '');

const highlightAttributes = (source: string): string =>
  source.replace(
    /([^\s=]+)(\s*=\s*)?("[^"]*"|'[^']*'|[^\s"']+)?|(\s+)/g,
    (match, name?: string, equals?: string, value?: string, space?: string) =>
      space !== undefined ? match : token('attr', name ?? '') + escapeHtml(equals ?? '') + token('string', value ?? ''),
  );

const highlightTag = (tag: string): string => {
  const parts = /^(<\/?)([\w-]+)([\s\S]*?)(\/?>)$/.exec(tag);
  if (!parts) return escapeHtml(tag);
  const [, open = '', name = '', attributes = '', close = ''] = parts;
  return token('punct', open) + token('tag', name) + highlightAttributes(attributes) + token('punct', close);
};

export const highlightHtml = (source: string): string => {
  let out = '';
  let last = 0;
  let embedded: 'css' | null = null;
  for (const match of source.matchAll(/<!--[\s\S]*?-->|<\/?[a-zA-Z][^>]*>/g)) {
    const text = source.slice(last, match.index);
    out += embedded === 'css' ? highlightCss(text) : escapeHtml(text);
    last = match.index + match[0].length;
    const tag = match[0];
    if (tag.startsWith('<!--')) {
      out += token('comment', tag);
      continue;
    }
    out += highlightTag(tag);
    if (/^<style\b/i.test(tag)) embedded = 'css';
    else if (/^<\/style/i.test(tag)) embedded = null;
  }
  return out + escapeHtml(source.slice(last));
};

export const highlightCss = (source: string): string =>
  source.replace(
    /(\/\*[\s\S]*?\*\/)|([^{};/\s][^{};]*?)(\s*\{)|([\w-]+)(\s*:\s*)([^;{}]+)|([{};])|([\s\S])/g,
    (
      match,
      comment?: string,
      selector?: string,
      brace?: string,
      property?: string,
      colon?: string,
      value?: string,
      punct?: string,
    ) => {
      if (comment) return token('comment', comment);
      if (selector) return token('selector', selector) + token('punct', brace ?? '');
      if (property) return token('property', property) + escapeHtml(colon ?? '') + token('string', value ?? '');
      if (punct) return token('punct', punct);
      return escapeHtml(match);
    },
  );

export const highlight = (source: string, language: string): string =>
  language === 'css' ? highlightCss(source) : language === 'html' ? highlightHtml(source) : escapeHtml(source);

/** Remove common indentation and surrounding blank lines from an authored snippet. */
export const dedent = (source: string): string => {
  const lines = source.replace(/\t/g, '  ').split('\n');
  while (lines.length && !lines[0]!.trim()) lines.shift();
  while (lines.length && !lines[lines.length - 1]!.trim()) lines.pop();
  const indent = Math.min(...lines.filter((line) => line.trim()).map((line) => /^ */.exec(line)![0].length));
  return lines.map((line) => line.slice(indent)).join('\n');
};
