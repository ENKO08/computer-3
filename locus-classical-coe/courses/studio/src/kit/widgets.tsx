import type { ReactNode } from 'react';
import { C } from './course';

/** Draw a widget from the course's registry. A missing name is a content bug: the tests list every name used. */
export function renderWidget(name: string, arg: string, key: string): ReactNode {
  const w = C().widgets[name];
  if (!w) return <div key={key} className="rounded-lg border border-co/40 bg-co/10 px-3 py-2 text-[13px] text-co">Missing visual: {name}</div>;
  return <div key={key}>{w(arg)}</div>;
}
