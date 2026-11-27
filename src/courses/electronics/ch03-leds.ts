import type { Chapter, TwoPart } from '../../engine/types';
import { BAT, branches, ctl, fmtA, fmtR, fmtV, glowOf, lab, LAMP, LEDHEX, ledLoop, ledMA, loop, P, R, readout, tour, VF } from './ckt';

const COLS = ['red', 'yellow', 'green', 'blue', 'white'];

const polarityLab = lab('Tap the LED to turn it round.', [ctl('d', 'LED', ['right way', 'reversed'], 'led')], (v, power) => {
  const rev = v.d === 1;
  const { panel, i } = ledLoop(3, 220, 'red', { power, reversed: rev });
  return { panel, readouts: [readout('current', fmtA(i), rev ? 'swap' : 'compare'), readout('LED', rev ? 'blocking' : 'lit')], note: rev ? 'Backwards, the LED blocks current completely, so it stays dark. Nothing is damaged at this low voltage.' : 'Long leg towards +: current flows and the LED lights. (3 V − 2 V) ÷ 220 Ω ≈ 4.5 mA.' };
});

const coloursLab = lab('Swap the LED colour. Each colour needs a different voltage before it lights.', [ctl('c', 'Colour', COLS, 'led')], (v, power) => {
  const c = COLS[v.c];
  const { panel, i } = ledLoop(3.3, 47, c, { power });
  return { panel, readouts: [readout('forward voltage', `${VF[c]} V`), readout('current', fmtA(i), 'compare')], note: `${c} needs about ${VF[c]} V. From 3.3 V that leaves ${fmtV(Math.max(0, 3.3 - VF[c]))} for the resistor, so ${fmtA(i)} flows.${VF[c] >= 3 ? ' Blue and white barely light from 3.3 V.' : ''}` };
});

const burnLab = lab('Choose the resistor. Go too low and the LED burns out.', [ctl('r', 'Resistor', ['none', '47 Ω', '150 Ω', '330 Ω', '1 kΩ'], 'r', 3)], (v, power) => {
  const r = [0.5, 47, 150, 330, 1000][v.r];
  const want = power ? ledMA(9, r, 2) : 0;
  const { panel, i, burnt } = ledLoop(9, r, 'red', { power, rLabel: v.r === 0 ? 'wire' : undefined });
  return { panel, readouts: [readout('would flow', fmtA(want), want > 35 ? 'swap' : 'compare'), readout('LED limit', '≈ 20–30 mA'), readout('state', burnt ? 'burnt out' : i ? 'safe' : 'off', burnt ? 'swap' : 'done')], note: burnt ? `With ${v.r === 0 ? 'no resistor' : fmtR(r)}, about ${fmtA(want)} would flow. The LED overheats in a flash and goes dark for good.` : power ? `${fmtR(r)} keeps the current to ${fmtA(i)}: bright and safe.` : 'Power is off.' };
});

const diodeLab = lab('Turn the diode round, and notice the small voltage it always takes.', [ctl('d', 'Diode', ['forward', 'reversed'], 'd')], (v, power) => {
  const rev = v.d === 1;
  const on = power && !rev;
  const panel = loop({ bat: BAT(6), top: [P('diode', { id: 'd', label: rev ? 'reversed' : '0.7 V drop', tone: rev ? 'swap' : 'active' })], right: [LAMP(on ? 0.85 : 0, { label: on ? '5.3 V' : '0 V' })], mA: on ? 180 : 0 });
  if (rev) {
    const d = panel.parts.find((p) => p.id === 'd') as TwoPart;
    [d.a, d.b] = [d.b, d.a];
  }
  return { panel, readouts: [readout('diode drop', on ? '0.7 V' : rev ? '6 V' : '0 V'), readout('lamp', on ? '5.3 V' : '0 V')], note: rev ? 'Reversed, the diode blocks current entirely. It acts like a one-way valve.' : 'Forward, current flows but the diode always takes about 0.7 V, so the lamp gets 5.3 V.' };
});

const zenerLab = lab('Raise the supply. The zener holds the output at 5.1 V.', [ctl('v', 'Supply', ['4 V', '6 V', '9 V', '12 V'], 'bat', 2)], (v, power) => {
  const V = [4, 6, 9, 12][v.v];
  const out = power ? Math.min(V, 5.1) : 0;
  const i = power ? (Math.max(0, V - out) / 330) * 1000 : 0;
  const panel = loop({ bat: BAT(V), top: [R('330 Ω')], right: [P('zener', { id: 'z', label: '5.1 V zener', tone: V > 5.1 && power ? 'active' : 'muted' })], mA: V > 5.1 ? i : 0, extra: [{ kind: 'text', id: 't', at: [6.4, 3.1], text: `out ${fmtV(out)}`, tone: 'compare' }] });
  const z = panel.parts.find((p) => p.id === 'z') as TwoPart;
  [z.a, z.b] = [z.b, z.a];
  return { panel, readouts: [readout('supply', `${V} V`), readout('output', fmtV(out), 'compare'), readout('resistor takes', fmtV(Math.max(0, V - out)))], note: V <= 5.1 ? 'Below 5.1 V the zener does nothing; the output just follows the supply.' : `Above 5.1 V the zener conducts just enough to hold 5.1 V. The resistor absorbs the other ${fmtV(V - 5.1)}.` };
});

const rectLab = lab('Step through the two halves of the AC cycle.', [ctl('h', 'AC half', ['positive half', 'negative half'])], (v, power) => {
  const neg = v.h === 1;
  const i = power ? 120 : 0;
  const panel = loop({ bat: { kind: 'ac', id: 'bat', label: '9 V AC', side: 1, tone: 'active' }, top: [P('diode', { id: 'd1', label: neg ? 'D2 · D3' : 'D1 · D4', tone: 'active' })], right: [LAMP(i ? 0.85 : 0, { label: 'load' })], mA: i });
  return {
    panel: neg ? { ...panel, wires: panel.wires.map((w, k) => (k === 0 ? { ...w, pts: [...w.pts].reverse() } : w)) } : panel,
    readouts: [readout('source', neg ? 'reversed' : 'forward'), readout('through the load', power ? 'same direction' : '–', 'done')],
    note: neg ? 'On the negative half, the source reverses, but a different pair of diodes steers the current so it still goes the same way through the load.' : 'On the positive half, one pair of diodes in the bridge conducts and current flows through the load.',
  };
});

const seriesLab = lab('Add LEDs in series. Each one needs its own share of the voltage.', [ctl('n', 'LEDs', ['one', 'two', 'three', 'four'], undefined, 1)], (v, power) => {
  const n = v.n + 1;
  const need = n * 2;
  const i = power && 9 > need ? ((9 - need) / 150) * 1000 : 0;
  const leds = Array.from({ length: n }, (_, k) => ({ kind: 'led' as const, id: 'l' + k, glow: glowOf(i), color: LEDHEX.red }));
  return {
    panel: loop({ bat: BAT(9), top: [R('150 Ω')], right: leds.slice(0, 2), bottom: leds.slice(2), mA: i }),
    readouts: [readout('LEDs need', `${need} V`), readout('current', fmtA(i), 'compare')],
    note: 9 > need ? `${n} red LEDs take ${need} V together. The resistor drops the remaining ${9 - need} V.` : `${n} LEDs need ${need} V, more than the 9 V battery gives. None of them light.`,
  };
});

const rgbLab = lab('An RGB LED is three LEDs in one. Switch the channels to mix colours.', [ctl('r', 'Red', ['on', 'off'], 'lr'), ctl('g', 'Green', ['on', 'off'], 'lg', 1), ctl('b', 'Blue', ['on', 'off'], 'lb')], (v, power) => {
  const on = [v.r === 0, v.g === 0, v.b === 0].map((x) => x && power);
  const name = ({ '100': 'red', '010': 'green', '001': 'blue', '110': 'yellow', '101': 'magenta', '011': 'cyan', '111': 'white', '000': 'off' } as Record<string, string>)[on.map((x) => (x ? 1 : 0)).join('')];
  const ch = ['red', 'green', 'blue'];
  return {
    panel: branches({ bat: BAT(5), cols: ch.map((c, k) => [R(''), { kind: 'led', id: 'l' + c[0], glow: on[k] ? 0.9 : 0, color: LEDHEX[c], tone: on[k] ? undefined : 'muted' }]), mA: on.map((x) => (x ? 13 : 0)) }),
    readouts: [readout('you see', name, 'compare')],
    note: `Light mixes by adding: ${name === 'off' ? 'nothing on, nothing seen' : `${ch.filter((_, k) => on[k]).join(' + ')} looks ${name}`}.`,
  };
});

export const leds: Chapter = {
  id: 'leds-diodes',
  title: 'LEDs and diodes',
  blurb: 'Parts that let current through one way only, and the ones that light up when it does.',
  lessons: [
    { id: 'led-polarity', title: 'One way only', summary: 'An LED lights one way round and blocks current the other way', points: ['An LED is a diode: it conducts in one direction only. The longer leg, the anode, goes towards +. The shorter leg, the cathode, sits by the flat edge of the rim and goes towards −.', 'Put it in backwards and it simply blocks the current and stays dark.', 'In the symbol the triangle points the way current can flow, and the bar is the cathode.'], code: 'right way: I = (3 V − 2 V) ÷ 220 Ω ≈ 4.5 mA\nbackwards: I = 0', parts: ['led', 'resistor', 'battery'], lab: polarityLab, steps: tour(polarityLab, [[{ d: 0 }, 'Long leg towards +. Current flows and the LED lights.'], [{ d: 1 }, 'Turn it round. The LED blocks the current and stays dark.']]) },
    { id: 'led-colours', title: 'Colours and volts', summary: 'Each colour needs a different voltage before it turns on', points: ['An LED does nothing until the voltage across it reaches its forward voltage. Then it conducts and glows.', 'The colour sets that voltage: about 2 V for red, 2.2 V for green, 3 V or more for blue and white.', 'So the same circuit drives different colours with different currents. From a low supply, blue and white may barely light.'], code: 'I = (V_supply − V_f) ÷ R\nred: (3.3 − 2.0) ÷ 47 ≈ 28 mA\nblue: (3.3 − 3.0) ÷ 47 ≈ 6 mA', parts: ['led', 'resistor'], lab: coloursLab, steps: tour(coloursLab, [[{ c: 0 }, 'Red needs about 2 V, so plenty of current flows from 3.3 V.'], [{ c: 2 }, 'Green needs a little more, 2.2 V.'], [{ c: 3 }, 'Blue needs 3 V, leaving only 0.3 V for the resistor: a weak glow.']]) },
    { id: 'led-burn', title: 'Too much current', summary: 'Without a resistor, an LED takes far too much current and burns out', points: ['Once an LED is on, its resistance is tiny. Nothing in the LED itself limits the current.', 'Connect it straight to 9 V and hundreds of milliamps try to flow. It heats up and fails in a fraction of a second.', 'A series resistor sets a safe current, usually 10 to 20 mA. Work it out with R = (V_supply − V_f) ÷ I.'], code: 'R = (V − V_f) ÷ I\n(9 − 2) ÷ 0.02 = 350 Ω → use 390 Ω', parts: ['led', 'resistor'], lab: burnLab, steps: tour(burnLab, [[{ r: 3 }, '330 Ω: about 21 mA. Bright and safe.'], [{ r: 2 }, '150 Ω: 47 mA. Too much: this LED burns out.'], [{ r: 0 }, 'No resistor at all: several amps try to flow. Instant failure.']]) },
    { id: 'diode', title: 'The plain diode', summary: 'A one-way valve that always takes about 0.7 V', points: ['A silicon diode lets current flow from its anode to its cathode, marked with a stripe, and blocks it the other way.', 'When it conducts, it always drops about 0.7 V. The rest of the circuit gets what is left.', 'Diodes protect circuits from batteries fitted backwards, turn AC into DC, and absorb voltage spikes from motors and relays.'], code: 'V_lamp = 6 V − 0.7 V = 5.3 V', parts: ['diode', 'lamp'], lab: diodeLab, steps: tour(diodeLab, [[{ d: 0 }, 'Forward: current flows, and the diode takes 0.7 V of the 6 V.'], [{ d: 1 }, 'Reversed: blocked. A diode in series protects a circuit from a battery put in the wrong way.']]) },
    { id: 'zener', title: 'Zener diode', summary: 'Reversed, it holds a steady voltage', points: ['A zener diode is designed to be used backwards. Reversed, it stays off until the voltage reaches its rated value, then conducts to hold it there.', 'With a resistor in series, it becomes a simple voltage regulator: the output stays at, say, 5.1 V even if the supply varies.', 'The resistor takes the extra voltage, so it must be sized to keep the zener’s current and power within limits.'], code: 'V_out = V_z (when V_in > V_z)\nI = (V_in − V_z) ÷ R', parts: ['zener', 'resistor'], lab: zenerLab, steps: tour(zenerLab, [[{ v: 0 }, 'At 4 V the zener is off; the output is 4 V.'], [{ v: 2 }, 'At 9 V the zener conducts and clamps the output to 5.1 V.'], [{ v: 3 }, 'At 12 V, still 5.1 V. The resistor takes the extra 6.9 V.']]) },
    { id: 'rectifier', title: 'Bridge rectifier', summary: 'Four diodes steer AC so current always flows one way through the load', points: ['A bridge rectifier is four diodes arranged in a diamond. However the input swings, two of them conduct and route the current through the load in the same direction.', 'The result is DC that pulses: a series of humps. A capacitor afterwards smooths those humps into a steady voltage.', 'Every phone charger and power adaptor contains this circuit.'], code: 'V_dc peak ≈ V_ac peak − 1.4 V\n(two diodes conduct at a time)', parts: ['diode', 'ac', 'lamp'], lab: rectLab, steps: tour(rectLab, [[{ h: 0 }, 'Positive half of the cycle: one pair of diodes steers current through the load.'], [{ h: 1 }, 'Negative half: the source reverses, the other pair takes over, and the load current keeps its direction.']]) },
    { id: 'led-series', title: 'LEDs in series', summary: 'Chained LEDs add up their forward voltages', points: ['LEDs in series share one current, so they all shine equally, and one resistor is enough.', 'But their forward voltages add: three red LEDs need 6 V before any current flows.', 'Add too many and the supply cannot reach their total, so none light at all.'], code: 'I = (V − n × V_f) ÷ R\n(9 − 2 × 2) ÷ 150 ≈ 33 mA', parts: ['led', 'resistor'], lab: seriesLab, steps: tour(seriesLab, [[{ n: 0 }, 'One red LED needs 2 V.'], [{ n: 2 }, 'Three need 6 V, leaving 3 V for the resistor.'], [{ n: 3 }, 'Four need 8 V. Only 1 V is left, so the current is small and they glow dimly.']]) },
    { id: 'rgb', title: 'RGB colour mixing', summary: 'Red, green and blue LEDs in one package mix into any colour', points: ['An RGB LED holds three tiny LEDs, red, green and blue, side by side under one diffusing cap.', 'Your eye adds the light together. Red and green make yellow, all three make white.', 'Each colour needs its own resistor. Dimming each one separately, with PWM, gives millions of colours.'], code: 'R + G = yellow\nR + B = magenta\nG + B = cyan\nR + G + B = white', parts: ['led', 'resistor'], lab: rgbLab, steps: tour(rgbLab, [[{ r: 0, g: 1, b: 1 }, 'Only red on.'], [{ r: 0, g: 0, b: 1 }, 'Red and green together look yellow.'], [{ r: 0, g: 0, b: 0 }, 'All three: white.']]) },
  ],
};
