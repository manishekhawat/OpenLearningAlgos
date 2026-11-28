/**
 * A small DC circuit solver for labs written as data.
 *
 * Modified nodal analysis: every node voltage plus one current per voltage
 * source is solved with Gaussian elimination. LEDs are modelled piecewise:
 * off (open) below their forward voltage, otherwise a forward-voltage source
 * in series with a small resistance. The solver iterates until each LED's
 * state agrees with the voltage across it.
 */
import { fmtA, fmtR, fmtV, glowOf, speed } from '../courses/electronics/ckt';
import type { Lab, LabResult, Part, Wire } from '../engine/types';
import type { LabDoc, SimConfig, SimElement } from './schema';

const LED_R = 12;
const SW_ON = 0.01;

export type Solution = {
  v: Record<string, number>;
  /** Current through each element from a to b, in amps. */
  i: Record<string, number>;
  /** Resolved element values (after controls). */
  val: Record<string, Record<string, number | boolean>>;
};

type Lin = { kind: 'R'; a: string; b: string; g: number; id: string } | { kind: 'V'; a: string; b: string; v: number; id: string; rs?: number };

function solveLinear(nodes: string[], els: Lin[]) {
  const idx = new Map(nodes.filter((n) => n !== '0').map((n, k) => [n, k]));
  const n = idx.size;
  const vs = els.filter((e) => e.kind === 'V');
  const N = n + vs.length;
  const A = Array.from({ length: N }, () => new Array(N + 1).fill(0));
  const at = (node: string) => idx.get(node);
  for (const e of els) {
    if (e.kind !== 'R') continue;
    const a = at(e.a), b = at(e.b);
    if (a !== undefined) A[a][a] += e.g;
    if (b !== undefined) A[b][b] += e.g;
    if (a !== undefined && b !== undefined) {
      A[a][b] -= e.g;
      A[b][a] -= e.g;
    }
  }
  vs.forEach((e, k) => {
    const row = n + k;
    const a = at(e.a), b = at(e.b);
    if (a !== undefined) {
      A[a][row] += 1;
      A[row][a] += 1;
    }
    if (b !== undefined) {
      A[b][row] -= 1;
      A[row][b] -= 1;
    }
    A[row][N] = e.v;
  });
  // Tiny leak to ground keeps floating nodes solvable.
  for (let k = 0; k < n; k++) A[k][k] += 1e-9;
  for (let c = 0; c < N; c++) {
    let p = c;
    for (let r = c + 1; r < N; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]];
    const d = A[c][c] || 1e-12;
    for (let r = 0; r < N; r++) {
      if (r === c) continue;
      const f = A[r][c] / d;
      if (f) for (let k = c; k <= N; k++) A[r][k] -= f * A[c][k];
    }
  }
  const x = A.map((row, r) => row[N] / (row[r] || 1e-12));
  const v: Record<string, number> = { '0': 0 };
  idx.forEach((k, node) => (v[node] = x[k]));
  const iv: Record<string, number> = {};
  vs.forEach((e, k) => (iv[e.id] = -x[n + k]));
  return { v, iv };
}

const num = (x: number | boolean | string, choose: (k: string) => number | boolean): number | boolean => (typeof x === 'string' && x.startsWith('$') ? choose(x.slice(1)) : (x as number | boolean));

export function solve(cfg: SimConfig, choice: Record<string, number>, power: boolean): Solution {
  const choose = (k: string) => {
    const list = cfg.values[k];
    if (!list) throw new Error(`no values for control ${k}`);
    return list[choice[k] ?? 0];
  };
  const val: Solution['val'] = {};
  const nodes = new Set<string>(['0']);
  for (const e of cfg.elements) {
    nodes.add(e.a);
    nodes.add(e.b);
    if (e.kind === 'POT') nodes.add(e.w);
    const r: Record<string, number | boolean> = {};
    for (const [k, x] of Object.entries(e)) if (k !== 'id' && k !== 'kind' && k !== 'a' && k !== 'b' && k !== 'w' && k !== 'color') r[k] = num(x as number | string | boolean, choose);
    val[e.id] = r;
  }
  const leds = cfg.elements.filter((e) => e.kind === 'LED');
  const onState: Record<string, boolean> = Object.fromEntries(leds.map((e) => [e.id, true]));
  let result = { v: { '0': 0 } as Record<string, number>, iv: {} as Record<string, number> };
  for (let iter = 0; iter < 12; iter++) {
    const lin: Lin[] = [];
    for (const e of cfg.elements) {
      const p = val[e.id];
      if (e.kind === 'R') lin.push({ kind: 'R', a: e.a, b: e.b, g: 1 / Math.max(1e-6, p.ohms as number), id: e.id });
      else if (e.kind === 'V') lin.push({ kind: 'V', a: e.a, b: e.b, v: power ? (p.volts as number) : 0, id: e.id });
      else if (e.kind === 'SW') {
        if (p.closed) lin.push({ kind: 'R', a: e.a, b: e.b, g: 1 / SW_ON, id: e.id });
      } else if (e.kind === 'POT') {
        const pos = Math.min(0.999, Math.max(0.001, p.pos as number));
        lin.push({ kind: 'R', a: e.a, b: e.w, g: 1 / ((p.ohms as number) * pos), id: `${e.id}.aw` });
        lin.push({ kind: 'R', a: e.w, b: e.b, g: 1 / ((p.ohms as number) * (1 - pos)), id: `${e.id}.wb` });
      } else if (e.kind === 'LED' && onState[e.id]) {
        // Vf source from a to an internal node, then LED_R to b.
        const mid = `${e.id}.k`;
        nodes.add(mid);
        lin.push({ kind: 'V', a: e.a, b: mid, v: p.vf as number, id: e.id });
        lin.push({ kind: 'R', a: mid, b: e.b, g: 1 / LED_R, id: `${e.id}.r` });
      }
    }
    result = solveLinear([...nodes], lin);
    let changed = false;
    for (const e of leds) {
      const vf = val[e.id].vf as number;
      if (onState[e.id]) {
        const iLed = ((result.v[`${e.id}.k`] ?? 0) - (result.v[e.b] ?? 0)) / LED_R;
        if (iLed < -1e-9) {
          onState[e.id] = false;
          changed = true;
        }
      } else if ((result.v[e.a] ?? 0) - (result.v[e.b] ?? 0) > vf + 1e-6) {
        onState[e.id] = true;
        changed = true;
      }
    }
    if (!changed) break;
  }
  const v = result.v;
  const i: Record<string, number> = {};
  for (const e of cfg.elements) {
    const p = val[e.id];
    const dv = (v[e.a] ?? 0) - (v[e.b] ?? 0);
    if (e.kind === 'R') i[e.id] = dv / (p.ohms as number);
    else if (e.kind === 'V') i[e.id] = result.iv[e.id] ?? 0;
    else if (e.kind === 'SW') i[e.id] = p.closed ? dv / SW_ON : 0;
    else if (e.kind === 'LED') i[e.id] = onState[e.id] ? Math.max(0, ((v[`${e.id}.k`] ?? 0) - (v[e.b] ?? 0)) / LED_R) : 0;
    else if (e.kind === 'POT') {
      const pos = Math.min(0.999, Math.max(0.001, p.pos as number));
      i[e.id] = ((v[e.a] ?? 0) - (v[e.w] ?? 0)) / ((p.ohms as number) * pos);
    }
  }
  for (const k of Object.keys(v)) if (Math.abs(v[k]) < 1e-9) v[k] = 0;
  for (const k of Object.keys(i)) if (Math.abs(i[k]) < 1e-9) i[k] = 0;
  return { v, i, val };
}

/** Evaluate I(el), V(node) or V(a,b). */
export function evalExpr(s: Solution, expr: string): number {
  const m = /^(I|V)\(([^,)]+)(?:,([^)]+))?\)$/.exec(expr.trim());
  if (!m) throw new Error(`bad expression ${expr}`);
  if (m[1] === 'I') {
    if (!(m[2] in s.i)) throw new Error(`no element ${m[2]}`);
    return Math.abs(s.i[m[2]]);
  }
  const a = s.v[m[2]];
  if (a === undefined) throw new Error(`no node ${m[2]}`);
  return a - (m[3] ? (s.v[m[3]] ?? 0) : 0);
}

const fmt = (x: number, unit: 'A' | 'V' | 'Ω' | 'W') => (unit === 'A' ? fmtA(x * 1000) : unit === 'V' ? fmtV(x) : unit === 'Ω' ? fmtR(x) : `${+(x * 1000).toFixed(x < 1 ? 0 : 2)} mW`);

function fill(text: string, s: Solution) {
  return text.replace(/\{([^}]+)\}/g, (_, inner: string) => {
    const [expr, unit] = inner.split('|');
    const dot = /^([A-Za-z0-9_]+)\.([a-z]+)$/.exec(expr);
    if (dot) {
      const x = s.val[dot[1]]?.[dot[2]];
      if (dot[2] === 'ohms' && typeof x === 'number') return fmtR(x);
      if (dot[2] === 'volts' && typeof x === 'number') return fmtV(x);
      return String(x);
    }
    const value = evalExpr(s, expr);
    return fmt(value, (unit as 'A' | 'V' | 'Ω' | 'W') ?? (expr.startsWith('I') ? 'A' : 'V'));
  });
}

export function runSim(cfg: SimConfig, choice: Record<string, number>, power: boolean): LabResult {
  const s = solve(cfg, choice, power);
  const b = cfg.bind ?? {};
  const wires: Wire[] = cfg.panel.wires.map((w, k) => {
    const el = b.wires?.[String(k)];
    return el ? { ...w, flow: speed(Math.abs(s.i[el] ?? 0) * 1000) } : w;
  });
  const parts: Part[] = cfg.panel.parts.map((p) => {
    let q = p as Part & { glow?: number; label?: string; tone?: string };
    const g = b.glow?.[p.id];
    if (g) q = { ...q, glow: glowOf(Math.abs(s.i[g] ?? 0) * 1000) };
    const l = b.labels?.[p.id];
    if (l) q = { ...q, label: fill(l, s) };
    const pr = b.props?.[p.id];
    if (pr) q = { ...q, [pr.prop]: pr.values[choice[pr.control] ?? 0] } as typeof q;
    const lg = b.logic?.[p.id];
    if (lg) q = { ...q, text: (s.v[lg.node] ?? 0) > lg.threshold ? 'HIGH' : 'LOW' } as typeof q;
    const o = b.over?.[p.id];
    if (o && Math.abs(s.i[o.el] ?? 0) > o.max) q = { ...q, tone: 'swap' } as typeof q;
    return q as Part;
  });
  const note = cfg.notes.find((n) => (n.power === undefined || n.power === power) && (!n.when || (n.when.op === '>' ? evalExpr(s, n.when.expr) > n.when.value : evalExpr(s, n.when.expr) < n.when.value)));
  return {
    panel: { ...cfg.panel, parts, wires },
    readouts: cfg.readouts.map((r) => ({ k: r.k, v: fmt(evalExpr(s, r.expr), r.unit) })),
    note: note ? fill(note.text, s) : '',
  };
}

/** Turn a lab document into the engine's Lab. */
export function labFrom(doc: LabDoc): Lab {
  return {
    intro: doc.intro,
    controls: doc.controls,
    run: (v, power) => {
      if (doc.sim) return runSim(doc.sim, v, power);
      const key = doc.controls.map((c) => v[c.id] ?? c.initial ?? 0).join(',') + (power ? '|1' : '|0');
      const hit = doc.table?.[key];
      if (!hit) throw new Error(`no lab result for ${key}`);
      return hit;
    },
  };
}

export const tableKey = (values: number[], power: boolean) => values.join(',') + (power ? '|1' : '|0');
export type { SimElement };
