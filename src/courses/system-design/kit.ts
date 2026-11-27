import { flow } from '../../engine/build';
import type { FlowLink, FlowNode, FlowPanel, IconName, Packet } from '../../engine/types';
import type { PacketKind, Tone } from '../../theme';

export const node = (id: string, label: string, icon: IconName | undefined, x: number, y: number, extra: Partial<FlowNode> = {}): FlowNode => ({
  id,
  label,
  icon,
  x,
  y,
  ...extra,
});
export const link = (a: string, b: string, extra: Partial<FlowLink> = {}): FlowLink => ({ a, b, ...extra });
export const pk = (a: string, b: string, label?: string, kind: PacketKind = 'req'): Packet => ({ a, b, label, kind });
export const res = (a: string, b: string, label?: string) => pk(a, b, label, 'res');
export const err = (a: string, b: string, label?: string) => pk(a, b, label, 'err');
export const evt = (a: string, b: string, label?: string) => pk(a, b, label, 'evt');

export type View = {
  tone?: Record<string, Tone>;
  sub?: Record<string, string>;
  label?: Record<string, string>;
  links?: Record<string, Tone>;
  packets?: Packet[];
  hide?: string[];
  /** Extra nodes and links that only exist in this view. */
  add?: FlowNode[];
  addLinks?: FlowLink[];
  /** Override positions. */
  move?: Record<string, [number, number]>;
  title?: string;
};

const lk = (a: string, b: string) => [a, b].sort().join('|');

/**
 * A fixed architecture drawn once. Each step says only what changes:
 * tones, small status lines, highlighted wires and packets in flight.
 */
export function scene(nodes: FlowNode[], links: FlowLink[], aspect = 0.62) {
  return (v: View = {}): FlowPanel => {
    const hidden = new Set(v.hide ?? []);
    const ns = [...nodes, ...(v.add ?? [])]
      .filter((n) => !hidden.has(n.id))
      .map((n) => ({
        ...n,
        tone: v.tone?.[n.id] ?? n.tone,
        sub: v.sub?.[n.id] ?? n.sub,
        label: v.label?.[n.id] ?? n.label,
        ...(v.move?.[n.id] ? { x: v.move[n.id][0], y: v.move[n.id][1] } : {}),
      }));
    const tonesByKey = Object.fromEntries(Object.entries(v.links ?? {}).map(([k, t]) => [lk(...(k.split('-') as [string, string])), t]));
    const ls = [...links, ...(v.addLinks ?? [])]
      .filter((l) => !hidden.has(l.a) && !hidden.has(l.b))
      .map((l) => ({ ...l, tone: tonesByKey[lk(l.a, l.b)] ?? l.tone }));
    return flow(ns, ls, v.packets ?? [], { aspect, title: v.title });
  };
}

/** Marks every link touched by the packets as active. */
export const trail = (packets: Packet[], tone: Tone = 'active') =>
  Object.fromEntries(packets.map((p) => [`${p.a}-${p.b}`, tone]));

export const fmt = (n: number) => {
  if (n >= 1e12) return `${+(n / 1e12).toFixed(1)}T`;
  if (n >= 1e9) return `${+(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `${+(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `${+(n / 1e3).toFixed(1)}k`;
  return String(Math.round(n));
};
