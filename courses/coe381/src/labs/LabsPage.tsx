import { type ComponentType, useEffect, useRef } from 'react';
import { cx } from '../components/ui';
import type { LabId } from '../data/types';
import { AluLab } from './AluLab';
import { DecodeLab } from './DecodeLab';
import { InterruptLab } from './InterruptLab';
import { PerfLab } from './PerfLab';
import { PipelineLab } from './PipelineLab';
import { RadixLab } from './RadixLab';
import { SerialLab } from './SerialLab';
import { SignalsLab } from './SignalsLab';

export type LabTab = Exclude<LabId, 'cpu'>;

export const LABS: { id: LabTab; name: string; about: string; View: ComponentType }[] = [
  { id: 'alu', name: 'ALU and flags', about: 'Type two numbers and watch every carry, then see how each PSW flag is worked out.', View: AluLab },
  { id: 'radix', name: 'Number systems', about: 'The four axioms from Lecture 1, worked step by step on any number, fractions included.', View: RadixLab },
  { id: 'perf', name: 'CPI and speedup', about: 'Compare two machines, or see how far Amdahl’s Law lets you go.', View: PerfLab },
  { id: 'signals', name: 'Buses and signals', about: 'Tri-state buffers, active-low pins, bus contention, and memory timing.', View: SignalsLab },
  { id: 'decode', name: 'Address decoding', about: 'Pick chips and a strategy, then follow an address to the cell it reaches.', View: DecodeLab },
  { id: 'pipeline', name: 'Pipelining', about: 'See where stalls come from, and what a pipeline really does to clock and latency.', View: PipelineLab },
  { id: 'serial', name: 'UART, I²C, SPI', about: 'Real waveforms for all three protocols in the Lecture 7 video.', View: SerialLab },
  { id: 'irq', name: 'Interrupts', about: 'Priorities, masking and nesting on a timeline, with the stack underneath.', View: InterruptLab },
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
