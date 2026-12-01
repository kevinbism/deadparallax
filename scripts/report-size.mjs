// Measures the real production artifact and writes dist/size.json.
// The website reads this file at build time, so every published figure is measured.
import { readFileSync, writeFileSync } from 'node:fs';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';

const BUDGET_GZIP = 5 * 1024;
const file = new URL('../dist/deadparallax.min.js', import.meta.url);
const code = readFileSync(file);

const size = {
  raw: code.length,
  gzip: gzipSync(code, { level: 9 }).length,
  brotli: brotliCompressSync(code, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }).length,
  budgetGzip: BUDGET_GZIP,
};

writeFileSync(new URL('../dist/size.json', import.meta.url), `${JSON.stringify(size, null, 2)}\n`);

const kb = (bytes) => `${(bytes / 1024).toFixed(2)} KB`.padStart(9);
console.log('\ndist/deadparallax.min.js');
console.log(`  raw     ${kb(size.raw)}  (${size.raw} B)`);
console.log(`  gzip    ${kb(size.gzip)}  (${size.gzip} B)  budget ${kb(BUDGET_GZIP)}`);
console.log(`  brotli  ${kb(size.brotli)}  (${size.brotli} B)\n`);

if (size.gzip > BUDGET_GZIP) {
  console.warn(`⚠ gzip size exceeds the ${BUDGET_GZIP} B budget by ${size.gzip - BUDGET_GZIP} B.`);
}
