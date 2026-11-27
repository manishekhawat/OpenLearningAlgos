import { Animated, Text, View } from 'react-native';

import { font, ink, tones, type Tone } from '../../theme';
import { DEPTH, Tile } from '../atoms';
import { usePresence, useTo, useTone } from '../motion';
import type { BucketsPanel, CodePanel, GridPanel, MeterPanel, SpansPanel } from '../types';

/* ---------------- Grid (DP tables, boards, mazes) ---------------- */

function GridCell({ w, h, v, tone, square }: { w: number; h: number; v: string | number; tone?: Tone; square?: boolean }) {
  const c = useTone(tone ?? 'idle');
  if (v === '#') {
    return <View style={{ width: w, height: h, borderRadius: 4, backgroundColor: '#3f3f46' }} />;
  }
  return (
    <Animated.View
      style={{
        width: w,
        height: h,
        borderRadius: square ? 6 : 4,
        backgroundColor: c.bg,
        borderWidth: 1,
        borderColor: tone && tone !== 'idle' ? c.edge : ink.hairline,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Animated.Text
        numberOfLines={1}
        style={{ fontFamily: font.monoMedium, fontSize: String(v).length > 3 ? 10 : 12, color: c.text, fontVariant: ['tabular-nums'] }}
      >
        {v}
      </Animated.Text>
    </Animated.View>
  );
}

export function GridView({ p, width }: { p: GridPanel; width: number }) {
  const cols = Math.max(...p.cells.map((r) => r.length), 1);
  const headW = p.rowHead ? 34 : 0;
  const gap = 3;
  const avail = width - headW - gap * (cols - 1);
  let w = Math.floor(avail / cols);
  let h: number;
  if (p.square) {
    w = Math.min(40, w);
    h = w;
  } else {
    w = Math.min(52, w);
    h = Math.min(32, Math.max(24, w));
  }
  const total = headW + cols * w + gap * (cols - 1);
  const ml = Math.max(0, (width - total) / 2);
  return (
    <View style={{ width, paddingLeft: ml }}>
      {p.colHead && (
        <View style={{ flexDirection: 'row', marginLeft: headW, gap, marginBottom: 4 }}>
          {p.colHead.map((c, i) => (
            <Text key={i} style={{ width: w, textAlign: 'center', fontFamily: font.mono, fontSize: 11, color: ink.muted }}>
              {c}
            </Text>
          ))}
        </View>
      )}
      {p.cells.map((row, r) => (
        <View key={r} style={{ flexDirection: 'row', alignItems: 'center', gap, marginBottom: gap }}>
          {p.rowHead && (
            <Text style={{ width: headW - gap, textAlign: 'right', paddingRight: 4, fontFamily: font.mono, fontSize: 11, color: ink.muted }} numberOfLines={1}>
              {p.rowHead[r]}
            </Text>
          )}
          {row.map((cell, c) =>
            cell ? <GridCell key={c} w={w} h={h} v={cell.v} tone={cell.tone} square={p.square} /> : <View key={c} style={{ width: w, height: h }} />,
          )}
        </View>
      ))}
    </View>
  );
}

/* ---------------- Buckets (hash tables) ---------------- */

function BucketRow({ b, width, chipW }: { b: BucketsPanel['buckets'][number]; width: number; chipW: number }) {
  const entries = usePresence(b.items);
  const keyW = 44;
  const rowH = 30 + DEPTH;
  const active = b.tone && b.tone !== 'idle';
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', height: rowH + 8 }}>
      <View
        style={{
          width: keyW - 8,
          height: 30,
          borderRadius: 6,
          marginRight: 8,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: active ? tones[b.tone!].bg : ink.raised,
          borderWidth: 1,
          borderColor: active ? tones[b.tone!].edge : ink.hairline,
        }}
      >
        <Text style={{ fontFamily: font.monoMedium, fontSize: 12, color: active ? tones[b.tone!].text : ink.secondary }}>{b.key}</Text>
      </View>
      <View style={{ width: width - keyW, height: rowH }}>
        {entries.length === 0 && <View style={{ position: 'absolute', top: 14, left: 0, width: 16, height: 1.5, backgroundColor: ink.hairlineStrong }} />}
        {entries.map(({ item, index, leaving }) => (
          <Tile key={item.id} x={index * (chipW + 8)} y={0} w={chipW} h={30} tone={item.tone} label={item.v} leaving={leaving} fontSize={12} />
        ))}
      </View>
    </View>
  );
}

export function BucketsView({ p, width }: { p: BucketsPanel; width: number }) {
  const longest = Math.max(1, ...p.buckets.flatMap((b) => b.items.map((i) => String(i.v).length)));
  const most = Math.max(1, ...p.buckets.map((b) => b.items.length));
  const chipW = Math.min(Math.max(34, longest * 8 + 14), Math.floor((width - 44) / most) - 8);
  return (
    <View style={{ width }}>
      {p.buckets.map((b) => (
        <BucketRow key={b.key} b={b} width={width} chipW={Math.max(28, chipW)} />
      ))}
    </View>
  );
}

/* ---------------- Meter (sizes, counts) ---------------- */

function MeterRow({ label, frac, display, tone, trackW }: { label: string; frac: number; display: string; tone?: Tone; trackW: number }) {
  const aw = useTo(Math.max(2, frac * trackW));
  const color = tones[tone ?? 'active'].edge;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', height: 28 }}>
      <Text style={{ width: 84, fontFamily: font.mono, fontSize: 12, color: ink.secondary }} numberOfLines={1}>
        {label}
      </Text>
      <View style={{ width: trackW, height: 10, borderRadius: 5, backgroundColor: ink.raised, overflow: 'hidden' }}>
        <Animated.View style={{ width: aw, height: 10, borderRadius: 5, backgroundColor: color }} />
      </View>
      <Text style={{ width: 64, textAlign: 'right', fontFamily: font.monoMedium, fontSize: 12, color: ink.text, fontVariant: ['tabular-nums'] }} numberOfLines={1}>
        {display}
      </Text>
    </View>
  );
}

export function MeterView({ p, width }: { p: MeterPanel; width: number }) {
  const max = p.max ?? Math.max(1, ...p.rows.map((r) => r.value));
  const trackW = width - 84 - 64;
  return (
    <View style={{ width }}>
      {p.rows.map((r) => (
        <MeterRow key={r.label} label={r.label} frac={Math.min(1, r.value / max)} display={r.display ?? String(r.value)} tone={r.tone} trackW={trackW} />
      ))}
    </View>
  );
}

/* ---------------- Spans (intervals on a timeline) ---------------- */

function SpanBar({ x, w, tone }: { x: number; w: number; tone?: Tone }) {
  const ax = useTo(x);
  const aw = useTo(w);
  const c = useTone(tone ?? 'idle');
  return (
    <Animated.View
      style={{ position: 'absolute', top: 4, left: 0, height: 20, width: aw, transform: [{ translateX: ax }], borderRadius: 5, backgroundColor: c.bg, borderWidth: 1, borderColor: c.edge }}
    />
  );
}

export function SpansView({ p, width }: { p: SpansPanel; width: number }) {
  const labelW = 36;
  const trackW = width - labelW - 8;
  const X = (t: number) => ((t - p.min) / (p.max - p.min)) * trackW;
  const ticks: number[] = [];
  for (let t = p.min; t <= p.max; t++) ticks.push(t);
  const every = Math.ceil(ticks.length / 8);
  return (
    <View style={{ width }}>
      {p.rows.map((r) => (
        <View key={r.label} style={{ flexDirection: 'row', height: 28 }}>
          <Text style={{ width: labelW, fontFamily: font.mono, fontSize: 12, color: ink.secondary, paddingTop: 6 }}>{r.label}</Text>
          <View style={{ width: trackW, height: 28 }}>
            <SpanBar x={X(r.s)} w={Math.max(6, X(r.e) - X(r.s))} tone={r.tone} />
          </View>
        </View>
      ))}
      <View style={{ flexDirection: 'row', marginLeft: labelW, width: trackW, height: 16, marginTop: 2 }}>
        {ticks
          .filter((_, i) => i % every === 0)
          .map((t) => (
            <Text key={t} style={{ position: 'absolute', left: X(t) - 10, width: 20, textAlign: 'center', fontFamily: font.mono, fontSize: 10, color: ink.muted }}>
              {t}
            </Text>
          ))}
      </View>
    </View>
  );
}

/* ---------------- Code with a moving line highlight ---------------- */

const LINE = 20;

export function CodeView({ p, width }: { p: CodePanel; width: number }) {
  const ay = useTo((p.at ?? -1) * LINE);
  const show = p.at !== undefined && p.at >= 0;
  return (
    <View style={{ width, paddingVertical: 8, borderRadius: 10, backgroundColor: '#ffffff', borderWidth: 1, borderColor: ink.hairline }}>
      {show && (
        <Animated.View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 8,
            height: LINE,
            transform: [{ translateY: ay }],
            backgroundColor: ink.accentSoft,
            borderLeftWidth: 2,
            borderLeftColor: ink.accent,
          }}
        />
      )}
      {p.lines.map((l, i) => (
        <Text key={i} style={{ height: LINE, lineHeight: LINE, paddingHorizontal: 12, fontFamily: font.mono, fontSize: 12, color: i === p.at ? ink.text : ink.secondary }} numberOfLines={1}>
          {l.replace(/^ +/, (m) => '\u00a0'.repeat(m.length))}
        </Text>
      ))}
    </View>
  );
}
