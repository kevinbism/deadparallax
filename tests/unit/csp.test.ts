import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { addCsp, contentSecurityPolicy, inlineScriptHashes } from '../../src/site/csp.ts';

const sha = (code: string) => `'sha256-${createHash('sha256').update(code, 'utf8').digest('base64')}'`;

describe('inlineScriptHashes', () => {
  it('hashes executable inline scripts exactly as written, once each', () => {
    const html = `<script>a()</script><script type="module">b()</script><script type='text/javascript'> c() </script><script>a()</script>`;
    expect(inlineScriptHashes(html)).toEqual([sha('a()'), sha('b()'), sha(' c() ')]);
  });

  it('skips external scripts and data blocks', () => {
    const html = `<script type="module" crossorigin src="./x.js"></script><script defer src=y.js></script><script type="application/ld+json">{"a":1}</script>`;
    expect(inlineScriptHashes(html)).toEqual([]);
  });

  it('does not mistake data-src or a type mention for the attribute', () => {
    expect(inlineScriptHashes(`<script data-src="x">d()</script>`)).toEqual([sha('d()')]);
  });
});

describe('contentSecurityPolicy', () => {
  it('allows only same-origin resources plus the given script hashes', () => {
    const policy = contentSecurityPolicy(["'sha256-AAA='"]);
    expect(policy).toContain("script-src 'self' 'sha256-AAA='");
    expect(policy).toContain("default-src 'self'");
    expect(policy).toContain("style-src 'self'");
    expect(policy).toContain("object-src 'none'");
    expect(policy).not.toContain('unsafe');
  });
});

describe('addCsp', () => {
  const page = `<!doctype html>\n<html>\n  <head>\n    <meta charset="utf-8" />\n    <script>go()</script>\n  </head>\n</html>`;

  it('puts the policy right after <meta charset>, before the first script', () => {
    const out = addCsp(page);
    const lines = out.split('\n');
    expect(lines[3]).toBe('    <meta charset="utf-8" />');
    expect(lines[4]).toBe(`    <meta http-equiv="Content-Security-Policy" content="${contentSecurityPolicy([sha('go()')])}" />`);
    expect(lines[5]).toBe('    <script>go()</script>');
  });

  it('throws without <meta charset> or with an existing policy', () => {
    expect(() => addCsp('<head><script>x()</script></head>')).toThrow(/meta charset/);
    expect(() => addCsp(addCsp(page))).toThrow(/already/);
  });
});
