// "Watch" videos for each lesson. Neso Academy first, as asked — its Microprocessors &
// Microcontrollers and Computer Organization & Architecture series; where Neso has no video on
// exactly the lesson's topic, the clearest well-regarded alternative. Lesson 17 starts with the
// Electronoobs video that is Lecture 7 itself. Titles and channels were checked against YouTube's
// oEmbed data (noembed.com) on 29–30 Dec 2026.
import type { Video } from '../../kit/types';

const N = 'Neso Academy';
export const VIDEOS: Record<string, Video[]> = {
  intro: [
    { id: 'jte2S2iWRMI', title: 'Introduction to Microprocessors', channel: N, why: 'What a microprocessor is and what it does inside a computer system.' },
    { id: 'GRInNLx3Tug', title: 'Basics of Computer Architecture', channel: N, why: 'The CPU, memory and I/O and how the buses join them — the system diagram of this lesson.' },
  ],
  positional: [
    { id: 'BnkaKGrDFPI', title: 'Conversion to Decimal Number System', channel: N, why: 'Axiom 1: binary, octal and hex to decimal by place values (Microprocessors series).' },
    { id: 'o4JJZnMqyR8', title: 'Hexadecimal Number System', channel: N, why: 'Why hex is used for addresses and opcodes, and its digits A–F.' },
    { id: 'AlMkuzzNMmg', title: 'Conversion to Decimal Number System', channel: N, why: 'The same method in the Computer Organization series, with more worked numbers.' },
  ],
  fromdecimal: [
    { id: '3jLcqb6R2zQ', title: 'Conversion from Decimal Number System', channel: N, why: 'Axiom 2: repeated division — and why the remainders are read upwards.' },
    { id: 'hCvAW_5-cJE', title: 'Conversion from Decimal Number System', channel: N, why: 'Decimal to binary, octal and hex in the Computer Organization series.' },
    { id: 'SPw9f2eXh8Y', title: 'Floating Point Numbers', channel: N, why: 'Fractions: converting the part after the point by repeated multiplication.' },
  ],
  grouping: [
    { id: 'MGu-P4OOnh0', title: 'Octal Number System', channel: N, why: 'Octal digits as groups of three bits.' },
    { id: 'WGN4NWICTpQ', title: 'Hexadecimal Number System', channel: N, why: 'Hex digits as groups of four bits, and grouping from the point.' },
    { id: 'KXRyIH90shg', title: 'Octal to Hexadecimal Conversion - The Easy Way!', channel: 'The Organic Chemistry Tutor', why: 'Axiom 4: octal to hex through binary. Neso has no video on this exact step.' },
    { id: 'ML_AkW97Axk', title: 'Hexadecimal to Octal Conversion', channel: 'The Organic Chemistry Tutor', why: 'The reverse direction, with the padding done carefully.' },
  ],
  history: [
    { id: 'EUrcjGRAxyI', title: 'Evolution of Microprocessors', channel: N, why: 'The generations from the 4004 onwards, as on the lecture chart.' },
    { id: '2VvzhOBcsg8', title: 'Integration Techniques of ICs', channel: N, why: 'SSI, MSI, LSI and VLSI: how more transistors per chip made the microprocessor possible.' },
  ],
  architecture: [
    { id: '6_PHIL4LZEU', title: 'Classifications of Computer Architecture', channel: N, why: 'Von Neumann and Harvard side by side, and the bottleneck.' },
    { id: 'OZK0SqT11UU', title: 'Typical Structure of Microprocessor Unit (MPU)', channel: N, why: 'The ALU, control unit and registers inside the chip, and how it meets memory and I/O.' },
  ],
  isa: [
    { id: 'p2vEXKrv_P4', title: 'Instructions of 8085 Microprocessor', channel: N, why: 'Data transfer, arithmetic, logical and branching instructions on a real processor.' },
    { id: '-Q99XiiKfXg', title: 'Introduction to 8085 Microprocessor (μP)', channel: N, why: 'Word length, bus widths and clock on an 8-bit processor.' },
    { id: 'o5JEcwHPWq0', title: 'RISC and CISC Processors', channel: 'MrBrownCS', why: 'CISC against RISC with the MULT-versus-LOAD/LOAD/PROD/STORE example. Neso has no CISC/RISC video.' },
    { id: '6Rxade2nEjk', title: 'RISC versus CISC', channel: 'Computer Science Lessons', why: 'The trade-off in instructions, cycles and hardware, and where each is used today.' },
  ],
  performance: [
    { id: 'eS1rEJZKr4U', title: 'Factors Affecting CPU Performance (Clock Speed, Cache & Multiple-Cores)', channel: 'MrBrownCS', why: 'Exactly Lecture 3’s three factors: clock speed, cache and cores. Neso has no video on this.' },
    { id: 'qPfx1alBXqo', title: 'Cache Memory Explained: The Biggest Boost to CPU Performance', channel: 'Coding Coach', why: 'Why a bigger cache means less waiting for main memory.' },
  ],
  registers: [
    { id: 'dsacxNNknPk', title: 'Architecture of 8085 Microprocessor | Chapter 6 | Microprocessors & Microcontrollers', channel: N, why: 'Accumulator, temporary register, flags, ALU, PC and SP on a real chip.' },
    { id: 'hF77uA1DV2I', title: 'Registers of 8085 Microprocessor (Stack Pointer and Program Counter)', channel: N, why: 'What the PC and the SP hold, and how they change.' },
    { id: 'UVumk3Vc1Fo', title: 'ALU, Data Path & Control Unit | Chapter-5 | Computer Organization & Architecture (COA)', channel: N, why: 'How the ALU, registers and control unit are wired together.' },
  ],
  buses: [
    { id: 'nKhn8004BUc', title: 'Basic Interfacing Components of 8085 Microprocessor - Tristate Buffer', channel: N, why: 'The three states and how a tri-state buffer lets many devices share a bus.' },
    { id: 'XFfg_7wi71M', title: 'Reading from Memory in 8085 Microprocessor', channel: N, why: 'The address, data and control buses at work during a memory read.' },
  ],
  cycle: [
    { id: 'mUxgOlnwoHo', title: '3. AQA GCSE (8525) SLR1 - 3.4 Fetch-execute cycle', channel: "Craig'n'Dave", why: 'The video Lecture 4 points to: the cycle stage by stage. Neso has no video on it.' },
    { id: 'Y4O2-ilSw-o', title: '2. OCR A Level (H406-H466) SLR1 - 1.1 Fetch, decode, execute cycle', channel: "Craig'n'Dave", why: 'The same cycle with the PC, MAR, MDR, CIR and accumulator named at every step.' },
    { id: 'ez5fgnmJKmk', title: 'Understanding Microoperations and Register Transfer Language || Lesson 4 || Computer Organization', channel: 'Computer Science and Engineering', why: 'Microcycles in register-transfer notation (destination ← source).' },
  ],
  memory: [
    { id: 'h_kAcVuJEm0', title: 'Introduction to Primary Memory', channel: N, why: 'RAM and ROM, static and dynamic, and how memory is organised.' },
    { id: 'nKvnn8rduds', title: '8085 Microprocessor and Memory (Solved Problems) - Part 1', channel: N, why: 'Address lines, locations and memory sizes, worked out.' },
    { id: 'VfaTAXiLFn8', title: 'Memory Mapped I-O vs Port Based I-O', channel: 'Bruce Schreiner', why: 'The two I/O interfacing schemes compared. Neso has no video on this exact comparison.' },
  ],
  decoding: [
    { id: 'u8EbJ-rfPpw', title: 'Basic Interfacing Components of 8085 Microprocessor - Decoder', channel: N, why: 'How a decoder turns the high address bits into chip-select signals.' },
    { id: 'aWBZBz8yhKI', title: 'Memory Address Decoding 4 Partial and Full Address Decoding', channel: 'Dr. ACDC', why: 'Full against partial decoding and the aliases it creates.' },
    { id: 'sh88N42kpxU', title: 'CG2271 RTOS Lesson 11 (2020): Full and Partial Address Decoding and DMA', channel: "Ravi's Tech Lab", why: 'A university lecture on the same two strategies, with decoding tables.' },
  ],
  memmap: [
    { id: 'nlLxrMBzsMM', title: 'Primary Memory – Solved Example', channel: N, why: 'Working out the address ranges covered by memory devices.' },
    { id: 'mjdKssAPtPs', title: 'ROM – Solved Examples', channel: N, why: 'More address-range questions, in hexadecimal.' },
    { id: 'jU1nyzc-cFg', title: '8085 Microprocessor and Memory (Solved Problems) - Part 2', channel: N, why: 'Start and end addresses of memory chips.' },
  ],
  pipelining: [
    { id: 'j8RKaeANQ-o', title: 'Instruction Pipelining | Chapter-7 | Computer Organization & Architecture (COA)', channel: N, why: 'Stages, overlap and the speed-up of a pipeline.' },
    { id: 'nqvXfxwbayQ', title: 'Resource, Data, and Control Hazards in Pipelines', channel: 'Jacob Schrum', why: 'The three hazards, drawn on the pipeline diagram.' },
  ],
  interrupts: [
    { id: 'VjPgYcQqqN0', title: 'Basics of OS (Computer System Operation)', channel: N, why: 'Interrupts, the interrupt vector and saving state, in Neso’s Operating Systems series.' },
    { id: 'DlEa8kd7n3Q', title: 'Hardware interrupts', channel: 'Ben Eater', why: 'A real processor handling a real interrupt, ISR and all, on a breadboard.' },
  ],
  serial: [
    { id: 'IyGwvGzrqp8', title: 'Serial Communications Explained: UART, I2C, and SPI', channel: 'Electronoobs', why: 'Lecture 7 itself — the video the course uses for UART, I2C and SPI.' },
    { id: 'sTHckUyxwp8', title: 'Understanding UART', channel: 'Rohde & Schwarz', why: 'Start, data, parity and stop bits, and baud-rate timing. Neso has no serial-protocol videos.' },
    { id: 'CAvawEcxoPU', title: 'Understanding I2C', channel: 'Rohde & Schwarz', why: 'START, address, ACK and STOP on SDA and SCL.' },
    { id: '0nVNwozXsIc', title: 'Understanding SPI', channel: 'Rohde & Schwarz', why: 'SCLK, MOSI, MISO and slave select, and the shift-register exchange.' },
  ],
};
