// Puts theme.js and theme.css at the start of a page's <head> (with phone.css, the small-screen parts every page shares), so the right theme is there before the first paint.
import { readFileSync } from 'node:fs';

const read = (name) => readFileSync(new URL(name, import.meta.url), 'utf8');
export const themeHead = () => `<script>\n${read('./theme.js')}</script>\n<style>\n${read('./theme.css')}${read('./phone.css')}</style>`;

/** For the plain HTML pages (the home page and the MATH 351 practice exam). */
export const addTheme = (html) => html.replace(/<meta charset="utf-8" ?\/?>/i, (m) => `${m}\n${themeHead()}`);

/** For the Vite courses. */
export const calmTheme = () => ({ name: 'calm-theme', transformIndexHtml: { order: 'post', handler: addTheme } });
