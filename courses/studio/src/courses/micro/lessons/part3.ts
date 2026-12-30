import type { Lesson } from '../../../kit/types';

export const PART3: Lesson[] = [
  {
    id: 'registers',
    part: 3,
    nav: 'ALU, control unit, registers',
    title: 'Inside the CPU: the ALU, the control unit and the registers',
    short: 'The ALU calculates, the control unit manages, and ten kinds of register hold addresses, data, instructions and status: MAR, MDR, IR, PC, CR, A, DP, SP, PSW and the general-purpose registers.',
    source: 'Lecture 4 · Internal structure of a microprocessor; ALU; control unit; registers (MAR, MDR, IR, PC, CR, A, DP, SP, PSW, general purpose)',
    minutes: 22,
    prereq: ['architecture'],
    plain: String.raw`Inside the chip there are three teams. The **ALU** is the calculator. The **control unit** is the manager who reads each instruction and tells everyone else what to do and when. The **registers** are a few tiny, lightning-fast boxes that each hold one number with a fixed job: one holds "where is the next instruction" (the program counter), one holds "which memory address are we using right now" (the MAR), one holds the word travelling to or from memory (the MDR), one holds the instruction being carried out (the IR), and so on. Knowing what each box holds is most of understanding how a CPU works.`,
    body: String.raw`
## The three units

A microprocessor has three fundamental units that work together: the **ALU**, the **control unit (CU)** and the **registers**.

### Arithmetic logic unit — the "mathematical brain"

1. **Arithmetic operations:** addition, subtraction, multiplication, division.
2. **Logical operations:** AND, OR, NOT, XOR, shifting and comparison.
3. **Data processing:** it takes data **from registers**, processes it and stores the result **back in registers**.

### Control unit — the "manager"

It coordinates the execution of instructions by directing the flow of data between the units and the outside world:

1. it **fetches** instructions from memory;
2. it **decodes** and interprets them;
3. it **generates control signals** for the ALU, the registers and memory;
4. it **synchronises** everything with the **clock**.

### Registers

Small, **high-speed storage** units inside the processor that temporarily hold **instructions, addresses and intermediate data**.

| register | name | holds … |
|---|---|---|
| **MAR** | Memory Address Register | the **address** of the memory location about to be read or written |
| **MDR** | Memory Data Register | the **data** being transferred to or from memory |
| **IR** | Instruction Register | the **current instruction** being executed |
| **PC** | Program Counter | the address of the **next** instruction |
| **CR** | Control Register | control settings, loaded by the control logic, for memory and I/O operations |
| **A** | Accumulator | the main working register for ALU operations |
| **DP** | Data Pointer | the address of an **operand** needed by an operation |
| **SP** | Stack Pointer | the address of the **top of the stack** (calls, interrupts, temporary data) |
| **PSW** | Process Status Word | status and error **flags** |
| **B, C, D, E …** | general purpose | temporary storage and data manipulation |

@widget datapath

:::key PC versus MAR — the pair everyone mixes up
The **PC** always points at the **next instruction**. The **MAR** holds **whatever address is being used right now** — an instruction's address during a fetch, an operand's address during execution. At the start of every fetch the PC is *copied into* the MAR.
:::

## The flags in the PSW (beyond the notes)

After every ALU operation the PSW records facts about the result that later instructions — especially conditional jumps — can test. The usual ones:

| flag | set to 1 when … |
|---|---|
| **Z** zero | the result is 0 |
| **C** carry | an addition carries out of (or a subtraction borrows into) the top bit |
| **N** or **S** sign | the top bit of the result is 1 (negative in two's complement) |
| **V** overflow | a signed result is too big for the word |
| **P** parity | the result has an even number of 1s |

## The stack and the SP

The **stack** is an area of memory used last-in, first-out. Pushing a value moves the SP and writes the value; popping reads it back and moves the SP the other way. Subroutine calls store their **return address** there, and interrupts store the **whole state** there (Lesson 16).
`,
    visual: { widget: 'datapath', title: 'The simple microprocessor from Lecture 4', blurb: 'Every register, the ALU, the PSW and the three external buses. Click a block for its job; choose a transfer such as MAR ← PC to see which parts take part.' },
    worked: String.raw`
:::worked During the instruction ADD [50h] (add the byte at address 50h to A), which register holds what?
:::

:::solution
- **PC** — the address of the instruction *after* ADD [50h] (it was incremented during the fetch).
- **IR** — the ADD [50h] opcode, so the control unit knows what to do.
- **MAR** — first the operand's address 50h, so memory can be read.
- **MDR** — the byte read from location 50h.
- **TmpR** — that byte, as the ALU's second input; **A** — the first input, and then the sum.
- **PSW** — the flags of the result (zero, carry, sign …).
:::

:::worked Why can't the ALU take its operands straight from memory?
:::

:::solution
The ALU only works on values held **in registers**. Memory is reached through the MAR (address) and MDR (data), one transfer per clock, so a memory operand must first be copied into a register (here TmpR or A). That is why a memory operand costs extra microcycles (Lesson 11).
:::
`,
    quiz: [
      { q: 'Which register holds the address of the NEXT instruction?', o: ['MAR', 'IR', 'PC', 'SP'], a: 2, w: 'The program counter.' },
      { q: 'The MDR holds …', o: ['the address of the data', 'the data being transferred to or from memory', 'the current instruction', 'the status flags'], a: 1, w: 'MAR = address, MDR = data.' },
      { q: 'Which unit generates the control signals and keeps operations in step with the clock?', o: ['ALU', 'Control unit', 'Accumulator', 'PSW'], a: 1, w: 'The control unit is the manager.' },
      { q: 'The PSW stores …', o: ['the stack', 'status and error flags', 'the program', 'I/O addresses'], a: 1, w: 'Zero, carry, sign, overflow, parity …' },
      { q: 'The stack pointer is used for …', o: ['fetching instructions', 'function calls and temporary data storage', 'decoding opcodes', 'driving the address bus'], a: 1, w: 'It tracks the top of the stack: return addresses, saved registers, temporary data.' },
    ],
    exam: String.raw`
- Register questions are short marks: give the **full name** and **what it holds** ("MAR — Memory Address Register — holds the address of the location to be read or written").
- ALU and CU questions usually want the **numbered list of functions** from the notes: three for the ALU, four for the CU.
- Be exact about **PC vs MAR** and **MAR vs MDR**: address versus data, next versus now.
`,
    practice: 'registers',
  },
  {
    id: 'buses',
    part: 3,
    nav: 'Buses and tri-state buffers',
    title: 'Buses and tri-state buffers',
    short: 'Three external buses — address (one-way), data (two-way) and control — and an internal bus join everything. Registers share a bus through tri-state buffers that output 0, 1 or Hi-Z.',
    source: 'Lecture 4 · Internal and external communication: control, address and data buses; internal bus; tri-state buffers (four types; active-high and active-low)',
    minutes: 20,
    prereq: ['registers'],
    plain: String.raw`A **bus** is a set of parallel wires shared by many parts. Sharing is cheap, but it brings a rule: **only one part may talk on the bus at a time**. Each register reaches the bus through a little electronic switch called a **tri-state buffer**. Switched on, it passes the register's 0s and 1s onto the wires. Switched off, it lets go of the wires completely — a third state, "disconnected", called **high impedance** or Hi-Z. The control unit switches exactly one buffer on at a time.`,
    body: String.raw`
## The three external buses

| bus | carries | direction |
|---|---|---|
| **Address bus** | memory and I/O **addresses** from the processor | **one-way** (out of the CPU) |
| **Data bus** | the actual **data** between processor, memory and I/O | **two-way** |
| **Control bus** | **control signals** (read, write, memory or I/O) and **clock** pulses | one-way, from the CPU (a few lines, such as interrupt requests, come back in) |

Two sizes follow straight from these buses:

- **Address bus width** sets how much can be addressed: $n$ lines name $2^n$ locations. A 16-bit address bus reaches $2^{16} = 65{,}536$ bytes (64 KB); the 8086's 20 lines reach $2^{20}$ = 1 MB.
- **Data bus width** sets how many bits move in one transfer — normally the word length.

## The internal bus

Inside the chip, dedicated paths — the **internal bus** — connect the ALU, the control unit and the registers. It is **as wide as the largest register**. Registers that store or pass values onto it are **tri-state buffered**.

## Tri-state buffers: 0, 1 and Z

A tri-state buffer is an **input-controlled switch**: its output can be turned **on** or **off** by an external **enable (EN)** signal. When enabled, the output follows the input (0 or 1); when disabled, the output is **blocked — disconnected — high impedance, Hi-Z**. So the three states are **0, 1 and Z**.

There are four types:

| type | enabled when | output when enabled |
|---|---|---|
| active-HIGH | EN = 1 | IN |
| active-HIGH inverting | EN = 1 | NOT IN |
| active-LOW | EN̄ = 0 | IN |
| active-LOW inverting | EN̄ = 0 | NOT IN |

For a simple microprocessor only the first and third matter. The **74LS241** octal buffer is an example of active-HIGH buffers: a 1 on the enable line passes the data; a 0 leaves the output Hi-Z.

@widget tristate | one

:::key Why active-LOW buffers are preferred
Enabling an active-low buffer only needs its enable line pulled to **0 V**, which is easy and reliable. An active-high buffer needs a proper **voltage generated every time** it is enabled; if that voltage sags, the register is never enabled.
:::

## One bus, one talker

If two registers drive the same bus with different bits, a wire is pulled to 0 and 1 at once: **bus contention**. The data is wrong and current flows that should not. With no driver at all, the bus **floats** and a reader gets garbage. Try both below.

@widget tristate | bus
`,
    visual: { widget: 'tristate', arg: 'bus', title: 'Three registers share one bus', blurb: 'Pull an enable low to let a register drive the 8 bus wires. One driver gives a clean copy; none leaves the bus floating at Z; two that disagree cause contention (X). The first tab shows a single buffer of each type with its truth table.' },
    worked: String.raw`
:::worked Fill in the output of each buffer: (a) active-high, EN = 1, IN = 0; (b) active-low, EN̄ = 1, IN = 1; (c) active-low inverting, EN̄ = 0, IN = 1; (d) active-high inverting, EN = 0, IN = 1
:::

:::solution
(a) Enabled (EN = 1): output = IN = **0**.
(b) Active-low with EN̄ = 1 is **disabled**: output **Hi-Z**.
(c) Enabled (EN̄ = 0) and inverting: output = NOT 1 = **0**.
(d) Active-high with EN = 0 is **disabled**: output **Hi-Z**, whatever the input.
:::

:::worked A processor has a 24-bit address bus and an 8-bit data bus. How much memory can it address, and how many bits arrive per read?
:::

:::solution
$2^{24} = 16{,}777{,}216$ locations of one byte each = **16 MB**. Each read moves **8 bits** (one byte) over the data bus.
:::

:::worked Why is the data bus two-way but the address bus one-way?
:::

:::solution
Only the CPU decides which location is used, so addresses only ever travel **out** of it. Data must travel **both ways**: into the CPU on a read and out of it on a write, over the same wires.
:::
`,
    quiz: [
      { q: 'Which bus is bidirectional?', o: ['Address bus', 'Data bus', 'Control bus', 'None of them'], a: 1, w: 'Data goes in on a read and out on a write.' },
      { q: 'A tri-state buffer that is disabled outputs …', o: ['0', '1', 'high impedance (Z)', 'the inverted input'], a: 2, w: 'It disconnects itself from the wire.' },
      { q: 'An active-LOW buffer is enabled when its enable line is …', o: ['1', '0', 'either', 'floating'], a: 1, w: 'Active-low: 0 enables.' },
      { q: 'Why are active-low tri-state buffers preferred?', o: ['They are faster', 'Enabling them only needs 0 V, which is easy to generate', 'They never need a clock', 'They store data'], a: 1, w: 'Pulling a line to 0 V is easy; generating an enabling voltage every time is not.' },
      { q: 'How many locations can a 16-bit address bus select?', o: ['16', '256', '65,536', '1,048,576'], a: 2, w: '2¹⁶ = 65,536 (64 K).' },
    ],
    exam: String.raw`
- For the three buses give **what** each carries and its **direction** — the notes' wording: address unidirectional, data bidirectional, control unidirectional with clock pulses.
- Tri-state questions: name the **three states** (0, 1, Z), the **four types**, and say why **active-low** is preferred.
- "Address bus of n lines" → $2^n$ locations; convert to KB/MB with $2^{10}$ and $2^{20}$.
`,
    practice: 'buses',
  },
  {
    id: 'cycle',
    part: 3,
    nav: 'Fetch, decode, execute',
    title: 'Instructions and the fetch–decode–execute cycle',
    short: 'An instruction carries an opcode, sources, a destination and the next location. Every instruction runs the same seven-stage cycle, built from one-clock microcycles such as MAR ← PC.',
    source: 'Lecture 4 · Microprocessor instructions (Z = X + Y); the fetch–decode–execute cycle (seven stages); microcycles and their notation',
    minutes: 26,
    prereq: ['buses'],
    plain: String.raw`Every program, however clever, is run by the same loop: **fetch** the next instruction from memory, **decode** it to see what it means, **execute** it — and go round again. Each of those big steps is made of tiny one-clock steps called **microcycles**, each of which copies one register into another ("MAR ← PC") or changes one register ("PC ← PC + 1"). Memory is always reached in two moves: first put the address in the MAR, then the data comes through the MDR.`,
    body: String.raw`
## What an instruction has to say

Take the instruction **Z = X + Y**. To do it, the processor needs five pieces of information:

| field | meaning | in Z = X + Y |
|---|---|---|
| **operation (opcode)** | what to do | + |
| **data source** | where the first operand is (if it is in memory) | X |
| **second data source** | for two-input operations such as add | Y |
| **destination** | where to put the result | Z |
| **next instruction** | where the next instruction is | usually the following address |

Real instruction sets save bits: the next instruction is implied (it is the PC's job), and one source is often the accumulator, so Z = X + Y becomes three instructions — load X, add Y, store Z.

## The seven stages

The fetch–decode–execute cycle is a key feature of the Von Neumann architecture:

1. The address in the **PC** is copied into the **MAR**.
2. The **PC is incremented**, so it now holds the address of the next instruction.
3. The processor sends the address in the MAR along the **address bus**.
4. The instruction (or data) at that address comes back along the **data bus** into the **MDR**.
5. The contents of the MDR are copied into the **IR**.
6. The instruction in the IR is **decoded and executed**; results go to the accumulator (A).
7. The cycle **returns to stage 1**.

## Microcycles

Each instruction is executed as a sequence of **microcycles**. A microcycle takes **one clock cycle** and is **one data transfer** or **one register manipulation**, written

$$\text{destination} \leftarrow \text{source} \qquad\text{or}\qquad \text{destination} \leftarrow \text{expression}$$

for example MAR ← PC, IR ← MDR, PC ← PC + 1, SP ← SP − 1.

Memory or I/O **cannot** be used in a single microcycle. Its address must first be placed in the **MAR**, which enables the right memory and connects it to the **MDR**; only then can the word move between memory and the MDR. So the fetch, as microcycles, is:

| microcycle | stage |
|---|---|
| MAR ← PC | 1 |
| PC ← PC + 1 | 2 |
| MDR ← M[MAR] | 3 and 4 |
| IR ← MDR | 5 |
| decode IR (logic in the control unit, no transfer) | 6 |

Step through Z = X + Y on the teaching CPU used by this course and its Trainer:

@widget fde | zxy

:::key Microcycles for one instruction
**LDA [X]** (load A from address X) = fetch (4) + fetch the address byte X (MAR ← PC, PC ← PC + 1, MDR ← M[MAR]) + use it (MAR ← MDR, MDR ← M[MAR]) + A ← MDR = **10 microcycles**.
:::
`,
    visual: { widget: 'fde', arg: 'zxy', title: 'One microcycle at a time', blurb: 'Watch the PC, MAR, MDR, IR, A and TmpR change on every clock as Z = X + Y runs, with each microcycle labelled by its stage. Two more programs show an immediate operand and a jump.' },
    worked: String.raw`
:::worked Write the microcycles for ADD [Y] (A ← A + M[Y]) on the teaching CPU, and count them
:::

:::solution
**Fetch:** MAR ← PC; PC ← PC + 1; MDR ← M[MAR]; IR ← MDR; (decode).

**Fetch the operand address Y:** MAR ← PC; PC ← PC + 1; MDR ← M[MAR].

**Read the operand:** MAR ← MDR; MDR ← M[MAR].

**Add:** TmpR ← MDR; A ← A + TmpR (the flags go to the PSW).

That is 4 + 3 + 2 + 2 = **11 microcycles** (decoding is not a transfer, so it is not counted).
:::

:::worked For Z = X + Y as LDA [X], ADD [Y], STA [Z], HLT, how many microcycles in total?
:::

:::solution
LDA [X] = 10, ADD [Y] = 11, STA [Z] = 4 + 3 + 3 = 10 (MAR ← MDR, MDR ← A, M[MAR] ← MDR), HLT = 4 + 1 = 5.

Total **36 microcycles** — at 1 MHz, 36 µs for one line of high-level code.
:::

:::worked Why is the PC incremented in stage 2, before the instruction is even decoded?
:::

:::solution
Because the processor can: the next instruction is almost always the following address, and incrementing early keeps the PC ready for the next fetch. If the instruction turns out to be a jump, its execute phase simply overwrites the PC (PC ← target).
:::
`,
    quiz: [
      { q: 'Stage 1 of the fetch–decode–execute cycle is …', o: ['PC ← PC + 1', 'MAR ← PC', 'IR ← MDR', 'decode'], a: 1, w: 'The PC is copied into the MAR first.' },
      { q: 'After stage 2, the PC holds …', o: ['the current instruction', 'the address of the next instruction', 'the data just read', 'zero'], a: 1, w: 'It is incremented in stage 2.' },
      { q: 'One microcycle is …', o: ['one whole instruction', 'one clock cycle: a single transfer or register operation', 'one bus of 8 wires', 'one second'], a: 1, w: 'destination ← source, or destination ← expression.' },
      { q: 'Why can\u2019t memory be read in one microcycle?', o: ['Memory has no clock', 'The address must first be placed in the MAR before data can move through the MDR', 'The ALU is busy', 'The data bus is one-way'], a: 1, w: 'Address first (MAR), data second (MDR).' },
      { q: 'In Z = X + Y, which field is "Z"?', o: ['the opcode', 'the first data source', 'the destination', 'the next instruction'], a: 2, w: 'Z is where the result goes.' },
    ],
    exam: String.raw`
- Learn the **seven stages word for word** — they are a regular five-to-seven-mark question. Name the registers in every stage.
- Write microcycles with **arrows pointing at the destination**: MAR ← PC, not PC → MAR, unless the paper uses that style.
- When counting microcycles, say whether you counted **decode** (it is not a transfer) and show the fetch as its own group.
`,
    practice: 'cycle',
  },
];
