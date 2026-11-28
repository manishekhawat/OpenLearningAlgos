import { pi, uno } from './boards';
import { Builder, type Model, type V3 } from './geo';
import { buildScene } from './scene';
import { scenes } from './scenes';
import type { SceneSpec } from '../content/schema';
import * as P from './parts';

export type ModelDef = {
  key: string;
  name: string;
  kind: 'Boards' | 'Breadboard and power' | 'Components' | 'Circuits';
  blurb: string;
  /** Label for the on/off switch, if the model has one. */
  toggle?: string;
  build: (on: boolean, upto?: number) => Model;
  /** Step-by-step build instructions (scenes only). */
  steps?: { text: string; upto: number; part?: string }[];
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
  { key: 'blink-uno', name: 'Blink on a breadboard', kind: 'Circuits', blurb: 'Pin 13 → 220 Ω → LED → GND, wired on a breadboard.', toggle: scenes['blink-uno'].toggle, build: (on) => buildScene(scenes['blink-uno'], on), yaw: -0.3, el: 0.9, focus: [100, 26, 6], zoom: 1.7 },
  { key: 'pi-button', name: 'Pi: button and LED', kind: 'Circuits', blurb: 'A button on GPIO2 and an LED on GPIO17, as in the gpiozero lessons.', toggle: scenes['pi-button'].toggle, build: (on) => buildScene(scenes['pi-button'], on), yaw: -0.3, el: 0.9, focus: [112, 28, 6], zoom: 1.6 },
];

export const modelFor = (key: string) => models.find((m) => m.key === key);

/** A workbench entry for a scene that came from a content pack. */
export function sceneDef(key: string, name: string, scene: SceneSpec): ModelDef {
  return { key, name, kind: 'Circuits', blurb: '', toggle: scene.toggle, steps: scene.steps, build: (on, upto) => buildScene(scene, on, upto), yaw: scene.yaw ?? -0.3, el: scene.el ?? 0.9, focus: scene.focus, zoom: scene.zoom };
}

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
