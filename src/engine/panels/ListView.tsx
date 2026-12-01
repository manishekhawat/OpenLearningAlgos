import { Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { font, ink } from '../../theme';
import { DEPTH, PointerTag, PTR_ROW, stackPointers, Tile } from '../atoms';
import { usePresence } from '../motion';
import type { ListPanel } from '../types';

export function ListView({ p, width }: { p: ListPanel; width: number }) {
  const lead = p.headNull ? 1 : 0;
  const trail = p.tail === 'null' || p.tail === undefined ? 1 : 0;
  const slots = lead + p.nodes.length + trail;
  let gap = 22;
  let w = Math.floor((width - gap * (slots - 1)) / slots);
  if (w < 30) {
    gap = 14;
    w = Math.floor((width - gap * (slots - 1)) / slots);
  }
  w = Math.max(24, Math.min(46, w));
  const total = slots * w + (slots - 1) * gap;
  const left = Math.max(0, (width - total) / 2);
  const xAt = (slot: number) => left + slot * (w + gap);
  const cy = w / 2;
  const cycle = typeof p.tail === 'object' ? p.tail.to : null;
  const entries = usePresence(p.nodes);

  const ptrs = (p.ptrs ?? []).filter((q) => q.at >= 0 && q.at < p.nodes.length);
  const { rows, depth } = stackPointers(ptrs);
  const loopH = cycle !== null ? 30 : 0;
  const ptrY = w + DEPTH + 6 + loopH;
  const height = ptrY + (ptrs.length ? depth * PTR_ROW : 0);

  const arrows: string[] = [];
  for (let g = 0; g < slots - 1; g++) {
    const dir = p.links?.[g] ?? 'r';
    if (dir === 'x') continue;
    const x1 = xAt(g) + w + 3;
    const x2 = xAt(g + 1) - 3;
    if (dir === 'r') arrows.push(`M${x1} ${cy} L${x2} ${cy} M${x2 - 5} ${cy - 4} L${x2} ${cy} L${x2 - 5} ${cy + 4}`);
    else arrows.push(`M${x2} ${cy} L${x1} ${cy} M${x1 + 5} ${cy - 4} L${x1} ${cy} L${x1 + 5} ${cy + 4}`);
  }
  let loop: string | null = null;
  if (cycle !== null && p.nodes.length) {
    const from = xAt(lead + p.nodes.length - 1) + w / 2;
    const to = xAt(lead + cycle) + w / 2;
    const yb = w + DEPTH + 2;
    const yl = yb + 22;
    loop = `M${from} ${yb} C${from} ${yl} ${from} ${yl} ${from - 12} ${yl} L${to + 12} ${yl} C${to} ${yl} ${to} ${yl} ${to} ${yb + 2} M${to - 4} ${yb + 7} L${to} ${yb + 2} L${to + 4} ${yb + 7}`;
  }

  const nullBox = (slot: number) => (
    <View
      key={'null' + slot}
      style={{
        position: 'absolute',
        left: xAt(slot),
        top: 0,
        width: w,
        height: w,
        borderRadius: 8,
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: ink.hairlineStrong,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ fontFamily: font.mono, fontSize: 11, color: ink.muted }}>null</Text>
    </View>
  );

  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height} style={{ position: 'absolute', left: 0, top: 0 }}>
        {arrows.map((d, i) => (
          <Path key={i} d={d} stroke={ink.secondary} strokeWidth={1.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        ))}
        {loop && <Path d={loop} stroke="#d4573f" strokeWidth={1.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
      </Svg>
      {lead === 1 && nullBox(0)}
      {trail === 1 && nullBox(lead + p.nodes.length)}
      {entries.map(({ item, index, leaving }) => (
        <Tile key={item.id} x={xAt(lead + index)} y={0} w={w} h={w} tone={item.tone} label={item.v} leaving={leaving} />
      ))}
      {ptrs.map((q, k) => (
        <PointerTag key={q.label} x={xAt(lead + q.at)} y={ptrY + rows[k] * PTR_ROW} w={w} label={q.label} color={q.color} />
      ))}
    </View>
  );
}
