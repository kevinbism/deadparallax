// Generates the original artwork used by the demo site.
// Every image is procedural SVG (seeded, deterministic), rasterised to WebP with
// Playwright's Chromium so no native image dependency is needed.
//   pnpm art            → writes src/site/assets/art/*.webp
//
// Sharpness notes:
// - Encoding is lossless WebP (Chromium encodes quality 1 as VP8L). Lossy WebP
//   always subsamples chroma (4:2:0), which smears saturated red edges on dark
//   backgrounds and blocks up the halftone dots; for flat vector art lossless is
//   also smaller.
// - Every output width is rasterised natively from the vector source (the SVG's
//   width/height are set to the output size), never downscaled from a bitmap.
// - Widths cover the on-screen size × data-dp-scale × a 2x display: the parallax
//   transform enlarges the image, so a "right-sized" file would still be upscaled.
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const OUT = new URL('../src/site/assets/art/', import.meta.url);
const QUALITY = 0.95;

const C = {
  bg: '#0D0E11',
  surface: '#15171C',
  elevated: '#1C1F25',
  border: '#2B2E35',
  text: '#F0EDE9',
  muted: '#96949A',
  red: '#913F49',
  redHi: '#A64C56',
  redDark: '#321A20',
};

/** Deterministic pseudo-random numbers (LCG). */
const random = (seed) => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
const f = (n) => Math.round(n * 10) / 10;

/** Hexagonal halftone field; `radius(u, v)` returns 0…1 for normalised coordinates. */
const halftone = (w, h, step, color, radius, opacity = 1) => {
  let dots = '';
  for (let y = 0, row = 0; y < h + step; y += step * 0.866, row++) {
    for (let x = (row % 2) * (step / 2); x < w + step; x += step) {
      const r = Math.max(0, Math.min(1, radius(x / w, y / h))) * step * 0.56;
      if (r > 0.35) dots += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}"/>`;
    }
  }
  return `<g fill="${color}" opacity="${opacity}">${dots}</g>`;
};

/** A row of buildings with lit windows. */
const skyline = (w, h, rand, { base, minH, maxH, color, windows = 0, minW = 40, maxW = 140 }) => {
  let shapes = '';
  let lights = '';
  for (let x = -20; x < w + 20; ) {
    const bw = minW + rand() * (maxW - minW);
    const bh = minH + rand() * (maxH - minH);
    const top = base - bh;
    shapes += `<rect x="${f(x)}" y="${f(top)}" width="${f(bw + 1)}" height="${f(h - top)}"/>`;
    if (rand() > 0.6) {
      // Antenna or angled roof for a more graphic silhouette.
      shapes += rand() > 0.5
        ? `<rect x="${f(x + bw / 2 - 2)}" y="${f(top - 40 - rand() * 60)}" width="4" height="${f(100)}"/>`
        : `<polygon points="${f(x)},${f(top)} ${f(x + bw)},${f(top)} ${f(x + bw)},${f(top - 30 - rand() * 40)}"/>`;
    }
    if (windows) {
      for (let wy = top + 14; wy < base - 10; wy += 22) {
        for (let wx = x + 10; wx < x + bw - 14; wx += 18) {
          if (rand() < windows) lights += `<rect x="${f(wx)}" y="${f(wy)}" width="7" height="10"/>`;
        }
      }
    }
    x += bw + rand() * 8;
  }
  return `<g fill="${color}">${shapes}</g><g fill="${C.red}" opacity="0.55">${lights}</g>`;
};

/** Comic "speed lines" radiating from a point. */
const burst = (w, h, cx, cy, rays, colorA, colorB, rand) => {
  const R = Math.hypot(w, h);
  let out = '';
  for (let i = 0; i < rays; i++) {
    const a0 = (i / rays) * Math.PI * 2;
    const a1 = ((i + 0.5 + rand() * 0.3) / rays) * Math.PI * 2;
    out += `<polygon fill="${i % 2 ? colorA : colorB}" points="${f(cx)},${f(cy)} ${f(cx + Math.cos(a0) * R)},${f(cy + Math.sin(a0) * R)} ${f(cx + Math.cos(a1) * R)},${f(cy + Math.sin(a1) * R)}"/>`;
  }
  return out;
};

// No width/height here: they are set per output size so each file is rasterised natively.
const svg = (w, h, defs, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><defs>${defs}</defs>${body}</svg>`;

const ARTWORK = [
  // Hero: landscape for wide screens, portrait for phones (a tall hero section would
  // otherwise crop a thin slice out of the landscape file and upscale it heavily).
  ...[
    ['hero', [2400, 1350], [1280, 2400, 3840]],
    ['hero-tall', [1080, 1920], [800, 1400, 2100]],
  ].map(([name, size, widths]) => ({
    name,
    size,
    widths,
    draw(w, h) {
      const rand = random(7);
      const tall = h > w;
      const cx = w * (tall ? 0.62 : 0.68);
      const cy = h * (tall ? 0.34 : 0.4);
      const r = Math.min(w, h) * (tall ? 0.34 : 0.27);
      return svg(
        w,
        h,
        `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.bg}"/><stop offset="0.75" stop-color="#1a1216"/><stop offset="1" stop-color="${C.redDark}"/></linearGradient>
         <radialGradient id="glow" cx="${cx / w}" cy="${cy / h}" r="0.5"><stop offset="0" stop-color="${C.red}" stop-opacity="0.45"/><stop offset="1" stop-color="${C.red}" stop-opacity="0"/></radialGradient>
         <linearGradient id="sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.redHi}"/><stop offset="1" stop-color="${C.redDark}"/></linearGradient>
         <clipPath id="sunClip"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath>`,
        `<rect width="${w}" height="${h}" fill="url(#sky)"/>
         <g opacity="0.35">${burst(w, h, cx, cy, 48, C.surface, 'transparent', rand)}</g>
         <rect width="${w}" height="${h}" fill="url(#glow)"/>
         ${halftone(w, h, 22, C.border, (u, v) => 0.9 - Math.hypot(u - 0.05, v - 0.05) * 1.3, 0.9)}
         <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#sun)"/>
         <g clip-path="url(#sunClip)">${halftone(w, h, 16, C.redDark, (u, v) => ((v * h - (cy - r)) / (2 * r)) * 1.3 - 0.2)}</g>
         ${skyline(w, h, rand, { base: h * 0.86, minH: h * 0.12, maxH: h * 0.38, color: C.elevated, windows: 0.18 })}
         ${skyline(w, h, rand, { base: h * 0.93, minH: h * 0.06, maxH: h * 0.24, color: C.surface, windows: 0.08, minW: 70, maxW: 200 })}
         <rect y="${h * 0.93}" width="${w}" height="${h * 0.07}" fill="${C.bg}"/>
         <polygon points="0,${h} 0,${h * 0.78} ${w * 0.32},${h} " fill="${C.red}" opacity="0.9"/>
         <polygon points="0,${h * 0.74} ${w * 0.05},${h * 0.72} ${w * 0.38},${h}  ${w * 0.34},${h}" fill="${C.bg}"/>`,
      );
    },
  })),
  {
    name: 'city',
    size: [1800, 1200],
    widths: [900, 1800, 2400],
    draw(w, h) {
      const rand = random(21);
      return svg(
        w,
        h,
        `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.redDark}"/><stop offset="0.6" stop-color="${C.surface}"/><stop offset="1" stop-color="${C.bg}"/></linearGradient>`,
        `<rect width="${w}" height="${h}" fill="url(#sky)"/>
         ${halftone(w, h, 18, C.red, (u, v) => 0.75 - v * 1.4 + Math.sin(u * 7) * 0.08, 0.55)}
         <circle cx="${w * 0.22}" cy="${h * 0.24}" r="${h * 0.11}" fill="${C.text}" opacity="0.9"/>
         <circle cx="${w * 0.24}" cy="${h * 0.22}" r="${h * 0.11}" fill="${C.redDark}" opacity="0.85"/>
         ${skyline(w, h, rand, { base: h * 0.78, minH: h * 0.2, maxH: h * 0.55, color: C.elevated, windows: 0.25, minW: 50, maxW: 120 })}
         ${skyline(w, h, rand, { base: h * 0.9, minH: h * 0.1, maxH: h * 0.35, color: C.surface, windows: 0.12, minW: 80, maxW: 180 })}
         ${skyline(w, h, rand, { base: h * 1.0, minH: h * 0.05, maxH: h * 0.18, color: C.bg, minW: 120, maxW: 260 })}`,
      );
    },
  },
  {
    name: 'panorama',
    size: [2800, 1000],
    widths: [1400, 2800],
    draw(w, h) {
      const rand = random(5);
      const ridge = (base, amp, step, color) => {
        let pts = `0,${h} `;
        for (let x = 0; x <= w + step; x += step) pts += `${f(x)},${f(base - rand() * amp)} `;
        return `<polygon points="${pts}${w},${h}" fill="${color}"/>`;
      };
      return svg(
        w,
        h,
        `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.bg}"/><stop offset="1" stop-color="${C.redDark}"/></linearGradient>`,
        `<rect width="${w}" height="${h}" fill="url(#sky)"/>
         ${halftone(w, h, 20, C.border, (u, v) => 0.8 - v * 1.2 + Math.cos(u * 11) * 0.15, 0.9)}
         ${[0.12, 0.31, 0.5, 0.69, 0.88].map((u, i) => `<circle cx="${w * u}" cy="${h * (0.3 + (i % 2) * 0.08)}" r="${h * 0.06}" fill="${i === 2 ? C.redHi : C.red}" opacity="${i === 2 ? 1 : 0.5}"/>`).join('')}
         ${ridge(h * 0.62, h * 0.22, 90, C.elevated)}
         ${ridge(h * 0.75, h * 0.18, 140, C.surface)}
         <rect y="${h * 0.8}" width="${w}" height="${h * 0.02}" fill="${C.red}" opacity="0.8"/>
         ${ridge(h * 0.92, h * 0.12, 200, C.bg)}`,
      );
    },
  },
  ...[
    ['burst-wide', [2400, 1350], [1280, 2400, 3840], 0.5, 0.55],
    ['burst-tall', [1200, 1800], [800, 1800], 0.5, 0.42],
  ].map(([name, size, widths, ux, uy]) => ({
    name,
    size,
    widths,
    draw(w, h) {
      const rand = random(13);
      const cx = w * ux;
      const cy = h * uy;
      const r = Math.min(w, h) * 0.2;
      return svg(
        w,
        h,
        `<radialGradient id="core" cx="${ux}" cy="${uy}" r="0.45"><stop offset="0" stop-color="${C.red}" stop-opacity="0.85"/><stop offset="0.5" stop-color="${C.redDark}" stop-opacity="0.55"/><stop offset="1" stop-color="${C.bg}" stop-opacity="0"/></radialGradient>`,
        `<rect width="${w}" height="${h}" fill="${C.bg}"/>
         ${burst(w, h, cx, cy, 28, C.border, C.bg, rand)}
         <rect width="${w}" height="${h}" fill="url(#core)"/>
         ${halftone(w, h, 18, C.bg, (u, v) => Math.hypot((u - ux) * (w / h), v - uy) * 1.2 - 0.35, 0.85)}
         <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${C.text}" stroke-opacity="0.12" stroke-width="2"/>
         <circle cx="${cx}" cy="${cy}" r="${r * 1.5}" fill="none" stroke="${C.red}" stroke-opacity="0.5" stroke-width="3" stroke-dasharray="6 14"/>`,
      );
    },
  })),
  // Gallery tiles: six distinct abstract compositions.
  ...[
    ['tile-shards', (w, h, rand) => {
      let out = `<rect width="${w}" height="${h}" fill="${C.surface}"/>`;
      for (let i = 0; i < 26; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const s = 80 + rand() * 260;
        const color = [C.red, C.redDark, C.elevated, C.border, C.redHi][i % 5];
        out += `<polygon points="${f(x)},${f(y)} ${f(x + s)},${f(y + s * 0.3)} ${f(x + s * 0.2)},${f(y + s)}" fill="${color}" opacity="${0.5 + rand() * 0.5}"/>`;
      }
      return out + halftone(w, h, 16, C.bg, (u, v) => u * 0.8 + v * 0.2 - 0.2, 0.7);
    }],
    ['tile-rings', (w, h) => {
      let out = `<rect width="${w}" height="${h}" fill="${C.bg}"/>`;
      for (let i = 14; i > 0; i--) out += `<circle cx="${w * 0.62}" cy="${h * 0.55}" r="${i * 48}" fill="${i % 2 ? C.redDark : C.surface}"/>`;
      return out + `<circle cx="${w * 0.62}" cy="${h * 0.55}" r="70" fill="${C.redHi}"/>` + halftone(w, h, 14, C.bg, (u) => 1 - u * 1.4, 0.8);
    }],
    ['tile-grid', (w, h) => {
      const horizon = h * 0.45;
      let out = `<rect width="${w}" height="${horizon}" fill="${C.redDark}"/><rect y="${horizon}" width="${w}" height="${h - horizon}" fill="${C.bg}"/>`;
      out += `<circle cx="${w / 2}" cy="${horizon}" r="${h * 0.22}" fill="${C.red}"/>`;
      for (let i = 0; i < 9; i++) out += `<rect y="${f(horizon - h * 0.2 + i * 16)}" width="${w}" height="${4 + i}" fill="${C.redDark}"/>`;
      for (let i = -12; i <= 12; i++) out += `<line x1="${w / 2}" y1="${horizon}" x2="${w / 2 + i * 140}" y2="${h}" stroke="${C.border}" stroke-width="2"/>`;
      for (let i = 1; i < 10; i++) {
        const y = horizon + (h - horizon) * (i / 10) ** 2;
        out += `<line x1="0" y1="${f(y)}" x2="${w}" y2="${f(y)}" stroke="${C.border}" stroke-width="2"/>`;
      }
      return out;
    }],
    ['tile-waves', (w, h) => {
      let out = `<rect width="${w}" height="${h}" fill="${C.bg}"/>`;
      const colors = [C.redDark, C.surface, C.red, C.elevated, C.border, C.redHi, C.surface];
      colors.forEach((color, i) => {
        let d = `M0 ${h}`;
        const base = h * (0.25 + i * 0.11);
        for (let x = 0; x <= w; x += 20) d += ` L${x} ${f(base + Math.sin(x / 120 + i) * 34 + Math.sin(x / 47 + i * 2) * 10)}`;
        out += `<path d="${d} L${w} ${h} Z" fill="${color}"/>`;
      });
      return out;
    }],
    ['tile-stripes', (w, h) => {
      let out = `<rect width="${w}" height="${h}" fill="${C.surface}"/>`;
      for (let i = -h; i < w; i += 70) out += `<polygon points="${i},0 ${i + 34},0 ${i + 34 + h},${h} ${i + h},${h}" fill="${C.redDark}"/>`;
      return out + halftone(w, h, 22, C.red, (u, v) => Math.hypot(u - 0.3, v - 0.4) < 0.32 ? 0.95 - Math.hypot(u - 0.3, v - 0.4) * 2 : 0);
    }],
    ['tile-dots', (w, h) => `<rect width="${w}" height="${h}" fill="${C.redDark}"/>` +
      halftone(w, h, 26, C.red, (u, v) => 0.5 + Math.sin(u * 9) * 0.25 + Math.cos(v * 7) * 0.25) +
      halftone(w, h, 26, C.bg, (u, v) => (u + v) / 2 - 0.15, 0.9)],
  ].map(([name, draw], index) => ({
    name,
    size: [1200, 900],
    widths: [600, 1200, 1800],
    draw: (w, h) => svg(w, h, '', draw(w, h, random(100 + index))),
  })),
];

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage();

for (const art of ARTWORK) {
  const [w, h] = art.size;
  const vector = art.draw(w, h);
  for (const width of art.widths) {
    const height = Math.round((width * h) / w);
    const source = vector.replace('<svg ', `<svg width="${width}" height="${height}" `);
    const base64 = await page.evaluate(
      async ({ source, width, height, quality }) => {
        const image = new Image();
        image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(source)}`;
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        // Same size as the SVG's own width/height: a 1:1 copy, no resampling.
        canvas.getContext('2d', { alpha: false }).drawImage(image, 0, 0);
        return canvas.toDataURL('image/webp', quality).split(',')[1];
      },
      { source, width, height, quality: QUALITY },
    );
    const file = new URL(`${art.name}-${width}.webp`, OUT);
    const bytes = Buffer.from(base64, 'base64');
    writeFileSync(file, bytes);
    console.log(`${art.name}-${width}.webp  ${width}×${height}  ${(bytes.length / 1024).toFixed(0)} KB`);
  }
}

await browser.close();
