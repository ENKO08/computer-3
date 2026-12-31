import katex from 'katex';
import { memo } from 'react';

const cache = new Map<string, string>();

export function texToHtml(tex: string, display = false): string {
  const key = (display ? 'D' : 'I') + tex;
  let html = cache.get(key);
  if (html === undefined) {
    try {
      html = katex.renderToString(tex, { displayMode: display, throwOnError: false, strict: 'ignore', output: 'html' });
    } catch {
      html = `<code>${tex.replace(/</g, '&lt;')}</code>`;
    }
    if (cache.size > 4000) cache.clear();
    cache.set(key, html);
  }
  return html;
}

export const Tex = memo(function Tex({ children, display = false, className = '' }: { children: string; display?: boolean; className?: string }) {
  return (
    <span
      className={`${display ? 'block my-3 overflow-x-auto overflow-y-hidden' : ''} ${className}`}
      dangerouslySetInnerHTML={{ __html: texToHtml(children, display) }}
    />
  );
});
