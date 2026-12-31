// Practice-lab topics, each tied to the lessons it practises.
export type Topic = 'opamp-ideal' | 'opamp-real' | 'semis' | 'diodes' | 'mosfet' | 'bjt' | 'amps' | 'freq' | 'cmos' | 'fab';

export const TOPICS: { id: Topic; label: string; lessons: string[] }[] = [
  { id: 'opamp-ideal', label: 'Ideal op amps & finite gain', lessons: ['opamp-ideal', 'opamp-gain'] },
  { id: 'opamp-real', label: 'Bandwidth, slewing & offsets', lessons: ['opamp-bw', 'opamp-large', 'opamp-dc'] },
  { id: 'semis', label: 'Carriers & pn junctions', lessons: ['carriers', 'pn-junction'] },
  { id: 'diodes', label: 'Diodes', lessons: ['diode-models'] },
  { id: 'mosfet', label: 'MOSFETs', lessons: ['mosfet-iv', 'short-channel'] },
  { id: 'bjt', label: 'BJTs', lessons: ['bjt-iv'] },
  { id: 'amps', label: 'Small signal & CS amplifier', lessons: ['small-signal', 'cs-amp'] },
  { id: 'freq', label: 'Frequency response & op-amp design', lessons: ['miller', 'two-stage'] },
  { id: 'cmos', label: 'CMOS inverter: VTC, delay & power', lessons: ['cmos-vtc', 'delay-power'] },
  { id: 'fab', label: 'Fabrication', lessons: ['fabrication'] },
];
