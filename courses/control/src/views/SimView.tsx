import { useEffect } from 'react';
import { Simulator } from '../components/Simulator';
import { simStore } from '../store/sim';
import { useStore } from '../store/createStore';

export function SimView() {
  const mode = useStore(simStore, (s) => s.mode);
  useEffect(() => { document.title = 'Simulator | Classical Control | CALMA'; }, []);
  return (
    <div className="mx-auto max-w-[1500px] px-4 pb-20 pt-6 lg:px-6">
      <h1 className="font-serif text-[2rem] leading-tight text-ink">Simulator</h1>
      <p className="mb-6 mt-1.5 max-w-[62ch] text-[15px] leading-relaxed text-ink-dim">
        {mode === 'locus'
          ? 'Place the open-loop poles and zeros, then change the gain K and watch the closed-loop poles travel.'
          : 'Drag a pole and watch the response change. Pull a pair together onto the real axis for critical damping; pull past it and the pair splits in two.'}
      </p>
      <Simulator store={simStore} />
    </div>
  );
}
