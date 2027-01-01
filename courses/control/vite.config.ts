import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { calmTheme } from '../../theme/inline.mjs';

// Relative base so the built folder works from any host path (artifact, GitHub Pages, Netlify).
export default defineConfig({
  base: './',
  plugins: [react(), calmTheme()],
  // the shared MATLAB Lab lives in ../matlab: it uses this app's React
  resolve: { dedupe: ['react', 'react-dom'] },
  server: { fs: { allow: ['..'] } },
  build: {
    minify: false,
    cssMinify: false,
    sourcemap: false,
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 4000,
    rollupOptions: { output: { manualChunks: undefined } },
  },
});
