/**
 * Content packs: everything a learner sees is data.
 *
 * The app ships with engines (diagram player, circuit simulator, 3D renderer,
 * quiz runner) and a bundled copy of the packs. At launch it checks
 * content/index.json on GitHub and downloads any module whose version changed,
 * so new lessons, quizzes, simulations and 3D scenes arrive without a new APK.
 *
 * Bump SCHEMA only for changes an older app cannot read; older apps then keep
 * their bundled or cached packs instead of downloading ones they cannot show.
 */
import type { CircuitPanel, LabControl, LabResult, Step } from '../engine/types';
import type { Tone } from '../theme';

export const SCHEMA = 1;

export type ContentIndex = {
  schema: number;
  updated: string;
  modules: ModuleRef[];
  /** Licence of the lesson content (SPDX id) and how to credit it. */
  license?: string;
  attribution?: string;
  /** Subject areas in display order; modules name theirs in `area`. */
  areas?: { id: string; title: string; blurb: string }[];
  /** Suggested routes through several courses. */
  paths?: { id: string; title: string; blurb: string; steps: { label: string; lesson: string }[] }[];
  /** Old lesson or chapter ids that now live elsewhere. Progress follows them. */
  redirects?: Record<string, string>;
};

export type ModuleRef = {
  id: string;
  title: string;
  /** Path relative to the index, e.g. modules/electronics.json. */
  file: string;
  /** Changes whenever the module file changes (a content hash). */
  version: string;
  /** Lowest app schema that can read it. */
  schema: number;
};

export type Theme = {
  accent: string;
  accentSoft: string;
  paper: string;
  paperDot: string;
  sheet: 'dots' | 'grid';
  tones: Record<Tone, { bg: string; edge: string; text: string }>;
  legend: Partial<Record<Tone, string>>;
  pointers: Record<'a' | 'b' | 'c' | 'd', string>;
};

export type ModuleDoc = {
  schema: number;
  id: string;
  title: string;
  tagline: string;
  blurb: string;
  /** Subject area, for grouping on the home screen as the catalogue grows. */
  area: string;
  /** Heading for the lesson's formula or code tab, and how it is set. */
  codeLabel: string;
  codeStyle: 'code' | 'maths';
  hasComponents?: boolean;
  theme: Theme;
  chapters: ChapterDoc[];
};

export type ChapterDoc = {
  id: string;
  title: string;
  blurb: string;
  lessons: LessonDoc[];
  /** End-of-chapter check. */
  quiz?: Question[];
  exercises?: Exercise[];
};

export type LessonDoc = {
  id: string;
  title: string;
  summary: string;
  points: string[];
  code?: string;
  time?: string;
  space?: string;
  /** Component-library keys. */
  parts?: string[];
  /** The question this lesson answers, phrased as a learner would ask it. */
  question?: string;
  /** What you can do after the lesson. */
  objectives?: string[];
  /** Estimated minutes, and level within its course. */
  minutes?: number;
  level?: 'Beginner' | 'Intermediate' | 'Advanced';
  /** Lesson ids worth reading first, and related lessons in any course. */
  requires?: string[];
  related?: string[];
  /** When the lesson text last changed (YYYY-MM-DD). */
  updated?: string;
  /** One concept, several ways to see it. */
  views: Views;
  quiz?: Question[];
  exercises?: Exercise[];
};

export type Views = {
  /** The 2D step-through diagram. */
  diagram: {
    steps: Step[];
    /** A generator built into the app that can make fresh random examples. Steps are the fallback. */
    generator?: string;
  };
  /** The 3D view: models from the workbench, or a scene built from data. */
  model?: { models?: string[]; scene?: SceneSpec; caption?: string };
  /** Hands-on circuit: a precomputed table or a live simulation. */
  lab?: LabDoc;
  /** Camera overlay placement for the 3D view. */
  ar?: ARPlacement;
};

export type LabDoc = {
  intro: string;
  controls: LabControl[];
  /** Results for every control combination: key is the option indexes joined by commas, then |1 or |0 for power. */
  table?: Record<string, LabResult>;
  sim?: SimConfig;
};

export type ARPlacement = {
  /** Model key, or "scene" for the lesson's scene. */
  target: string;
  surface: 'table' | 'wall' | 'hand';
  /** How big to draw it on screen relative to the camera view. */
  size: 'small' | 'medium' | 'large';
  /** What to tell the learner before they point the camera. */
  hint: string;
};

export type Question = {
  q: string;
  /** Multiple choice (default) or a number to type. */
  kind?: 'choice' | 'number';
  options: string[];
  answer: number;
  /** For number questions: the value, how close counts as right, and its unit. */
  value?: number;
  tolerance?: number;
  unit?: string;
  explain: string;
};

export type Exercise = {
  kind: 'build' | 'predict' | 'code' | 'measure' | 'think';
  prompt: string;
  hint?: string;
  solution: string;
};

/* ---------------- 3D scenes as data ---------------- */

/**
 * A point to connect to.
 * Breadboard holes: "e12". Rails: "rail:top:+:3" (side, sign, index 0-24).
 * Uno pins: "uno:D13", "uno:GND", "uno:5V", "uno:A0". Pi pins by physical number: "pi:11".
 */
export type Ref = string;

export type ScenePart =
  | { type: 'resistor'; from: Ref; to: Ref; ohms: number; id?: string }
  | { type: 'led'; anode: Ref; cathode: Ref; color: 'red' | 'green' | 'blue' | 'yellow'; lit?: 'on' | 'always' | 'never'; id?: string }
  | { type: 'button'; legs: [Ref, Ref]; id?: string }
  | { type: 'wire'; from: Ref; to: Ref; color: string; rise?: number; id?: string }
  | { type: 'part'; kind: BoardPartKind; from: Ref; to: Ref; label?: string; lit?: 'on' | 'always' | 'never'; closed?: 'on' | 'always' | 'never'; id?: string }
  /** A battery pack beside the breadboard, with leads to two points. */
  | { type: 'battery'; volts: number; plus: Ref; minus: Ref; slot?: number; id?: string }
  /** A multimeter beside the breadboard, probes on two points. */
  | { type: 'meter'; a: Ref; b: Ref; mode: 'V' | 'A' | 'Ω'; reading?: string; id?: string };

export type BoardPartKind = 'diode' | 'zener' | 'cap' | 'lamp' | 'switch' | 'button' | 'pot' | 'ldr' | 'thermistor' | 'buzzer' | 'reed';

export type SceneSpec = {
  board?: { type: 'uno' | 'pi4' | 'pi5'; l13?: 'on' };
  /** Breadboard position in mm when a board is present (default to its right). */
  breadboard?: { at?: [number, number] } | false;
  parts: ScenePart[];
  /** Label for the scene's on/off switch, which drives "on" parts. */
  toggle?: string;
  focus?: [number, number, number];
  zoom?: number;
  yaw?: number;
  el?: number;
  callouts?: { id: string; name: string; at: Ref | [number, number, number]; lift?: number; detail: string }[];
  /** How to build it: each step shows the first `upto` parts and highlights `part`. */
  steps?: { text: string; upto: number; part?: string }[];
};

/* ---------------- circuit simulation as data ---------------- */

/**
 * A DC circuit solved live with nodal analysis. Node "0" is ground.
 * Values may be a number, or "$control" to take the chosen option's number from `values`.
 */
export type SimElement =
  | { id: string; kind: 'V'; a: string; b: string; volts: number | string }
  | { id: string; kind: 'R'; a: string; b: string; ohms: number | string }
  | { id: string; kind: 'LED'; a: string; b: string; vf: number | string; color?: string }
  | { id: string; kind: 'SW'; a: string; b: string; closed: boolean | string }
  | { id: string; kind: 'POT'; a: string; b: string; w: string; ohms: number; pos: number | string };

export type SimConfig = {
  elements: SimElement[];
  /** Numbers for each control's options, by control id. */
  values: Record<string, (number | boolean)[]>;
  /** The diagram, plus how parts and wires follow the solution. */
  panel: CircuitPanel;
  bind?: {
    /** Wire index -> element whose current sets its flow speed. */
    wires?: Record<string, string>;
    /** Part id -> LED element whose current sets its glow. */
    glow?: Record<string, string>;
    /** Part id -> label template, e.g. "{R1.ohms}". */
    labels?: Record<string, string>;
    /** Part id -> element: part gets the "swap" tone when that element's current is over max. */
    over?: Record<string, { el: string; max: number }>;
    /** Part id -> set a property from a control's option, e.g. an LED's colour or a switch's position. */
    props?: Record<string, { prop: string; control: string; values: (string | number | boolean)[] }>;
    /** Text part id -> 'HIGH' or 'LOW' from a node voltage against a threshold. */
    logic?: Record<string, { node: string; threshold: number }>;
  };
  /** Readouts: expressions are I(el), V(node) or V(a,b); unit sets formatting. */
  readouts: { k: string; expr: string; unit: 'A' | 'V' | 'Ω' | 'W' }[];
  /** The first note whose condition holds is shown. Text may contain {expr} placeholders. */
  notes: { when?: { expr: string; op: '>' | '<'; value: number }; power?: boolean; text: string }[];
};
