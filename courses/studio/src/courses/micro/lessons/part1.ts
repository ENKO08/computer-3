import type { Lesson } from '../../../kit/types';

export const PART1: Lesson[] = [
  {
    id: 'intro',
    part: 1,
    nav: 'What a microprocessor is',
    title: 'What a microprocessor is, and where you meet one',
    short: 'A microprocessor is a whole CPU on one chip. It fetches instructions from memory and carries them out, working with memory and I/O over three buses.',
    source: 'Lecture 1 · What are microprocessors?; relevance; where microprocessors are found; course outline',
    minutes: 15,
    plain: String.raw`A microprocessor is the **brain** of an electronic device, built as one small chip. It does one thing over and over, very fast: read the next instruction from memory, work out what it means, and do it. Everything it does — adding, comparing, moving data, talking to a keyboard or a screen — is one of those instructions. Around it sit **memory** (where the program and data are kept) and **input/output** devices (how it meets the world), all joined by bundles of wires called **buses**.`,
    body: String.raw`
## The definition

A **microprocessor** is a **central processing unit (CPU) on a single integrated circuit (IC)**. It carries out the computation, decision-making and data processing of a computer-based system by **executing instructions from programs stored in memory**.

The word *micro* refers to size. Early CPUs filled cabinets of separate transistors and boards; integrating the whole CPU onto one chip is what made personal computers, phones and smart devices possible (Lesson 5 tells that story).

Inside, every microprocessor has the same three kinds of unit:

| unit | what it does |
|---|---|
| **ALU** (arithmetic logic unit) | the calculator: add, subtract, AND, OR, compare |
| **Control unit** | the manager: fetches and decodes instructions, sends control signals, keeps time with the clock |
| **Registers** | a handful of tiny, very fast storage places inside the chip |

## Where microprocessors are found

The notes list seven places — you have used all of them today:

1. **Computer motherboards** — Intel Core, AMD Ryzen, Apple's ARM-based M1/M2.
2. **Embedded systems** on circuit boards — microwaves, washing machines, engine control units, airbag controllers, heart monitors, infusion pumps.
3. **Smartphones and tablets** — usually ARM-based, handling computing and graphics.
4. **Games consoles** — PlayStation, Xbox, Nintendo Switch.
5. **IoT devices** — smart thermostats, smart speakers, smartwatches and fitness trackers.
6. **Network equipment** — routers, switches and modems route and manage data.
7. **Industrial automation** — robots and PLCs (programmable logic controllers) that monitor and control machinery.

## Why an engineer studies them

- They are the **foundation** of computing systems: knowing how they work tells you why software runs fast or slow.
- Engineers use that knowledge to build **faster, more efficient devices** and to **optimise software for the hardware**.
- They sit at the heart of **embedded systems, smart grids, autonomous vehicles** and **healthcare technology** — pacemakers, ventilators, wearable monitors, imaging systems.

## The whole system on one page

A microprocessor never works alone. It needs **memory** for its program and data, and **input/output (I/O)** to read keys and sensors and drive screens and motors. Three **buses** join them: the **address bus** says *where*, the **data bus** carries *what*, and the **control bus** says *read, write or wait*. Click around the diagram, then step through one key press.

@widget system

## The road through this course

| part | lessons | the question it answers |
|---|---|---|
| 1 · Number systems | 2–4 | What do the bits on the buses mean, and how do we write them? |
| 2 · Fundamentals | 5–8 | How did microprocessors evolve, how are they organised, what makes one fast? |
| 3 · Inside the CPU | 9–11 | Which registers and buses are inside, and how does one instruction run? |
| 4 · Memory and I/O | 12–14 | How are memory chips and devices attached, and which one answers an address? |
| 5 · Execution and communication | 15–17 | How do pipelines, interrupts and serial links keep it all moving? |

:::note Assessment (Lecture 1)
Quizzes and assignments 10 %, mid-semester exam 25 %, group project 15 %, attendance and participation 5 %, final exam 45 %. The practice lab and the **COE 381 Trainer** cover the written parts.
:::
`,
    visual: { widget: 'system', title: 'One key press, keyboard to screen', blurb: 'The CPU, memory and I/O joined by the address, data and control buses. Click a part for its job; step through the four bus transactions behind a single key press.' },
    worked: String.raw`
:::worked A pacemaker, a router and a washing machine all contain microprocessors. What do they have in common?
:::

:::solution
Each one runs a **stored program**: the microprocessor repeatedly fetches an instruction from memory, decodes it and executes it. The pacemaker reads heart sensors and decides when to pulse; the router reads packet addresses and decides where to send them; the washing machine reads its dial and water-level sensor and switches valves and the motor. Different programs and I/O devices — the same fetch–decode–execute engine.
:::

:::worked Which bus carries which information when the CPU reads a byte from memory?
:::

:::solution
1. The CPU puts the byte's **address** on the **address bus** (out of the CPU only).
2. It asserts **read** on the **control bus**.
3. The memory places the byte on the **data bus**, and the CPU latches it into a register.

The address bus is one-way; the data bus works in both directions because the same wires are used for writing.
:::
`,
    quiz: [
      { q: 'A microprocessor is best described as …', o: ['a memory chip that stores programs', 'a CPU on a single integrated circuit', 'any chip with transistors on it', 'the motherboard of a computer'], a: 1, w: 'The notes define it as the central processing unit found on a single IC chip.' },
      { q: 'What does the word "micro" in microprocessor refer to?', o: ['Its speed', 'Its small size', 'Its low price', 'Its 4-bit word length'], a: 1, w: 'It connotes size: earlier CPUs were far larger than a single chip.' },
      { q: 'Which three units make up a microprocessor?', o: ['RAM, ROM and cache', 'ALU, control unit and registers', 'Address, data and control buses', 'Keyboard, display and memory'], a: 1, w: 'ALU for calculation, the control unit to manage, registers for fast temporary storage.' },
      { q: 'Which of these is NOT one of the seven places the notes list for microprocessors?', o: ['Engine control units', 'Routers and modems', 'PLCs in industry', 'A light bulb with no electronics'], a: 3, w: 'A plain bulb has no processor; the other three are on the list.' },
      { q: 'Which bus is one-way, from the CPU outwards?', o: ['The data bus', 'The address bus', 'Every bus is two-way', 'None of them'], a: 1, w: 'Addresses only ever come from the CPU; data travels both ways.' },
    ],
    exam: String.raw`
- A definition question wants three things: **CPU**, **single integrated circuit**, **executes stored-program instructions** (computation, decisions, data processing).
- "Give examples of where microprocessors are found" — name the **category and an example** each time: *embedded system — airbag controller*, *IoT — smart thermostat*.
- Keep the three buses straight: **address = where** (one-way), **data = what** (two-way), **control = when/how** (read, write, clock).
`,
    practice: 'intro',
  },
  {
    id: 'positional',
    part: 1,
    nav: 'Any base to decimal',
    title: 'Number systems and Axiom 1: any base to decimal',
    short: 'Every digit is worth digit × baseⁿ for its position n. Add the values to convert binary, octal or hexadecimal into decimal — fractions included.',
    source: 'Lecture 1 · Number systems; why binary, octal and hexadecimal; Axiom 1 (Examples 3-1 to 3-10)',
    minutes: 22,
    prereq: ['intro'],
    plain: String.raw`In the number 345, the 3 is really "three hundreds" because of **where** it sits. Every number system works the same way; only the size of the jump between places changes. In decimal each place is worth 10 times the one to its right. In **binary** each place is worth 2 times, in **octal** 8 times, in **hexadecimal** 16 times. So to read any number as decimal, write the value of each place under its digit, multiply, and add.`,
    body: String.raw`
## Why a microprocessor engineer needs other bases

- **Everything inside is binary.** A microprocessor processes only 0s and 1s.
- **Numbers, characters and instructions** are all stored as binary patterns.
- **Binary gets long.** A 32-bit address is 32 digits. Octal and hexadecimal are short-hand: each octal digit stands for 3 bits and each hex digit for 4.
- **Addresses** are normally written in hexadecimal (the notes' example: 0x1A3F), and so are **opcodes** and **register values**.

| base | name | digits |
|---|---|---|
| 2 | binary | 0 1 |
| 8 | octal | 0 – 7 |
| 10 | decimal | 0 – 9 |
| 16 | hexadecimal | 0 – 9, A B C D E F (worth 10 to 15) |

We show the base as a subscript — $10110_2$, $7653_8$, $\text{AEF}_{16}$ — or, for hex, with a 0x prefix or an h suffix: 0x1A3F, 1A3Fh.

## Axiom 1: expand by place values

A number in base $r$ with digits $d_{n-1} \ldots d_1 d_0 \, . \, d_{-1} d_{-2} \ldots$ has the value

$$N = d_{n-1}r^{n-1} + \cdots + d_1 r^1 + d_0 r^0 + d_{-1} r^{-1} + d_{-2} r^{-2} + \cdots$$

The place just left of the point is $r^0 = 1$. Moving left multiplies by $r$; moving right **divides** by $r$, so the first fraction place is worth $1/r$, the next $1/r^2$.

| place | $r^3$ | $r^2$ | $r^1$ | $r^0$ | . | $r^{-1}$ | $r^{-2}$ | $r^{-3}$ |
|---|---|---|---|---|---|---|---|---|
| binary | 8 | 4 | 2 | 1 | . | 0.5 | 0.25 | 0.125 |
| octal | 512 | 64 | 8 | 1 | . | 0.125 | 0.015625 | |
| hex | 4096 | 256 | 16 | 1 | . | 0.0625 | 0.00390625 | |

In binary every digit is 0 or 1, so you simply **add the place values under the 1s**.

@widget radix | e32

:::example Example 3-2 · $10110.101_2$ to decimal
$1\times2^4 + 0\times2^3 + 1\times2^2 + 1\times2^1 + 0\times2^0 + 1\times2^{-1} + 0\times2^{-2} + 1\times2^{-3}$
$= 16 + 4 + 2 + 0.5 + 0.125 = 22.625_{10}$
:::

## Octal and hexadecimal

The method is identical; only the weights change. In hex, replace a letter by its value first: A = 10, B = 11, C = 12, D = 13, E = 14, F = 15.

:::example Example 3-10 · $\text{AEF.1B}_{16}$ to decimal
$10\times16^2 + 14\times16^1 + 15\times16^0 + 1\times16^{-1} + 11\times16^{-2}$
$= 2560 + 224 + 15 + 0.0625 + 0.04296875 = 2799.10546875$, which the notes round to $2799.1055_{10}$.
:::

:::warn Common slips
- Starting the powers at 1 instead of 0: the units place is always $r^0$.
- Giving the fraction places positive powers. Right of the point the powers are **negative**.
- Forgetting that hex letters are numbers: $\text{E} \times 16 = 14 \times 16 = 224$.
:::
`,
    visual: { widget: 'radix', arg: 'e310', title: 'Place values, one digit at a time', blurb: 'Choose any lecture example or type your own number in binary, octal or hex. Step through the digits to watch the running total build up to the decimal answer.' },
    worked: String.raw`
:::example Example 3-1 · $10110_2$
:::

:::solution
Place values from the right: 1, 2, 4, 8, 16. The 1s sit under 16, 4 and 2: $16 + 4 + 2 = 22_{10}$.
:::

:::example Examples 3-3 and 3-4 · $1111.001_2$ and $1001.111_2$
:::

:::solution
$1111.001_2 = 8 + 4 + 2 + 1 + 0.125 = 15.125_{10}$ (the only fraction 1 is in the $2^{-3}$ place).

$1001.111_2 = 8 + 1 + 0.5 + 0.25 + 0.125 = 9.875_{10}$.
:::

:::example Examples 3-5 and 3-6 · $7653_8$ and $7653.32_8$
:::

:::solution
$7653_8 = 7\times512 + 6\times64 + 5\times8 + 3 = 3584 + 384 + 40 + 3 = 4011_{10}$.

For the fraction: $3\times8^{-1} + 2\times8^{-2} = 0.375 + 0.03125 = 0.40625$, so $7653.32_8 = 4011.40625_{10}$.
:::

:::worked The address 0x1A3F in decimal
:::

:::solution
$1\times4096 + 10\times256 + 3\times16 + 15 = 4096 + 2560 + 48 + 15 = 6719_{10}$.
:::
`,
    quiz: [
      { q: 'What is $1011_2$ in decimal?', o: ['11', '13', '9', '1011'], a: 0, w: '8 + 2 + 1 = 11.' },
      { q: 'In base 8, the place just right of the point is worth …', o: ['8', '1/8 = 0.125', '0.8', '1/16'], a: 1, w: 'Moving right divides by the base: 8⁻¹ = 0.125.' },
      { q: 'What is $\\text{2F}_{16}$ in decimal?', o: ['32', '47', '215', '45'], a: 1, w: '2 × 16 + 15 = 47.' },
      { q: 'What is $0.11_2$ in decimal?', o: ['0.11', '0.5', '0.75', '0.3'], a: 2, w: '0.5 + 0.25 = 0.75.' },
      { q: 'Why are hexadecimal numbers used for addresses?', o: ['Microprocessors compute in base 16', 'Each hex digit stands for exactly 4 bits, so long binary numbers become short', 'Hex numbers are always smaller', 'Memory chips only accept letters'], a: 1, w: 'Hex is short-hand for binary: 16 bits become 4 hex digits.' },
    ],
    exam: String.raw`
- **Write the expansion out**: digit × $r^{\text{power}}$ for every place, then the sum. Marks are given for the working, not just the final number.
- **Label the bases** with subscripts in every line: $10110.101_2 = 22.625_{10}$.
- When the fraction does not stop neatly (hex fractions often give long decimals), say how many decimal places you kept, as the notes do with $2799.1055$.
`,
    practice: 'todecimal',
  },
  {
    id: 'fromdecimal',
    part: 1,
    nav: 'Decimal to any base',
    title: 'Axiom 2: decimal to binary, octal and hexadecimal',
    short: 'Integer part: divide by the base again and again and read the remainders upwards. Fraction part: multiply by the base again and again and read the carries downwards.',
    source: 'Lecture 1 · Axiom 2: decimal to binary, octal and hexadecimal (Examples 3-14, 3-18, 3-22)',
    minutes: 24,
    prereq: ['positional'],
    plain: String.raw`Going the other way, you have to find the digits. For the whole-number part, keep dividing by the new base: each **remainder** is one digit, starting with the units digit, so you read them **from the bottom up**. For the part after the point, keep **multiplying** by the base: each time a whole number pops out in front of the point, that is the next digit, read **from the top down**. Stop when the fraction becomes 0 — or when you have as many digits as you need.`,
    body: String.raw`
## Why two different methods?

A number has an integer part and a fraction part, and they behave differently.

- **Integer part — repeated division.** Dividing by $r$ splits off the last digit as the remainder: $57 = 2 \times 28 + 1$, so the units digit of 57 in binary is 1. Do it again on the quotient 28 to get the next digit, and so on until the quotient is 0. The first remainder is the **least significant** digit, so the digits are read **upwards**.
- **Fraction part — repeated multiplication.** Multiplying a fraction by $r$ shifts the first digit in front of the point: $0.625 \times 2 = 1.25$, so the first binary digit after the point is 1. Keep the fraction (0.25) and repeat. The first carry is the **most significant** fraction digit, so they are read **downwards**.

Convert the two parts separately and join them with the point.

@widget divide | e314

:::example Example 3-14 · $57.625_{10}$ to binary
**Integer:** $57 \to 28$ r 1, $28 \to 14$ r 0, $14 \to 7$ r 0, $7 \to 3$ r 1, $3 \to 1$ r 1, $1 \to 0$ r 1. Upwards: $111001$.

**Fraction:** $0.625 \times 2 = 1.25$ (1), $0.25 \times 2 = 0.5$ (0), $0.5 \times 2 = 1.0$ (1). Downwards: $.101$.

$57.625_{10} = 111001.101_2$
:::

## Octal and hexadecimal

Exactly the same, dividing or multiplying by 8 or 16. In hex a remainder or carry of 10–15 is written as a letter A–F.

:::example Example 3-22 · $4782.125_{10}$ to hexadecimal
$4782 \div 16 = 298$ r 14 (E), $298 \div 16 = 18$ r 10 (A), $18 \div 16 = 1$ r 2, $1 \div 16 = 0$ r 1. Upwards: $\text{12AE}$.

$0.125 \times 16 = 2.0$: carry 2, fraction 0 — done.

$4782.125_{10} = \text{12AE.2}_{16}$ (the notes write 12AE.20).
:::

## When the fraction never ends

Only fractions whose denominator is a power of the base terminate. $0.625 = 5/8$ ends in binary; $0.1 = 1/10$ does not, because 10 has a factor 5 that 2 can never cancel. The multiplication keeps producing the same fractions, so the digits **repeat**:

$$0.1_{10} = 0.0001100110011\ldots_2$$

An exam will say how many digits to give. Stop there and say that you truncated (or rounded).

:::tip Check by converting back
Use Axiom 1 on your answer: $111001.101_2 = 32 + 16 + 8 + 1 + 0.5 + 0.125 = 57.625$. It takes thirty seconds and catches every reading-order mistake.
:::
`,
    visual: { widget: 'divide', arg: 'e318', title: 'Divide down, multiply up', blurb: 'Pick a lecture example or type any decimal number, choose the target base and step through both tables. Try 157.7 to octal or 0.1 to binary to see a fraction that never ends.' },
    worked: String.raw`
:::example Example 3-18 · $157.625_{10}$ to octal
:::

:::solution
**Integer:** $157 \div 8 = 19$ r 5; $19 \div 8 = 2$ r 3; $2 \div 8 = 0$ r 2. Upwards: $235$.

**Fraction:** $0.625 \times 8 = 5.0$ → carry 5, fraction 0.

$157.625_{10} = 235.5_8$ (the notes write $235.50_8$).

Check: $2\times64 + 3\times8 + 5 + 5/8 = 128 + 24 + 5 + 0.625 = 157.625$ ✓
:::

:::worked $157.7_{10}$ to octal, to three fraction digits
:::

:::solution
The integer part is 235, as above.

$0.7 \times 8 = 5.6$ → 5; $0.6 \times 8 = 4.8$ → 4; $0.8 \times 8 = 6.4$ → 6; and $0.4 \times 8 = 3.2$ would give 3 next — the fraction never reaches 0.

To three digits (truncated): $157.7_{10} \approx 235.546_8$.
:::

:::worked $255_{10}$ to binary and hexadecimal
:::

:::solution
Hex: $255 \div 16 = 15$ r 15 (F); $15 \div 16 = 0$ r 15 (F). So $255 = \text{FF}_{16}$.

Binary: eight divisions by 2 all leave remainder 1, so $255 = 11111111_2$ — the largest 8-bit number. (Lesson 4 shows the short cut: F = 1111.)
:::
`,
    quiz: [
      { q: 'When converting an integer by repeated division, the remainders are read …', o: ['top to bottom', 'bottom to top', 'in any order', 'only the last one counts'], a: 1, w: 'The first remainder is the units digit, so it goes at the right-hand end: read upwards.' },
      { q: 'What is $13_{10}$ in binary?', o: ['1011', '1101', '1110', '0111'], a: 1, w: '13 → 6 r1 → 3 r0 → 1 r1 → 0 r1; upwards 1101.' },
      { q: '$0.375_{10}$ in binary is …', o: ['0.011', '0.101', '0.11', '0.0011'], a: 0, w: '0.375×2 = 0.75 (0); 0.75×2 = 1.5 (1); 0.5×2 = 1.0 (1): 0.011.' },
      { q: 'What is $200_{10}$ in hexadecimal?', o: ['C8', '8C', 'C0', '128'], a: 0, w: '200 ÷ 16 = 12 r 8; 12 = C. Upwards: C8.' },
      { q: 'Which decimal fraction terminates in binary?', o: ['0.1', '0.2', '0.3', '0.75'], a: 3, w: '0.75 = 3/4 and 4 is a power of 2. The other three have a factor of 5 in their denominator.' },
    ],
    exam: String.raw`
- **Two tables, clearly headed**: "÷ r, remainders" and "× r, carries", with the reading direction shown by an arrow.
- In hex, write the letter **and** the value: "r 14 (E)".
- For a non-terminating fraction, give exactly the number of digits asked and write "(truncated)" — or round if the question says so.
- Finish with a **check** by Axiom 1 when time allows.
`,
    practice: 'fromdecimal',
  },
  {
    id: 'grouping',
    part: 1,
    nav: 'Binary, octal and hex',
    title: 'Axioms 3 and 4: binary, octal and hexadecimal by grouping',
    short: 'One octal digit is exactly 3 bits and one hex digit is exactly 4 bits. Convert by grouping bits outward from the point; go between octal and hex through binary.',
    source: 'Lecture 1 · Axiom 3 (conversion table; binary ↔ octal and hexadecimal) and Axiom 4 (octal ↔ hexadecimal); Examples 3-25 to 3-38',
    minutes: 22,
    prereq: ['fromdecimal'],
    plain: String.raw`Because $8 = 2^3$ and $16 = 2^4$, octal and hex are just binary with the bits **bundled**: three bits per octal digit, four bits per hex digit. So you never need to divide. To go from binary, cut the bits into bundles starting **at the point** and moving outwards, add zeros to the outside ends if a bundle is short, and read each bundle as one digit. To go between octal and hex, unbundle into bits, then rebundle.`,
    body: String.raw`
## Axiom 3: the conversion table

Learn the 16 rows below and every conversion in this lesson becomes reading off a table.

| decimal | binary | octal | hex | | decimal | binary | octal | hex |
|---|---|---|---|---|---|---|---|---|
| 0 | 0000 | 0 | 0 | | 8 | 1000 | 10 | 8 |
| 1 | 0001 | 1 | 1 | | 9 | 1001 | 11 | 9 |
| 2 | 0010 | 2 | 2 | | 10 | 1010 | 12 | A |
| 3 | 0011 | 3 | 3 | | 11 | 1011 | 13 | B |
| 4 | 0100 | 4 | 4 | | 12 | 1100 | 14 | C |
| 5 | 0101 | 5 | 5 | | 13 | 1101 | 15 | D |
| 6 | 0110 | 6 | 6 | | 14 | 1110 | 16 | E |
| 7 | 0111 | 7 | 7 | | 15 | 1111 | 17 | F |

## Binary to octal or hex

1. Start **at the point**.
2. Group the integer bits **leftwards** and the fraction bits **rightwards**, in 3s for octal or 4s for hex.
3. If an end group is short, pad it with zeros **on the outside**: on the left of the integer, on the right of the fraction. Padding on the inside would change the value.
4. Replace each group by its digit.

:::example Examples 3-25 and 3-28 · $1001110111.01011_2$
**Octal (3s):** $\underline{00}1\,001\,110\,111\,.\,010\,11\underline{0}$ → $1167.26_8$

**Hex (4s):** $\underline{00}10\,0111\,0111\,.\,0101\,1\underline{000}$ → $277.58_{16}$

The underlined zeros are padding.
:::

## Octal or hex to binary

Replace every digit by its **full** 3- or 4-bit group — keep the leading zeros inside a group — and join them. Zeros at the far left of the result, or the far right of the fraction, may then be dropped.

:::example Examples 3-30 and 3-34
$7671.13_8 = 111\,110\,111\,001\,.\,001\,011 = 111110111001.001011_2$

$\text{ABCD.EF}_{16} = 1010\,1011\,1100\,1101\,.\,1110\,1111 = 1010101111001101.11101111_2$
:::

## Axiom 4: between octal and hex, go through binary

There is no direct grouping between 3-bit and 4-bit digits, so **expand to binary, then regroup**.

@widget group | e336

:::example Example 3-36 · $7234.12_8$ to hexadecimal
Expand: $111\,010\,011\,100\,.\,001\,010$. Regroup in 4s from the point: $1110\,1001\,1100\,.\,0010\,10\underline{00}$ → $\text{E9C.28}_{16}$.
:::

:::warn The padding trap
Take $635.653_8 \to$ hex. The fraction bits are $110\,101\,011$ (9 bits). Grouping in 4s **from the point**: $1101\,0101\,1\underline{000}$ = D 5 8. Grouping from the right-hand end instead gives $\underline{000}1\,1010\,1011$ = 1 A B — a different (wrong) number. The answer is $\text{19D.D58}_{16}$.
:::
`,
    visual: { widget: 'group', arg: 'e338', title: 'Expand to bits, regroup from the point', blurb: 'Every lecture example from 3-25 to 3-38, plus the padding trap. Padding zeros are shown in gold so you can see they only ever go on the outside ends.' },
    worked: String.raw`
:::example Example 3-38 · $\text{AF1B.13}_{16}$ to octal
:::

:::solution
**Expand to binary:** A F 1 B . 1 3 → $1010\,1111\,0001\,1011\,.\,0001\,0011$

**Regroup in 3s from the point.** Integer (16 bits → pad to 18): $\underline{00}1\,010\,111\,100\,011\,011$ → 1 2 7 4 3 3. Fraction (8 bits → pad to 9): $000\,100\,11\underline{0}$ → 0 4 6.

$\text{AF1B.13}_{16} = 127433.046_8$

:::note A slip in the slide
The slide's grouping line prints the third group as "11" — it should be "111" (= 7). The final answer on the slide, 127433.046, is correct.
:::
:::

:::worked $10111.1_2$ to hexadecimal
:::

:::solution
Integer: $\underline{000}1\,0111$ → 1 7. Fraction: $1\underline{000}$ → 8.

$10111.1_2 = 17.8_{16}$. Check: $16 + 7 + 8/16 = 23.5$, and $10111.1_2 = 16 + 4 + 2 + 1 + 0.5 = 23.5$ ✓
:::

:::worked $777_8$ to hexadecimal
:::

:::solution
$777_8 = 111\,111\,111$ (9 bits). In 4s from the point: $\underline{000}1\,1111\,1111$ → $\text{1FF}_{16}$ (= 511).
:::
`,
    quiz: [
      { q: 'How many bits does one hexadecimal digit stand for?', o: ['2', '3', '4', '8'], a: 2, w: '16 = 2⁴.' },
      { q: '$\\text{B6}_{16}$ in binary is …', o: ['1011 0110', '1101 0110', '1011 1100', '0110 1011'], a: 0, w: 'B = 1011, 6 = 0110.' },
      { q: 'Group $1101011_2$ for octal. The groups are …', o: ['110 101 1', '1 101 011', '11 010 11', '1101 011'], a: 1, w: 'From the point leftwards: 011, 101, then 1 (padded to 001): 153₈.' },
      { q: 'When grouping a FRACTION into 4s, padding zeros go …', o: ['on the left, next to the point', 'on the right-hand end', 'on both ends equally', 'nowhere — fractions are never padded'], a: 1, w: 'Group from the point outwards; the short group is the one at the right-hand end, so pad there.' },
      { q: 'To convert octal to hexadecimal you should …', o: ['divide by 16 directly in octal', 'expand to binary and regroup in 4s', 'multiply each digit by 2', 'add 8 to each digit'], a: 1, w: 'Axiom 4: go through binary.' },
    ],
    exam: String.raw`
- **Show the bit groups** with spaces and mark the padding; a bare answer loses the method marks.
- Group **from the point** in both directions — never from the ends of the written string.
- For octal ↔ hex, write the full binary line first, then the regrouped line. Two clean lines, no arithmetic.
- Quick check: the number of hex digits ≈ ¾ of the number of octal digits (4 bits against 3).
`,
    practice: 'grouping',
  },
];
