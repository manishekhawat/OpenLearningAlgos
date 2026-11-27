import {
  Activity,
  Bell,
  BookOpen,
  Cloud,
  Cog,
  Database,
  DoorOpen,
  FileText,
  Flag,
  Globe,
  HardDrive,
  Inbox,
  KeyRound,
  Lock,
  Mail,
  Monitor,
  Network,
  Search,
  Server,
  Shield,
  Smartphone,
  Timer,
  User,
  Zap,
} from 'lucide-react-native';
import { useEffect, useRef } from 'react';
import { Animated, Text, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';

import { font, ink, packetColors, tones, type PacketKind } from '../../theme';
import { DEPTH } from '../atoms';
import { ease, isReduced, ms, usePresence, useTo, useTone } from '../motion';
import type { FlowNode, FlowPanel, IconName } from '../types';

const ICONS: Record<IconName, typeof Server> = {
  client: Monitor,
  phone: Smartphone,
  user: User,
  dns: BookOpen,
  server: Server,
  db: Database,
  cache: Zap,
  lb: Network,
  queue: Inbox,
  cdn: Cloud,
  storage: HardDrive,
  lock: Lock,
  gateway: DoorOpen,
  worker: Cog,
  search: Search,
  clock: Timer,
  chart: Activity,
  mail: Mail,
  globe: Globe,
  key: KeyRound,
  file: FileText,
  flag: Flag,
  bell: Bell,
  shield: Shield,
};

const BOX_H = 50;

function Box({ n, x, y, w, leaving }: { n: FlowNode; x: number; y: number; w: number; leaving: boolean }) {
  const ax = useTo(x);
  const ay = useTo(y);
  const c = useTone(n.tone ?? 'idle');
  const fade = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(fade, { toValue: leaving ? 0 : 1, duration: ms(leaving ? 220 : 360), easing: ease, useNativeDriver: false }).start();
  }, [leaving, fade]);
  const Icon = n.icon ? ICONS[n.icon] : null;
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: w,
        height: BOX_H + DEPTH,
        opacity: fade,
        transform: [{ translateX: ax }, { translateY: ay }],
      }}
    >
      <Animated.View style={{ position: 'absolute', left: 0, right: 0, top: DEPTH, height: BOX_H, borderRadius: 10, backgroundColor: c.edge }} />
      <Animated.View
        style={{
          height: BOX_H,
          borderRadius: 10,
          borderWidth: 1,
          borderColor: c.edge,
          backgroundColor: c.bg,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 4,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          {Icon && <Icon size={14} strokeWidth={1.5} color={c.raw.text} />}
          <Animated.Text numberOfLines={1} style={{ fontFamily: font.medium, fontSize: 12, color: c.text, maxWidth: w - 26 }}>
            {n.label}
          </Animated.Text>
        </View>
        {n.sub !== undefined && (
          <Animated.Text numberOfLines={1} style={{ fontFamily: font.mono, fontSize: 10, color: c.text, opacity: 0.8, marginTop: 2 }}>
            {n.sub}
          </Animated.Text>
        )}
      </Animated.View>
    </Animated.View>
  );
}

function PacketDot({ x1, y1, x2, y2, kind, label, delay }: { x1: number; y1: number; x2: number; y2: number; kind: PacketKind; label?: string; delay: number }) {
  const p = useRef(new Animated.Value(isReduced() ? 0.5 : 0)).current;
  useEffect(() => {
    if (isReduced()) return;
    const anim = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(p, { toValue: 1, duration: 1100, easing: ease, useNativeDriver: false }),
        Animated.delay(1300 - delay),
      ]),
      { iterations: -1, resetBeforeIteration: true },
    );
    anim.start();
    return () => anim.stop();
  }, [p, delay]);
  const pw = label ? Math.max(22, label.length * 6.6 + 12) : 10;
  const ph = label ? 18 : 10;
  const color = packetColors[kind];
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: pw,
        height: ph,
        borderRadius: ph / 2,
        backgroundColor: color,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: isReduced() ? 1 : p.interpolate({ inputRange: [0, 0.08, 0.88, 1], outputRange: [0, 1, 1, 0] }),
        transform: [
          { translateX: p.interpolate({ inputRange: [0, 1], outputRange: [x1 - pw / 2, x2 - pw / 2] }) },
          { translateY: p.interpolate({ inputRange: [0, 1], outputRange: [y1 - ph / 2, y2 - ph / 2] }) },
        ],
      }}
    >
      {label ? <Text style={{ color: '#fff', fontFamily: font.monoMedium, fontSize: 10, lineHeight: 12 }}>{label}</Text> : null}
    </Animated.View>
  );
}

export function FlowView({ p, width, stepKey }: { p: FlowPanel; width: number; stepKey: string }) {
  const height = Math.round(width * (p.aspect ?? 0.62));
  const scale = Math.min(1, width / 330);
  const entries = usePresence(p.nodes);
  const geo = new Map<string, { cx: number; cy: number; w: number }>();
  for (const { item: n } of entries) {
    const w = Math.round((n.w ?? 84) * scale);
    const padX = w / 2 + 2;
    const padY = BOX_H / 2 + 4;
    geo.set(n.id, { cx: padX + n.x * (width - padX * 2), cy: padY + n.y * (height - padY * 2 - DEPTH), w });
  }
  const edgePt = (a: { cx: number; cy: number; w: number }, b: { cx: number; cy: number }) => {
    const dx = b.cx - a.cx;
    const dy = b.cy - a.cy;
    const hw = a.w / 2 + 5;
    const hh = BOX_H / 2 + 5;
    const t = Math.min(dx ? hw / Math.abs(dx) : Infinity, dy ? hh / Math.abs(dy) : Infinity);
    return { x: a.cx + dx * t, y: a.cy + dy * t };
  };
  const live = new Set(p.nodes.map((n) => n.id));

  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height} style={{ position: 'absolute', left: 0, top: 0 }}>
        {p.links.map((l, i) => {
          const a = geo.get(l.a);
          const b = geo.get(l.b);
          if (!a || !b || !live.has(l.a) || !live.has(l.b)) return null;
          const s = edgePt(a, b);
          const e = edgePt(b, a);
          const t = l.tone && l.tone !== 'idle' ? tones[l.tone] : null;
          return (
            <Line
              key={i}
              x1={s.x}
              y1={s.y}
              x2={e.x}
              y2={e.y}
              stroke={t ? t.edge : '#b9c2c8'}
              strokeWidth={t && l.tone !== 'muted' ? 2.25 : 1.5}
              strokeDasharray={l.dashed ? '5 5' : undefined}
              strokeLinecap="round"
            />
          );
        })}
      </Svg>
      {p.links.map((l, i) => {
        if (!l.label) return null;
        const a = geo.get(l.a);
        const b = geo.get(l.b);
        if (!a || !b) return null;
        return (
          <View
            key={'l' + i}
            style={{
              position: 'absolute',
              left: (a.cx + b.cx) / 2 - 30,
              top: (a.cy + b.cy) / 2 - 8,
              width: 60,
              alignItems: 'center',
            }}
          >
            <Text style={{ fontFamily: font.mono, fontSize: 10, color: ink.secondary, backgroundColor: ink.paper, paddingHorizontal: 3, borderRadius: 3 }}>{l.label}</Text>
          </View>
        );
      })}
      {entries.map(({ item: n, leaving }) => {
        const g = geo.get(n.id)!;
        return <Box key={n.id} n={n} x={g.cx - g.w / 2} y={g.cy - BOX_H / 2} w={g.w} leaving={leaving} />;
      })}
      {(p.packets ?? []).map((pk, i) => {
        const a = geo.get(pk.a);
        const b = geo.get(pk.b);
        if (!a || !b) return null;
        const s = edgePt(a, b);
        const e = edgePt(b, a);
        return <PacketDot key={`${stepKey}-${i}`} x1={s.x} y1={s.y} x2={e.x} y2={e.y} kind={pk.kind ?? 'req'} label={pk.label} delay={Math.min(i * 180, 900)} />;
      })}
    </View>
  );
}
