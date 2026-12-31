import { useEffect } from 'react';
import { Simulator } from '../components/Simulator';
import { simStore } from '../store/sim';

export function SimView() {
  useEffect(() => { document.title = 'Simulator · Classical Control · CALMA'; }, []);
  return (
    <div className="mx-auto max-w-[1500px] px-4 pb-20 pt-6 lg:px-6">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-[2rem] leading-tight text-ink">Simulator</h1>
          <p className="mt-1 max-w-3xl text-[14px] text-ink-dim">
            Left: the s-plane. Right: the response it produces, computed live, and a mass–spring–damper moving in step with it. In <span className="text-ink">pole–zero</span> mode you place the closed-loop poles and zeros of T(s); in <span className="text-ink">root-locus</span> mode you place the open-loop poles and zeros and vary the gain K.
          </p>
        </div>
      </div>
      <Simulator store={simStore} />
    </div>
  );
}
