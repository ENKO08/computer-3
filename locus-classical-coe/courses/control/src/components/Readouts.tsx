import { useStore } from '../store/createStore';
import { SimStore } from '../store/sim';
import { Tex } from './Tex';
import { Badge, Card } from './ui';
import { fmt, fmtTeX, factoredTeX, polyTeX } from '../math/format';
import { poleZetaWn } from '../math/controlMath';
import { groupRoots } from '../math/poly';
import { C } from '../math/complex';

export function TFDisplay({ store, compact = false }: { store: SimStore; compact?: boolean }) {
  useStore(store, (s) => s.version);
  const s = store.get();
  const sys = store.system();
  const num = factoredTeX(sys.zeros);
  const den = factoredTeX(sys.poles);
  if (s.mode === 'locus') {
    const L = `\\dfrac{${num === '1' ? '1' : num}}{${den}}`;
    return (
      <div className="space-y-1.5 text-[14px]">
        <div className="overflow-x-auto"><Tex>{`L(s)=K\\,${L},\\quad K=${fmtTeX(s.K, 4)}`}</Tex></div>
        {!compact && <div className="overflow-x-auto text-ink-dim"><Tex>{`T(s)=\\dfrac{K\\,N(s)}{D(s)+K\\,N(s)}=\\dfrac{${polyTeX(sys.T.num)}}{${polyTeX(sys.T.den)}}`}</Tex></div>}
      </div>
    );
  }
  const k = sys.gainUsed;
  const kTex = Math.abs(k - 1) < 1e-12 ? '' : fmtTeX(k, 4);
  return (
    <div className="space-y-1.5 text-[14px]">
      <div className="overflow-x-auto"><Tex>{`T(s)=\\dfrac{${kTex}${num === '1' ? (kTex ? '' : '1') : num}}{${den}}`}</Tex></div>
      {!compact && sys.poles.length > 0 && <div className="overflow-x-auto text-ink-dim"><Tex>{`=\\dfrac{${polyTeX(sys.T.num)}}{${polyTeX(sys.T.den)}}`}</Tex></div>}
    </div>
  );
}

export function StabilityBadge({ store }: { store: SimStore }) {
  useStore(store, (s) => s.version);
  const st = store.system().stability;
  return <Badge kind={st.kind}>{st.kind === 'stable' ? '● Stable' : st.kind === 'marginal' ? '◐ Marginally stable' : '▲ Unstable'}</Badge>;
}

export function Readouts({ store, layout = 'grid' }: { store: SimStore; layout?: 'grid' | 'stack' }) {
  useStore(store, (s) => s.version);
  const s = store.get();
  const sys = store.system();
  const info = sys.info;
  const st = sys.stability;
  const sp = sys.specs;
  const tau = sys.firstOrderTau;
  const ok = st.kind === 'stable' && Number.isFinite(sys.final) && Math.abs(sys.final) > 1e-12;
  const ts = (v?: number) => (v === undefined ? '—' : v === Infinity ? `> ${fmt(sys.step.t[sys.step.t.length - 1], 3)}` : `${fmt(v, 3)} s`);
  const sec = (v?: number) => (v === undefined || !Number.isFinite(v) ? '—' : `${fmt(v, 3)} s`);
  const formula = (v: number | undefined, unit = ' s') => (v === undefined || !Number.isFinite(v) ? '—' : `${fmt(v, 3)}${unit}`);
  const under = sp && sp.zeta > 0 && sp.zeta < 1;
  const rows: [string, string, string, string?][] = ok
    ? [
        ['Rise time 0→100 %', sec(info.tr0100), under ? formula(sp!.tr) : '—', '(π − β)/ωd'],
        ['Rise time 10→90 %', sec(info.tr1090), tau ? formula(2.2 * tau) : '—', tau ? '2.2τ' : ''],
        ['Peak time tp', sec(info.tp), under ? formula(sp!.tp) : '—', 'π/ωd'],
        ['Overshoot %OS', `${fmt(info.os, 3)} %`, under ? formula(sp!.os, ' %') : sp ? '0 %' : tau ? '0 %' : '—', 'e^(−ζπ/√(1−ζ²))'],
        ['Settling ts (2 %)', ts(info.ts2), sp && sp.sigma > 0 ? formula(sp.ts2) : tau ? formula(4 * tau) : '—', sp ? '4/(ζωn)' : '4τ'],
        ['Settling ts (5 %)', ts(info.ts5), sp && sp.sigma > 0 ? formula(sp.ts5) : tau ? formula(3 * tau) : '—', sp ? '3/(ζωn)' : '3τ'],
        ['Final value y(∞)', fmt(sys.final, 4), '', ''],
        ['Step error e(∞)', fmt(1 - sys.final, 4), '', ''],
      ]
    : [];

  return (
    <div className={layout === 'grid' ? 'grid items-start gap-3 md:grid-cols-2 xl:grid-cols-[1.15fr_1fr_1.25fr]' : 'space-y-3'}>
      <Card title="System" right={<span className="font-mono text-[10.5px] text-ink-mute">{sys.step.method}</span>}>
        <div className="space-y-3 px-3.5 py-3">
          <TFDisplay store={store} />
          <div className="flex flex-wrap items-center gap-2">
            <StabilityBadge store={store} />
            <span className="text-[12px] text-ink-mute">{st.lhp} LHP · {st.jw} on jω · {st.rhp} RHP</span>
          </div>
          <p className="text-[12.5px] leading-relaxed text-ink-dim">{st.reason}</p>
          {sys.note && <p className="text-[12px] leading-relaxed text-au/90">{sys.note}</p>}
        </div>
      </Card>
      <Card title="Poles and zeros">
        <div className="max-h-64 space-y-1 overflow-y-auto px-3.5 py-2.5 font-mono text-[12px]">
          {s.mode === 'locus' && <div className="pb-1 font-sans text-[11px] uppercase tracking-wider text-ink-mute">Closed-loop poles at K = {fmt(s.K, 4)}</div>}
          <RootList roots={sys.clPoles} kind="pole" />
          {s.mode === 'pz' && sys.zeros.length > 0 && <RootList roots={sys.zeros} kind="zero" />}
          {s.mode === 'locus' && (
            <>
              <div className="pt-2 pb-1 font-sans text-[11px] uppercase tracking-wider text-ink-mute">Open loop</div>
              <RootList roots={sys.poles} kind="pole" muted />
              <RootList roots={sys.zeros} kind="zero" muted />
            </>
          )}
          {!sys.clPoles.length && <div className="text-ink-mute">No poles — add one with the buttons above.</div>}
        </div>
      </Card>
      <Card title="Step-response specs" right={<span className="text-[10.5px] text-ink-mute">measured · formula</span>} className="md:col-span-2 xl:col-span-1">
        {ok ? (
          <table className="w-full text-[12.5px]">
            <tbody>
              {rows.map(([k, m, f, hint], i) => (
                <tr key={i} className="border-t border-white/[0.04] first:border-0">
                  <td className="py-1.5 pl-3.5 text-ink-dim">{k}</td>
                  <td className="py-1.5 text-right font-mono text-au">{m}</td>
                  <td className="py-1.5 pr-3.5 text-right font-mono text-cy/85" title={hint}>{f}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="px-3.5 py-3 text-[12.5px] leading-relaxed text-ink-dim">
            {st.kind === 'unstable'
              ? 'No steady state: an unstable response has no final value, so overshoot and settling time are undefined.'
              : st.kind === 'marginal'
                ? 'The response never settles: with poles on the jω-axis the oscillation (or ramp) continues forever.'
                : 'The DC gain is zero, so the step response returns to 0 and percentage specs are undefined.'}
          </p>
        )}
        {ok && sp && (
          <p className="border-t border-white/[0.06] px-3.5 py-2 text-[11.5px] leading-relaxed text-ink-mute">
            Formula column uses the dominant pair: ζ = {fmt(sp.zeta, 3)}, ωn = {fmt(sp.wn, 3)}. It matches the measurement only for a pure second-order system; extra poles and zeros pull them apart.
          </p>
        )}
      </Card>
    </div>
  );
}

function RootList({ roots, kind, muted }: { roots: C[]; kind: 'pole' | 'zero'; muted?: boolean }) {
  const g = groupRoots(roots, 1e-6).filter((x) => x.r.im >= -1e-9);
  return (
    <>
      {g.map(({ r, m }, i) => {
        const pair = Math.abs(r.im) > 1e-9;
        const { zeta, wn } = poleZetaWn(r);
        return (
          <div key={kind + i} className={`flex items-center gap-2 ${muted ? 'opacity-70' : ''}`}>
            <span className={kind === 'pole' ? 'text-co' : 'text-mi'}>{kind === 'pole' ? '×' : '○'}</span>
            <span className="text-ink">{pair ? `${fmt(r.re, 4)} ± j${fmt(Math.abs(r.im), 4)}` : fmt(r.re, 4)}{m > 1 ? ` (×${m})` : ''}</span>
            <span className="ml-auto text-ink-mute">
              {kind === 'pole' && (pair ? `ζ ${fmt(zeta, 3)} · ωn ${fmt(wn, 3)}` : r.re < -1e-12 ? `τ ${fmt(-1 / r.re, 3)} s` : r.re > 1e-12 ? 'grows' : 'integrator')}
            </span>
          </div>
        );
      })}
    </>
  );
}
