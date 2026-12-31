// The standalone COE371 mark: a die with a gate stripe crossing an active stripe (a transistor).
export function ChipMark({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect x="0.5" y="0.5" width="31" height="31" rx="8" fill="rgb(var(--t-tile))" stroke="rgba(255,255,255,0.16)" />
      <rect x="7" y="13" width="18" height="6" rx="1" fill="#83C167" opacity="0.85" />
      <rect x="13.5" y="6" width="5" height="20" rx="1" fill="#FC6255" />
      <rect x="9" y="14.6" width="2.6" height="2.8" fill="#C297FF" />
      <rect x="20.4" y="14.6" width="2.6" height="2.8" fill="#C297FF" />
    </svg>
  );
}
