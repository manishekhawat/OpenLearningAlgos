import { code, grid, meter, step } from '../../engine/build';
import type { Cell, Chapter } from '../../engine/types';
import type { Tone } from '../../theme';
import { ctl, lab, LEDHEX, R, readout, tour } from '../electronics/ckt';
import { evt, link, node, pk, res, scene, trail } from '../system-design/kit';
import { board, trace } from './kit';

const LED = (g: number | boolean, color = LEDHEX.green) => ({ kind: 'led' as const, glow: typeof g === 'number' ? g : g ? 1 : 0, color });
const piHw = (on: boolean) => board({ name: 'Pi 5', supply: '3.3 V logic', rows: [{ pin: 'GPIO17', parts: [R('220 Ω'), LED(on)], mA: on ? 6 : 0, tone: on ? 'active' : undefined }] });

/* ---------------- Chapter 6: Raspberry Pi basics ---------------- */

const header = (hl: number[]) =>
  grid(
    [
      [1, '3.3V', '5V', 2],
      [3, 'GPIO2 SDA', '5V', 4],
      [5, 'GPIO3 SCL', 'GND', 6],
      [7, 'GPIO4', 'GPIO14 TX', 8],
      [9, 'GND', 'GPIO15 RX', 10],
      [11, 'GPIO17', 'GPIO18 PWM', 12],
    ].map((r, i): Cell[] => r.map((v, j) => ({ v, tone: (hl.includes(i * 2) && j < 2) || (hl.includes(i * 2 + 1) && j >= 2) ? ('active' as Tone) : typeof v === 'number' ? ('muted' as Tone) : undefined }))),
    { colHead: ['pin', 'name', 'name', 'pin'], title: 'First 12 pins of the 40-pin header' },
  );

const levelLab = lab('A 5 V sensor output needs to reach a 3.3 V Pi pin. Try it with and without a divider.', [ctl('d', 'Connection', ['direct', 'divider 1k / 2k'], 'r0p0')], (v, power) => {
  const direct = v.d === 0;
  const vin = power ? (direct ? 5 : 3.33) : 0;
  return {
    panel: board({ name: 'Pi 5', supply: '3.3 V max on pins', tone: direct && power ? 'swap' : undefined, rows: [{ pin: 'GPIO27', parts: direct ? [R('wire', { tone: 'swap' })] : [R('1 kΩ'), R('2 kΩ')], mA: power ? (direct ? 5 : 1.7) : 0, tone: direct && power ? 'swap' : 'compare' }], extra: [{ kind: 'text', id: 's', at: [6, 0.6], text: '5 V sensor out' }] }),
    readouts: [readout('pin sees', `${vin.toFixed(2)} V`, direct && power ? 'swap' : 'done'), readout('limit', '3.3 V')],
    note: direct ? '5 V on a Pi pin exceeds its 3.3 V limit and can permanently damage the processor.' : 'A 1 kΩ / 2 kΩ divider scales 5 V down to 3.33 V: safe. For fast or two-way signals, use a level-shifter module.',
  };
});

const PYBLINK = ['from gpiozero import LED', 'from time import sleep', 'led = LED(17)', 'while True:', '    led.on()', '    sleep(0.5)', '    led.off()', '    sleep(0.5)'];
const PYBTN = ['from gpiozero import LED, Button', 'from signal import pause', 'led = LED(17)', 'button = Button(2)', 'button.when_pressed = led.on', 'button.when_released = led.off', 'pause()'];
const btnPi = (p: boolean) => board({ name: 'Pi 5', rows: [{ pin: 'GPIO2', parts: [{ kind: 'button', on: p, label: p ? 'pressed' : 'released' }], mA: p ? 0.1 : 0, tone: p ? 'compare' : undefined }, { pin: 'GPIO17', parts: [R('220 Ω'), LED(p)], mA: p ? 6 : 0 }] });

const piBasics: Chapter['lessons'] = [
  { id: 'pi-os', models: ['pi5'], title: 'Raspberry Pi OS and the terminal', summary: 'Flash the card, boot, and give commands by typing', points: ['Raspberry Pi Imager writes Raspberry Pi OS to a microSD card and can set the Wi-Fi, username and SSH access before first boot.', 'Most hardware work happens in the terminal: a text window where you type commands.', 'With SSH enabled you can control the Pi from your laptop over Wi-Fi, with no screen or keyboard on the Pi at all.'], code: 'ssh pi@raspberrypi.local\nsudo apt update && sudo apt full-upgrade\npython3 --version\npinout', steps: trace(['ssh pi@raspberrypi.local', 'sudo apt update && sudo apt full-upgrade', 'python3 --version', 'pinout'], 'terminal', [[0, 'From your laptop, connect over the network. No screen needed on the Pi.', null], [1, 'Update the software. sudo runs a command as administrator.', null], [2, 'Python 3 is installed already.', null, { python: '3.11' }], [3, 'pinout prints a map of the 40-pin header right in the terminal.', null]]) },
  { id: 'gpio-numbering', models: ['pi5', 'pi4'], title: 'GPIO numbering', summary: 'Physical pin numbers and GPIO numbers are different', points: ['The header has physical pins numbered 1 to 40, odd on one side, even on the other.', 'Code uses GPIO numbers instead (also called BCM numbers). Physical pin 11 is GPIO17.', 'Mixing the two up is the most common beginner mistake. Keep a pinout card nearby, or run pinout.'], steps: () => [step('Physical numbers zig-zag across two rows.', header([])), step('Physical pin 11 is GPIO17, the one used for LEDs in this course.', header([10])), step('GPIO2 and GPIO3 are the I²C pins; GPIO14 and GPIO15 are the serial pins.', header([2, 4, 7, 9])), step('Power pins: 3.3 V, 5 V and several GND. The 5 V pins are for powering things, never for driving a GPIO pin.', header([0, 1, 3, 5, 8]))] },
  { id: 'gpiozero-blink', models: ['pi-button', 'pi5'], title: 'Blink in Python', summary: 'gpiozero turns hardware into simple Python objects', points: ['The gpiozero library comes with Raspberry Pi OS. LED(17) creates an object for an LED on GPIO17.', 'led.on(), led.off() and led.blink() do what they say. sleep() from the time module pauses.', 'Unlike an Arduino, the Pi runs this as one program among many, under Linux, so timing is only accurate to a few milliseconds.'], code: PYBLINK.join('\n'), parts: ['led', 'resistor'], steps: trace(PYBLINK, 'blink.py', [[2, 'Create an LED object on GPIO17.', piHw(false)], [4, 'Turn it on: GPIO17 goes to 3.3 V.', piHw(true), { GPIO17: 'HIGH' }], [5, 'Wait half a second.', piHw(true)], [6, 'Off.', piHw(false), { GPIO17: 'LOW' }], [3, 'And round the while loop again.', piHw(false)]]) },
  { id: 'pi-button', models: ['pi-button', 'button'], title: 'Button events', summary: 'Let the library call your code when something happens', points: ['Button(2) watches GPIO2 with an internal pull-up already on.', 'Instead of checking it in a loop, attach functions to events: when_pressed and when_released.', 'pause() keeps the program alive, waiting. Event-driven code like this is easy to extend with more buttons and sensors.'], code: PYBTN.join('\n'), parts: ['button', 'led'], steps: trace(PYBTN, 'button.py', [[3, 'Watch GPIO2. The internal pull-up holds it high.', btnPi(false)], [4, 'Connect the press event to the LED.', btnPi(false)], [6, 'Wait for events.', btnPi(false)], [4, 'Pressed: the library calls led.on().', btnPi(true)], [5, 'Released: led.off().', btnPi(false)]]) },
  { id: 'level-shift', models: ['pi5'], title: '3.3 V logic and level shifting', summary: 'Pi pins must never see 5 V', points: ['The Pi’s GPIO pins work at 3.3 V and connect straight to the main processor. More than 3.3 V on an input can destroy it.', 'Many sensors and Arduinos use 5 V. A simple voltage divider safely brings a 5 V output down to 3.3 V for the Pi to read.', 'Going the other way, 3.3 V usually reads as HIGH on a 5 V Arduino. For anything else, use a level-shifter module.'], code: 'Vout = 5 × 2k ÷ (1k + 2k) = 3.33 V', parts: ['resistor'], lab: levelLab, steps: tour(levelLab, [[{ d: 0 }, 'Direct: 5 V on a 3.3 V pin. Damage.'], [{ d: 1 }, 'Through a divider: 3.33 V. Safe.']]) },
];

/* ---------------- Chapter 7: Pi projects ---------------- */

const pwmPiLab = lab('Set the PWMLED value from Python.', [ctl('v', 'led.value', ['0', '0.25', '0.5', '1.0'], undefined, 2)], (v, power) => {
  const x = [0, 0.25, 0.5, 1][v.v];
  return { panel: board({ name: 'Pi 5', rows: [{ pin: 'GPIO18', parts: [R('220 Ω'), LED(power ? x : 0, LEDHEX.blue)], mA: power ? 6 * x : 0, tone: 'active' }] }), readouts: [readout('value', String(x)), readout('brightness', `${x * 100}%`, 'compare')], note: `PWMLED(18).value = ${x}: the pin is on ${x * 100}% of each cycle.` };
});

const dash = scene(
  [node('ph', 'Phone', 'phone', 0, 0.5, { w: 74 }), node('pi', 'Pi: Flask', 'server', 0.5, 0.5, { w: 96 }), node('led', 'GPIO17 LED', 'bell', 1, 0.0, { w: 104 }), node('t', 'Sensor', 'chart', 1, 1, { w: 82 })],
  [link('ph', 'pi', { label: 'Wi-Fi' }), link('pi', 'led'), link('pi', 't')],
  0.6,
);

const piProjects: Chapter['lessons'] = [
  { id: 'pi-pwm', models: ['pi-button', 'led'], title: 'Dimming with PWMLED', summary: 'A value from 0 to 1 sets brightness', points: ['gpiozero’s PWMLED uses PWM, just like Arduino’s analogWrite, but takes a value from 0.0 to 1.0.', 'led.pulse() fades in and out on its own, in the background.', 'GPIO12, 13, 18 and 19 have hardware PWM, which gives steadier timing than software PWM.'], code: 'from gpiozero import PWMLED\nled = PWMLED(18)\nled.value = 0.5\nled.pulse()', parts: ['led'], lab: pwmPiLab, steps: tour(pwmPiLab, [[{ v: 0 }, 'Off.'], [{ v: 1 }, 'A quarter.'], [{ v: 3 }, 'Full.']]) },
  { id: 'pi-i2c', models: ['pi5'], title: 'I²C sensors on the Pi', summary: 'Enable I²C, find the address, read the data', points: ['Turn on I²C in raspi-config (Interface Options), then wire SDA to GPIO2 and SCL to GPIO3, with 3.3 V and GND.', 'i2cdetect -y 1 scans the bus and prints the address of everything it finds.', 'Python libraries such as smbus2, or a sensor’s own library, then read values in a few lines.'], code: 'i2cdetect -y 1\n\nfrom smbus2 import SMBus\nbus = SMBus(1)\nraw = bus.read_byte_data(0x76, 0xFA)', steps: () => [step('Run i2cdetect: each found device shows its address in the grid.', grid([['00', '··', '··', '··'], ['30', '··', '··', '3c'], ['70', '··', '··', '76']].map((r): Cell[] => r.map((v, j) => ({ v, tone: v === '3c' || v === '76' ? ('found' as Tone) : j === 0 ? ('muted' as Tone) : undefined }))), { colHead: ['', '', '', ''], title: 'i2cdetect -y 1' })), step('0x3C is a display and 0x76 is a temperature sensor. Now read register 0xFA from 0x76.', code(['from smbus2 import SMBus', 'bus = SMBus(1)', 'raw = bus.read_byte_data(0x76, 0xFA)'], 2, 'read.py'), { raw: 131 })] },
  { id: 'pi-web', models: ['pi5'], title: 'A web dashboard', summary: 'Control pins from your phone through a small Python web server', points: ['Because the Pi is a full computer on your network, it can run a web server. Flask makes one in a few lines of Python.', 'A page on your phone sends a request; the Flask route switches a GPIO pin or reads a sensor and replies.', 'Keep it on your home network, or add a password, before exposing anything to the internet.'], code: 'from flask import Flask\nfrom gpiozero import LED\napp, led = Flask(__name__), LED(17)\n\n@app.route("/on")\ndef on():\n    led.on()\n    return "on"', steps: () => {
    const on = [pk('ph', 'pi', 'GET /on'), pk('pi', 'led', 'on()')];
    const read = [pk('ph', 'pi', 'GET /temp'), pk('pi', 't', 'read'), res('t', 'pi', '23.4'), res('pi', 'ph', '23.4 °C')];
    return [step('Flask runs on the Pi. Your phone, on the same Wi-Fi, opens its page.', dash({ tone: { pi: 'active' } })), step('Tap "on": the phone requests /on, and the route calls led.on().', dash({ tone: { pi: 'active', led: 'found' }, packets: on, links: trail(on) })), step('Tap "temperature": the route reads the sensor and returns the value to show on the page.', dash({ tone: { pi: 'active', t: 'compare' }, packets: read, links: trail(read) }))];
  } },
  { id: 'pi4-vs-pi5', models: ['pi4', 'pi5'], title: 'Pi 4 or Pi 5', summary: 'Same header and code, more speed and power needs', points: ['Your GPIO code works on both: same 40-pin header, same gpiozero library.', 'The Pi 5 is two to three times faster, has a power button, real-time clock and a PCIe connector for fast SSDs. It runs hotter and wants a 5 A supply and a cooler.', 'For a simple sensor or LED project, a Pi 4, or even a Pi Zero 2 W, is plenty. Choose the Pi 5 for heavy jobs like vision, AI or a desktop.'], steps: () => [step('Speed.', meter([{ label: 'Pi 4', value: 1, display: '1.8 GHz A72', tone: 'visited' }, { label: 'Pi 5', value: 2.5, display: '2.4 GHz A76', tone: 'active' }], { max: 2.5, title: 'Relative CPU speed' })), step('Power supply needed for full performance.', meter([{ label: 'Pi 4', value: 3, display: '5 V 3 A', tone: 'visited' }, { label: 'Pi 5', value: 5, display: '5 V 5 A', tone: 'active' }], { max: 5 })), step('Both: same 40 pins, same Python.', grid([['GPIO header', '✓', '✓'], ['gpiozero', '✓', '✓'], ['power button', '–', '✓'], ['PCIe SSD', '–', '✓']].map((r): Cell[] => r.map((v) => ({ v, tone: v === '✓' ? ('done' as Tone) : undefined }))), { colHead: ['', 'Pi 4', 'Pi 5'] }))] },
];

/* ---------------- Chapter 8: both together ---------------- */

const duo = scene(
  [node('ph', 'Phone', 'phone', 0, 0.0, { w: 72 }), node('pi', 'Pi', 'server', 0.3, 0.5, { w: 70, sub: 'brain' }), node('ard', 'Arduino', 'worker', 0.7, 0.5, { w: 90, sub: 'muscle' }), node('m', 'Motors', 'gateway', 1, 0.0, { w: 78 }), node('s', 'Distance', 'search', 1, 1, { w: 84 }), node('cam', 'Camera', 'globe', 0, 1, { w: 82 })],
  [link('ph', 'pi', { label: 'Wi-Fi' }), link('pi', 'ard'), link('ard', 'm'), link('ard', 's'), link('pi', 'cam')],
  0.7,
);

const together: Chapter['lessons'] = [
  { id: 'which-board', models: ['uno', 'pi5'], title: 'Which board for which job', summary: 'Precise timing on the Arduino, networking and thinking on the Pi', points: ['Arduino strengths: instant start, exact microsecond timing, 5 V pins, very low power, nothing to corrupt if the power is cut.', 'Pi strengths: Wi-Fi, a filesystem, cameras, screens, Python libraries for everything, enough power for computer vision.', 'When a project needs both, split the work and connect them with a USB cable.'], steps: () => {
    const jobs = [['blink, read buttons', 'either'], ['drive servos and steppers smoothly', 'Arduino'], ['battery-powered for months', 'Arduino'], ['host a web page', 'Pi'], ['camera and vision', 'Pi'], ['log to files, databases', 'Pi']];
    const table = (show: string[]) => grid(jobs.map(([a, b]): Cell[] => [{ v: a }, show.includes(b) ? { v: b, tone: b === 'Arduino' ? 'active' : b === 'Pi' ? 'visited' : 'done' } : { v: '?', tone: 'muted' }]), { colHead: ['job', 'board'] });
    return [
      step('Six jobs. Which board would you pick for each?', table([])),
      step('Simple inputs and outputs: either board will do.', table(['either'])),
      step('Exact timing and months on a battery: the Arduino, which has no operating system to interrupt it or keep awake.', table(['either', 'Arduino'])),
      step('Networking, cameras and files: the Pi, which is a full Linux computer.', table(['either', 'Arduino', 'Pi'])),
    ];
  } },
  { id: 'pi-arduino-serial', models: ['pi5', 'uno'], title: 'Linking Pi and Arduino', summary: 'A USB cable gives a serial line between them', points: ['Plug the Arduino into the Pi’s USB. It appears as /dev/ttyACM0 (some clone boards show up as /dev/ttyUSB0). The pyserial library opens it like a file.', 'Agree on simple text commands, one per line, like "L1" to turn a light on, and replies like "OK" or sensor values.', 'USB also powers the Arduino and avoids any 5 V and 3.3 V mismatch on the pins.'], code: '# Pi, Python\nimport serial\nard = serial.Serial("/dev/ttyACM0", 115200)\nard.write(b"L1\\n")\nprint(ard.readline())\n\n// Arduino\nif (Serial.readStringUntil(\'\\n\') == "L1") digitalWrite(13, HIGH);', steps: () => {
    const cmd = [pk('pi', 'ard', 'L1')];
    const ok = [res('ard', 'pi', 'OK')];
    return [step('The Pi and the Arduino, linked by one USB cable.', duo({ hide: ['ph', 'm', 's', 'cam'] })), step('Python writes "L1" followed by a new line.', duo({ hide: ['ph', 'm', 's', 'cam'], tone: { pi: 'active' }, packets: cmd, links: trail(cmd) })), step('The Arduino reads the line, switches pin 13 on, and replies "OK".', duo({ hide: ['ph', 'm', 's', 'cam'], tone: { ard: 'found' }, packets: ok, links: trail(ok, 'done') }))];
  } },
  { id: 'brain-and-muscle', models: ['pi5', 'uno', 'motor', 'ultrasonic'], title: 'Brain and muscle: a rover', summary: 'The Pi decides, the Arduino drives and senses', points: ['In a rover, the Arduino handles everything time-critical: motor PWM, reading the distance sensor many times a second, stopping instantly if something is too close.', 'The Pi handles the high-level work: the camera, deciding where to go, and talking to your phone.', 'They exchange short messages: the Pi sends "drive forward at 60%"; the Arduino reports distances and obeys, but keeps the right to stop on its own.'], steps: () => {
    const look = [pk('cam', 'pi', 'frame')];
    const go = [pk('pi', 'ard', 'F60')];
    const drive = [evt('ard', 'm', 'PWM')];
    const near = [pk('s', 'ard', '12 cm')];
    return [step('Camera frames go to the Pi, which decides the path is clear.', duo({ hide: ['ph'], tone: { pi: 'active' }, packets: look, links: trail(look) })), step('It sends "F60": forward at 60%.', duo({ hide: ['ph'], tone: { pi: 'active', ard: 'compare' }, packets: go, links: trail(go) })), step('The Arduino drives the motors with PWM.', duo({ hide: ['ph'], tone: { ard: 'active', m: 'active' }, packets: drive, links: trail(drive, 'compare') })), step('The distance sensor reads 12 cm. The Arduino stops the motors itself, at once, then tells the Pi.', duo({ hide: ['ph'], tone: { ard: 'swap', m: 'muted', s: 'compare' }, packets: [...near, res('ard', 'pi', 'STOP')], links: { 's-ard': 'compare', 'pi-ard': 'swap' } }))];
  } },
  { id: 'remote-wifi', models: ['pi5', 'motor'], title: 'Remote control over Wi-Fi', summary: 'Phone to Pi over the network, Pi to Arduino over serial', points: ['Put a small web page on the Pi with arrow buttons. Each tap sends a command over Wi-Fi.', 'The Pi forwards it to the Arduino over serial, and the Arduino drives the motors.', 'Add a safety rule on the Arduino: if no command arrives for half a second, stop. Then a dropped Wi-Fi connection never leaves the rover running away.'], code: '// Arduino safety timeout\nif (millis() - lastCommand > 500) stopMotors();', steps: () => {
    const tap = [pk('ph', 'pi', '↑'), pk('pi', 'ard', 'F60'), evt('ard', 'm', 'PWM')];
    return [step('Tap forward on the phone.', duo({ hide: ['s', 'cam'], tone: { ph: 'active' }, packets: tap.slice(0, 1), links: trail(tap.slice(0, 1)) })), step('The Pi forwards it as a serial command, and the Arduino drives.', duo({ hide: ['s', 'cam'], tone: { pi: 'active', ard: 'active', m: 'active' }, packets: tap, links: trail(tap) })), step('Wi-Fi drops. No new commands arrive, so after 500 ms the Arduino stops the motors on its own.', duo({ hide: ['s', 'cam'], tone: { ph: 'muted', ard: 'swap', m: 'muted' }, links: { 'ph-pi': 'swap' } }), { 'since last command': '520 ms' })];
  } },
];

export const makersPi: Chapter = { id: 'pi-basics', title: 'Raspberry Pi basics', blurb: 'The terminal, the GPIO header and Python with gpiozero.', lessons: piBasics };
export const makersPiProjects: Chapter = { id: 'pi-projects', title: 'Pi projects', blurb: 'Dimming, I²C sensors, a web dashboard, and choosing between Pi models.', lessons: piProjects };
export const makersTogether: Chapter = { id: 'together', title: 'Pi and Arduino together', blurb: 'Split the work between a brain and a muscle, and connect them.', lessons: together };

