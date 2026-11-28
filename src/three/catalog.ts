import { pi, uno } from './boards';
import { Builder, type Model, type V3 } from './geo';
import * as P from './parts';

export type ModelDef = {
  key: string;
  name: string;
  kind: 'Boards' | 'Breadboard and power' | 'Components' | 'Circuits';
  blurb: string;
  /** Label for the on/off switch, if the model has one. */
  toggle?: string;
  build: (on: boolean) => Model;
  yaw?: number;
  el?: number;
  /** Start zoomed in on this point. */
  focus?: V3;
  zoom?: number;
};

const mk = (f: (b: Builder) => void) => () => {
  const b = new Builder();
  f(b);
  return b.done();
};
const mkOn = (f: (b: Builder, on: boolean) => void) => (on: boolean) => {
  const b = new Builder();
  f(b, on);
  return b.done();
};

function blinkScene(b: Builder, on: boolean) {
  const u = uno(b, { on: true, l13: on, callouts: false });
  const bb = P.breadboard(b, 82, 0, 0, false);
  P.jumper(b, u.d(13), bb.hole(8, 'a'), '#f5c518', 10, 'wires');
  P.jumper(b, u.gnd, bb.rail('bottom', '-', 1), '#3a3a3d', 12, 'wires');
  P.resistorAt(b, bb.hole(8, 'c'), bb.hole(13, 'c'), 220, 'res');
  P.ledAt(b, bb.hole(13, 'e'), bb.hole(14, 'e'), 'red', on, 'led');
  P.jumper(b, bb.hole(14, 'a'), bb.rail('bottom', '-', 13), '#3a3a3d', 5, 'wires');
  const h = (c: number, r: string) => bb.hole(c, r);
  b.callout('wires', 'Pin 13 and GND', [52, 51, 15], 'The yellow jumper carries pin 13 to the breadboard; the black one connects GND to the − rail.');
  b.callout('res', '220 Ω resistor', [h(10, 'c')[0] + 1.3, h(10, 'c')[1], 12], 'In strip 8 with the yellow wire, and strip 13 with the LED’s long leg. It limits the current to about 14 mA.');
  b.callout('led', 'LED', [h(13, 'e')[0] + 1.3, h(13, 'e')[1], 24], 'Long leg in strip 13, short leg in strip 14, which runs to the − rail.');
}

function piScene(b: Builder, on: boolean) {
  const p = pi(b, 5, { callouts: false });
  const bb = P.breadboard(b, 98, 0, 0, false);
  P.jumper(b, p.gpio(11), bb.hole(15, 'j'), '#f5c518', 10, 'wires');
  P.resistorAt(b, bb.hole(15, 'h'), bb.hole(20, 'h'), 220, 'res');
  P.ledAt(b, bb.hole(20, 'f'), bb.hole(21, 'f'), 'green', on, 'led');
  P.jumper(b, bb.hole(21, 'j'), bb.rail('top', '-', 18), '#3a3a3d', 5, 'wires');
  P.jumper(b, p.gpio(9), bb.rail('top', '-', 1), '#3a3a3d', 14, 'wires');
  P.jumper(b, p.gpio(3), bb.hole(6, 'j'), '#38bdf8', 12, 'wires');
  const c6 = bb.hole(6, 'e');
  const c8 = bb.hole(8, 'f');
  P.buttonAt(b, [(c6[0] + c8[0]) / 2, (c6[1] + c8[1]) / 2, c6[2]], on, 'button');
  P.jumper(b, bb.hole(8, 'a'), bb.rail('bottom', '-', 4), '#3a3a3d', 4, 'wires');
  P.jumper(b, bb.rail('bottom', '-', 0), bb.rail('top', '-', 0), '#3a3a3d', 4, 'wires');
  b.callout('wires', 'GPIO17, GPIO2 and GND', [60, 52, 20], 'Yellow: GPIO17 (pin 11) to the LED side. Blue: GPIO2 (pin 3) to the button. Black: GND (pin 9) to the − rails.');
  b.callout('button', 'Button', [(c6[0] + c8[0]) / 2, (c6[1] + c8[1]) / 2, 14], 'Straddles the channel. Pressing it pulls GPIO2 to GND; gpiozero sees a press.');
  b.callout('led', 'LED and resistor', [bb.hole(20, 'f')[0] + 1.3, bb.hole(20, 'f')[1], 24], 'GPIO17 → 220 Ω → LED → GND. 3.3 V gives about 6 mA.');
}

export const models: ModelDef[] = [
  { key: 'uno', name: 'Arduino Uno', kind: 'Boards', blurb: 'A microcontroller board: runs one sketch, instantly, with 5 V pins.', toggle: 'Blink pin 13', build: mkOn((b, on) => uno(b, { on: true, l13: on })), yaw: -0.5, el: 0.85 },
  { key: 'pi4', name: 'Raspberry Pi 4', kind: 'Boards', blurb: 'A full computer on one board, running Linux, with 3.3 V GPIO pins.', build: mk((b) => pi(b, 4)), yaw: -0.5, el: 0.85 },
  { key: 'pi5', name: 'Raspberry Pi 5', kind: 'Boards', blurb: 'Two to three times faster than a Pi 4, with a power button and PCIe.', build: mk((b) => pi(b, 5)), yaw: -0.5, el: 0.85 },
  { key: 'breadboard', name: 'Breadboard', kind: 'Breadboard and power', blurb: 'Push parts in to connect them, no soldering. Tap a label to see what is joined.', build: mk((b) => P.breadboard(b)), yaw: -0.25, el: 0.95 },
  { key: 'battery9v', name: '9 V battery', kind: 'Breadboard and power', blurb: 'A compact 9 V supply with snap terminals.', build: mk(P.battery9v), yaw: -0.6, el: 0.45 },
  { key: 'aa', name: '2 × AA battery pack', kind: 'Breadboard and power', blurb: 'Two 1.5 V cells in series: 3 V.', build: mk(P.aaPack), yaw: -0.5, el: 0.7 },
  { key: 'meter', name: 'Multimeter', kind: 'Breadboard and power', blurb: 'Measures volts, amps and ohms.', build: mk(P.meter), yaw: -0.3, el: 1.0 },
  { key: 'resistor', name: 'Resistor', kind: 'Components', blurb: 'Limits current. The bands give its value: this one is 220 Ω.', build: mk((b) => P.resistor(b, 220)), yaw: -0.4, el: 0.55 },
  { key: 'led', name: 'LED', kind: 'Components', blurb: 'Lights when current flows from the long leg to the short leg.', toggle: 'Light up', build: mkOn((b, on) => P.led(b, on)), yaw: -0.5, el: 0.35 },
  { key: 'button', name: 'Push button', kind: 'Components', blurb: 'A tactile switch that connects only while pressed.', toggle: 'Press', build: mkOn(P.button), yaw: -0.5, el: 0.6 },
  { key: 'switch', name: 'Slide switch', kind: 'Components', blurb: 'Stays where you put it.', toggle: 'Switch on', build: mkOn(P.slideSwitch), yaw: -0.5, el: 0.5 },
  { key: 'pot', name: 'Potentiometer', kind: 'Components', blurb: 'A knob that sets a resistance, or a voltage between its outer legs.', build: mk(P.pot), yaw: -0.5, el: 0.55 },
  { key: 'cap', name: 'Electrolytic capacitor', kind: 'Components', blurb: 'Stores charge. Polarised: mind the stripe.', build: mk(P.capacitor), yaw: -0.8, el: 0.4 },
  { key: 'diode', name: 'Diode', kind: 'Components', blurb: 'A one-way valve for current.', build: mk((b) => P.diode(b)), yaw: -0.4, el: 0.55 },
  { key: 'zener', name: 'Zener diode', kind: 'Components', blurb: 'Holds a fixed voltage when connected backwards.', build: mk((b) => P.diode(b, true)), yaw: -0.4, el: 0.55 },
  { key: 'npn', name: 'NPN transistor', kind: 'Components', blurb: 'A small current at the base switches a bigger one.', build: mk((b) => P.transistor(b, 'BC547')), yaw: -0.4, el: 0.4 },
  { key: 'pnp', name: 'PNP transistor', kind: 'Components', blurb: 'The mirror image of an NPN, in the same package.', build: mk((b) => P.transistor(b, 'BC557')), yaw: -0.4, el: 0.4 },
  { key: 'hall', name: 'Hall-effect sensor', kind: 'Components', blurb: 'Switches when a magnet comes near.', build: mk((b) => P.transistor(b, 'A3144')), yaw: -0.4, el: 0.4 },
  { key: 'ldr', name: 'Light sensor (LDR)', kind: 'Components', blurb: 'Its resistance drops in bright light.', build: mk((b) => P.ldr(b)), yaw: -0.4, el: 0.7 },
  { key: 'thermistor', name: 'Thermistor', kind: 'Components', blurb: 'Its resistance changes with temperature.', build: mk((b) => P.ldr(b, 'thermistor')), yaw: -0.4, el: 0.5 },
  { key: 'reed', name: 'Reed switch', kind: 'Components', blurb: 'Closed by a magnet.', build: mk(P.reed), yaw: -0.4, el: 0.5 },
  { key: 'lamp', name: 'Lamp', kind: 'Components', blurb: 'A filament bulb.', toggle: 'Light up', build: mkOn(P.lamp), yaw: -0.4, el: 0.35 },
  { key: 'buzzer', name: 'Buzzer', kind: 'Components', blurb: 'Beeps. Passive ones play tones.', build: mk(P.buzzer), yaw: -0.4, el: 0.6 },
  { key: 'motor', name: 'DC motor', kind: 'Components', blurb: 'Spins when current flows; reverse it to reverse.', build: mk(P.motor), yaw: -0.6, el: 0.45 },
  { key: 'servo', name: 'Servo (SG90)', kind: 'Components', blurb: 'Turns to an angle you choose.', build: mk(P.servo), yaw: -0.6, el: 0.5 },
  { key: 'ultrasonic', name: 'Ultrasonic sensor', kind: 'Components', blurb: 'HC-SR04: measures distance with echoes.', build: mk(P.ultrasonic), yaw: -0.2, el: 0.75 },
  { key: '555', name: '555 timer', kind: 'Components', blurb: 'An 8-pin chip for timing and tones.', build: mk((b) => P.dip(b, 'NE555', 8)), yaw: -0.5, el: 0.65 },
  { key: 'opamp', name: 'Op-amp', kind: 'Components', blurb: 'Two amplifiers in one 8-pin chip.', build: mk((b) => P.dip(b, 'LM358', 8)), yaw: -0.5, el: 0.65 },
  { key: 'gate', name: 'Logic gate chip', kind: 'Components', blurb: 'Four AND gates in a 14-pin chip.', build: mk((b) => P.dip(b, '74HC08', 14)), yaw: -0.5, el: 0.65 },
  { key: 'seg7', name: '7-segment display', kind: 'Components', blurb: 'Seven LED bars that draw a digit.', toggle: 'Light up', build: mkOn((b, on) => P.seg7(b, 'abcdg', on)), yaw: -0.3, el: 0.9 },
  { key: 'blink-uno', name: 'Blink on a breadboard', kind: 'Circuits', blurb: 'Pin 13 → 220 Ω → LED → GND, wired on a breadboard.', toggle: 'Pin 13 HIGH', build: mkOn(blinkScene), yaw: -0.3, el: 0.9, focus: [100, 26, 6], zoom: 1.7 },
  { key: 'pi-button', name: 'Pi: button and LED', kind: 'Circuits', blurb: 'A button on GPIO2 and an LED on GPIO17, as in the gpiozero lessons.', toggle: 'Press button', build: mkOn(piScene), yaw: -0.3, el: 0.9, focus: [112, 28, 6], zoom: 1.6 },
];

export const modelFor = (key: string) => models.find((m) => m.key === key);

/** Component-library keys that have a 3D model. */
export const componentModel: Record<string, string> = {
  battery: 'battery9v',
  switch: 'switch',
  button: 'button',
  lamp: 'lamp',
  resistor: 'resistor',
  pot: 'pot',
  led: 'led',
  diode: 'diode',
  zener: 'zener',
  cap: 'cap',
  meter: 'meter',
  npn: 'npn',
  pnp: 'pnp',
  ldr: 'ldr',
  thermistor: 'thermistor',
  reed: 'reed',
  hall: 'hall',
  opamp: 'opamp',
  '555': '555',
  gate: 'gate',
  seg7: 'seg7',
  buzzer: 'buzzer',
};
