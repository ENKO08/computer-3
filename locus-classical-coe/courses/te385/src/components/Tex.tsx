import katex from 'katex';
import 'katex/dist/katex.min.css';
import { Fragment } from 'react';
import { cx } from './ui';

const cache = new Map<string, string>();
function render(src: string, block: boolean): string {
  const key = (block ? 'b' : 'i') + src;
  let html = cache.get(key);
  if (html === undefined) {
    html = katex.renderToString(src, { displayMode: block, throwOnError: false, errorColor: '#f85149' });
    if (cache.size > 2000) cache.clear();
    cache.set(key, html);
  }
  return html;
}

/** Inline maths. */
export const M = ({ children, className }: { children: string; className?: string }) => <span className={className} dangerouslySetInnerHTML={{ __html: render(children, false) }} />;

/** A line of maths on its own. Scrolls sideways inside its own box when it is too long for a phone. */
export const Line = ({ children, className }: { children: string; className?: string }) => (
  <div className={cx('scroll-x eq', className)} dangerouslySetInnerHTML={{ __html: render(children, true) }} />
);

const SHORT = 22;
/** Text with $LaTeX$ in it. Punctuation after a short formula stays on its line. */
export function Rich({ children }: { children: string }) {
  const parts = children.split('$');
  return (
    <>
      {parts.map((part, i) => {
        if (i % 2 === 0) return <Fragment key={i}>{i > 0 && parts[i - 1].length < SHORT ? part.replace(/^[.,;:?!)]+/, '') : part}</Fragment>;
        const tail = part.length < SHORT ? /^[.,;:?!)]+/.exec(parts[i + 1] ?? '')?.[0] : undefined;
        return tail ? (
          <span key={i} className="whitespace-nowrap">
            <M>{part}</M>
            {tail}
          </span>
        ) : (
          <M key={i}>{part}</M>
        );
      })}
    </>
  );
}
