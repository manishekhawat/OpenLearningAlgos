import { circuit, grid, step } from '../../engine/build';
import type { Cell, Chapter, Part } from '../../engine/types';
import type { Tone } from '../../theme';
import { chipCircuit, ctl, lab, LEDHEX, readout, tour } from './ckt';

type G = 'AND' | 'OR' | 'NOT' | 'NAND' | 'NOR' | 'XOR';
const evalGate = (g: G, a: boolean, b: boolean) => ({ AND: a && b, OR: a || b, NOT: !a, NAND: !(a && b), NOR: !(a || b), XOR: a !== b })[g];
const GATES: G[] = ['AND', 'OR', 'NOT', 'NAND', 'NOR', 'XOR'];

const truth = (g: G, hl?: [number, number]) =>
  grid(
    (g === 'NOT' ? [[0, 0]] : [[0, 0], [0, 1], [1, 0], [1, 1]]).map(([a, b]): Cell[] => {
      const row = hl && a === hl[0] && (g === 'NOT' || b === hl[1]);
      const out = evalGate(g, !!a, !!b) ? 1 : 0;
      const t: Tone | undefined = row ? 'active' : undefined;
      return g === 'NOT' ? [{ v: a, tone: t }, { v: out, tone: row ? 'found' : undefined }] : [{ v: a, tone: t }, { v: b, tone: t }, { v: out, tone: row ? 'found' : undefined }];
    }).concat(g === 'NOT' ? [[{ v: 1, tone: hl?.[0] === 1 ? 'active' : undefined }, { v: 0, tone: hl?.[0] === 1 ? 'found' : undefined }]] : []),
    { colHead: g === 'NOT' ? ['A', 'out'] : ['A', 'B', 'out'], title: `${g} truth table` },
  );

const gatesLab = lab('Pick a gate and flip its inputs.', [ctl('g', 'Gate', GATES), ctl('a', 'A', ['0', '1'], 'A'), ctl('b', 'B', ['0', '1'], 'B')], (v, power) => {
  const g = GATES[v.g];
  const A = v.a === 1;
  const B = v.b === 1;
  const out = power && evalGate(g, A, B);
  const ins = g === 'NOT' ? [{ label: `A = ${v.a}`, high: A, id: 'A' }] : [{ label: `A = ${v.a}`, high: A, id: 'A' }, { label: `B = ${v.b}`, high: B, id: 'B' }];
  return { panel: chipCircuit({ gate: g, ins, out, outColor: LEDHEX.green }), readouts: [readout('gate', g), readout('out', out ? '1' : '0', out ? 'active' : undefined)], note: { AND: 'AND: 1 only if both inputs are 1.', OR: 'OR: 1 if either input is 1.', NOT: 'NOT: the opposite of its single input.', NAND: 'NAND: AND, then inverted. 0 only when both are 1.', NOR: 'NOR: OR, then inverted. 1 only when both are 0.', XOR: 'XOR: 1 when the inputs differ.' }[g] };
});

const nandLab = lab('Build other gates from NAND alone. Pick what to build and flip the inputs.', [ctl('t', 'Build', ['NOT', 'AND', 'OR']), ctl('a', 'A', ['0', '1'], 'A'), ctl('b', 'B', ['0', '1'], 'B')], (v, power) => {
  const target = (['NOT', 'AND', 'OR'] as G[])[v.t];
  const A = v.a === 1;
  const B = v.b === 1;
  const out = power && evalGate(target, A, B);
  const how = ['one NAND with both inputs tied together', 'a NAND followed by a NAND used as NOT', 'each input inverted by a NAND, then a third NAND'][v.t];
  const ins = target === 'NOT' ? [{ label: `A = ${v.a}`, high: A, id: 'A' }] : [{ label: `A = ${v.a}`, high: A, id: 'A' }, { label: `B = ${v.b}`, high: B, id: 'B' }];
  return { panel: chipCircuit({ chip: `NAND → ${target}`, ins, out, outColor: LEDHEX.green }), readouts: [readout('NANDs used', ['1', '2', '3'][v.t]), readout('out', out ? '1' : '0', out ? 'active' : undefined)], note: `${target} from ${how}. Any logic circuit at all can be built from NAND gates only.` };
});

const levelsLab = lab('Feed different voltages into a 5 V logic input. Where does a 0 become a 1?', [ctl('v', 'Input voltage', ['0.3 V', '1.2 V', '2.5 V', '3.8 V', '4.9 V'])], (v, power) => {
  const vin = [0.3, 1.2, 2.5, 3.8, 4.9][v.v];
  const read = vin < 1.5 ? '0' : vin > 3.5 ? '1' : 'not defined';
  return { panel: chipCircuit({ gate: 'NOT', ins: [{ label: `${vin} V`, high: vin > 1.5, part: { kind: 'pot', label: `${vin} V`, side: 1 } }], out: power && read === '0', outColor: LEDHEX.red }), readouts: [readout('input', `${vin} V`), readout('reads as', read, read === 'not defined' ? 'swap' : 'compare')], note: read === 'not defined' ? 'Between 1.5 V and 3.5 V the chip is not guaranteed to read either value. Real signals must stay out of this forbidden zone.' : `For 5 V CMOS logic, below 1.5 V is a 0 and above 3.5 V is a 1. ${vin} V reads as ${read}.` };
});

const latchLab = lab('Press Set and Reset, and let go in between. The latch remembers.', [ctl('s', 'Action', ['press Set', 'release', 'press Reset', 'release'])], (v, power) => {
  const q = power && (v.s === 0 || v.s === 1);
  return { panel: chipCircuit({ chip: 'SR latch', ins: [{ label: 'Set', high: v.s === 0, part: { kind: 'button', on: v.s === 0, label: 'Set', side: 1 } }, { label: 'Reset', high: v.s === 2, part: { kind: 'button', on: v.s === 2, label: 'Reset', side: 1 } }], out: q, outLabel: `Q = ${q ? 1 : 0}`, outColor: LEDHEX.yellow }), readouts: [readout('Q', q ? '1' : '0', q ? 'active' : undefined), readout('buttons', v.s % 2 === 0 ? 'one pressed' : 'none pressed')], note: ['Set pressed: Q becomes 1.', 'Set released, yet Q stays 1. Two cross-connected NAND gates hold each other in place: one bit of memory.', 'Reset pressed: Q becomes 0.', 'Released again, and Q stays 0 until the next Set.'][v.s] };
});

const counterLab = lab('Send clock pulses into a binary counter.', [ctl('n', 'Pulses', ['0', '1', '2', '3', '4', '5', '6', '7'])], (v, power) => {
  const n = power ? v.n : 0;
  const bits = [4, 2, 1].map((b) => (n & b ? 1 : 0));
  const parts: Part[] = [{ kind: 'chip', id: 'c', at: [3.2, 3], w: 2.6, h: 3, label: 'counter' }];
  const wires = [0, 1, 2].map((k) => ({ pts: [[4.5, 1.8 + k * 1.2], [6.5, 1.8 + k * 1.2]] as [number, number][], flow: bits[k] ? 2 : 0 }));
  [0, 1, 2].forEach((k) => {
    parts.push({ kind: 'led', id: 'l' + k, a: [6.5, 1.8 + k * 1.2], b: [7.8, 1.8 + k * 1.2], glow: bits[k] ? 1 : 0, color: LEDHEX.red, label: `${[4, 2, 1][k]}s`, side: 1 });
  });
  return { panel: circuit(parts, wires), readouts: [readout('binary', bits.join(''), 'compare'), readout('decimal', String(n))], note: `${n} pulses. Each LED is a bit worth 4, 2 or 1: ${bits.join('')} = ${n}.` };
});

const SEGS: Record<number, string> = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
const segLab = lab('Choose a digit and see which segments light.', [ctl('d', 'Digit', ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'], undefined, 3)], (v, power) => {
  const segs = power ? SEGS[v.d] : '';
  return { panel: circuit([{ kind: 'chip', id: 'dec', at: [3, 3], w: 2.6, h: 3, label: 'decoder' }, { kind: 'seg7', id: 's', at: [6.5, 1.3], segs }], [0, 1, 2, 3].map((k) => ({ pts: [[4.3, 1.9 + k * 0.75], [6.1, 1.9 + k * 0.75]] as [number, number][], flow: power ? 1 : 0 }))), readouts: [readout('digit', String(v.d)), readout('segments', segs || 'none', 'compare')], note: `To draw ${v.d}, light segments ${segs.split('').join(', ')}. A decoder chip turns a 4-bit binary number into these seven on/off signals.` };
});

export const logic: Chapter = {
  id: 'logic',
  title: 'Logic and digital',
  blurb: 'Ones and zeros: gates that make decisions, latches that remember and counters that count.',
  lessons: [
    { id: 'gates', title: 'Logic gates', summary: 'AND, OR, NOT and friends: simple rules for on/off signals', points: ['Digital circuits treat voltages as just two values: high (1) and low (0).', 'A logic gate combines inputs by a fixed rule. AND needs all inputs high, OR needs any, NOT flips its single input.', 'NAND, NOR and XOR are the other common ones. A truth table lists the output for every combination of inputs.'], code: 'AND: 1 if A and B\nOR: 1 if A or B\nNOT: 1 if not A\nXOR: 1 if A ≠ B', parts: ['gate'], lab: gatesLab, steps: () => [step('The AND truth table: only the last row gives 1.', truth('AND', [1, 1])), ...tour(gatesLab, [[{ g: 0, a: 1, b: 0 }, 'AND with A = 1, B = 0: output 0.'], [{ g: 0, a: 1, b: 1 }, 'Both 1: output 1.'], [{ g: 5, a: 1, b: 0 }, 'XOR: 1 because the inputs differ.']])()] },
    { id: 'nand', title: 'NAND builds everything', summary: 'Every other gate can be made from NAND gates alone', points: ['NAND is "universal": tie its inputs together and it becomes NOT. Follow it with that NOT and you have AND. Invert both inputs first and you get OR.', 'So a factory could make just one kind of gate and build any digital circuit from it.', 'Real chips use this: flash memory, for instance, is literally named after NAND.'], code: 'NOT A = A NAND A\nA AND B = NOT(A NAND B)\nA OR B = (NOT A) NAND (NOT B)', parts: ['gate'], lab: nandLab, steps: () => [step('NAND’s truth table: 0 only when both inputs are 1.', truth('NAND', [1, 1])), ...tour(nandLab, [[{ t: 0, a: 1 }, 'One NAND with its inputs joined makes NOT.'], [{ t: 1, a: 1, b: 1 }, 'Two NANDs make AND.'], [{ t: 2, a: 0, b: 1 }, 'Three make OR.']])()] },
    { id: 'logic-levels', title: 'What counts as a 1', summary: 'Inputs read low below one threshold and high above another; in between is undefined', points: ['A logic input does not need exactly 0 V or 5 V. Anything low enough reads 0; anything high enough reads 1.', 'For 5 V CMOS chips, below about 1.5 V is 0 and above 3.5 V is 1. In between, the result is not guaranteed.', 'That margin is what makes digital robust: noise of a volt or so changes nothing.'], code: '5 V CMOS:\n0 if V < 1.5 V\n1 if V > 3.5 V', parts: ['gate'], lab: levelsLab, steps: tour(levelsLab, [[{ v: 0 }, '0.3 V reads as 0.'], [{ v: 2 }, '2.5 V is in the forbidden zone.'], [{ v: 4 }, '4.9 V reads as 1.']]) },
    { id: 'latch', title: 'A latch that remembers', summary: 'Two gates feeding each other hold one bit of memory', points: ['Cross-connect two NAND gates, each one’s output feeding the other’s input, and they settle into one of two stable states.', 'A brief press on Set flips it to 1; a press on Reset flips it to 0. When both are released, it holds whatever it was last told.', 'That is one bit of memory. Registers and static RAM are made of millions of these.'], parts: ['gate', 'button'], lab: latchLab, steps: tour(latchLab, [[{ s: 0 }, 'Set: Q = 1.'], [{ s: 1 }, 'Released: Q stays 1.'], [{ s: 2 }, 'Reset: Q = 0.'], [{ s: 3 }, 'Released: still 0.']]) },
    { id: 'counter', title: 'Binary counter', summary: 'Each clock pulse adds one, shown in binary on the LEDs', points: ['A counter chip is a chain of flip-flops. Each clock pulse toggles the first; whenever one goes from 1 to 0 it toggles the next.', 'The outputs show the count in binary: each LED is a bit worth 1, 2, 4, 8 and so on.', 'Feed it the 555 flasher and the LEDs count up on their own.'], code: '5 = 4 + 1 = 101\n6 = 4 + 2 = 110', parts: ['gate', 'led'], lab: counterLab, steps: tour(counterLab, [[{ n: 0 }, 'Zero pulses: 000.'], [{ n: 1 }, 'One: 001.'], [{ n: 2 }, 'Two: 010. The first bit rolled over and carried.'], [{ n: 5 }, 'Five: 101.'], [{ n: 7 }, 'Seven: 111. The next pulse returns to 000.']]) },
    { id: 'display', title: '7-segment display', summary: 'Seven LED bars draw any digit', points: ['A 7-segment display is seven bar-shaped LEDs, labelled a to g, arranged as a figure 8.', 'Lighting different combinations draws the digits 0 to 9, and a few letters.', 'A decoder chip takes a 4-bit binary number, like the counter’s output, and lights the right segments. Each segment still needs its own resistor.'], code: '1 = b c\n7 = a b c\n8 = a b c d e f g', parts: ['seg7', 'led'], lab: segLab, steps: tour(segLab, [[{ d: 1 }, '1 uses just two segments, b and c.'], [{ d: 3 }, '3 uses five.'], [{ d: 8 }, '8 lights all seven.']]) },
  ],
};
