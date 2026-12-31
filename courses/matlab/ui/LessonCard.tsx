// The "Try it in MATLAB" card a lesson shows when the MATLAB Lab has examples for it.
import type { LabExample } from './MatlabLab';

export function MatlabCard({ examples }: { examples: LabExample[] }) {
  if (!examples.length) return null;
  return (
    <div className="reveal my-7 rounded-xl border border-accent/25 bg-gradient-to-r from-accent/[0.08] to-transparent p-4">
      <div className="mb-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-accent/40 bg-bg text-accent" aria-hidden>
          <svg width="18" height="18" viewBox="0 0 16 16"><path d="M1 13 L5 7 L8 10 L12 3 L15 13 Z" fill="currentColor" fillOpacity="0.35" /><path d="M1 13 L5 7 L8 10 L12 3 L15 13" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" /></svg>
        </span>
        <span className="text-[14px] font-semibold text-ink">Try it in MATLAB</span>
        <span className="text-[12.5px] text-ink-dim">Run the code here in your browser; it runs unchanged in MATLAB.</span>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {examples.map((e) => (
          <a key={e.id} href={`#matlab-${e.id}`} className="group rounded-lg border border-white/[0.08] bg-bg/60 px-3.5 py-2.5 transition-colors hover:border-accent/40">
            <span className="block text-[13.5px] font-semibold text-ink group-hover:text-accent">{e.title}</span>
            <span className="mt-0.5 block text-[12.5px] leading-snug text-ink-dim">{e.blurb}</span>
            <span className="mt-1.5 block text-[11.5px] font-semibold uppercase tracking-[0.1em] text-accent/80 group-hover:text-accent">Open in the MATLAB Lab →</span>
          </a>
        ))}
      </div>
    </div>
  );
}
