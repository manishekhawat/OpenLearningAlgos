import { circuit } from '../../engine/build';
import { tPins } from '../../engine/pins';
import type { CircuitPanel, Lab, LabControl, LabResult, Part, Pt, Step, TwoPart, Wire } from '../../engine/types';
import { step } from '../../engine/build';
import type { Tone } from '../../theme';

/** A part before it is placed: everything except its id and end points. */
export type PS = Omit<TwoPart, 'a' | 'b' | 'id'> & { id?: string };

export const R = (label: string, extra: Partial<PS> = {}): PS => ({ kind: 'resistor', label, ...extra });
export const LED = (glow: number, color = '#ef4444', extra: Partial<PS> = {}): PS => ({ kind: 'led', glow, color, ...extra });
export const LAMP = (glow: number, extra: Partial<PS> = {}): PS => ({ kind: 'lamp', glow, ...extra });
export const SW = (on: boolean, extra: Partial<PS> = {}): PS => ({ kind: 'switch', on, ...extra });
export const BTN = (on: boolean, extra: Partial<PS> = {}): PS => ({ kind: 'button', on, ...extra });
export const METER = (mode: 'V' | 'A' | 'Ω', reading: string, extra: Partial<PS> = {}): PS => ({ kind: 'meter', mode, reading, tone: 'compare', ...extra });
export const CAP = (label: string, fill = 0, extra: Partial<PS> = {}): PS => ({ kind: 'cap', label, fill, ...extra });
export const P = (kind: TwoPart['kind'], extra: Partial<PS> = {}): PS => ({ kind, ...extra });

/** Current in mA to a flow speed for the copper animation. */
export const speed = (mA: number) => (mA <= 0 ? 0 : mA < 5 ? 1 : mA < 20 ? 2 : mA < 100 ? 3 : 4);

let auto = 0;
const place = (s: PS, a: Pt, b: Pt): TwoPart => ({ ...s, id: s.id ?? `p${auto++}`, a, b } as TwoPart);

type Seq = { pt: Pt } | { part: TwoPart };

/** Turns a walk of points and parts into wires between the parts. */
function walk(start: Pt, seq: Seq[], end: Pt, flow: number, tone?: Tone): { parts: TwoPart[]; wires: Wire[] } {
  const parts: TwoPart[] = [];
  const wires: Wire[] = [];
  let path: Pt[] = [start];
  for (const s of seq) {
    if ('pt' in s) path.push(s.pt);
    else {
      path.push(s.part.a);
      wires.push({ pts: path, flow, tone });
      parts.push(s.part);
      path = [s.part.b];
    }
  }
  path.push(end);
  wires.push({ pts: path, flow, tone });
  return { parts, wires };
}

/**
 * A single loop: battery on the left (+ at the top), parts along the top,
 * down the right and back along the bottom. Current flows clockwise.
 */
export function loop(o: { bat: string | PS; top?: PS[]; right?: PS[]; bottom?: PS[]; mA?: number; extra?: Part[]; extraWires?: Wire[]; rows?: number; title?: string; reverse?: boolean }): CircuitPanel {
  auto = 0;
  const rows = o.rows ?? 6;
  const yb = rows - 1;
  const top = o.top ?? [];
  const right = o.right ?? [];
  const bottom = o.bottom ?? [];
  const batSpec: PS = typeof o.bat === 'string' ? { kind: 'battery', label: o.bat, side: 1 } : { ...o.bat, side: 1 };
  const bat = place(batSpec, [1, yb / 2 + 0.7 + 0.5], [1, yb / 2 - 0.7 + 0.5]);
  const seq: Seq[] = [{ pt: [1, 1] }];
  top.forEach((s, k) => {
    const cx = 1 + (8 * (k + 1)) / (top.length + 1);
    const half = top.length > 2 ? 0.6 : 0.75;
    seq.push({ part: place(s, [cx - half, 1], [cx + half, 1]) });
  });
  seq.push({ pt: [9, 1] });
  right.forEach((s, k) => {
    const cy = 1 + ((yb - 1) * (k + 1)) / (right.length + 1);
    const half = right.length > 1 ? 0.55 : 0.7;
    seq.push({ part: place({ side: -1, ...s }, [9, cy - half], [9, cy + half]) });
  });
  seq.push({ pt: [9, yb] });
  bottom.forEach((s, k) => {
    const cx = 9 - (8 * (k + 1)) / (bottom.length + 1);
    seq.push({ part: place({ side: -1, ...s }, [cx + 0.7, yb], [cx - 0.7, yb]) });
  });
  seq.push({ pt: [1, yb] });
  const flow = speed(o.mA ?? 0);
  const w = walk(bat.b, seq, bat.a, flow);
  const wires = o.reverse ? w.wires.map((x) => ({ ...x, pts: [...x.pts].reverse() })) : w.wires;
  return circuit([bat, ...w.parts, ...(o.extra ?? [])], [...wires, ...(o.extraWires ?? [])], 10, rows, o.title);
}

/**
 * A battery feeding parallel branches. Each branch is a column of parts
 * between a top rail and a bottom rail; mA gives each branch’s current.
 */
export function branches(o: { bat: string | PS; main?: PS; cols: PS[][]; mA: number[]; title?: string; extra?: Part[]; extraWires?: Wire[] }): CircuitPanel {
  auto = 0;
  const yb = 5;
  const batSpec: PS = typeof o.bat === 'string' ? { kind: 'battery', label: o.bat, side: 1 } : { ...o.bat, side: 1 };
  const bat = place(batSpec, [1, 3.7], [1, 2.3]);
  const n = o.cols.length;
  const xs = o.cols.map((_, k) => (n === 1 ? 6 : 3.6 + (k * 5.2) / (n - 1)));
  const total = o.mA.reduce((a, b) => a + b, 0);
  const parts: TwoPart[] = [bat];
  const wires: Wire[] = [];
  const parts2: Part[] = [];
  // top rail
  let x0: Pt = bat.b;
  let path: Pt[] = [x0, [1, 1]];
  if (o.main) {
    const m = place(o.main, [1.6, 1], [2.9, 1]);
    path.push(m.a);
    wires.push({ pts: path, flow: speed(total) });
    parts.push(m);
    path = [m.b];
  }
  xs.forEach((x, k) => {
    const rest = o.mA.slice(k).reduce((a, b) => a + b, 0);
    path.push([x, 1]);
    wires.push({ pts: path, flow: speed(rest) });
    path = [[x, 1]];
    if (k < n - 1) parts2.push({ kind: 'node', id: `jt${k}`, at: [x, 1] });
  });
  // branches
  o.cols.forEach((col, k) => {
    const x = xs[k];
    const f = speed(o.mA[k]);
    const seq: Seq[] = col.map((s, j) => {
      const cy = 1 + (4 * (j + 1)) / (col.length + 1);
      const half = col.length > 1 ? 0.55 : 0.7;
      return { part: place({ side: k === n - 1 && n > 1 ? -1 : 1, ...s }, [x, cy - half], [x, cy + half]) };
    });
    const w = walk([x, 1], seq, [x, yb], f);
    parts.push(...w.parts);
    wires.push(...w.wires);
    if (k < n - 1) parts2.push({ kind: 'node', id: `jb${k}`, at: [x, yb] });
  });
  // bottom rail, right to left
  for (let k = n - 1; k >= 0; k--) {
    const upto = o.mA.slice(k).reduce((a, b) => a + b, 0);
    const to: Pt = k === 0 ? [1, yb] : [xs[k - 1], yb];
    const pts: Pt[] = [[xs[k], yb], to];
    if (k === 0) pts.push(bat.a);
    wires.push({ pts, flow: speed(upto) });
  }
  return circuit([...parts, ...parts2, ...(o.extra ?? [])], [...wires, ...(o.extraWires ?? [])], 10, 6, o.title);
}

/**
 * A transistor switch: a load from + down to the collector, the emitter to 0 V,
 * and a base network on the left (an input part from +, an optional part to 0 V,
 * and a base resistor). Rails run along the top (+) and bottom (0 V).
 */
export function tswitch(o: {
  bat: string;
  load: PS;
  input: PS;
  rb?: PS;
  pull?: PS;
  kind?: 'npn' | 'pnp';
  baseMA: number;
  loadMA: number;
  tone?: Tone;
  baseLabel?: string;
  title?: string;
}): CircuitPanel {
  auto = 0;
  const at: Pt = [7, 4];
  const pin = tPins(at);
  const bat = place({ kind: 'battery', label: o.bat, side: 1 }, [1, 4.2], [1, 2.8]);
  const fl = speed(o.loadMA);
  const fb = speed(o.baseMA);
  const parts: Part[] = [bat, { kind: o.kind ?? 'npn', id: 'q', at, tone: o.tone }];
  const wires: Wire[] = [];
  // top rail
  wires.push({ pts: [bat.b, [1, 1], [3, 1]], flow: speed(o.loadMA + o.baseMA) });
  wires.push({ pts: [[3, 1], [pin.c[0], 1]], flow: fl });
  parts.push({ kind: 'node', id: 'n1', at: [3, 1] });
  // load
  const load = place({ side: 1, ...o.load }, [pin.c[0], 1.4], [pin.c[0], 2.7]);
  parts.push(load);
  wires.push({ pts: [[pin.c[0], 1], load.a], flow: fl });
  wires.push({ pts: [load.b, pin.c], flow: fl });
  // emitter
  wires.push({ pts: [pin.e, [pin.e[0], 6]], flow: speed(o.loadMA + o.baseMA) });
  wires.push({ pts: [[pin.e[0], 6], [1, 6], bat.a], flow: speed(o.loadMA + o.baseMA) });
  // base network
  const input = place({ side: -1, ...o.input }, [3, 1.5], [3, 2.9]);
  parts.push(input);
  wires.push({ pts: [[3, 1], input.a], flow: fb });
  const rb = place(o.rb ?? { kind: 'resistor', label: '10 kΩ', side: 1 }, [3.7, 4], [5.1, 4]);
  wires.push({ pts: [input.b, [3, 4]], flow: fb });
  parts.push({ kind: 'node', id: 'nb', at: [3, 4], label: o.baseLabel });
  wires.push({ pts: [[3, 4], rb.a], flow: fb });
  parts.push(rb);
  wires.push({ pts: [rb.b, pin.b], flow: fb });
  if (o.pull) {
    const pd = place({ side: -1, ...o.pull }, [3, 4.5], [3, 5.6]);
    parts.push(pd);
    wires.push({ pts: [[3, 4], pd.a], flow: 0 });
    wires.push({ pts: [pd.b, [3, 6]], flow: 0 });
    parts.push({ kind: 'node', id: 'ng', at: [3, 6] });
  }
  return circuit(parts, wires, 10, 7, o.title);
}

/** Ohm’s law helpers that print nicely. */
export const mA = (v: number, ohms: number) => (v / ohms) * 1000;
export const fmtA = (milli: number) => (milli >= 1000 ? `${+(milli / 1000).toFixed(2)} A` : milli >= 1 ? `${+milli.toFixed(milli < 10 ? 1 : 0)} mA` : `${+(milli * 1000).toFixed(0)} µA`);
export const fmtR = (ohms: number) => (ohms >= 1e6 ? `${+(ohms / 1e6).toFixed(2)} MΩ` : ohms >= 1000 ? `${+(ohms / 1000).toFixed(2)} kΩ` : `${+ohms.toFixed(1)} Ω`);
export const fmtV = (v: number) => `${+v.toFixed(2)} V`;


export const lab = (intro: string, controls: LabControl[], run: (v: Record<string, number>, power: boolean) => LabResult): Lab => ({ intro, controls, run });
export const ctl = (id: string, label: string, options: string[], part?: string, initial = 0): LabControl => ({ id, label, options, part, initial });
export const BAT = (v: number | string, extra: Partial<PS> = {}): PS => ({ kind: 'battery', id: 'bat', label: typeof v === 'number' ? `${v} V` : v, side: 1, ...extra });

/** Forward voltage by LED colour. */
export const VF: Record<string, number> = { red: 2.0, yellow: 2.1, green: 2.2, blue: 3.0, white: 3.1 };
export const LEDHEX: Record<string, string> = { red: '#ef4444', yellow: '#facc15', green: '#22c55e', blue: '#3b82f6', white: '#e5e7eb' };
/** Current through a resistor + LED from a supply, in mA. */
export const ledMA = (v: number, r: number, vf: number) => (v > vf ? ((v - vf) / r) * 1000 : 0);
export const glowOf = (milli: number) => (milli <= 0 ? 0 : Math.min(1, 0.25 + milli / 20));
export const readout = (k: string, v: string, tone?: Tone) => ({ k, v, tone });

/** Builds a lesson's step-through from a lab: each entry is a set of control values and a note. */
export const tour =
  (l: Lab, seq: [Record<string, number>, string, boolean?][]) =>
  (): Step[] => {
    const base = Object.fromEntries(l.controls.map((c) => [c.id, c.initial ?? 0]));
    return seq.map(([v, note, power = true]) => {
      const r = l.run({ ...base, ...v }, power);
      return step(note, r.panel, Object.fromEntries(r.readouts.map((x) => [x.k, x.v])));
    });
  };

/** A resistor and an LED in a loop, with the current worked out. */
export function ledLoop(v: number, r: number, colour: string, o: { power?: boolean; rid?: string; lid?: string; reversed?: boolean; rLabel?: string } = {}) {
  const vf = VF[colour];
  const on = o.power !== false && !o.reversed;
  const i = on ? ledMA(v, r, vf) : 0;
  const burnt = i > 35;
  const panel = loop({
    bat: BAT(v),
    top: [R(o.rLabel ?? fmtR(r), { id: o.rid ?? 'r' })],
    right: [{ kind: 'led', id: o.lid ?? 'led', glow: burnt ? 0 : glowOf(i), color: LEDHEX[colour], label: burnt ? 'burnt out' : colour, tone: burnt ? 'swap' : o.reversed ? 'muted' : undefined, ...(o.reversed ? {} : {}) }],
    mA: burnt ? 0 : i,
  });
  if (o.reversed) {
    const led = panel.parts.find((p) => p.id === (o.lid ?? 'led')) as TwoPart;
    const t = led.a;
    led.a = led.b;
    led.b = t;
  }
  return { panel, i: burnt ? 0 : i, burnt, vf };
}

/**
 * A chip or gate with inputs on the left fed from a 5 V rail (through switches
 * by default) and an output LED on the right going to 0 V.
 */
export function chipCircuit(o: {
  chip?: string;
  gate?: 'AND' | 'OR' | 'NOT' | 'NAND' | 'NOR' | 'XOR';
  ins: { label: string; high: boolean; part?: PS; id?: string }[];
  out: boolean;
  outLabel?: string;
  outColor?: string;
  outPart?: PS;
  rail?: string;
  extra?: Part[];
  title?: string;
}): CircuitPanel {
  const n = o.ins.length;
  const ys = o.ins.map((_, k) => (n === 1 ? 3 : 1.6 + (k * 2.8) / (n - 1)));
  const cx = 5.2;
  const parts: Part[] = [];
  const wires: Wire[] = [];
  const gate = !!o.gate;
  const left = gate ? cx - 0.7 : cx - 1.1;
  const right = gate ? cx + 0.7 : cx + 1.1;
  if (gate) parts.push({ kind: 'gate', id: 'g', at: [cx, 3], gate: o.gate!, out: o.out ? 1 : 0 });
  else parts.push({ kind: 'chip', id: 'g', at: [cx, 3], w: 2.2, h: Math.max(2.4, (ys[n - 1] - ys[0]) + 1.2), label: o.chip ?? '', tone: o.out ? 'active' : undefined });
  // rail
  parts.push({ kind: 'text', id: 'rail', at: [1, 0.75], text: o.rail ?? '+5 V' });
  wires.push({ pts: [[1, 1], [1, ys[n - 1]]], flow: o.ins.some((i) => i.high) ? 1 : 0 });
  o.ins.forEach((inp, k) => {
    const y = ys[k];
    const pinY = gate ? (n === 1 ? 3 : 3 - 0.3 + (0.6 * k) / (n - 1)) : y;
    const s = place(inp.part ?? { kind: 'switch', on: inp.high, label: inp.label, side: 1, id: inp.id ?? `in${k}` }, [1.6, y], [2.9, y]);
    if (!inp.part) s.label = inp.label;
    parts.push(s);
    parts.push({ kind: 'node', id: `n${k}`, at: [1, y] });
    const f = inp.high ? 1 : 0;
    wires.push({ pts: [[1, y], s.a], flow: f });
    wires.push({ pts: gate ? [s.b, [3.6, y], [3.6, pinY], [left, pinY]] : [s.b, [left, y]], flow: 0, tone: inp.high ? 'active' : undefined });
  });
  const led = place(o.outPart ?? { kind: 'led', id: 'out', glow: o.out ? 1 : 0, color: o.outColor ?? '#ef4444', label: o.outLabel ?? (o.out ? '1' : '0'), side: 1 }, [9, 3.2], [9, 4.4]);
  parts.push(led);
  const f = o.out ? 2 : 0;
  wires.push({ pts: [[right + (gate ? 0.3 : 0), 3], [9, 3], led.a], flow: f });
  wires.push({ pts: [led.b, [9, 5]], flow: f });
  parts.push({ kind: 'ground', id: 'gnd', at: [9, 5] });
  return circuit([...parts, ...(o.extra ?? [])], wires, 10, 6, o.title);
}
