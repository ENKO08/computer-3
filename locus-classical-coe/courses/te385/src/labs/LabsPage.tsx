import { type ComponentType, useEffect, useRef } from 'react';
import { cx } from '../components/ui';
import type { LabId } from '../data/types';
import { ClassifyLab } from './ClassifyLab';
import { OpsLab } from './OpsLab';
import { LaplaceLab, ZLab } from './PlaneLab';
import { SeriesLab } from './SeriesLab';
import { SystemsLab } from './SystemsLab';
import { TransformLab } from './TransformLab';

export type LabTab = Exclude<LabId, 'sim'>;

export const LABS: { id: LabTab; name: string; about: string; View: ComponentType }[] = [
  { id: 'classify', name: 'Signal types', about: 'Find the period of a sum, sample a sinusoid, and see why a signal has energy, power or neither.', View: ClassifyLab },
  { id: 'ops', name: 'Signal operations', about: 'Shift, scale and flip in either order, or build a waveform out of steps and ramps.', View: OpsLab },
  { id: 'series', name: 'Fourier series', about: 'Add harmonics one at a time and read every coefficient.', View: SeriesLab },
  { id: 'transform', name: 'Fourier transform', about: 'Stretch, delay and modulate a pulse, and watch its spectrum answer.', View: TransformLab },
  { id: 'laplace', name: 'Laplace and ROC', about: 'Poles, zeros and regions of convergence, in both directions.', View: LaplaceLab },
  { id: 'ztrans', name: 'z-transform and ROC', about: 'The same ideas for sequences, with the unit circle in place of the jω-axis.', View: ZLab },
  { id: 'systems', name: 'System properties', about: 'Test a system by experiment. Both sides of each definition are drawn, so you can see where they part.', View: SystemsLab },
];
export function LabsPage({ lab, onLab, nonce }: { lab: LabTab; onLab: (l: LabTab) => void; nonce: number }) {
  const cur = LABS.find((l) => l.id === lab) ?? LABS[0];
  const strip = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = strip.current;
    const on = nav?.querySelector<HTMLElement>('[aria-current]');
    if (nav && on) nav.scrollLeft = on.offsetLeft - (nav.clientWidth - on.offsetWidth) / 2;
  }, [cur.id]);
  return (
    <div className="grid gap-5 lg:grid-cols-[13rem_minmax(0,1fr)]">
      <nav ref={strip} aria-label="Labs" className="relative -mx-4 overflow-x-auto px-4 lg:sticky lg:top-20 lg:mx-0 lg:self-start lg:overflow-visible lg:px-0">
        <ul className="flex gap-1 lg:flex-col">
          {LABS.map((l) => (
            <li key={l.id} className="shrink-0">
              <button
                type="button"
                aria-current={l.id === cur.id ? 'page' : undefined}
                onClick={() => onLab(l.id)}
                className={cx('min-h-11 w-full rounded-md px-3 text-left font-semibold whitespace-nowrap', l.id === cur.id ? 'bg-raise text-ink' : 'text-mute hover:text-ink')}
              >
                {l.name}
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <div className="min-w-0">
        <h1 className="text-[32px] sm:text-[38px]">{cur.name}</h1>
        <p className="mt-1 mb-4 max-w-[70ch] text-mute">{cur.about}</p>
        <cur.View key={`${cur.id}${nonce}`} />
      </div>
    </div>
  );
}
