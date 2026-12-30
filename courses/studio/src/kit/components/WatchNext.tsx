// "Watch next": the videos for a lesson. Inside the Claude artifact viewer they open on YouTube;
// on a normal web page (e.g. when the site is deployed) they can also play inline.
import { useState } from 'react';
import type { Video } from '../types';
import { C } from '../course';
import { Inline } from './Rich';

export const youtubeUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;

const topLevel = (() => {
  try { return window.top === window.self && !(window as any).claude; } catch { return false; }
})();

function VideoCard({ v, n, preferred }: { v: Video; n: number; preferred: boolean }) {
  const [play, setPlay] = useState(false);
  return (
    <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-bg-panel transition-colors hover:border-white/20">
      <div className="flex gap-3 p-2.5">
        <a
          href={youtubeUrl(v.id)}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => { if (topLevel) { e.preventDefault(); setPlay(!play); } }}
          className="group relative flex aspect-video w-[118px] shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/[0.08] bg-[radial-gradient(ellipse_at_30%_20%,rgb(var(--accent)/0.22),transparent_65%),radial-gradient(ellipse_at_80%_90%,rgba(240,198,116,0.12),transparent_60%)]"
          aria-label={topLevel ? `Play ${v.title}` : `Watch ${v.title} on YouTube`}
        >
          {topLevel && <img src={`https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-75" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />}
          <span className="relative flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-bg/75 text-ink shadow-[0_0_18px_-4px_rgb(var(--accent)/0.9)] transition-transform group-hover:scale-110">
            <svg viewBox="0 0 16 16" className="ml-0.5 h-3.5 w-3.5" fill="currentColor"><path d="M4 2.8v10.4L13 8z" /></svg>
          </span>
          <span className="absolute left-1 top-1 rounded bg-bg/80 px-1 font-mono text-[9.5px] text-ink-mute">{n}</span>
          {v.min && <span className="absolute bottom-1 right-1 rounded bg-bg/80 px-1 font-mono text-[9.5px] text-ink-dim">{v.min} min</span>}
        </a>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className={`self-start rounded px-1.5 py-px text-[10px] font-semibold uppercase tracking-wider ${preferred ? 'bg-accent/[0.12] text-accent' : 'bg-au/10 text-au'}`}>{v.channel}</span>
          <a href={youtubeUrl(v.id)} target="_blank" rel="noreferrer" className="text-[13.5px] font-semibold leading-snug text-ink hover:text-accent">{v.title}</a>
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
  const course = C();
  const list = course.videos[id];
  if (!list?.length) return null;
  const pref = course.preferredChannel;
  const isPref = (v: Video) => !!pref && v.channel === pref;
  const others = list.some((v) => !isPref(v));
  const none = !list.some(isPref);
  return (
    <div>
      <p className="text-[13.5px] text-ink-dim">The same ideas explained another way — watch them in order. {list.length} video{list.length > 1 ? 's' : ''}, opening on YouTube.</p>
      <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
        {list.map((v, i) => <VideoCard key={v.id + i} v={v} n={i + 1} preferred={isPref(v)} />)}
      </div>
      {others && pref && (
        <p className="mt-3 text-[12px] leading-relaxed text-ink-mute">
          {none
            ? `${pref} has no video on this exact topic, so these come from other well-regarded channels.`
            : `${pref} first; the gold-labelled videos come from other channels and take another angle on the topic.`}
        </p>
      )}
    </div>
  );
}
