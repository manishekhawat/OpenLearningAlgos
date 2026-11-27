import type { Chapter } from '../../engine/types';
import { BAT, chipCircuit, ctl, fmtR, fmtV, lab, LEDHEX, loop, P, R, readout, tour, tswitch } from './ckt';

const LIGHT = ['sunlight', 'room light', 'dusk', 'dark'];
const LDR_R = [300, 2000, 20000, 500000];
const divOut = (top: number, bottom: number, v = 9) => (v * bottom) / (top + bottom);

const ldrLab = lab('Change the light level and read the LDR’s resistance and the divider output.', [ctl('l', 'Light', LIGHT, 'ldr', 1)], (v, power) => {
  const r = LDR_R[v.l];
  const out = power ? divOut(10000, r) : 0;
  return {
    panel: loop({ bat: BAT(9), right: [R('10 kΩ'), P('ldr', { id: 'ldr', label: fmtR(r), tone: 'active' })], mA: power ? (9 / (10000 + r)) * 1000 : 0, extra: [{ kind: 'node', id: 'n', at: [9, 3], tone: 'compare' }, { kind: 'text', id: 't', at: [6.6, 3.1], text: `out ${fmtV(out)}`, tone: 'compare' }] }),
    readouts: [readout('LDR', fmtR(r)), readout('output', fmtV(out), 'compare')],
    note: `In ${LIGHT[v.l]} the LDR is about ${fmtR(r)}, so the middle of the divider sits at ${fmtV(out)}. Darker means more resistance, so a higher voltage.`,
  };
});

const nightLab = lab('Make it darker. When the LDR’s resistance climbs, the transistor turns the light on.', [ctl('l', 'Light', LIGHT, 'ldr', 0)], (v, power) => {
  const r = LDR_R[v.l];
  const vb = power ? Math.min(0.75, divOut(10000, r)) : 0;
  const on = power && divOut(10000, r) > 0.7 && v.l >= 2;
  return {
    panel: tswitch({ bat: '9 V', load: { kind: 'led', id: 'l', glow: on ? 1 : 0, color: LEDHEX.white, label: on ? 'on' : 'off' }, input: R('10 kΩ'), pull: P('ldr', { id: 'ldr', label: fmtR(r) }), baseMA: power ? 0.4 : 0, loadMA: on ? 20 : 0, tone: on ? 'active' : undefined, baseLabel: v.l >= 2 ? '> 0.7 V' : '< 0.7 V' }),
    readouts: [readout('LDR', fmtR(r)), readout('base', v.l >= 2 ? 'above 0.7 V' : 'below 0.7 V', 'compare'), readout('light', on ? 'on' : 'off', on ? 'active' : undefined)],
    note: on ? 'In the dark the LDR’s high resistance lets the base voltage rise past 0.7 V, and the light comes on.' : 'In daylight the LDR’s low resistance holds the base near 0 V, so the transistor stays off.',
  };
});

const TEMPS = ['0 °C', '25 °C', '50 °C', '80 °C'];
const NTC = [32000, 10000, 3600, 1200];
const thermLab = lab('Warm the thermistor and watch its resistance fall.', [ctl('t', 'Temperature', TEMPS, 'th', 1)], (v, power) => {
  const r = NTC[v.t];
  const out = power ? divOut(10000, r) : 0;
  return {
    panel: loop({ bat: BAT(9), right: [R('10 kΩ'), P('thermistor', { id: 'th', label: fmtR(r), tone: v.t >= 2 ? 'swap' : 'active' })], mA: power ? (9 / (10000 + r)) * 1000 : 0, extra: [{ kind: 'node', id: 'n', at: [9, 3], tone: 'compare' }, { kind: 'text', id: 'tx', at: [6.6, 3.1], text: `out ${fmtV(out)}`, tone: 'compare' }] }),
    readouts: [readout('temperature', TEMPS[v.t]), readout('NTC', fmtR(r)), readout('output', fmtV(out), 'compare')],
    note: `At ${TEMPS[v.t]} this 10 kΩ NTC thermistor is ${fmtR(r)}. Hotter means lower resistance, so the divider output falls.`,
  };
});

const reedLab = lab('Bring the magnet near the reed switch.', [ctl('m', 'Magnet', ['far away', 'close'], 'reed')], (v, power) => {
  const on = power && v.m === 1;
  return { panel: loop({ bat: BAT(9), top: [P('reed', { id: 'reed', on: v.m === 1, label: v.m ? 'magnet near' : 'no magnet', tone: v.m ? 'active' : undefined }), R('470 Ω')], right: [{ kind: 'led', id: 'l', glow: on ? 1 : 0, color: LEDHEX.green }], mA: on ? 14 : 0 }), readouts: [readout('reeds', v.m ? 'touching' : 'apart'), readout('LED', on ? 'on' : 'off', on ? 'active' : undefined)], note: v.m ? 'The magnet pulls the two reeds together inside their glass tube, closing the circuit.' : 'Without a magnet the springy reeds sit apart. Door alarms use exactly this.' };
});

const heatLab = lab('Heat the thermistor. Past a set temperature, the buzzer sounds.', [ctl('t', 'Temperature', TEMPS, 'th', 1)], (v, power) => {
  const hot = v.t >= 2;
  const on = power && hot;
  return {
    panel: tswitch({ bat: '9 V', load: { kind: 'buzzer', id: 'bz', on, label: on ? 'beeping' : 'quiet' }, input: P('thermistor', { id: 'th', label: fmtR(NTC[v.t]) }), pull: R('4.7 kΩ'), baseMA: power ? 0.3 : 0, loadMA: on ? 25 : 0, tone: on ? 'active' : undefined, baseLabel: hot ? '> 0.7 V' : '< 0.7 V' }),
    readouts: [readout('temperature', TEMPS[v.t]), readout('alarm', on ? 'sounding' : 'quiet', on ? 'swap' : 'done')],
    note: hot ? 'Hot: the thermistor’s resistance has dropped, so the base rises above 0.7 V and the buzzer sounds.' : 'Cool: the thermistor’s high resistance keeps the base voltage too low to switch on.',
  };
});

const setLab = lab('Turn the knob to choose how dark it must get before the light comes on.', [ctl('k', 'Sensitivity knob', ['low', 'medium', 'high'], 'pot', 1), ctl('l', 'Light', LIGHT, undefined, 2)], (v, power) => {
  const threshold = [3, 2, 1][v.k];
  const on = power && v.l >= threshold;
  return {
    panel: tswitch({ bat: '9 V', load: { kind: 'led', id: 'l', glow: on ? 1 : 0, color: LEDHEX.white }, input: P('pot', { id: 'pot', label: ['low', 'medium', 'high'][v.k] }), pull: P('ldr', { label: fmtR(LDR_R[v.l]) }), baseMA: power ? 0.3 : 0, loadMA: on ? 20 : 0, tone: on ? 'active' : undefined }),
    readouts: [readout('switches on at', LIGHT[threshold]), readout('now', LIGHT[v.l]), readout('light', on ? 'on' : 'off', on ? 'active' : undefined)],
    note: `Replacing the fixed resistor with a potentiometer moves the switching point. At ${['low', 'medium', 'high'][v.k]} sensitivity it turns on at ${LIGHT[threshold]}.`,
  };
});

const hallLab = lab('Move the magnet towards the Hall sensor chip.', [ctl('m', 'Magnet', ['far away', 'south pole close'])], (v, power) => {
  const on = power && v.m === 1;
  return {
    panel: chipCircuit({ chip: 'HALL', ins: [{ label: v.m ? 'field' : 'no field', high: v.m === 1, part: { kind: 'resistor', label: '10 kΩ pull-up', side: 1 } }], out: on, outLabel: on ? 'detected' : 'none', outColor: LEDHEX.blue }),
    readouts: [readout('field', v.m ? 'strong' : 'none'), readout('output', on ? 'switched' : 'idle', on ? 'active' : undefined)],
    note: on ? 'The magnetic field pushes the moving charges inside the chip sideways, creating a tiny voltage. Built-in electronics turn that into a clean on/off output.' : 'No field: the output stays idle. No moving parts and nothing to wear out.',
  };
});

export const sensors: Chapter = {
  id: 'sensors',
  title: 'Sensors',
  blurb: 'Parts that react to light, heat and magnets, and circuits that act on what they sense.',
  lessons: [
    { id: 'ldr-meter', title: 'Light sensor', summary: 'An LDR’s resistance falls as light rises; a divider turns that into a voltage', points: ['A light-dependent resistor (LDR) has a high resistance in the dark and a low one in bright light.', 'A circuit cannot read resistance directly, so put the LDR in a voltage divider. The middle voltage then rises and falls with the light.', 'That voltage can drive a transistor, a comparator or a microcontroller input.'], code: 'Vout = 9 × R_ldr ÷ (10k + R_ldr)', parts: ['ldr', 'resistor'], lab: ldrLab, steps: tour(ldrLab, [[{ l: 0 }, 'Bright sunlight: the LDR is just a few hundred ohms, so the output is low.'], [{ l: 2 }, 'At dusk it climbs to about 20 kΩ.'], [{ l: 3 }, 'In the dark, half a megohm: the output is close to 9 V.']]) },
    { id: 'night-light', title: 'Night light', summary: 'An LDR and a transistor switch a light on when it gets dark', points: ['Put the LDR at the bottom of a divider and connect the middle to a transistor’s base.', 'In daylight the LDR’s low resistance holds the base below 0.7 V: off. In the dark its resistance rises, the base voltage climbs past 0.7 V, and the transistor turns the LED on.', 'Street lights and garden lamps work exactly this way.'], parts: ['ldr', 'npn', 'led'], lab: nightLab, steps: tour(nightLab, [[{ l: 0 }, 'Daylight: the LED stays off.'], [{ l: 2 }, 'Dusk: the base rises past 0.7 V and the LED comes on.'], [{ l: 3 }, 'Dark: fully on.']]) },
    { id: 'thermistor', title: 'Temperature sensor', summary: 'A thermistor’s resistance changes with temperature', points: ['An NTC thermistor lowers its resistance as it warms up. A 10 kΩ type is 10 kΩ at 25 °C.', 'In a divider, temperature becomes a voltage you can measure or act on.', 'The response is not a straight line, so precise thermometers use a formula or a lookup table to convert it.'], code: 'NTC 10 kΩ: 0 °C ≈ 32 kΩ, 25 °C = 10 kΩ, 50 °C ≈ 3.6 kΩ', parts: ['thermistor', 'resistor'], lab: thermLab, steps: tour(thermLab, [[{ t: 0 }, 'At 0 °C: 32 kΩ.'], [{ t: 1 }, 'At 25 °C: 10 kΩ, matching the top resistor, so the output is half: 4.5 V.'], [{ t: 3 }, 'At 80 °C: about 1.2 kΩ, and the output drops below 1 V.']]) },
    { id: 'reed', title: 'Reed switch', summary: 'A magnet closes the switch without touching it', points: ['A reed switch is two thin springy metal strips sealed in a glass tube.', 'A magnet nearby magnetises the strips so they attract and touch, closing the circuit.', 'Sealed from dust and moisture and needing no contact, they are used in door alarms, bike speedometers and liquid-level floats.'], parts: ['reed', 'led'], lab: reedLab, steps: tour(reedLab, [[{ m: 0 }, 'No magnet: the reeds are apart.'], [{ m: 1 }, 'Magnet close: they snap together and the LED lights.']]) },
    { id: 'heat-alarm', title: 'Heat alarm', summary: 'A thermistor at the top of the divider turns a buzzer on when hot', points: ['Swap the positions: thermistor at the top of the divider, fixed resistor at the bottom.', 'When it heats up, the thermistor’s resistance drops, so the middle voltage rises and switches the transistor on.', 'The transistor drives a buzzer that sounds above the set temperature.'], parts: ['thermistor', 'npn', 'buzzer'], lab: heatLab, steps: tour(heatLab, [[{ t: 1 }, 'Room temperature: quiet.'], [{ t: 2 }, 'At 50 °C the base passes 0.7 V and the buzzer sounds.']]) },
    { id: 'night-set', title: 'Adjustable night light', summary: 'A potentiometer sets how dark it must be', points: ['A fixed resistor gives one fixed switching point. Replace it with a potentiometer and you can tune it.', 'Turning the knob changes the ratio of the divider, so the base reaches 0.7 V at a different light level.', 'Almost every sensor circuit has an adjustment like this.'], parts: ['pot', 'ldr', 'npn'], lab: setLab, steps: tour(setLab, [[{ k: 0, l: 2 }, 'Low sensitivity: at dusk the light stays off; it waits for full darkness.'], [{ k: 2, l: 2 }, 'Turn the knob to high and it switches on already at dusk.']]) },
    { id: 'hall', title: 'Hall-effect sensor', summary: 'A chip that detects magnetic fields with no moving parts', points: ['A Hall-effect sensor is a small chip. A magnetic field across it pushes the current inside sideways, creating a tiny voltage.', 'Switch-type Hall sensors amplify that and give a clean on/off output, usually needing a pull-up resistor.', 'They measure wheel speed, detect a closed lid, and position brushless motors in drones and fans.'], parts: ['hall', 'resistor', 'led'], lab: hallLab, steps: tour(hallLab, [[{ m: 0 }, 'No magnet: the output is idle.'], [{ m: 1 }, 'Bring a magnet close: the output switches and the LED lights.']]) },
  ],
};
