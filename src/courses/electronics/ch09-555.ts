import type { Chapter } from '../../engine/types';
import { chipCircuit, ctl, lab, LEDHEX, readout, tour } from './ckt';

const pins555 = [
  { name: 'trig', side: 'l' as const, pos: 0.5 },
  { name: 'thr', side: 'l' as const, pos: 1.6 },
  { name: 'out', side: 'r' as const, pos: 1.2 },
];
const chip555 = (out: boolean, ins: Parameters<typeof chipCircuit>[0]['ins'], extra: Partial<Parameters<typeof chipCircuit>[0]> = {}) => {
  const c = chipCircuit({ chip: '555', ins, out, rail: '+9 V', ...extra });
  const g = c.parts.find((p) => p.id === 'g');
  if (g && g.kind === 'chip') g.pins = pins555;
  return c;
};

const monoLab = lab('Press the trigger button, then let time pass.', [ctl('t', 'Moment', ['waiting', 'button pressed', '5 s later', '11 s later'], 'trig')], (v, power) => {
  const on = power && (v.t === 1 || v.t === 2);
  const charge = [0, 0.1, 0.45, 0][v.t];
  return {
    panel: chip555(on, [{ label: 'trigger', high: v.t === 1, id: 'trig', part: { kind: 'button', on: v.t === 1, label: 'trigger', side: 1, id: 'trig' } }, { label: 'timing', high: true, part: { kind: 'cap', fill: charge, label: '100 µF', side: 1 } }], { outColor: LEDHEX.red }),
    readouts: [readout('output', on ? 'high' : 'low', on ? 'active' : undefined), readout('on time', '1.1 × 100 kΩ × 100 µF ≈ 11 s')],
    note: v.t === 0 ? 'Waiting: output low, timing capacitor empty.' : v.t === 1 ? 'A press on the trigger starts the timer: output goes high and the capacitor starts charging.' : v.t === 2 ? 'Releasing the button changes nothing. The output stays high while the capacitor charges.' : 'At two thirds of the supply, the 555 ends the pulse: output low, capacitor emptied, ready again.',
  };
});

const astableLab = lab('Choose the timing resistors and watch the flash rate and duty cycle.', [ctl('r', 'Resistors', ['1 k / 68 k', '10 k / 68 k', '68 k / 10 k']), ctl('p', 'Moment', ['output high', 'output low'])], (v, power) => {
  const [ra, rb] = [[1, 68], [10, 68], [68, 10]][v.r];
  const c = 10;
  const th = 0.693 * (ra + rb) * c / 1000;
  const tl = (0.693 * rb * c) / 1000;
  const duty = Math.round((100 * (ra + rb)) / (ra + 2 * rb));
  const on = power && v.p === 0;
  return {
    panel: chip555(on, [{ label: 'Ra', high: true, part: { kind: 'resistor', label: `Ra ${ra} k`, side: 1 } }, { label: 'Rb', high: true, part: { kind: 'resistor', label: `Rb ${rb} k`, side: 1 } }], { outColor: LEDHEX.yellow }),
    readouts: [readout('high for', `${th.toFixed(2)} s`), readout('low for', `${tl.toFixed(2)} s`), readout('duty', `${duty}%`, 'compare')],
    note: `The capacitor charges through Ra + Rb (output high) and discharges through Rb only (output low), so the output is high ${duty}% of the time.`,
  };
});

const toneLab = lab('Pick a capacitor. Faster oscillation means a higher pitch.', [ctl('c', 'Capacitor', ['100 nF', '47 nF', '10 nF'])], (v, power) => {
  const C = [100, 47, 10][v.c] * 1e-9;
  const f = 1.44 / ((1000 + 2 * 10000) * C);
  return {
    panel: chip555(power, [{ label: 'Ra', high: true, part: { kind: 'resistor', label: 'Ra 1 k', side: 1 } }, { label: 'C', high: true, part: { kind: 'cap', fill: 0.5, label: ['100 nF', '47 nF', '10 nF'][v.c], side: 1 } }], { outPart: { kind: 'buzzer', on: power, label: power ? `${Math.round(f)} Hz` : 'silent', side: 1 } }),
    readouts: [readout('frequency', power ? `${Math.round(f)} Hz` : '0', 'compare'), readout('sounds like', f < 1000 ? 'low hum' : f < 4000 ? 'beep' : 'whine')],
    note: `f = 1.44 ÷ ((Ra + 2Rb) × C) ≈ ${Math.round(f)} Hz. A speaker turns that fast on-off signal into sound.`,
  };
});

const pwmLab = lab('Turn the knob to change the duty cycle. The LED looks dimmer, though it is only ever fully on or off.', [ctl('d', 'Duty cycle', ['10%', '25%', '50%', '75%', '95%'], 'pot', 2)], (v, power) => {
  const duty = [10, 25, 50, 75, 95][v.d];
  return {
    panel: chip555(power && duty > 0, [{ label: 'knob', high: true, id: 'pot', part: { kind: 'pot', label: `duty ${duty}%`, side: 1, id: 'pot' } }, { label: 'C', high: true, part: { kind: 'cap', fill: 0.5, label: '10 nF', side: 1 } }], { outPart: { kind: 'led', glow: power ? duty / 100 : 0, color: LEDHEX.white, label: `${duty}%`, side: 1 } }),
    readouts: [readout('on for', `${duty}% of each cycle`), readout('looks', `${duty}% bright`, 'compare')],
    note: 'The output flicks on and off hundreds of times a second, faster than the eye can see. The share of time it spends on sets the average brightness. That is pulse-width modulation, PWM.',
  };
});

export const timer555: Chapter = {
  id: '555-timer',
  title: 'The 555 timer',
  blurb: 'One cheap, famous chip that makes delays, flashers, tones and dimmers.',
  lessons: [
    { id: 'monostable', title: 'One-shot timer', summary: 'A trigger starts a single pulse whose length you set with R and C', points: ['In monostable mode, the 555 waits. A brief low pulse on its trigger pin starts it.', 'The output goes high while a capacitor charges through a resistor. When the capacitor reaches two thirds of the supply, the output drops and the capacitor is emptied.', 'The pulse length is 1.1 × R × C, whatever happens to the trigger meanwhile.'], code: 't = 1.1 × R × C\n1.1 × 100 kΩ × 100 µF ≈ 11 s', parts: ['555', 'cap', 'button'], lab: monoLab, steps: tour(monoLab, [[{ t: 0 }, 'Waiting.'], [{ t: 1 }, 'Trigger pressed: output high.'], [{ t: 2 }, 'Still high five seconds later.'], [{ t: 3 }, 'After 11 seconds the pulse ends.']]) },
    { id: 'astable', title: 'Flasher and duty cycle', summary: 'Wired to retrigger itself, the 555 oscillates forever', points: ['In astable mode, the 555 retriggers itself: the capacitor charges through Ra and Rb, then discharges through Rb, over and over.', 'The output is high while charging and low while discharging, so an LED flashes.', 'The duty cycle, the share of time the output is high, is (Ra + Rb) ÷ (Ra + 2Rb). It is always above 50% in this basic circuit.'], code: 't_high = 0.693 × (Ra + Rb) × C\nt_low = 0.693 × Rb × C', parts: ['555', 'resistor', 'cap', 'led'], lab: astableLab, steps: tour(astableLab, [[{ r: 0, p: 0 }, 'Small Ra, large Rb: high and low times nearly equal, about 50%.'], [{ r: 2, p: 0 }, 'Large Ra, small Rb: high most of the time, about 90%.']]) },
    { id: 'tone', title: 'Tone generator', summary: 'Oscillate fast enough and you hear it', points: ['Shrink the capacitor and the 555 oscillates hundreds or thousands of times a second.', 'Connect a small speaker or passive buzzer to the output and that becomes a tone.', 'Change the capacitor or resistor and the pitch changes: smaller values, higher pitch.'], code: 'f = 1.44 ÷ ((Ra + 2Rb) × C)', parts: ['555', 'cap', 'buzzer'], lab: toneLab, steps: tour(toneLab, [[{ c: 0 }, '100 nF: about 690 Hz, a low tone.'], [{ c: 2 }, '10 nF: about 6.9 kHz, a high whine.']]) },
    { id: 'pwm', title: 'PWM dimmer', summary: 'Switch fully on and off very fast; the share of on-time sets the brightness', points: ['To dim an LED or slow a motor without wasting energy as heat, switch it fully on and off very quickly.', 'The fraction of each cycle spent on is the duty cycle. At 25%, the LED gets a quarter of the power and looks a quarter as bright.', 'With diodes steering the charge and discharge paths through a potentiometer, a 555 gives a duty cycle you can turn from nearly 0% to nearly 100%.'], code: 'average = supply × duty\n9 V × 25% = 2.25 V average', parts: ['555', 'pot', 'led'], lab: pwmLab, steps: tour(pwmLab, [[{ d: 0 }, '10% duty: a faint glow.'], [{ d: 2 }, '50%: half brightness.'], [{ d: 4 }, '95%: nearly full.']]) },
  ],
};
