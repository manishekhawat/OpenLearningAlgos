import type { Chapter } from '../../engine/types';
import { ctl, fmtA, glowOf, lab, LEDHEX, R, readout, SW, tour, tswitch } from './ckt';

const controlLab = lab('Turn up the base current and watch the collector current follow.', [ctl('ib', 'Base current', ['0 µA', '50 µA', '100 µA', '200 µA'], 'in', 1)], (v, power) => {
  const ib = power ? [0, 0.05, 0.1, 0.2][v.ib] : 0;
  const ic = Math.min(ib * 100, 20);
  return { panel: tswitch({ bat: '9 V', load: { kind: 'led', id: 'l', glow: glowOf(ic), color: LEDHEX.red, label: fmtA(ic) }, input: { kind: 'pot', id: 'in', label: fmtA(ib) }, baseMA: ib, loadMA: ic, tone: ic ? 'active' : undefined }), readouts: [readout('base', fmtA(ib)), readout('collector', fmtA(ic), 'compare')], note: ib === 0 ? 'No base current: the transistor is off and the LED is dark.' : `A tiny ${fmtA(ib)} into the base lets ${fmtA(ic)} flow through the LED.` };
});

const switchLab = lab('Flip the switch on the base side. The transistor switches the LED for you.', [ctl('s', 'Switch', ['off', 'on'], 'in', 1)], (v, power) => {
  const on = power && v.s === 1;
  return { panel: tswitch({ bat: '9 V', load: { kind: 'lamp', id: 'l', glow: on ? 1 : 0, label: on ? '150 mA' : 'off' }, input: SW(v.s === 1, { id: 'in' }), baseMA: on ? 0.8 : 0, loadMA: on ? 150 : 0, tone: on ? 'active' : undefined }), readouts: [readout('switch carries', on ? '0.8 mA' : '0 mA'), readout('lamp gets', on ? '150 mA' : '0 mA', 'compare')], note: on ? 'A small switch carrying under a milliamp controls a lamp drawing 150 mA.' : 'Base switch off: no base current, so the transistor blocks the lamp current too.' };
});

const gainLab = lab('Change the base current and compare it with the collector current. The ratio is the gain.', [ctl('ib', 'Base current', ['10 µA', '50 µA', '100 µA', '150 µA'], 'in', 1)], (v, power) => {
  const ib = power ? [0.01, 0.05, 0.1, 0.15][v.ib] : 0;
  const ic = ib * 150;
  return { panel: tswitch({ bat: '9 V', load: { kind: 'resistor', id: 'l', label: `Ic ${fmtA(ic)}` }, input: { kind: 'pot', id: 'in', label: `Ib ${fmtA(ib)}` }, baseMA: ib, loadMA: ic, tone: 'active' }), readouts: [readout('Ib', fmtA(ib)), readout('Ic', fmtA(ic), 'compare'), readout('gain', '× 150')], note: `Ic = 150 × Ib = ${fmtA(ic)}. The transistor amplifies current by a factor called hFE or β.` };
});

const npnPnpLab = lab('Compare NPN and PNP: what does each need at its base to turn on?', [ctl('t', 'Transistor', ['NPN', 'PNP']), ctl('b', 'Base pulled', ['high', 'low'], 'in')], (v, power) => {
  const npn = v.t === 0;
  const high = v.b === 0;
  const on = power && (npn ? high : !high);
  return { panel: tswitch({ bat: '9 V', kind: npn ? 'npn' : 'pnp', load: { kind: 'led', id: 'l', glow: on ? 1 : 0, color: LEDHEX.yellow }, input: SW(high, { id: 'in', label: high ? 'to +' : 'to 0 V' }), baseMA: on ? 0.8 : 0, loadMA: on ? 15 : 0, tone: on ? 'active' : undefined }), readouts: [readout('type', npn ? 'NPN' : 'PNP'), readout('LED', on ? 'on' : 'off', on ? 'active' : undefined)], note: npn ? (high ? 'An NPN turns on when its base is pulled up, above the emitter.' : 'Base pulled low: the NPN is off.') : high ? 'Base high: the PNP is off.' : 'A PNP turns on when its base is pulled low, below its emitter at +. The arrow points in.' };
});

const touchLab = lab('Touch the pads. Two transistors in a row amplify the tiny current through your skin.', [ctl('t', 'Finger', ['away', 'touching'], 'in')], (v, power) => {
  const on = power && v.t === 1;
  return { panel: tswitch({ bat: '9 V', load: { kind: 'led', id: 'l', glow: on ? 1 : 0, color: LEDHEX.blue }, input: { kind: 'button', id: 'in', on: v.t === 1, label: 'skin ≈ 1 MΩ' }, rb: R('Darlington', { side: 1 }), baseMA: on ? 0.005 : 0, loadMA: on ? 15 : 0, tone: on ? 'active' : undefined }), readouts: [readout('through finger', on ? '5 µA' : '0'), readout('gain', '≈ 100 × 100'), readout('LED', on ? '15 mA' : '0', on ? 'active' : undefined)], note: on ? 'Your skin lets a few microamps through. The first transistor multiplies it by 100, the second by 100 again: enough to light the LED.' : 'No finger, no base current: both transistors stay off.' };
});

const notLab = lab('A transistor can flip a signal: input high gives output low.', [ctl('i', 'Input', ['0', '1'], 'in')], (v, power) => {
  const inHigh = v.i === 1;
  const outHigh = power && !inHigh;
  return { panel: tswitch({ bat: '5 V', load: { kind: 'resistor', id: 'l', label: `out = ${outHigh ? '1' : '0'}`, tone: outHigh ? 'active' : 'muted' }, input: SW(inHigh, { id: 'in', label: `in = ${v.i}` }), baseMA: power && inHigh ? 0.4 : 0, loadMA: power && inHigh ? 5 : 0, tone: power && inHigh ? 'active' : undefined }), readouts: [readout('input', String(v.i)), readout('output', outHigh ? '1' : '0', 'compare')], note: inHigh ? 'Input high turns the transistor on, which pulls the output down to 0 V: a 0.' : 'Input low leaves the transistor off, so the resistor pulls the output up to 5 V: a 1. This is a NOT gate.' };
});

export const transistors: Chapter = {
  id: 'transistors',
  title: 'Transistors',
  blurb: 'The part that changed everything: a small current controlling a big one.',
  lessons: [
    { id: 'transistor-control', title: 'Current control', summary: 'A small base current lets a much larger current flow', points: ['A bipolar transistor has three legs: base, collector and emitter.', 'Current into the base, even a tiny one, lets a much bigger current flow from collector to emitter.', 'Turn the base current up and the collector current rises with it, until the transistor is fully on.'], code: 'Ic = β × Ib (until fully on)', parts: ['npn', 'led', 'resistor'], lab: controlLab, steps: tour(controlLab, [[{ ib: 0 }, 'No base current, no collector current.'], [{ ib: 1 }, '50 µA in the base lets 5 mA through the LED.'], [{ ib: 3 }, '200 µA turns it fully on: 20 mA, limited by the LED’s resistor.']]) },
    { id: 'transistor-switch', title: 'A current switch', summary: 'Use a tiny switch, or a chip pin, to control a big load', points: ['Used as a switch, a transistor is either fully off or fully on.', 'A small current from a switch, a sensor or a microcontroller pin drives the base. The transistor carries the big current the load needs.', 'Always put a resistor in the base lead to limit the base current.', 'To size it, work out the smallest base current that would do (Ic ÷ β), then give it about five times that. The extra makes sure the transistor turns fully on even if its β is lower than the datasheet says.'], code: 'Rb ≈ (V_in − 0.7) ÷ (5 × Ic ÷ β)', parts: ['npn', 'lamp', 'switch'], lab: switchLab, steps: tour(switchLab, [[{ s: 0 }, 'Base switch off: lamp off.'], [{ s: 1 }, 'Base switch on: under a milliamp in the base switches 150 mA through the lamp.']]) },
    { id: 'transistor-gain', title: 'Current gain', summary: 'The collector current is about β times the base current', points: ['The ratio between collector and base current is the current gain, written β or hFE. For common small transistors it is 100 to 300.', 'This is amplification: a weak signal into the base becomes a strong copy in the collector.', 'Gain varies between individual transistors and with temperature, so good circuits do not depend on its exact value.'], code: 'β = Ic ÷ Ib\n15 mA ÷ 100 µA = 150', parts: ['npn'], lab: gainLab, steps: tour(gainLab, [[{ ib: 0 }, '10 µA in, 1.5 mA out.'], [{ ib: 2 }, '100 µA in, 15 mA out. Always about 150 times.']]) },
    { id: 'npn-pnp', title: 'NPN and PNP', summary: 'Two mirror-image types: one switches on with a high base, the other with a low one', points: ['An NPN transistor turns on when its base is pulled above its emitter, which usually sits at 0 V. It switches the 0 V side of a load.', 'A PNP is the mirror image. Its emitter sits at +, and it turns on when the base is pulled below that. It switches the + side.', 'In the symbol, the arrow on the emitter points out for NPN and in for PNP.'], parts: ['npn', 'pnp'], lab: npnPnpLab, steps: tour(npnPnpLab, [[{ t: 0, b: 0 }, 'NPN with its base pulled high: on.'], [{ t: 1, b: 0 }, 'PNP with its base high: off.'], [{ t: 1, b: 1 }, 'PNP with its base pulled low: on.']]) },
    { id: 'darlington', title: 'Touch switch', summary: 'Two transistors chained together multiply their gains', points: ['A Darlington pair feeds the output of one transistor into the base of a second. The gains multiply: 100 × 100 = 10,000.', 'That is enough to sense the few microamps that flow through your finger when you touch two contacts.', 'Darlington pairs come ready-made in one package, handy for driving motors and relays from weak signals.'], code: 'β_total ≈ β₁ × β₂ = 10,000', parts: ['npn', 'led'], lab: touchLab, steps: tour(touchLab, [[{ t: 0 }, 'Nothing touching: off.'], [{ t: 1 }, 'A finger across the pads: a few microamps, amplified ten thousand times.']]) },
    { id: 'transistor-not', title: 'Turn it round: NOT', summary: 'A transistor and a resistor invert a signal', points: ['Put the load resistor on the collector and take the output from the collector itself.', 'Input high turns the transistor on, which drags the output down to 0 V. Input low leaves it off, and the resistor pulls the output up.', 'Output is always the opposite of input. That is a NOT gate, the simplest building block of digital logic.'], code: 'out = NOT in', parts: ['npn', 'gate'], lab: notLab, steps: tour(notLab, [[{ i: 0 }, 'Input 0: transistor off, output pulled up to 1.'], [{ i: 1 }, 'Input 1: transistor on, output pulled down to 0.']]) },
  ],
};

