import type { DetailedHTMLProps, HTMLAttributes } from 'react';

// <theme-toggle> is defined by theme/theme.js, which every page runs in its <head>.
declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'theme-toggle': DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement>;
    }
  }
}
