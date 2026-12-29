export interface Program {
  id: string;
  title: string;
  about: string;
  source: string;
}

export const PROGRAMS: Program[] = [
  {
    id: 'zxy',
    title: 'Z = X + Y',
    about: 'The instruction from Lecture 4: two sources in memory, one destination.',
    source: `; Z = X + Y
        LDA [X]
        ADD [Y]
        STA [Z]
        HLT

        ORG 50h
X:      DB 2Ch
Y:      DB 19h
Z:      DB 0`,
  },
  {
    id: 'memadd',
    title: 'Add A into memory (past paper)',
    about: 'The 2014 exam question: add the accumulator to location 51h and store the sum back there. Count the microcycles.',
    source: `; M[51h] = M[51h] + A
        MVI A,2Ch
        ADD [51h],A
        HLT

        ORG 51h
        DB 15h`,
  },
  {
    id: 'snapshot',
    title: 'Register snapshot',
    about: 'One two-byte load starting at 20h. Pause just after the operand reaches the MDR.',
    source: `        ORG 20h
        LDA [50h]
        HLT

        ORG 50h
        DB 9Eh`,
  },
  {
    id: 'overflow',
    title: 'Signed overflow, then a wrong branch',
    about: 'Compares 80 with −80 and branches on N alone. Watch V expose the bug.',
    source: `; is A < B ?  A = +80, B = -80
        MVI A,50h
        MVI B,B0h
        CMP B
        JN  LESS        ; wrong test: ignores V
        MVI C,0
        HLT
LESS:   MVI C,1         ; claims 80 < -80
        HLT`,
  },
  {
    id: 'loop',
    title: 'Countdown loop',
    about: 'Multiplies 5 by 3 with repeated addition. The Z flag ends the loop.',
    source: `        MVI B,3         ; counter
        MVI C,5
        MVI D,0         ; total
AGAIN:  MOV A,D
        ADD C
        MOV D,A
        MOV A,B
        SUB 1
        MOV B,A
        JNZ AGAIN
        HLT`,
  },
  {
    id: 'badstack',
    title: 'CALL with a missing POP',
    about: 'The subroutine pushes A and forgets to pop it. RET trusts whatever SP points at.',
    source: `        ORG 0Eh
        MVI A,34h
        CALL SUBR       ; return address is 12h
        HLT

        ORG 20h
SUBR:   PUSH A
        RET             ; no POP first

        ORG 34h
        MVI E,FFh       ; we were never meant to be here
        HLT`,
  },
  {
    id: 'runaway',
    title: 'Program counter in the data',
    about: 'A bad jump lands in a table. A Von Neumann machine runs it as code.',
    source: `        MVI A,7
        JMP TABLE       ; should have been JMP DONE
DONE:   HLT

        ORG 45h
TABLE:  DB 3Eh,45h,76h  ; meant as numbers`,
  },
  {
    id: 'irq',
    title: 'Interrupt during a program',
    about: 'Raise the timer request while the program runs. It is taken only between instructions.',
    source: `        ORG 14h
        MVI A,1
        EI
        NOP
        MVI B,5         ; at 18h, two bytes
        ADD B
        HLT

        ORG 80h         ; timer ISR
        MVI E,99h
        RETI

        ORG F0h         ; vector table
        DB 80h,80h,80h`,
  },
  {
    id: 'io',
    title: 'Memory write versus port write',
    about: 'STA and OUT with the same address. Watch IO/M decide who listens.',
    source: `        MVI A,A5h
        STA [40h]       ; IO/M = 0
        OUT 40h         ; IO/M = 1
        HLT`,
  },
];

export const programById = (id: string): Program => PROGRAMS.find((p) => p.id === id) ?? PROGRAMS[0];
