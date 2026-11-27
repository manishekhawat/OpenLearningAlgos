import type { Chapter } from '../../engine/types';
import { chipCircuit, ctl, fmtV, lab, LEDHEX, readout, tour } from './ckt';

const vIn = (label: string, v: number) => ({ label: `${label} ${fmtV(v)}`, high: v > 0, part: { kind: 'resistor' as const, label: `${label} ${fmtV(v)}`, side: 1 as const } });

const compareLab = lab('Set the two inputs. The output swings to whichever side is bigger.', [ctl('p', '+ input', ['2 V', '3 V', '4 V']), ctl('m', '− input', ['2.5 V', '3.5 V'])], (v, power) => {
  const vp = [2, 3, 4][v.p];
  const vm = [2.5, 3.5][v.m];
  const high = power && vp > vm;
  return { panel: chipCircuit({ chip: 'op-amp', ins: [vIn('+', vp), vIn('−', vm)], out: high, outLabel: high ? '≈ 9 V' : '≈ 0 V' }), readouts: [readout('+', fmtV(vp)), readout('−', fmtV(vm)), readout('out', high ? 'high' : 'low', 'compare')], note: high ? `+ (${fmtV(vp)}) is higher than − (${fmtV(vm)}), so the output swings fully high.` : `+ is lower than −, so the output swings fully low. Without feedback, an op-amp only compares.` };
});

const followerLab = lab('The output is wired back to the − input. Change the input and watch the output copy it.', [ctl('i', 'Input', ['1 V', '2.5 V', '4 V'])], (v, power) => {
  const vi = power ? [1, 2.5, 4][v.i] : 0;
  return { panel: chipCircuit({ chip: 'follower', ins: [vIn('in', vi), { label: 'feedback', high: true, part: { kind: 'resistor', label: '← from out', side: 1 } }], out: vi > 0, outLabel: fmtV(vi), outPart: { kind: 'lamp', glow: vi / 4, label: fmtV(vi), side: 1 } }), readouts: [readout('in', fmtV(vi)), readout('out', fmtV(vi), 'compare'), readout('input draws', '≈ 0')], note: 'The op-amp adjusts its output until − equals +, so out = in. It draws almost nothing from the input but can drive a real load: a buffer.' };
});

const ampLab = lab('Change the feedback resistor to set the gain.', [ctl('g', 'Feedback', ['10 kΩ (×2)', '40 kΩ (×5)', '90 kΩ (×10)'], 'rf'), ctl('i', 'Input', ['0.2 V', '0.5 V'])], (v, power) => {
  const gain = [2, 5, 10][v.g];
  const vi = [0.2, 0.5][v.i];
  const raw = power ? vi * gain : 0;
  const out = Math.min(raw, 8.5);
  return { panel: chipCircuit({ chip: `× ${gain}`, ins: [vIn('in', vi), { label: 'feedback', high: true, id: 'rf', part: { kind: 'resistor', label: ['10 kΩ', '40 kΩ', '90 kΩ'][v.g], side: 1, id: 'rf' } }], out: out > 0, outPart: { kind: 'meter', mode: 'V', reading: fmtV(out), tone: 'compare', side: 1 } }), readouts: [readout('gain', `× ${gain}`), readout('in', fmtV(vi)), readout('out', fmtV(out), raw > 8.5 ? 'swap' : 'compare')], note: raw > 8.5 ? `${fmtV(vi)} × ${gain} would be ${fmtV(raw)}, but the output cannot exceed the supply, so it clips.` : `Gain = 1 + Rf ÷ 10 kΩ = ${gain}. ${fmtV(vi)} becomes ${fmtV(out)}.` };
});

const LIGHT = ['bright', 'dusk', 'dark'];
const compLab = lab('A comparator night light: the LED snaps on cleanly when the sensor passes the set point.', [ctl('l', 'Light', LIGHT, undefined, 0), ctl('s', 'Set point', ['2 V', '4 V', '6 V'], undefined, 1)], (v, power) => {
  const sensor = [1, 4.5, 7.5][v.l];
  const set = [2, 4, 6][v.s];
  const on = power && sensor > set;
  return { panel: chipCircuit({ chip: 'compare', ins: [{ label: 'LDR', high: true, part: { kind: 'ldr', label: `sensor ${fmtV(sensor)}`, side: 1 } }, { label: 'set', high: true, part: { kind: 'pot', label: `set ${fmtV(set)}`, side: 1 } }], out: on, outColor: LEDHEX.white }), readouts: [readout('sensor', fmtV(sensor)), readout('set point', fmtV(set)), readout('LED', on ? 'on' : 'off', on ? 'active' : undefined)], note: on ? 'The sensor voltage has passed the set point, so the output snaps fully on. No dim in-between like the transistor version.' : 'The sensor is below the set point: output off.' };
});

const schmittLab = lab('Walk the light level down and back up. Notice where it switches each way.', [ctl('s', 'Moment', ['getting dark: 4.2 V', 'dark: 5.1 V', 'flicker back: 4.6 V', 'brighter: 3.8 V'])], (v, power) => {
  const vs = [4.2, 5.1, 4.6, 3.8][v.s];
  const on = power && (v.s === 1 || v.s === 2);
  return { panel: chipCircuit({ chip: 'Schmitt', ins: [{ label: 'sensor', high: true, part: { kind: 'ldr', label: `sensor ${fmtV(vs)}`, side: 1 } }, { label: 'thresholds', high: true, part: { kind: 'resistor', label: 'on 5 V · off 4 V', side: 1 } }], out: on, outColor: LEDHEX.white }), readouts: [readout('turns on above', '5 V'), readout('turns off below', '4 V'), readout('LED', on ? 'on' : 'off', on ? 'active' : undefined)], note: v.s === 0 ? 'Getting darker, but still below the 5 V on-threshold. Off.' : v.s === 1 ? 'Past 5 V: on.' : v.s === 2 ? 'A cloud passes and the sensor dips to 4.6 V. Without hysteresis it would flicker off; with it, it stays on until 4 V.' : 'Only below 4 V does it turn off. The gap between thresholds stops chattering.' };
});

export const opamps: Chapter = {
  id: 'op-amps',
  title: 'Op-amps and comparators',
  blurb: 'A tiny chip with huge gain: comparing voltages, buffering signals and amplifying them by exact amounts.',
  lessons: [
    { id: 'opamp-compare', title: 'An op-amp compares', summary: 'With no feedback, the output slams to whichever input is higher', points: ['An op-amp has two inputs, + and −, and one output. It amplifies the difference between them by around 100,000.', 'Even a millivolt of difference drives the output all the way to one supply rail or the other.', 'So, used bare, an op-amp is a comparator: output high if + is above −, low if it is below.'], code: 'out = high  if V+ > V−\nout = low   if V+ < V−', parts: ['opamp'], lab: compareLab, steps: tour(compareLab, [[{ p: 0, m: 0 }, '+ is 2 V, − is 2.5 V: output low.'], [{ p: 1, m: 0 }, '+ rises to 3 V, above −: the output snaps high.'], [{ p: 1, m: 1 }, 'Raise − to 3.5 V and it flips back low.']]) },
    { id: 'follower', title: 'Voltage follower', summary: 'Feed the output back to − and it copies the input exactly', points: ['Connect the output straight back to the − input. The op-amp drives its output until − equals +.', 'So the output simply follows the input: a gain of exactly one.', 'Why bother? The input draws almost no current, yet the output can drive a load. It buffers a weak signal, like a voltage divider, without dragging it down.'], code: 'V_out = V_in', parts: ['opamp'], lab: followerLab, steps: tour(followerLab, [[{ i: 0 }, '1 V in, 1 V out.'], [{ i: 2 }, '4 V in, 4 V out, and it can power the lamp the divider never could.']]) },
    { id: 'amplifier', title: 'Amplifier with gain', summary: 'Two resistors in the feedback set an exact gain', points: ['Feed back only part of the output through a divider of two resistors. The op-amp now has to make its output bigger so that the fed-back part matches the input.', 'For this non-inverting amplifier, the gain is 1 + Rf ÷ Rg.', 'The output can never go beyond the supply rails. Ask for too much and the signal clips flat.'], code: 'gain = 1 + Rf ÷ Rg\nRf = 90 k, Rg = 10 k → × 10', parts: ['opamp', 'resistor'], lab: ampLab, steps: tour(ampLab, [[{ g: 0, i: 0 }, 'Gain 2: 0.2 V in, 0.4 V out.'], [{ g: 2, i: 0 }, 'Gain 10: 0.2 V becomes 2 V.'], [{ g: 2, i: 1 }, '0.5 V × 10 = 5 V.']]) },
    { id: 'comparator', title: 'Comparator night light', summary: 'An LDR on one input, a set point on the other', points: ['Put the LDR divider on one input and a potentiometer on the other as a reference.', 'When the light level crosses the reference, the output switches fully and instantly.', 'Unlike the single-transistor version, there is no half-on stage where the LED glows dimly.'], parts: ['opamp', 'ldr', 'pot'], lab: compLab, steps: tour(compLab, [[{ l: 0, s: 1 }, 'Bright: the sensor is below the 4 V set point. Off.'], [{ l: 1, s: 1 }, 'Dusk: 4.5 V passes the set point and the LED snaps on.']]) },
    { id: 'schmitt', title: 'Hysteresis (Schmitt trigger)', summary: 'Two thresholds stop the output flickering near the switching point', points: ['A plain comparator chatters on and off when its input hovers right at the threshold, such as when clouds drift past at dusk.', 'A Schmitt trigger feeds a little of the output back to the + input, creating two thresholds: a higher one to switch on and a lower one to switch off.', 'Once switched, small wobbles cannot switch it back. The gap is called hysteresis.'], code: 'on above 5 V, off below 4 V\nhysteresis = 1 V', parts: ['opamp'], lab: schmittLab, steps: tour(schmittLab, [[{ s: 0 }, 'Still below the upper threshold: off.'], [{ s: 1 }, 'Past 5 V: on.'], [{ s: 2 }, 'A dip to 4.6 V does not turn it off.'], [{ s: 3 }, 'Below 4 V: off.']]) },
  ],
};

