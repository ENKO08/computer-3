import { ReactNode } from 'react';
import { ModeExplorer, ModelWidget, FirstOrderWidget, FirstOrderFit, DampingWidget, ThirdPoleWidget, LocusMini, CompensateWidget, SensitivityWidget, InputsWidget } from './Basic';
import { PFExplorer } from './PFExplorer';
import { BlockRules, ReductionStepper } from './BlockDiagrams';
import { MasonLab } from './MasonLab';
import { RouthLab } from './RouthLab';
import { SSELab } from './SSELab';
import { MiniSim } from '../components/MiniSim';
import { BDFigure, BDWalk } from './bd';
import { Circuit, CircuitName, RLCWorkbench } from './circuits';
import { FindTimeWidget } from './findTime';
import { OpenClosedDemo, ComplexExplorer, QuadraticRoots, ExpWidget } from './foundations';

export function renderWidget(name: string, arg: string, key: string): ReactNode {
  switch (name) {
    case 'modes': return <ModeExplorer key={key} />;
    case 'pf': return <PFExplorer key={key} initial={arg || undefined} />;
    case 'msd-model': return <ModelWidget key={key} kind="msd" />;
    case 'rlc-model': return <ModelWidget key={key} kind="rlc" />;
    case 'block-rules': return <BlockRules key={key} />;
    case 'block-example': return <ReductionStepper key={key} />;
    case 'mason': return <MasonLab key={key} initial={arg || undefined} />;
    case 'first-order': return <FirstOrderWidget key={key} />;
    case 'first-order-fit': return <FirstOrderFit key={key} />;
    case 'damping': return <DampingWidget key={key} />;
    case 'third-pole': return <ThirdPoleWidget key={key} />;
    case 'zero-effect': return <ThirdPoleWidget key={key} zero />;
    case 'routh': return <RouthLab key={key} initial={arg || undefined} />;
    case 'sse': return <SSELab key={key} initial={arg || undefined} />;
    case 'sensitivity': return <SensitivityWidget key={key} />;
    case 'locus': return <LocusMini key={key} preset={arg || 'rl-ex3'} />;
    case 'compensate': return <CompensateWidget key={key} what={arg === 'pole' ? 'pole' : 'zero'} />;
    case 'inputs': return <InputsWidget key={key} />;
    case 'mini': return <MiniSim key={key} preset={arg} msd />;
    case 'bd': return <BDFigure key={key} id={arg} />;
    case 'bd-walk': return <BDWalk key={key} id={arg} />;
    case 'circuit': {
      const [name, out = 'vc', dom = 't'] = arg.split(':');
      return <Circuit key={key} name={name as CircuitName} out={out} sdom={dom === 's'} />;
    }
    case 'rlc-bench': return <RLCWorkbench key={key} />;
    case 'find-time': return <FindTimeWidget key={key} initial={arg || 'k'} />;
    case 'open-closed': return <OpenClosedDemo key={key} />;
    case 'complex': return <ComplexExplorer key={key} />;
    case 'quadratic': return <QuadraticRoots key={key} />;
    case 'exp': return <ExpWidget key={key} />;
    default: return <div key={key} className="text-co">Unknown widget: {name}</div>;
  }
}
