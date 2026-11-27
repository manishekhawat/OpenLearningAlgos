import { Animated, Text, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';

import { font, ink, pointerColors, tones } from '../../theme';
import { DEPTH, Tile } from '../atoms';
import { usePresence, useTo } from '../motion';
import type { TreeNode, TreePanel } from '../types';

const LEVEL = 58;
const ALine = Animated.createAnimatedComponent(Line);

function layout(p: TreePanel, width: number) {
  const map = new Map(p.nodes.map((n) => [n.id, n]));
  const pos = new Map<string, { x: number; d: number }>();
  const parent = new Map<string, string>();
  if (!p.root || !map.has(p.root)) return { pos, parent, count: 0, depth: 0 };
  let maxD = 0;

  if (p.binary !== false) {
    let rank = 0;
    const visit = (id: string, d: number) => {
      const n = map.get(id);
      if (!n) return;
      maxD = Math.max(maxD, d);
      const [l, r] = n.kids ?? [];
      if (l) {
        parent.set(l, id);
        visit(l, d + 1);
      }
      pos.set(id, { x: rank++, d });
      if (r) {
        parent.set(r, id);
        visit(r, d + 1);
      }
    };
    visit(p.root, 0);
    const pad = 22;
    const step = (width - pad * 2) / Math.max(1, rank);
    pos.forEach((v) => (v.x = pad + (v.x + 0.5) * step));
    return { pos, parent, count: rank, depth: maxD };
  }

  let leaf = 0;
  const visit = (id: string, d: number): number => {
    const n = map.get(id) as TreeNode;
    maxD = Math.max(maxD, d);
    const kids = (n.kids ?? []).filter((k): k is string => !!k && map.has(k));
    let x: number;
    if (!kids.length) x = leaf++;
    else {
      const xs = kids.map((k) => {
        parent.set(k, id);
        return visit(k, d + 1);
      });
      x = (xs[0] + xs[xs.length - 1]) / 2;
    }
    pos.set(id, { x, d });
    return x;
  };
  visit(p.root, 0);
  const pad = 20;
  const step = (width - pad * 2) / Math.max(1, leaf);
  pos.forEach((v) => (v.x = pad + (v.x + 0.5) * step));
  return { pos, parent, count: leaf, depth: maxD };
}

function Edge({ x1, y1, x2, y2, color, w }: { x1: number; y1: number; x2: number; y2: number; color: string; w: number }) {
  const a1 = useTo(x1);
  const b1 = useTo(y1);
  const a2 = useTo(x2);
  const b2 = useTo(y2);
  return <ALine x1={a1} y1={b1} x2={a2} y2={b2} stroke={color} strokeWidth={w} strokeLinecap="round" />;
}

function Tag({ x, y, text, color }: { x: number; y: number; text: string; color?: string }) {
  const ax = useTo(x);
  const ay = useTo(y);
  return (
    <Animated.View style={{ position: 'absolute', left: 0, top: 0, transform: [{ translateX: ax }, { translateY: ay }] }}>
      {color ? (
        <View style={{ backgroundColor: color, borderRadius: 4, paddingHorizontal: 4, height: 16, justifyContent: 'center' }}>
          <Text style={{ color: '#fff', fontFamily: font.monoMedium, fontSize: 11 }}>{text}</Text>
        </View>
      ) : (
        <Text style={{ fontFamily: font.mono, fontSize: 10, color: ink.muted }}>{text}</Text>
      )}
    </Animated.View>
  );
}

export function TreeView({ p, width }: { p: TreePanel; width: number }) {
  const { pos, parent, count, depth } = layout(p, width);
  const size = Math.max(24, Math.min(36, Math.floor((width - 40) / Math.max(1, count)) - 6));
  const visible = p.nodes.filter((n) => pos.has(n.id));
  const entries = usePresence(visible);
  const hasTags = p.nodes.some((n) => n.tag);
  const height = Math.max(size + DEPTH, depth * LEVEL + size + DEPTH) + 18 + (hasTags ? 14 : 0);
  const cx = (id: string) => pos.get(id)!.x;
  const cy = (id: string) => 18 + pos.get(id)!.d * LEVEL + size / 2;

  if (!p.root) {
    return (
      <View style={{ width, height: 60, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: font.regular, fontSize: 13, color: ink.muted }}>Empty tree</Text>
      </View>
    );
  }

  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height} style={{ position: 'absolute', left: 0, top: 0 }}>
        {visible
          .filter((n) => parent.has(n.id))
          .map((n) => {
            const t = p.edgeTones?.[n.id];
            return (
              <Edge
                key={n.id}
                x1={cx(parent.get(n.id)!)}
                y1={cy(parent.get(n.id)!)}
                x2={cx(n.id)}
                y2={cy(n.id)}
                color={t ? tones[t].edge : '#c9c9cf'}
                w={t ? 2.5 : 1.5}
              />
            );
          })}
      </Svg>
      {entries.map(({ item, leaving }) => {
        const has = pos.has(item.id);
        return (
          <Tile
            key={item.id}
            x={has ? cx(item.id) - size / 2 : 0}
            y={has ? cy(item.id) - size / 2 : 0}
            w={size}
            h={size}
            round
            tone={item.tone}
            label={item.v}
            leaving={leaving || !has}
          />
        );
      })}
      {visible
        .filter((n) => n.tag)
        .map((n) => (
          <Tag key={'t' + n.id} x={cx(n.id) - 14} y={cy(n.id) + size / 2 + DEPTH + 1} text={n.tag!} />
        ))}
      {(p.ptrs ?? [])
        .filter((q) => pos.has(q.id))
        .map((q) => (
          <Tag key={'p' + q.label} x={cx(q.id) + size / 2 - 2} y={cy(q.id) - size / 2 - 14} text={q.label} color={pointerColors[q.color ?? 'a']} />
        ))}
    </View>
  );
}
