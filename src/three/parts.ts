import { Builder, type V3 } from './geo';

/** Shared colours. */
export const C = {
  metal: '#c7cbd1',
  steel: '#9aa1aa',
  tin: '#d9dde2',
  black: '#1d1d1f',
  dark: '#2a2a2d',
  hole: '#3b3b3e',
  white: '#f3f3ef',
  gold: '#d4a93c',
  lead: '#b8bcc2',
  red: '#e0393e',
  blue: '#2563eb',
  resistor: '#d8c39a',
};

export const LEDC: Record<string, { body: string; glow: string }> = {
  red: { body: '#d8454a', glow: '#ff4d4f' },
  green: { body: '#3fae5a', glow: '#4ade80' },
  blue: { body: '#3b6fd8', glow: '#60a5fa' },
  yellow: { body: '#e3b62f', glow: '#fde047' },
};

/** Resistor band colours, by digit. */
export const BAND = ['#1d1d1f', '#7a4a21', '#d8343a', '#ef7d22', '#f2cf2d', '#2f9e4f', '#2f62d8', '#7c4ad6', '#8e8e93', '#fafafa'];
export const GOLD_BAND = '#c9a33a';

/** Bands for a value in ohms (two digits and a multiplier). */
export function bandsFor(ohms: number): string[] {
  const e = Math.floor(Math.log10(ohms)) - 1;
  const d = Math.round(ohms / 10 ** e);
  return [BAND[Math.floor(d / 10)], BAND[d % 10], BAND[Math.max(0, e)], GOLD_BAND];
}

/* ---------------- parts that sit on a breadboard ---------------- */

/** A resistor lying flat between two holes. a and b are hole tops. */
export function resistorAt(b: Builder, a: V3, c: V3, ohms: number, part = 'res') {
  const h = 3.2;
  const A: V3 = [a[0], a[1], a[2] + h];
  const Cc: V3 = [c[0], c[1], c[2] + h];
  b.group(2, part);
  b.wire([[a[0], a[1], a[2] - 0.5], A, Cc, [c[0], c[1], c[2] - 0.5]], 0.3, C.lead);
  const mid: V3 = [(A[0] + Cc[0]) / 2, (A[1] + Cc[1]) / 2, h + a[2]];
  const dir = [Cc[0] - A[0], Cc[1] - A[1], 0];
  const len = Math.hypot(dir[0], dir[1]);
  const ux = dir[0] / len, uy = dir[1] / len;
  const p = (t: number): V3 => [mid[0] + ux * t, mid[1] + uy * t, mid[2]];
  b.group(2, part);
  b.tube(p(-3.2), p(3.2), 1.15, C.resistor, 14);
  b.tube(p(-3.4), p(-2.2), 1.3, C.resistor, 14);
  b.tube(p(2.2), p(3.4), 1.3, C.resistor, 14);
  const bands = bandsFor(ohms);
  [-2.6, -1.5, -0.5, 2.0].forEach((t, i) => b.tube(p(t), p(t + 0.55), i === 0 ? 1.34 : 1.2, bands[i], 14));
}

/** An LED standing in two holes: a is the anode (long leg), k the cathode. */
export function ledAt(b: Builder, a: V3, k: V3, color: keyof typeof LEDC, on: boolean, part = 'led') {
  const lift = 7;
  const c: V3 = [(a[0] + k[0]) / 2, (a[1] + k[1]) / 2, a[2] + lift];
  b.group(2, part);
  b.wire([[a[0], a[1], a[2] - 0.5], [a[0], a[1], c[2] - 1], [c[0] - 0.6, c[1], c[2]]], 0.28, C.lead);
  b.group(2, part);
  b.wire([[k[0], k[1], k[2] - 0.5], [k[0], k[1], c[2] - 1], [c[0] + 0.6, c[1], c[2]]], 0.28, C.lead);
  ledHead(b, c, color, on, part);
}

function ledHead(b: Builder, c: V3, color: keyof typeof LEDC, on: boolean, part: string) {
  const col = LEDC[color];
  b.group(2, part);
  b.frustum(c, 2.95, 2.95, 1, col.body, { opacity: 0.92 });
  b.frustum([c[0], c[1], c[2] + 1], 2.5, 2.5, 4.2, col.body, on ? { glow: col.glow } : { opacity: 0.9 });
  b.dome([c[0], c[1], c[2] + 5.2], 2.5, col.body, on ? { glow: col.glow } : { opacity: 0.9 });
}

/** A tactile button across the centre channel; corners are hole tops. */
export function buttonAt(b: Builder, c: V3, pressed: boolean, part = 'button') {
  b.group(2, part);
  b.box(c[0] - 3, c[1] - 3, c[2], 6, 6, 3.4, C.black);
  b.box(c[0] - 3, c[1] - 3, c[2] + 3.4, 6, 6, 0.3, C.metal);
  b.frustum([c[0], c[1], c[2] + 3.7], 1.7, 1.7, pressed ? 0.4 : 1.4, C.dark);
}

/** A jumper wire from one hole (or pin) to another, arching up between. */
export function jumper(b: Builder, a: V3, c: V3, color: string, rise = 7, part?: string) {
  b.group(2, part);
  const top = Math.max(a[2], c[2]) + rise;
  const mid1: V3 = [a[0] + (c[0] - a[0]) * 0.15, a[1] + (c[1] - a[1]) * 0.15, top];
  const mid2: V3 = [a[0] + (c[0] - a[0]) * 0.85, a[1] + (c[1] - a[1]) * 0.85, top];
  b.wire([[a[0], a[1], a[2] + 4], [a[0], a[1], a[2] + rise * 0.6], mid1, mid2, [c[0], c[1], c[2] + rise * 0.6], [c[0], c[1], c[2] + 4]], 0.75, color);
  b.group(2, part);
  b.box(a[0] - 0.9, a[1] - 0.9, a[2], 1.8, 1.8, 4, C.black);
  b.group(2, part);
  b.box(c[0] - 0.9, c[1] - 0.9, c[2], 1.8, 1.8, 4, C.black);
}

/* ---------------- breadboard ---------------- */

export type Board = { hole: (col: number, row: string) => V3; rail: (side: 'top' | 'bottom', sign: '+' | '-', i: number) => V3 };

/** A 400-point breadboard with its corner at (x, y, z). */
export function breadboard(b: Builder, x = 0, y = 0, z = 0, withCallouts = true): Board {
  const W = 82.5, D = 54.5, H = 8.5;
  const top = z + H;
  const col = (c: number) => x + 5.2 + (c - 1) * 2.54;
  const rowY = (r: string) => {
    const k = 'abcdefghij'.indexOf(r);
    return y + (k < 5 ? 12 + k * 2.54 : 27.3 + (k - 5) * 2.54);
  };
  const railX = (i: number) => x + 8 + i * 2.54 + Math.floor(i / 5) * 2.54;
  const railY = (side: 'top' | 'bottom', sign: '+' | '-') => y + (side === 'bottom' ? (sign === '-' ? 3.5 : 6.04) : sign === '+' ? 45.7 : 48.24);

  b.at(0, 0, 0);
  b.group(0, undefined, 'bb-body');
  b.box(x, y, z, W, D, H, '#f1f0ea');
  b.group(1, 'gap', 'bb-print');
  b.rect(x + 1.5, y + 22.6, W - 3, 2.4, top + 0.01, '#d9d7cf');
  b.group(1, undefined, 'bb-print2');
  for (const side of ['top', 'bottom'] as const) {
    const plus = railY(side, '+');
    const minus = railY(side, '-');
    const outer = side === 'bottom' ? Math.min(plus, minus) - 1.9 : Math.max(plus, minus) + 1.6;
    const inner = side === 'bottom' ? Math.max(plus, minus) + 1.6 : Math.min(plus, minus) - 1.9;
    const redY = side === 'bottom' ? inner : outer;
    const blueY = side === 'bottom' ? outer : inner;
    b.rect(x + 6, redY, 74, 0.35, top + 0.01, C.red);
    b.rect(x + 6, blueY, 74, 0.35, top + 0.01, C.blue);
    b.print('+', x + 3.5, (plus + redY) / 2 - 0.6, top + 0.02, 2.4, C.red, { bold: true });
    b.print('−', x + 3.5, (minus + blueY) / 2 - 0.6, top + 0.02, 2.4, C.blue, { bold: true });
  }
  for (const c of [1, 5, 10, 15, 20, 25, 30]) {
    b.print(String(c), col(c), y + 9.2, top + 0.02, 1.5, '#7b7b80');
    b.print(String(c), col(c), y + 39.3, top + 0.02, 1.5, '#7b7b80');
  }
  for (const r of 'abcdefghij') b.print(r, x + 2.6, rowY(r) - 0.5, top + 0.02, 1.5, '#7b7b80');

  // Highlights shown only while their callout is picked.
  b.group(1.5, 'strips', 'bb-strip');
  b.rect(col(12) - 0.9, rowY('a') - 1.1, 1.8, 4 * 2.54 + 2.2, top + 0.015, '#f59e0b', { reveal: 'strips', opacity: 0.85 });
  b.rect(col(12) - 0.9, rowY('f') - 1.1, 1.8, 4 * 2.54 + 2.2, top + 0.015, '#38bdf8', { reveal: 'strips', opacity: 0.85 });
  b.group(1.5, 'rails', 'bb-rail');
  for (const side of ['top', 'bottom'] as const)
    for (const s of ['+', '-'] as const) b.rect(x + 7, railY(side, s) - 0.9, 73, 1.8, top + 0.015, s === '+' ? '#f87171' : '#60a5fa', { reveal: 'rails', opacity: 0.85 });

  b.group(1.6, undefined, 'bb-holes');
  const holes: [number, number][] = [];
  for (let c = 1; c <= 30; c++) for (const r of 'abcdefghij') holes.push([col(c), rowY(r)]);
  for (const side of ['top', 'bottom'] as const) for (const s of ['+', '-'] as const) for (let i = 0; i < 25; i++) holes.push([railX(i), railY(side, s)]);
  b.dots(holes, 1.0, top + 0.02, C.hole);

  if (withCallouts) {
    b.callout('strips', 'Terminal strips', [col(12), rowY('c'), top], 'Each column of five holes, a to e, is joined underneath by a metal clip. So is f to j. Parts in the same strip are connected.');
    b.callout('gap', 'Centre channel', [col(22), y + 23.8, top], 'Breaks the strips in half. Chips and buttons straddle it so each leg gets its own strip.');
    b.callout('rails', 'Power rails', [railX(20), railY('top', '+'), top], 'Long rows along each edge for + and −, joined along their whole length. Feed them from your battery or board.');
    b.callout('grid', 'Letters and numbers', [x + 2.6, rowY('f'), top], 'Like a map: “LED in e12” means row e, column 12.');
  }
  return {
    hole: (c, r) => [col(c), rowY(r), top],
    rail: (side, s, i) => [railX(i), railY(side, s), top],
  };
}

/* ---------------- stand-alone parts ---------------- */

const legs = (b: Builder, pts: [number, number][], z0: number, z1: number, r = 0.3, part = 'legs') => {
  for (const [x, y] of pts) {
    b.group(2, part);
    b.tube([x, y, z0], [x, y, z1], r, C.lead, 8);
  }
};

export function resistor(b: Builder, ohms = 220) {
  const L = 9;
  resistorAt(b, [-L, 0, -6], [L, 0, -6], ohms, 'bands');
  b.callout('bands', 'Colour bands', [-1.5, 0, -1.6], `${ohms} Ω: the first two bands are digits, the third is how many zeros to add.`);
  b.callout('tol', 'Tolerance band', [2.3, 0, -1.6], 'Gold means the real value is within 5% of the printed one.');
  b.callout('leads', 'Leads', [L, 0, -4.5], 'A resistor works either way round. Bend the leads to fit the holes.');
}

export function led(b: Builder, on: boolean, color: keyof typeof LEDC = 'red') {
  b.group(2, 'anode');
  b.tube([1.27, 0, -18], [1.27, 0, 0], 0.28, C.lead, 8);
  b.group(2, 'cathode');
  b.tube([-1.27, 0, -15], [-1.27, 0, 0], 0.28, C.lead, 8);
  ledHead(b, [0, 0, 0], color, on, 'lens');
  b.callout('anode', 'Anode, +', [1.27, 0, -14], 'The longer leg. It goes towards + (through a resistor).');
  b.callout('cathode', 'Cathode, −', [-1.27, 0, -12], 'The shorter leg, on the side where the rim is flattened. It goes towards −.');
  b.callout('lens', 'Lens', [0, 0, 7.6], 'The coloured epoxy dome focuses the light from the tiny chip inside.');
}

export function battery9v(b: Builder) {
  b.group(2, 'body');
  b.box(-13.25, -8.75, 0, 26.5, 17.5, 33, '#c08a2b');
  b.box(-13.25, -8.75, 33, 26.5, 17.5, 9.5, C.black);
  b.label3('9V', [0, -8.76, 22], [1, 0, 0], [0, 0, 1], 8, '#1d1d1f', true);
  b.label3('ALKALINE', [0, -8.76, 14], [1, 0, 0], [0, 0, 1], 2.6, '#1d1d1f');
  b.group(2, 'pos');
  b.frustum([-6.35, 0, 42.5], 2.8, 2.8, 3.2, C.metal, undefined, 12);
  b.group(2, 'neg');
  b.frustum([6.35, 0, 42.5], 4.2, 4.2, 3.2, C.metal, undefined, 6);
  b.callout('pos', '+ terminal', [-6.35, 0, 45.7], 'The smaller round stud. Connect it to the + side of your circuit.');
  b.callout('neg', '− terminal', [6.35, 0, 45.7], 'The larger hexagonal one. Never join + and − directly.');
  b.callout('body', '9 V battery', [13.3, 0, 20], 'Six small 1.5 V cells in series inside, giving 9 V.');
}

export function aaPack(b: Builder) {
  b.group(0, 'holder');
  b.box(-16, -14, 0, 32, 28, 3, C.black);
  b.box(-16, -14, 0, 2, 28, 14, C.black);
  b.box(14, -14, 0, 2, 28, 14, C.black);
  [-7.2, 7.2].forEach((y, i) => {
    const flip = i === 1 ? -1 : 1;
    b.group(2, 'cells');
    b.tube([-13 * flip, y, 7.5], [12.5 * flip, y, 7.5], 7, '#2f6fd1', 18);
    b.group(2, 'cells');
    b.tube([12.5 * flip, y, 7.5], [13.6 * flip, y, 7.5], 2.4, C.metal, 10);
  });
  b.group(2, 'wires');
  b.wire([[-15, -10, 2], [-24, -10, 2], [-30, -6, 2]], 0.8, C.red);
  b.group(2, 'wires');
  b.wire([[-15, -6, 2], [-24, -6, 2], [-30, -2, 2]], 0.8, C.black);
  b.callout('cells', 'Two AA cells', [0, 7.2, 14.5], 'Each cell gives 1.5 V. In series, end to end, they make 3 V.');
  b.callout('wires', 'Leads', [-28, -6, 2], 'Red is +, black is −.');
}

export function button(b: Builder, pressed: boolean) {
  legs(b, [[-3.25, -2.25], [3.25, -2.25], [-3.25, 2.25], [3.25, 2.25]], -4, 0.5);
  buttonAt(b, [0, 0, 0], pressed, 'cap');
  b.callout('cap', 'Plunger', [0, 0, 5], 'Pressing it joins the two sides. It springs back when you let go.');
  b.callout('legs', 'Legs in pairs', [3.25, 2.25, -3], 'Legs on the same side of the plunger axis are always joined; pressing connects one pair to the other.');
}

export function pot(b: Builder) {
  legs(b, [[-5, -6], [0, -6], [5, -6]], -6, 0);
  b.group(2, 'body');
  b.frustum([0, 0, 0], 8, 8, 6, '#2f5bc4', undefined, 20);
  b.group(2, 'shaft');
  b.frustum([0, 0, 6], 3.4, 3.4, 4, C.metal);
  b.frustum([0, 0, 10], 6, 5.6, 8, C.dark, undefined, 18);
  b.group(2, 'shaft');
  b.rect(-0.4, 0, 0.8, 5.2, 18.01, C.white, { part: 'shaft' });
  b.callout('shaft', 'Knob', [0, 0, 18], 'Turning it slides a wiper along a carbon track inside.');
  b.callout('legs', 'Three legs', [0, -6, -4], 'The outer legs are the ends of the track; the middle leg is the wiper.');
}

export function capacitor(b: Builder) {
  b.group(2, 'plus');
  b.tube([1.25, 0, -16], [1.25, 0, 0], 0.28, C.lead, 8);
  b.group(2, 'minus');
  b.tube([-1.25, 0, -13], [-1.25, 0, 0], 0.28, C.lead, 8);
  b.group(2, 'body');
  b.frustum([0, 0, 0], 3.2, 3.2, 11, '#23314f', undefined, 18);
  b.patch([[-3.21, -1.2, 0.5], [-3.21, 1.2, 0.5], [-3.21, 1.2, 10.5], [-3.21, -1.2, 10.5]], [-1, 0, 0], '#b9c3d6');
  b.disc(0, 0, 3.1, 11.01, C.tin);
  b.callout('minus', '− stripe and short leg', [-3.2, 0, 6], 'The pale stripe marks the − leg. Electrolytic capacitors must go the right way round.');
  b.callout('plus', '+ leg', [1.25, 0, -12], 'The longer leg.');
  b.callout('body', 'Can', [0, 0, 11], 'The cross scored in the top lets it vent safely if it fails.');
}

export function diode(b: Builder, zener = false) {
  b.group(2, 'leads');
  b.wire([[-9, 0, -7], [-9, 0, 0], [9, 0, 0], [9, 0, -7]], 0.3, C.lead);
  b.group(2, 'body');
  b.tube([-2.6, 0, 0], [2.6, 0, 0], 1.3, zener ? '#e2643c' : C.black, 14, zener ? { opacity: 0.85 } : undefined);
  b.tube([1.6, 0, 0], [2.3, 0, 0], 1.36, zener ? C.black : C.tin, 14);
  b.callout('body', zener ? 'Glass body' : 'Body', [-1, 0, 1.4], zener ? 'A Zener is usually small and glass, with its voltage printed on it.' : 'Current flows only one way through it.');
  b.callout('band', 'Cathode band', [2, 0, 1.4], 'The stripe marks the cathode. Current flows towards it.');
}

export function transistor(b: Builder, name = 'BC547') {
  legs(b, [[-2.54, 0], [0, 0], [2.54, 0]], -12, 0);
  const pts: [number, number][] = [];
  for (let i = 0; i <= 10; i++) {
    const t = (i / 10) * Math.PI;
    pts.push([2.4 * Math.cos(t), 2.4 * Math.sin(t)]);
  }
  b.group(2, 'body');
  b.prism(pts.reverse(), 0, 5, C.black);
  b.label3(name, [0, -0.01, 3.4], [1, 0, 0], [0, 0, 1], 0.9, '#c8c8c8');
  b.callout('body', 'Flat face', [0, 0, 5], 'Hold the flat side towards you to read the legs. On a BC547 they are C, B, E from left to right.');
  b.callout('legs', 'Collector, base, emitter', [0, 0, -8], 'A small current into the base controls a larger one from collector to emitter.');
}

export function ldr(b: Builder, kind: 'ldr' | 'thermistor' = 'ldr') {
  legs(b, [[-1.6, 0], [1.6, 0]], -14, 0);
  b.group(2, 'face');
  if (kind === 'thermistor') {
    b.dome([0, 0, 0], 2.4, '#2c2c2e');
    b.callout('face', 'Bead', [0, 0, 2.4], 'Its resistance falls as it warms up.');
    return;
  }
  b.frustum([0, 0, 0], 2.6, 2.6, 2, '#e9dcc0', undefined, 18);
  b.group(2, 'face');
  const zig: [number, number][] = [];
  for (let i = 0; i < 6; i++) zig.push([-1.8 + i * 0.72, 0]);
  for (const [x] of zig) b.rect(x, -1.6, 0.32, 3.2, 2.02, '#c2410c');
  b.callout('face', 'Sensitive track', [0, 0, 2], 'The orange track conducts better the more light falls on it.');
}

export function buzzer(b: Builder) {
  legs(b, [[-3.8, 0], [3.8, 0]], -6, 0);
  b.group(2, 'body');
  b.frustum([0, 0, 0], 6, 6, 9, C.black, undefined, 20);
  b.disc(0, 0, 1, 9.01, '#555');
  b.print('+', -3.5, 2.5, 9.02, 2.4, '#ccc');
  b.callout('body', 'Buzzer', [0, 0, 9], 'Active buzzers beep on their own; passive ones need a tone signal from tone().');
}

export function motor(b: Builder) {
  b.group(2, 'can');
  b.tube([-12, 0, 0], [8, 0, 0], 10, C.metal, 20);
  b.tube([8, 0, 0], [12, 0, 0], 8, '#e8e3d2', 20);
  b.group(2, 'shaft');
  b.tube([-12, 0, 0], [-20, 0, 0], 1, C.steel, 10);
  b.group(2, 'tabs');
  b.box(12, -4, 2, 2, 1.5, 0.3, C.tin);
  b.box(12, 3, 2, 2, 1.5, 0.3, C.tin);
  b.callout('shaft', 'Shaft', [-20, 0, 0], 'Spins when current flows. Reverse the current and it spins the other way.');
  b.callout('tabs', 'Terminals', [13, 0, 3], 'Never drive it straight from a board pin; use a transistor or a motor driver.');
}

export function servo(b: Builder) {
  b.group(2, 'body');
  b.box(-11.5, -6.1, 0, 23, 12.2, 22.5, '#2f62d8');
  b.box(-16, -6.1, 15.5, 32, 12.2, 2.5, '#2f62d8');
  b.label3('SG90', [0, -6.11, 8], [1, 0, 0], [0, 0, 1], 3.6, '#e5ecff', true);
  b.group(2, 'horn');
  b.frustum([5.9, 0, 22.5], 5.8, 5.8, 4, '#2f62d8', undefined, 18);
  b.frustum([5.9, 0, 26.5], 2.4, 2.4, 1.2, C.white);
  b.group(2, 'horn');
  b.box(-2, -2.2, 27.7, 18, 4.4, 1.6, C.white);
  b.group(2, 'cable');
  b.wire([[-11.5, -1.5, 4], [-22, -1.5, 4], [-28, -1.5, 2]], 0.6, '#7a4a21');
  b.group(2, 'cable');
  b.wire([[-11.5, 0, 4], [-22, 0, 4], [-28, 0, 2]], 0.6, C.red);
  b.group(2, 'cable');
  b.wire([[-11.5, 1.5, 4], [-22, 1.5, 4], [-28, 1.5, 2]], 0.6, '#ef7d22');
  b.callout('horn', 'Horn', [12, 0, 29], 'Turns to the angle you ask for, from 0 to 180 degrees.');
  b.callout('cable', 'Brown, red, orange', [-25, 0, 3], 'Brown is GND, red is 5 V, orange is the signal from a PWM pin.');
  b.callout('body', 'Gearbox', [-11.5, 0, 11], 'A small motor, gears and a position sensor inside.');
}

export function ultrasonic(b: Builder) {
  b.group(0, 'pcb');
  b.box(-22.5, -10, 0, 45, 20, 1.6, '#2f62d8');
  b.group(1, 'pcb');
  b.print('HC-SR04', 0, 7.2, 1.62, 2.4, C.white, { bold: true });
  b.print('T', -13, -9, 1.62, 2, C.white);
  b.print('R', 13, -9, 1.62, 2, C.white);
  for (const [x, id] of [[-13, 'tx'], [13, 'rx']] as const) {
    b.group(2, id);
    b.frustum([x, 0, 1.6], 8, 8, 12, C.metal, undefined, 22);
    b.disc(x, 0, 6.6, 13.61, '#3a3a3c');
  }
  const pins: [number, number][] = [-3.81, -1.27, 1.27, 3.81].map((x) => [x, 8]);
  b.group(2, 'pins');
  b.box(-5.08, 6.8, 1.6, 10.16, 2.4, 2.5, C.black);
  legs(b, pins, 1.6, 9, 0.3, 'pins');
  b.group(1, 'pins');
  ['VCC', 'TRIG', 'ECHO', 'GND'].forEach((s, i) => b.print(s, -3.81 + i * 2.54, 4.6, 1.62, 0.9, C.white));
  b.callout('tx', 'Transmitter', [-13, 0, 13.6], 'Sends a burst of 40 kHz sound, too high to hear.');
  b.callout('rx', 'Receiver', [13, 0, 13.6], 'Listens for the echo. The delay tells you the distance.');
  b.callout('pins', 'VCC, TRIG, ECHO, GND', [0, 8, 9], 'Pulse TRIG for 10 µs, then time how long ECHO stays high.');
}

export function dip(b: Builder, label: string, n = 8) {
  const per = n / 2;
  const L = per * 2.54 + 0.6;
  b.group(2, 'body');
  b.box(-L / 2, -3.2, 0.8, L, 6.4, 3.2, C.black);
  b.disc(-L / 2 + 1.2, 0, 0.7, 4.01, '#3a3a3c');
  b.print(label, 0.6, -0.6, 4.02, 1.4, '#cfcfcf');
  for (let i = 0; i < per; i++) {
    const x = -((per - 1) * 2.54) / 2 + i * 2.54;
    for (const s of [-1, 1]) {
      b.group(2, 'pins');
      b.box(x - 0.3, s * 3.2 - (s < 0 ? 0.8 : 0), 2, 0.6, 0.8, 0.3, C.lead);
      b.group(2, 'pins');
      b.box(x - 0.25, s * 3.9 - 0.12, -2.5, 0.5, 0.25, 4.6, C.lead);
    }
  }
  b.callout('body', label, [0, 0, 4], 'The notch or dot marks pin 1. Pins count anticlockwise from there, seen from above.');
  b.callout('pins', 'Pins straddle the gap', [0, 3.9, -1], 'Pins are 2.54 mm apart, made to sit across a breadboard’s centre channel.');
}

export function slideSwitch(b: Builder, on: boolean) {
  legs(b, [[-2.54, 0], [0, 0], [2.54, 0]], -4, 0);
  b.group(2, 'body');
  b.box(-4.3, -2.2, 0, 8.6, 4.4, 4, C.metal);
  b.group(2, 'slider');
  b.box(on ? 0.4 : -2.4, -0.8, 4, 2, 1.6, 3, C.black);
  b.callout('slider', 'Slider', [on ? 1.4 : -1.4, 0, 7], 'Slide it to connect the middle leg to one side or the other.');
}

export function lamp(b: Builder, on: boolean) {
  b.group(2, 'base');
  b.frustum([0, 0, 0], 4, 4, 7, C.tin, undefined, 16);
  b.group(2, 'glass');
  b.frustum([0, 0, 7], 4, 5.5, 4, '#f5f3e6', on ? { glow: '#fde68a' } : { opacity: 0.6 });
  b.dome([0, 0, 11], 5.5, '#f5f3e6', on ? { glow: '#fde68a' } : { opacity: 0.6 });
  b.callout('glass', 'Filament inside', [0, 0, 16.5], 'A thin wire that glows white-hot.');
  b.callout('base', 'Screw base', [4, 0, 3], 'The two contacts are the tip and the thread.');
}

export function reed(b: Builder) {
  b.group(2, 'leads');
  b.wire([[-14, 0, -6], [-14, 0, 0], [14, 0, 0], [14, 0, -6]], 0.3, C.lead);
  b.group(2, 'glass');
  b.tube([-7, 0, 0], [7, 0, 0], 1.3, '#cfe6e2', 12, { opacity: 0.55 });
  b.callout('glass', 'Glass tube', [0, 0, 1.3], 'Two thin metal reeds inside snap together when a magnet comes near.');
}

export function seg7(b: Builder, segs = 'abcdefg', on = true) {
  legs(b, [-5.08, -2.54, 0, 2.54, 5.08].flatMap((x) => [[x, -7.6], [x, 7.6]] as [number, number][]), -5, 0);
  b.group(2, 'body');
  b.box(-6.3, -9.5, 0, 12.6, 19, 7, '#1f1f22');
  const z = 7.02;
  const S: Record<string, [number, number, number, number]> = {
    a: [-2.6, 6, 5.2, 1],
    b: [2.6, 0.6, 1, 5.2],
    c: [2.6, -6.1, 1, 5.2],
    d: [-2.6, -7.2, 5.2, 1],
    e: [-3.6, -6.1, 1, 5.2],
    f: [-3.6, 0.6, 1, 5.2],
    g: [-2.6, -0.5, 5.2, 1],
  };
  for (const [k, [x, y, w, d]] of Object.entries(S)) {
    b.group(2, 'segs');
    const lit = on && segs.includes(k);
    b.rect(x, y, w, d, z, lit ? '#ff4d4f' : '#3a2a2a', lit ? { glow: '#ff4d4f' } : undefined);
  }
  b.callout('segs', 'Seven segments', [0, 6.5, 7], 'Each bar is an LED, named a to g. Light a pattern to draw a digit.');
}

export function meter(b: Builder) {
  b.group(2, 'body', 'meter');
  b.box(-17, -32, 0, 34, 64, 12, '#f0b429');
  b.box(-14, -30, 12, 28, 60, 1, '#2b2b2e');
  b.group(2, 'screen', 'meter');
  b.rect(-11, 12, 22, 12, 13.01, '#a9b8a0');
  b.print('9.02', 0, 15, 13.02, 6, '#1d1d1f', { bold: true });
  b.group(2, 'dial', 'meter');
  b.frustum([0, -6, 13], 8, 8, 2, C.dark, undefined, 20);
  b.box(-1, -13, 15, 2, 14, 1.5, C.white);
  b.group(2, 'jacks', 'meter');
  for (const [x, c] of [[-8, C.black], [0, C.red], [8, C.red]] as const) b.disc(x, -23, 1.6, 13.02, c);
  b.callout('screen', 'Display', [0, 18, 13], 'Shows the reading: volts, amps or ohms.');
  b.callout('dial', 'Range dial', [0, -6, 15], 'Pick what to measure before you connect the probes.');
  b.callout('jacks', 'Probe sockets', [0, -23, 13], 'Black in COM. Red in V/Ω, or in A only to measure current.');
}

/* ---------------- more parts that sit on a breadboard ---------------- */

/** A part standing on two legs between holes a and c, with its body drawn by `head` at the top centre. */
function radialAt(b: Builder, a: V3, c: V3, lift: number, part: string, head: (top: V3) => void) {
  const m: V3 = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, a[2] + lift];
  b.group(2, part);
  b.wire([[a[0], a[1], a[2] - 0.5], [a[0], a[1], m[2] - 1], [m[0] - 0.6, m[1], m[2]]], 0.28, C.lead);
  b.group(2, part);
  b.wire([[c[0], c[1], c[2] - 0.5], [c[0], c[1], m[2] - 1], [m[0] + 0.6, m[1], m[2]]], 0.28, C.lead);
  b.group(2, part);
  head(m);
}

/** A diode or Zener lying flat between two holes; the band marks the cathode end (c). */
export function diodeAt(b: Builder, a: V3, c: V3, zener: boolean, part: string) {
  const h = 2.6;
  b.group(2, part);
  b.wire([[a[0], a[1], a[2] - 0.5], [a[0], a[1], a[2] + h], [c[0], c[1], c[2] + h], [c[0], c[1], c[2] - 0.5]], 0.3, C.lead);
  const mid: V3 = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, a[2] + h];
  const len = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
  const ux = (c[0] - a[0]) / len, uy = (c[1] - a[1]) / len;
  const p = (t: number): V3 => [mid[0] + ux * t, mid[1] + uy * t, mid[2]];
  b.group(2, part);
  b.tube(p(-2.4), p(2.4), 1.2, zener ? '#e2643c' : C.black, 12, zener ? { opacity: 0.85 } : undefined);
  b.tube(p(1.4), p(2.1), 1.26, zener ? C.black : C.tin, 12);
}

export function onBoard(b: Builder, kind: string, a: V3, c: V3, o: { lit: boolean; closed: boolean; part: string }) {
  const { part } = o;
  switch (kind) {
    case 'diode':
    case 'zener':
      return diodeAt(b, a, c, kind === 'zener', part);
    case 'cap':
      return radialAt(b, a, c, 4, part, (m) => {
        b.frustum(m, 2.6, 2.6, 8, '#23314f', undefined, 16);
        b.disc(m[0], m[1], 2.5, m[2] + 8.01, C.tin);
      });
    case 'lamp':
      return radialAt(b, a, c, 4, part, (m) => {
        b.frustum(m, 2.4, 2.4, 3, C.tin, undefined, 14);
        b.dome([m[0], m[1], m[2] + 3], 3.4, '#f5f3e6', o.lit ? { glow: '#fde68a' } : { opacity: 0.6 });
      });
    case 'ldr':
      return radialAt(b, a, c, 6, part, (m) => {
        b.frustum(m, 2.6, 2.6, 1.6, '#e9dcc0', undefined, 16);
        for (let i = 0; i < 5; i++) b.rect(m[0] - 1.6 + i * 0.72, m[1] - 1.5, 0.3, 3, m[2] + 1.62, '#c2410c');
      });
    case 'thermistor':
      return radialAt(b, a, c, 6, part, (m) => b.dome(m, 2, '#2c2c2e'));
    case 'buzzer':
      return radialAt(b, a, c, 1, part, (m) => {
        b.frustum(m, 6, 6, 8, C.black, undefined, 18);
        b.disc(m[0], m[1], 1, m[2] + 8.01, '#555');
      });
    case 'pot':
      return radialAt(b, a, c, 1, part, (m) => {
        b.box(m[0] - 3.5, m[1] - 3.5, m[2], 7, 7, 4, '#2f5bc4');
        b.frustum([m[0], m[1], m[2] + 4], 2.4, 2.4, 1.4, C.white, undefined, 12);
      });
    case 'reed':
      return diodeAt(b, a, c, false, part);
    case 'switch':
      return radialAt(b, a, c, 1, part, (m) => {
        b.box(m[0] - 4.3, m[1] - 2.2, m[2], 8.6, 4.4, 4, C.metal);
        b.box(m[0] + (o.closed ? 0.4 : -2.4), m[1] - 0.8, m[2] + 4, 2, 1.6, 3, C.black);
      });
    case 'button':
    default:
      return buttonAt(b, [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, a[2]], o.closed, part);
  }
}

/** A battery pack lying beside the board. Returns its + and − terminal points. */
export function batteryPack(b: Builder, x: number, y: number, volts: number, part: string) {
  b.group(2, part);
  const big = volts > 4.5;
  const w = big ? 26 : 30, d = big ? 46 : 32, h = big ? 17 : 16;
  b.box(x, y, 0, w, d, h, big ? '#c08a2b' : C.black);
  if (big) b.box(x, y + d - 9, 0, w, 9, h + 0.01, C.black);
  b.print(`${volts} V`, x + w / 2, y + d / 2 - 2, h + 0.02, big ? 7 : 6, big ? '#1d1d1f' : '#f3f3ef', { bold: true });
  const plus: V3 = [x + w - 5, y + d - 4, h];
  const minus: V3 = [x + w - 5, y + 4, h];
  b.disc(plus[0], plus[1], 1.4, h + 0.03, C.red);
  b.disc(minus[0], minus[1], 1.4, h + 0.03, '#555');
  return { plus, minus };
}

/** A multimeter beside the board. Returns where its red and black probe leads start. */
export function meterAt(b: Builder, x: number, y: number, reading: string, part: string) {
  b.group(2, part, `${part}-meter`);
  b.box(x - 17, y - 32, 0, 34, 64, 12, '#f0b429');
  b.box(x - 14, y - 30, 12, 28, 60, 1, '#2b2b2e');
  b.rect(x - 11, y + 12, 22, 12, 13.01, '#a9b8a0');
  b.print(reading, x, y + 15, 13.02, 5, '#1d1d1f', { bold: true });
  b.frustum([x, y - 6, 13], 8, 8, 2, C.dark, undefined, 18);
  b.disc(x - 8, y - 23, 1.6, 13.02, C.black);
  b.disc(x + 4, y - 23, 1.6, 13.02, C.red);
  return { red: [x + 4, y - 23, 13] as V3, black: [x - 8, y - 23, 13] as V3 };
}
