import { defineConfig, type Plugin } from 'vite';

/**
 * Fails the build unless the output is exactly one self-contained IIFE:
 * no extra chunks, no runtime imports, no exports and no global variable.
 */
const artifactGuard = (): Plugin => ({
  name: 'deadparallax-artifact-guard',
  generateBundle(_options, bundle) {
    const chunks = Object.values(bundle).filter((file) => file.type === 'chunk');
    if (chunks.length !== 1) this.error(`Expected exactly one chunk, got ${chunks.length}.`);
    const chunk = chunks[0];
    if (!chunk || chunk.type !== 'chunk') return;
    if (chunk.imports.length || chunk.dynamicImports.length) this.error('The library must not import anything at runtime.');
    if (chunk.exports.length) this.error('The library must not export anything.');
    if (/\bimport\s*\(|\brequire\s*\(/.test(chunk.code)) this.error('Runtime module loading found in the output.');
    if (/^\s*(?:"use strict";\s*)?(?:var|let|const)\s/.test(chunk.code)) {
      this.error('The IIFE must not declare a global variable.');
    }
  },
});

export default defineConfig({
  publicDir: false,
  plugins: [artifactGuard()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: ['es2020', 'safari14'],
    minify: true,
    sourcemap: false,
    reportCompressedSize: false,
    lib: {
      entry: 'src/lib/index.ts',
      formats: ['iife'],
      // Required by Vite for IIFE builds; unused because nothing is exported.
      name: 'DeadParallax',
      fileName: () => 'deadparallax.min.js',
    },
  },
});
