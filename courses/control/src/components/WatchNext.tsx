// "Watch next": the videos for a lesson. Inside the Claude artifact viewer they open on YouTube;
// on a normal web page (e.g. when the site is deployed) they can also play inline.
import { useState } from 'react';
import { VIDEOS, youtubeUrl, NESO_CHANNEL, Video } from '../lessons/videos';
import { Inline } from './Rich';

const topLevel = (() => {
  try { return window.top === window.self && !(window as any).claude; } catch { return false; }
})();

function VideoCard({ v, n }: { v: Video; n: number }) {
  const [play, setPlay] = useState(false);
  const neso = v.channel === NESO_CHANNEL;
  return (
    <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-bg-panel transition-colors hover:border-white/20">
      <div className="flex gap-3 p-2.5">
        <a
          href={youtubeUrl(v.id)}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => { if (topLevel) { e.preventDefault(); setPlay(!play); } }}
          className="group relative flex aspect-video w-[118px] shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/[0.08] bg-[radial-gradient(ellipse_at_30%_20%,rgba(88,196,221,0.18),transparent_65%),radial-gradient(ellipse_at_80%_90%,rgba(240,198,116,0.14),transparent_60%)]"
          aria-label={topLevel ? `Play ${v.title}` : `Watch ${v.title} on YouTube`}
        >
          {topLevel && <img src={`https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-75" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />}
          <span className="relative flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-bg/75 text-ink shadow-[0_0_18px_-4px_rgba(88,196,221,0.8)] transition-transform group-hover:scale-110">
            <svg viewBox="0 0 16 16" className="ml-0.5 h-3.5 w-3.5" fill="currentColor"><path d="M4 2.8v10.4L13 8z" /></svg>
          </span>
          <span className="absolute left-1 top-1 rounded bg-bg/80 px-1 font-mono text-[9.5px] text-ink-mute">{n}</span>
          {v.min && <span className="absolute bottom-1 right-1 rounded bg-bg/80 px-1 font-mono text-[9.5px] text-ink-dim">{v.min} min</span>}
        </a>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className={`self-start rounded px-1.5 py-px text-[10px] font-semibold uppercase tracking-wider ${neso ? 'bg-cy/10 text-cy' : 'bg-au/10 text-au'}`}>{v.channel}</span>
          <a href={youtubeUrl(v.id)} target="_blank" rel="noreferrer" className="text-[13.5px] font-semibold leading-snug text-ink hover:text-cy">{v.title}</a>
          <p className="text-[12px] leading-snug text-ink-dim"><Inline text={v.why} /></p>
        </div>
      </div>
      {play && (
        <div className="relative aspect-video w-full border-t border-white/[0.06] bg-black">
          <iframe className="absolute inset-0 h-full w-full" src={`https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0`} title={v.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
        </div>
      )}
    </div>
  );
}

export function WatchNext({ id }: { id: string }) {
  const list = VIDEOS[id];
  if (!list?.length) return null;
  const others = list.some((v) => v.channel !== NESO_CHANNEL);
  const noNeso = !list.some((v) => v.channel === NESO_CHANNEL);
  return (
    <section className="mt-12">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-serif text-[1.55rem] text-ink">Watch next</h2>
        <span className="text-[12px] text-ink-mute">{list.length} video{list.length > 1 ? 's' : ''} · opens on YouTube</span>
      </div>
      <p className="mt-1 text-[13.5px] text-ink-dim">Done reading? These go over the same ideas another way — watch them in order.</p>
      <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
        {list.map((v, i) => <VideoCard key={v.id + i} v={v} n={i + 1} />)}
      </div>
      {others && (
        <p className="mt-3 text-[12px] leading-relaxed text-ink-mute">
          {noNeso
            ? 'Neso Academy’s Control Systems series does not reach this topic (it covers modelling, block diagrams, signal-flow graphs, Routh–Hurwitz and sensitivity), so these come from other channels.'
            : 'Neso Academy first; the gold-labelled videos fill in what Neso’s series does not cover.'}
        </p>
      )}
    </section>
  );
}
