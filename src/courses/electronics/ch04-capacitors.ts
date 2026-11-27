
import type { Chapter } from '../../engine/types';
import { BAT, branches, CAP, ctl, fmtA, fmtV, glowOf, lab, LEDHEX, loop, R, readout, SW, tour, tswitch } from './ckt';

const T = ['0', '1 RC', '2 RC', '3 RC', '5 RC'];
const TV = [0, 1, 2, 3, 5];
const charge = (k: number) => 1 - Math.exp(-TV[k]);

const tankLab = lab('Let time pass and watch the capacitor fill, like a tank filling through a narrow pipe.', [ctl('t', 'Time', T, undefined, 0)], (v, power) => {
  const f = power ? charge(v.t) : 0;
  const i = power ? 9 * (1 - f) : 0;
  return {
    panel: loop({ bat: BAT(9), top: [R('1 kΩ', { label: 'narrow pipe' })], right: [CAP('tank', f, { tone: f > 0.95 ? 'done' : 'active', label: `${fmtV(9 * f)}` })], mA: i }),
    readouts: [readout('stored', `${Math.round(f * 100)}%`, 'compare'), readout('current in', fmtA(i))],
    note: f === 0 ? 'Empty. The battery starts pushing charge in through the resistor.' : f > 0.95 ? 'Full: the capacitor matches the battery, so no more current flows.' : 'Filling. The fuller it gets, the less pressure is left to push more in, so it slows down.',
  };
});

const chargeLab = lab('Pick the resistor and the time. The time constant is R × C.', [ctl('r', 'Resistor', ['1 kΩ', '10 kΩ'], 'r'), ctl('t', 'Time', ['0 s', '0.1 s', '0.2 s', '0.5 s', '1 s'], undefined, 1)], (v, power) => {
  const R1 = [1000, 10000][v.r];
  const C = 100e-6;
  const tau = R1 * C;
  const t = [0, 0.1, 0.2, 0.5, 1][v.t];
  const f = power ? 1 - Math.exp(-t / tau) : 0;
  return {
    panel: loop({ bat: BAT(9), top: [R(['1 kΩ', '10 kΩ'][v.r], { id: 'r' })], right: [CAP('100 µF', f, { label: fmtV(9 * f) })], mA: power ? 9 * (1 - f) * (1000 / R1) : 0 }),
    readouts: [readout('RC', `${tau} s`), readout('Vc', fmtV(9 * f), 'compare'), readout('charged', `${Math.round(f * 100)}%`)],
    note: `After one time constant (${tau} s) it reaches 63%. After five, it is effectively full.`,
  };
});

const fadeLab = lab('Charge the capacitor, then open the switch and let it power the LED alone.', [ctl('s', 'Battery switch', ['closed', 'open'], 'sw'), ctl('t', 'Time after opening', T)], (v, power) => {
  const open = v.s === 1;
  const vc = !open ? (power ? 9 : 0) : (power ? 9 : 0) * Math.exp(-TV[v.t]);
  const i = vc > 2 ? ((vc - 2) / 470) * 1000 : 0;
  return {
    panel: branches({ bat: BAT(9), main: SW(!open, { id: 'sw', label: open ? 'open' : 'closed' }), cols: [[CAP('1000 µF', vc / 9, { label: fmtV(vc) })], [R('470 Ω'), { kind: 'led', id: 'led', glow: glowOf(i), color: LEDHEX.yellow }]], mA: [0, i] }),
    readouts: [readout('capacitor', fmtV(vc), 'compare'), readout('LED current', fmtA(i))],
    note: !open ? 'The battery charges the capacitor and lights the LED.' : vc > 2 ? 'Battery disconnected: the capacitor keeps the LED lit, but its voltage falls, so the LED fades.' : 'Below 2 V the LED can no longer light. The stored charge is used up.',
  };
});

const flashLab = lab('The LED is in series with the capacitor. Watch what happens over time.', [ctl('t', 'Time', T)], (v, power) => {
  const f = power ? charge(v.t) : 0;
  const i = power ? 15 * (1 - f) : 0;
  return {
    panel: loop({ bat: BAT(9), top: [R('470 Ω')], right: [{ kind: 'led', id: 'led', glow: glowOf(i), color: LEDHEX.green }, CAP('470 µF', f, { label: fmtV(7 * f) })], mA: i }),
    readouts: [readout('current', fmtA(i), 'compare'), readout('capacitor', `${Math.round(f * 100)}% full`)],
    note: f === 0 ? 'At switch-on the empty capacitor lets current rush through, so the LED flashes brightly.' : f > 0.95 ? 'Once the capacitor is full, no current flows and the LED is dark. Capacitors block steady DC.' : 'As the capacitor fills, the current falls and the LED dims.',
  };
});

const pairLab = lab('Two 100 µF capacitors: try them in parallel and in series.', [ctl('m', 'Wiring', ['parallel', 'series'])], (v) => {
  const par = v.m === 0;
  return {
    panel: par ? branches({ bat: BAT(9), cols: [[CAP('100 µF', 1)], [CAP('100 µF', 1)]], mA: [0, 0] }) : loop({ bat: BAT(9), right: [CAP('100 µF', 1), CAP('100 µF', 1)] }),
    readouts: [readout('total', par ? '200 µF' : '50 µF', 'compare'), readout('voltage rating', par ? 'same' : 'doubles')],
    note: par ? 'In parallel, capacitances add: like one capacitor with twice the plate area.' : 'In series, the total halves, the opposite of resistors, but they can share a higher voltage.',
  };
});

const smoothLab = lab('Fit a bigger smoothing capacitor and watch the ripple shrink.', [ctl('c', 'Capacitor', ['none', '100 µF', '1000 µF', '4700 µF'], 'c', 0)], (v, power) => {
  const ripple = power ? [12, 6, 1.2, 0.25][v.c] : 0;
  const shown = ['none', '100 µF', '1000 µF', '4700 µF'][v.c];
  return {
    panel: loop({ bat: { kind: 'ac', id: 'bat', label: '12 V AC', side: 1 }, top: [{ kind: 'diode', id: 'd', label: 'rectifier' }], right: [CAP(shown, v.c ? 1 : 0, { id: 'c', tone: v.c ? 'active' : 'muted' })], mA: power ? 100 : 0, extra: [{ kind: 'text', id: 't', at: [6.6, 3.1], text: `ripple ${ripple.toFixed(2)} V`, tone: ripple > 2 ? 'swap' : 'done' }] }),
    readouts: [readout('ripple', `${ripple.toFixed(2)} V`, ripple > 2 ? 'swap' : 'done'), readout('output', ripple > 6 ? 'bumpy' : ripple > 1 ? 'wavy' : 'smooth')],
    note: v.c === 0 ? 'Without a capacitor, the rectified output drops to zero between every hump.' : 'Between humps, the capacitor tops up the output from its stored charge. Bigger capacitor, smaller dip.',
  };
});

const delayLab = lab('A capacitor slowly charges until the transistor switches on. Step through time.', [ctl('t', 'Time', ['0 s', '1 s', '2 s', '3 s', '5 s'])], (v, power) => {
  const t = [0, 1, 2, 3, 5][v.t];
  const vb = power ? 1.2 * (1 - Math.exp(-t / 2)) : 0;
  const on = vb > 0.65;
  return {
    panel: tswitch({ bat: '9 V', load: { kind: 'led', id: 'led', glow: on ? 1 : 0, color: LEDHEX.red, label: on ? 'on' : 'off' }, input: R('100 kΩ'), pull: CAP('22 µF', vb / 1.2, { label: fmtV(vb) }), baseMA: power ? 0.05 : 0, loadMA: on ? 20 : 0, tone: on ? 'active' : undefined, baseLabel: fmtV(vb) }),
    readouts: [readout('capacitor', fmtV(vb), 'compare'), readout('transistor', on ? 'on' : 'off', on ? 'done' : undefined)],
    note: on ? 'The capacitor has reached about 0.7 V, enough to turn the transistor on. The LED lights after a delay.' : 'The capacitor charges slowly through 100 kΩ. Until it reaches about 0.7 V, the transistor stays off.',
  };
});

const CODES: [string, string][] = [
  ['104', '10 × 10⁴ pF = 100 nF'],
  ['103', '10 × 10³ pF = 10 nF'],
  ['223', '22 × 10³ pF = 22 nF'],
  ['471', '47 × 10¹ pF = 470 pF'],
  ['105', '10 × 10⁵ pF = 1 µF'],
];
const codeLab = lab('Pick a code printed on a small ceramic capacitor.', [ctl('c', 'Printed code', CODES.map((c) => c[0]), 'c')], (v) => ({
  panel: loop({ bat: BAT(5), right: [CAP(CODES[v.c][0], 0.5, { id: 'c', tone: 'active' })] }),
  readouts: [readout('code', CODES[v.c][0]), readout('value', CODES[v.c][1].split('= ')[1], 'compare')],
  note: `First two digits, then the number of zeros, in picofarads: ${CODES[v.c][1]}.`,
}));

const flasherLab = lab('Two transistors take turns. Each capacitor’s charging decides when the other side switches.', [ctl('p', 'Moment', ['left on', 'switching', 'right on'])], (v, power) => {
  const l = power && v.p === 0;
  const r = power && v.p === 2;
  return {
    panel: branches({ bat: BAT(9), cols: [[R('470 Ω'), { kind: 'led', id: 'l', glow: l ? 1 : 0, color: LEDHEX.red, label: 'left' }], [CAP('100 µF', v.p === 1 ? 0.5 : v.p === 0 ? 0.9 : 0.1, { label: 'timing' })], [R('470 Ω'), { kind: 'led', id: 'r', glow: r ? 1 : 0, color: LEDHEX.green, label: 'right' }]], mA: [l ? 15 : 0, v.p === 1 && power ? 2 : 0, r ? 15 : 0] }),
    readouts: [readout('left', l ? 'on' : 'off', l ? 'active' : undefined), readout('right', r ? 'on' : 'off', r ? 'active' : undefined)],
    note: v.p === 0 ? 'The left transistor is on, its LED lit, while the timing capacitor charges.' : v.p === 1 ? 'The capacitor reaches the switching point and flips the transistors over.' : 'Now the right side is lit, and the other capacitor starts its turn. Bigger capacitors mean slower flashing.',
  };
});

export const capacitors: Chapter = {
  id: 'capacitors',
  title: 'Capacitors',
  blurb: 'Parts that store charge for a moment: for smoothing, timing, delays and flashing lights.',
  lessons: [
    { id: 'cap-tank', title: 'Like a water tank', summary: 'A capacitor stores charge, filling up through a resistor', points: ['A capacitor is two metal plates separated by a thin insulator. Charge piles up on the plates when a voltage is applied.', 'Think of a tank filled through a narrow pipe. At first water rushes in; as the tank fills, the flow slows and stops when the levels match.', 'Capacitance is measured in farads. Real parts are tiny fractions of that: microfarads (µF), nanofarads (nF) and picofarads (pF).'], code: 'Q = C × V\n100 µF at 9 V holds 0.9 mC', parts: ['cap', 'resistor'], lab: tankLab, steps: tour(tankLab, [[{ t: 0 }, 'An empty capacitor connected through a resistor.'], [{ t: 1 }, 'After one time constant it is 63% full.'], [{ t: 4 }, 'After five it is full, and current stops.']]) },
    { id: 'cap-charge', title: 'Charge it up', summary: 'The time constant R × C sets how fast it charges', points: ['A capacitor charging through a resistor follows a curve: fast at first, then slower and slower.', 'The time constant τ = R × C, in seconds. After one τ it reaches 63%; after five τ it is effectively full.', 'Bigger resistor or bigger capacitor, slower charging. That is the basis of every RC timer.'], code: 'τ = R × C\nV(t) = V × (1 − e^(−t/τ))\n10 kΩ × 100 µF = 1 s', parts: ['cap', 'resistor'], lab: chargeLab, steps: tour(chargeLab, [[{ r: 0, t: 1 }, '1 kΩ and 100 µF: τ = 0.1 s. After 0.1 s, 63%.'], [{ r: 0, t: 3 }, 'After 0.5 s, five time constants, it is full.'], [{ r: 1, t: 3 }, 'With 10 kΩ, τ = 1 s. After the same 0.5 s it has only reached 39%.']]) },
    { id: 'cap-fade', title: 'Fading light', summary: 'A charged capacitor can power an LED for a moment after the battery is gone', points: ['A charged capacitor is a small energy store. Disconnect the battery and it can drive current itself.', 'As it discharges, its voltage drops, so the LED fades instead of switching off at once.', 'Bigger capacitors keep things running longer; this is how some gadgets survive a brief power cut.'], code: 'V(t) = V₀ × e^(−t/τ)\nLED stops below ≈ 2 V', parts: ['cap', 'led', 'switch'], lab: fadeLab, steps: tour(fadeLab, [[{ s: 0 }, 'Switch closed: the battery charges the capacitor and lights the LED.'], [{ s: 1, t: 1 }, 'Open the switch. The capacitor alone now powers the LED, and it starts to fade.'], [{ s: 1, t: 3 }, 'Its voltage keeps falling until the LED goes out.']]) },
    { id: 'cap-flash', title: 'Only while charging', summary: 'Current flows into a capacitor only while it is charging', points: ['Put a capacitor in series with an LED. At switch-on the empty capacitor acts like a wire, and the LED flashes.', 'As it fills, current falls to zero. A full capacitor blocks steady DC completely.', 'That is why capacitors pass changing signals but block steady ones, a property used everywhere in audio and signal circuits.'], code: 'I(t) = (V ÷ R) × e^(−t/τ)', parts: ['cap', 'led'], lab: flashLab, steps: tour(flashLab, [[{ t: 0 }, 'Switch on: the empty capacitor lets current rush through, so the LED flashes.'], [{ t: 2 }, 'As it fills, the current fades.'], [{ t: 4 }, 'Full: no current at all. The LED is dark.']]) },
    { id: 'cap-pair', title: 'In series and parallel', summary: 'Capacitors combine the opposite way to resistors', points: ['In parallel, capacitors add up, like making the plates bigger: 100 µF + 100 µF = 200 µF.', 'In series they combine like resistors in parallel: two 100 µF in series give 50 µF.', 'Series capacitors share the voltage, which is useful when a single one cannot take the full voltage.'], code: 'parallel: C = C₁ + C₂\nseries: 1/C = 1/C₁ + 1/C₂', parts: ['cap'], lab: pairLab, steps: tour(pairLab, [[{ m: 0 }, 'Two in parallel: 200 µF.'], [{ m: 1 }, 'Two in series: 50 µF.']]) },
    { id: 'cap-smooth', title: 'Smoothing', summary: 'A capacitor fills the gaps in rectified AC', points: ['A rectifier turns AC into DC, but it comes out as a string of humps that drop to zero 100 times a second.', 'A large capacitor across the output charges at each peak and supplies current while the voltage dips, smoothing the humps out.', 'The leftover wobble is called ripple. Bigger capacitors, or lighter loads, mean less ripple.'], code: 'ripple ≈ I ÷ (f × C)\n0.1 A ÷ (100 Hz × 1000 µF) = 1 V', parts: ['cap', 'diode', 'ac'], lab: smoothLab, steps: tour(smoothLab, [[{ c: 0 }, 'Without smoothing, the output falls to zero between humps.'], [{ c: 2 }, 'With 1000 µF, about 1 V of ripple remains.'], [{ c: 3 }, '4700 µF: nearly flat DC.']]) },
    { id: 'cap-delay', title: 'Timed delay', summary: 'Wait for a capacitor to charge before switching something on', points: ['A capacitor charging through a large resistor rises slowly. Use it to drive a transistor and you get a delay.', 'The transistor stays off until the capacitor reaches about 0.7 V, then switches the LED on.', 'Change the resistor or capacitor to change the delay: τ = R × C again.'], code: 'delay ≈ τ × ln(V ÷ (V − 0.7))', parts: ['cap', 'npn', 'led', 'resistor'], lab: delayLab, steps: tour(delayLab, [[{ t: 0 }, 'Power on. The capacitor is empty and the transistor is off.'], [{ t: 1 }, 'After a second the capacitor is still below 0.7 V.'], [{ t: 3 }, 'After about three seconds it passes 0.7 V and the LED switches on.']]) },
    { id: 'cap-code', title: 'Reading the code', summary: 'Three digits: two figures and a number of zeros, in picofarads', points: ['Small ceramic capacitors are printed with three digits rather than a value.', 'The first two are the figures and the third is how many zeros to add. The answer is in picofarads.', '104 is 10 followed by four zeros: 100,000 pF, which is 100 nF or 0.1 µF, the most common value of all.'], code: '104 → 10 × 10⁴ pF = 100 nF\n1000 pF = 1 nF, 1000 nF = 1 µF', parts: ['cap'], lab: codeLab, steps: tour(codeLab, [[{ c: 0 }, '104 is 100 nF.'], [{ c: 3 }, '471 is 470 pF.'], [{ c: 4 }, '105 is 1 µF.']]) },
    { id: 'flasher', title: 'Two flashing LEDs', summary: 'Two transistors and two capacitors take turns, forever', points: ['A classic first project: two transistors cross-coupled through capacitors, called an astable multivibrator.', 'When one transistor turns on, it pushes the other off through a capacitor. As that capacitor charges, the second transistor comes back on and turns the first one off.', 'The capacitors and resistors set the speed. With 100 µF and 47 kΩ, each side stays on for about three seconds.'], code: 't ≈ 0.7 × R × C per side\n0.7 × 47 kΩ × 100 µF ≈ 3.3 s', parts: ['npn', 'cap', 'led', 'resistor'], lab: flasherLab, steps: tour(flasherLab, [[{ p: 0 }, 'The left side is on.'], [{ p: 1 }, 'Its timing capacitor reaches the switching point.'], [{ p: 2 }, 'Now the right side is on, and the cycle repeats.']]) },
  ],
};

