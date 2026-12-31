import type { Lesson } from '../../../kit/types';

export const PART5: Lesson[] = [
  {
    id: 'pipelining',
    part: 5,
    nav: 'Pipelining',
    title: 'Pipelining: an assembly line for instructions',
    short: 'Split each instruction into stages (fetch, decode, execute, memory, write-back) and overlap them. Throughput rises towards one instruction per cycle; hazards force stalls.',
    source: 'Lecture 6 · Introduction to pipelining; advantages and disadvantages; stages of the pipeline; the number of stages; pipeline hazards; best practices',
    minutes: 24,
    prereq: ['cycle'],
    plain: String.raw`Think of a car wash with five bays: soap, scrub, rinse, wax, dry. One car could go through all five bays before the next car enters — or, as soon as the first car moves from soap to scrub, the next car can start being soaped. Each car still takes five steps, but a clean car now comes out **every step** instead of every five. A pipelined processor does this with instructions. It only goes wrong when one instruction needs something another has not finished yet — a **hazard** — and then the line has to pause.`,
    body: String.raw`
## The idea

**Pipelining** divides the processing of an instruction into **sequential stages**, so that **several instructions are in progress at once**, each in a different stage — like an **assembly line**. It was introduced in the **1960s**, and today **all modern microprocessors are pipelined**, from desktops to phones and embedded systems. Pipelines have grown deeper and wider, joined by **branch prediction** and **out-of-order execution**.

## The five basic stages

| stage | what happens |
|---|---|
| **IF** · instruction fetch | the instruction is fetched from memory |
| **ID** · instruction decode | it is decoded into an opcode and operands |
| **EX** · execute | the operation is carried out on the data |
| **MEM** · memory access | memory is read or written, if needed |
| **WB** · write-back | the result is written back to a register (or memory) |

Not every processor uses five: some pipelines have three or four stages, others ten or more.

## The timing

With $k$ stages of one cycle each and $n$ instructions:

$$\text{no pipeline: } n\,k \text{ cycles} \qquad \text{pipelined: } k + n - 1 \text{ cycles} \qquad \text{speed-up} = \frac{n\,k}{k + n - 1} \to k$$

The first instruction still takes $k$ cycles (the pipe has to fill); after that one instruction **finishes every cycle**. Pipelining raises **throughput**, not the speed of a single instruction.

@widget pipeline

## Advantages and disadvantages

| advantages | disadvantages |
|---|---|
| **Higher throughput** — several instructions at once | **Pipeline hazards** — stalls and flushes |
| **Higher clock speeds** — each stage is short and simple | **More complexity** — harder to design, test and debug |
| **Lower latency overall** — instructions move through faster | **Overhead** — extra hardware and cost |

## How many stages?

A **trade-off between performance and complexity**. More stages can mean more instructions in flight and a faster clock, but more complex design — and a **bigger penalty** when the pipe must be flushed. Fewer stages are simpler but may lose performance. The target matters too: high-performance chips use deeper pipelines than mobile chips, which put **power efficiency** first.

## Hazards

A **hazard** is a situation in which the next instruction cannot proceed in the next cycle, so the pipeline **stalls** or must be **flushed**.

| hazard | cause | cure (best practice) |
|---|---|---|
| **data** | an instruction needs a result an earlier one has not written yet | **forwarding**, **instruction reordering** |
| **control** | a branch: the next instruction is not known until it is resolved | **branch prediction** |
| **structural** | two instructions need the same hardware in the same cycle (one memory port) | duplicate the resource (separate instruction and data memories) |

@widget pipeline | raw

## Best practices (Lecture 6)

1. **Minimise stalls** — forwarding, branch prediction, instruction reordering.
2. **Optimise the pipeline width** — balance performance against complexity.
3. **Minimise the pipeline length** (clock cycles per instruction) to cut latency, without causing more stalls.
4. **Watch power** — clock gating and dynamic voltage and frequency scaling (DVFS).
5. **Test rigorously** — pipelines bring new hazards that can break correctness.
`,
    visual: { widget: 'pipeline', arg: 'branch', title: 'Hazards on the five-stage pipeline', blurb: 'A data dependency with forwarding on and off, a load followed by a use, a taken branch and a shared memory port. Stalls are drawn as dashed red cells; the Timing tab shows the ideal n·k against k + n − 1.' },
    worked: String.raw`
:::worked A 5-stage pipeline runs 100 instructions, one cycle per stage. Compare the cycles with and without pipelining.
:::

:::solution
Without: $n k = 100 \times 5 = 500$ cycles.

With: $k + n - 1 = 5 + 100 - 1 = 104$ cycles.

Speed-up $= 500 / 104 = 4.81$ — close to the limit $k = 5$.
:::

:::worked ADD R1, R2, R3 is followed by SUB R4, R1, R5. What goes wrong, and how is it fixed?
:::

:::solution
SUB needs **R1**, but ADD only writes R1 in its WB stage, two cycles after SUB wants to read it: a **data hazard** (read-after-write). Without help the pipeline **stalls** SUB until R1 is written. **Forwarding** sends ADD's result straight from the end of its EX stage to SUB's EX stage, so no cycles are lost. A compiler can also **reorder** independent instructions into the gap.
:::

:::worked Why do branches hurt a pipeline, and what does branch prediction do?
:::

:::solution
The processor keeps fetching the instructions after the branch while it is still being decoded and executed. If the branch is **taken**, those instructions were the wrong ones and must be **flushed** — the cycles spent on them are lost (a **control hazard**). **Branch prediction** guesses the outcome early (for example "loops usually branch back") and fetches from the predicted path, so a correct guess loses nothing.
:::
`,
    quiz: [
      { q: 'Pipelining mainly improves …', o: ['the time one instruction takes', 'throughput: instructions completed per unit time', 'the size of memory', 'the word length'], a: 1, w: 'Each instruction still passes through every stage; more finish per second.' },
      { q: 'In which stage is the instruction split into opcode and operands?', o: ['Fetch', 'Decode', 'Execute', 'Write-back'], a: 1, w: 'Instruction decode.' },
      { q: 'How many cycles do 10 instructions take on a 4-stage pipeline?', o: ['40', '14', '13', '10'], a: 2, w: 'k + n − 1 = 4 + 10 − 1 = 13.' },
      { q: 'An instruction needs the result of the one just before it. This is a …', o: ['structural hazard', 'data hazard', 'control hazard', 'cache miss'], a: 1, w: 'A dependency on data not yet written back.' },
      { q: 'Which technique reduces control hazards?', o: ['Forwarding', 'Branch prediction', 'Clock gating', 'A bigger data bus'], a: 1, w: 'Predicting the branch keeps the right instructions in the pipe.' },
    ],
    exam: String.raw`
- Name the **five stages** in order and say what each does — the most common short question.
- For timing questions write the two formulas, $nk$ and $k + n - 1$, before substituting.
- For hazards give **type → cause → cure**: data → dependency → forwarding/reordering; control → branch → prediction; structural → shared resource → duplicate it.
- Best-practice questions: the five points of Lecture 6, each with a technique (clock gating and DVFS for power).
`,
    practice: 'pipelining',
  },
  {
    id: 'interrupts',
    part: 5,
    nav: 'Interrupts',
    title: 'Interrupts and how they are handled',
    short: 'An interrupt is a signal that an event needs attention now. The CPU finishes its instruction, saves its state, jumps through the interrupt vector to the ISR, then restores its state and carries on.',
    source: 'Lecture 8 · Introduction to interrupts; types; the interrupt handling process; vectors; handlers; controllers; masking; advanced (hierarchical) interrupt handling',
    minutes: 24,
    prereq: ['registers'],
    plain: String.raw`You are reading and your phone rings. You finish the sentence, put a bookmark in, answer the call, then pick up exactly where you stopped. An **interrupt** is the processor's phone call: a device (or the program itself) signals that something needs attention now. The processor finishes its current instruction, **saves its place** (the bookmark is the program counter and registers, put on the stack), runs a short routine that deals with the event, then **restores its place** and carries on — the interrupted program never notices.`,
    body: String.raw`
## What an interrupt is

An **interrupt** is a signal sent to the microprocessor by an **external device or by software**, saying that an event has happened that needs **immediate attention**. Interrupts let the processor handle **asynchronous events** — user input, data arriving from a device — that cannot be predicted in advance, **without polling** (checking each device again and again).

## Three types

| type | caused by | examples |
|---|---|---|
| **Hardware interrupts** | external devices | keyboards, timers, network cards |
| **Software interrupts** | instructions in a program | system calls, application-generated interrupts |
| **Exceptions** | errors or unexpected conditions | divide by zero, memory access violation |

## The handling process

When an interrupt occurs:

1. the processor **pauses the current program** (after finishing the instruction it is executing);
2. it **saves the current state** — register values and the **program counter** — on the **stack** or in memory;
3. it **jumps to a predefined memory location**, the **interrupt vector**;
4. the interrupt vector **points to the interrupt service routine (ISR)**, which does whatever the event needs;
5. when the ISR finishes, the processor **restores the saved state** and **resumes** the interrupted program.

@widget irq | sequence

## The components

1. The **interrupt vector** stores the **address of the ISR** for each interrupt source. A system with timer, keyboard and UART interrupts has a unique vector for each, each holding its ISR's address.
2. The **interrupt controller** **prioritises** and manages several interrupt sources, and makes sure the processor reaches the correct ISR.
3. The **ISR** (interrupt handler) performs the required actions — updating the system state, talking to the hardware — with **minimal disruption**, then returns control to the interrupted program.
4. **Interrupt masking** controls which interrupts may be serviced at a given time.

## Controllers: priority and masking

Interrupt controllers **prioritise** simultaneous interrupts, **mask** (disable) or **unmask** (enable) them, and coordinate interrupts across the cores of a multi-core processor.

**Masking** temporarily disables an interrupt so the processor does not service it — useful during **critical tasks** that must not be interrupted. It is set through a **mask register**, which lets software enable or disable each interrupt. For example, the **kernel** — the core of the operating system, which talks directly to the hardware and manages resources — may **mask all interrupts** during a critical operation, then unmask them when it is done.

@widget irq | priority

## Advanced interrupt handling

Some processors use a **hierarchical controller**: each core has a **local** interrupt controller, and a **global** controller manages all the local ones. Simultaneous interrupts must be **prioritised** to keep data consistent and avoid conflicts. Interrupt controllers are also used for **power management, error handling and resource management**.
`,
    visual: { widget: 'irq', arg: 'priority', title: 'Priority, nesting and masking on a timeline', blurb: 'Three sources with fixed priorities. Move their arrival times, mask one, allow or forbid nesting, or protect a critical section, and read who waits how long. The first tab steps through the five handling stages.' },
    worked: String.raw`
:::worked Put the interrupt-handling actions in order: run the ISR · jump to the interrupt vector · restore the saved state · pause the current program · save the PC and registers · resume the program
:::

:::solution
1. Pause the current program (after the current instruction).
2. Save the PC and registers (on the stack).
3. Jump to the interrupt vector.
4. Run the ISR whose address the vector holds.
5. Restore the saved state.
6. Resume the program.
:::

:::worked Why must the program counter be saved, and why on the stack?
:::

:::solution
The PC holds the address of the next instruction of the interrupted program; without it the processor could not return to the right place. The **stack** is used because it is last-in, first-out: if a second interrupt arrives during the first ISR (nesting), its state is pushed on top and popped off first, so each return goes back to the right place.
:::

:::worked The timer (highest priority) and the UART both request an interrupt at the same moment. What happens if the UART is masked?
:::

:::solution
The controller services the **timer** first because of its priority. The masked UART request is **not serviced** while the mask is set — it waits (it is not lost) and is serviced after the mask is cleared.
:::
`,
    quiz: [
      { q: 'A divide-by-zero error causes …', o: ['a hardware interrupt', 'a software interrupt', 'an exception', 'no interrupt'], a: 2, w: 'Errors and unexpected conditions are exceptions.' },
      { q: 'The interrupt vector holds …', o: ['the ISR\u2019s code', 'the address of the ISR', 'the saved registers', 'the interrupt priority'], a: 1, w: 'It points to the ISR.' },
      { q: 'What is saved before the ISR runs?', o: ['The cache', 'The PC and register values', 'The whole memory', 'Nothing'], a: 1, w: 'The state — PC and registers — goes on the stack.' },
      { q: 'Masking an interrupt …', o: ['deletes it', 'temporarily disables it so it is not serviced', 'raises its priority', 'sends it to another computer'], a: 1, w: 'Controlled by the mask register; used around critical work.' },
      { q: 'An advantage of interrupts over polling is …', o: ['the CPU need not keep checking every device', 'they need no memory', 'they make the clock faster', 'they remove the need for I/O'], a: 0, w: 'The device signals the CPU only when there is something to do.' },
    ],
    exam: String.raw`
- The **five-step handling process** is the core question: pause → save state → interrupt vector → ISR → restore and resume.
- Define the three **types** with an example each, and the four **components** (vector, controller, ISR, masking).
- For masking, give the **kernel** example from the notes and mention the **mask register**.
`,
    practice: 'interrupts',
  },
  {
    id: 'serial',
    part: 5,
    nav: 'UART, I²C and SPI',
    title: 'Serial communication: UART, I²C and SPI',
    short: 'Serial links send bits one after another on few wires. UART: no clock, start and stop bits, an agreed baud rate. I²C: two shared wires and addresses. SPI: a clock, two data lines and a select line per slave.',
    source: 'Lecture 7 (video) · Communication protocols: parallel and serial; UART; I²C; SPI; modules that use them',
    minutes: 26,
    prereq: ['buses'],
    plain: String.raw`To send the number 198 you could use eight wires and send all eight bits at once (**parallel**), or one wire and send the bits one after another (**serial**). Serial needs far fewer wires and pins, which is why sensors, modules and computers talk this way. The three common styles differ in how the receiver knows **when** each bit arrives and **who** is being spoken to: **UART** has no clock wire, so both sides agree a speed in advance; **I²C** shares one clock and one data wire among many devices, each with an address; **SPI** has a clock and separate wires in each direction, plus a "you're selected" wire for each device.`,
    body: String.raw`
## Parallel and serial

The number **198 = 11000110₂** can travel on **8 wires at once** (parallel) or on **one wire, bit after bit** (serial). Parallel is fast over short distances but costs wires and pins; serial uses few wires and is how most modules and sensors connect. The receiver must know **when to read each bit** — from a separate **clock** line (synchronous) or from an agreed speed (asynchronous).

## UART — universal asynchronous receiver/transmitter

- Two data wires crossed over — **TX** of one device to **RX** of the other — plus a common **ground**.
- **No clock**: both ends agree the **baud rate** (bits per second) in advance, typically 9600 or 115200.
- The line idles **high**. A frame is a **start bit** (low), **5–9 data bits** (usually 8, least significant bit first), an optional **parity** bit, and a **stop bit** (high).
- At 9600 baud, one bit lasts $1/9600 = 104\ \mu\text{s}$.
- Each side times the bits with its **own clock**, so the two clocks must agree to within a few per cent.

Examples from the video: a USB-to-serial (FTDI) adapter, an Arduino's serial port, an HC-05 Bluetooth module.

@widget serial | uart

## I²C — inter-integrated circuit

- **Two wires shared by every device**: **SDA** (data) and **SCL** (clock), plus ground.
- **Synchronous**: the master drives the clock. **Half duplex**: one data wire, one direction at a time.
- Every slave has a **7-bit address** (up to 128 devices on the same two wires). A transaction is: **START** (SDA falls while SCL is high) → **address + R/W̄ bit** → **ACK** from the addressed slave (it pulls SDA low) → data bytes, each acknowledged → **STOP** (SDA rises while SCL is high).
- Speeds of 100 kHz (standard) or 400 kHz (fast).

Example: the **MPU-6050** motion sensor, at address 68h.

@widget serial | i2c

## SPI — serial peripheral interface

- **SCLK** (clock from the master), **MOSI** (master out, slave in), **MISO** (master in, slave out), and one **SS̄** (slave select, active low) for **each** slave.
- **Synchronous** and **full duplex**: on every clock one bit goes out on MOSI and one comes back on MISO — the two shift registers swap their bytes in eight clocks.
- No addresses: the master picks a slave by pulling its SS̄ low. Fast — several MHz and more.

Example: the **nRF24L01** radio module.

@widget serial | spi

## Side by side

| | UART | I²C | SPI |
|---|---|---|---|
| signal wires | TX, RX (per link) | SDA, SCL (shared) | SCLK, MOSI, MISO + SS̄ per slave |
| clock | none (asynchronous) | yes (synchronous) | yes (synchronous) |
| direction | full duplex | half duplex | full duplex |
| choosing a device | point to point | 7-bit address | select line |
| typical speed | 9600–115200 bit/s | 100–400 kHz | MHz |
`,
    visual: { widget: 'serial', arg: 'compare', title: 'Three serial links', blurb: 'Build a UART frame and see what clock error does to the receiver; send an I²C address and data byte with ACKs; clock two SPI shift registers through an exchange; and compare the wire counts as devices are added.' },
    worked: String.raw`
:::worked Send the letter A (41h) by UART at 9600 baud, 8 data bits, no parity, 1 stop bit (8N1). Write the frame and find the time per frame.
:::

:::solution
41h = 0100 0001₂. Data goes **least significant bit first**: 1, 0, 0, 0, 0, 0, 1, 0.

Frame: start **0** · data **1 0 0 0 0 0 1 0** · stop **1** — 10 bits.

Bit time $= 1/9600 = 104.2\ \mu\text{s}$; frame $= 10 \times 104.2\ \mu\text{s} = 1.042\ \text{ms}$, so at most **960 bytes per second** — the start and stop bits cost 20 % of the line.
:::

:::worked An I²C master wants to read from the device at address 68h. What is the first byte it sends?
:::

:::solution
The 7-bit address is followed by the R/W̄ bit (1 = read): byte = address × 2 + 1 = 68h × 2 + 1 = D0h + 1 = **D1h** (1101 0001₂). For a write it would be **D0h**.
:::

:::worked A microcontroller must talk to 4 sensors. How many signal wires do UART, I²C and SPI need?
:::

:::solution
- **UART:** 2 per device (TX, RX) — 8 wires, and the microcontroller needs 4 UART ports.
- **I²C:** 2 wires in total (SDA, SCL), if the sensors have different addresses.
- **SPI:** 3 shared (SCLK, MOSI, MISO) + 4 select lines = 7 wires.
:::
`,
    quiz: [
      { q: 'Why does UART need start and stop bits?', o: ['To carry the clock', 'Because there is no clock line: the start bit tells the receiver a byte is coming', 'To address the slave', 'To make the data faster'], a: 1, w: 'Asynchronous: the start bit synchronises the receiver at the start of every frame.' },
      { q: 'At 9600 baud one bit lasts about …', o: ['9.6 ms', '104 µs', '1 µs', '960 µs'], a: 1, w: '1/9600 s = 104.2 µs.' },
      { q: 'How many wires does I²C use (besides ground)?', o: ['1', '2', '3', '4'], a: 1, w: 'SDA and SCL, shared by every device.' },
      { q: 'In SPI the master selects a slave by …', o: ['sending its address', 'pulling that slave\u2019s SS̄ line low', 'changing the baud rate', 'sending a start bit'], a: 1, w: 'One select line per slave; no addresses.' },
      { q: 'Which protocol is full duplex AND synchronous?', o: ['UART', 'I²C', 'SPI', 'none of them'], a: 2, w: 'SPI: clock line plus separate MOSI and MISO lines.' },
    ],
    exam: String.raw`
- Compare the three protocols on **wires, clock, duplex, addressing and speed** — a table is the fastest way to collect the marks.
- UART timing: bit time = 1/baud; frame = (1 start + data + parity + stop) bits; bytes per second = baud / bits per frame.
- I²C: draw **START** and **STOP** (SDA changing while SCL is high) and the **ACK** bit after each byte.
- SPI: name all four signals with their directions, and say why the master needs **one SS̄ per slave**.
`,
    practice: 'serial',
  },
];
