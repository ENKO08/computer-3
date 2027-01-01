// Branding. The CALMA build links back to the CALMA home page; the standalone build (VITE_STANDALONE=1)
// is the separate COE371 site and has no CALMA links.
const standalone = import.meta.env.VITE_STANDALONE === '1';

export const COURSE = {
  standalone,
  /** suffix for page titles */
  site: standalone ? 'COE371' : 'CALMA',
  homeTitle: standalone ? 'COE371 | Linear Electronics' : 'Linear Electronics | CALMA',
};
