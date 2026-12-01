/**
 * A tiny 3D engine for hardware models, drawn with SVG.
 *
 * Models are built from convex solids (boxes, prisms, tubes) and flat decals.
 * Rendering uses back-face culling inside each solid and a painter's sort
 * between groups of solids, which is enough for parts sitting on a board.
 * Units are millimetres; x runs right, y away from the viewer, z up.
 */

export type V3 = [number, number, number];
type Face = { pts: V3[]; n: V3 };

export type Obj = {
  faces: Face[];
  color: string;
  /** 0 base boards, 1 printing and holes on them, 2 parts. Lower layers draw first. */
  layer: number;
  /** Solids in the same group are depth-sorted as one and drawn in the order added. */
  group: string;
  /** The callout this solid belongs to, for highlighting. */
  part?: string;
  /** Only drawn while this callout is selected. */
  reveal?: string;
  /** Emissive colour: drawn unshaded with a halo. */
  glow?: string;
  /** Skip lighting (printing, holes). */
  flat?: boolean;
  opacity?: number;
};

export type Text3 = { text: string; o: V3; u: V3; v: V3; size: number; color: string; layer: number; group: string; bold?: boolean; anchor?: 'start' | 'middle' | 'end' };
export type Callout = { id: string; name: string; at: V3; detail: string };
export type Model = { objs: Obj[]; texts: Text3[]; callouts: Callout[] };

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const mean = (ps: V3[]): V3 => mul(ps.reduce(add, [0, 0, 0] as V3), 1 / ps.length);

/** Turn polygons into faces with outward normals (the solid must be convex). */
function solid(polys: V3[][]): Face[] {
  const c = mean(polys.flat());
  return polys.map((pts) => {
    let n = norm(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])));
    if (dot(n, sub(mean(pts), c)) < 0) {
      n = mul(n, -1);
      pts = [...pts].reverse();
    }
    return { pts, n };
  });
}

type Extra = Partial<Pick<Obj, 'glow' | 'flat' | 'opacity' | 'reveal' | 'part'>>;

/** Collects solids, printing and callouts into a model. */
export class Builder {
  objs: Obj[] = [];
  texts: Text3[] = [];
  callouts: Callout[] = [];
  private g = 'g0';
  private layer = 2;
  private part: string | undefined;
  private n = 0;
  private off: V3 = [0, 0, 0];

  /** Move the origin for everything added afterwards (to place a part in a scene). */
  at(x: number, y: number, z: number) {
    this.off = [x, y, z];
    return this;
  }

  /** Start a new group. Solids added afterwards are drawn together, in order. */
  group(layer = 2, part?: string, name?: string) {
    this.g = name ?? `g${++this.n}`;
    this.layer = layer;
    this.part = part;
    return this;
  }

  private push(faces: Face[], color: string, extra?: Extra) {
    const o = this.off;
    if (o[0] || o[1] || o[2]) faces = faces.map((f) => ({ n: f.n, pts: f.pts.map((p) => add(p, o)) }));
    this.objs.push({ faces, color, layer: this.layer, group: this.g, part: this.part, ...extra });
    return this;
  }

  box(x: number, y: number, z: number, w: number, d: number, h: number, color: string, extra?: Extra) {
    const X = x + w, Y = y + d, Z = z + h;
    return this.push(
      solid([
        [[x, y, z], [X, y, z], [X, Y, z], [x, Y, z]],
        [[x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]],
        [[x, y, z], [X, y, z], [X, y, Z], [x, y, Z]],
        [[x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z]],
        [[x, y, z], [x, Y, z], [x, Y, Z], [x, y, Z]],
        [[X, y, z], [X, Y, z], [X, Y, Z], [X, y, Z]],
      ]),
      color,
      extra,
    );
  }

  /** Extrude a convex outline (x, y pairs) upwards from z by h. */
  prism(outline: [number, number][], z: number, h: number, color: string, extra?: Extra) {
    const lo = outline.map(([a, b]): V3 => [a, b, z]);
    const hi = outline.map(([a, b]): V3 => [a, b, z + h]);
    const sides = outline.map((_, i) => {
      const j = (i + 1) % outline.length;
      return [lo[i], lo[j], hi[j], hi[i]];
    });
    return this.push(solid([lo, hi, ...sides]), color, extra);
  }

  /** A cylinder from a to b. */
  tube(a: V3, b: V3, r: number, color: string, seg = 12, extra?: Extra) {
    const d = norm(sub(b, a));
    const u = norm(cross(d, Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
    const w = cross(d, u);
    const ring = (p: V3) =>
      Array.from({ length: seg }, (_, i) => {
        const t = (i / seg) * Math.PI * 2 + Math.PI / seg;
        return add(p, add(mul(u, r * Math.cos(t)), mul(w, r * Math.sin(t))));
      });
    const A = ring(a);
    const B = ring(b);
    const sides = A.map((_, i) => {
      const j = (i + 1) % seg;
      return [A[i], A[j], B[j], B[i]];
    });
    return this.push(solid([A, B, ...sides]), color, extra);
  }

  /** A wire through several points. */
  wire(pts: V3[], r: number, color: string) {
    for (let i = 0; i + 1 < pts.length; i++) this.tube(pts[i], pts[i + 1], r, color, 6);
    return this;
  }

  /** A sphere-like dome from stacked rings (z up). */
  dome(c: V3, r: number, color: string, extra?: Extra) {
    const steps = 4;
    for (let k = 0; k < steps; k++) {
      const z0 = (r * k) / steps;
      const z1 = (r * (k + 1)) / steps;
      const r0 = Math.sqrt(Math.max(0, r * r - z0 * z0));
      const r1 = Math.sqrt(Math.max(0.01, r * r - z1 * z1));
      this.frustum([c[0], c[1], c[2] + z0], r0, r1, z1 - z0, color, extra);
    }
    return this;
  }

  /** A cone section standing on z. */
  frustum(c: V3, r0: number, r1: number, h: number, color: string, extra?: Extra, seg = 14) {
    const ring = (r: number, z: number) =>
      Array.from({ length: seg }, (_, i): V3 => {
        const t = (i / seg) * Math.PI * 2;
        return [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t), z];
      });
    const A = ring(r0, c[2]);
    const B = ring(r1, c[2] + h);
    const sides = A.map((_, i) => {
      const j = (i + 1) % seg;
      return [A[i], A[j], B[j], B[i]];
    });
    return this.push(solid([A, B, ...sides]), color, extra);
  }

  /** Flat rectangle facing up at height z. */
  rect(x: number, y: number, w: number, d: number, z: number, color: string, extra?: Extra) {
    return this.push([{ pts: [[x, y, z], [x + w, y, z], [x + w, y + d, z], [x, y + d, z]], n: [0, 0, 1] }], color, { flat: true, ...extra });
  }

  /** Many small squares facing up, drawn as one solid. */
  dots(centres: [number, number][], size: number, z: number, color: string, extra?: Extra) {
    const h = size / 2;
    return this.push(
      centres.map(([x, y]) => ({ pts: [[x - h, y - h, z], [x + h, y - h, z], [x + h, y + h, z], [x - h, y + h, z]] as V3[], n: [0, 0, 1] as V3 })),
      color,
      { flat: true, ...extra },
    );
  }

  /** Flat disc facing up. */
  disc(x: number, y: number, r: number, z: number, color: string, extra?: Extra) {
    const pts = Array.from({ length: 16 }, (_, i): V3 => [x + r * Math.cos((i / 16) * Math.PI * 2), y + r * Math.sin((i / 16) * Math.PI * 2), z]);
    return this.push([{ pts, n: [0, 0, 1] }], color, { flat: true, ...extra });
  }

  /** A flat polygon on a face: give points and its outward normal. */
  patch(pts: V3[], n: V3, color: string, extra?: Extra) {
    return this.push([{ pts, n }], color, { flat: true, ...extra });
  }

  /** Printing on the top of a board, reading along +x. */
  print(text: string, x: number, y: number, z: number, size: number, color: string, o: { bold?: boolean; anchor?: Text3['anchor']; rot?: number } = {}) {
    const r = o.rot ?? 0;
    const u: V3 = [Math.cos(r), Math.sin(r), 0];
    const v: V3 = [-Math.sin(r), Math.cos(r), 0];
    this.texts.push({ text, o: add([x, y, z], this.off), u, v, size, color, layer: this.layer, group: this.g, bold: o.bold, anchor: o.anchor ?? 'middle' });
    return this;
  }

  /** Printing on any face: u is the reading direction, v points to the top of the letters. */
  label3(text: string, o: V3, u: V3, v: V3, size: number, color: string, bold = false) {
    this.texts.push({ text, o: add(o, this.off), u, v, size, color, layer: this.layer, group: this.g, bold, anchor: 'middle' });
    return this;
  }

  callout(id: string, name: string, at: V3, detail: string) {
    this.callouts.push({ id, name, at: add(at, this.off), detail });
    return this;
  }

  done(): Model {
    return { objs: this.objs, texts: this.texts, callouts: this.callouts };
  }
}

/* ---------------- rendering ---------------- */

export type Cam = { yaw: number; el: number; zoom: number; w: number; h: number };

export type Prepared = Model & { centre: V3; radius: number; lo: V3; hi: V3; groupC: Map<string, V3>; glows: { group: string; layer: number; mid: V3; size: number; color: string; reveal?: string }[] };

export function prepare(m: Model): Prepared {
  const pts = m.objs.filter((o) => !o.reveal).flatMap((o) => o.faces.flatMap((f) => f.pts));
  const lo: V3 = [Infinity, Infinity, Infinity];
  const hi: V3 = [-Infinity, -Infinity, -Infinity];
  for (const p of pts)
    for (let i = 0; i < 3; i++) {
      lo[i] = Math.min(lo[i], p[i]);
      hi[i] = Math.max(hi[i], p[i]);
    }
  const centre = mul(add(lo, hi), 0.5);
  const radius = Math.max(1, ...pts.map((p) => Math.hypot(...sub(p, centre))));
  const byGroup = new Map<string, V3[]>();
  for (const o of m.objs) {
    const list = byGroup.get(o.group) ?? [];
    for (const f of o.faces) list.push(...f.pts);
    byGroup.set(o.group, list);
  }
  for (const t of m.texts) if (!byGroup.has(t.group)) byGroup.set(t.group, [t.o]);
  const groupC = new Map<string, V3>();
  byGroup.forEach((v, k) => groupC.set(k, mean(v)));
  const glowPts = new Map<string, { pts: V3[]; color: string; layer: number; reveal?: string }>();
  for (const o of m.objs) {
    if (!o.glow) continue;
    const g = glowPts.get(o.group) ?? { pts: [], color: o.glow, layer: o.layer, reveal: o.reveal };
    for (const f of o.faces) g.pts.push(...f.pts);
    glowPts.set(o.group, g);
  }
  const glows = [...glowPts.entries()].map(([group, g]) => {
    const mid = mean(g.pts);
    return { group, layer: g.layer, mid, size: Math.max(...g.pts.map((p) => Math.hypot(...sub(p, mid)))), color: g.color, reveal: g.reveal };
  });
  return { ...m, centre, radius, lo, hi, groupC, glows };
}

export type Drawn =
  | { kind: 'path'; d: string; fill: string; opacity?: number }
  | { kind: 'text'; text: string; m: [number, number, number, number, number, number]; size: number; color: string; bold?: boolean; anchor: 'start' | 'middle' | 'end' }
  | { kind: 'glow'; x: number; y: number; r: number; color: string };

export type Frame = { items: Drawn[]; callouts: { id: string; n: number; x: number; y: number; front: boolean }[]; shadow?: { x: number; y: number; rx: number; ry: number } };

const LIGHT = norm([-0.35, -0.6, 0.75]);

function hex(c: string): [number, number, number] {
  const s = c.replace('#', '');
  const f = s.length === 3 ? s.split('').map((x) => x + x).join('') : s;
  return [parseInt(f.slice(0, 2), 16), parseInt(f.slice(2, 4), 16), parseInt(f.slice(4, 6), 16)];
}
const toHex = (r: number, g: number, b: number) =>
  '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');

export function shade(c: string, k: number, tint?: string): string {
  let [r, g, b] = hex(c);
  if (tint) {
    const [tr, tg, tb] = hex(tint);
    r = r * 0.45 + tr * 0.55;
    g = g * 0.45 + tg * 0.55;
    b = b * 0.45 + tb * 0.55;
  }
  return toHex(r * k, g * k, b * k);
}

/**
 * The zoom that makes the model's bounding box fill about 88% of the view from this camera angle,
 * so long breadboards and small parts both arrive well framed.
 */
export function fitZoom(m: Prepared, cam: Omit<Cam, 'zoom'>): number {
  const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), ce = Math.cos(cam.el), se = Math.sin(cam.el);
  const scale = (Math.min(cam.w, cam.h) / (2 * m.radius)) * 0.92;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const X of [m.lo[0], m.hi[0]])
    for (const Y of [m.lo[1], m.hi[1]])
      for (const Z of [m.lo[2], m.hi[2]]) {
        const x = X - m.centre[0], y = Y - m.centre[1], z = Z - m.centre[2];
        const xr = x * cy - y * sy;
        const up = (x * sy + y * cy) * se + z * ce;
        x0 = Math.min(x0, xr * scale); x1 = Math.max(x1, xr * scale);
        y0 = Math.min(y0, up * scale); y1 = Math.max(y1, up * scale);
      }
  const need = Math.max((x1 - x0) / (cam.w * 0.88), (y1 - y0) / (cam.h * 0.88));
  return Math.max(0.6, Math.min(3, 1 / Math.max(need, 1e-3)));
}

/** Pushes overlapping callout markers apart so every number stays readable. */
function spread(cs: { x: number; y: number }[], gap = 22) {
  for (let pass = 0; pass < 6; pass++)
    for (let i = 0; i < cs.length; i++)
      for (let j = i + 1; j < cs.length; j++) {
        const dx = cs[j].x - cs[i].x, dy = cs[j].y - cs[i].y;
        const d = Math.hypot(dx, dy);
        if (d >= gap) continue;
        const ux = d > 0.01 ? dx / d : 1, uy = d > 0.01 ? dy / d : 0;
        const push = (gap - d) / 2;
        cs[i].x -= ux * push; cs[i].y -= uy * push;
        cs[j].x += ux * push; cs[j].y += uy * push;
      }
}

export function render(m: Prepared, cam: Cam, selected?: string, tint = '#e11d48', opts: { minArea?: number; texts?: boolean; dim?: string; dimTo?: string } = {}): Frame {
  const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw);
  const ce = Math.cos(cam.el), se = Math.sin(cam.el);
  const scale = (Math.min(cam.w, cam.h) / (2 * m.radius)) * 0.92 * cam.zoom;
  const F = m.radius * 3.4;
  const view = (p: V3) => {
    const x = p[0] - m.centre[0], y = p[1] - m.centre[1], z = p[2] - m.centre[2];
    const xr = x * cy - y * sy;
    const yr = x * sy + y * cy;
    return { x: xr, up: yr * se + z * ce, close: -yr * ce + z * se };
  };
  const proj = (p: V3) => {
    const v = view(p);
    const s = (scale * F) / (F - v.close);
    return { x: cam.w / 2 + v.x * s, y: cam.h / 2 - v.up * s, close: v.close };
  };
  const facing = (n: V3) => {
    const ny = n[0] * sy + n[1] * cy;
    return -ny * ce + n[2] * se;
  };

  type Item = { layer: number; depth: number; order: number; draw: () => Drawn[] };
  const items: Item[] = [];
  const depthOf = (g: string) => view(m.groupC.get(g) ?? m.centre).close;

  m.objs.forEach((o, order) => {
    if (o.reveal && o.reveal !== selected) return;
    items.push({
      layer: o.reveal ? Math.max(o.layer, 1.5) : o.layer,
      depth: depthOf(o.group),
      order,
      draw: () => {
        // While building step by step, the part being added is tinted and other parts fade back.
        const faded = opts.dim && o.part && o.part !== opts.dim && !o.glow;
        const tintIt = selected && o.part === selected ? tint : faded ? opts.dimTo : undefined;
        const out: Drawn[] = [];
        let d = '';
        let fill = '';
        const flush = () => {
          if (d) out.push({ kind: 'path', d, fill, opacity: o.opacity });
          d = '';
        };
        for (const f of o.faces) {
          if (facing(f.n) <= 0.001) continue;
          const k = o.glow || o.flat ? 1 : 0.6 + 0.42 * Math.max(0, dot(f.n, LIGHT));
          const c = shade(o.glow ?? o.color, k, tintIt);
          if (c !== fill) {
            flush();
            fill = c;
          }
          const p = f.pts.map(proj);
          if (opts.minArea) {
            let a = 0;
            for (let i = 0; i < p.length; i++) {
              const q = p[(i + 1) % p.length];
              a += p[i].x * q.y - q.x * p[i].y;
            }
            if (Math.abs(a) / 2 < opts.minArea) continue;
          }
          d += 'M' + p.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join('L') + 'Z';
        }
        flush();
        return out;
      },
    });
  });

  if (opts.texts !== false) m.texts.forEach((t, i) => {
    items.push({
      layer: t.layer,
      depth: depthOf(t.group),
      order: m.objs.length + i,
      draw: () => {
        if (facing(cross(t.u, t.v)) <= 0.05) return [];
        const O = proj(t.o);
        const U = proj(add(t.o, t.u));
        const V = proj(add(t.o, t.v));
        return [{ kind: 'text', text: t.text, m: [U.x - O.x, U.y - O.y, -(V.x - O.x), -(V.y - O.y), O.x, O.y], size: t.size, color: t.color, bold: t.bold, anchor: t.anchor ?? 'middle' }];
      },
    });
  });

  m.glows.forEach((g, i) => {
    if (g.reveal && g.reveal !== selected) return;
    items.push({
      layer: g.layer,
      depth: depthOf(g.group),
      order: 1e6 + i,
      draw: () => {
        const c = proj(g.mid);
        return [{ kind: 'glow', x: c.x, y: c.y, r: scale * Math.max(1.6, g.size * 1.6), color: g.color }];
      },
    });
  });

  items.sort((a, b) => a.layer - b.layer || a.depth - b.depth || a.order - b.order);
  const drawn = items.flatMap((it) => it.draw());
  const callouts = m.callouts.map((c, i) => {
    const p = proj(c.at);
    return { id: c.id, n: i + 1, x: p.x, y: p.y, front: true };
  });
  spread(callouts);
  const foot = proj([m.centre[0], m.centre[1], m.lo[2]]);
  const rx = Math.max(m.hi[0] - m.lo[0], m.hi[1] - m.lo[1]) * 0.5 * scale;
  return { items: drawn, callouts, shadow: { x: foot.x, y: foot.y + 4, rx, ry: rx * Math.max(0.12, se) * 0.55 } };
}
