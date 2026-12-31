// Every MATH 351 widget, by the name lessons use in `@widget name | arg`.
import type { ReactNode } from 'react';
import { EliminationLab, ChopLab, PivotLab } from './ElimLabs';
import { LULab, InverseLab, CholeskyLab, TridiagLab } from './FactorLabs';
import { JacobiLab, SeidelLab, SORLab } from './IterLabs';
import { FixedPointLab, NewtonLab } from './NonlinearLabs';
import { DirectLab, LagrangeLab, DividedLab } from './InterpLabs';
import { TrapLab, SimpsonLab, Simpson38Lab } from './QuadLabs';

export const WIDGETS: Record<string, (arg: string) => ReactNode> = {
  elim: (a) => <EliminationLab arg={a} />,
  chop: (a) => <ChopLab arg={a} />,
  pivot: (a) => <PivotLab arg={a} />,
  lu: (a) => <LULab arg={a} />,
  inverse: (a) => <InverseLab arg={a} />,
  cholesky: (a) => <CholeskyLab arg={a} />,
  tridiag: (a) => <TridiagLab arg={a} />,
  jacobi: (a) => <JacobiLab arg={a} />,
  seidel: (a) => <SeidelLab arg={a} />,
  sor: (a) => <SORLab arg={a} />,
  fixedpt: (a) => <FixedPointLab arg={a} />,
  newton: (a) => <NewtonLab arg={a} />,
  direct: (a) => <DirectLab arg={a} />,
  lagrange: (a) => <LagrangeLab arg={a} />,
  divided: (a) => <DividedLab arg={a} />,
  trap: (a) => <TrapLab arg={a} />,
  simpson: (a) => <SimpsonLab arg={a} />,
  simpson38: (a) => <Simpson38Lab arg={a} />,
};
