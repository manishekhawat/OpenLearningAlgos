import { circuit, code, step } from '../../engine/build';
import type { CircuitPanel, Panel, Part, Step, TwoPart, Wire } from '../../engine/types';
import type { Tone } from '../../theme';
import { speed, type PS } from '../electronics/ckt';

export type PinRow = {
  pin: string;
  /** Up to two parts between the pin and ground. */
  parts: PS[];
  mA?: number;
  /** Highlight the pin wire (e.g. a high output or a pressed input). */
  tone?: Tone;
};

/**
 * A board (Arduino or Raspberry Pi) on the left with named pins on its right
 * edge. Each pin row runs through its parts to a shared ground rail.
 */
export function board(o: { name: string; rows: PinRow[]; supply?: string; tone?: Tone; extra?: Part[]; title?: string }): CircuitPanel {
  const n = o.rows.length;
  const rowsH = Math.max(5, n * 1.3 + 2);
  const ys = o.rows.map((_, k) => (n === 1 ? rowsH / 2 : 1.4 + (k * (rowsH - 2.8)) / (n - 1)));
  const chipH = Math.max(2.4, ys[n - 1] - ys[0] + 1.4);
  const cx = 2.0;
  const right = cx + 1.6;
  const parts: Part[] = [
    {
      kind: 'chip',
      id: 'mcu',
      at: [cx, (ys[0] + ys[n - 1]) / 2],
      w: 3.2,
      h: chipH,
      label: o.name,
      tone: o.tone,
      pins: o.rows.map((r, k) => ({ name: r.pin, side: 'r' as const, pos: ys[k] - ((ys[0] + ys[n - 1]) / 2 - chipH / 2) })),
    },
  ];
  const wires: Wire[] = [];
  const gx = 9;
  o.rows.forEach((r, k) => {
    const y = ys[k];
    const f = speed(r.mA ?? 0);
    const slots = r.parts.length === 1 ? [[5.2, 6.8]] : [[4.4, 5.8], [6.6, 8.0]];
    let from: [number, number] = [right, y];
    r.parts.forEach((ps, j) => {
      const [a, b] = slots[j];
      const part = { side: -1, ...ps, id: ps.id ?? `r${k}p${j}`, a: [a, y], b: [b, y] } as TwoPart;
      parts.push(part);
      wires.push({ pts: [from, part.a], flow: f, tone: j === 0 ? r.tone : undefined });
      from = part.b;
    });
    wires.push({ pts: [from, [gx, y]], flow: f });
  });
  wires.push({ pts: [[gx, ys[0]], [gx, rowsH - 0.6]], flow: o.rows.some((r) => (r.mA ?? 0) > 0) ? 1 : 0 });
  parts.push({ kind: 'ground', id: 'gnd', at: [gx, rowsH - 0.6] });
  parts.push({ kind: 'text', id: 'gl', at: [gx - 0.1, 0.7], text: 'GND' });
  if (o.supply) parts.push({ kind: 'text', id: 'sup', at: [cx, 0.55], text: o.supply });
  return circuit([...parts, ...(o.extra ?? [])], wires, 10, Math.ceil(rowsH), o.title);
}

/** Step through lines of code, pairing each with what the hardware is doing. */
export function trace(lines: string[], title: string, beats: [number, string, Panel | Panel[] | null, Record<string, string | number>?][]): () => Step[] {
  return () =>
    beats.map(([at, note, hw, vars]) => {
      const panels: Panel[] = [code(lines, at, title)];
      if (hw) panels.push(...(Array.isArray(hw) ? hw : [hw]));
      return step(note, panels, vars);
    });
}
