import type { SceneSpec } from '../content/schema';

/** Built-in scenes. Lessons in content packs can also carry their own. */
export const scenes: Record<string, SceneSpec> = {
  'blink-uno': {
    board: { type: 'uno', l13: 'on' },
    toggle: 'Pin 13 HIGH',
    focus: [100, 26, 6],
    zoom: 1.7,
    yaw: -0.3,
    el: 0.9,
    parts: [
      { type: 'wire', from: 'uno:D13', to: 'a8', color: '#f5c518', rise: 10 },
      { type: 'wire', from: 'uno:GND', to: 'rail:bottom:-:1', color: '#3a3a3d', rise: 12 },
      { type: 'resistor', from: 'c8', to: 'c13', ohms: 220, id: 'res' },
      { type: 'led', anode: 'e13', cathode: 'e14', color: 'red', lit: 'on', id: 'led' },
      { type: 'wire', from: 'a14', to: 'rail:bottom:-:13', color: '#3a3a3d', rise: 5 },
    ],
    callouts: [
      { id: 'wires', name: 'Pin 13 and GND', at: [52, 51, 15], detail: 'The yellow jumper carries pin 13 to the breadboard; the black one connects GND to the − rail.' },
      { id: 'res', name: '220 Ω resistor', at: 'c10', lift: 4, detail: 'In strip 8 with the yellow wire, and strip 13 with the LED’s long leg. It limits the current to about 14 mA.' },
      { id: 'led', name: 'LED', at: 'e16', lift: 14, detail: 'Long leg in strip 13, short leg in strip 14, which runs to the − rail.' },
    ],
  },
  'pi-button': {
    board: { type: 'pi5' },
    toggle: 'Press button',
    focus: [112, 28, 6],
    zoom: 1.6,
    yaw: -0.3,
    el: 0.9,
    parts: [
      { type: 'wire', from: 'pi:11', to: 'j15', color: '#f5c518', rise: 10 },
      { type: 'resistor', from: 'h15', to: 'h20', ohms: 220, id: 'led' },
      { type: 'led', anode: 'f20', cathode: 'f21', color: 'green', lit: 'on', id: 'led' },
      { type: 'wire', from: 'j21', to: 'rail:top:-:18', color: '#3a3a3d', rise: 5 },
      { type: 'wire', from: 'pi:9', to: 'rail:top:-:1', color: '#3a3a3d', rise: 14 },
      { type: 'wire', from: 'pi:3', to: 'j6', color: '#38bdf8', rise: 12 },
      { type: 'button', legs: ['e6', 'f8'], id: 'button' },
      { type: 'wire', from: 'a8', to: 'rail:bottom:-:4', color: '#3a3a3d', rise: 4 },
      { type: 'wire', from: 'rail:bottom:-:0', to: 'rail:top:-:0', color: '#3a3a3d', rise: 4 },
    ],
    callouts: [
      { id: 'wires', name: 'GPIO17, GPIO2 and GND', at: [60, 52, 20], detail: 'Yellow: GPIO17 (pin 11) to the LED side. Blue: GPIO2 (pin 3) to the button. Black: GND (pin 9) to the − rails.' },
      { id: 'button', name: 'Button', at: 'e7', lift: 8, detail: 'Straddles the channel. Pressing it pulls GPIO2 to GND; gpiozero sees a press.' },
      { id: 'led', name: 'LED and resistor', at: 'f23', lift: 14, detail: 'GPIO17 → 220 Ω → LED → GND. 3.3 V gives about 6 mA.' },
    ],
  },
};
