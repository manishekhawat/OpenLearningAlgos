/**
 * Direction (unslop):
 *  Product   a pocket electronics course for beginners, taught with circuits you step through
 *  Character hands-on, warm, curious
 *  World     a hobbyist's workbench: copper wire, solder, components that light up
 *  Moment    the live schematic, where current visibly flows through copper and LEDs glow
 *  Signature copper current flowing along the wires, only where current really flows
 */

export const ink = {
  bg: '#f8f7f5',
  card: '#ffffff',
  raised: '#efeeea',
  hairline: 'rgba(28,25,23,0.08)',
  hairlineStrong: 'rgba(28,25,23,0.14)',
  text: '#1c1917',
  secondary: '#57534e',
  muted: '#78716c',
  accent: '#b45309',
  accentSoft: '#fdf0e1',
  paper: '#f4f2ee',
  paperDot: '#dcd7cd',
  copper: '#c2691f',
  wire: '#57534e',
  positive: '#16a34a',
};

export type Tone = 'idle' | 'active' | 'compare' | 'swap' | 'found' | 'done' | 'visited' | 'muted';

export const tones: Record<Tone, { bg: string; edge: string; text: string }> = {
  idle: { bg: '#ffffff', edge: '#cfc9bf', text: '#1c1917' },
  active: { bg: '#fdf0e1', edge: '#b45309', text: '#7c3a06' },
  compare: { bg: '#e8effd', edge: '#2563eb', text: '#1e40af' },
  swap: { bg: '#fde6e3', edge: '#dc2626', text: '#991b1b' },
  found: { bg: '#1f9d55', edge: '#157a41', text: '#ffffff' },
  done: { bg: '#e2f3e9', edge: '#4caf78', text: '#1d6b40' },
  visited: { bg: '#f1ecfb', edge: '#7c5cc4', text: '#4c2f91' },
  muted: { bg: '#f0eeea', edge: '#e0dcd4', text: '#a8a29e' },
};

export const toneLegend: Partial<Record<Tone, string>> = {
  active: 'Carrying current',
  compare: 'Measuring',
  swap: 'Too much or faulty',
  found: 'Result',
  done: 'Working',
  visited: 'Involved',
  muted: 'No current',
};

export type PtrColor = 'a' | 'b' | 'c' | 'd';
export const pointerColors: Record<PtrColor, string> = {
  a: '#b45309',
  b: '#2563eb',
  c: '#7c5cc4',
  d: '#15803d',
};

export type PacketKind = 'req' | 'res' | 'err' | 'evt';
export const packetColors: Record<PacketKind, string> = {
  req: '#0f766e',
  res: '#15803d',
  err: '#c2412d',
  evt: '#b97a0f',
};
export const packetLegend: Record<PacketKind, string> = {
  req: 'Request',
  res: 'Response',
  err: 'Error',
  evt: 'Message',
};

export const font = {
  regular: 'InstrumentSans_400Regular',
  medium: 'InstrumentSans_500Medium',
  semibold: 'InstrumentSans_600SemiBold',
  mono: 'JetBrainsMono_400Regular',
  monoMedium: 'JetBrainsMono_500Medium',
};

export const radius = { tile: 8, control: 10, card: 14, stage: 16 };

export const dur = { press: 140, tone: 260, move: 420, enter: 360 };
