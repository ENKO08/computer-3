import type { DetailedHTMLProps, HTMLAttributes } from 'react';

// <theme-toggle> is defined by theme/theme.js, which every page runs in its <head>.
declare global {
  namespace JSX {
    interface IntrinsicElements { 'theme-toggle': DetailedHTMLProps<HTMLAttributes<HTMLElement> & { class?: string }, HTMLElement> }
  }
}
