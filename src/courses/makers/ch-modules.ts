import { grid, meter, spans, step } from '../../engine/build';
import type { Cell, Chapter } from '../../engine/types';
import { ctl, lab, R, readout, tour } from '../electronics/ckt';
import { link, node, pk, res, scene } from '../system-design/kit';
import { board, trace } from './kit';

/* ---------------- Chapter 4: motion and sound ---------------- */

const servoLab = lab('Set the servo angle. The pulse width tells it where to point.', [ctl('a', 'write()', ['0°', '45°', '90°', '135°', '180°'], undefined, 2)], (v, power) => {
  const ang = [0, 45, 90, 135, 180][v.a];
  const us = 1000 + (ang / 180) * 1000;
  return {
    panel: board({ name: 'UNO', supply: 'servo: own 5 V', rows: [{ pin: '~D9', parts: [{ kind: 'meter', mode: 'V', reading: `${ang}°`, tone: 'active', label: 'servo' }], mA: power ? 1 : 0, tone: 'active' }] }),
    readouts: [readout('angle', `${ang}°`, 'compare'), readout('pulse', `${(us / 1000).toFixed(2)} ms every 20 ms`)],
    note: `servo.write(${ang}) sends a ${(us / 1000).toFixed(2)} ms pulse 50 times a second. 1 ms is one end, 2 ms the other.`,
  };
});

const motorLab = lab('Switch the motor through a transistor, with a diode to catch the kick-back.', [ctl('m', 'Pin D5', ['LOW', 'HIGH'], undefined, 1), ctl('d', 'Flyback diode', ['fitted', 'missing'])], (v, power) => {
  const on = power && v.m === 1;
  const missing = v.d === 1;
  return {
    panel: board({ name: 'UNO', supply: 'motor: own 6 V', rows: [{ pin: 'D5', parts: [R('1 kΩ'), { kind: 'resistor', label: 'transistor', tone: on ? 'active' : undefined }], mA: on ? 4 : 0 }, { pin: 'motor', parts: [{ kind: 'meter', mode: 'A', reading: on ? '200 mA' : '0', label: 'M' }, { kind: 'diode', label: missing ? 'missing' : 'flyback', tone: missing ? 'swap' : 'done' }], mA: on ? 200 : 0, tone: on ? 'active' : undefined }] }),
    readouts: [readout('pin gives', on ? '4 mA' : '0'), readout('motor draws', on ? '200 mA' : '0', 'compare'), readout('spike at switch-off', missing ? 'hundreds of volts' : 'clamped', missing ? 'swap' : 'done')],
    note: missing ? 'Without the diode, switching off the motor creates a voltage spike that can kill the transistor and reset the board.' : 'The pin only feeds the transistor’s base. The motor runs from its own supply, and the diode safely absorbs the spike when it stops.',
  };
});

const toneLab = lab('Play notes with tone().', [ctl('n', 'Note', ['C4 262 Hz', 'E4 330 Hz', 'G4 392 Hz', 'C5 523 Hz'])], (v, power) => {
  const f = [262, 330, 392, 523][v.n];
  return { panel: board({ name: 'UNO', rows: [{ pin: 'D8', parts: [R('100 Ω'), { kind: 'buzzer', on: power, label: power ? `${f} Hz` : 'silent' }], mA: power ? 10 : 0, tone: 'active' }] }), readouts: [readout('frequency', `${f} Hz`, 'compare'), readout('period', `${(1000 / f).toFixed(2)} ms`)], note: `tone(8, ${f}) toggles the pin ${f} times a second; a passive buzzer turns that into a ${['C', 'E', 'G', 'high C'][v.n]}.` };
});

const sonarLab = lab('Move the object and watch the echo time.', [ctl('d', 'Distance', ['5 cm', '20 cm', '50 cm', '150 cm'])], (v) => {
  const cm = [5, 20, 50, 150][v.d];
  const us = cm * 58;
  return { panel: board({ name: 'UNO', rows: [{ pin: 'D9 trig', parts: [{ kind: 'resistor', label: 'HC-SR04' }], mA: 1, tone: 'active' }, { pin: 'D10 echo', parts: [{ kind: 'resistor', label: `${us} µs` }], mA: 1, tone: 'compare' }] }), readouts: [readout('echo', `${us} µs`, 'compare'), readout('distance', `${cm} cm`)], note: `Sound travels about 343 m/s. The echo took ${us} µs out and back, so the distance is ${us} ÷ 58 = ${cm} cm.` };
});

const motion: Chapter['lessons'] = [
  { id: 'servo', models: ['servo'], title: 'Servo motors', summary: 'A pulse width between 1 and 2 ms sets the angle', points: ['A hobby servo is a motor, gears and a control circuit in one box. It turns to an angle and holds it.', 'It reads a pulse sent 50 times a second: about 1 ms means one end, 2 ms the other, 1.5 ms the middle.', 'The Servo library does the timing; you just call servo.write(angle). Power servos from their own 5 V supply, sharing GND with the board.'], code: '#include <Servo.h>\nServo s;\nvoid setup() { s.attach(9); }\nvoid loop() { s.write(90); }', parts: ['resistor'], lab: servoLab, steps: tour(servoLab, [[{ a: 0 }, '0°: 1 ms pulses.'], [{ a: 2 }, '90°: 1.5 ms.'], [{ a: 4 }, '180°: 2 ms.']]) },
  { id: 'dc-motor', models: ['motor'], title: 'DC motors and transistors', summary: 'A pin cannot power a motor, but it can switch one', points: ['A small DC motor draws hundreds of milliamps, ten times what a pin can supply. The pin drives a transistor, and the transistor switches the motor’s own supply.', 'A motor is a coil. When switched off, it produces a reverse voltage spike. A diode across the motor, the flyback diode, gives that spike a safe path.', 'For forward and reverse plus speed control, use an H-bridge driver chip such as the L298N or DRV8833.'], code: 'pinMode(5, OUTPUT);\nanalogWrite(5, 180);  // ~70% speed', parts: ['npn', 'diode'], lab: motorLab, steps: tour(motorLab, [[{ m: 0 }, 'D5 LOW: transistor off, motor stopped.'], [{ m: 1 }, 'D5 HIGH: 4 mA from the pin switches 200 mA through the motor.'], [{ m: 1, d: 1 }, 'Without the flyback diode, every switch-off sends a damaging spike.']]) },
  { id: 'buzzer-tone', models: ['buzzer'], title: 'Sound with tone()', summary: 'Toggle a pin at an audible frequency', points: ['tone(pin, frequency) makes a pin switch on and off at that rate. A passive buzzer or small speaker turns it into sound.', 'Musical notes are just frequencies: middle C is 262 Hz, the A above it 440 Hz.', 'noTone(pin) stops it. Add a resistor to protect the pin from a speaker’s low resistance.'], code: 'tone(8, 440, 200);  // A4 for 200 ms\ndelay(250);', parts: ['buzzer'], lab: toneLab, steps: tour(toneLab, [[{ n: 0 }, 'C at 262 Hz.'], [{ n: 3 }, 'An octave up is double the frequency: 523 Hz.']]) },
  { id: 'ultrasonic', models: ['ultrasonic'], title: 'Ultrasonic distance', summary: 'Time an echo to measure distance', points: ['The HC-SR04 sends a burst of ultrasound when its trigger pin gets a 10 µs pulse, then holds its echo pin HIGH until the echo returns.', 'pulseIn(echoPin, HIGH) measures that time in microseconds.', 'Sound covers about 1 cm every 29 µs, and the echo goes there and back, so distance in cm = time ÷ 58.'], code: 'digitalWrite(9, HIGH); delayMicroseconds(10); digitalWrite(9, LOW);\nlong t = pulseIn(10, HIGH);\nlong cm = t / 58;', lab: sonarLab, steps: tour(sonarLab, [[{ d: 0 }, 'An object 5 cm away echoes in 290 µs.'], [{ d: 2 }, '50 cm: 2.9 ms.'], [{ d: 3 }, '1.5 m: almost 9 ms.']]) },
];

/* ---------------- Chapter 5: talking to modules ---------------- */

const i2cScene = scene(
  [node('mcu', 'Arduino', 'worker', 0, 0.5, { w: 86, sub: 'controller' }), node('oled', 'Display', 'client', 1, 0.0, { w: 86, sub: '0x3C' }), node('bme', 'Sensor', 'chart', 1, 0.5, { w: 86, sub: '0x76' }), node('rtc', 'Clock', 'clock', 1, 1, { w: 86, sub: '0x68' })],
  [link('mcu', 'oled', { label: 'SDA, SCL' }), link('mcu', 'bme'), link('mcu', 'rtc')],
  0.66,
);

const modules: Chapter['lessons'] = [
  { id: 'i2c', title: 'I²C: many devices, two wires', summary: 'Every device has an address; the board calls each by name', points: ['I²C uses two shared wires: SDA for data and SCL for the clock. Many modules can hang off the same pair.', 'Each device has a 7-bit address, like 0x3C for a small OLED. The controller starts every message with the address, and only that device answers.', 'The bus needs pull-up resistors, usually already on the modules. On an Uno, SDA is A4 and SCL is A5.'], code: 'Wire.beginTransmission(0x76);\nWire.write(0xFA);          // temperature register\nWire.endTransmission();\nWire.requestFrom(0x76, 3);', steps: () => [step('Three modules share the same two wires.', i2cScene({})), step('The Arduino calls address 0x76. The display and clock hear it, see it is not theirs, and ignore it.', i2cScene({ tone: { mcu: 'active', bme: 'compare', oled: 'muted', rtc: 'muted' }, packets: [pk('mcu', 'bme', '0x76?')], links: { 'mcu-bme': 'active' } })), step('The sensor answers with its reading.', i2cScene({ tone: { bme: 'found' }, packets: [res('bme', 'mcu', '23.4 °C')], links: { 'mcu-bme': 'done' } })), step('Then it calls 0x3C and sends text to the display.', i2cScene({ tone: { oled: 'active' }, packets: [pk('mcu', 'oled', '"23.4"')], links: { 'mcu-oled': 'active' } }))] },
  { id: 'spi', title: 'SPI: fast and simple', summary: 'Separate data lines each way and a chip-select per device', points: ['SPI uses a clock, a data line out (MOSI), a data line in (MISO), and one chip-select wire per device.', 'Pull a device’s chip-select LOW to talk to it. There are no addresses, so it is simpler and much faster than I²C.', 'SD cards, colour displays and radio modules usually use SPI.'], code: 'digitalWrite(CS, LOW);\nSPI.transfer(0x9F);   // ask for ID\nbyte id = SPI.transfer(0);\ndigitalWrite(CS, HIGH);', steps: () => [step('Compared with I²C: more wires, much more speed.', meter([{ label: 'I²C', value: 0.4, display: '0.1–0.4 Mbit/s', tone: 'visited' }, { label: 'SPI', value: 8, display: '1–8+ Mbit/s', tone: 'active' }], { max: 8, title: 'Typical speed on an Uno' })), step('Chip-select picks the device: LOW means "I am talking to you".', grid([['SD card', 'LOW', 'listening'], ['Display', 'HIGH', 'ignoring']].map((r, i): Cell[] => r.map((v) => ({ v, tone: i === 0 ? 'active' : undefined }))), { colHead: ['device', 'CS', 'state'] }))] },
  { id: 'uart', title: 'UART serial between devices', summary: 'TX to RX, RX to TX, and agree on a speed', points: ['UART serial sends bytes one bit at a time on a single wire per direction. One device’s TX goes to the other’s RX, and vice versa, with GND shared.', 'Both sides must use the same baud rate, such as 9600 or 115200 bits per second, or the data comes out as garbage.', 'GPS modules, Bluetooth modules and the Pi-to-Arduino link in the final chapter all use UART.'], code: 'Serial.begin(115200);\nif (Serial.available()) {\n  char c = Serial.read();\n}', steps: () => [step('Each byte is a start bit, eight data bits and a stop bit.', spans([{ label: 'start', s: 0, e: 1, tone: 'compare' }, { label: 'data', s: 1, e: 9, tone: 'active' }, { label: 'stop', s: 9, e: 10, tone: 'done' }], 0, 10, { title: 'One byte, in bit times' })), step('At 9600 baud each bit lasts 104 µs, so one byte takes about 1 ms. Mismatch the speed and the receiver samples in the wrong places.', meter([{ label: '9600', value: 960, display: '960 bytes/s', tone: 'visited' }, { label: '115200', value: 11520, display: '11.5k bytes/s', tone: 'active' }], { max: 11520 }))] },
  { id: 'libraries', title: 'Using libraries', summary: 'Someone has already written the hard part', points: ['Most modules have an Arduino library that hides the protocol details: you call sensor.readTemperature() instead of writing raw I²C bytes.', 'Install libraries from the Library Manager, then include them at the top of your sketch.', 'Each library comes with examples. Start from one, check it works with your wiring, then adapt it.'], code: '#include <DHT.h>\nDHT dht(2, DHT22);\nvoid setup() { dht.begin(); }\nvoid loop() {\n  float t = dht.readTemperature();\n}', steps: trace(['#include <DHT.h>', 'DHT dht(2, DHT22);', 'void setup() { dht.begin(); }', 'float t = dht.readTemperature();', 'float h = dht.readHumidity();'], 'dht.ino', [[0, 'Include the library.', null], [1, 'Tell it which pin and which sensor model.', null], [3, 'One call does all the timing-critical work on pin 2.', null, { t: '23.4 °C' }], [4, 'And another for humidity.', null, { h: '48%' }]]) },
];

export const makersMotion: Chapter = { id: 'motion-sound', title: 'Motion and sound', blurb: 'Servos, motors, buzzers and distance sensors.', lessons: motion };
export const makersModules: Chapter = { id: 'modules', title: 'Talking to modules', blurb: 'I²C, SPI, UART and the libraries that hide the details.', lessons: modules };

