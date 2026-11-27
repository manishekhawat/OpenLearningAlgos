import { Animated, Text, View } from 'react-native';

import { font, ink, tones } from '../../theme';
import { DEPTH, PointerTag, PTR_ROW, stackPointers, Tile } from '../atoms';
import { usePresence, useTo, useTone } from '../motion';
import type { ArrayPanel } from '../types';

const GAP = 6;
const BAR_H = 120;

function Bar({ x, w, h, tone, label, leaving }: { x: number; w: number; h: number; tone?: ArrayPanel['items'][number]['tone']; label: string | number; leaving: boolean }) {
  const ax = useTo(x);
  const ah = useTo(h);
  const c = useTone(tone);
  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: w,
        height: BAR_H + 22,
        opacity: leaving ? 0 : 1,
        transform: [{ translateX: ax }],
        alignItems: 'center',
      }}
    >
      <View style={{ height: BAR_H, width: w, justifyContent: 'flex-end' }}>
        <Animated.View
          style={{ height: ah, width: w, borderRadius: 4, backgroundColor: c.bg, borderWidth: 1, borderColor: c.edge }}
        />
      </View>
      <Animated.Text style={{ marginTop: 4, fontFamily: font.monoMedium, fontSize: 12, color: c.text }}>{label}</Animated.Text>
    </Animated.View>
  );
}

function Bracket({ x, w, y }: { x: number; w: number; y: number }) {
  const ax = useTo(x);
  const aw = useTo(w);
  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: 0,
        top: y,
        height: 8,
        width: aw,
        transform: [{ translateX: ax }],
        borderLeftWidth: 1.5,
        borderRightWidth: 1.5,
        borderBottomWidth: 1.5,
        borderColor: tones.active.edge,
        borderBottomLeftRadius: 4,
        borderBottomRightRadius: 4,
      }}
    />
  );
}

export function ArrayView({ p, width }: { p: ArrayPanel; width: number }) {
  const n = p.items.length;
  const offset = p.offset ?? 0;
  const slots = Math.max(1, p.slots ?? n + offset);
  const size = Math.max(20, Math.min(46, Math.floor((width - GAP * (slots - 1)) / slots)));
  const total = slots * size + (slots - 1) * GAP;
  const left = Math.max(0, (width - total) / 2);
  const xAt = (i: number) => left + (i + offset) * (size + GAP);
  const entries = usePresence(p.items);

  const ptrs = (p.ptrs ?? []).filter((q) => q.at >= 0 && q.at < slots - offset);
  const { rows, depth } = stackPointers(ptrs);

  const idxH = p.noIndex ? 0 : 16;
  const rowH = p.bars ? BAR_H + 22 : size + DEPTH;
  const bracketY = idxH + rowH + 4;
  const ptrY = idxH + rowH + (p.window ? 16 : 6);
  const height = ptrY + (ptrs.length ? depth * PTR_ROW : 0);
  const maxV = Math.max(1, ...p.items.map((it) => (typeof it.v === 'number' ? Math.abs(it.v) : 0)));

  return (
    <View style={{ width, height }}>
      {!p.noIndex &&
        p.items.map((_, i) => (
          <Text
            key={'i' + i}
            style={{
              position: 'absolute',
              left: xAt(i),
              top: 0,
              width: size,
              textAlign: 'center',
              fontFamily: font.mono,
              fontSize: 10,
              color: ink.muted,
            }}
          >
            {i}
          </Text>
        ))}
      <View style={{ position: 'absolute', left: 0, top: idxH, width, height: rowH }}>
        {entries.map(({ item, index, leaving }) =>
          p.bars ? (
            <Bar
              key={item.id}
              x={xAt(index)}
              w={size}
              h={Math.max(4, (Math.abs(Number(item.v)) / maxV) * BAR_H)}
              tone={item.tone}
              label={item.v}
              leaving={leaving}
            />
          ) : (
            <Tile key={item.id} x={xAt(index)} y={0} w={size} h={size} tone={item.tone} label={item.v} leaving={leaving} />
          ),
        )}
      </View>
      {p.window && p.window[1] >= p.window[0] && (
        <Bracket x={xAt(p.window[0])} w={(p.window[1] - p.window[0]) * (size + GAP) + size} y={bracketY} />
      )}
      {ptrs.map((q, k) => (
        <PointerTag key={q.label} x={xAt(q.at)} y={ptrY + rows[k] * PTR_ROW} w={size} label={q.label} color={q.color} />
      ))}
    </View>
  );
}
