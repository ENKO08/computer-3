import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { calmTheme } from '../../theme/inline.mjs';

// Relative base so the built folder works from any host path (artifact, GitHub Pages, Netlify).
export default defineConfig({
  base: './',
  plugins: [react(), calmTheme()],
  build: {
    minify: false,
    cssMinify: false,
    sourcemap: false,
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 4000,
    rollupOptions: { output: { manualChunks: undefined } },
  },
});
