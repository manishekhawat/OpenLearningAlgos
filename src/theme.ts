/**
 * Direction (unslop):
 *  Product   a pocket course on data structures and algorithms, taught by diagrams you step through
 *  Character patient, exact, a little playful
 *  World     an engineer's graph-paper notebook: paper, ink, pencil
 *  Moment    the diagram stage, tiles with real depth on a dot-grid sheet, each colour is a role
 *  Signature the dot-grid sheet, used only behind diagrams
 */

export const ink = {
  bg: '#fafafa',
  card: '#ffffff',
  raised: '#f4f4f5',
  hairline: 'rgba(23,23,23,0.08)',
  hairlineStrong: 'rgba(23,23,23,0.14)',
  text: '#171717',
  secondary: '#525252',
  muted: '#737373',
  accent: '#2f5bd0',
  accentSoft: '#e8eefc',
  paper: '#f6f5f1',
  paperDot: '#d6d3c8',
  positive: '#16a34a',
};

export type Tone = 'idle' | 'active' | 'compare' | 'swap' | 'found' | 'done' | 'visited' | 'muted';

/** Each tone is a role in the diagram, never decoration. */
export const tones: Record<Tone, { bg: string; edge: string; text: string }> = {
  idle: { bg: '#ffffff', edge: '#cfcfd4', text: '#171717' },
  active: { bg: '#e8eefc', edge: '#2f5bd0', text: '#1d3d99' },
  compare: { bg: '#fcf0da', edge: '#c98512', text: '#7a4d05' },
  swap: { bg: '#fde6e0', edge: '#d4573f', text: '#8f2c1a' },
  found: { bg: '#1f9d55', edge: '#157a41', text: '#ffffff' },
  done: { bg: '#e2f3e9', edge: '#4caf78', text: '#1d6b40' },
  visited: { bg: '#e1f2f2', edge: '#2a8f8f', text: '#1a5e5e' },
  muted: { bg: '#f1f1f2', edge: '#e2e2e5', text: '#a8a8ae' },
};

export const toneLegend: Partial<Record<Tone, string>> = {
  active: 'Looking at',
  compare: 'Comparing',
  swap: 'Swap or clash',
  found: 'Answer',
  done: 'Settled',
  visited: 'Visited',
  muted: 'Ruled out',
};

export type PtrColor = 'a' | 'b' | 'c' | 'd';
export const pointerColors: Record<PtrColor, string> = {
  a: '#2f5bd0',
  b: '#d4573f',
  c: '#b97a0f',
  d: '#2a8f8f',
};

export const font = {
  regular: 'IBMPlexSans_400Regular',
  medium: 'IBMPlexSans_500Medium',
  semibold: 'IBMPlexSans_600SemiBold',
  mono: 'IBMPlexMono_400Regular',
  monoMedium: 'IBMPlexMono_500Medium',
};

export const radius = { tile: 8, control: 10, card: 14, stage: 16 };

export const dur = { press: 140, tone: 260, move: 420, enter: 360 };
