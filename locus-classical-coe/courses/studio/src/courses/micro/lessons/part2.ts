import type { Lesson } from '../../../kit/types';

export const PART2: Lesson[] = [
  {
    id: 'history',
    part: 2,
    nav: 'History and generations',
    title: 'From the 4004 to multi-core: fifty years of microprocessors',
    short: 'Transistor, IC, LSI — then a CPU on one chip in 1971. Word length grew 4 → 8 → 16 → 32 → 64 bits; since about 1995 progress has come from cores, caches and integration.',
    source: 'Lecture 2 · History of microprocessors (pre-1970s to the present); the future; evolution and the five generations',
    minutes: 18,
    prereq: ['intro'],
    plain: String.raw`Computers used to be built from thousands of separate parts. Each step in chip-making squeezed more transistors onto a single piece of silicon, until in 1971 a whole CPU fitted on one chip: the Intel 4004. After that the story is about **how many bits** the processor handles at once — 4, then 8, 16, 32 and 64 — and, since the 2000s, about putting **several processors (cores)** and special units for graphics and AI on the same chip instead of just running the clock faster.`,
    body: String.raw`
## Before the microprocessor (pre-1970s)

In the 1960s a computer's processor was built from **discrete transistors and many integrated circuits** — several boards of chips for one CPU.

- The **transistor** came out of Bell Labs in 1947–48 (the notes give 1948, the year it was announced).
- The first **integrated circuit** followed in 1958, built by Jack Kilby at Texas Instruments; Robert Noyce at Fairchild Semiconductor made a practical silicon version soon after. (The slide runs the two companies together.)
- From about 1968, **LSI** and then **VLSI** (large- and very-large-scale integration) packed thousands, then hundreds of thousands, of transistors onto one chip — enough for a whole CPU.

## The birth: Intel 4004 (1971)

The first commercially available microprocessor was the **Intel 4004**: a **4-bit** processor with about **2,300 transistors**, developed by **Federico Faggin, Ted Hoff and Stanley Mazor**. It was designed for a calculator but soon recognised as a **general-purpose processor** — the start of the microprocessor era, with a complete CPU on one chip.

## The eras by word length

| era | chips | what changed |
|---|---|---|
| **8-bit** (1970s) | Intel 8008 (1972, little used), Intel 8080 (1974), Motorola 6800 (1974), Zilog Z80 (1976) | the first personal computers, such as the Altair 8800 |
| **16-bit** (late 1970s–80s) | Intel 8086 (1978) — the start of **x86**; Intel 8088 (1979), a cheaper 8086 | the 8088 went into **IBM's first PC (1981)**; IBM, Apple and Commodore PCs |
| **32-bit** (mid-1980s–90s) | Intel 80386 (1985) — first 32-bit x86, first with **multitasking**; Pentium series (1993–1999) | more power and multimedia; **RISC** designs appear, and **ARM** (Acorn RISC Machine) comes to dominate embedded and mobile devices |
| **64-bit** (2000s–now) | Intel Core, AMD Athlon 64; ARM in phones and IoT | larger memory addressing; **multi-core** instead of ever-higher clocks; on-chip **GPUs**, **NPUs** and AI acceleration |

@widget timeline

## The five generations

The lecture's chart groups the same history into generations by fabrication technology:

| generation | years | technology | typical word length |
|---|---|---|---|
| 1st | 1971–1973 | PMOS | 4–8 bit (4004, 8008) |
| 2nd | 1974–1977 | NMOS | 8 bit (8080, 8085, 6800, Z80) |
| 3rd | 1978–1980 | HMOS | 16 bit (8086, 80286, 68000) |
| 4th | 1981–1994 | HCMOS | 32 bit (80386, 68020/68030) |
| 5th | 1995–now | CMOS, multi-core | 64 bit (Pentium onwards, Core, Ryzen, ARM) |

:::key Why are we still in the 5th generation?
Since 1995 there has been no clean break to a new kind of architecture. Progress has come from **optimisation, miniaturisation and parallelism**: 64-bit designs, more cores, bigger caches and built-in AI and graphics units.
:::

## What comes next

The notes point to **quantum computing**, **neuromorphic computing** (chips that mimic networks of neurons), **3D stacking** of chip layers, and processors with **AI built in**.
`,
    visual: { widget: 'timeline', title: 'Transistor counts over fifty years', blurb: 'Every chip named in the notes (and a few landmarks after them), plotted on a log scale and coloured by word length, with the five generations shaded behind. Slide the year to replay the history.' },
    worked: String.raw`
:::worked Put these in order and give each one's word length: Intel 80386, Intel 4004, Intel 8086, AMD Athlon 64, Intel 8080
:::

:::solution
4004 (1971, 4-bit) → 8080 (1974, 8-bit) → 8086 (1978, 16-bit) → 80386 (1985, 32-bit) → Athlon 64 (2003, 64-bit).

Each step doubles the word length: the number of bits the processor handles in one go.
:::

:::worked Why was the 8088 — not the 8086 — chosen for the first IBM PC?
:::

:::solution
The 8088 is the **cost-effective version** of the 8086: the same 16-bit insides, but an 8-bit external data bus, so it worked with the cheaper 8-bit support chips and memory of the day. Cheaper boards meant a cheaper PC (1981).
:::

:::worked Manufacturers stopped raising clock speeds in the 2000s. What did they do instead, and why?
:::

:::solution
They built **multi-core** processors (dual-core, quad-core …). Raising the clock raises power and heat steeply (Lesson 8), so beyond a few GHz it became cheaper to put two or more complete processors on one chip and run them in parallel.
:::
`,
    quiz: [
      { q: 'The first commercially available microprocessor was …', o: ['Intel 8080 (1974)', 'Intel 4004 (1971)', 'Zilog Z80 (1976)', 'Intel 8086 (1978)'], a: 1, w: 'The 4004 of 1971: 4-bit, about 2,300 transistors.' },
      { q: 'Which processor laid the foundation of the x86 architecture?', o: ['Intel 8008', 'Motorola 6800', 'Intel 8086', 'ARM1'], a: 2, w: 'The 8086 (1978) started x86, still used today.' },
      { q: 'The first 32-bit x86 processor, and the first to support multitasking, was the …', o: ['Intel 80286', 'Intel 80386', 'Pentium', 'Intel 8088'], a: 1, w: 'The 80386 of 1985.' },
      { q: 'What does ARM originally stand for?', o: ['Advanced RAM Module', 'Acorn RISC Machine', 'Automatic Register Memory', 'Arithmetic Result Machine'], a: 1, w: 'Acorn RISC Machine — a RISC design that came to dominate mobile and embedded devices.' },
      { q: 'Why does the 5th generation (1995–now) last so long?', o: ['No new chips have been made since 1995', 'Progress came from optimisation, miniaturisation and parallelism, not a new architecture', 'The 6th generation was cancelled', 'All chips since 1995 are 32-bit'], a: 1, w: 'More cores, caches and integration — the same basic architecture, refined.' },
    ],
    exam: String.raw`
- **Dates and word lengths** are the classic short questions: 4004 (1971, 4-bit), 8008 (1972, 8-bit), 8080 (1974), 8086 (1978, 16-bit), 8088 (1979, IBM PC 1981), 80386 (1985, 32-bit, multitasking), Pentium (1993–99), 64-bit in the 2000s.
- Name the **people** behind the 4004 — Faggin, Hoff and Mazor — and say it was designed for a **calculator**.
- For "explain the generations", give the **technology** (PMOS → NMOS → HMOS → HCMOS) as well as the word length.
`,
    practice: 'history',
  },
  {
    id: 'architecture',
    part: 2,
    nav: 'Von Neumann and Harvard',
    title: 'Microprocessor architecture: Von Neumann and Harvard',
    short: 'Von Neumann keeps instructions and data in one memory on one set of buses — simple and cheap, but they queue (the bottleneck). Harvard gives each its own memory and buses.',
    source: 'Lecture 2 · Microprocessor architecture; Von Neumann architecture; Harvard architecture; advantages and disadvantages of microprocessors',
    minutes: 20,
    prereq: ['intro'],
    plain: String.raw`A processor needs two kinds of things from memory: **instructions** (what to do) and **data** (what to do it to). Von Neumann's idea, from 1945, was to keep both in the **same memory** and fetch them over the **same wires** — simple and cheap, which is why most computers work this way. The catch is that one road carries one thing at a time, so instructions and data have to take turns. The **Harvard** design builds two roads and two memories, so the next instruction can arrive while the current one is reading or writing its data.`,
    body: String.raw`
## The parts and what they connect to

A microprocessor is basically an **ALU**, a **control unit** and some **registers**. To fetch instructions and produce results it must talk to **external memory** and **input/output (I/O) devices**. *How* it organises that talk is the architecture.

## Von Neumann architecture (1945)

Proposed by John von Neumann in 1945, it is still **the most common** architecture in computers.

- **Instructions and data live in the same memory** bank.
- So the **same buses** carry instructions and data.
- That makes it **simple and economical** — and ideal for **general-purpose** machines: a generalised microprocessor on an expandable board (a motherboard) that can run any program.

The price: the CPU **cannot fetch an instruction and read or write data at the same time**. They queue for the shared bus. This limit is called the **Von Neumann bottleneck**.

## Harvard architecture

The Harvard architecture has **separate memories and separate buses** for instructions and for data. It was developed to **overcome the Von Neumann bottleneck**: the CPU can fetch the next instruction **while** the current instruction reads or writes its data.

| | Von Neumann | Harvard |
|---|---|---|
| memories | one, shared by instructions and data | two: instruction memory and data memory |
| buses | one set | two sets |
| fetch an instruction and access data together? | no — they take turns | yes |
| cost and complexity | lower | higher (twice the wiring) |
| typical use | general-purpose computers | signal processors, many microcontrollers; modern CPUs use split instruction and data caches inside a Von Neumann memory |

Tick the instructions that need a data word and count the bus slots on each machine.

@widget vonharvard | zxy

:::key The bottleneck in one sentence
In a Von Neumann machine every data transfer costs a bus slot that an instruction fetch could have used; the more data an instruction stream moves, the more the CPU waits.
:::

## Why microprocessors? Advantages and disadvantages

| advantages | disadvantages |
|---|---|
| **High processing speed** — millions to billions of instructions per second | **Overheating** with heavy use |
| **Compact size**, thanks to IC technology | **Performance depends on the size of the data** |
| **Easy maintenance** — reliable, modular, simple to replace | **Bigger boards than microcontrollers** (memory and I/O are separate chips) |
| **Complex computations** at high speed | Most do **not support floating-point** operations directly |
| **Flexible** — runs any software | **Product design takes longer** |
| **Can be improved** by software or hardware upgrades | Works only in **machine language** |
| **Low power consumption** in modern designs | |
`,
    visual: { widget: 'vonharvard', arg: 'copy', title: 'Count the bus slots', blurb: 'The same programs on a one-bus Von Neumann machine and a two-bus Harvard machine. Instruction fetches (F) and data transfers (D) compete for the shared bus; on Harvard they overlap.' },
    worked: String.raw`
:::worked A program has 10 instructions; 4 of them read or write one data word. Count the bus transfers on each machine, one transfer per bus per slot.
:::

:::solution
**Von Neumann:** every fetch and every data transfer uses the single bus: $10 + 4 = 14$ slots.

**Harvard:** fetches use the instruction bus back to back (10 slots); each data transfer happens on the data bus during the *next* fetch. Only a data transfer by the very last instruction would add a slot, so the program needs 10 or 11 slots — up to $14/10 = 1.4$ times faster.
:::

:::worked Your laptop is a "Von Neumann machine", yet it fetches instructions and data in the same cycle. How?
:::

:::solution
Main memory (RAM) is shared — Von Neumann. But inside the chip the level-1 cache is **split** into an instruction cache and a data cache with separate paths, so in most cycles the core works Harvard-style. This "modified Harvard" design keeps the simplicity of one memory and removes most of the bottleneck.
:::
`,
    quiz: [
      { q: 'In the Von Neumann architecture, instructions and data …', o: ['are stored in separate memories', 'are stored in the same memory and share the buses', 'never pass through the CPU', 'are both stored in the registers only'], a: 1, w: 'One memory bank, one set of buses.' },
      { q: 'The Von Neumann bottleneck is …', o: ['a slow clock', 'the CPU being unable to fetch an instruction and access data at the same time', 'a lack of registers', 'running out of memory'], a: 1, w: 'Fetches and data transfers queue for the same bus.' },
      { q: 'What does the Harvard architecture add?', o: ['A second ALU', 'Separate memories and buses for instructions and data', 'More registers', 'A faster clock'], a: 1, w: 'Two memories and two sets of buses let a fetch and a data access overlap.' },
      { q: 'Why is Von Neumann so common in general-purpose computers?', o: ['It is faster than every alternative', 'It is simple and economical, and one memory suits any program', 'It needs no memory', 'It was the only design ever proposed'], a: 1, w: 'Simple, cheap and flexible: ideal for multipurpose machines.' },
      { q: 'Which is listed in the notes as a DISADVANTAGE of microprocessors?', o: ['Low power consumption', 'Compact size', 'Most do not support floating-point operations', 'Easy maintenance'], a: 2, w: 'The other three are advantages.' },
    ],
    exam: String.raw`
- Draw both block diagrams: **Von Neumann** — CPU, one memory, one set of buses, input and output; **Harvard** — CPU with **instruction memory** and **data memory** on separate buses.
- "Explain the Von Neumann bottleneck" needs the cause (**shared memory and buses**) and the effect (**fetch and data access cannot happen at the same time**).
- Advantages/disadvantages lists: give the **reason** with each point ("compact *because of* IC technology").
`,
    practice: 'architecture',
  },
  {
    id: 'isa',
    part: 2,
    nav: 'Instruction sets: CISC and RISC',
    title: 'Instruction set, word length, clock speed — and CISC versus RISC',
    short: 'A processor is characterised by its instruction set, word length and clock speed. CISC uses fewer, complex, variable-length instructions; RISC uses more, simple, fixed-length, one-cycle instructions.',
    source: 'Lecture 3 · Characteristics of microprocessors (instruction set, ISA, word length, clock speed); classification: CISC, RISC and special-purpose processors',
    minutes: 24,
    prereq: ['architecture'],
    plain: String.raw`Every processor understands a fixed list of commands — its **instruction set** — such as ADD, MOV, JUMP and LOAD. Two philosophies exist for that list. **CISC** gives the processor big, clever commands that do several things at once ("multiply these two numbers in memory and store the answer"), so programs are short but each command is slow and the chip is complicated. **RISC** keeps every command tiny and simple ("load", "multiply registers", "store"), so a program needs more of them, but each one finishes in a single clock tick and the chip is simpler and cooler.`,
    body: String.raw`
## Three characteristics

A microprocessor is described by its **instruction set**, its **word length** and its **clock speed**.

### The instruction set

The **complete set of machine-level instructions** a microprocessor can execute — the only commands it understands: arithmetic, data transfer, control flow, logical comparisons. The number is **fixed** for a given CPU, from about 10 in the simplest teaching machines to 150–200 in advanced ones. Different CPUs use **different instruction sets**, so the same number can mean different instructions on two chips.

Instructions fall into four classes:

| class | moves or changes … | examples |
|---|---|---|
| **Data transfer** | data between registers, memory and I/O | MOV, LOAD, STORE, IN, OUT |
| **Arithmetic** | numbers by calculation | ADD, SUB, INC, MUL |
| **Logical** | bits, one position at a time | AND, OR, NOT, XOR, shifts |
| **Control flow** | which instruction runs next | JUMP, CALL, RET, conditional jumps |

@widget isa | classify

### Instruction set architecture (ISA)

The **ISA** is the instruction set **together with the registers** the CPU knows about — plus the accepted **data types**, **addressing modes**, **memory organisation** and **I/O mechanisms**. It is the **bridge between hardware and software**: a program written for an ISA runs on any processor that implements it. The common types are **RISC** and **CISC**; others include MISC (minimal), EPIC (explicitly parallel), VLIW (very long instruction word), ZISC (zero) and OISC (one instruction).

### Word length

The **number of bits processed in one instruction** — the width of the internal registers. An 8-bit processor handles 8 bits at a time in 8-bit registers; a 16-bit processor, 16. Typical word lengths are **8, 16, 32 and 64 bits**, and processing power rises with word length.

### Clock speed

The clock **synchronises** every operation between the processor and its components, generating pulses measured in **MHz** (millions) or **GHz** (billions of cycles per second). A higher clock speed executes more instructions in less time; modern processors run at several GHz. One clock period is $T = 1/f$: at 3 GHz, $T = 0.333\ \text{ns}$.

## Classification: CISC, RISC and special-purpose

Microprocessors are classified by their ISA: **RISC**, **CISC**, and **special-purpose processors** designed for a particular task (digital signal processors and graphics processors are familiar examples).

@widget isa | compare

| | CISC (complex) | RISC (reduced) |
|---|---|---|
| goal | **fewer instructions per program**; ignores cycles per instruction | **less time per instruction**: one operation, one clock cycle |
| instructions | many, complex, **variable length** | few, simple, **fixed length** (easy to decode) |
| one instruction does … | several tasks (a memory access and arithmetic) | a single operation |
| program size | small; fewer memory cycles (fetch, read/write) | larger: more instructions for the same job |
| hardware | complex (decoding complex instructions) | simpler, lower power |
| software | less effort for programmers and compilers | relies on good compilers and optimisation |
| pipelining | harder | central to the design |
| speed | slower: instructions may take many cycles | faster: single-cycle instructions |
| examples | Intel x86, AMD x86-64 | ARM, Apple M1/M2, IBM PowerPC, RISC-V |

:::note A wording point
The notes say a CISC instruction can "execute multiple tasks in one cycle". Read it as *in one instruction*: the same slides list "instructions may take multiple clock cycles" as a CISC disadvantage. One complex instruction replaces several simple ones, but it needs several clock cycles to finish.
:::
`,
    visual: { widget: 'isa', arg: 'compare', title: 'CISC against RISC on the same job', blurb: 'Three small jobs written both ways. Compare the number of instructions, the clock cycles and the program size; click a line to see what it does. The second tab sorts instructions into their four classes.' },
    worked: String.raw`
:::worked Multiply the numbers in memory locations 2:3 and 5:2 and leave the product in 2:3 — once on a CISC machine and once on a RISC machine
:::

:::solution
**CISC:** one instruction, \`MULT 2:3, 5:2\`. The hardware loads both operands, multiplies and stores the product. Short program, complex instruction, several clock cycles.

**RISC:** four simple instructions:

\`\`\`asm RISC version
LOAD  A, 2:3     ; copy the first number into register A
LOAD  B, 5:2     ; copy the second number into register B
PROD  A, B       ; A = A x B (registers only)
STORE 2:3, A     ; write the product back to memory
\`\`\`

Four times as many instructions (bigger program, more work for the compiler), but each takes one clock cycle, the decoder is simple, and the four instructions pipeline neatly.
:::

:::worked A processor runs at 2.5 GHz. How long is one clock cycle, and how many cycles happen in 1 ms?
:::

:::solution
$T = 1/f = 1/(2.5 \times 10^9) = 0.4\ \text{ns}$.

In 1 ms: $2.5 \times 10^9 \times 10^{-3} = 2.5 \times 10^6$ cycles.
:::

:::worked Classify: MOV B, A · CALL PRINT · XOR A, A · SUB A, C · OUT 01h · NOT A
:::

:::solution
Data transfer: MOV B, A and OUT 01h. Arithmetic: SUB A, C. Logical: XOR A, A and NOT A. Control flow: CALL PRINT.
:::
`,
    quiz: [
      { q: 'Which three characteristics describe a microprocessor in the notes?', o: ['Instruction set, word length, clock speed', 'Cache, RAM, ROM', 'ALU, CU, registers', 'Address, data, control'], a: 0, w: 'Lecture 3 lists exactly these three.' },
      { q: 'JUMP and CALL are … instructions.', o: ['data transfer', 'arithmetic', 'logical', 'control flow'], a: 3, w: 'They change which instruction runs next.' },
      { q: 'The ISA is …', o: ['the clock speed', 'the instruction set plus the registers (and data types, addressing modes, memory and I/O) — the hardware–software bridge', 'the size of the cache', 'the motherboard'], a: 1, w: 'ISA = what the hardware promises the software.' },
      { q: 'Which is a RISC feature?', o: ['Variable-length instructions', 'Instructions that each perform one operation in one clock cycle', 'Very complex decoding hardware', 'The smallest possible program size'], a: 1, w: 'RISC: one simple, fixed-length instruction per operation, single-cycle.' },
      { q: 'Intel x86 and AMD x86-64 are examples of …', o: ['RISC', 'CISC', 'special-purpose processors', 'Harvard memories'], a: 1, w: 'x86 is the classic CISC family; ARM and RISC-V are RISC.' },
    ],
    exam: String.raw`
- A CISC/RISC comparison earns most when you **pair the points**: variable vs fixed length, complex vs simple hardware, fewer vs more instructions, multi-cycle vs single-cycle — with one **example processor** for each.
- Define the **ISA** with its parts (instructions, registers, data types, addressing modes, memory organisation, I/O) and say it is the **hardware–software interface**.
- Clock questions: $T = 1/f$; watch the units (1 GHz → 1 ns, 1 MHz → 1 µs).
`,
    practice: 'isa',
  },
  {
    id: 'performance',
    part: 2,
    nav: 'What makes a CPU fast',
    title: 'Factors affecting CPU performance: clock, cache and cores',
    short: 'A faster clock runs more fetch–decode–execute cycles per second (overclocking costs heat); a bigger cache means less waiting for RAM; more cores run more instructions at once — if the work can be split.',
    source: 'Lecture 3 · Factors affecting CPU performance: clock speed and overclocking, cache size, number of cores',
    minutes: 20,
    prereq: ['isa'],
    plain: String.raw`Three knobs decide how fast a processor gets through your work. The **clock** is its heartbeat: more beats per second means more instructions per second — but pushing it past its rating (overclocking) makes it hot and hungry for power. The **cache** is a small, very fast memory inside the chip; the bigger it is, the less often the processor sits idle waiting for slow main memory. **Cores** are complete processors on one chip: four cores can do four things at once, but only if the job can be split — if one core has to wait for another's answer, the extra cores sit idle.`,
    body: String.raw`
## 1 · Clock speed

**Clock speed** is the number of pulses the CPU's clock generates per second, measured in **hertz (Hz)**. Each fetch–decode–execute cycle takes a fixed number of clock pulses, so a faster clock runs **more cycles — more instructions — in the same time**.

**Overclocking** is running the clock faster than its rating. It does increase performance, but it:

- needs **more power**, so more **heat** has to be removed and a battery drains faster;
- makes the CPU work harder and hotter, which can cause **long-term damage** to the hardware.

## 2 · Cache

**Cache** is a small amount of **high-speed RAM built into the processor**. It holds data and instructions the processor is **likely to reuse**, so it does not have to wait for them to come from main memory. The **larger the cache**, the less often the processor waits — and the better the performance.

## 3 · Number of cores

A **core** is a processing unit that can **fetch, decode and execute its own instructions**. More cores process more instructions in a given time — most CPUs today are at least **dual-core** (two) or **quad-core** (four). Two catches:

- Sometimes one core must **wait for another core's output** before it can carry on, which causes **delay**.
- More cores **cost more**.

## Putting numbers on it (beyond the notes)

Two standard formulas make the notes' three factors precise.

$$\text{CPU time} = \frac{\text{instructions} \times \text{cycles per instruction (CPI)}}{\text{clock rate}}$$

A cache miss forces the core to wait many cycles for RAM, which raises the CPI. For cores, if a fraction $p$ of the work can be split across $N$ cores (**Amdahl's law**),

$$\text{speed-up} = \frac{1}{(1 - p) + p/N}$$

With $p = 0.75$ and $N = 4$: speed-up $= 1/(0.25 + 0.1875) = 2.29$, not 4 — the part that cannot be split is exactly the "waiting for another core" in the notes.

@widget perf

:::warn Overclocking costs more than it gains
Dynamic power rises roughly with the clock rate times the square of the supply voltage, and a faster clock usually needs a higher voltage — so 20 % more speed can cost far more than 20 % more heat.
:::
`,
    visual: { widget: 'perf', title: 'Turn the three knobs', blurb: 'One fixed job of 2 billion instructions. Change the clock (beyond 3.5 GHz is overclocking), the cache size, the number of cores and how much of the job can be split, and watch where the time goes.' },
    worked: String.raw`
:::worked A program has $2 \times 10^9$ instructions with an average of 1.2 cycles each. How long does it take at 2.5 GHz, and at 3.0 GHz?
:::

:::solution
At 2.5 GHz: $\dfrac{2 \times 10^9 \times 1.2}{2.5 \times 10^9} = 0.96\ \text{s}$.

At 3.0 GHz: $\dfrac{2.4 \times 10^9}{3.0 \times 10^9} = 0.80\ \text{s}$ — 20 % faster clock, 1.2 times faster program (if nothing else changes).
:::

:::worked 80 % of a job can be split. What do 2, 4 and 8 cores give?
:::

:::solution
$S(N) = 1 / (0.2 + 0.8/N)$:

- 2 cores: $1/(0.2 + 0.4) = 1.67$
- 4 cores: $1/(0.2 + 0.2) = 2.5$
- 8 cores: $1/(0.2 + 0.1) = 3.33$

Each doubling helps less: the 20 % that must run on one core sets a ceiling of $1/0.2 = 5$ however many cores you add.
:::

:::worked Why does a larger cache speed a CPU up even though its clock is unchanged?
:::

:::solution
Instructions and data that are reused are found in the cache (a **hit**) instead of being fetched from main memory, which takes many more cycles. Fewer misses mean fewer cycles spent waiting, so the average cycles per instruction falls and the same clock finishes the program sooner.
:::
`,
    quiz: [
      { q: 'Clock speed is measured in …', o: ['bytes', 'hertz (cycles per second)', 'bits per instruction', 'transistors'], a: 1, w: 'MHz or GHz: millions or billions of pulses per second.' },
      { q: 'Overclocking a CPU …', o: ['reduces heat', 'increases performance but needs more power and produces more heat', 'adds more cores', 'enlarges the cache'], a: 1, w: 'More cycles per second, at the cost of power, heat, battery life and possible long-term damage.' },
      { q: 'Cache is …', o: ['a slow hard disk', 'a small amount of high-speed RAM inside the processor', 'the clock generator', 'a kind of bus'], a: 1, w: 'It holds data and instructions likely to be reused.' },
      { q: 'Why might a quad-core CPU not be four times faster than a single core?', o: ['Cores share one clock pulse', 'Some work cannot be split, so cores wait for each other', 'Each core is four times slower', 'Cache is disabled on multi-core chips'], a: 1, w: 'The serial part limits the speed-up (Amdahl\u2019s law).' },
      { q: 'At 4 GHz, one clock cycle lasts …', o: ['4 ns', '0.25 ns', '0.4 ns', '25 ns'], a: 1, w: 'T = 1/f = 1/(4×10⁹) s = 0.25 ns.' },
    ],
    exam: String.raw`
- "Explain three factors that affect CPU performance" wants **what each factor is**, **why it speeds things up**, and **its drawback**: overclocking → heat and wear; bigger cache → cost and chip area; more cores → waiting between cores and cost.
- If numbers appear, write the formula first ($\text{time} = \text{instructions} \times \text{CPI} / f$) and keep the powers of ten visible.
`,
    practice: 'performance',
  },
];
