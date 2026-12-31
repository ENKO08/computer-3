import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { calmTheme } from '../../theme/inline.mjs';

// The standalone COE371 build (VITE_STANDALONE=1) gets its own page title, loading text and icon.
const CHIP_ICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%230E1117'/%3E%3Crect x='7' y='13' width='18' height='6' rx='1' fill='%2383C167'/%3E%3Crect x='13.5' y='6' width='5' height='20' rx='1' fill='%23FC6255'/%3E%3C/svg%3E";
const standaloneHtml: Plugin = {
  name: 'coe371-standalone-html',
  transformIndexHtml: (html) =>
    html
      .replace(/<title>[^<]*<\/title>/, '<title>COE371 · Linear Electronics</title>')
      .replace(/(<meta property="og:title" content=")[^"]*/, '$1COE371 · Linear Electronics')
      .replace(/(<link rel="icon" href=")[^"]*/, `$1${CHIP_ICON}`)
      .replace('>CALMA</div>', '>COE371</div>'),
};

// Relative base so the built folder works from any host path (artifact, Vercel, GitHub Pages).
export default defineConfig({
  base: './',
  plugins: [react(), calmTheme(), ...(process.env.VITE_STANDALONE === '1' ? [standaloneHtml] : [])],
  build: {
    minify: false,
    cssMinify: false,
    sourcemap: false,
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 4000,
    rollupOptions: { output: { manualChunks: undefined } },
  },
});
