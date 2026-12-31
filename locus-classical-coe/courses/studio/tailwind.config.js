/** @type {import('tailwindcss').Config} */
export default {
  content: ['./*/index.html', './src/**/*.{ts,tsx}', '../matlab/ui/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: '#E6EDF3', dim: '#AAB4BF', mute: '#7D8590' },
        bg: { DEFAULT: '#0E1117', panel: '#141820', raise: '#1A1F29', line: 'rgba(255,255,255,0.08)' },
        // the course's own colour, set per page as --accent: "r g b"
        accent: 'rgb(var(--accent) / <alpha-value>)',
        cy: '#58C4DD',
        au: '#F0C674',
        co: '#FC6255',
        mi: '#83C167',
        pu: '#9A72AC',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
        serif: ['KaTeX_Main', 'Georgia', 'serif'],
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(255,255,255,0.06), 0 8px 30px rgba(0,0,0,0.35)',
      },
    },
  },
  plugins: [],
};
