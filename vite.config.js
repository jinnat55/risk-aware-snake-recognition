import { defineConfig } from 'vite';

// Static build for GitHub Pages (served from /docs on the main branch).
export default defineConfig({
  base: './',
  build: {
    outDir: 'docs',
    emptyOutDir: true,
    sourcemap: false,
    chunkSizeWarningLimit: 900, // three.js is ~500 kB minified
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.js'],
  },
});
