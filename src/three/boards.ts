import { Builder, type V3 } from './geo';
import { C } from './parts';

const P = 2.54;

/** A row of female header sockets; returns the top centre of each socket. */
function femaleHeader(b: Builder, x: number, y: number, z: number, n: number, part: string): V3[] {
  b.group(2, part);
  b.box(x, y - 1.27, z, n * P, P, 8.5, '#202022');
  const holes: [number, number][] = Array.from({ length: n }, (_, i) => [x + P / 2 + i * P, y]);
  b.dots(holes, 1.0, z + 8.51, '#050506');
  return holes.map(([hx, hy]) => [hx, hy, z + 8.5]);
}

/** Male pins on a black base, in rows. Returns the pin tips. */
function maleHeader(b: Builder, x: number, y: number, z: number, cols: number, rows: number, part: string, baseLayer = 2): V3[] {
  b.group(baseLayer, part);
  b.box(x, y, z, cols * P, rows * P, 2.5, '#1b1b1d');
  const tips: V3[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const px = x + P / 2 + c * P;
      const py = y + P / 2 + r * P;
      b.group(2, part);
      b.box(px - 0.32, py - 0.32, z + 2.5, 0.64, 0.64, 6, C.gold);
      tips.push([px, py, z + 8.5]);
    }
  return tips;
}

const ringHole = (b: Builder, x: number, y: number, z: number) => {
  b.disc(x, y, 1.7, z, '#d9d4b8');
  b.disc(x, y, 1.1, z + 0.005, '#e9e9e6');
};

/* ---------------- Arduino Uno ---------------- */

export type UnoPins = { d: (n: number) => V3; gnd: V3; v5: V3; a: (n: number) => V3 };

export function uno(b: Builder, o: { on?: boolean; l13?: boolean; callouts?: boolean } = {}): UnoPins {
  const T = 1.6;
  const z = T + 0.01;
  b.group(0, 'pcb', 'uno-pcb');
  b.prism([[0, 0], [66.1, 0], [68.6, 2.5], [68.6, 50.8], [66.1, 53.3], [0, 53.3]], 0, T, '#0f7d89');
  b.group(1, undefined, 'uno-print');
  ringHole(b, 14, 2.5, z);
  ringHole(b, 15.3, 50.7, z);
  ringHole(b, 66, 7.6, z);
  ringHole(b, 66, 35.5, z);
  b.print('UNO', 47, 27.5, z, 8, '#f6f6f2', { bold: true });
  b.print('ARDUINO', 47, 37.8, z, 3.4, '#f6f6f2', { bold: true });
  b.print('DIGITAL (PWM ~)', 46, 44.4, z, 1.9, '#f6f6f2');
  b.print('ANALOG IN', 57.6, 6.6, z, 1.9, '#f6f6f2');
  b.print('POWER', 37, 6.6, z, 1.9, '#f6f6f2');
  b.print('L', 24.5, 40.4, z, 1.5, '#f6f6f2');
  b.print('TX', 24.5, 37.7, z, 1.4, '#f6f6f2');
  b.print('RX', 24.5, 35.4, z, 1.4, '#f6f6f2');
  b.print('ON', 60.6, 20.5, z, 1.4, '#f6f6f2');
  const dLabels = ['', '', 'AREF', 'GND', '13', '12', '~11', '~10', '~9', '8'];
  const dLabels2 = ['7', '~6', '~5', '4', '~3', '2', 'TX→1', 'RX←0'];
  dLabels.forEach((t, i) => t && b.print(t, 18 + P / 2 + i * P, 47.6, z, 1.05, '#f6f6f2'));
  dLabels2.forEach((t, i) => b.print(t, 45 + P / 2 + i * P, 47.6, z, 1.05, '#f6f6f2'));
  ['IOREF', 'RESET', '3V3', '5V', 'GND', 'GND', 'VIN'].forEach((t, i) => b.print(t, 27 + P / 2 + (i + 1) * P, 4.4, z, 0.95, '#f6f6f2'));
  ['A0', 'A1', 'A2', 'A3', 'A4', 'A5'].forEach((t, i) => b.print(t, 50 + P / 2 + i * P, 4.4, z, 1.05, '#f6f6f2'));

  const top1 = femaleHeader(b, 18, 50.8, T, 10, 'digital');
  const top2 = femaleHeader(b, 45, 50.8, T, 8, 'digital');
  const pwr = femaleHeader(b, 27, 2.5, T, 8, 'power');
  const ana = femaleHeader(b, 50, 2.5, T, 6, 'analog');

  // USB-B
  b.group(2, 'usb');
  b.box(-6.3, 32, T, 16, 12, 10.9, C.metal);
  b.patch([[-6.31, 34, T + 2], [-6.31, 42, T + 2], [-6.31, 42, T + 9], [-6.31, 34, T + 9]], [-1, 0, 0], '#2a2a2d');
  // Barrel jack
  b.group(2, 'jack');
  b.box(-1.8, 3.3, T, 14, 9, 11, C.black);
  const ring: V3[] = Array.from({ length: 14 }, (_, i): V3 => [-1.81, 7.8 + 3 * Math.cos((i / 14) * Math.PI * 2), T + 5.5 + 3 * Math.sin((i / 14) * Math.PI * 2)]);
  b.patch(ring, [-1, 0, 0], '#4a4a4e');
  // Regulator and capacitors
  b.group(2);
  b.box(13, 15, T, 6.5, 6.5, 2.3, C.black);
  for (const x of [16, 22]) {
    b.group(2);
    b.frustum([x, 8, T], 3, 3, 6.5, '#2a2f3a', undefined, 16);
  }
  // ATmega328P in its socket
  b.group(2, 'mcu');
  b.box(30.5, 8.6, T, 36, 8.6, 2.2, '#2c2c2f');
  b.box(31, 9, T + 2.2, 35, 7.6, 3, '#151517');
  b.disc(32.3, 12.8, 0.8, T + 5.21, '#3c3c40');
  b.print('ATMEGA328P', 49, 12.1, T + 5.22, 1.7, '#b9b9bd');
  for (let i = 0; i < 14; i++) {
    const x = 31.9 + i * P;
    b.group(2, 'mcu');
    b.box(x, 8.2, T + 2.2, 0.6, 0.6, 2.2, C.lead);
    b.group(2, 'mcu');
    b.box(x, 16.8, T + 2.2, 0.6, 0.6, 2.2, C.lead);
  }
  // USB chip, crystal, reset button
  b.group(2, 'usbchip');
  b.box(16.5, 33.5, T, 6.5, 6.5, 1, '#151517');
  b.group(2);
  b.prism([[25, 27], [33, 27], [34, 29], [33, 31], [25, 31], [24, 29]], T, 3.5, C.metal);
  b.group(2, 'reset');
  b.box(1.6, 44.4, T, 6, 6, 3.4, C.metal);
  b.frustum([4.6, 47.4, T + 3.4], 1.7, 1.7, 1.3, '#a4231f');
  // ICSP
  maleHeader(b, 63, 23.4, T, 2, 3, 'icsp');
  // Status LEDs
  const ledBox = (x: number, y: number, col: string, lit: boolean) => {
    b.group(2, 'l13');
    b.box(x, y, T, 1.6, 0.8, 0.6, col, lit ? { glow: col } : undefined);
  };
  ledBox(26.5, 40.6, '#f5a524', !!o.l13);
  ledBox(26.5, 37.9, '#f5a524', false);
  ledBox(26.5, 35.6, '#f5a524', false);
  b.group(2);
  b.box(57, 21, T, 1.6, 0.8, 0.6, '#4ade80', o.on ? { glow: '#4ade80' } : undefined);

  if (o.callouts !== false) {
    b.callout('usb', 'USB port', [-6.3, 38, T + 11], 'Powers the board, uploads your sketch and carries Serial messages to the computer.');
    b.callout('jack', 'Power jack', [5, 7.8, T + 11], 'Plug in 7 to 12 V from a battery or adapter when there is no USB.');
    b.callout('digital', 'Digital pins 0 to 13', [40, 50.8, T + 8.5], 'Inputs or outputs at 0 V or 5 V. Pins marked ~ can do PWM. 0 and 1 are also the serial line.');
    b.callout('analog', 'Analog inputs A0 to A5', [57.6, 2.5, T + 8.5], 'Measure a voltage from 0 to 5 V as a number from 0 to 1023.');
    b.callout('power', 'Power pins', [37, 2.5, T + 8.5], '5 V, 3.3 V and GND to power your parts. VIN is the raw supply from the jack.');
    b.callout('mcu', 'ATmega328P', [48.5, 12.8, T + 5.2], 'The microcontroller: it runs your sketch. 32 KB of program memory, 16 MHz.');
    b.callout('reset', 'Reset button', [4.6, 47.4, T + 4.7], 'Restarts your sketch from setup().');
    b.callout('l13', 'Built-in LED “L”', [27.3, 41, T + 0.6], 'Wired to pin 13, so Blink works with nothing plugged in.');
    b.callout('usbchip', 'USB-to-serial chip', [19.7, 36.7, T + 1], 'Translates between USB and the microcontroller’s serial pins.');
    b.callout('icsp', 'ICSP header', [65.5, 27.2, T + 8.5], 'For programming the chip directly, without the USB bootloader.');
  }

  const digital = [...top2].reverse(); // D0..D7
  const upper = top1.slice(4).reverse(); // D8..D13
  return {
    d: (n: number) => (n < 8 ? digital[n] : upper[n - 8]),
    gnd: top1[3],
    v5: pwr[4],
    a: (n: number) => ana[n],
  };
}

/* ---------------- Raspberry Pi 4 and 5 ---------------- */

export type PiPins = { gpio: (physical: number) => V3 };

export function pi(b: Builder, ver: 4 | 5, o: { callouts?: boolean } = {}): PiPins {
  const T = 1.4;
  const z = T + 0.01;
  const W = 85, D = 56;
  b.group(0, 'pcb', `pi${ver}-pcb`);
  const r = 3;
  const corner = (cx: number, cy: number, a0: number) => Array.from({ length: 4 }, (_, i): [number, number] => [cx + r * Math.cos(a0 + (i / 3) * (Math.PI / 2)), cy + r * Math.sin(a0 + (i / 3) * (Math.PI / 2))]);
  b.prism([...corner(r, r, Math.PI), ...corner(W - r, r, -Math.PI / 2), ...corner(W - r, D - r, 0), ...corner(r, D - r, Math.PI / 2)], 0, T, '#1e7a3c');

  b.group(1, undefined, `pi${ver}-print`);
  for (const [x, y] of [[3.5, 3.5], [61.5, 3.5], [3.5, 52.5], [61.5, 52.5]]) ringHole(b, x, y, z);
  if (ver === 5) {
    b.print('Raspberry Pi 5', 30, 41.5, z, 3.6, '#f4f4ef', { bold: true });
    b.print('© Raspberry Pi Ltd 2023', 30, 37.8, z, 1.4, '#f4f4ef');
  } else {
    b.print('Raspberry Pi 4 Model B', 30, 41.5, z, 2.8, '#f4f4ef', { bold: true });
    b.print('© Raspberry Pi 2018', 30, 38, z, 1.4, '#f4f4ef');
  }
  b.print('1', 6.2, 51.3, z, 1.1, '#f4f4ef');
  b.print('GPIO', 32, 47.4, z, 1.5, '#f4f4ef');

  const pins = maleHeader(b, 7.1, 50, T, 20, 2, 'gpio', 1.8);

  // Processor and memory
  b.group(2, 'soc');
  if (ver === 5) {
    b.box(22, 18, T, 16.5, 16.5, 1.8, C.metal);
    b.print('BCM2712', 30.2, 25.6, T + 1.81, 2, '#6b6f75');
  } else {
    b.box(22, 19, T, 15, 15, 1.4, C.metal);
    b.print('BCM2711', 29.5, 25.8, T + 1.41, 2, '#6b6f75');
  }
  b.group(2, 'ram');
  b.box(42, 20, T, 13, 11, 1.1, '#151517');
  b.print(ver === 5 ? 'LPDDR4X' : 'LPDDR4', 48.5, 25, T + 1.11, 1.4, '#8b8b90');
  if (ver === 5) {
    b.group(2, 'rp1');
    b.box(57, 6, T, 8, 8, 1, '#151517');
    b.print('RP1', 61, 9.6, T + 1.01, 1.6, '#8b8b90');
  }
  // Wi-Fi can
  b.group(2, 'wifi');
  b.box(6, 22, T, 12, 10, 1.4, C.tin);

  // Right-hand ports
  const eth = (y: number) => {
    b.group(2, 'eth');
    b.box(66, y, T, 21.5, 16, 13.5, C.metal);
    b.patch([[87.51, y + 2.5, T + 2], [87.51, y + 13.5, T + 2], [87.51, y + 13.5, T + 10.5], [87.51, y + 2.5, T + 10.5]], [1, 0, 0], '#2a2a2d');
    b.patch([[87.52, y + 2.6, T + 10.8], [87.52, y + 4.6, T + 10.8], [87.52, y + 4.6, T + 12.4], [87.52, y + 2.6, T + 12.4]], [1, 0, 0], '#f5a524');
    b.patch([[87.52, y + 11.4, T + 10.8], [87.52, y + 13.4, T + 10.8], [87.52, y + 13.4, T + 12.4], [87.52, y + 11.4, T + 12.4]], [1, 0, 0], '#4ade80');
  };
  const usb = (y: number, three: boolean) => {
    b.group(2, three ? 'usb3' : 'usb2');
    b.box(70, y, T, 17.5, 13.5, 15.6, C.metal);
    for (const zz of [T + 2, T + 9.4]) {
      b.patch([[87.51, y + 1.2, zz], [87.51, y + 12.3, zz], [87.51, y + 12.3, zz + 5], [87.51, y + 1.2, zz + 5]], [1, 0, 0], '#2a2a2d');
      b.patch([[87.52, y + 2.2, zz + 2.2], [87.52, y + 11.3, zz + 2.2], [87.52, y + 11.3, zz + 3.6], [87.52, y + 2.2, zz + 3.6]], [1, 0, 0], three ? '#2563eb' : '#111113');
    }
  };
  if (ver === 5) {
    usb(39.5, false);
    usb(21.5, true);
    eth(2.5);
  } else {
    eth(39.5);
    usb(21.5, false);
    usb(3.5, true);
  }

  // Bottom-edge ports
  b.group(2, 'power');
  b.box(7, -1.3, T, 9, 7.4, 3.2, C.metal);
  b.patch([[7.8, -1.31, T + 0.6], [15.2, -1.31, T + 0.6], [15.2, -1.31, T + 2.6], [7.8, -1.31, T + 2.6]], [0, -1, 0], '#2a2a2d');
  for (const x of [22.5, 36]) {
    b.group(2, 'hdmi');
    b.box(x, -1.2, T, 7.2, 7.4, 3.1, C.metal);
    b.patch([[x + 0.8, -1.21, T + 0.7], [x + 6.4, -1.21, T + 0.7], [x + 6.4, -1.21, T + 2.4], [x + 0.8, -1.21, T + 2.4]], [0, -1, 0], '#2a2a2d');
  }
  if (ver === 4) {
    b.group(2, 'audio');
    b.box(50, -2.4, T, 7, 13, 6, C.black);
    const ring: V3[] = Array.from({ length: 12 }, (_, i): V3 => [53.5 + 1.8 * Math.cos((i / 12) * Math.PI * 2), -2.41, T + 3 + 1.8 * Math.sin((i / 12) * Math.PI * 2)]);
    b.patch(ring, [0, -1, 0], '#4a4a4e');
    b.group(2, 'mipi');
    b.box(45, 3, T, 3.4, 22, 5.5, '#efede6');
    b.box(45.4, 3.4, T + 5.5, 2.6, 21.2, 0.6, C.black);
    b.group(2, 'mipi');
    b.box(1, 16, T, 3.4, 22, 5.5, '#efede6');
    b.box(1.4, 16.4, T + 5.5, 2.6, 21.2, 0.6, C.black);
  } else {
    b.group(2, 'button');
    b.box(-0.6, 6, T, 3.4, 4, 2.6, '#e7e5df');
    for (const x of [46, 51.5]) {
      b.group(2, 'mipi');
      b.box(x, 1, T, 4, 15, 1.2, '#1b1b1d');
      b.box(x + 0.4, 1.4, T + 1.2, 3.2, 14.2, 0.4, '#efede6');
    }
    b.group(2, 'pcie');
    b.box(0.6, 34, T, 4, 15, 1.2, '#1b1b1d');
    b.box(1, 34.4, T + 1.2, 3.2, 14.2, 0.4, '#efede6');
    b.group(2, 'fan');
    b.box(64, 44, T, 3, 6.6, 4, '#efede6');
  }
  // microSD card, under the board on the left edge
  b.group(2, 'sd', `pi${ver}-sd`);
  b.box(-2.6, 22, -1.6, 15, 11, 1.2, '#454a52');

  if (o.callouts !== false) {
    b.callout('gpio', '40-pin GPIO header', [32.5, 52.5, T + 8.5], 'Where your circuits connect. 3.3 V logic: never put 5 V on these pins.');
    b.callout('soc', ver === 5 ? 'BCM2712 processor' : 'BCM2711 processor', [30, 26, T + 1.8], ver === 5 ? 'Four Cortex-A76 cores at 2.4 GHz, about 2 to 3 times faster than a Pi 4.' : 'Four Cortex-A72 cores at 1.8 GHz.');
    b.callout('ram', 'Memory (RAM)', [48.5, 25.5, T + 1.1], ver === 5 ? '2, 4, 8 or 16 GB.' : '1, 2, 4 or 8 GB.');
    b.callout('usb3', 'USB 3.0 ports', [87.5, ver === 5 ? 28 : 10, T + 15.6], 'The blue ones: fast, for drives and cameras.');
    b.callout('usb2', 'USB 2.0 ports', [87.5, ver === 5 ? 46 : 28, T + 15.6], 'For keyboards, mice and an Arduino.');
    b.callout('eth', 'Gigabit Ethernet', [87.5, ver === 5 ? 10.5 : 47.5, T + 13.5], 'Wired network. Wi-Fi and Bluetooth are built in too.');
    b.callout('power', 'USB-C power', [11.5, -1.3, T + 3.2], ver === 5 ? 'Needs 5 V. A 5 A supply unlocks full USB power.' : 'Needs a 5 V, 3 A supply.');
    b.callout('hdmi', 'Two micro-HDMI', [33, -1.2, T + 3.1], 'Drive two 4K screens.');
    b.callout('mipi', ver === 5 ? 'Camera and display connectors' : 'Camera and display connectors', ver === 5 ? [48, 8.5, T + 1.6] : [46.7, 14, T + 6.1], 'Ribbon cables plug in here for the Pi camera and touch screens.');
    b.callout('sd', 'microSD card', [-2.6, 27.5, -1], 'Holds Raspberry Pi OS. Slides in underneath.');
    if (ver === 4) b.callout('audio', 'Audio and video jack', [53.5, -2.4, T + 6], '3.5 mm headphone and composite video out.');
    else {
      b.callout('button', 'Power button', [1, 8, T + 2.6], 'New on the Pi 5: press to start or shut down safely.');
      b.callout('pcie', 'PCIe connector', [2.6, 41.5, T + 1.6], 'Attach a fast NVMe SSD with an adapter board.');
      b.callout('rp1', 'RP1 I/O chip', [61, 10, T + 1], 'Raspberry Pi’s own chip that runs the GPIO, USB and Ethernet.');
      b.callout('fan', 'Fan connector', [65.5, 47.3, T + 4], 'The Pi 5 runs hot; plug the Active Cooler in here.');
    }
    b.callout('wifi', 'Wi-Fi and Bluetooth', [12, 27, T + 1.4], 'The wireless chip sits under this metal shield.');
  }

  // Physical pin n: odd pins on the inner row (y 51.27), even on the outer (y 53.81).
  return {
    gpio: (n: number) => {
      const col = Math.floor((n - 1) / 2);
      const row = n % 2 === 1 ? 0 : 1;
      return pins[row * 20 + col];
    },
  };
}
