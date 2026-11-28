import type { PacketKind, PtrColor, Tone } from '../theme';

export type Item = { id: string; v: string | number; tone?: Tone; tag?: string };
export type Ptr = { at: number; label: string; color?: PtrColor };

export type ArrayPanel = {
  type: 'array';
  title?: string;
  items: Item[];
  ptrs?: Ptr[];
  /** Inclusive range drawn as a bracket under the tiles. */
  window?: [number, number];
  /** Draw values as bars instead of tiles. */
  bars?: boolean;
  /** Hide index numbers above the tiles. */
  noIndex?: boolean;
  /** Shift the whole row right by this many slots (pattern matching). */
  offset?: number;
  /** Total slots to size against, so rows of different length line up. */
  slots?: number;
};

export type ListPanel = {
  type: 'list';
  title?: string;
  nodes: Item[];
  ptrs?: Ptr[];
  /** Arrow drawn in each gap: r = points right, l = points left, x = no link. Default r. */
  links?: ('r' | 'l' | 'x')[];
  /** What the last node points to. */
  tail?: 'null' | { to: number };
  /** Draw a "null" end on the left (for reversed lists). */
  headNull?: boolean;
};

export type StackPanel = {
  type: 'stack';
  title?: string;
  /** Bottom first. */
  items: Item[];
  emptyText?: string;
};

export type TreeNode = { id: string; v: string | number; tone?: Tone; kids?: (string | null)[]; tag?: string };
export type TreePanel = {
  type: 'tree';
  title?: string;
  nodes: TreeNode[];
  root: string | null;
  /** Binary trees keep left/right slots; otherwise children spread evenly. */
  binary?: boolean;
  ptrs?: { id: string; label: string; color?: PtrColor }[];
  /** Edge tones keyed by child id. */
  edgeTones?: Record<string, Tone>;
};

export type GraphPanel = {
  type: 'graph';
  title?: string;
  nodes: { id: string; v: string | number; x: number; y: number; tone?: Tone; badge?: string }[];
  edges: { a: string; b: string; w?: number; tone?: Tone; dir?: boolean }[];
  aspect?: number;
};

export type Cell = { v: string | number; tone?: Tone } | null;
export type GridPanel = {
  type: 'grid';
  title?: string;
  cells: Cell[][];
  rowHead?: string[];
  colHead?: string[];
  /** Square cells (boards, mazes) instead of wide table cells. */
  square?: boolean;
};

export type BucketsPanel = {
  type: 'buckets';
  title?: string;
  buckets: { key: string; items: Item[]; tone?: Tone }[];
};

export type MeterPanel = {
  type: 'meter';
  title?: string;
  rows: { label: string; value: number; display?: string; tone?: Tone }[];
  max?: number;
};

export type SpansPanel = {
  type: 'spans';
  title?: string;
  rows: { label: string; s: number; e: number; tone?: Tone }[];
  min: number;
  max: number;
};

export type CodePanel = {
  type: 'code';
  title?: string;
  lines: string[];
  at?: number;
};

export type IconName =
  | 'client'
  | 'phone'
  | 'user'
  | 'dns'
  | 'server'
  | 'db'
  | 'cache'
  | 'lb'
  | 'queue'
  | 'cdn'
  | 'storage'
  | 'lock'
  | 'gateway'
  | 'worker'
  | 'search'
  | 'clock'
  | 'chart'
  | 'mail'
  | 'globe'
  | 'key'
  | 'file'
  | 'flag'
  | 'bell'
  | 'shield';

export type FlowNode = {
  id: string;
  label: string;
  icon?: IconName;
  /** 0..1 across the stage. */
  x: number;
  y: number;
  tone?: Tone;
  /** Small mono line under the label, like a status or a number. */
  sub?: string;
  /** Box width in px, default 84. */
  w?: number;
};
export type FlowLink = { a: string; b: string; tone?: Tone; dashed?: boolean; label?: string };
export type Packet = { a: string; b: string; kind?: PacketKind; label?: string };
export type FlowPanel = {
  type: 'flow';
  title?: string;
  nodes: FlowNode[];
  links: FlowLink[];
  packets?: Packet[];
  /** Height as a fraction of width, default 0.62. */
  aspect?: number;
};

export type Pt = [number, number];
export type TwoKind =
  | 'battery'
  | 'resistor'
  | 'led'
  | 'lamp'
  | 'switch'
  | 'button'
  | 'cap'
  | 'diode'
  | 'zener'
  | 'pot'
  | 'ldr'
  | 'thermistor'
  | 'meter'
  | 'buzzer'
  | 'reed'
  | 'ac';
export type TwoPart = {
  kind: TwoKind;
  id: string;
  a: Pt;
  b: Pt;
  label?: string;
  /** Which side of the body the label sits on. */
  side?: 1 | -1;
  tone?: Tone;
  /** Switch or button closed. */
  on?: boolean;
  /** LED or lamp brightness 0..1. */
  glow?: number;
  /** LED colour. */
  color?: string;
  /** Capacitor charge 0..1. */
  fill?: number;
  /** Meter letter and reading. */
  mode?: 'V' | 'A' | 'Ω';
  reading?: string;
};
export type Part =
  | TwoPart
  | { kind: 'npn' | 'pnp'; id: string; at: Pt; label?: string; tone?: Tone }
  | { kind: 'chip'; id: string; at: Pt; w: number; h: number; label: string; tone?: Tone; pins?: { name: string; side: 'l' | 'r' | 't' | 'b'; pos: number }[] }
  | { kind: 'gate'; id: string; at: Pt; gate: 'AND' | 'OR' | 'NOT' | 'NAND' | 'NOR' | 'XOR'; out?: 0 | 1; tone?: Tone }
  | { kind: 'ground'; id: string; at: Pt }
  | { kind: 'node'; id: string; at: Pt; label?: string; tone?: Tone }
  | { kind: 'seg7'; id: string; at: Pt; segs: string }
  | { kind: 'text'; id: string; at: Pt; text: string; tone?: Tone };
export type Wire = { pts: Pt[]; flow?: number; tone?: Tone };
export type CircuitPanel = {
  type: 'circuit';
  title?: string;
  cols: number;
  rows: number;
  parts: Part[];
  wires: Wire[];
};

export type Panel =
  | CircuitPanel
  | FlowPanel
  | ArrayPanel
  | ListPanel
  | StackPanel
  | TreePanel
  | GraphPanel
  | GridPanel
  | BucketsPanel
  | MeterPanel
  | SpansPanel
  | CodePanel;

export type Var = { k: string; v: string | number };

export type Step = {
  panels: Panel[];
  note: string;
  vars?: Var[];
};

export type Rng = () => number;

export type Lesson = {
  id: string;
  title: string;
  /** One line shown in lists. */
  summary: string;
  /** Two to four short paragraphs on how it works. */
  points: string[];
  code?: string;
  time?: string;
  space?: string;
  /** If true the player offers new random numbers. */
  random?: boolean;
  steps: (rng: Rng) => Step[];
  /** Component library keys used in this lesson. */
  parts?: string[];
  /** A hands-on circuit to play with. */
  lab?: Lab;
  /** 3D workbench models to show. Defaults to the models of `parts`. */
  models?: string[];
};

export type LabControl = { id: string; label: string; options: string[]; initial?: number; part?: string };
export type LabResult = { panel: CircuitPanel; readouts: { k: string; v: string; tone?: Tone }[]; note: string };
export type Lab = {
  intro: string;
  controls: LabControl[];
  run: (v: Record<string, number>, power: boolean) => LabResult;
};

export type Chapter = {
  id: string;
  title: string;
  blurb: string;
  lessons: Lesson[];
};
