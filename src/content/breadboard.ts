/**
 * Turns a 2D circuit diagram into a breadboard layout and step-by-step build
 * instructions, so the 3D view shows the same circuit as the diagram.
 *
 * 1. Work out the nets: which part ends are joined by wires.
 * 2. The battery's + and − nets become the top power rails (or the board's pins).
 * 3. Every other net gets its own column of five holes in the upper half (rows f–j),
 *    ordered by following the circuit round from +.
 * 4. Each part bridges the columns of its two nets; rails reach columns by jumpers.
 */
import type { CircuitPanel, Part, Pt, TwoPart } from '../engine/types';
import type { BoardPartKind, SceneSpec, ScenePart } from './schema';

const ON_BOARD: Record<string, BoardPartKind | 'resistor' | 'led'> = {
  resistor: 'resistor',
  led: 'led',
  diode: 'diode',
  zener: 'zener',
  cap: 'cap',
  lamp: 'lamp',
  switch: 'switch',
  button: 'button',
  pot: 'pot',
  ldr: 'ldr',
  thermistor: 'thermistor',
  buzzer: 'buzzer',
  reed: 'reed',
};

const NAME: Record<string, string> = {
  resistor: 'resistor',
  led: 'LED',
  diode: 'diode',
  zener: 'Zener diode',
  cap: 'capacitor',
  lamp: 'lamp',
  switch: 'slide switch',
  button: 'push button',
  pot: 'potentiometer',
  ldr: 'light sensor (LDR)',
  thermistor: 'thermistor',
  buzzer: 'buzzer',
  reed: 'reed switch',
};

const LED_COLOUR: Record<string, 'red' | 'green' | 'blue' | 'yellow'> = { '#ef4444': 'red', '#22c55e': 'green', '#3b82f6': 'blue', '#facc15': 'yellow', '#e5e7eb': 'yellow' };

/** GPIO number to physical header pin. */
const PI_PIN: Record<number, number> = { 2: 3, 3: 5, 4: 7, 17: 11, 27: 13, 22: 15, 10: 19, 9: 21, 11: 23, 5: 29, 6: 31, 13: 33, 19: 35, 26: 37, 14: 8, 15: 10, 18: 12, 23: 16, 24: 18, 25: 22, 8: 24, 7: 26, 12: 32, 16: 36, 20: 38, 21: 40 };

export function ohmsOf(label?: string): number | undefined {
  const m = /([\d.]+)\s*(k|M)?\s*Ω/.exec(label ?? '');
  if (!m) return undefined;
  return parseFloat(m[1]) * (m[2] === 'k' ? 1e3 : m[2] === 'M' ? 1e6 : 1);
}

const key = (p: Pt) => `${Math.round(p[0] * 100)},${Math.round(p[1] * 100)}`;
const onSegment = (p: Pt, a: Pt, b: Pt) => {
  const cross = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  if (Math.abs(cross) > 1e-3) return false;
  return p[0] >= Math.min(a[0], b[0]) - 1e-3 && p[0] <= Math.max(a[0], b[0]) + 1e-3 && p[1] >= Math.min(a[1], b[1]) - 1e-3 && p[1] <= Math.max(a[1], b[1]) + 1e-3;
};

export type BuildOptions = { lit: Set<string>; closes: Set<string>; readings?: Record<string, string> };

/** Returns a scene for the circuit, or a reason it cannot be laid out. */
export function breadboardScene(panel: CircuitPanel, o: BuildOptions): SceneSpec | string {
  const two: TwoPart[] = [];
  const points: Pt[] = [];
  let board: { type: 'uno' | 'pi5'; pins: { name: string; at: Pt }[] } | undefined;
  const grounds: Pt[] = [];
  for (const p of panel.parts as Part[]) {
    if ('a' in p && 'b' in p) {
      if (p.kind === 'ac') return 'AC source';
      two.push(p);
      points.push(p.a, p.b);
    } else if (p.kind === 'ground') grounds.push(p.at);
    else if (p.kind === 'node') points.push(p.at);
    else if (p.kind === 'text') continue;
    else if (p.kind === 'chip' && (p.label === 'UNO' || p.label.startsWith('Pi'))) {
      const top = p.at[1] - p.h / 2;
      const pins = (p.pins ?? []).map((pin) => ({ name: pin.name, at: [pin.side === 'r' ? p.at[0] + p.w / 2 : p.at[0] - p.w / 2, top + pin.pos] as Pt }));
      board = { type: p.label === 'UNO' ? 'uno' : 'pi5', pins };
      points.push(...pins.map((q) => q.at));
    } else return `unsupported part ${p.kind}`;
  }
  points.push(...grounds);

  // Union-find over point keys.
  const parent = new Map<string, string>();
  const find = (k: string): string => {
    if (!parent.has(k)) parent.set(k, k);
    const r = parent.get(k)!;
    if (r === k) return k;
    const root = find(r);
    parent.set(k, root);
    return root;
  };
  const join = (a: string, b: string) => parent.set(find(a), find(b));
  for (const w of panel.wires) {
    for (let i = 0; i + 1 < w.pts.length; i++) {
      join(key(w.pts[i]), key(w.pts[i + 1]));
      for (const p of [...points, ...panel.wires.flatMap((x) => [x.pts[0], x.pts[x.pts.length - 1]])]) if (onSegment(p, w.pts[i], w.pts[i + 1])) join(key(p), key(w.pts[i]));
    }
  }
  for (const g of grounds) join(key(g), key(grounds[0]));
  const net = (p: Pt) => find(key(p));

  // Power: the first battery's + (b) and − (a), or the board's ground.
  const batteries = two.filter((p) => p.kind === 'battery');
  const parts = two.filter((p) => p.kind !== 'battery' && p.kind !== 'meter');
  const meters = two.filter((p) => p.kind === 'meter');
  for (const p of parts) if (!ON_BOARD[p.kind]) return `no breadboard model for ${p.kind}`;
  let plusNet: string | undefined;
  let minusNet: string | undefined;
  if (batteries.length) {
    plusNet = net(batteries[0].b);
    minusNet = net(batteries[0].a);
  } else if (grounds.length) minusNet = net(grounds[0]);
  if (!batteries.length && !board) return 'no power source';

  // Order nets by walking the circuit from + (or from the board's pins).
  const starts = [plusNet, ...(board?.pins.map((q) => net(q.at)) ?? [])].filter((x): x is string => !!x);
  const order: string[] = [];
  const queue = [...starts];
  const seen = new Set<string>();
  const edges = [...parts, ...meters, ...batteries.slice(1)];
  while (queue.length) {
    const n = queue.shift()!;
    if (seen.has(n)) continue;
    seen.add(n);
    order.push(n);
    for (const p of edges) {
      const [x, y] = [net(p.a), net(p.b)];
      if (x === n && !seen.has(y)) queue.push(y);
      if (y === n && !seen.has(x)) queue.push(x);
    }
  }
  for (const p of edges) for (const n of [net(p.a), net(p.b)]) if (!seen.has(n)) (seen.add(n), order.push(n));

  // Which nets need a column: any net that a part, meter or extra battery touches.
  const used = new Set(edges.flatMap((p) => [net(p.a), net(p.b)]));
  const pinOf = new Map<string, string>();
  if (board)
    for (const q of board.pins) {
      const n = net(q.at);
      if (!used.has(n)) continue;
      const g = /GPIO(\d+)/.exec(q.name);
      const un = /^~?(D\d+|A\d)$/.exec(q.name);
      const ref = board.type === 'uno' ? (un ? `uno:${un[1]}` : undefined) : g && PI_PIN[Number(g[1])] ? `pi:${PI_PIN[Number(g[1])]}` : undefined;
      if (!ref) return `unknown pin ${q.name}`;
      pinOf.set(n, ref);
    }
  const cols = order.filter((n) => used.has(n));
  if (cols.length > 9) return 'too many connections for one breadboard';
  const first = Math.max(2, Math.round((30 - (cols.length - 1) * 3) / 2));
  const colOf = new Map(cols.map((n, i) => [n, first + i * 3]));
  const free = new Map(cols.map((n) => [n, ['f', 'g', 'h', 'i', 'j']]));
  const take = (n: string, prefer?: string) => {
    const list = free.get(n)!;
    const r = prefer && list.includes(prefer) ? prefer : list[0];
    if (!r) throw new Error('strip full');
    list.splice(list.indexOf(r), 1);
    return `${r}${colOf.get(n)}`;
  };
  const railIndex = (col: number) => {
    const x = 5.2 + (col - 1) * 2.54;
    let best = 0;
    for (let i = 0; i < 25; i++) if (Math.abs(8 + i * 2.54 + Math.floor(i / 5) * 2.54 - x) < Math.abs(8 + best * 2.54 + Math.floor(best / 5) * 2.54 - x)) best = i;
    return best;
  };

  const out: ScenePart[] = [];
  const steps: SceneSpec['steps'] = [];
  const callouts: NonNullable<SceneSpec['callouts']> = [];
  const step = (text: string, part?: string) => steps.push({ text: text[0].toUpperCase() + text.slice(1), upto: out.length, part });

  try {
    // 1. Power to the rails.
    batteries.forEach((bt, i) => {
      const v = parseFloat(bt.label ?? '') || 3;
      const id = `battery${i}`;
      if (i === 0) {
        out.push({ type: 'battery', volts: v, plus: 'rail:top:+:0', minus: 'rail:top:-:0', slot: 0, id });
        step(`Connect the ${v} V battery: red lead to the + rail (red line), black lead to the − rail (blue line). Leave it switched off or unclipped while you build.`, id);
      } else {
        const plus = take(net(bt.b), 'j');
        const minus = take(net(bt.a), 'j');
        out.push({ type: 'battery', volts: v, plus, minus, slot: i, id });
        step(`Connect the second ${v} V battery: red lead to ${plus}, black lead to ${minus}.`, id);
      }
      callouts.push({ id, name: `${v} V battery`, at: 'rail:top:+:0', lift: 6, detail: 'The power source. Its leads feed the rails along the top edge.' });
    });
    if (board) {
      const gnd = board.type === 'uno' ? 'uno:GND' : 'pi:9';
      out.push({ type: 'wire', from: gnd, to: 'rail:top:-:0', color: '#3a3a3d', rise: 12, id: 'gnd' });
      step(`Join the board's GND pin to the − rail with a black jumper wire.`, 'gnd');
    }

    // 2. Rails and board pins reach their columns by jumpers.
    for (const n of cols) {
      const col = colOf.get(n)!;
      if (n === plusNet || n === minusNet) {
        const sign = n === plusNet ? '+' : '-';
        const hole = take(n, 'j');
        out.push({ type: 'wire', from: `rail:top:${sign}:${railIndex(col)}`, to: hole, color: sign === '+' ? '#e0393e' : '#3a3a3d', rise: 4, id: `tap${col}` });
        step(`${sign === '+' ? 'Red' : 'Black'} jumper from the ${sign === '+' ? '+' : '−'} rail down to ${hole}. Column ${col} is now ${sign === '+' ? 'positive' : 'negative'}.`, `tap${col}`);
      }
      const pin = pinOf.get(n);
      if (pin) {
        const hole = take(n, 'j');
        const label = pin.startsWith('uno:') ? `pin ${pin.slice(5).replace(/^D/, '')}` : `GPIO pin ${pin.slice(3)} (physical)`;
        out.push({ type: 'wire', from: pin, to: hole, color: '#f5c518', rise: 10, id: `pin${col}` });
        step(`Yellow jumper from the board's ${label} to ${hole}.`, `pin${col}`);
      }
    }

    // 3. Parts, in the order the current meets them.
    const placed = [...parts].sort((p, q) => Math.min(cols.indexOf(net(p.a)), cols.indexOf(net(p.b))) - Math.min(cols.indexOf(net(q.a)), cols.indexOf(net(q.b))));
    for (const p of placed) {
      const na = net(p.a), nb = net(p.b);
      if (na === nb) continue;
      const shared = ['f', 'g', 'h', 'i'].find((r) => free.get(na)!.includes(r) && free.get(nb)!.includes(r));
      const ha = take(na, shared);
      const hb = take(nb, shared);
      const label = p.kind === 'resistor' ? (ohmsOf(p.label) ? p.label : undefined) : p.label && /Ω|µF|nF|F$/.test(p.label) ? p.label : undefined;
      const id = p.id;
      if (p.kind === 'resistor') {
        const ohms = ohmsOf(p.label) ?? 1000;
        out.push({ type: 'resistor', from: ha, to: hb, ohms, id });
        step(`${label ?? 'Resistor'} resistor from ${ha} to ${hb}. Either way round.`, id);
      } else if (p.kind === 'led') {
        const color = LED_COLOUR[(p.color ?? '').toLowerCase()] ?? 'red';
        out.push({ type: 'led', anode: ha, cathode: hb, color, lit: o.lit.has(p.id) ? 'on' : 'never', id });
        step(`${color[0].toUpperCase() + color.slice(1)} LED: long leg (anode, +) in ${ha}, short leg (cathode) in ${hb}.`, id);
      } else {
        const kind = ON_BOARD[p.kind] as BoardPartKind;
        out.push({ type: 'part', kind, from: ha, to: hb, label, lit: o.lit.has(p.id) ? 'on' : 'never', closed: o.closes.has(p.id) ? 'on' : p.on ? 'always' : 'never', id });
        const extra = kind === 'cap' ? ' The leg by the pale stripe is −.' : kind === 'diode' || kind === 'zener' ? ` The band (cathode) goes in ${hb}.` : kind === 'button' ? ' Press it firmly into both holes.' : '';
        step(`${label ? `${label} ` : ''}${NAME[kind]} from ${ha} to ${hb}.${extra}`, id);
      }
      const nm = `${label ? `${label} ` : ''}${NAME[p.kind] ?? p.kind}`;
      callouts.push({ id, name: nm[0].toUpperCase() + nm.slice(1), at: ha, lift: p.kind === 'led' || p.kind === 'cap' || p.kind === 'lamp' ? 14 : 5, detail: steps[steps.length - 1].text });
    }

    // 4. Meters beside the board.
    for (const m of meters) {
      const a = take(net(m.a), 'j');
      const b = take(net(m.b), 'j');
      out.push({ type: 'meter', a, b, mode: m.mode ?? 'V', reading: o.readings?.[m.id] ?? m.reading, id: m.id });
      step(`Multimeter on ${m.mode === 'A' ? 'amps (red lead in the A socket)' : m.mode === 'Ω' ? 'ohms, with the power off' : 'volts'}: red probe to ${a}, black probe to ${b}.`, m.id);
      callouts.push({ id: m.id, name: 'Multimeter', at: a, lift: 8, detail: steps[steps.length - 1].text });
    }
  } catch (e) {
    return (e as Error).message;
  }

  step(board ? 'Upload the sketch and run it.' : 'Clip the battery on. Check the LED or lamp lights; if not, check the long leg and each strip.');
  return {
    board: board ? { type: board.type } : undefined,
    breadboard: {},
    toggle: board ? 'Run the sketch' : 'Power on',
    focus: board ? [(board.type === 'uno' ? 82 : 98) + 5.2 + (first - 1) * 2.54 - 10, 34, 6] : [5.2 + (first + ((cols.length - 1) * 3) / 2 - 1) * 2.54 - 6, 33, 5],
    zoom: board ? 1.55 : 1.8,
    yaw: -0.35,
    el: 0.92,
    parts: out,
    callouts,
    steps,
  };
}
