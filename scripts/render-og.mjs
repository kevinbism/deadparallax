// Renders the social preview images (Open Graph / Twitter cards), one per locale:
//   pnpm art            → also writes public/og-en.jpg and public/og-it.jpg
//
// 1200×630 JPEG (the size every network crops to; JPEG keeps it well under the ~300 KB
// WhatsApp accepts, a PNG of this artwork is ~470 KB), from an HTML card laid over the
// hero artwork, with the site's own self-hosted fonts. Kept in public/ so the URL is
// stable and unhashed: og:image must be absolute, and crawlers cache it by URL.
// Size and alt text are declared in src/site/seo.ts (OG_IMAGE, STRINGS.imageAlt);
// the tagline mirrors hero.title in index.html and src/site/i18n/it.ts.
// No numbers on the card (e.g. the gzip size): it would go stale between renders.
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const root = new URL('../', import.meta.url);
const WIDTH = 1200;
const HEIGHT = 630;

const COPY = {
  en: {
    title: 'Parallax that weighs <em>almost nothing.</em>',
    lead: 'One script tag. One class. Four data attributes.',
    chips: ['Zero dependencies', 'Images & CSS backgrounds', 'MIT'],
  },
  it: {
    title: 'Parallax che non pesa <em>quasi nulla.</em>',
    lead: 'Un tag script. Una classe. Quattro data-attribute.',
    chips: ['Zero dipendenze', 'Immagini e sfondi CSS', 'MIT'],
  },
};

const dataUrl = (path, type) => `data:${type};base64,${readFileSync(new URL(path, root)).toString('base64')}`;
const font = (family, path, weight) =>
  `@font-face{font-family:'${family}';src:url(${dataUrl(path, 'font/woff2')}) format('woff2');font-weight:${weight};}`;

const css = `
${font('Unbounded', 'node_modules/@fontsource/unbounded/files/unbounded-latin-800-normal.woff2', 800)}
${font('Unbounded', 'node_modules/@fontsource/unbounded/files/unbounded-latin-700-normal.woff2', 700)}
${font('Inter', 'node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2', '100 900')}
*{box-sizing:border-box;margin:0}
html,body{width:${WIDTH}px;height:${HEIGHT}px;overflow:hidden;background:#0D0E11}
body{position:relative;font-family:Inter,sans-serif;color:#F0EDE9}
.art{position:absolute;inset:0;background:url(${dataUrl('src/site/assets/art/hero-1280.webp', 'image/webp')}) 70% 40%/cover}
.shade{position:absolute;inset:0;background:linear-gradient(90deg,#0D0E11 0%,rgba(13,14,17,.92) 38%,rgba(13,14,17,.35) 72%,rgba(13,14,17,.1) 100%)}
.card{position:absolute;left:72px;top:64px;bottom:64px;width:700px;display:flex;flex-direction:column}
.brand{display:flex;align-items:center;gap:16px;font-family:Unbounded;font-weight:700;font-size:30px;letter-spacing:-.01em}
.brand b{color:#C98189;font-weight:700}
h1{margin-top:auto;font-family:Unbounded;font-weight:800;font-size:64px;line-height:1.08;letter-spacing:-.02em}
h1 em{font-style:normal;color:#C98189}
p{margin-top:24px;font-size:28px;line-height:1.35;color:#D6D3CF}
ul{display:flex;gap:12px;margin-top:36px;padding:0;list-style:none}
li{padding:9px 18px;border:1.5px solid #3B3F48;border-radius:999px;background:rgba(21,23,28,.8);font-size:20px;font-weight:600;color:#F0EDE9}
`;

const mark = `<svg width="52" height="52" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#913F49"/><rect x="6" y="9" width="14" height="14" rx="2" fill="#0D0E11"/><rect x="12" y="13" width="14" height="10" rx="2" fill="#F0EDE9"/><path d="M8 27 26 5" stroke="#0D0E11" stroke-width="2.4" stroke-linecap="round"/></svg>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 1 });

for (const [locale, copy] of Object.entries(COPY)) {
  await page.setContent(
    `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><style>${css}</style></head><body>
      <div class="art"></div><div class="shade"></div>
      <div class="card">
        <div class="brand">${mark}<span>Dead<b>Parallax</b></span></div>
        <h1>${copy.title}</h1>
        <p>${copy.lead}</p>
        <ul>${copy.chips.map((chip) => `<li>${chip}</li>`).join('')}</ul>
      </div>
    </body></html>`,
  );
  await page.evaluate(() => document.fonts.ready);
  const bytes = await page.screenshot({ type: 'jpeg', quality: 88, clip: { x: 0, y: 0, width: WIDTH, height: HEIGHT } });
  const file = new URL(`public/og-${locale}.jpg`, root);
  writeFileSync(file, bytes);
  console.log(`og-${locale}.jpg  ${WIDTH}×${HEIGHT}  ${(bytes.length / 1024).toFixed(0)} KB`);
}

await browser.close();
