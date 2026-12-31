import type { Lesson } from '../../../kit/types';

export const PART4: Lesson[] = [
  {
    id: 'memory',
    part: 4,
    nav: 'Memory and I/O interfacing',
    title: 'Memory, I/O and how they are interfaced',
    short: 'Instructions are numbers stored like data. Memory is cells with addresses 0 to size − 1, measured in powers of two. Devices are reached either memory-mapped or port-mapped.',
    source: 'Lecture 5 · Memories and I/O devices: stored-program concept, types of memory, measurement units, organisation, read and write; memory and I/O interfacing (memory-mapped and port-mapped)',
    minutes: 24,
    prereq: ['cycle'],
    plain: String.raw`Memory is a long row of numbered boxes, each holding one word. The number on the box is its **address**; with $n$ address wires you can number $2^n$ boxes. A box does not know whether it holds a number, a letter or an instruction — that is von Neumann's **stored-program** idea: instructions are just numbers kept in the same memory as data. Input/output devices are attached either by giving them some of the memory addresses (**memory-mapped**) or by giving them their own little address space with special IN/OUT instructions (**port-mapped**).`,
    body: String.raw`
## The stored-program concept

Attributed to John von Neumann: **instructions can be represented by numbers and stored in the same way as data.** The bit pattern 01000101 might be:

- the number $45_{16}$ (= 69),
- the letter **E** as data (ASCII),
- an instruction to the processor — on some CPU, a multiplication command.

Only *how the processor uses it* decides. This is what made the Von Neumann architecture, with one memory for both, possible.

@widget units | byte

Devices joined to the processor fall into two groups: **memory**, which stores programs and data, and **I/O devices**, which deal with the outside world.

## Why memory matters

Memory stores data and instructions, enables fast processing, links the system's components, supports multitasking, holds the boot and firmware code, speeds things up through caching, and — as secondary storage — keeps data permanently.

## Types of memory

| primary (internal) | | secondary (external) |
|---|---|---|
| **RAM** — read and write, loses its contents without power | **static RAM**: registers, cache (fast, costly) · **dynamic RAM**: SDRAM, DDR (main memory) | hard disk, SSD, CD/DVD, pen drive, SD card, tape |
| **ROM** — keeps its contents without power | PROM (programmed once), EPROM (erased by UV light), EEPROM (erased electrically), flash | |

## Measuring memory

Memory comes in **binary multiples**:

| unit | bytes |
|---|---|
| 1 KB | $2^{10}$ = 1,024 |
| 1 MB | $2^{20}$ = 1,048,576 |
| 1 GB | $2^{30}$ = 1,073,741,824 |
| 1 TB | $2^{40}$ = 1,099,511,627,776 |
| 1 PB | $2^{50}$ |

## Organisation, read and write

Memory is divided into many small **cells**, each with a **unique address** from 0 to (size − 1). A computer with **64 K words** has $64 \times 1024 = 65{,}536$ locations, addressed **0 to 65,535** (0000h to FFFFh). It is used in two ways:

- **Read** — data is fetched from memory to the processor.
- **Write** — data is stored into memory from the processor.

@widget units | size

## Memory interfacing

Connecting memory chips needs an **interface circuit** that (1) matches the memory's requirements to the processor's signals and (2) uses a suitable **address decoding** strategy (Lesson 13). Over the three buses:

- the **address bus** selects the memory location,
- the **data bus** carries the data or instruction,
- the **control bus** carries the read and write signals.

## I/O interfacing

I/O interfacing lets the processor talk to devices other than memory — **input devices** (keyboard, mouse, sensors), **output devices** (display, printer, actuators) and **ports** (parallel and serial). There are two schemes:

| | memory-mapped I/O | port-mapped (isolated) I/O |
|---|---|---|
| address space | **shared** with memory | **separate** from memory |
| instructions | ordinary memory instructions (load, store) | special **IN** and **OUT** instructions |
| cost | uses up some memory addresses | needs extra control signals (IO/M̄) |

@widget iomap | memory
`,
    visual: { widget: 'units', arg: 'size', title: 'Address lines, locations and capacity', blurb: 'Slide the number of address lines and the word size to see the number of locations, the last address in hex and the capacity. The second tab turns one byte into a number, a character and an instruction.' },
    worked: String.raw`
:::example A computer has 64 K words of memory. How many locations, and what are the first and last addresses?
:::

:::solution
$64\text{ K} = 64 \times 1024 = 65{,}536$ locations, addressed 0 to 65,535 — in hex 0000h to FFFFh. They need $\log_2 65{,}536 = 16$ address lines.
:::

:::example What could the byte 01000101 mean?
:::

:::solution
- As a number: $0100\,0101_2 = 45_{16} = 64 + 4 + 1 = 69_{10}$.
- As ASCII data: the letter **E**.
- As an instruction: whatever that CPU's instruction set gives opcode 45h (the notes imagine a multiplication).

Nothing in the byte says which: the processor treats it as an instruction if the PC points at it.
:::

:::worked How many address lines does a 2 MB memory need, and what is its last address?
:::

:::solution
$2\text{ MB} = 2 \times 2^{20} = 2^{21}$ bytes, so **21 address lines**. The last address is $2^{21} - 1$ = 1FFFFFh.
:::
`,
    quiz: [
      { q: 'The stored-program concept says …', o: ['programs live on the hard disk only', 'instructions can be stored as numbers in the same way as data', 'data and instructions need separate memories', 'every instruction is one byte'], a: 1, w: 'Von Neumann: instructions are numbers too.' },
      { q: 'How many bytes are in 1 MB?', o: ['1,000,000', '1,048,576', '1,024', '1,073,741,824'], a: 1, w: '2²⁰ = 1,048,576.' },
      { q: 'A memory has 4 K locations. The last address is …', o: ['4000', '4095', '0FFFh', 'both 4095 and 0FFFh'], a: 3, w: '4 K = 4096 locations: addresses 0 to 4095 = 000h to FFFh.' },
      { q: 'Port-mapped I/O …', o: ['shares the memory address space', 'uses a separate address space and special IN/OUT instructions', 'has no addresses', 'only works with ROM'], a: 1, w: 'Isolated I/O: separate space, IN and OUT.' },
      { q: 'Static RAM is mainly used for …', o: ['hard disks', 'registers and cache', 'ROM chips', 'pen drives'], a: 1, w: 'It is fast and costly: registers and cache. Dynamic RAM is used for main memory.' },
    ],
    exam: String.raw`
- "Explain the stored-program concept" — quote the idea and give the 01000101 example with its **three meanings**.
- Memory size questions: always use **binary multiples** ($1\text{ K} = 1024$). Give the last address in **decimal and hex**.
- For memory-mapped vs port-mapped I/O, compare **address space**, **instructions** and **what each costs**.
`,
    practice: 'memory',
  },
  {
    id: 'decoding',
    part: 4,
    nav: 'Address decoding',
    title: 'Address decoding: full and partial',
    short: 'The high address lines pick the chip (chip select), the low lines pick the cell inside it. Full decoding uses every line; partial decoding leaves some as don’t-cares, so each cell answers to several addresses.',
    source: 'Lecture 5 · Address decoding: why; MSB/LSB mechanism; 10-bit example with 128 × 8 chips; full address decoding; partial address decoding; Try Questions 1 and 2',
    minutes: 28,
    prereq: ['memory'],
    plain: String.raw`A memory space is usually built from several smaller chips, and for any address **exactly one** of them must answer. So the address is split in two. The **top bits** say *which chip* — they go to a decoder that switches on that chip's **chip-select** line. The **bottom bits** say *which cell inside the chip* — they go to every chip. If you fit less memory than the address space allows, some top bits are not needed: **full decoding** still checks them (they must be 0), **partial decoding** ignores them — cheaper, but then each cell shows up at more than one address.`,
    body: String.raw`
## Why decode addresses at all?

The memory space looks flat — addresses 0 to the top — but it is **not built as one block**. Different parts hold **RAM, ROM and I/O**, and **several ICs** are needed. Address decoding makes sure that **only one memory-mapped component is accessed for a given address**.

## The mechanism

The address lines are split:

- the **most significant bits (MSBs)** generate the **chip-select** signals (CS̄, active low),
- the **least significant bits (LSBs)** are the **internal address** inside the selected chip.

For chips of $2^y$ bytes, $y$ low lines go to every chip; with $k$ chips, $\log_2 k$ select lines feed a decoder.

:::example A 10-bit address bus (1 KB) built entirely from 128 × 8 chips
- Chips needed: $1024 / 128 = 8$.
- Select lines: $2^x = 8 \Rightarrow x = 3$ (A9, A8, A7) into a 3-to-8 decoder.
- Internal lines: $2^y = 128 \Rightarrow y = 7$ (A6 … A0) to every chip.

MEM0 answers 000h–07Fh, MEM1 080h–0FFh, … MEM7 380h–3FFh.
:::

## Full and partial decoding

When you do not fit the whole address space, some high lines are left over. There are two strategies.

| | full decoding | partial decoding |
|---|---|---|
| lines used | **all** address lines | only the ones needed |
| unused high lines | must be **0** (checked by the decoder) | **don't care (X)** |
| addresses per cell | exactly **one** | $2^{\text{unused}}$ — **aliases** (images) |
| cost | more decoding logic | less logic |

:::example 10 lines, only 512 bytes fitted, from 128 × 8 chips
- Chips: $512 / 128 = 4$; select lines: 2 (A8, A7); internal lines: 7 (A6–A0). That is 9 lines; A9 is left over.
- **Full decoding:** A9 must be **0**, so the memory sits in the bottom half, 000h–1FFh, and 200h–3FFh is unused.
- **Partial decoding:** A9 is **X**: each chip also answers 200h higher. MEM0 appears at 000h–07Fh **and** 200h–27Fh.
:::

The decoding table for the full-decoding case:

| chip | A9 | A8 | A7 | A6 … A0 | addresses |
|---|---|---|---|---|---|
| MEM0 | 0 | 0 | 0 | X … X | 000h – 07Fh |
| MEM1 | 0 | 0 | 1 | X … X | 080h – 0FFh |
| MEM2 | 0 | 1 | 0 | X … X | 100h – 17Fh |
| MEM3 | 0 | 1 | 1 | X … X | 180h – 1FFh |

With partial decoding the A9 column becomes X and every chip gains an image at +200h.

@widget decode | part4

:::warn "Upper half of the memory map"
The notes place the physical memory "on the upper half of the memory map, starting from location 0000 upwards" — they draw address 0 at the top. Either way it means the chips start at address 0 and the unused space is above them.
:::
`,
    visual: { widget: 'decode', arg: 'try1', title: 'Which chip answers?', blurb: 'Set the address lines, chip size and number of chips, then switch between full and partial decoding. The decoding table, the memory map and an address probe show the select lines, the internal lines and every alias.' },
    worked: String.raw`
:::example Try Question 1 · 12 address lines; implement all the memory space with 512 × 8 chips
(a) largest addressable memory, (b) number of chips, (c) internal address lines per chip, (d) select lines, (e) the decoding table.
:::

:::solution
(a) $2^{12} = 4096$ bytes = **4 KB**.

(b) $4096 / 512 = $ **8 chips**.

(c) $2^y = 512 \Rightarrow y =$ **9 lines** (A8–A0).

(d) $2^x = 8 \Rightarrow x =$ **3 lines** (A11, A10, A9) into a 3-to-8 decoder.

(e) MEM$k$ has A11 A10 A9 = $k$ in binary and A8–A0 = X:

| chip | A11 | A10 | A9 | A8 … A0 | range |
|---|---|---|---|---|---|
| MEM0 | 0 | 0 | 0 | X | 000h – 1FFh |
| MEM1 | 0 | 0 | 1 | X | 200h – 3FFh |
| MEM2 | 0 | 1 | 0 | X | 400h – 5FFh |
| MEM3 | 0 | 1 | 1 | X | 600h – 7FFh |
| MEM4 | 1 | 0 | 0 | X | 800h – 9FFh |
| MEM5 | 1 | 0 | 1 | X | A00h – BFFh |
| MEM6 | 1 | 1 | 0 | X | C00h – DFFh |
| MEM7 | 1 | 1 | 1 | X | E00h – FFFh |

All lines are used, so this is full decoding by necessity.
:::

:::example Try Question 2 · 12 address lines; implement only a quarter of the space with 512 × 8 chips, at the start of the map, using partial decoding
:::

:::solution
(a) A quarter of 4096 bytes = **1024 bytes (1 KB)**.

(b) $1024 / 512 = $ **2 chips**.

(c) **9 internal lines** (A8–A0).

(d) $2^x = 2 \Rightarrow$ **1 select line** (A9).

(e) A11 and A10 are not used: **X** (don't care).

| chip | A11 | A10 | A9 | A8 … A0 |
|---|---|---|---|---|
| MEM0 | X | X | 0 | X |
| MEM1 | X | X | 1 | X |

With two don't-care lines each chip appears $2^2 = 4$ times: MEM0 at 000h, 400h, 800h and C00h (+1FFh each); MEM1 at 200h, 600h, A00h and E00h.
:::
`,
    quiz: [
      { q: 'Which address lines generate the chip-select signals?', o: ['The least significant bits', 'The most significant bits', 'Every other line', 'The data lines'], a: 1, w: 'MSBs select the chip; LSBs address the cell inside it.' },
      { q: 'How many 256 × 8 chips fill a 4 KB address space?', o: ['8', '16', '32', '256'], a: 1, w: '4096 / 256 = 16.' },
      { q: 'A chip holds 2 KB. How many internal address lines does it need?', o: ['10', '11', '12', '2'], a: 1, w: '2 KB = 2¹¹ bytes.' },
      { q: 'In partial decoding the unused address lines are …', o: ['fixed at 0', 'fixed at 1', 'don\u2019t cares (X)', 'connected to the data bus'], a: 2, w: 'That is what creates aliases.' },
      { q: 'With partial decoding and 2 unused lines, each memory cell answers at …', o: ['1 address', '2 addresses', '4 addresses', '8 addresses'], a: 2, w: '2² = 4 images.' },
    ],
    exam: String.raw`
- Answer in the **same order every time**: largest memory ($2^n$) → memory to implement → chips (÷ chip size) → internal lines ($2^y$) → select lines ($2^x$) → unused lines → table.
- In the table, label every column **A(n−1) … A0**, put **0 or X** in the unused columns (full or partial), the select bits in binary order, and **X** in the internal columns.
- Add the **address range** of each chip in hex; for partial decoding, say how many images each chip has.
`,
    practice: 'decoding',
  },
  {
    id: 'memmap',
    part: 4,
    nav: 'Memory address maps',
    title: 'Memory address maps',
    short: 'A memory map shows where each device starts and ends. Place devices in order: end = start + size − 1, and the next device starts one address later. Work in hexadecimal.',
    source: 'Lecture 5 · Memory address map: the 1 KB example (four 128 B RAMs and a 512 B ROM); the ROM–RAM–ROM–PER–PER exercise',
    minutes: 20,
    prereq: ['decoding'],
    plain: String.raw`A memory map is a picture of the address space with each device's slice marked on it, like plots of land along a road. You place the devices one after another. Each one ends at "its start plus its size, minus one" — minus one because its first byte uses up the start address itself — and the next one starts at the very next address. The arithmetic is easiest in hexadecimal, because sizes such as 4 KB are round numbers there (1000h).`,
    body: String.raw`
## What a memory map is

The largest addressable space can be built from different devices — RAM, ROM, I/O. A **memory address map** is a **pictorial representation** of the address space showing **where each device starts and ends**. The notes write hexadecimal addresses with a dollar sign in front; here we use an h at the end instead.

## The rule

For devices placed one after another from a start address $S$:

$$\text{end} = \text{start} + \text{size} - 1, \qquad \text{next start} = \text{end} + 1 = \text{start} + \text{size}$$

Sizes in hex: 128 B = 80h, 512 B = 200h, 1 KB = 400h, 2 KB = 800h, 4 KB = 1000h, 8 KB = 2000h, 16 KB = 4000h, 32 KB = 8000h.

:::example 1 KB address space: four 128 B RAM chips then one 512 B ROM, starting at 0000h
| device | size | start | end |
|---|---|---|---|
| RAM 1 | 128 B = 80h | 0000h | 007Fh |
| RAM 2 | 128 B | 0080h | 00FFh |
| RAM 3 | 128 B | 0100h | 017Fh |
| RAM 4 | 128 B | 0180h | 01FFh |
| ROM | 512 B = 200h | 0200h | 03FFh |

The ROM ends at 03FFh = 1023, the top of the 1 KB space, so the map is exactly full.
:::

@widget memmap | ex1k

## Reading a map backwards

Given a range, the size is $\text{end} - \text{start} + 1$. For 4000h–5FFFh: $5\text{FFF}_{16} - 4000_{16} + 1 = 2000_{16}$ = 8192 bytes = 8 KB. And a map tells the decoder what to do: 4000h–5FFFh means the top three address bits (on a 16-bit bus) are 010.

:::tip The minus-one habit
Every end address of a power-of-two device placed on a round boundary ends in a run of F's (007F, 01FF, 0FFF …). If yours does not, check the "− 1".
:::
`,
    visual: { widget: 'memmap', arg: 'ex5', title: 'Build the map', blurb: 'The lecture example and exercise are loaded; edit sizes, reorder or add devices, change the start address. Each row shows its start and end; click one to see end = start + size − 1 worked out in hex.' },
    worked: String.raw`
:::example Exercise · starting at 000000h, place ROM 1 (4 KB), RAM 1 (8 KB), ROM 2 (4 KB), PER 1 (4 bytes), PER 2 (2 bytes). Give each start and end address.
:::

:::solution
Sizes in hex: 4 KB = 1000h, 8 KB = 2000h, 4 bytes = 4h, 2 bytes = 2h.

| device | start | end = start + size − 1 |
|---|---|---|
| ROM 1 | 000000h | 000000h + 1000h − 1 = **000FFFh** |
| RAM 1 | 001000h | 001000h + 2000h − 1 = **002FFFh** |
| ROM 2 | 003000h | 003000h + 1000h − 1 = **003FFFh** |
| PER 1 | 004000h | 004000h + 4h − 1 = **004003h** |
| PER 2 | 004004h | 004004h + 2h − 1 = **004005h** |

The whole system uses 16 KB + 6 bytes, from 000000h to 004005h.
:::

:::worked A 64 KB system has ROM (16 KB) at the bottom, then RAM (32 KB), then a 256-byte I/O block. Draw the map.
:::

:::solution
- ROM: 0000h – 3FFFh (16 KB = 4000h)
- RAM: 4000h – BFFFh (32 KB = 8000h)
- I/O: C000h – C0FFh (256 B = 100h)
- unused: C100h – FFFFh
:::
`,
    quiz: [
      { q: 'A 4 KB device starts at 2000h. Where does it end?', o: ['3000h', '2FFFh', '6000h', '23FFh'], a: 1, w: '2000h + 1000h − 1 = 2FFFh.' },
      { q: 'What is 512 bytes in hexadecimal?', o: ['100h', '200h', '512h', '1FFh'], a: 1, w: '512 = 2 × 256 = 200h.' },
      { q: 'A device occupies 0400h–07FFh. Its size is …', o: ['3FFh bytes', '1 KB', '2 KB', '400 bytes'], a: 1, w: '07FFh − 0400h + 1 = 400h = 1024 bytes.' },
      { q: 'Why "− 1" in end = start + size − 1?', o: ['Addresses start at 1', 'The first byte uses the start address itself', 'To leave a gap between devices', 'Hex counting is off by one'], a: 1, w: 'A 1-byte device starts and ends at the same address.' },
      { q: 'After RAM ending at 00FFh, the next device starts at …', o: ['0100h', '00FFh', '0101h', '1000h'], a: 0, w: 'One address later: 00FFh + 1 = 0100h.' },
    ],
    exam: String.raw`
- Convert every **size to hex first**; then each line is one hex addition.
- Use the **number of hex digits** the question uses (the notes use six: 000000h) and keep it for every address.
- Draw the map as a column with the **lowest address at the top** (as in the notes) and label both ends of each block.
`,
    practice: 'memmap',
  },
];
