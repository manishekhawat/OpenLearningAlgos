import { Animated, Text, View } from 'react-native';

import { font, ink } from '../../theme';
import { DEPTH, Tile } from '../atoms';
import { usePresence, useTo } from '../motion';
import type { StackPanel } from '../types';

const ROW = 30;
const GAP = 6;

export function StackView({ p, width }: { p: StackPanel; width: number }) {
  const tileW = Math.min(132, Math.floor(width * 0.42));
  const slots = Math.max(4, p.items.length + 1);
  const innerH = slots * (ROW + DEPTH + GAP) + GAP;
  const left = (width - tileW) / 2;
  const entries = usePresence(p.items);
  const yAt = (i: number) => innerH - (i + 1) * (ROW + DEPTH + GAP);
  const topY = useTo(p.items.length ? yAt(p.items.length - 1) : innerH - ROW);

  return (
    <View style={{ width, height: innerH + 4 }}>
      <View
        style={{
          position: 'absolute',
          left: left - 8,
          top: 0,
          width: tileW + 16,
          height: innerH + 4,
          borderLeftWidth: 1.5,
          borderRightWidth: 1.5,
          borderBottomWidth: 1.5,
          borderColor: ink.hairlineStrong,
          borderBottomLeftRadius: 10,
          borderBottomRightRadius: 10,
        }}
      />
      {entries.map(({ item, index, leaving }) => (
        <Tile key={item.id} x={left} y={yAt(index)} w={tileW} h={ROW} tone={item.tone} label={item.v} leaving={leaving} fontSize={14} />
      ))}
      {p.items.length === 0 ? (
        <Text style={{ position: 'absolute', left: 0, width, top: innerH / 2 - 10, textAlign: 'center', fontFamily: font.regular, fontSize: 13, color: ink.muted }}>
          {p.emptyText ?? 'Empty'}
        </Text>
      ) : (
        <Animated.Text
          style={{
            position: 'absolute',
            left: left + tileW + 16,
            top: 0,
            transform: [{ translateY: Animated.add(topY, ROW / 2 - 8) }],
            fontFamily: font.mono,
            fontSize: 11,
            color: ink.muted,
          }}
        >
          ← top
        </Animated.Text>
      )}
    </View>
  );
}
