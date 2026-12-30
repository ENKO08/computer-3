// Renders lesson HTML from the ported engine and typesets its $…$ / $$…$$ math with KaTeX.
import { createElement, useLayoutEffect, useRef } from 'react';
import renderMathInElement from 'katex/contrib/auto-render';

const DELIMS = [
  { left: '$$', right: '$$', display: true },
  { left: '\\(', right: '\\)', display: false },
  { left: '$', right: '$', display: false },
];

export function typeset(el: HTMLElement) {
  try { renderMathInElement(el, { delimiters: DELIMS, throwOnError: false }); } catch { /* leave the source text */ }
}

export function Html({ html, className, as = 'div' }: { html: string; className?: string; as?: 'div' | 'span' | 'p' }) {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.innerHTML = html;
    typeset(el);
  }, [html]);
  return createElement(as, { ref, className });
}

/** Plain text of a small HTML label (for aria-labels and titles). */
export const textOf = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
