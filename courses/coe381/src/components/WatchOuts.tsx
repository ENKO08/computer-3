import { CONFLICTS, SHEET_FIXES } from '../data/watchouts';
import { Panel } from './ui';

export function WatchOuts() {
  return (
    <div className="grid gap-5">
      <div>
        <h1 className="text-[32px] sm:text-[38px]">Watch-outs</h1>
        <p className="mt-1 max-w-[70ch] text-mute">Places where the notes, the video, the past papers and the arithmetic do not agree. Know these before the exam.</p>
      </div>
      <Panel title={`${SHEET_FIXES.length} wrong answers on the mid-sem answer sheet`}>
        <p className="mb-4 max-w-[75ch]">
          The typed answer sheet was checked against the February 2024 paper it matches. Its answers from 33 to 41 are also listed in a different order from the paper, so they are matched here by content. The calculated ones are confirmed by the same code that runs the labs.
        </p>
        <div className="grid gap-2">
          {SHEET_FIXES.map((f) => (
            <div key={f.q} className="grid gap-x-5 gap-y-1 rounded-md border border-line bg-well p-3 md:grid-cols-[3rem_15rem_16rem_1fr]">
              <span className="font-mono text-lg font-bold">Q{f.q}</span>
              <span className="text-alert line-through decoration-1">{f.sheet}</span>
              <span className="font-semibold text-ctrl">{f.right}</span>
              <span className="text-[15px]">{f.because}</span>
            </div>
          ))}
        </div>
      </Panel>
      <div className="grid gap-4 md:grid-cols-2">
        {CONFLICTS.map((c) => (
          <Panel key={c.title} title={c.title}>
            <dl className="grid gap-3">
              <div>
                <dt className="text-sm text-mute">What the source says</dt>
                <dd>{c.says}</dd>
              </div>
              <div>
                <dt className="text-sm text-mute">What is true</dt>
                <dd>{c.really}</dd>
              </div>
              <div>
                <dt className="text-sm text-addr">In the exam</dt>
                <dd className="font-semibold">{c.exam}</dd>
              </div>
            </dl>
          </Panel>
        ))}
      </div>
    </div>
  );
}
