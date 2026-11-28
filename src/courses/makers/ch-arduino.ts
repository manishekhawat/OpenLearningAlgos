import { grid, meter, spans, step } from '../../engine/build';
import type { Cell, Chapter } from '../../engine/types';
import type { Tone } from '../../theme';
import { ctl, fmtA, glowOf, lab, LEDHEX, R, readout, tour } from '../electronics/ckt';
import { board, trace } from './kit';

const LED = (on: boolean | number, color = LEDHEX.red, extra = {}) => ({ kind: 'led' as const, glow: typeof on === 'number' ? on : on ? 1 : 0, color, ...extra });
const BTN = (on: boolean, extra = {}) => ({ kind: 'button' as const, on, ...extra });

/* ---------------- Chapter 1: getting started ---------------- */

const uno = (hl: number[]) =>
  grid(
    [
      ['D0–D13', 'digital in/out, 5 V'],
      ['~3 5 6 9 10 11', 'PWM: fake analog out'],
      ['A0–A5', 'analog in, 0–1023'],
      ['5V, 3.3V, GND', 'power for parts'],
      ['USB', 'power + upload + serial'],
    ].map(([a, b], i): Cell[] => [{ v: a, tone: hl.includes(i) ? 'active' : undefined }, { v: b, tone: hl.includes(i) ? 'active' : undefined }]),
    { colHead: ['pins', 'what they do'], title: 'Arduino Uno' },
  );

const pi = (hl: number[]) =>
  grid(
    [
      ['40-pin header', '26 GPIO, 3.3 V logic'],
      ['USB-C', '5 V power (5 A on Pi 5)'],
      ['2 × micro-HDMI', 'two 4K screens'],
      ['USB 3, Ethernet', 'keyboard, disks, network'],
      ['Wi-Fi, Bluetooth', 'built in'],
      ['microSD', 'the operating system'],
    ].map(([a, b], i): Cell[] => [{ v: a, tone: hl.includes(i) ? 'active' : undefined }, { v: b, tone: hl.includes(i) ? 'active' : undefined }]),
    { colHead: ['part', 'what it does'], title: 'Raspberry Pi 4 and 5' },
  );

const startLessons: Chapter['lessons'] = [
  {
    id: 'mcu-vs-sbc',
    models: ['uno', 'pi5'],
    title: 'Microcontroller or computer',
    summary: 'An Arduino runs one program instantly; a Raspberry Pi is a full Linux computer',
    points: [
      'An Arduino is a microcontroller board: a tiny chip that runs a single program you upload, starting the moment it gets power. No operating system, very predictable timing, very low power.',
      'A Raspberry Pi is a single-board computer: it boots Linux, runs many programs, has a desktop, Wi-Fi and USB, and can run Python, web servers and cameras.',
      'Use an Arduino for precise, real-time control of hardware. Use a Pi when you need networking, a screen, files or heavy computing. Many projects use both.',
    ],
    parts: ['led'],
    steps: () => [
      step('Two ways to control hardware.', meter([{ label: 'Arduino Uno', value: 16, display: '16 MHz, 2 KB RAM', tone: 'active' }, { label: 'Raspberry Pi 5', value: 2400, display: '2.4 GHz, 4–16 GB', tone: 'visited' }], { max: 2400, title: 'Speed and memory' })),
      step('The Arduino starts running your code within a fraction of a second of power-on, and nothing else competes for its time.', meter([{ label: 'Arduino', value: 0.3, display: '≈ 0.3 s', tone: 'done' }, { label: 'Pi', value: 20, display: '≈ 20 s', tone: 'compare' }], { max: 20, title: 'Time to start' })),
      step('The Pi uses far more power but can do far more: networking, displays, AI, storage.', meter([{ label: 'Arduino', value: 0.25, display: '≈ 0.25 W', tone: 'done' }, { label: 'Pi 5', value: 5, display: '3–12 W', tone: 'compare' }], { max: 6, title: 'Power while running' })),
      step('A common pattern: the Pi is the brain that thinks and talks to the internet, the Arduino is the muscle that drives motors and reads sensors with precise timing.', meter([{ label: 'real-time control', value: 3, display: 'Arduino', tone: 'active' }, { label: 'networking, UI', value: 3, display: 'Pi', tone: 'visited' }], { max: 3 })),
    ],
  },
  {
    id: 'uno-tour',
    models: ['uno'],
    title: 'Arduino Uno tour',
    summary: 'Digital pins, analog pins, PWM pins and power: what each header is for',
    points: ['The Uno has 14 digital pins (D0–D13) that can be outputs or inputs at 0 V or 5 V, and 6 analog inputs (A0–A5) that measure voltages.', 'Six digital pins marked with ~ can fake an analog output using PWM.', 'The power header gives 5 V, 3.3 V and GND for your parts. The USB port powers the board, uploads programs and carries serial messages to your computer.'],
    parts: ['led', 'resistor'],
    steps: () => [step('The Uno’s main connections.', uno([])), step('D0–D13: each can switch an LED on and off, or read a button.', uno([0])), step('Pins with a ~ can also dim LEDs and drive servos using PWM.', uno([1])), step('A0–A5 read voltages between 0 and 5 V as numbers from 0 to 1023.', uno([2])), step('Power pins feed your breadboard. USB does three jobs at once.', uno([3, 4]))],
  },
  {
    id: 'pi-tour',
    models: ['pi5', 'pi4'],
    title: 'Raspberry Pi 4 and 5 tour',
    summary: 'A whole computer on a card, with 40 pins for hardware',
    points: ['The Pi 4 and Pi 5 share the same 40-pin header. 26 of those pins are GPIO: general-purpose inputs and outputs at 3.3 V.', 'The Pi 5 is about two to three times faster than the Pi 4, adds a power button, a real-time clock and a PCIe connector, and needs a 5 V 5 A USB-C supply for full power.', 'The operating system lives on a microSD card (or an SSD on the Pi 5). You can plug in a screen, keyboard and mouse, or use it headless over Wi-Fi.'],
    steps: () => [step('The parts of a Pi.', pi([])), step('The 40-pin header is where your circuits connect. It uses 3.3 V logic, not 5 V.', pi([0])), step('Power through USB-C. A weak supply causes random crashes; the Pi 5 wants a 5 A supply.', pi([1])), step('The microSD card holds Raspberry Pi OS. Flash it with Raspberry Pi Imager.', pi([5]))],
  },
  {
    id: 'power-safety',
    models: ['uno', 'battery9v'],
    title: 'Power and pin safety',
    summary: 'Know the voltage and current limits before connecting anything',
    points: ['Arduino Uno pins are 5 V and can supply about 20 mA each (40 mA absolute maximum). Raspberry Pi pins are 3.3 V, about 16 mA each, and are not 5 V tolerant.', 'Never connect 5 V to a Pi GPIO pin: it can destroy the chip. Use a voltage divider or level shifter.', 'Motors, servos and long LED strips draw far more than a pin can give. Power them separately and switch them with a transistor or driver.'],
    code: 'LED on a pin:\nR = (5 V − 2 V) ÷ 15 mA = 200 Ω → 220 Ω\nPi: (3.3 − 2) ÷ 0.008 ≈ 160 Ω → 220 Ω',
    parts: ['resistor', 'led'],
    lab: lab('Pick the board and the resistor, and check the pin current against its limit.', [ctl('b', 'Board', ['Arduino 5 V', 'Pi 3.3 V'], 'mcu'), ctl('r', 'Resistor', ['none', '100 Ω', '220 Ω', '1 kΩ'], 'r', 2)], (v, power) => {
      const V = v.b === 0 ? 5 : 3.3;
      const rr = [5, 100, 220, 1000][v.r];
      const raw = power ? ((V - 2) / rr) * 1000 : 0;
      const limit = v.b === 0 ? 20 : 16;
      const bad = raw > limit * 1.5;
      return {
        panel: board({ name: v.b === 0 ? 'UNO' : 'Pi 5', rows: [{ pin: v.b === 0 ? 'D13' : 'GPIO17', parts: [R(v.r === 0 ? 'wire' : ['', '100 Ω', '220 Ω', '1 kΩ'][v.r], { id: 'r' }), LED(bad ? 0 : glowOf(raw))], mA: bad ? 0 : raw, tone: bad ? 'swap' : undefined }], tone: bad ? 'swap' : undefined }),
        readouts: [readout('pin current', fmtA(raw), bad ? 'swap' : 'compare'), readout('safe limit', `${limit} mA`)],
        note: bad ? `${fmtA(raw)} is far over the pin’s limit. The pin, or the whole chip, can be damaged.` : `${fmtA(raw)} is within the ${limit} mA a ${v.b === 0 ? 'Uno' : 'Pi'} pin can safely give.`,
      };
    }),
    steps: () => [step('The limits to remember.', meter([{ label: 'Uno pin', value: 20, display: '5 V, 20 mA', tone: 'active' }, { label: 'Pi pin', value: 16, display: '3.3 V, 16 mA', tone: 'visited' }, { label: 'small motor', value: 200, display: '≈ 200 mA', tone: 'swap' }], { max: 200, title: 'What a pin can drive' })), step('A motor needs ten times what a pin can give. Never wire it straight to a pin; use a transistor and its own supply, covered later.', meter([{ label: 'pin', value: 20, display: '20 mA', tone: 'done' }, { label: 'motor', value: 200, display: '200 mA', tone: 'swap' }], { max: 200 }))],
  },
];

/* ---------------- Chapter 2: Arduino basics ---------------- */

const BLINK = ['void setup() {', '  pinMode(13, OUTPUT);', '}', 'void loop() {', '  digitalWrite(13, HIGH);', '  delay(500);', '  digitalWrite(13, LOW);', '  delay(500);', '}'];
const blinkHw = (on: boolean) => board({ name: 'UNO', rows: [{ pin: 'D13', parts: [R('220 Ω'), LED(on)], mA: on ? 14 : 0, tone: on ? 'active' : undefined }] });

const BUTTON = ['void setup() {', '  pinMode(2, INPUT_PULLUP);', '  pinMode(13, OUTPUT);', '}', 'void loop() {', '  int pressed = digitalRead(2) == LOW;', '  digitalWrite(13, pressed);', '}'];
const btnHw = (pressed: boolean) => board({ name: 'UNO', rows: [{ pin: 'D2', parts: [BTN(pressed, { label: pressed ? 'pressed' : 'released' })], mA: pressed ? 0.1 : 0, tone: pressed ? 'compare' : undefined }, { pin: 'D13', parts: [R('220 Ω'), LED(pressed)], mA: pressed ? 14 : 0 }] });

const SERIAL = ['void setup() {', '  Serial.begin(9600);', '}', 'void loop() {', '  int v = analogRead(A0);', '  Serial.println(v);', '  delay(1000);', '}'];

const MILLIS = ['unsigned long last = 0;', 'bool on = false;', 'void loop() {', '  if (millis() - last >= 500) {', '    last = millis();', '    on = !on;', '    digitalWrite(13, on);', '  }', '  checkButton();   // never blocked', '}'];

const DEBOUNCE = ['if (reading != lastReading) lastChange = millis();', 'if (millis() - lastChange > 30) {', '  if (reading != state) {', '    state = reading;', '    if (state == LOW) count++;', '  }', '}', 'lastReading = reading;'];

const blinkLab = lab('Change the delay and see how fast it blinks.', [ctl('d', 'delay()', ['100 ms', '250 ms', '500 ms', '1000 ms'], undefined, 2), ctl('p', 'Moment', ['LED on', 'LED off'])], (v, power) => {
  const d = [100, 250, 500, 1000][v.d];
  const on = power && v.p === 0;
  return { panel: blinkHw(on), readouts: [readout('on for', `${d} ms`), readout('blinks per second', (1000 / (2 * d)).toFixed(1), 'compare')], note: `Each cycle is on for ${d} ms and off for ${d} ms, so it blinks ${(1000 / (2 * d)).toFixed(1)} times a second.` };
});

const buttonLab = lab('Press and release the button wired to D2.', [ctl('b', 'Button', ['released', 'pressed'], 'r0p0')], (v, power) => {
  const p = power && v.b === 1;
  return { panel: btnHw(p), readouts: [readout('digitalRead(2)', p ? 'LOW' : 'HIGH', 'compare'), readout('LED', p ? 'on' : 'off', p ? 'active' : undefined)], note: p ? 'Pressing connects D2 to GND, so it reads LOW, and the code turns the LED on.' : 'The internal pull-up holds D2 HIGH while the button is released.' };
});

const arduinoBasics: Chapter['lessons'] = [
  { id: 'blink', models: ['blink-uno', 'uno'], title: 'Blink', summary: 'setup() runs once, loop() runs forever: switch pin 13 on and off', points: ['Every Arduino sketch has two functions. setup() runs once at power-on; loop() then runs again and again forever.', 'pinMode(13, OUTPUT) makes pin 13 an output. digitalWrite(13, HIGH) sets it to 5 V, lighting the LED; LOW sets it to 0 V.', 'delay(500) pauses for half a second. Together they make the classic first program: a blinking LED.'], code: BLINK.join('\n'), parts: ['led', 'resistor'], lab: blinkLab, steps: trace(BLINK, 'blink.ino', [[1, 'setup() runs once: pin 13 becomes an output.', blinkHw(false)], [4, 'loop() starts. Pin 13 goes HIGH: 5 V, and the LED lights.', blinkHw(true), { D13: 'HIGH' }], [5, 'Wait half a second with the LED on.', blinkHw(true), { D13: 'HIGH' }], [6, 'Pin 13 goes LOW: 0 V, LED off.', blinkHw(false), { D13: 'LOW' }], [7, 'Wait again. Then loop() starts over from the top, forever.', blinkHw(false), { D13: 'LOW' }]]) },
  { id: 'digital-output', models: ['blink-uno', 'led', 'resistor'], title: 'Digital outputs', summary: 'A pin is either 0 V or 5 V, and each LED needs its own resistor', points: ['A digital output has two states: LOW (0 V) and HIGH (5 V on an Uno).', 'Each LED needs a series resistor; 220 Ω gives about 14 mA from 5 V.', 'Drive several pins to make patterns: traffic lights, chasers, binary counters.'], code: 'digitalWrite(10, HIGH);  // red\ndigitalWrite(11, LOW);   // yellow\ndigitalWrite(12, LOW);   // green', parts: ['led', 'resistor'], lab: lab('A traffic light on three pins. Step through the sequence.', [ctl('s', 'Phase', ['stop', 'get ready', 'go', 'slow down'])], (v, power) => {
    const pat = [[1, 0, 0], [1, 1, 0], [0, 0, 1], [0, 1, 0]][v.s].map((x) => power && x === 1);
    const cols = [LEDHEX.red, LEDHEX.yellow, LEDHEX.green];
    return { panel: board({ name: 'UNO', rows: ['D10', 'D11', 'D12'].map((pin, k) => ({ pin, parts: [R('220 Ω'), LED(pat[k], cols[k])], mA: pat[k] ? 14 : 0, tone: pat[k] ? 'active' as Tone : undefined })) }), readouts: [readout('D10', pat[0] ? 'HIGH' : 'LOW'), readout('D11', pat[1] ? 'HIGH' : 'LOW'), readout('D12', pat[2] ? 'HIGH' : 'LOW')], note: ['Red: stop.', 'Red and yellow together: get ready.', 'Green: go.', 'Amber alone: slow down, then back to red.'][v.s] };
  }), steps: () => tour(lab('', [ctl('s', '', ['0', '1', '2', '3'])], (v) => ({ panel: board({ name: 'UNO', rows: ['D10', 'D11', 'D12'].map((pin, k) => ({ pin, parts: [R('220 Ω'), LED([[1, 0, 0], [1, 1, 0], [0, 0, 1], [0, 1, 0]][v.s][k] === 1, [LEDHEX.red, LEDHEX.yellow, LEDHEX.green][k])], mA: [[1, 0, 0], [1, 1, 0], [0, 0, 1], [0, 1, 0]][v.s][k] ? 14 : 0 })) }), readouts: [], note: '' })), [[{ s: 0 }, 'Three pins, three LEDs. Only D10 is HIGH: red.'], [{ s: 1 }, 'D10 and D11 HIGH: red and yellow.'], [{ s: 2 }, 'Only D12: green.'], [{ s: 3 }, 'Only D11: yellow.']])() },
  { id: 'button-input', models: ['button', 'uno'], title: 'Reading a button', summary: 'INPUT_PULLUP keeps a pin HIGH until a button pulls it LOW', points: ['digitalRead() reports whether an input pin is HIGH or LOW.', 'An input left unconnected floats and reads random values. INPUT_PULLUP switches on a resistor inside the chip that holds the pin HIGH.', 'Wire the button from the pin to GND. Pressed reads LOW, released reads HIGH: the logic is upside down, so the code compares with LOW.'], code: BUTTON.join('\n'), parts: ['button', 'led'], lab: buttonLab, steps: trace(BUTTON, 'button.ino', [[1, 'D2 becomes an input with the internal pull-up on.', btnHw(false)], [5, 'Released: the pull-up holds D2 HIGH, so pressed is false.', btnHw(false), { 'digitalRead(2)': 'HIGH' }], [5, 'Pressed: the button connects D2 to GND, so it reads LOW and pressed is true.', btnHw(true), { 'digitalRead(2)': 'LOW' }], [6, 'The LED follows the button, checked thousands of times a second.', btnHw(true)]]) },
  { id: 'serial-monitor', models: ['uno', 'pot'], title: 'The serial monitor', summary: 'Print values back to your computer to see what the board is doing', points: ['Serial.begin(9600) opens a text channel over USB at 9600 bits per second.', 'Serial.println(x) sends a value followed by a new line. Open the Serial Monitor in the Arduino IDE to read it.', 'Printing values is the main way to debug a sketch. The Serial Plotter can graph numbers live.'], code: SERIAL.join('\n'), parts: ['pot'], steps: trace(SERIAL, 'serial.ino', [[1, 'Open the serial link at 9600 baud.', null], [4, 'Read the potentiometer on A0.', null, { v: 312 }], [5, 'Send "312" to the computer. It appears in the Serial Monitor.', spans([{ label: 'tx', s: 0, e: 4, tone: 'active' }], 0, 10, { title: 'Bytes on the wire (ms)' }), { monitor: '312' }], [6, 'Wait a second, then do it again.', null, { monitor: '312, 315, 309…' }]]) },
  { id: 'millis', models: ['blink-uno'], title: 'Timing without delay()', summary: 'Check the clock instead of stopping it, so the board can do two things at once', points: ['delay() stops everything. While the board waits, it cannot read buttons or sensors.', 'millis() returns the milliseconds since power-on. Compare it with the last time you acted: if enough time has passed, act and note the new time.', 'Because loop() never pauses, it can blink an LED, read a button and drive a motor all at once.'], code: MILLIS.join('\n'), parts: ['led', 'button'], steps: trace(MILLIS, 'millis.ino', [[3, 'loop() runs thousands of times a second. Most passes, less than 500 ms has passed, so it skips the block.', blinkHw(false), { 'millis()': 120 }], [8, 'It still checks the button on every pass.', blinkHw(false), { 'millis()': 121 }], [3, 'Now 500 ms have passed since last.', blinkHw(false), { 'millis()': 500 }], [6, 'Toggle the LED and remember the time. No waiting happened.', blinkHw(true), { 'millis()': 500, last: 500 }]]) },
  { id: 'debounce', models: ['button'], title: 'Debouncing', summary: 'A button’s contacts bounce; ignore changes shorter than a few milliseconds', points: ['When metal contacts close they bounce for a few milliseconds, so one press can read as several presses.', 'Debouncing ignores any change until the reading has stayed the same for, say, 30 ms.', 'Count presses without debouncing and the count jumps by two or three per press.'], code: DEBOUNCE.join('\n'), parts: ['button'], steps: () => [step('One press, as the pin really sees it: bouncing for a few milliseconds before settling LOW.', spans([{ label: 'press', s: 0, e: 1, tone: 'swap' }, { label: '', s: 1.5, e: 2.2, tone: 'swap' }, { label: ' ', s: 3, e: 3.4, tone: 'swap' }, { label: 'held', s: 4, e: 40, tone: 'active' }], 0, 40, { title: 'Pin LOW periods (ms)' }), { naive: '4 presses' }), ...trace(DEBOUNCE, 'debounce', [[0, 'Every change restarts the timer.', null], [1, 'Only after 30 ms of the same reading do we accept it.', null], [4, 'One clean press, counted once.', null, { count: 1 }]])()] },
];

/* ---------------- Chapter 3: analog and PWM ---------------- */

const potLab = lab('Turn the potentiometer on A0.', [ctl('k', 'Knob', ['0%', '25%', '50%', '75%', '100%'], 'r0p0', 2)], (v, power) => {
  const volts = power ? (5 * v.k) / 4 : 0;
  const n = Math.round((volts / 5) * 1023);
  return { panel: board({ name: 'UNO', rows: [{ pin: 'A0', parts: [{ kind: 'pot', label: `${volts.toFixed(2)} V` }], mA: power ? 0.5 : 0, tone: 'compare' }] }), readouts: [readout('voltage', `${volts.toFixed(2)} V`), readout('analogRead', String(n), 'compare')], note: `${volts.toFixed(2)} V of 5 V is ${n} of 1023.` };
});

const pwmLab = lab('Change the analogWrite() value on pin 9.', [ctl('d', 'analogWrite', ['0', '64', '128', '191', '255'], undefined, 2)], (v, power) => {
  const val = [0, 64, 128, 191, 255][v.d];
  const duty = val / 255;
  return { panel: board({ name: 'UNO', rows: [{ pin: '~D9', parts: [R('220 Ω'), LED(power ? duty : 0, LEDHEX.green)], mA: power ? 14 * duty : 0, tone: 'active' }] }), readouts: [readout('value', String(val)), readout('duty', `${Math.round(duty * 100)}%`, 'compare'), readout('average', `${(5 * duty).toFixed(1)} V`)], note: `analogWrite(9, ${val}) switches the pin on ${Math.round(duty * 100)}% of the time, about 490 times a second. The LED looks ${Math.round(duty * 100)}% bright.` };
});

const ldrLab = lab('Cover and uncover the light sensor.', [ctl('l', 'Light', ['bright', 'room', 'dim', 'dark'], 'r0p0', 1)], (v, power) => {
  const n = power ? [180, 420, 760, 960][v.l] : 0;
  return { panel: board({ name: 'UNO', rows: [{ pin: 'A0', parts: [{ kind: 'ldr', label: ['bright', 'room', 'dim', 'dark'][v.l] }, R('10 kΩ')], mA: power ? 0.3 : 0, tone: 'compare' }] }), readouts: [readout('A0', String(n), 'compare'), readout('night light', n > 700 ? 'on' : 'off', n > 700 ? 'active' : undefined)], note: `The divider gives ${n} on A0. A sketch with if (light > 700) turns a lamp on${n > 700 ? ', and it would be on now' : ''}.` };
});

const analog: Chapter['lessons'] = [
  { id: 'analog-read', models: ['pot', 'uno'], title: 'Reading analog values', summary: 'analogRead() turns 0–5 V into a number from 0 to 1023', points: ['The A0–A5 pins connect to an analog-to-digital converter (ADC). It measures the voltage and gives a whole number.', 'The Uno’s ADC is 10-bit: 0 V reads 0 and 5 V reads 1023, in steps of about 4.9 mV.', 'A potentiometer wired as a divider between 5 V and GND is the easiest way to try it.'], code: 'int v = analogRead(A0);  // 0–1023\nfloat volts = v * 5.0 / 1023;', parts: ['pot'], lab: potLab, steps: tour(potLab, [[{ k: 0 }, 'Knob at the bottom: 0 V reads 0.'], [{ k: 2 }, 'Halfway: 2.5 V reads about 512.'], [{ k: 4 }, 'Top: 5 V reads 1023.']]) },
  { id: 'adc-math', title: 'From numbers to units', summary: 'Scale raw readings into volts, degrees or percentages', points: ['A raw reading is just a number. To use it, convert it: volts = reading × 5.0 ÷ 1023.', 'Sensors have their own formulas. A TMP36 temperature sensor gives 0.5 V at 0 °C and 10 mV per degree.', 'Use floating-point maths (5.0, not 5) or the division rounds down to whole numbers.'], code: 'int raw = analogRead(A0);       // 153\nfloat v = raw * 5.0 / 1023;     // 0.748 V\nfloat c = (v - 0.5) * 100;      // 24.8 °C', parts: ['thermistor'], steps: trace(['int raw = analogRead(A0);', 'float v = raw * 5.0 / 1023;', 'float c = (v - 0.5) * 100;', 'Serial.println(c);'], 'tmp36.ino', [[0, 'Read the TMP36 on A0: 153.', null, { raw: 153 }], [1, 'Convert to volts: 153 × 5 ÷ 1023 = 0.748 V.', null, { v: '0.748 V' }], [2, 'Remove the 0.5 V offset and scale by 100: 24.8 °C.', null, { c: '24.8 °C' }], [3, 'Print it. A common bug: writing 5 instead of 5.0 makes the result 0.', null]]) },
  { id: 'pwm-fade', models: ['led', 'uno'], title: 'PWM: fading an LED', summary: 'analogWrite() switches a pin very fast; the on-time sets the brightness', points: ['An Uno cannot output, say, 2.5 V. Instead, pins marked ~ switch fully on and off about 490 times a second.', 'analogWrite(pin, value) sets how much of each cycle is on, from 0 (never) to 255 (always).', 'The LED flickers too fast to see, so it looks dimmer or brighter. Motors and servos use the same trick.'], code: 'for (int b = 0; b <= 255; b++) {\n  analogWrite(9, b);\n  delay(5);\n}', parts: ['led', 'resistor'], lab: pwmLab, steps: tour(pwmLab, [[{ d: 0 }, '0: always off.'], [{ d: 1 }, '64: on a quarter of the time.'], [{ d: 2 }, '128: half.'], [{ d: 4 }, '255: always on.']]) },
  { id: 'map-constrain', title: 'map() and constrain()', summary: 'Translate one range of numbers into another', points: ['Often you need to turn a reading from one range into another: a knob (0–1023) into a brightness (0–255) or an angle (0–180).', 'map(value, fromLow, fromHigh, toLow, toHigh) does that with whole numbers.', 'constrain(x, low, high) clamps a value so it never goes outside safe limits.'], code: 'int b = map(analogRead(A0), 0, 1023, 0, 255);\nint a = constrain(angle, 10, 170);', parts: ['pot', 'led'], steps: trace(['int raw = analogRead(A0);', 'int b = map(raw, 0, 1023, 0, 255);', 'analogWrite(9, b);'], 'dimmer.ino', [[0, 'The knob reads 768.', null, { raw: 768 }], [1, '768 out of 1023 is 75%, and 75% of 255 is 191.', meter([{ label: 'raw', value: 768, display: '768 / 1023', tone: 'compare' }, { label: 'mapped', value: 191 * 4, display: '191 / 255', tone: 'active' }], { max: 1023 }), { b: 191 }], [2, 'Write it to the LED: 75% brightness, set by the knob.', null]]) },
  { id: 'light-logger', models: ['ldr'], title: 'Light sensor', summary: 'An LDR divider on an analog pin measures light', points: ['Put an LDR and a 10 kΩ resistor in series between 5 V and GND, and connect the middle to A0.', 'As light changes, the LDR’s resistance changes, and so does the reading.', 'Compare against a threshold to react, or print the values to log light over a day.'], code: 'int light = analogRead(A0);\nif (light > 700) digitalWrite(13, HIGH);', parts: ['ldr', 'resistor'], lab: ldrLab, steps: tour(ldrLab, [[{ l: 0 }, 'Bright: a low reading.'], [{ l: 3 }, 'Dark: above 700, so the lamp would switch on.']]) },
];

export const makersStart: Chapter = { id: 'getting-started', title: 'Getting started', blurb: 'Two kinds of board, what they are good at, and the limits that keep them alive.', lessons: startLessons };
export const makersArduino: Chapter = { id: 'arduino-basics', title: 'Arduino basics', blurb: 'Your first sketches: outputs, inputs, the serial monitor and timing.', lessons: arduinoBasics };
export const makersAnalog: Chapter = { id: 'analog-pwm', title: 'Analog and PWM', blurb: 'Reading voltages as numbers, and faking analog outputs with fast switching.', lessons: analog };
