import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { calmTheme } from '../../theme/inline.mjs';
import tailwindcss from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// viteSingleFile inlines the JS, CSS and fonts, so dist/index.html opens on its own, offline.
export default defineConfig({
  plugins: [react(), tailwindcss(), viteSingleFile(), calmTheme()],
  build: { assetsInlineLimit: 100_000_000, chunkSizeWarningLimit: 4000 },
});
