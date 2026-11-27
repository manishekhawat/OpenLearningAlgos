import type { Part } from '../../engine/types';

export type Component = {
  key: string;
  name: string;
  /** One line: what it is for. */
  what: string;
  /** A short paragraph: how it behaves. */
  how: string;
  /** A practical tip for using it. */
  tip: string;
  /** How the symbol is drawn, on a 4 × 2 canvas. */
  symbol: Part[];
};

const two = (kind: Extract<Part, { a: unknown }>['kind'], extra: Record<string, unknown> = {}): Part[] => [{ kind, id: 's', a: [1, 1], b: [3, 1], ...extra } as Part];

export const components: Component[] = [
  { key: 'battery', name: 'Battery', what: 'Supplies the push (voltage) that drives current round a circuit.', how: 'Chemicals inside move charge from one terminal to the other, keeping the + terminal at a higher voltage. The long plate in the symbol is +.', tip: 'Never connect + straight to − with a wire. The huge current heats the battery fast.', symbol: two('battery') },
  { key: 'switch', name: 'Switch', what: 'Opens or closes a gap in the circuit.', how: 'A slide or toggle switch stays where you put it. Closed, current flows; open, the loop is broken.', tip: 'Switches are rated for a maximum current. Small slide switches handle a few hundred milliamps.', symbol: two('switch', { on: false }) },
  { key: 'button', name: 'Push button', what: 'Closes the circuit only while pressed.', how: 'A spring pushes the contacts apart again when you let go. This is called momentary action.', tip: 'Four-leg tactile buttons have legs joined in pairs; check which pairs before wiring.', symbol: two('button', { on: false }) },
  { key: 'lamp', name: 'Lamp', what: 'Turns current into light and a lot of heat.', how: 'A thin filament glows white-hot as current flows through it. It works either way round.', tip: 'Filament lamps draw far more current than LEDs.', symbol: two('lamp', { glow: 0.6 }) },
  { key: 'resistor', name: 'Resistor', what: 'Limits current and sets voltages.', how: 'It opposes current by a fixed amount, measured in ohms. The voltage across it equals current × resistance.', tip: 'Coloured bands give the value. Check it with a multimeter if unsure.', symbol: two('resistor') },
  { key: 'pot', name: 'Potentiometer', what: 'A resistor you can adjust by turning a knob.', how: 'A wiper slides along a resistive track, so the resistance from one end to the wiper changes smoothly.', tip: 'Wire the ends to + and 0 V and take the output from the middle leg for an adjustable voltage.', symbol: two('pot') },
  { key: 'led', name: 'LED', what: 'Light-emitting diode: a small, efficient light that only works one way round.', how: 'It conducts once the voltage across it reaches its forward voltage (about 2 V for red, 3 V for blue or white), then emits light.', tip: 'Always use a resistor in series. The long leg goes towards +.', symbol: two('led', { glow: 1, color: '#ef4444' }) },
  { key: 'diode', name: 'Diode', what: 'A one-way valve for current.', how: 'Current flows from the anode to the cathode (the striped end) once about 0.7 V is across it, and is blocked the other way.', tip: 'Use one across a relay or motor to protect against voltage spikes.', symbol: two('diode') },
  { key: 'zener', name: 'Zener diode', what: 'A diode that holds a fixed voltage when reversed.', how: 'Reverse biased, it stays off until its breakdown voltage, then conducts and holds that voltage steady.', tip: 'Always pair it with a resistor to limit the current.', symbol: two('zener') },
  { key: 'cap', name: 'Capacitor', what: 'Stores a small amount of charge, like a tiny fast rechargeable tank.', how: 'Two plates separated by an insulator. It charges up through a resistor over a time set by R × C, and can release it again.', tip: 'Electrolytic capacitors have a + leg; reversing them can damage them.', symbol: two('cap', { fill: 0.6 }) },
  { key: 'meter', name: 'Multimeter', what: 'Measures volts, amps and ohms.', how: 'For volts it goes across a part; for amps it goes into the loop; for ohms the part must be unpowered.', tip: 'Move the red lead back to the V socket after measuring current.', symbol: two('meter', { mode: 'V' }) },
  { key: 'npn', name: 'NPN transistor', what: 'A current-controlled switch and amplifier.', how: 'A small current into the base lets a much larger current flow from collector to emitter, about 100 times larger.', tip: 'Always use a base resistor. Emitter goes to 0 V in a basic switch.', symbol: [{ kind: 'npn', id: 's', at: [2.3, 1] }] },
  { key: 'pnp', name: 'PNP transistor', what: 'The mirror image of an NPN.', how: 'It switches on when the base is pulled lower than the emitter, which sits at +. Current flows emitter to collector.', tip: 'Use it to switch the + side of a load.', symbol: [{ kind: 'pnp', id: 's', at: [2.3, 1] }] },
  { key: 'ldr', name: 'Light-dependent resistor', what: 'A resistor whose value falls as light rises.', how: 'In bright light it may be a few hundred ohms; in darkness, a million. Put it in a divider to turn light into voltage.', tip: 'It reacts in tens of milliseconds, fine for night lights, too slow for data.', symbol: two('ldr') },
  { key: 'thermistor', name: 'Thermistor', what: 'A resistor that changes with temperature.', how: 'The common NTC type drops in resistance as it warms up.', tip: 'A 10 kΩ NTC is 10 kΩ at 25 °C.', symbol: two('thermistor') },
  { key: 'reed', name: 'Reed switch', what: 'A switch closed by a magnet.', how: 'Two thin metal reeds in a glass tube are pulled together by a nearby magnet.', tip: 'Common in door and window alarms.', symbol: two('reed') },
  { key: 'hall', name: 'Hall-effect sensor', what: 'Detects magnetic fields electronically.', how: 'A chip with an output that switches when a magnet comes close, with no moving parts.', tip: 'Most need a pull-up resistor on the output.', symbol: [{ kind: 'chip', id: 's', at: [2, 1], w: 1.6, h: 1, label: 'HALL' }] },
  { key: 'opamp', name: 'Op-amp', what: 'A high-gain amplifier with two inputs.', how: 'Its output swings to make up for the difference between its + and − inputs, amplified enormously. With feedback, it becomes a precise amplifier.', tip: 'Used without feedback, it acts as a comparator.', symbol: [{ kind: 'chip', id: 's', at: [2, 1], w: 1.6, h: 1.2, label: '+ −  ▷' }] },
  { key: '555', name: '555 timer', what: 'A chip for delays, flashing and tones.', how: 'It charges a capacitor through resistors and switches its output when the capacitor reaches set thresholds.', tip: 'Pin 1 is 0 V and pin 8 is +. A notch marks the pin 1 end.', symbol: [{ kind: 'chip', id: 's', at: [2, 1], w: 1.6, h: 1.2, label: '555' }] },
  { key: 'gate', name: 'Logic gate', what: 'Combines on/off signals: AND, OR, NOT and others.', how: 'Each input is either high (1) or low (0). The output follows a simple rule, such as AND being 1 only if both inputs are 1.', tip: 'Never leave inputs unconnected; tie unused ones high or low.', symbol: [{ kind: 'gate', id: 's', at: [2, 1], gate: 'AND', out: 1 }] },
  { key: 'seg7', name: '7-segment display', what: 'Seven LED bars that show a digit.', how: 'Each bar, a to g, is its own LED. Lighting a pattern draws a number.', tip: 'Each segment still needs its own resistor.', symbol: [{ kind: 'seg7', id: 's', at: [1.7, 0.2], segs: 'abcdg' }] },
  { key: 'buzzer', name: 'Buzzer', what: 'Makes a sound when powered.', how: 'An active buzzer has its own oscillator and beeps on DC. A passive one needs a changing signal, like a 555 tone.', tip: 'Check the polarity marking on active buzzers.', symbol: two('buzzer', { on: true }) },
  { key: 'ac', name: 'AC supply', what: 'A source whose voltage swings positive and negative.', how: 'Mains electricity reverses 50 or 60 times a second. Electronics convert it to DC with a rectifier.', tip: 'Mains voltage is dangerous. Learn with low-voltage AC adaptors only.', symbol: two('ac') },
];

export const component = (key: string) => components.find((c) => c.key === key);
