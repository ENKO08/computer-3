/** The CALMA mark: a step response that overshoots, rings, and settles. */
export function CalmMark({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect x="0.5" y="0.5" width="31" height="31" rx="8" fill="rgb(var(--t-tile))" stroke="rgba(255,255,255,0.16)" />
      <path d="M5 22C7.5 6 10 6 12 16c1.6 6.5 3.4 6.5 5 0 1.1-3.8 2.4-3.8 3.5 0 .8 2.2 1.8 2.2 2.5 0" fill="none" stroke="#58C4DD" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M23 16h4.5" stroke="#F0C674" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
