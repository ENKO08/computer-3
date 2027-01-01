/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['selector', 'html[data-theme=dark]'],
  content: ['./index.html', './src/**/*.{ts,tsx}', '../matlab/ui/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // the CALMA logo colours: cyan leads, gold highlights, ink writes. Use `deep` for cyan text on light surfaces.
        brand: { DEFAULT: 'rgb(var(--t-brand) / <alpha-value>)', hover: 'rgb(var(--t-brandhover) / <alpha-value>)', deep: 'rgb(var(--t-deep) / <alpha-value>)', tint: 'rgb(var(--t-tint) / <alpha-value>)' },
        hero: { DEFAULT: 'rgb(var(--t-hero) / <alpha-value>)', button: 'rgb(var(--t-cta) / <alpha-value>)', label: 'rgb(var(--t-ctafg) / <alpha-value>)' },
        on: 'rgb(var(--t-on) / <alpha-value>)', // text on solid cyan or gold
        gold: { DEFAULT: 'rgb(var(--t-gold) / <alpha-value>)', tint: 'rgb(var(--t-goldtint) / <alpha-value>)' },
        ink: { DEFAULT: 'rgb(var(--t-ink) / <alpha-value>)', dim: 'rgb(var(--t-dim) / <alpha-value>)', mute: 'rgb(var(--t-mute) / <alpha-value>)' },
        bg: { DEFAULT: 'rgb(var(--t-bg) / <alpha-value>)', panel: 'rgb(var(--t-panel) / <alpha-value>)', raise: 'rgb(var(--t-raise) / <alpha-value>)', well: 'rgb(var(--t-well) / <alpha-value>)', over: 'rgb(var(--t-over) / <alpha-value>)', line: 'rgb(var(--t-ink) / 0.08)' },
        // the course colour, as the shared MATLAB Lab expects it: "r g b" in --accent
        accent: 'rgb(var(--accent) / <alpha-value>)',
        cy: 'rgb(var(--t-deep) / <alpha-value>)',   // input R(s)
        au: 'rgb(var(--t-au) / <alpha-value>)',   // output Y(s)
        co: 'rgb(var(--t-co) / <alpha-value>)',   // poles
        mi: 'rgb(var(--t-mi) / <alpha-value>)',   // zeros
        pu: 'rgb(var(--t-pu) / <alpha-value>)',   // error / disturbance
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
        serif: ['KaTeX_Main', 'Georgia', 'serif'],
      },
      boxShadow: {
        glow: '0 1px 2px rgb(var(--t-shade) / 0.04), 0 10px 30px -12px rgb(var(--t-glow) / 0.18)',
      },
    },
  },
  plugins: [],
};
