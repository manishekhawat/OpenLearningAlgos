/**
 * Direction (unslop):
 *  Product   how large systems are built, taught by diagrams of requests moving between machines
 *  Character calm, precise, operational
 *  World     a network schematic: machines on a fine grid, wired together
 *  Moment    request and response packets travelling the wires between those machines
 *  Signature the travelling packet, used only for traffic
 */

export const ink = {
  bg: '#f7f8f8',
  card: '#ffffff',
  raised: '#eef0f1',
  hairline: 'rgba(17,24,28,0.08)',
  hairlineStrong: 'rgba(17,24,28,0.14)',
  text: '#11181c',
  secondary: '#4b5560',
  muted: '#6b7580',
  accent: '#0f766e',
  accentSoft: '#e0f2ef',
  paper: '#f2f4f5',
  paperDot: '#dfe4e7',
  positive: '#16a34a',
};

export type Tone = 'idle' | 'active' | 'compare' | 'swap' | 'found' | 'done' | 'visited' | 'muted';

export const tones: Record<Tone, { bg: string; edge: string; text: string }> = {
  idle: { bg: '#ffffff', edge: '#c9d0d5', text: '#11181c' },
  active: { bg: '#def3ef', edge: '#0f766e', text: '#115e59' },
  compare: { bg: '#fcf0da', edge: '#c98512', text: '#7a4d05' },
  swap: { bg: '#fde6e0', edge: '#d4573f', text: '#8f2c1a' },
  found: { bg: '#1f9d55', edge: '#157a41', text: '#ffffff' },
  done: { bg: '#e2f3e9', edge: '#4caf78', text: '#1d6b40' },
  visited: { bg: '#e8ebfa', edge: '#5361d6', text: '#2f3a9e' },
  muted: { bg: '#eff1f2', edge: '#dde2e5', text: '#a2abb3' },
};

export const toneLegend: Partial<Record<Tone, string>> = {
  active: 'Working',
  compare: 'Waiting or deciding',
  swap: 'Failing or blocked',
  found: 'Result',
  done: 'Healthy or finished',
  visited: 'Involved',
  muted: 'Idle or removed',
};

export type PtrColor = 'a' | 'b' | 'c' | 'd';
export const pointerColors: Record<PtrColor, string> = {
  a: '#0f766e',
  b: '#d4573f',
  c: '#b97a0f',
  d: '#5361d6',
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
  regular: 'Geist_400Regular',
  medium: 'Geist_500Medium',
  semibold: 'Geist_600SemiBold',
  mono: 'GeistMono_400Regular',
  monoMedium: 'GeistMono_500Medium',
};

export const radius = { tile: 8, control: 10, card: 14, stage: 16 };

export const dur = { press: 140, tone: 260, move: 420, enter: 360 };
