import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { calmTheme } from '../../theme/inline.mjs';
import { resolve } from 'node:path';

// One build, five course pages. Each page is <code>/index.html; the framework, React, KaTeX and the
// fonts are shared in dist/shared/, so the courses load them once. Relative base: the built folder
// works from any host path (artifact, Vercel, GitHub Pages).
export const PAGES = ['coe363', 'stat392', 'te385', 'coe381', 'math351'];

export default defineConfig({
  base: './',
  plugins: [react(), calmTheme()],
  // the shared MATLAB Lab lives in ../matlab: it uses this app's React
  resolve: { dedupe: ['react', 'react-dom'] },
  server: { fs: { allow: ['..'] } },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    assetsDir: 'shared',
    minify: false,
    cssMinify: false,
    sourcemap: false,
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 4000,
    rollupOptions: {
      input: Object.fromEntries(PAGES.filter((p) => !process.env.PAGES || process.env.PAGES.split(',').includes(p)).map((p) => [p, resolve(__dirname, p, 'index.html')])),
    },
  },
});
