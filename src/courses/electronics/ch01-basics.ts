import { grid, meter, step } from '../../engine/build';
import type { Cell, Chapter } from '../../engine/types';
import type { Tone } from '../../theme';
import { branches, fmtA, LAMP, loop, METER, R, SW } from './ckt';

const amps = (rows: [string, number, string, Tone?][], max: number, title?: string) => meter(rows.map(([label, value, display, tone]) => ({ label, value, display, tone: tone ?? 'active' })), { max, title });

export const basics: Chapter = {
  id: 'basics',
  title: 'Basics',
  blurb: 'What current is, what pushes it, what resists it, and the tools you use to build and measure circuits.',
  lessons: [
    {
      id: 'closed-loop',
      title: 'Open and closed circuits',
      summary: 'Current only flows when there is an unbroken loop back to the battery',
      points: [
        'A battery pushes electric charge out of its + terminal and pulls it back in at the − terminal. Charge can only move if there is a complete path between the two.',
        'That complete path is a closed circuit. Break it anywhere, with a switch, a loose wire or a blown bulb, and the whole loop stops at once: an open circuit.',
        'A switch is simply a deliberate gap you can close and open. The copper dots in these diagrams show current moving; they only appear where current really flows.',
      ],
      steps: () => [
        step('A battery, a switch and a lamp, joined in a loop. The switch is open, so there is a gap.', loop({ bat: '3 V', top: [SW(false, { label: 'switch' })], right: [LAMP(0, { label: 'lamp' })] })),
        step('Close the switch. The loop is complete, so current flows from + all the way round to −, and the lamp lights.', loop({ bat: '3 V', top: [SW(true, { label: 'switch', tone: 'active' })], right: [LAMP(1, { label: 'lamp' })], mA: 200 })),
        step('Current is the same everywhere in a single loop. It does not get "used up" by the lamp; the lamp turns its energy into light and heat.', loop({ bat: '3 V', top: [SW(true, { label: 'switch' })], right: [LAMP(1, { label: 'lamp', tone: 'active' })], mA: 200 })),
        step('Open the switch again and the lamp goes out instantly. It does not matter where the break is: one gap stops the whole loop.', loop({ bat: '3 V', top: [SW(false, { label: 'switch', tone: 'swap' })], right: [LAMP(0, { label: 'lamp' })] })),
      ],
    },
    {
      id: 'conductors',
      title: 'Conductors and insulators',
      summary: 'Metals let charge move easily; plastic, rubber and air barely let it move at all',
      points: [
        'In metals some electrons are loosely held and drift freely, so current flows easily. These materials are conductors: copper, aluminium, steel.',
        'In insulators like plastic, glass, rubber and dry air, electrons are held tightly and almost no current flows. That is why wires are copper wrapped in plastic.',
        'Some materials sit in between, like graphite (pencil lead) or salty water. They conduct, but poorly, so less current flows and the lamp glows dimly.',
      ],
      steps: () => {
        const test = (name: string, glow: number, mA: number, tone: Tone, note: string) => step(note, loop({ bat: '3 V', top: [R(name, { tone })], right: [LAMP(glow, { label: 'lamp' })], mA }), { material: name, current: mA ? fmtA(mA) : '0' });
        return [
          test('copper', 1, 200, 'done', 'Bridge the gap with a piece of copper wire. The lamp lights fully: copper is an excellent conductor.'),
          test('steel', 1, 190, 'done', 'A steel paperclip works almost as well. Most metals are good conductors.'),
          test('pencil', 0.35, 40, 'compare', 'Pencil graphite conducts, but poorly. Less current gets through and the lamp glows dimly.'),
          test('plastic', 0, 0, 'swap', 'A plastic ruler: nothing. Plastic is an insulator, so the circuit acts as if it were open.'),
          test('air', 0, 0, 'swap', 'An air gap is an insulator too. That is all an open switch is: a short gap of air.'),
        ];
      },
    },
    {
      id: 'ohms-law',
      title: 'Volts, amps and ohms',
      summary: 'Voltage pushes, resistance holds back, and current is the result: I = V ÷ R',
      points: [
        'Voltage (volts, V) is the push: how hard the battery drives charge round the loop. Current (amps, A) is how much charge flows past a point each second. Resistance (ohms, Ω) is how much the circuit opposes that flow.',
        'They are linked by Ohm’s law: current = voltage ÷ resistance. Double the voltage and the current doubles. Double the resistance and the current halves.',
        'Think of water in a pipe: voltage is the pressure, current is the flow rate, and resistance is how narrow the pipe is.',
      ],
      code: 'I = V ÷ R\nV = I × R\nR = V ÷ I\n\n9 V ÷ 450 Ω = 0.02 A = 20 mA',
      steps: () => {
        const view = (v: number, r: number, note: string) => {
          const i = (v / r) * 1000;
          return step(note, [loop({ bat: `${v} V`, top: [R(`${r} Ω`, { tone: 'active' })], right: [METER('A', fmtA(i))], mA: i }), amps([['current', i, fmtA(i)]], 60)], { V: `${v} V`, R: `${r} Ω`, I: fmtA(i) });
        };
        return [
          view(9, 450, 'A 9 V battery pushes current through a 450 Ω resistor. The meter reads 9 ÷ 450 = 0.02 A, which is 20 mA.'),
          view(9, 225, 'Halve the resistance to 225 Ω. Nothing else changes, and the current doubles to 40 mA.'),
          view(9, 900, 'Double the resistance to 900 Ω instead. The current halves to 10 mA.'),
          view(4.5, 450, 'Back to 450 Ω, but with half the voltage, 4.5 V. Less push, so the current halves to 10 mA.'),
          view(18, 450, 'Double the voltage to 18 V and the current doubles to 40 mA. Voltage and current rise and fall together.'),
        ];
      },
    },
    {
      id: 'circuit-types',
      title: 'Series and parallel circuits',
      summary: 'One path for everything, or separate paths that each get the full voltage',
      points: [
        'In a series circuit the parts sit one after another in a single loop. The same current passes through each, and the battery’s voltage is shared between them.',
        'In a parallel circuit each part has its own branch straight across the battery. Each gets the full voltage, and the currents of the branches add up.',
        'Series is simple but fragile: one broken part stops everything. Parallel is how houses are wired, so every appliance gets full voltage and works independently.',
      ],
      steps: () => [
        step('Series: two lamps in one loop. They share the 6 V, 3 V each, so both glow dimly.', loop({ bat: '6 V', top: [LAMP(0.45, { label: '3 V' })], right: [LAMP(0.45, { label: '3 V' })], mA: 150 }), { each: '3 V' }),
        step('Remove one lamp and the loop is broken. The other goes out too.', loop({ bat: '6 V', top: [LAMP(0, { label: 'removed', tone: 'swap' })], right: [LAMP(0, { label: '0 V' })] })),
        step('Parallel: each lamp has its own branch across the battery. Each gets the full 6 V and glows brightly.', branches({ bat: '6 V', cols: [[LAMP(1, { label: '6 V' })], [LAMP(1, { label: '6 V' })]], mA: [300, 300] }), { each: '6 V' }),
        step('The battery now supplies both branch currents at once: 300 mA + 300 mA = 600 mA. Bright, but it drains faster.', branches({ bat: '6 V', cols: [[LAMP(1, { label: '300 mA', tone: 'active' })], [LAMP(1, { label: '300 mA', tone: 'active' })]], mA: [300, 300] }), { total: '600 mA' }),
        step('Break one branch and the other keeps shining, because it still has its own complete loop.', branches({ bat: '6 V', cols: [[LAMP(0, { label: 'removed', tone: 'swap' })], [LAMP(1, { label: '6 V' })]], mA: [0, 300] })),
      ],
    },
    {
      id: 'cells',
      models: ['battery9v', 'aa'],
      title: 'Batteries in series and parallel',
      summary: 'Stack cells for more voltage; put them side by side for more capacity',
      points: [
        'A single AA cell gives about 1.5 V. Connect cells in series, + to −, and their voltages add: two give 3 V, four give 6 V.',
        'Connect identical cells in parallel, + to + and − to −, and the voltage stays at 1.5 V, but they share the current, so they last longer and can supply more.',
        'Never put cells of different voltages in parallel: current will rush from the stronger to the weaker one and heat them both.',
      ],
      code: 'Series:   V = V₁ + V₂ + …   (capacity unchanged)\nParallel: V = V₁            (capacity adds up)',
      steps: () => [
        step('One 1.5 V cell drives a lamp. It glows, but dimly.', loop({ bat: '1.5 V', right: [LAMP(0.35)], mA: 100 }), { voltage: '1.5 V' }),
        step('Add a second cell in series, + of one to − of the next. Their voltages add to 3 V and the lamp is brighter.', loop({ bat: '1.5 V', bottom: [{ kind: 'battery', label: '1.5 V', side: 1, tone: 'active' }], right: [LAMP(0.8)], mA: 200 }), { voltage: '3 V' }),
        step('Put the two cells in parallel instead. The voltage is still 1.5 V, so the lamp is as dim as with one cell.', branches({ bat: '1.5 V', cols: [[{ kind: 'battery', label: '1.5 V', tone: 'active' }], [LAMP(0.35)]], mA: [0, 100] }), { voltage: '1.5 V' }),
        step('But each cell now supplies only half the current, so together they last about twice as long.', amps([['one cell', 1, '≈ 5 h', 'compare'], ['two parallel', 2, '≈ 10 h', 'done']], 2, 'How long the lamp stays lit')),
      ],
    },
    {
      id: 'ac-dc',
      title: 'AC and DC',
      summary: 'Batteries push one way; mains power swings back and forth many times a second',
      points: [
        'Direct current (DC) flows in one direction, from + to −. Batteries, phone chargers and most electronics run on DC.',
        'Alternating current (AC) reverses direction many times per second: 50 times in India and Europe, 60 in the Americas. It is what comes out of the wall socket.',
        'AC is used for the grid because transformers can easily step it up to high voltage for long-distance transmission and back down for homes. Your electronics convert it to DC, which you will see with the bridge rectifier.',
      ],
      steps: () => [
        step('DC: a battery pushes current one way round the loop, steadily.', loop({ bat: '9 V', right: [LAMP(0.9)], mA: 150 }), { type: 'DC' }),
        step('AC: the source pushes current clockwise for a moment…', loop({ bat: { kind: 'ac', label: '50 Hz', side: 1, tone: 'active' }, right: [LAMP(0.9)], mA: 150 }), { type: 'AC', direction: '→' }),
        step('…then reverses and pushes it the other way. This happens 50 times a second.', loop({ bat: { kind: 'ac', label: '50 Hz', side: 1, tone: 'active' }, right: [LAMP(0.9)], mA: 150, reverse: true }), { type: 'AC', direction: '←' }),
        step('A lamp does not care which way current flows, so it lights either way. The flicker is too fast to see.', loop({ bat: { kind: 'ac', label: '50 Hz', side: 1 }, right: [LAMP(1, { tone: 'done' })], mA: 150 })),
      ],
    },
    {
      id: 'breadboard',
      models: ['breadboard'],
      title: 'Using a breadboard',
      summary: 'Push parts into hidden metal strips to build circuits without soldering',
      points: [
        'A breadboard is a plastic board full of holes. Under the holes are metal strips that connect them in groups, so pushing two leads into the same group joins them.',
        'In the middle area, each short column of five holes is one connected group. The long rails along the edges run the full length and are used for + and 0 V.',
        'The gap down the middle separates the two halves, so a chip can straddle it with each leg in its own group.',
      ],
      steps: () => {
        const names = ['+', '−', 'a', 'b', 'c', '', 'f', 'g', 'h'];
        const board = (hl: (r: number, c: number) => Tone | undefined, marks: Record<string, string> = {}) =>
          grid(
            names.map((_, r): Cell[] =>
              Array.from({ length: 8 }, (_, c): Cell => (r === 5 ? { v: '', tone: 'muted' } : { v: marks[`${r},${c}`] ?? '·', tone: hl(r, c) })),
            ),
            { square: true, rowHead: names, title: 'Holes seen from above' },
          );
        return [
          step('A small piece of breadboard: two power rails on top, the main area below, and a gap across the middle.', board(() => undefined)),
          step('The + rail is one long strip: every hole along it is connected.', board((r) => (r === 0 ? 'active' : undefined))),
          step('In the main area the strips run the other way. This column of holes, a to c, is one connected group.', board((r, c) => (c === 2 && r >= 2 && r <= 4 ? 'active' : undefined))),
          step('Below the gap, f to h in the same column is a separate group. The gap keeps them apart.', board((r, c) => (c === 2 && r >= 2 && r <= 4 ? 'active' : c === 2 && r >= 6 ? 'compare' : undefined))),
          step('A resistor with legs in columns 1 and 4, and a wire from the + rail into column 1. The resistor is now connected to +, with no soldering.', board((r, c) => (r === 0 && c === 1 ? 'active' : c === 1 && r >= 2 && r <= 4 ? 'active' : r === 3 && c === 4 ? 'done' : undefined), { '0,1': '+', '2,1': '|', '3,1': 'R', '3,4': 'R' })),
        ];
      },
    },
    {
      id: 'multimeter',
      title: 'Using a multimeter',
      summary: 'Voltage across a part, current through the loop, resistance with the power off',
      points: [
        'To measure voltage, touch the probes to both sides of a part, in parallel with it. The meter barely draws any current, so it does not disturb the circuit.',
        'To measure current, the meter must become part of the loop: break the circuit and let the current flow through the meter, in series.',
        'To measure resistance, take the part out of the circuit or switch the power off. The meter sends its own small current and works out R = V ÷ I.',
      ],
      steps: () => [
        step('A 9 V battery and two resistors in one loop. Let’s measure it three ways.', loop({ bat: '9 V', top: [R('300 Ω')], right: [R('150 Ω')], mA: 20 })),
        step('Voltage: put the meter across the 300 Ω resistor, probes on each side. It reads 6 V.', loop({ bat: '9 V', top: [R('300 Ω', { tone: 'compare' })], right: [R('150 Ω')], mA: 20, extra: [{ kind: 'meter', id: 'mv', a: [3.6, 2.4], b: [6.4, 2.4], mode: 'V', reading: '6 V', tone: 'compare', side: -1 }], extraWires: [{ pts: [[4.25, 1], [4.25, 1.8], [3.6, 2.4]] }, { pts: [[6.4, 2.4], [5.75, 1.8], [5.75, 1]] }] }), { mode: 'volts' }),
        step('Current: open the loop and let the current pass through the meter. It reads 20 mA, the same anywhere in this loop.', loop({ bat: '9 V', top: [R('300 Ω'), METER('A', '20 mA')], right: [R('150 Ω')], mA: 20 }), { mode: 'amps' }),
        step('Resistance: disconnect the battery and measure the resistor alone. The meter supplies its own tiny current and reads 300 Ω.', loop({ bat: { kind: 'resistor', label: 'removed', tone: 'muted', side: -1 }, top: [R('300 Ω', { tone: 'compare' })], right: [METER('Ω', '300 Ω')] }), { mode: 'ohms' }),
        step('Never measure current straight across a battery. The meter has almost no resistance, so a huge current flows and blows its fuse.', amps([['across a part', 1, 'volts ✓', 'done'], ['in the loop', 1, 'amps ✓', 'done'], ['across battery on A', 1, 'blown fuse ✗', 'swap']], 1)),
      ],
    },
    {
      id: 'kirchhoff',
      title: 'Kirchhoff’s two rules',
      summary: 'Current in equals current out; voltages round a loop add up to zero',
      points: [
        'Current law: at any junction, the current flowing in equals the current flowing out. Charge does not pile up or vanish.',
        'Voltage law: going all the way round any loop, the voltage rises (batteries) equal the voltage drops (parts). In a 9 V loop with two resistors, their two voltage drops add up to exactly 9 V.',
        'These two rules, plus Ohm’s law, are enough to work out any circuit, however tangled.',
      ],
      code: 'At a junction:  I_in = I₁ + I₂ + …\nAround a loop:  V_battery = V₁ + V₂ + …',
      steps: () => [
        step('Current law: 30 mA arrives at the junction and splits into two branches.', branches({ bat: '6 V', cols: [[R('300 Ω', { label: '20 mA', tone: 'active' })], [R('600 Ω', { label: '10 mA', tone: 'active' })]], mA: [20, 10] }), { in: '30 mA' }),
        step('The branches carry 20 mA and 10 mA. Together, 30 mA: exactly what went in. They join again at the bottom and 30 mA returns to the battery.', [branches({ bat: '6 V', cols: [[R('300 Ω', { label: '20 mA' })], [R('600 Ω', { label: '10 mA' })]], mA: [20, 10] }), amps([['in', 30, '30 mA', 'compare'], ['branch 1', 20, '20 mA'], ['branch 2', 10, '10 mA']], 30)]),
        step('Voltage law: a 9 V battery and two resistors in series.', loop({ bat: '9 V', top: [R('200 Ω')], right: [R('400 Ω')], mA: 15 })),
        step('The current is 9 ÷ 600 = 15 mA. The 200 Ω drops 3 V and the 400 Ω drops 6 V.', loop({ bat: '9 V', top: [R('200 Ω', { label: '3 V', tone: 'compare' })], right: [R('400 Ω', { label: '6 V', tone: 'compare' })], mA: 15 }), { current: '15 mA' }),
        step('3 V + 6 V = 9 V. All of the battery’s push is used up going round the loop, no more and no less.', amps([['battery', 9, '+9 V', 'active'], ['200 Ω', 3, '−3 V', 'compare'], ['400 Ω', 6, '−6 V', 'compare']], 9)),
      ],
    },
  ],
};


/* ---------------- hands-on circuits ---------------- */

import { BAT, ctl, lab, readout } from './ckt';

const extras: Record<string, Partial<Chapter['lessons'][number]>> = {
  'closed-loop': {
    parts: ['battery', 'switch', 'lamp'],
    lab: lab('Flip the switch, or switch the power off, and watch where current flows.', [ctl('sw', 'Switch', ['closed', 'open'], 'sw')], (v, power) => {
      const on = power && v.sw === 0;
      return {
        panel: loop({ bat: BAT(3), top: [SW(v.sw === 0, { id: 'sw', label: 'switch' })], right: [LAMP(on ? 1 : 0, { label: 'lamp' })], mA: on ? 200 : 0 }),
        readouts: [readout('loop', on ? 'closed' : 'open', on ? 'done' : 'swap'), readout('current', on ? '200 mA' : '0 mA')],
        note: !power ? 'No battery connected, so nothing can flow.' : on ? 'The loop is complete, so current flows and the lamp lights.' : 'The open switch leaves a gap, so the whole loop stops.',
      };
    }),
  },
  conductors: {
    parts: ['battery', 'lamp'],
    lab: lab('Tap the test material to swap it, and see how much current gets through.', [ctl('m', 'Material', ['copper', 'steel', 'pencil', 'salt water', 'plastic', 'air'], 'mat')], (v, power) => {
      const ma = [200, 190, 40, 25, 0, 0][v.m];
      const name = ['copper', 'steel', 'pencil', 'salt water', 'plastic', 'air'][v.m];
      const i = power ? ma : 0;
      return {
        panel: loop({ bat: BAT(3), top: [R(name, { id: 'mat', tone: ma > 100 ? 'done' : ma ? 'compare' : 'swap' })], right: [LAMP(i ? Math.min(1, i / 180) : 0)], mA: i }),
        readouts: [readout('current', fmtA(i)), readout('type', ma > 100 ? 'conductor' : ma ? 'poor conductor' : 'insulator', ma > 100 ? 'done' : ma ? 'compare' : 'swap')],
        note: ma > 100 ? `${name} conducts very well.` : ma ? `${name} conducts, but poorly, so the lamp is dim.` : `${name} is an insulator: no current flows.`,
      };
    }),
  },
  'ohms-law': {
    parts: ['battery', 'resistor', 'meter'],
    lab: lab('Change the battery and the resistor. The meter shows I = V ÷ R.', [ctl('v', 'Battery', ['3 V', '4.5 V', '9 V', '12 V'], 'bat', 2), ctl('r', 'Resistor', ['100 Ω', '220 Ω', '470 Ω', '1 kΩ'], 'r', 2)], (val, power) => {
      const V = [3, 4.5, 9, 12][val.v];
      const Rv = [100, 220, 470, 1000][val.r];
      const i = power ? (V / Rv) * 1000 : 0;
      return {
        panel: loop({ bat: BAT(V), top: [R(['100 Ω', '220 Ω', '470 Ω', '1 kΩ'][val.r], { id: 'r', tone: 'active' })], right: [METER('A', fmtA(i))], mA: i }),
        readouts: [readout('V', `${V} V`), readout('R', `${Rv} Ω`), readout('I', fmtA(i), 'compare')],
        note: power ? `${V} V ÷ ${Rv} Ω = ${fmtA(i)}.` : 'Power is off, so the current is zero.',
      };
    }),
  },
  'circuit-types': {
    parts: ['battery', 'lamp'],
    lab: lab('Switch between series and parallel, and take one lamp out.', [ctl('mode', 'Wiring', ['series', 'parallel']), ctl('l2', 'Lamp 2', ['in', 'removed'], 'l2')], (v, power) => {
      const two = v.l2 === 0;
      if (v.mode === 0) {
        const on = power && two;
        return {
          panel: loop({ bat: BAT(6), top: [LAMP(on ? 0.45 : 0, { label: 'lamp 1' })], right: [LAMP(on ? 0.45 : 0, { id: 'l2', label: two ? 'lamp 2' : 'removed', tone: two ? undefined : 'swap' })], mA: on ? 150 : 0 }),
          readouts: [readout('each lamp', on ? '3 V' : '0 V'), readout('current', on ? '150 mA' : '0 mA')],
          note: on ? 'In series the lamps share the 6 V, so each is dim.' : power ? 'One lamp is out, so the single loop is broken and both go dark.' : 'Power is off.',
        };
      }
      const i2 = power && two ? 300 : 0;
      const i1 = power ? 300 : 0;
      return {
        panel: branches({ bat: BAT(6), cols: [[LAMP(i1 ? 1 : 0, { label: 'lamp 1' })], [LAMP(i2 ? 1 : 0, { id: 'l2', label: two ? 'lamp 2' : 'removed', tone: two ? undefined : 'swap' })]], mA: [i1, i2] }),
        readouts: [readout('each lamp', power ? '6 V' : '0 V'), readout('total', fmtA(i1 + i2))],
        note: power ? (two ? 'In parallel each lamp gets the full 6 V and shines brightly.' : 'Lamp 1 still has its own loop, so it keeps shining.') : 'Power is off.',
      };
    }),
  },
  cells: {
    parts: ['battery', 'lamp'],
    lab: lab('Try one cell, two in series and two in parallel.', [ctl('c', 'Cells', ['one', 'two in series', 'two in parallel'])], (v, power) => {
      const volts = v.c === 1 ? 3 : 1.5;
      const i = power ? (v.c === 1 ? 200 : 100) : 0;
      const panel =
        v.c === 1
          ? loop({ bat: '1.5 V', bottom: [{ kind: 'battery', label: '1.5 V', side: 1 }], right: [LAMP(i ? 0.8 : 0)], mA: i })
          : v.c === 2
            ? branches({ bat: '1.5 V', cols: [[{ kind: 'battery', label: '1.5 V' }], [LAMP(i ? 0.35 : 0)]], mA: [0, i] })
            : loop({ bat: '1.5 V', right: [LAMP(i ? 0.35 : 0)], mA: i });
      return {
        panel,
        readouts: [readout('voltage', power ? `${volts} V` : '0 V'), readout('runs for', v.c === 2 ? '≈ 10 h' : v.c === 1 ? '≈ 5 h' : '≈ 5 h')],
        note: v.c === 1 ? 'In series the voltages add, so the lamp is brighter.' : v.c === 2 ? 'In parallel the voltage stays 1.5 V, but the cells share the work and last longer.' : 'A single 1.5 V cell gives a dim glow.',
      };
    }),
  },
  'ac-dc': {
    parts: ['battery', 'ac', 'lamp'],
    lab: lab('Pick DC or AC, and step through the two halves of an AC cycle.', [ctl('s', 'Source', ['DC battery', 'AC supply'], 'bat'), ctl('ph', 'AC half', ['first half', 'second half'])], (v, power) => {
      const ac = v.s === 1;
      const i = power ? 150 : 0;
      return {
        panel: loop({ bat: ac ? { kind: 'ac', id: 'bat', label: '50 Hz', side: 1 } : BAT(9), right: [LAMP(i ? 0.9 : 0)], mA: i, reverse: ac && v.ph === 1 }),
        readouts: [readout('type', ac ? 'AC' : 'DC'), readout('direction', !power ? '–' : ac && v.ph === 1 ? 'anticlockwise' : 'clockwise')],
        note: ac ? 'AC reverses direction every half cycle, 50 times a second. The lamp glows either way.' : 'DC always flows the same way, from + round to −.',
      };
    }),
  },
  breadboard: { parts: ['resistor'] },
  multimeter: {
    parts: ['meter', 'battery', 'resistor'],
    lab: lab('Choose how to connect the meter.', [ctl('m', 'Meter on', ['volts, across', 'amps, in the loop', 'ohms, power off'])], (v, power) => {
      const i = power && v.m !== 2 ? 20 : 0;
      if (v.m === 0)
        return {
          panel: loop({ bat: BAT(9), top: [R('300 Ω', { tone: 'compare' })], right: [R('150 Ω')], mA: i, extra: [{ kind: 'meter', id: 'mv', a: [3.6, 2.4], b: [6.4, 2.4], mode: 'V', reading: power ? '6 V' : '0 V', tone: 'compare', side: -1 }], extraWires: [{ pts: [[4.25, 1], [4.25, 1.8], [3.6, 2.4]] }, { pts: [[6.4, 2.4], [5.75, 1.8], [5.75, 1]] }] }),
          readouts: [readout('reading', power ? '6 V' : '0 V', 'compare')],
          note: 'Across the 300 Ω resistor the meter reads its voltage drop.',
        };
      if (v.m === 1) return { panel: loop({ bat: BAT(9), top: [R('300 Ω'), METER('A', fmtA(i))], right: [R('150 Ω')], mA: i }), readouts: [readout('reading', fmtA(i), 'compare')], note: 'In the loop, the meter counts the current flowing through it.' };
      return { panel: loop({ bat: { kind: 'resistor', label: 'removed', tone: 'muted', side: -1 }, top: [R('300 Ω', { tone: 'compare' })], right: [METER('Ω', '300 Ω')] }), readouts: [readout('reading', '300 Ω', 'compare')], note: 'With the battery out, the meter measures the resistor’s value directly.' };
    }),
  },
  kirchhoff: {
    parts: ['battery', 'resistor'],
    lab: lab('Change the second branch and watch the currents still add up.', [ctl('r2', 'Branch 2', ['300 Ω', '600 Ω', '1.2 kΩ'], 'b2', 1)], (v, power) => {
      const r2 = [300, 600, 1200][v.r2];
      const i1 = power ? 20 : 0;
      const i2 = power ? (6 / r2) * 1000 : 0;
      return {
        panel: branches({ bat: BAT(6), cols: [[R('300 Ω', { label: fmtA(i1) })], [R(['300 Ω', '600 Ω', '1.2 kΩ'][v.r2], { id: 'b2', label: fmtA(i2), tone: 'active' })]], mA: [i1, i2] }),
        readouts: [readout('branch 1', fmtA(i1)), readout('branch 2', fmtA(i2)), readout('total in', fmtA(i1 + i2), 'compare')],
        note: `${fmtA(i1)} + ${fmtA(i2)} = ${fmtA(i1 + i2)}: what flows into the junction flows out.`,
      };
    }),
  },
};
basics.lessons.forEach((l) => Object.assign(l, extras[l.id] ?? {}));
