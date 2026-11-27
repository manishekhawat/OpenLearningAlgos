import { grid, meter, step } from '../../engine/build';
import type { Cell, Chapter } from '../../engine/types';
import type { Tone } from '../../theme';
import { BAT, branches, BTN, ctl, fmtA, fmtR, fmtV, lab, ledLoop, loop, METER, R, readout, tour } from './ckt';

const RS = [100, 220, 330, 470, 1000, 2200];
const rName = (r: number) => fmtR(r).replace('.00', '');

const resistorLab = lab('Change the resistor and see how it limits the current through the LED.', [ctl('r', 'Resistor', RS.map(rName), 'r', 2)], (v, power) => {
  const r = RS[v.r];
  const { panel, i } = ledLoop(9, r, 'red', { power });
  return { panel, readouts: [readout('R', rName(r)), readout('current', fmtA(i), 'compare'), readout('heat', `${((i / 1000) ** 2 * r * 1000).toFixed(0)} mW`)], note: power ? `With ${rName(r)}, ${fmtA(i)} flows. Bigger resistance, less current, dimmer LED.` : 'Power is off.' };
});

const BANDS = ['black', 'brown', 'red', 'orange', 'yellow', 'green', 'blue', 'violet', 'grey', 'white'];
const codeLab = lab('Pick a resistor and decode its colour bands.', [ctl('r', 'Resistor', ['1 kΩ', '470 Ω', '10 kΩ', '220 Ω', '4.7 kΩ'], 'r')], (v) => {
  const vals = [1000, 470, 10000, 220, 4700][v.r];
  const digits = String(vals).replace(/0+$/, '').padEnd(2, '0').slice(0, 2);
  const mult = Math.round(Math.log10(vals / Number(digits)));
  const bands = [BANDS[+digits[0]], BANDS[+digits[1]], BANDS[mult], 'gold'];
  return {
    panel: loop({ bat: BAT(5), top: [R(rName(vals), { id: 'r', tone: 'active' })], right: [METER('Ω', rName(vals))] }),
    readouts: [readout('band 1', bands[0]), readout('band 2', bands[1]), readout('multiplier', bands[2]), readout('tolerance', 'gold ±5%')],
    note: `${bands[0]} = ${digits[0]}, ${bands[1]} = ${digits[1]}, ${bands[2]} = ×${10 ** mult}. So ${digits} × ${10 ** mult} = ${rName(vals)}.`,
  };
});

const seriesLab = lab('Add resistors in series and watch the total climb.', [ctl('n', 'Resistors', ['one', 'two', 'three'], undefined, 1)], (v, power) => {
  const n = v.n + 1;
  const rs = [100, 220, 330].slice(0, n);
  const total = rs.reduce((a, b) => a + b, 0);
  const i = power ? (9 / total) * 1000 : 0;
  return {
    panel: loop({ bat: BAT(9), top: rs.map((r, k) => R(`${r} Ω`, { id: 'r' + k, label: `${r} Ω`, tone: 'active' })), right: [METER('A', fmtA(i))], mA: i }),
    readouts: [readout('total', `${total} Ω`, 'compare'), readout('current', fmtA(i))],
    note: `${rs.join(' + ')} = ${total} Ω. In series, resistances simply add.`,
  };
});

const parallelLab = lab('Add branches in parallel and watch the total resistance fall.', [ctl('n', 'Branches', ['one', 'two', 'three'], undefined, 1)], (v, power) => {
  const n = v.n + 1;
  const rs = [300, 300, 600].slice(0, n);
  const total = 1 / rs.reduce((a, r) => a + 1 / r, 0);
  const is = rs.map((r) => (power ? (6 / r) * 1000 : 0));
  return {
    panel: branches({ bat: BAT(6), cols: rs.map((r, k) => [R(`${r} Ω`, { id: 'b' + k, label: fmtA(is[k]), tone: 'active' })]), mA: is }),
    readouts: [readout('total', fmtR(total), 'compare'), readout('battery gives', fmtA(is.reduce((a, b) => a + b, 0)))],
    note: n === 1 ? 'One 300 Ω path.' : `Each extra path lets more current through, so the total drops to ${fmtR(total)}, less than the smallest branch.`,
  };
});

const E12 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82];
const e12Lab = lab('You calculated an exact value. Pick the nearest standard one you can buy.', [ctl('t', 'Calculated', ['150 Ω', '300 Ω', '360 Ω', '1.6 kΩ', '5 kΩ'])], (v) => {
  const want = [150, 300, 360, 1600, 5000][v.t];
  const dec = 10 ** Math.floor(Math.log10(want) - 1);
  const cands = [...E12.map((x) => x * dec), 100 * dec];
  const best = cands.reduce((a, b) => (Math.abs(b - want) < Math.abs(a - want) ? b : a));
  const up = cands.find((x) => x >= want)!;
  return {
    panel: loop({ bat: BAT(5), top: [R(rName(up), { tone: 'found' })], right: [METER('Ω', rName(up))] }),
    readouts: [readout('wanted', rName(want)), readout('nearest', rName(best)), readout('safe pick', rName(up), 'found')],
    note: `${rName(want)} is not made. The E12 series gives ${rName(best)} as the nearest; for limiting current, round up to ${rName(up)} to stay safe.`,
  };
});

const dividerLab = lab('Change the bottom resistor and watch the output voltage at the middle.', [ctl('r2', 'Bottom resistor', ['1 kΩ', '2 kΩ', '3 kΩ', '10 kΩ'], 'r2', 0)], (v, power) => {
  const r1 = 1000;
  const r2 = [1000, 2000, 3000, 10000][v.r2];
  const vout = power ? (9 * r2) / (r1 + r2) : 0;
  const i = power ? (9 / (r1 + r2)) * 1000 : 0;
  return {
    panel: loop({ bat: BAT(9), right: [R('1 kΩ', { id: 'r1' }), R(rName(r2), { id: 'r2', tone: 'active' })], mA: i, extra: [{ kind: 'node', id: 'tap', at: [9, 3], tone: 'compare' }, { kind: 'text', id: 'vo', at: [6.6, 3.1], text: `Vout ${fmtV(vout)}`, tone: 'compare' }] }),
    readouts: [readout('Vout', fmtV(vout), 'compare'), readout('ratio', `${r2 / 1000} / ${(r1 + r2) / 1000}`)],
    note: `Vout = 9 × ${rName(r2)} ÷ (1 kΩ + ${rName(r2)}) = ${fmtV(vout)}.`,
  };
});

const potLab = lab('Turn the knob. The potentiometer sets how much resistance the LED sees.', [ctl('k', 'Knob', ['0%', '25%', '50%', '75%', '100%'], 'pot', 2)], (v, power) => {
  const frac = v.k / 4;
  const r = 220 + frac * 9780;
  const { panel, i } = ledLoop(9, r, 'green', { power, rid: 'pot', rLabel: `${rName(Math.round(r / 10) * 10)}` });
  const pot = panel.parts.find((p) => p.id === 'pot');
  if (pot && 'a' in pot) pot.kind = 'pot';
  return { panel, readouts: [readout('knob', `${v.k * 25}%`), readout('current', fmtA(i), 'compare')], note: frac === 0 ? 'Knob at minimum: only the 220 Ω safety resistor limits the current. Bright.' : `More resistance, less current: the LED dims as you turn up.` };
});

const pullLab = lab('Press the button and watch what the chip’s input pin sees.', [ctl('b', 'Button', ['released', 'pressed'], 'btn'), ctl('pu', 'Pull-up resistor', ['fitted', 'missing'], 'pu')], (v, power) => {
  const pressed = v.b === 1;
  const fitted = v.pu === 0;
  const pin = !power ? '0 V' : pressed ? 'LOW, 0 V' : fitted ? 'HIGH, 5 V' : 'floating ?';
  const i = power && pressed && fitted ? 0.5 : 0;
  return {
    panel: loop({ bat: BAT(5), right: [R(fitted ? '10 kΩ' : 'missing', { id: 'pu', tone: fitted ? undefined : 'swap' }), BTN(pressed, { id: 'btn', label: 'button' })], mA: i, extra: [{ kind: 'node', id: 'pin', at: [9, 3], tone: 'compare' }, { kind: 'text', id: 't', at: [6.6, 3.1], text: `pin: ${pin}`, tone: pin.startsWith('float') ? 'swap' : 'compare' }] }),
    readouts: [readout('input pin', pin, pin.startsWith('float') ? 'swap' : 'compare'), readout('current', fmtA(i))],
    note: !fitted && !pressed ? 'With nothing holding it, the pin floats and picks up noise: it may read high or low at random.' : pressed ? 'The button connects the pin to 0 V, so it reads LOW. The resistor stops this being a short circuit.' : 'The pull-up resistor gently holds the pin at 5 V, so it reads HIGH.',
  };
});

const powerLab = lab('Raise the voltage across a small ¼ W resistor and watch the heat.', [ctl('v', 'Supply', ['5 V', '9 V', '12 V', '24 V'], 'bat')], (v, power) => {
  const V = [5, 9, 12, 24][v.v];
  const r = 330;
  const p = power ? ((V * V) / r) * 1000 : 0;
  const hot = p > 250;
  return {
    panel: loop({ bat: BAT(V), top: [R('330 Ω', { label: hot ? 'too hot' : '330 Ω', tone: hot ? 'swap' : p > 150 ? 'compare' : 'done' })], right: [METER('A', fmtA(power ? (V / r) * 1000 : 0))], mA: power ? (V / r) * 1000 : 0 }),
    readouts: [readout('power', `${p.toFixed(0)} mW`, hot ? 'swap' : 'compare'), readout('rating', '250 mW')],
    note: hot ? `${p.toFixed(0)} mW is more than the resistor can shed. It will scorch: use a bigger resistor or a higher wattage rating.` : `P = V² ÷ R = ${p.toFixed(0)} mW, within the ¼ W (250 mW) rating.`,
  };
});

const bridgeLab = lab('Adjust the unknown arm until the meter between the middles reads zero.', [ctl('x', 'Unknown arm', ['500 Ω', '1 kΩ', '1.5 kΩ', '2 kΩ'], 'x', 0)], (v, power) => {
  const x = [500, 1000, 1500, 2000][v.x];
  const va = power ? 6 * (1000 / 2000) : 0;
  const vb = power ? 6 * (x / (1000 + x)) : 0;
  const d = vb - va;
  const balanced = Math.abs(d) < 0.01;
  return {
    panel: branches({
      bat: BAT(6),
      cols: [
        [R('1 kΩ'), R('1 kΩ')],
        [R('1 kΩ'), R(rName(x), { id: 'x', tone: balanced ? 'found' : 'active' })],
      ],
      mA: [power ? 3 : 0, power ? (6 / (1000 + x)) * 1000 : 0],
      extra: [{ kind: 'meter', id: 'g', a: [4.6, 3], b: [7.8, 3], mode: 'V', reading: `${d >= 0 ? '+' : ''}${d.toFixed(2)} V`, tone: balanced ? 'found' : 'compare', side: 1 }],
      extraWires: [{ pts: [[3.6, 3], [4.6, 3]] }, { pts: [[7.8, 3], [8.8, 3]] }],
    }),
    readouts: [readout('meter', `${d.toFixed(2)} V`, balanced ? 'found' : 'compare'), readout('state', balanced ? 'balanced' : 'unbalanced')],
    note: balanced ? 'Balanced: both middles sit at 3 V, so the unknown equals the known 1 kΩ.' : 'The two middles are at different voltages, so the meter reads a difference.',
  };
});

const colourTable = (hl: number[]) =>
  grid(
    BANDS.map((c, i): Cell[] => [{ v: c, tone: hl.includes(i) ? ('active' as Tone) : undefined }, { v: i, tone: hl.includes(i) ? ('active' as Tone) : undefined }, { v: `×${i < 7 ? 10 ** i : '…'}` }]),
    { colHead: ['colour', 'digit', 'multiplier'], title: 'Colour code' },
  );

export const resistors: Chapter = {
  id: 'resistors',
  title: 'Resistors',
  blurb: 'The most common part of all: how resistors limit current, divide voltage and turn energy into heat.',
  lessons: [
    {
      id: 'resistor',
      title: 'How a resistor works',
      summary: 'It slows the flow of current by a fixed amount, turning the extra energy into heat',
      points: ['A resistor is a part made to oppose current by a precise amount, measured in ohms (Ω).', 'Put one in series with an LED and it limits the current to a safe level. More ohms means less current.', 'The energy it takes from the circuit becomes heat. Small resistors can safely shed about a quarter of a watt.'],
      code: 'I = V ÷ R\n(9 V − 2 V) ÷ 330 Ω ≈ 21 mA',
      parts: ['resistor', 'led', 'battery'],
      lab: resistorLab,
      steps: tour(resistorLab, [[{ r: 2 }, 'A 9 V battery, a 330 Ω resistor and a red LED. About 21 mA flows and the LED shines.'], [{ r: 4 }, 'Swap in 1 kΩ. The resistor holds back more current, about 7 mA, and the LED dims.'], [{ r: 5 }, 'At 2.2 kΩ only about 3 mA gets through. Still visible, but faint.'], [{ r: 0 }, 'At 100 Ω, 70 mA flows. Far too much for the LED; you will see what that does in the LED chapter.']]),
    },
    {
      id: 'colour-code',
      title: 'Read the colour code',
      summary: 'Two digits, a multiplier and a tolerance band give the value',
      points: ['Resistors are too small to print numbers on, so their value is written in coloured bands.', 'On a four-band resistor, the first two bands are digits, the third is how many zeros to add, and the fourth (usually gold) is the tolerance.', 'Brown black red gold is 1, 0, then two zeros: 1000 Ω, or 1 kΩ, within ±5%.'],
      code: 'value = (band1 band2) × 10^band3\nbrown black red = 10 × 100 = 1 kΩ',
      parts: ['resistor', 'meter'],
      lab: codeLab,
      steps: () => [step('Each colour stands for a digit from 0 to 9.', colourTable([])), ...tour(codeLab, [[{ r: 0 }, 'Brown, black, red, gold: 1, 0, and ×100. That is 1 kΩ.'], [{ r: 1 }, 'Yellow, violet, brown: 4, 7, ×10 = 470 Ω.'], [{ r: 2 }, 'Brown, black, orange: 1, 0, ×1000 = 10 kΩ.']])()],
    },
    {
      id: 'series',
      title: 'Resistors in series',
      summary: 'One after another, their resistances simply add up',
      points: ['Resistors in series form one path, so current has to pass through every one.', 'The total resistance is the sum: 100 Ω + 220 Ω = 320 Ω.', 'Adding more in series always lowers the current, and the battery voltage is shared between them in proportion to their size.'],
      code: 'R_total = R₁ + R₂ + R₃\n100 + 220 + 330 = 650 Ω',
      parts: ['resistor', 'meter'],
      lab: seriesLab,
      steps: tour(seriesLab, [[{ n: 0 }, 'One 100 Ω resistor: 90 mA flows.'], [{ n: 1 }, 'Add 220 Ω in series. The total is 320 Ω and the current drops to about 28 mA.'], [{ n: 2 }, 'Add 330 Ω more. 650 Ω in total, about 14 mA.']]),
    },
    {
      id: 'parallel',
      title: 'Resistors in parallel',
      summary: 'Side by side, they open more paths, so the total resistance drops',
      points: ['Resistors in parallel each give current another path, so more current flows overall.', 'The total is always less than the smallest resistor. Two equal resistors in parallel give exactly half.', 'Use the reciprocal rule: 1 ÷ R_total = 1 ÷ R₁ + 1 ÷ R₂ + …'],
      code: '1/R = 1/R₁ + 1/R₂\n300 Ω ∥ 300 Ω = 150 Ω',
      parts: ['resistor'],
      lab: parallelLab,
      steps: tour(parallelLab, [[{ n: 0 }, 'One 300 Ω path draws 20 mA from 6 V.'], [{ n: 1 }, 'A second 300 Ω in parallel adds another 20 mA. The total resistance halves to 150 Ω.'], [{ n: 2 }, 'A 600 Ω third branch adds 10 mA more, and the total drops to 120 Ω.']]),
    },
    {
      id: 'e12',
      title: 'Standard values (E12)',
      summary: 'Resistors come in a fixed series of values; pick the nearest',
      points: ['Shops do not sell every possible value. The E12 series has 12 values per decade: 10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82, then the same times 10, 100, and so on.', 'Each step is about 20% bigger than the last, which matches a ±10% tolerance so the ranges overlap.', 'When a calculation gives an odd number, choose the nearest standard value. For a current-limiting resistor, round up, never down.'],
      code: 'E12: 10 12 15 18 22 27 33 39 47 56 68 82\n× 1, 10, 100, 1k, 10k …',
      parts: ['resistor'],
      lab: e12Lab,
      steps: () => [step('The 12 values of one decade. Multiply by 10, 100 or 1000 for bigger ones.', meter(E12.map((x) => ({ label: String(x), value: x, display: `${x} Ω`, tone: 'visited' as Tone })), { max: 82 })), ...tour(e12Lab, [[{ t: 1 }, 'You need 300 Ω. The nearest is 330 Ω; it is also the safe choice.'], [{ t: 3 }, '1.6 kΩ is not made. 1.5 kΩ is closest, but 1.8 kΩ is the safe pick for limiting current.']])()],
    },
    {
      id: 'divider',
      title: 'Voltage divider',
      summary: 'Two resistors in series split a voltage in proportion to their sizes',
      points: ['Two resistors in series share the supply voltage. The point between them sits at a voltage set by their ratio.', 'Equal resistors give exactly half. A bigger bottom resistor raises the middle voltage; a bigger top resistor lowers it.', 'Dividers turn sensor resistance into a voltage, scale signals down, and set reference levels. They cannot power much, though: load the middle and the voltage sags.'],
      code: 'Vout = Vin × R₂ ÷ (R₁ + R₂)\n9 × 2k ÷ 3k = 6 V',
      parts: ['resistor', 'battery'],
      lab: dividerLab,
      steps: tour(dividerLab, [[{ r2: 0 }, 'Two 1 kΩ resistors split 9 V equally: the middle is at 4.5 V.'], [{ r2: 1 }, 'Make the bottom 2 kΩ. It now takes two thirds: 6 V.'], [{ r2: 3 }, 'With 10 kΩ at the bottom, the middle rises to 8.2 V.']]),
    },
    {
      id: 'pot',
      title: 'Variable resistor',
      summary: 'A knob that changes resistance smoothly: dimmers, volume, sensitivity',
      points: ['A potentiometer has a resistive track and a wiper that slides along it when you turn the knob.', 'Used with two legs, it is a variable resistor: turn it to change the current, for example to dim an LED.', 'Used with all three legs, it is an adjustable voltage divider, which is how volume knobs and sensitivity controls work.'],
      code: 'R = fraction × R_track\nI = (9 V − 2.2 V) ÷ (220 Ω + R)',
      parts: ['pot', 'led', 'resistor'],
      lab: potLab,
      steps: tour(potLab, [[{ k: 0 }, 'Knob all the way down: just the 220 Ω safety resistor, so the LED is bright.'], [{ k: 2 }, 'Halfway: about 5 kΩ more, and the LED dims.'], [{ k: 4 }, 'All the way up: 10 kΩ, a faint glow.']]),
    },
    {
      id: 'pullup',
      title: 'Pull-up and pull-down',
      summary: 'A resistor gives an input a definite value when nothing else is driving it',
      points: ['A chip’s input pin reads a voltage as high or low. Left unconnected, it floats and reads random values from electrical noise.', 'A pull-up resistor ties the pin weakly to +, so it reads high by default. A button to 0 V then pulls it firmly low when pressed.', 'The resistor, often 10 kΩ, is large enough that pressing the button causes only a tiny current instead of a short circuit.'],
      code: 'released: pin = 5 V (HIGH)\npressed: pin = 0 V (LOW)\nI = 5 V ÷ 10 kΩ = 0.5 mA',
      parts: ['resistor', 'button'],
      lab: pullLab,
      steps: tour(pullLab, [[{ b: 0, pu: 1 }, 'No resistor and the button released: the pin is connected to nothing and floats.'], [{ b: 0, pu: 0 }, 'Fit a 10 kΩ pull-up. The pin now reads a solid HIGH.'], [{ b: 1, pu: 0 }, 'Press the button: the pin is pulled to 0 V and reads LOW, with just 0.5 mA flowing.']]),
    },
    {
      id: 'power',
      title: 'Power and heat',
      summary: 'Watts = volts × amps, and too many watts burn a resistor',
      points: ['Power is how fast energy is used, in watts: P = V × I. In a resistor it all becomes heat.', 'Using Ohm’s law, that is also P = V² ÷ R or P = I² × R.', 'Common resistors are rated ¼ W (250 mW). Go over and they get hot, discolour and can fail. Check the power whenever voltages are high or resistances small.'],
      code: 'P = V × I = V² ÷ R = I² × R\n12² ÷ 330 = 436 mW > 250 mW',
      parts: ['resistor'],
      lab: powerLab,
      steps: tour(powerLab, [[{ v: 0 }, '5 V across 330 Ω: 76 mW. Comfortably cool.'], [{ v: 1 }, '9 V: 245 mW, right at the limit.'], [{ v: 2 }, '12 V: 436 mW. Too hot for a ¼ W resistor.']]),
    },
    {
      id: 'bridge',
      title: 'Wheatstone bridge',
      summary: 'Two dividers side by side; a zero reading means the ratios match',
      points: ['A Wheatstone bridge is two voltage dividers connected across the same supply, with a meter between their middle points.', 'When both dividers have the same ratio, the middles are at the same voltage and the meter reads zero: the bridge is balanced.', 'It detects tiny changes very precisely, which is why strain gauges, scales and many sensors use it.'],
      code: 'balanced when R₁ ÷ R₂ = R₃ ÷ R_x\n1k ÷ 1k = 1k ÷ R_x → R_x = 1 kΩ',
      parts: ['resistor', 'meter'],
      lab: bridgeLab,
      steps: tour(bridgeLab, [[{ x: 0 }, 'The unknown arm is 500 Ω. The right middle sits lower, so the meter shows a difference.'], [{ x: 1 }, 'At 1 kΩ both ratios match, both middles are at 3 V, and the meter reads zero.'], [{ x: 3 }, 'Go past it, to 2 kΩ, and the reading flips sign.']]),
    },
  ],
};

