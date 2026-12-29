import { CONFLICTS, FIXES } from '../data/watchouts';
import { Rich } from './Tex';
import { Panel } from './ui';

export function WatchOuts() {
  return (
    <div className="grid gap-5">
      <div>
        <h1 className="text-[32px] sm:text-[38px]">Watch-outs</h1>
        <p className="mt-1 max-w-[70ch] text-mute">Places where the slides contradict each other or do not survive a calculation. Know these before the exam, and ask your lecturer about any that affect marks.</p>
      </div>
      <Panel title={`${FIXES.length} slips to correct in your notes`}>
        <div className="grid gap-2">
          <div className="hidden gap-x-5 px-3 text-sm text-mute lg:grid lg:grid-cols-[10rem_17rem_16rem_minmax(0,1fr)]">
            <span>Where</span>
            <span>Printed</span>
            <span>Should be</span>
            <span>Why</span>
          </div>
          {FIXES.map((f) => (
            <div key={f.where} className="grid items-center gap-x-5 gap-y-2 rounded-md border border-line bg-well p-3 lg:grid-cols-[10rem_17rem_16rem_minmax(0,1fr)]">
              <span className="font-semibold">{f.where}</span>
              <span className="scroll-x min-w-0 text-alert"><span className="mr-2 text-sm text-mute lg:hidden">Printed</span><Rich>{f.printed}</Rich></span>
              <span className="scroll-x min-w-0 text-ctrl"><span className="mr-2 text-sm text-mute lg:hidden">Should be</span><Rich>{f.right}</Rich></span>
              <span className="scroll-x min-w-0 text-[15px]"><Rich>{f.because}</Rich></span>
            </div>
          ))}
        </div>
      </Panel>
      <h2 className="mt-2 text-2xl">Conventions and wording</h2>
      <div className="grid gap-4 md:grid-cols-2">
        {CONFLICTS.map((c) => (
          <Panel key={c.title} title={<Rich>{c.title}</Rich>}>
            <dl className="grid gap-3">
              {([['What the slides say', c.says], ['What is true', c.really], ['In the exam', c.exam]] as const).map(([t, d], i) => (
                <div key={t} className="min-w-0">
                  <dt className={i === 2 ? 'text-sm text-addr' : 'text-sm text-mute'}>{t}</dt>
                  <dd className={i === 2 ? 'scroll-x font-semibold' : 'scroll-x'}><Rich>{d}</Rich></dd>
                </div>
              ))}
            </dl>
          </Panel>
        ))}
      </div>
    </div>
  );
}
