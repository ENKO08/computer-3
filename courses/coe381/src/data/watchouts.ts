/** Places where the sources disagree with each other or with a calculation. */

export interface SheetFix {
  q: string;
  sheet: string;
  right: string;
  because: string;
}

/** The typed mid-sem answer sheet, checked against the February 2024 paper (COE/MIDSEM/509). */
export const SHEET_FIXES: SheetFix[] = [
  { q: '15', sheet: 'Fair Child Semiconductors', right: 'B. Integrated Electronics', because: 'Intel (INTegrated ELectronics) made the 4004 in 1971. Lecture 2, slide 9.' },
  { q: '16', sheet: 'None of the above', right: 'C. Fifth Generation', because: 'Lecture 2, slide 21 says we have been in the fifth generation since 1995.' },
  { q: '18', sheet: 'NMOS', right: 'B. HMOS', because: 'NMOS belongs to the second generation (8-bit). The marked 2023 paper also ticks HMOS. The slides leave this to a linked video.' },
  { q: '23', sheet: 'It is less fragile', right: 'D. It has a longer lifespan', because: 'An HDD has moving parts, so it is more fragile than an SSD. The marked 2023 paper ticks lifespan.' },
  { q: '33', sheet: '8 chips (listed under 38)', right: 'A. 4 chips', because: 'A quarter of 2³⁴ bytes is 4 GB, and 4 GB ÷ 1 GB = 4.' },
  { q: '37', sheet: '4 GB (listed under 33)', right: 'B. 12 GB', because: '16 GB addressable − 4 GB fitted = 12 GB unused. 4 GB is the part that is used.' },
  { q: '38', sheet: '32 GB (listed under 34)', right: 'C. 16 GB', because: '34 address lines reach 2³⁴ bytes = 16 GB.' },
  { q: '39', sheet: '$00000000 to $1FFF FFFF', right: 'A. $00000000 to $3FFF FFFF', because: 'A 1 GB chip has 2³⁰ cells, so its last address is 2³⁰ − 1 = $3FFF FFFF. $1FFF FFFF covers only 512 MB.' },
  { q: '40', sheet: '$1 0000 0000 to $1 1FFF FFFF', right: 'D. $1 0000 0000 to $1 3FFF FFFF', because: 'The first image starts when the unused line A32 is 1, and it is the same size as the chip.' },
  { q: '44', sheet: 'Active High Tri-state buffer', right: 'D. Active Low Tri-state buffer', because: 'Lecture 4, slide 27: active-low is preferred because 0 V is easy to generate.' },
  { q: '45', sheet: 'Input 1, enable 1, output 1', right: 'D. Input 0, enable 0, output 0', because: 'It follows from 44. An active-low buffer passes data when the enable is 0.' },
  { q: '46', sheet: '3537.526', right: 'B. 5357.526', because: 'AEF = 1010 1110 1111 = 101 011 101 111 = 5357 in octal.' },
  { q: '47', sheet: '2BC.EA1', right: 'D. 2BC.EA8', because: '.725 = 111 010 101, which regroups as 1110 1010 1000. The last group is padded on the right.' },
];

export interface Conflict {
  title: string;
  says: string;
  really: string;
  exam: string;
}

export const CONFLICTS: Conflict[] = [
  {
    title: 'Does a pipeline reduce latency?',
    says: 'Lecture 6, slide 14 lists “reduced latency” as an advantage.',
    really: 'Throughput goes up. One instruction usually takes a little longer, because every stage is stretched to the slowest stage plus a latch.',
    exam: 'If the options copy the slide, reduced latency is on its list. If you are given stage times, calculate.',
  },
  {
    title: 'Does I²C have an acknowledge?',
    says: 'The table in the Lecture 7 video says “no acknowledge” for both I²C and SPI.',
    really: 'I²C has an ACK bit after every byte: the receiver pulls SDA low on the ninth clock. SPI has none.',
    exam: 'SPI having no acknowledge is safe. For I²C, look at whether the question quotes the table or asks about the ninth clock.',
  },
  {
    title: 'Which bit does a UART send first?',
    says: 'The video animates 198 with the most significant bit first: 1 1 0 0 0 1 1 0.',
    really: 'Real UARTs send the least significant bit first. The oscilloscope shot in the same video shows START, then 0 1 1 0 0 0 1 1.',
    exam: 'For a waveform question, assume LSB first unless told otherwise.',
  },
  {
    title: 'Does RISC run one instruction per clock?',
    says: 'Lecture 3, slide 21 says each RISC instruction executes in a single clock cycle.',
    really: 'That is the design goal. Loads, branches and stalls push the average above 1. The 100-question paper (Q52) marks “always exactly 1.0” as wrong.',
    exam: 'Be suspicious of options that say always, every or never.',
  },
  {
    title: 'What does C mean after a subtraction?',
    says: 'The notes do not define it. The 100-question paper describes SUB as A + NOT B + 1.',
    really: 'On the 8085 and x86, C = 1 means a borrow. The raw carry-out of the adder is the opposite. For 5 − 8 there is a borrow and no carry-out.',
    exam: 'Look for the convention in the question. N, Z and V are the same either way.',
  },
  {
    title: 'Where is the “upper half” of the memory map?',
    says: 'Lecture 5 places chips on the “upper half”, starting from $0000 upwards.',
    really: 'It means the top of the drawing, which is the low addresses. Many books use “upper” for the high addresses.',
    exam: 'Start from $0000 whenever the question adds “starting from location $0000”.',
  },
  {
    title: 'When was the transistor invented?',
    says: 'Lecture 2, slide 7 says 1948. The 100-question paper (Q29) says 1947.',
    really: 'It was first demonstrated at Bell Labs in December 1947 and announced in 1948.',
    exam: 'Use whichever of the two is offered. For the first IC, both sources agree on Jack Kilby at Texas Instruments in 1958.',
  },
  {
    title: 'Q5 of the 2024 mid-sem: what prevents signal contention?',
    says: 'The answer sheet says chip selection. The marked 2023 version says address decoding.',
    really: 'Address decoding generates the chip selects, so the two are closely tied. Lecture 5, slide 21 gives the job to address decoding.',
    exam: 'Address decoding matches the slide’s wording best. Ask your lecturer if both appear as options.',
  },
];
