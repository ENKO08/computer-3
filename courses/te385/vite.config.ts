import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { calmTheme } from '../../theme/inline.mjs';
import { defineConfig, type Plugin } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

/** KaTeX ships each font in three formats. Keep only woff2, so the single file stays small. */
const slimKatex: Plugin = {
  name: 'slim-katex',
  enforce: 'pre',
  transform(code, id) {
    if (!/katex.*\.css/.test(id)) return null;
    return { code: code.replace(/,\s*url\([^)]*\.(?:woff|ttf)\)\s*format\([^)]*\)/g, ''), map: null };
  },
};

// viteSingleFile inlines the JS, CSS and fonts, so dist/index.html opens on its own, offline.
export default defineConfig({
  plugins: [slimKatex, react(), tailwindcss(), viteSingleFile(), calmTheme()],
  build: { assetsInlineLimit: 100_000_000, chunkSizeWarningLimit: 5000 },
});
