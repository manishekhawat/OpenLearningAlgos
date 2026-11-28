/** Builds a 3D model from a scene written as data (see SceneSpec). */
import type { Ref, SceneSpec } from '../content/schema';
import { pi, uno, type PiPins, type UnoPins } from './boards';
import { Builder, type Model, type V3 } from './geo';
import * as P from './parts';

const state = (v: 'on' | 'always' | 'never' | undefined, on: boolean, dflt: boolean) => (v === 'always' ? true : v === 'never' ? false : v === 'on' ? on : dflt);

/** Build the scene. With `upto`, only the first `upto` parts are placed (for step-by-step building). */
export function buildScene(spec: SceneSpec, on: boolean, upto?: number): Model {
  const b = new Builder();
  let u: UnoPins | undefined;
  let p: PiPins | undefined;
  let bbX = 0;
  if (spec.board?.type === 'uno') {
    u = uno(b, { on: true, l13: spec.board.l13 === 'on' ? on : false, callouts: false });
    bbX = 82;
  } else if (spec.board) {
    p = pi(b, spec.board.type === 'pi4' ? 4 : 5, { callouts: false });
    bbX = 98;
  }
  const at = spec.breadboard ? spec.breadboard.at ?? [bbX, 0] : [bbX, 0];
  const bb = spec.breadboard === false ? undefined : P.breadboard(b, at[0], at[1], 0, false);

  const ref = (r: Ref): V3 => {
    const hole = /^([a-j])(\d{1,2})$/.exec(r);
    if (hole && bb) return bb.hole(Number(hole[2]), hole[1]);
    const rail = /^rail:(top|bottom):([+-]):(\d+)$/.exec(r);
    if (rail && bb) return bb.rail(rail[1] as 'top' | 'bottom', rail[2] as '+' | '-', Number(rail[3]));
    const un = /^uno:(D(\d+)|A(\d)|GND|5V)$/.exec(r);
    if (un && u) return un[2] ? u.d(Number(un[2])) : un[3] ? u.a(Number(un[3])) : un[1] === 'GND' ? u.gnd : u.v5;
    const pp = /^pi:(\d+)$/.exec(r);
    if (pp && p) return p.gpio(Number(pp[1]));
    throw new Error(`Unknown connection point ${r}`);
  };

  let batteries = 0;
  const parts = upto === undefined ? spec.parts : spec.parts.slice(0, upto);
  for (const part of parts) {
    const id = part.id ?? part.type;
    if (part.type === 'resistor') P.resistorAt(b, ref(part.from), ref(part.to), part.ohms, id);
    else if (part.type === 'led') P.ledAt(b, ref(part.anode), ref(part.cathode), part.color, state(part.lit, on, on), id);
    else if (part.type === 'button') {
      const [a, c] = part.legs.map(ref);
      P.buttonAt(b, [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, a[2]], on, id);
    } else if (part.type === 'wire') P.jumper(b, ref(part.from), ref(part.to), part.color, part.rise ?? 6, part.id ?? 'wires');
    else if (part.type === 'part') P.onBoard(b, part.kind, ref(part.from), ref(part.to), { lit: state(part.lit, on, on), closed: state(part.closed, on, on), part: id });
    else if (part.type === 'battery') {
      const slot = part.slot ?? batteries++;
      const t = P.batteryPack(b, at[0] - 40, at[1] + 8 - slot * 50, part.volts, id);
      P.jumper(b, t.plus, ref(part.plus), '#e0393e', 8, id);
      P.jumper(b, t.minus, ref(part.minus), '#3a3a3d', 8, id);
    } else if (part.type === 'meter') {
      const m = P.meterAt(b, at[0] + 82.5 + 28, at[1] + 30, on ? part.reading ?? '—' : '0.00', id);
      P.jumper(b, m.red, ref(part.a), '#e0393e', 10, id);
      P.jumper(b, m.black, ref(part.b), '#3a3a3d', 10, id);
    }
  }
  for (const c of spec.callouts ?? []) {
    if (upto !== undefined && !parts.some((q) => (q.id ?? q.type) === c.id)) continue;
    const base = typeof c.at === 'string' ? ref(c.at) : (c.at as V3);
    b.callout(c.id, c.name, [base[0], base[1], base[2] + (c.lift ?? 0)], c.detail);
  }
  return b.done();
}

/** Every connection point in a scene, for validating content before it ships. */
export function sceneRefs(spec: SceneSpec): Ref[] {
  const out: Ref[] = [];
  for (const p of spec.parts) {
    if (p.type === 'resistor' || p.type === 'wire' || p.type === 'part') out.push(p.from, p.to);
    else if (p.type === 'led') out.push(p.anode, p.cathode);
    else if (p.type === 'battery') out.push(p.plus, p.minus);
    else if (p.type === 'meter') out.push(p.a, p.b);
    else out.push(...p.legs);
  }
  for (const c of spec.callouts ?? []) if (typeof c.at === 'string') out.push(c.at);
  return out;
}
