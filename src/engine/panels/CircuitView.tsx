import { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Polygon, Rect, Text as SvgText } from 'react-native-svg';

import { font, ink, tones, type Tone } from '../../theme';
import { useSettings } from '../../state/progress';
import { isReduced } from '../motion';
import type { CircuitPanel, Part, Pt, TwoPart } from '../types';

const APath = Animated.createAnimatedComponent(Path);
const WIRE = '#78716c';
const COPPER = '#c2691f';
const SPARK = '#fde68a';

function useClock() {
  const p = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (isReduced()) return;
    const a = Animated.loop(Animated.timing(p, { toValue: 1, duration: 900, easing: Easing.linear, useNativeDriver: false }), { iterations: -1 });
    a.start();
    return () => a.stop();
  }, [p]);
  return p;
}

const tc = (t?: Tone) => (t && t !== 'idle' ? tones[t] : null);

/** Draws a two-terminal part along the x axis from 0 to L, centred on y = 0. */
function Body({ p, L, u }: { p: TwoPart; L: number; u: number }) {
  const t = tc(p.tone);
  const stroke = t ? t.edge : ink.text;
  const fill = t ? t.bg : ink.card;
  const sw = 1.8;
  const lead = (x1: number, x2: number) => <Line x1={x1} y1={0} x2={x2} y2={0} stroke={stroke} strokeWidth={sw} />;
  const m = L / 2;
  const glow = p.glow ?? 0;
  switch (p.kind) {
    case 'resistor':
    case 'pot':
    case 'ldr':
    case 'thermistor':
    case 'reed': {
      const w = Math.min(L * 0.56, u * 1.1);
      const h = u * 0.3;
      return (
        <G>
          {lead(0, m - w / 2)}
          {lead(m + w / 2, L)}
          {p.kind === 'reed' ? (
            <G>
              <Rect x={m - w / 2} y={-h * 0.8} width={w} height={h * 1.6} rx={h * 0.8} fill={fill} stroke={stroke} strokeWidth={1.2} strokeDasharray="3 3" />
              <Line x1={m - w / 2} y1={0} x2={m - 2} y2={p.on ? 0 : -h * 0.5} stroke={stroke} strokeWidth={sw} />
              <Line x1={m + 2} y1={0} x2={m + w / 2} y2={0} stroke={stroke} strokeWidth={sw} />
            </G>
          ) : (
            <Rect x={m - w / 2} y={-h / 2} width={w} height={h} rx={2} fill={fill} stroke={stroke} strokeWidth={sw} />
          )}
          {p.kind === 'pot' && <Path d={`M${m - w * 0.45} ${h * 1.3} L${m + w * 0.45} ${-h * 1.3} M${m + w * 0.45 - 6} ${-h * 1.3} L${m + w * 0.45} ${-h * 1.3} L${m + w * 0.45} ${-h * 1.3 + 6}`} stroke={stroke} strokeWidth={1.4} fill="none" />}
          {p.kind === 'thermistor' && <Path d={`M${m - w * 0.5} ${h * 1.2} L${m + w * 0.35} ${-h * 1.2} L${m + w * 0.55} ${-h * 1.2}`} stroke={stroke} strokeWidth={1.4} fill="none" />}
          {p.kind === 'ldr' && (
            <Path d={`M${m - w * 0.4} ${-h * 2.2} L${m - w * 0.15} ${-h * 0.9} M${m - w * 0.15 - 5} ${-h * 1.2} L${m - w * 0.15} ${-h * 0.9} L${m - w * 0.18} ${-h * 1.5} M${m} ${-h * 2.2} L${m + w * 0.25} ${-h * 0.9} M${m + w * 0.25 - 5} ${-h * 1.2} L${m + w * 0.25} ${-h * 0.9} L${m + w * 0.22} ${-h * 1.5}`} stroke={stroke} strokeWidth={1.2} fill="none" />
          )}
        </G>
      );
    }
    case 'battery': {
      const g = u * 0.12;
      return (
        <G>
          {lead(0, m - g)}
          {lead(m + g, L)}
          <Line x1={m - g} y1={-u * 0.18} x2={m - g} y2={u * 0.18} stroke={stroke} strokeWidth={3.5} />
          <Line x1={m + g} y1={-u * 0.38} x2={m + g} y2={u * 0.38} stroke={stroke} strokeWidth={sw} />
        </G>
      );
    }
    case 'cap': {
      const g = u * 0.1;
      const f = p.fill ?? 0;
      return (
        <G>
          {lead(0, m - g)}
          {lead(m + g, L)}
          {f > 0 && <Rect x={m - g} y={-u * 0.34} width={g * 2} height={u * 0.68} fill={COPPER} opacity={0.15 + f * 0.6} />}
          <Line x1={m - g} y1={-u * 0.36} x2={m - g} y2={u * 0.36} stroke={stroke} strokeWidth={2.4} />
          <Line x1={m + g} y1={-u * 0.36} x2={m + g} y2={u * 0.36} stroke={stroke} strokeWidth={2.4} />
        </G>
      );
    }
    case 'diode':
    case 'zener':
    case 'led': {
      const s = u * 0.3;
      const color = p.color ?? '#ef4444';
      const lit = p.kind === 'led' && glow > 0;
      return (
        <G>
          {lit && <Circle cx={m} cy={0} r={u * 0.75} fill={color} opacity={0.12 + glow * 0.25} />}
          {lit && <Circle cx={m} cy={0} r={u * 0.45} fill={color} opacity={0.2 + glow * 0.35} />}
          {lead(0, m - s * 0.8)}
          {lead(m + s * 0.8, L)}
          <Polygon points={`${m - s * 0.8},${-s} ${m - s * 0.8},${s} ${m + s * 0.8},0`} fill={lit ? color : p.kind === 'led' ? '#fff' : fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
          {p.kind === 'zener' ? (
            <Path d={`M${m + s * 0.8 - 4} ${-s - 3} L${m + s * 0.8} ${-s} L${m + s * 0.8} ${s} L${m + s * 0.8 + 4} ${s + 3}`} stroke={stroke} strokeWidth={sw} fill="none" />
          ) : (
            <Line x1={m + s * 0.8} y1={-s} x2={m + s * 0.8} y2={s} stroke={stroke} strokeWidth={sw} />
          )}
          {p.kind === 'led' && (
            <Path d={`M${m} ${-s - 2} L${m + s} ${-s * 2} M${m + s - 5} ${-s * 2 + 1} L${m + s} ${-s * 2} L${m + s - 1} ${-s * 2 + 5} M${m + s * 0.6} ${-s + 2} L${m + s * 1.6} ${-s * 1.7} M${m + s * 1.6 - 5} ${-s * 1.7 + 1} L${m + s * 1.6} ${-s * 1.7} L${m + s * 1.6 - 1} ${-s * 1.7 + 5}`} stroke={lit ? color : stroke} strokeWidth={1.2} fill="none" />
          )}
        </G>
      );
    }
    case 'lamp': {
      const r = u * 0.3;
      return (
        <G>
          {glow > 0 && <Circle cx={m} cy={0} r={u * 0.8} fill="#facc15" opacity={0.15 + glow * 0.3} />}
          {lead(0, m - r)}
          {lead(m + r, L)}
          <Circle cx={m} cy={0} r={r} fill={glow > 0 ? '#fef08a' : fill} stroke={stroke} strokeWidth={sw} />
          <Path d={`M${m - r * 0.7} ${-r * 0.7} L${m + r * 0.7} ${r * 0.7} M${m - r * 0.7} ${r * 0.7} L${m + r * 0.7} ${-r * 0.7}`} stroke={stroke} strokeWidth={1.4} />
        </G>
      );
    }
    case 'switch':
    case 'button': {
      const x1 = m - u * 0.4;
      const x2 = m + u * 0.4;
      return (
        <G>
          {lead(0, x1)}
          {lead(x2, L)}
          <Circle cx={x1} cy={0} r={3} fill={stroke} />
          <Circle cx={x2} cy={0} r={3} fill={stroke} />
          {p.kind === 'switch' ? (
            <Line x1={x1} y1={0} x2={p.on ? x2 : x2 - 4} y2={p.on ? 0 : -u * 0.4} stroke={stroke} strokeWidth={2.2} strokeLinecap="round" />
          ) : (
            <G>
              <Line x1={x1 - 2} y1={p.on ? -3 : -u * 0.25} x2={x2 + 2} y2={p.on ? -3 : -u * 0.25} stroke={stroke} strokeWidth={2.4} strokeLinecap="round" />
              <Line x1={m} y1={p.on ? -3 : -u * 0.25} x2={m} y2={p.on ? -u * 0.3 : -u * 0.5} stroke={stroke} strokeWidth={2} />
            </G>
          )}
        </G>
      );
    }
    case 'meter':
    case 'ac':
    case 'buzzer': {
      const r = u * 0.34;
      return (
        <G>
          {lead(0, m - r)}
          {lead(m + r, L)}
          <Circle cx={m} cy={0} r={r} fill={fill} stroke={stroke} strokeWidth={sw} />
          {p.kind === 'ac' && <Path d={`M${m - r * 0.6} 0 C${m - r * 0.3} ${-r * 0.8} ${m - r * 0.1} ${-r * 0.8} ${m} 0 C${m + r * 0.1} ${r * 0.8} ${m + r * 0.3} ${r * 0.8} ${m + r * 0.6} 0`} stroke={stroke} strokeWidth={1.4} fill="none" />}
          {p.kind === 'buzzer' && <Path d={`M${m - r * 0.4} ${-r * 0.3} L${m - r * 0.1} ${-r * 0.3} L${m + r * 0.3} ${-r * 0.6} L${m + r * 0.3} ${r * 0.6} L${m - r * 0.1} ${r * 0.3} L${m - r * 0.4} ${r * 0.3} Z`} stroke={stroke} strokeWidth={1.2} fill={p.on ? COPPER : 'none'} />}
        </G>
      );
    }
  }
}

function MeterLetter({ p, u, mid }: { p: TwoPart; u: number; mid: Pt }) {
  if (p.kind !== 'meter') return null;
  const t = tc(p.tone);
  return (
    <SvgText x={mid[0]} y={mid[1] + u * 0.12} fontSize={u * 0.32} fontFamily={font.monoMedium} fill={t ? t.text : ink.text} textAnchor="middle">
      {p.mode ?? 'V'}
    </SvgText>
  );
}

function Label({ x, y, text, u, tone, anchor = 'middle', strong = false }: { x: number; y: number; text: string; u: number; tone?: Tone; anchor?: 'start' | 'middle' | 'end'; strong?: boolean }) {
  const t = tc(tone);
  return (
    <SvgText x={x} y={y} fontSize={Math.max(10, u * 0.26)} fontFamily={strong ? font.monoMedium : font.mono} fill={t ? (tone === 'found' ? t.edge : t.text) : ink.secondary} textAnchor={anchor}>
      {text}
    </SvgText>
  );
}

function Transistor({ p, u, X, Y }: { p: Extract<Part, { kind: 'npn' | 'pnp' }>; u: number; X: (x: number) => number; Y: (y: number) => number }) {
  const cx = X(p.at[0]);
  const cy = Y(p.at[1]);
  const t = tc(p.tone);
  const stroke = t ? t.edge : ink.text;
  const r = u * 0.55;
  const bx = cx - u * 0.18;
  const ex = cx + u * 0.35;
  const npn = p.kind === 'npn';
  // emitter arrow sits on the diagonal from base bar to emitter corner
  const ax1 = bx;
  const ay1 = cy + u * 0.12;
  const ax2 = ex;
  const ay2 = cy + u * 0.45;
  const k = npn ? 0.85 : 0.3;
  const hx = ax1 + (ax2 - ax1) * k;
  const hy = ay1 + (ay2 - ay1) * k;
  const dx = (ax2 - ax1) / Math.hypot(ax2 - ax1, ay2 - ay1);
  const dy = (ay2 - ay1) / Math.hypot(ax2 - ax1, ay2 - ay1);
  const dir = npn ? 1 : -1;
  const tip = [hx + dx * 4 * dir, hy + dy * 4 * dir];
  return (
    <G>
      <Circle cx={cx} cy={cy} r={r} fill={t ? t.bg : ink.card} stroke={stroke} strokeWidth={1.6} />
      <Line x1={cx - u} y1={cy} x2={bx} y2={cy} stroke={stroke} strokeWidth={1.8} />
      <Line x1={bx} y1={cy - u * 0.3} x2={bx} y2={cy + u * 0.3} stroke={stroke} strokeWidth={2.6} />
      <Path d={`M${bx} ${cy - u * 0.12} L${ex} ${cy - u * 0.45} L${ex} ${cy - u}`} stroke={stroke} strokeWidth={1.8} fill="none" />
      <Path d={`M${ax1} ${ay1} L${ax2} ${ay2} L${ex} ${cy + u}`} stroke={stroke} strokeWidth={1.8} fill="none" />
      <Polygon points={`${tip[0]},${tip[1]} ${tip[0] - dx * 7 * dir - dy * 4},${tip[1] - dy * 7 * dir + dx * 4} ${tip[0] - dx * 7 * dir + dy * 4},${tip[1] - dy * 7 * dir - dx * 4}`} fill={stroke} />
      {p.label && <Label x={cx - u * 0.75} y={cy - u * 0.55} text={p.label} u={u} anchor="middle" />}
    </G>
  );
}

export { tPins } from '../pins';

const SEG: Record<string, [number, number, number, number]> = {
  a: [0.1, 0, 0.9, 0],
  b: [1, 0.08, 1, 0.92],
  c: [1, 1.08, 1, 1.92],
  d: [0.1, 2, 0.9, 2],
  e: [0, 1.08, 0, 1.92],
  f: [0, 0.08, 0, 0.92],
  g: [0.1, 1, 0.9, 1],
};

export function CircuitView({ p, width, tappable, onTap }: { p: CircuitPanel; width: number; tappable?: string[]; onTap?: (id: string) => void }) {
  const settings = useSettings();
  const PADU = 1.3;
  const u = width / (p.cols + PADU * 2 - 2);
  const height = u * p.rows;
  const X = (x: number) => (x + PADU - 1) * u;
  const Y = (y: number) => y * u;
  const S = (v: number) => v * u;
  const clock = useClock();
  const twos = p.parts.filter((q): q is TwoPart => 'a' in q);

  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height}>
        {p.wires.map((w, i) => {
          const d = w.pts.map((pt, k) => `${k ? 'L' : 'M'}${X(pt[0])} ${Y(pt[1])}`).join(' ');
          const live = (w.flow ?? 0) > 0;
          const t = tc(w.tone);
          return <Path key={'w' + i} d={d} stroke={t ? t.edge : live ? COPPER : WIRE} strokeWidth={live ? 2.6 : 1.8} fill="none" strokeLinejoin="round" strokeLinecap="round" />;
        })}
        {p.wires.map((w, i) => {
          if (!w.flow || w.flow <= 0 || !settings.showCurrent) return null;
          const d = w.pts.map((pt, k) => `${k ? 'L' : 'M'}${X(pt[0])} ${Y(pt[1])}`).join(' ');
          const k = Math.max(1, Math.min(4, Math.round(w.flow)));
          return (
            <APath
              key={'f' + i}
              d={d}
              stroke={SPARK}
              strokeWidth={2.4}
              fill="none"
              strokeLinecap="round"
              strokeDasharray="1 11"
              strokeDashoffset={clock.interpolate({ inputRange: [0, 1], outputRange: [0, -12 * k] })}
            />
          );
        })}
        {twos.map((q) => {
          const ax = X(q.a[0]);
          const ay = Y(q.a[1]);
          const bx = X(q.b[0]);
          const by = Y(q.b[1]);
          const L = Math.hypot(bx - ax, by - ay);
          const ang = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
          return (
            <G key={q.id} transform={`translate(${ax} ${ay}) rotate(${ang})`}>
              <Body p={q} L={L} u={u} />
            </G>
          );
        })}
        {twos.map((q) => {
          const mx = (X(q.a[0]) + X(q.b[0])) / 2;
          const my = (Y(q.a[1]) + Y(q.b[1])) / 2;
          const vertical = Math.abs(q.a[0] - q.b[0]) < 0.01;
          const side = q.side ?? 1;
          const out: React.ReactNode[] = [<MeterLetter key="m" p={q} u={u} mid={[mx, my]} />];
          const text = [q.label, q.reading].filter(Boolean).join(' ');
          if (text) {
            const off = q.kind === 'led' || q.kind === 'lamp' ? u * 0.85 : u * 0.6;
            out.push(
              vertical ? (
                <Label key="l" x={mx + side * off} y={my + u * 0.09} text={text} u={u} tone={q.tone} anchor={side > 0 ? 'start' : 'end'} strong={!!q.reading} />
              ) : (
                <Label key="l" x={mx} y={my - side * off + (side > 0 ? 0 : u * 0.18)} text={text} u={u} tone={q.tone} strong={!!q.reading} />
              ),
            );
          }
          if (q.kind === 'battery') {
            const ax = X(q.a[0]);
            const ay = Y(q.a[1]);
            const ang = Math.atan2(Y(q.b[1]) - ay, X(q.b[0]) - ax);
            const L = Math.hypot(X(q.b[0]) - ax, Y(q.b[1]) - ay);
            const px = ax + Math.cos(ang) * (L / 2 + u * 0.32) - Math.sin(ang) * u * 0.42;
            const py = ay + Math.sin(ang) * (L / 2 + u * 0.32) + Math.cos(ang) * u * 0.42;
            out.push(<Label key="plus" x={px} y={py + 4} text="+" u={u} anchor="middle" />);
          }
          return <G key={'lbl' + q.id}>{out}</G>;
        })}
        {p.parts.map((q) => {
          switch (q.kind) {
            case 'npn':
            case 'pnp':
              return <Transistor key={q.id} p={q} u={u} X={X} Y={Y} />;
            case 'ground': {
              const x = X(q.at[0]);
              const y = Y(q.at[1]);
              return (
                <G key={q.id}>
                  <Line x1={x - u * 0.3} y1={y} x2={x + u * 0.3} y2={y} stroke={ink.text} strokeWidth={1.8} />
                  <Line x1={x - u * 0.19} y1={y + 5} x2={x + u * 0.19} y2={y + 5} stroke={ink.text} strokeWidth={1.8} />
                  <Line x1={x - u * 0.08} y1={y + 10} x2={x + u * 0.08} y2={y + 10} stroke={ink.text} strokeWidth={1.8} />
                </G>
              );
            }
            case 'node': {
              const t = tc(q.tone);
              return (
                <G key={q.id}>
                  <Circle cx={X(q.at[0])} cy={Y(q.at[1])} r={3.5} fill={t ? t.edge : ink.text} />
                  {q.label && <Label x={X(q.at[0]) + 8} y={Y(q.at[1]) - 7} text={q.label} u={u} tone={q.tone ?? 'compare'} anchor="start" strong />}
                </G>
              );
            }
            case 'text':
              return <Label key={q.id} x={X(q.at[0])} y={Y(q.at[1])} text={q.text} u={u} tone={q.tone} anchor="middle" strong />;
            case 'chip':
            case 'gate': {
              const isGate = q.kind === 'gate';
              const w = isGate ? 1.4 : q.w;
              const h = isGate ? 1.2 : q.h;
              const x = X(q.at[0] - w / 2);
              const y = Y(q.at[1] - h / 2);
              const t = tc(q.tone);
              const label = isGate ? q.gate : q.label;
              const outOn = isGate && q.out === 1;
              return (
                <G key={q.id}>
                  <Rect x={x} y={y} width={S(w)} height={Y(h)} rx={isGate ? u * 0.3 : 6} fill={t ? t.bg : ink.card} stroke={t ? t.edge : ink.text} strokeWidth={1.8} />
                  <SvgText x={x + S(w) * (!isGate && q.pins?.length && q.pins.every((pp) => pp.side === 'r') ? 0.3 : !isGate && q.pins?.length && q.pins.every((pp) => pp.side === 'l') ? 0.7 : 0.5)} y={y + Y(h) / 2 + u * 0.1} fontSize={u * 0.3} fontFamily={font.monoMedium} fill={t ? t.text : ink.text} textAnchor="middle">
                    {label}
                  </SvgText>
                  {isGate && q.out !== undefined && <Circle cx={x + S(w) + 6} cy={y + Y(h) / 2} r={5} fill={outOn ? '#f59e0b' : '#d6d3d1'} stroke={ink.text} strokeWidth={1} />}
                  {!isGate &&
                    (q.pins ?? []).map((pin, i) => {
                      const px = pin.side === 'l' ? x : pin.side === 'r' ? x + S(w) : x + S(pin.pos);
                      const py = pin.side === 't' ? y : pin.side === 'b' ? y + Y(h) : y + Y(pin.pos);
                      const anchor = pin.side === 'l' ? 'start' : pin.side === 'r' ? 'end' : 'middle';
                      const tx = pin.side === 'l' ? px + 5 : pin.side === 'r' ? px - 5 : px;
                      const ty = pin.side === 't' ? py + 13 : pin.side === 'b' ? py - 5 : py + 4;
                      return (
                        <SvgText key={i} x={tx} y={ty} fontSize={11} fontFamily={font.mono} fill={ink.muted} textAnchor={anchor}>
                          {pin.name}
                        </SvgText>
                      );
                    })}
                </G>
              );
            }
            case 'seg7': {
              const sx = X(q.at[0]);
              const sy = Y(q.at[1]);
              const s = u * 0.7;
              return (
                <G key={q.id}>
                  <Rect x={sx - s * 0.45} y={sy - s * 0.3} width={s * 1.9} height={s * 2.6} rx={6} fill="#1c1917" />
                  {Object.entries(SEG).map(([k, [x1, y1, x2, y2]]) => (
                    <Line key={k} x1={sx + x1 * s} y1={sy + y1 * s} x2={sx + x2 * s} y2={sy + y2 * s} stroke={q.segs.includes(k) ? '#f97316' : '#3f3a36'} strokeWidth={5} strokeLinecap="round" />
                  ))}
                </G>
              );
            }
            default:
              return null;
          }
        })}
      </Svg>
      {tappable &&
        twos
          .filter((q) => tappable.includes(q.id))
          .map((q) => {
            const x1 = Math.min(X(q.a[0]), X(q.b[0]));
            const x2 = Math.max(X(q.a[0]), X(q.b[0]));
            const y1 = Math.min(Y(q.a[1]), Y(q.b[1]));
            const y2 = Math.max(Y(q.a[1]), Y(q.b[1]));
            const w = Math.max(44, x2 - x1 + 8);
            const h = Math.max(44, y2 - y1 + 8);
            return (
              <Pressable
                key={'tap' + q.id}
                accessibilityRole="button"
                accessibilityLabel={`Change ${q.label ?? q.kind}`}
                onPress={() => onTap?.(q.id)}
                hitSlop={4}
                style={({ pressed }) => ({
                  position: 'absolute',
                  left: (x1 + x2) / 2 - w / 2,
                  top: (y1 + y2) / 2 - h / 2,
                  width: w,
                  height: h,
                  borderRadius: 10,
                  borderWidth: 1.5,
                  borderStyle: 'dashed',
                  borderColor: ink.accent,
                  backgroundColor: pressed ? 'rgba(180,83,9,0.12)' : 'rgba(180,83,9,0.04)',
                })}
              />
            );
          })}
    </View>
  );
}
