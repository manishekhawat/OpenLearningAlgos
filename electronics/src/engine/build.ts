import type { Tone } from '../theme';
import type {
  ArrayPanel,
  BucketsPanel,
  CircuitPanel,
  CodePanel,
  FlowPanel,
  GraphPanel,
  GridPanel,
  Item,
  ListPanel,
  MeterPanel,
  Panel,
  Rng,
  SpansPanel,
  StackPanel,
  Step,
  TreeNode,
  TreePanel,
} from './types';

/* ---------- steps ---------- */

export const step = (note: string, panels: Panel | Panel[], vars?: Record<string, string | number>): Step => ({
  note,
  panels: Array.isArray(panels) ? panels : [panels],
  vars: vars ? Object.entries(vars).map(([k, v]) => ({ k, v })) : undefined,
});

/* ---------- panels ---------- */

type Opt<T, K extends keyof T> = Partial<Omit<T, 'type' | K>>;
export const arr = (items: Item[], o: Opt<ArrayPanel, 'items'> = {}): ArrayPanel => ({ type: 'array', items, ...o });
export const list = (nodes: Item[], o: Opt<ListPanel, 'nodes'> = {}): ListPanel => ({ type: 'list', nodes, ...o });
export const stack = (items: Item[], o: Opt<StackPanel, 'items'> = {}): StackPanel => ({ type: 'stack', items, ...o });
export const tree = (nodes: TreeNode[], root: string | null, o: Opt<TreePanel, 'nodes' | 'root'> = {}): TreePanel => ({
  type: 'tree',
  nodes,
  root,
  ...o,
});
export const graph = (nodes: GraphPanel['nodes'], edges: GraphPanel['edges'], o: Opt<GraphPanel, 'nodes' | 'edges'> = {}): GraphPanel => ({
  type: 'graph',
  nodes,
  edges,
  ...o,
});
export const grid = (cells: GridPanel['cells'], o: Opt<GridPanel, 'cells'> = {}): GridPanel => ({ type: 'grid', cells, ...o });
export const buckets = (b: BucketsPanel['buckets'], o: Opt<BucketsPanel, 'buckets'> = {}): BucketsPanel => ({ type: 'buckets', buckets: b, ...o });
export const meter = (rows: MeterPanel['rows'], o: Opt<MeterPanel, 'rows'> = {}): MeterPanel => ({ type: 'meter', rows, ...o });
export const spans = (rows: SpansPanel['rows'], min: number, max: number, o: Opt<SpansPanel, 'rows' | 'min' | 'max'> = {}): SpansPanel => ({
  type: 'spans',
  rows,
  min,
  max,
  ...o,
});
export const flow = (nodes: FlowPanel['nodes'], links: FlowPanel['links'], packets: FlowPanel['packets'] = [], o: Opt<FlowPanel, 'nodes' | 'links' | 'packets'> = {}): FlowPanel => ({
  type: 'flow',
  nodes,
  links,
  packets,
  ...o,
});
export const circuit = (parts: CircuitPanel['parts'], wires: CircuitPanel['wires'], cols = 10, rows = 6, title?: string): CircuitPanel => ({ type: 'circuit', parts, wires, cols, rows, title });
export const code = (lines: string[], at?: number, title?: string): CodePanel => ({ type: 'code', lines, at, title });

/* ---------- items ---------- */

export const mk = (vals: (string | number)[], pre = 'n'): Item[] => vals.map((v, i) => ({ id: pre + i, v }));

export type ToneMap = Record<number, Tone | undefined>;

/** Copies items with tones from a map; everything else gets `rest`. */
export function paint(items: Item[], map: ToneMap = {}, rest: Tone = 'idle'): Item[] {
  return items.map((it, i) => ({ ...it, tone: map[i] ?? rest }));
}

/** Builds a tone map: tm([0, 'active'], [[2, 3], 'compare']) */
export function tm(...pairs: [number | number[], Tone][]): ToneMap {
  const m: ToneMap = {};
  for (const [idx, t] of pairs) for (const i of Array.isArray(idx) ? idx : [idx]) m[i] = t;
  return m;
}

export const range = (a: number, b: number) => {
  const out: number[] = [];
  for (let i = a; i <= b; i++) out.push(i);
  return out;
};

/** An array whose values keep their identity as they move, so swaps animate. */
export class Tape {
  items: Item[];
  constructor(vals: (string | number)[], pre = 'n') {
    this.items = mk(vals, pre);
  }
  get vals() {
    return this.items.map((i) => i.v);
  }
  get length() {
    return this.items.length;
  }
  v(i: number) {
    return this.items[i].v as number;
  }
  swap(i: number, j: number) {
    const t = this.items[i];
    this.items[i] = this.items[j];
    this.items[j] = t;
  }
  set(i: number, v: string | number) {
    this.items[i] = { ...this.items[i], v };
  }
  snap(map: ToneMap = {}, rest: Tone = 'idle') {
    return paint(this.items, map, rest);
  }
}

/* ---------- randomness ---------- */

export const ri = (rng: Rng, a: number, b: number) => a + Math.floor(rng() * (b - a + 1));
export const pick = <T>(rng: Rng, xs: T[]) => xs[Math.floor(rng() * xs.length)];
export function shuffle<T>(rng: Rng, xs: T[]) {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function sortedUnique(rng: Rng, n: number, max: number) {
  const s = new Set<number>();
  while (s.size < n) s.add(ri(rng, 1, max));
  return [...s].sort((a, b) => a - b);
}
export const randArr = (rng: Rng, n: number, lo: number, hi: number) => Array.from({ length: n }, () => ri(rng, lo, hi));

/* ---------- trees ---------- */

export type BNode = { id: string; v: number; l?: string; r?: string };

/** A binary search tree with stable node ids, for tree lessons. */
export class BST {
  nodes = new Map<string, BNode>();
  root: string | null = null;
  private next = 0;
  constructor(vals: number[] = []) {
    vals.forEach((v) => this.insert(v));
  }
  insert(v: number) {
    const id = 't' + this.next++;
    const node: BNode = { id, v };
    this.nodes.set(id, node);
    if (!this.root) {
      this.root = id;
      return id;
    }
    let cur = this.nodes.get(this.root)!;
    for (;;) {
      if (v < cur.v) {
        if (!cur.l) {
          cur.l = id;
          break;
        }
        cur = this.nodes.get(cur.l)!;
      } else {
        if (!cur.r) {
          cur.r = id;
          break;
        }
        cur = this.nodes.get(cur.r)!;
      }
    }
    return id;
  }
  get(id: string | undefined | null) {
    return id ? this.nodes.get(id) : undefined;
  }
  find(v: number) {
    for (const n of this.nodes.values()) if (n.v === v) return n;
    return undefined;
  }
  parentOf(id: string) {
    for (const n of this.nodes.values()) if (n.l === id || n.r === id) return n;
    return undefined;
  }
  inorder(): BNode[] {
    const out: BNode[] = [];
    const go = (id?: string) => {
      const n = this.get(id);
      if (!n) return;
      go(n.l);
      out.push(n);
      go(n.r);
    };
    go(this.root ?? undefined);
    return out;
  }
  clone() {
    const t = new BST();
    this.nodes.forEach((n, k) => t.nodes.set(k, { ...n }));
    t.root = this.root;
    t.next = this.next;
    return t;
  }
  panel(tones: Record<string, Tone> = {}, o: Opt<TreePanel, 'nodes' | 'root'> = {}, tags: Record<string, string> = {}): TreePanel {
    const nodes: TreeNode[] = [...this.nodes.values()].map((n) => ({
      id: n.id,
      v: n.v,
      tone: tones[n.id] ?? 'idle',
      kids: [n.l ?? null, n.r ?? null],
      tag: tags[n.id],
    }));
    return tree(nodes, this.root, { binary: true, ...o });
  }
}

/** Shows an array laid out as a complete binary tree (heaps). Ids follow the items. */
export function heapTree(items: Item[], o: Opt<TreePanel, 'nodes' | 'root'> = {}): TreePanel {
  const nodes: TreeNode[] = items.map((it, i) => ({
    id: it.id,
    v: it.v,
    tone: it.tone,
    kids: [items[2 * i + 1]?.id ?? null, items[2 * i + 2]?.id ?? null],
  }));
  return tree(nodes, items[0]?.id ?? null, { binary: true, ...o });
}
