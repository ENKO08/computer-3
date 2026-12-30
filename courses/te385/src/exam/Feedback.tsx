import { Rich } from '../components/Tex';
import { Button, cx } from '../components/ui';
import type { Question, SimPreset } from '../data/types';
import { LETTERS } from './engine';

const LAB_NAME: Record<SimPreset['lab'], string> = {
  sim: 'simulator',
  classify: 'signal types lab',
  ops: 'signal operations lab',
  series: 'Fourier series lab',
  transform: 'Fourier transform lab',
  laplace: 'Laplace lab',
  ztrans: 'z-transform lab',
  systems: 'system properties lab',
};

export function Feedback({ q, order, answer, onSimulate }: { q: Question; order: string[]; answer: string | undefined; onSimulate: (q: Question) => void }) {
  const letter = (id: string) => LETTERS[order.indexOf(id)];
  const right = answer === q.correct;
  const trap = q.options.find((o) => o.id === q.trap)!;
  const others = q.options.filter((o) => o.id !== q.correct && o.id !== q.trap).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  return (
    <div className="mt-5 rounded-lg border border-line bg-well">
      <p className={cx('rounded-t-lg px-4 py-3 text-lg font-semibold', right ? 'bg-ctrl text-bg' : 'bg-alert text-bg')} role="status">
        {right ? 'Correct.' : answer ? `Not this time. You chose ${letter(answer)}, the answer is ${letter(q.correct)}.` : `Not answered. The answer is ${letter(q.correct)}.`}
      </p>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 p-4 sm:p-5">
        <div>
          <h4 className="mb-2 font-head text-lg font-semibold">{`Why ${letter(q.correct)} is right`}</h4>
          <ol className="grid max-w-[75ch] grid-cols-[minmax(0,1fr)] list-decimal gap-2 pl-6 marker:font-mono marker:text-mute">
            {q.steps.map((s, i) => (
              <li key={i} className="pl-1">
                <div className="scroll-x py-0.5">
                  <Rich>{s}</Rich>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div className="rounded-md border border-addr p-4">
          <h4 className="mb-1 font-head text-lg font-semibold text-addr">{`The main trap: ${letter(q.trap)}${answer === q.trap ? ', which you picked' : ''}`}</h4>
          <p className="scroll-x max-w-[75ch]">
            <Rich>{trap.why!}</Rich>
          </p>
        </div>
        <div>
          <h4 className="mb-1 font-head text-lg font-semibold">The other options</h4>
          <ul className="grid max-w-[75ch] gap-2">
            {others.map((o) => (
              <li key={o.id} className="grid grid-cols-[1.75rem_minmax(0,1fr)]">
                <span className={cx('font-mono font-bold', o.id === answer ? 'text-alert' : 'text-mute')}>{letter(o.id)}</span>
                <span className="scroll-x min-w-0">
                  <Rich>{o.why!}</Rich>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <p className="max-w-[75ch] text-lg font-semibold"><Rich>{q.takeaway}</Rich></p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-4">
          {q.sim && (
            <Button kind="main" onClick={() => onSimulate(q)}>
              Simulate this
            </Button>
          )}
          <span className="text-sm text-mute">{q.sim ? `Opens the ${LAB_NAME[q.sim.lab]} with these values. ` : ''}Source: {q.source}</span>
        </div>
      </div>
    </div>
  );
}
