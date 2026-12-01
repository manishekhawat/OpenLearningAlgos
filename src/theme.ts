/**
 * Direction (unslop):
 *  Product   Stepwise Lab: short visual courses you step through, one diagram at a time
 *  Character patient, exact, hands-on
 *  World     a notebook on an engineer's desk; each course is a different page of it
 *  Moment    the diagram sheet in every lesson, coloured by its course
 *  Signature each course keeps one accent and one sheet pattern of its own; the shell stays neutral
 */

export type Tone = 'idle' | 'active' | 'compare' | 'swap' | 'found' | 'done' | 'visited' | 'muted';
export type PtrColor = 'a' | 'b' | 'c' | 'd';
export type PacketKind = 'req' | 'res' | 'err' | 'evt';
export type CourseId = 'algorithms' | 'system-design' | 'networking' | 'electronics' | 'makers';

/** Neutral shell colours. Accent and sheet colours are swapped per course. */
export const ink = {
  bg: '#f8f8f7',
  card: '#ffffff',
  raised: '#efefed',
  hairline: 'rgba(24,24,22,0.08)',
  hairlineStrong: 'rgba(24,24,22,0.14)',
  text: '#181816',
  secondary: '#52524e',
  muted: '#66665f',
  accent: '#2f5bd0',
  accentSoft: '#e8eefc',
  paper: '#f6f5f1',
  paperDot: '#d6d3c8',
  copper: '#c2691f',
  wire: '#57534e',
  positive: '#16a34a',
  /** Text and icons on an ink.text background (dark buttons in light mode, light in dark mode). */
  onText: '#ffffff',
};

/* ---------------- light and dark ---------------- */

export type ThemePref = 'system' | 'light' | 'dark';

// react-native is loaded lazily so build scripts can import the course themes in plain Node.
type RNType = typeof import('react-native');
let RN: RNType | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  RN = require('react-native') as RNType;
} catch {
  RN = null;
}
const Platform = { OS: RN?.Platform.OS ?? 'node' };
const PREF_FILE = 'theme.txt';

/** Read synchronously at startup, before any screen builds its styles. */
function readPref(): ThemePref {
  try {
    if (!RN) return 'light';
    if (Platform.OS === 'web') {
      const v = typeof localStorage !== 'undefined' ? localStorage.getItem('stepwise.theme') : null;
      return (v as ThemePref) ?? 'system';
    }
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { File, Paths } = require('expo-file-system') as typeof import('expo-file-system');
    const f = new File(Paths.document, PREF_FILE);
    if (f.exists) return (f.textSync().trim() as ThemePref) || 'system';
  } catch {
    // default below
  }
  return 'system';
}

export const themePref: ThemePref = readPref();
export const isDark = themePref === 'dark' || (themePref === 'system' && RN?.Appearance.getColorScheme() === 'dark');

/** Saves the choice; it applies from the next launch (styles are built once at startup). */
export function saveThemePref(p: ThemePref) {
  try {
    if (Platform.OS === 'web') localStorage.setItem('stepwise.theme', p);
    else {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { File, Paths } = require('expo-file-system') as typeof import('expo-file-system');
      const f = new File(Paths.document, PREF_FILE);
      if (!f.exists) f.create();
      f.write(p);
    }
  } catch {
    // not saved; harmless
  }
}

const DARK_BASE = '#1c1c1a';
const hexRgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a: string, b: string, t: number) => {
  if (!a.startsWith('#') || a.length !== 7) return a;
  const x = hexRgb(a), y = hexRgb(b);
  return '#' + x.map((v, i) => Math.round(v * (1 - t) + y[i] * t).toString(16).padStart(2, '0')).join('');
};

if (isDark)
  Object.assign(ink, {
    bg: '#121211',
    card: DARK_BASE,
    raised: '#262624',
    hairline: 'rgba(255,255,255,0.09)',
    hairlineStrong: 'rgba(255,255,255,0.18)',
    text: '#ecece8',
    secondary: '#b9b9b3',
    muted: '#96968f',
    paper: '#1a1a18',
    paperDot: '#3a3935',
    wire: '#b6b0a9',
    onText: '#121211',
  });

/** A dark version of a course theme, derived from its light colours. */
function darkify(t: CourseTheme): CourseTheme {
  const tones = {} as ToneSet;
  for (const [k, v] of Object.entries(t.tones) as [Tone, ToneSet[Tone]][]) {
    if (k === 'idle') tones[k] = { bg: DARK_BASE, edge: '#4a4a46', text: '#ecece8' };
    else if (k === 'muted') tones[k] = { bg: '#232321', edge: '#2f2f2c', text: '#77776f' };
    else if (k === 'found') tones[k] = v;
    else tones[k] = { bg: mix(v.edge, DARK_BASE, 0.72), edge: mix(v.edge, '#ffffff', 0.18), text: mix(v.edge, '#ffffff', 0.62) };
  }
  return { ...t, accent: mix(t.accent, '#ffffff', 0.28), accentSoft: mix(t.accent, DARK_BASE, 0.78), paper: '#1a1a18', paperDot: '#3a3935', tones };
}

const shared = {
  compare: { bg: '#fcf0da', edge: '#c98512', text: '#7a4d05' },
  swap: { bg: '#fde6e0', edge: '#d4573f', text: '#8f2c1a' },
  found: { bg: '#1f9d55', edge: '#157a41', text: '#ffffff' },
  done: { bg: '#e2f3e9', edge: '#4caf78', text: '#1d6b40' },
};

type ToneSet = Record<Tone, { bg: string; edge: string; text: string }>;

export type CourseTheme = {
  accent: string;
  accentSoft: string;
  paper: string;
  paperDot: string;
  sheet: 'dots' | 'grid';
  tones: ToneSet;
  legend: Partial<Record<Tone, string>>;
  pointers: Record<PtrColor, string>;
};

export const courseThemes: Record<CourseId, CourseTheme> = {
  algorithms: {
    accent: '#2f5bd0',
    accentSoft: '#e8eefc',
    paper: '#f6f5f1',
    paperDot: '#d6d3c8',
    sheet: 'dots',
    tones: {
      idle: { bg: '#ffffff', edge: '#cfcfd4', text: '#171717' },
      active: { bg: '#e8eefc', edge: '#2f5bd0', text: '#1d3d99' },
      ...shared,
      visited: { bg: '#e1f2f2', edge: '#2a8f8f', text: '#1a5e5e' },
      muted: { bg: '#f1f1f2', edge: '#e2e2e5', text: '#a8a8ae' },
    },
    legend: { active: 'Looking at', compare: 'Comparing', swap: 'Swap or clash', found: 'Answer', done: 'Settled', visited: 'Visited', muted: 'Ruled out' },
    pointers: { a: '#2f5bd0', b: '#d4573f', c: '#b97a0f', d: '#2a8f8f' },
  },
  'system-design': {
    accent: '#0f766e',
    accentSoft: '#e0f2ef',
    paper: '#f2f4f5',
    paperDot: '#dfe4e7',
    sheet: 'grid',
    tones: {
      idle: { bg: '#ffffff', edge: '#c9d0d5', text: '#11181c' },
      active: { bg: '#def3ef', edge: '#0f766e', text: '#115e59' },
      ...shared,
      visited: { bg: '#e8ebfa', edge: '#5361d6', text: '#2f3a9e' },
      muted: { bg: '#eff1f2', edge: '#dde2e5', text: '#a2abb3' },
    },
    legend: { active: 'Working', compare: 'Waiting or deciding', swap: 'Failing or blocked', found: 'Result', done: 'Healthy or finished', visited: 'Involved', muted: 'Idle or removed' },
    pointers: { a: '#0f766e', b: '#d4573f', c: '#b97a0f', d: '#5361d6' },
  },
  networking: {
    accent: '#0369a1',
    accentSoft: '#e0f0fa',
    paper: '#f1f4f7',
    paperDot: '#dce3ea',
    sheet: 'grid',
    tones: {
      idle: { bg: '#ffffff', edge: '#c8d1da', text: '#0f1a24' },
      active: { bg: '#e0f0fa', edge: '#0369a1', text: '#0c4a6e' },
      ...shared,
      visited: { bg: '#efe9fb', edge: '#7c5cc4', text: '#4c2f91' },
      muted: { bg: '#eef1f4', edge: '#dde3e8', text: '#a0abb5' },
    },
    legend: { active: 'Sending', compare: 'Checking', swap: 'Lost or blocked', found: 'Delivered', done: 'Confirmed', visited: 'On the path', muted: 'Idle' },
    pointers: { a: '#0369a1', b: '#d4573f', c: '#b97a0f', d: '#7c5cc4' },
  },
  electronics: {
    accent: '#b45309',
    accentSoft: '#fdf0e1',
    paper: '#f4f2ee',
    paperDot: '#dcd7cd',
    sheet: 'grid',
    tones: {
      idle: { bg: '#ffffff', edge: '#cfc9bf', text: '#1c1917' },
      active: { bg: '#fdf0e1', edge: '#b45309', text: '#7c3a06' },
      compare: { bg: '#e8effd', edge: '#2563eb', text: '#1e40af' },
      swap: { bg: '#fde6e3', edge: '#dc2626', text: '#991b1b' },
      found: shared.found,
      done: shared.done,
      visited: { bg: '#f1ecfb', edge: '#7c5cc4', text: '#4c2f91' },
      muted: { bg: '#f0eeea', edge: '#e0dcd4', text: '#a8a29e' },
    },
    legend: { active: 'Carrying current', compare: 'Measuring', swap: 'Too much or faulty', found: 'Result', done: 'Working', visited: 'Involved', muted: 'No current' },
    pointers: { a: '#b45309', b: '#2563eb', c: '#7c5cc4', d: '#15803d' },
  },
  makers: {
  accent: '#be123c',
  accentSoft: '#ffe4e8',
  paper: '#f3f4f1',
  paperDot: '#d9ddd4',
  sheet: 'grid',
  tones: {
    idle: { bg: '#ffffff', edge: '#cdd2c8', text: '#1a1c18' },
    active: { bg: '#ffe4e8', edge: '#be123c', text: '#881337' },
    compare: { bg: '#e8effd', edge: '#2563eb', text: '#1e40af' },
    swap: { bg: '#ffedd5', edge: '#ea580c', text: '#9a3412' },
    found: shared.found,
    done: shared.done,
    visited: { bg: '#e0f2fe', edge: '#0284c7', text: '#075985' },
    muted: { bg: '#f0f1ee', edge: '#e0e3dc', text: '#a3a8a0' },
  },
  legend: { active: 'Running or high', compare: 'Reading', swap: 'Warning', found: 'Result', done: 'Working', visited: 'Involved', muted: 'Off or low' },
  pointers: { a: '#be123c', b: '#2563eb', c: '#7c5cc4', d: '#15803d' },
},
};


/** Live values read by diagrams at render time; swapped by applyCourse. */
export const tones: ToneSet = { ...(isDark ? darkify(courseThemes.algorithms) : courseThemes.algorithms).tones };
export const toneLegend: Partial<Record<Tone, string>> = { ...courseThemes.algorithms.legend };
export const pointerColors: Record<PtrColor, string> = { ...courseThemes.algorithms.pointers };
export const sheet = { pattern: 'dots' as 'dots' | 'grid' };

export const packetColors: Record<PacketKind, string> = { req: '#0f766e', res: '#15803d', err: '#c2412d', evt: '#b97a0f' };
export const packetLegend: Record<PacketKind, string> = { req: 'Request', res: 'Response', err: 'Error', evt: 'Message' };

/** Themes by module id. Built-in ones are here; content packs register their own. */
const themes: Record<string, CourseTheme> = { ...courseThemes };
export function registerTheme(id: string, t: CourseTheme) {
  themes[id] = t;
  if (current === id) {
    current = null;
    applyCourse(id);
  }
}
export const themeOf = (id: string): CourseTheme => {
  const t = themes[id] ?? courseThemes.algorithms;
  return isDark ? darkify(t) : t;
};

let current: string | null = null;
/** Points the shared diagram palette at one course. Cheap and idempotent. */
export function applyCourse(id: string) {
  if (current === id) return;
  current = id;
  const t = themeOf(id);
  Object.assign(tones, t.tones);
  for (const k of Object.keys(toneLegend) as Tone[]) delete toneLegend[k];
  Object.assign(toneLegend, t.legend);
  Object.assign(pointerColors, t.pointers);
  ink.accent = t.accent;
  ink.accentSoft = t.accentSoft;
  ink.paper = t.paper;
  ink.paperDot = t.paperDot;
  sheet.pattern = t.sheet;
}

export const font = {
  regular: 'Geist_400Regular',
  medium: 'Geist_500Medium',
  semibold: 'Geist_600SemiBold',
  mono: 'GeistMono_400Regular',
  monoMedium: 'GeistMono_500Medium',
};

export const radius = { tile: 8, control: 10, card: 14, stage: 16 };

export const dur = { press: 140, tone: 260, move: 420, enter: 360 };
