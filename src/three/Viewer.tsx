import { Camera, Minus, Plus, RotateCcw, Tag } from 'lucide-react-native';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, G, Path, RadialGradient, Stop, Text as SvgText } from 'react-native-svg';

import { useSettings } from '../state/progress';
import { font, ink, radius } from '../theme';
import { modelFor, type ModelDef } from './catalog';
import { prepare, render, type Drawn, type Prepared } from './geo';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** The drawn scene. Memoised so the callout list does not redraw it. */
export const Scene = memo(function Scene({ p, yaw, el, zoom, w, h, sel, labels, accent }: { p: Prepared; yaw: number; el: number; zoom: number; w: number; h: number; sel?: string; labels: boolean; accent: string }) {
  const f = render(p, { yaw, el, zoom, w, h }, sel, accent);
  const glowColors = [...new Set(f.items.filter((i): i is Extract<Drawn, { kind: 'glow' }> => i.kind === 'glow').map((i) => i.color))];
  return (
    <Svg width={w} height={h}>
      <Defs>
        {glowColors.map((c, i) => (
          <RadialGradient key={c} id={`glow${i}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={c} stopOpacity={0.55} />
            <Stop offset="0.45" stopColor={c} stopOpacity={0.22} />
            <Stop offset="1" stopColor={c} stopOpacity={0} />
          </RadialGradient>
        ))}
      </Defs>
      {f.items.map((it, i) =>
        it.kind === 'path' ? (
          <Path key={i} d={it.d} fill={it.fill} fillOpacity={it.opacity ?? 1} stroke={it.fill} strokeWidth={0.5} strokeOpacity={it.opacity ?? 1} strokeLinejoin="round" />
        ) : it.kind === 'text' ? (
          <SvgText key={i} transform={`matrix(${it.m.map((v) => v.toFixed(3)).join(' ')})`} fontSize={it.size} fill={it.color} textAnchor={it.anchor} fontFamily={it.bold ? font.semibold : font.medium}>
            {it.text}
          </SvgText>
        ) : (
          <Circle key={i} cx={it.x} cy={it.y} r={it.r} fill={`url(#glow${glowColors.indexOf(it.color)})`} />
        ),
      )}
      {labels &&
        f.callouts.map((c) => {
          const on = c.id === sel;
          return (
            <G key={c.id}>
              <Circle cx={c.x} cy={c.y} r={on ? 11 : 9} fill={on ? ink.text : accent} stroke="#fff" strokeWidth={1.5} />
              <SvgText x={c.x} y={c.y + 3.6} fontSize={10} fontFamily={font.monoMedium} fill="#fff" textAnchor="middle">
                {c.n}
              </SvgText>
            </G>
          );
        })}
    </Svg>
  );
});

/** A model you can turn with a finger, pinch to zoom, and tap labels on. */
export function ModelViewer({ modelKey, def: given, width, height, accent = ink.accent, onAR }: { modelKey?: string; def?: ModelDef; width: number; height?: number; accent?: string; onAR?: () => void }) {
  const def = (given ?? modelFor(modelKey ?? '')) as ModelDef;
  const h = height ?? Math.round(Math.min(width * 0.82, 420));
  const [on, setOn] = useState(false);
  const p = useMemo(() => {
    const q = prepare(def.build(on));
    return def.focus ? { ...q, centre: def.focus } : q;
  }, [def, on]);
  const home = { yaw: def.yaw ?? -0.5, el: def.el ?? 0.8, zoom: def.zoom ?? 1 };
  const [cam, setCam] = useState(home);
  const [sel, setSel] = useState<string | undefined>();
  const [labels, setLabels] = useState(true);
  const settings = useSettings();
  const touched = useRef(false);
  const start = useRef({ ...home, dist: 0 });
  const camRef = useRef(cam);
  camRef.current = cam;

  // A gentle sway on arrival shows that the model is 3D. Stops at the first touch.
  useEffect(() => {
    touched.current = false;
    setCam({ yaw: def.yaw ?? -0.5, el: def.el ?? 0.8, zoom: def.zoom ?? 1 });
    setSel(undefined);
    setOn(false);
    if (settings.reduceMotion) return;
    let raf = 0;
    const t0 = Date.now();
    const base = def.yaw ?? -0.5;
    const tick = () => {
      if (touched.current) return;
      const t = (Date.now() - t0) / 1000;
      if (t > 7) return;
      setCam((c) => ({ ...c, yaw: base + 0.32 * Math.sin(t * 0.9) * Math.min(1, t) }));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [def, settings.reduceMotion]);

  const pick = (x: number, y: number) => {
    if (!labels) return;
    const f = render(p, { ...camRef.current, w: width, h }, undefined);
    let best: { id: string; d: number } | undefined;
    for (const c of f.callouts) {
      const d = Math.hypot(c.x - x, c.y - y);
      if (d < 26 && (!best || d < best.d)) best = { id: c.id, d };
    }
    setSel((s) => (best ? (s === best.id ? undefined : best.id) : s));
  };

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponderCapture: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (e) => {
          touched.current = true;
          const t = e.nativeEvent.touches;
          start.current = { ...camRef.current, dist: t.length > 1 ? Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY) : 0 };
        },
        onPanResponderMove: (e, g) => {
          const t = e.nativeEvent.touches;
          if (t.length > 1) {
            const d = Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY);
            if (!start.current.dist) start.current = { ...camRef.current, dist: d };
            else setCam((c) => ({ ...c, zoom: clamp((start.current.zoom * d) / start.current.dist, 0.6, 4) }));
            return;
          }
          start.current.dist = 0;
          setCam((c) => ({ ...c, yaw: start.current.yaw + g.dx * 0.009, el: clamp(start.current.el + g.dy * 0.007, 0.12, 1.52) }));
        },
        onPanResponderRelease: (e, g) => {
          if (Math.abs(g.dx) < 5 && Math.abs(g.dy) < 5) pick(e.nativeEvent.locationX, e.nativeEvent.locationY);
        },
      }),
    // pick reads the latest model through closures below
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [p, labels, width, h],
  );

  const selected = p.callouts.find((c) => c.id === sel);

  return (
    <View>
      <View style={[styles.stage, { width, height: h }]} {...pan.panHandlers} accessibilityLabel={`3D model of ${def.name}. Drag to turn it.`}>
        <Scene p={p} yaw={cam.yaw} el={cam.el} zoom={cam.zoom} w={width} h={h} sel={sel} labels={labels} accent={accent} />
        <View style={styles.tools} pointerEvents="box-none">
          <Tool label="Zoom out" onPress={() => { touched.current = true; setCam((c) => ({ ...c, zoom: clamp(c.zoom / 1.3, 0.6, 4) })); }}>
            <Minus size={16} strokeWidth={1.75} color={ink.secondary} />
          </Tool>
          <Tool label="Zoom in" onPress={() => { touched.current = true; setCam((c) => ({ ...c, zoom: clamp(c.zoom * 1.3, 0.6, 4) })); }}>
            <Plus size={16} strokeWidth={1.75} color={ink.secondary} />
          </Tool>
          <Tool label="Reset view" onPress={() => { touched.current = true; setCam(home); }}>
            <RotateCcw size={15} strokeWidth={1.75} color={ink.secondary} />
          </Tool>
          <Tool label={labels ? 'Hide labels' : 'Show labels'} on={labels} onPress={() => setLabels((l) => !l)}>
            <Tag size={15} strokeWidth={1.75} color={labels ? '#fff' : ink.secondary} />
          </Tool>
          {onAR && (
            <Tool label="View on your desk with the camera" onPress={onAR}>
              <Camera size={15} strokeWidth={1.75} color={ink.secondary} />
            </Tool>
          )}
        </View>
        <Text style={styles.hint} pointerEvents="none">
          Drag to turn, pinch to zoom
        </Text>
      </View>

      {def.toggle && (
        <Pressable accessibilityRole="switch" accessibilityState={{ checked: on }} onPress={() => setOn((v) => !v)} style={[styles.toggle, on && { backgroundColor: ink.text, borderColor: ink.text }]}>
          <View style={[styles.dot, { backgroundColor: on ? accent : ink.hairline }]} />
          <Text style={[styles.toggleText, on && { color: '#fff' }]}>{def.toggle}</Text>
        </Pressable>
      )}

      {labels && p.callouts.length > 0 && (
        <View style={styles.list}>
          {p.callouts.map((c, i) => {
            const isOn = c.id === sel;
            return (
              <Pressable key={c.id} accessibilityRole="button" accessibilityState={{ selected: isOn }} onPress={() => setSel(isOn ? undefined : c.id)} style={[styles.row, i > 0 && styles.rowBorder, isOn && { backgroundColor: ink.raised }]}>
                <View style={[styles.num, { backgroundColor: isOn ? ink.text : accent }]}>
                  <Text style={styles.numText}>{i + 1}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{c.name}</Text>
                  {isOn && <Text style={styles.detail}>{c.detail}</Text>}
                </View>
              </Pressable>
            );
          })}
        </View>
      )}
      {!labels && selected && <Text style={styles.detail}>{selected.detail}</Text>}
    </View>
  );
}

function Tool({ children, label, onPress, on }: { children: React.ReactNode; label: string; onPress: () => void; on?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={4} style={({ pressed }) => [styles.tool, on && { backgroundColor: ink.text, borderColor: ink.text }, pressed && { opacity: 0.7 }]}>
      {children}
    </Pressable>
  );
}

/** A small still picture of a model, for lists. */
export const Thumb = memo(function Thumb({ modelKey, size }: { modelKey: string; size: number }) {
  const def = modelFor(modelKey) as ModelDef;
  const f = useMemo(() => {
    const p = prepare(def.build(true));
    return render(p, { yaw: def.yaw ?? -0.5, el: def.el ?? 0.8, zoom: 1.05, w: size, h: size }, undefined, undefined, { minArea: 1.2, texts: false });
  }, [def, size]);
  return (
    <Svg width={size} height={size}>
      {f.items.map((it, i) => (it.kind === 'path' ? <Path key={i} d={it.d} fill={it.fill} fillOpacity={it.opacity ?? 1} stroke={it.fill} strokeWidth={0.4} /> : null))}
    </Svg>
  );
});

const styles = StyleSheet.create({
  stage: { borderRadius: radius.stage, backgroundColor: '#ffffff', borderWidth: 1, borderColor: ink.hairline, overflow: 'hidden' },
  tools: { position: 'absolute', top: 10, right: 10, gap: 6 },
  tool: { width: 34, height: 34, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.92)', borderWidth: 1, borderColor: ink.hairline, alignItems: 'center', justifyContent: 'center' },
  hint: { position: 'absolute', left: 12, bottom: 10, fontFamily: font.regular, fontSize: 12, color: ink.muted },
  toggle: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 8, marginTop: 12, paddingHorizontal: 14, height: 38, borderRadius: 19, borderWidth: 1, borderColor: ink.hairline, backgroundColor: ink.card },
  dot: { width: 10, height: 10, borderRadius: 5 },
  toggleText: { fontFamily: font.medium, fontSize: 14, color: ink.text },
  list: { marginTop: 12, borderRadius: radius.card, borderWidth: 1, borderColor: ink.hairline, backgroundColor: ink.card, overflow: 'hidden' },
  row: { flexDirection: 'row', gap: 12, paddingVertical: 11, paddingHorizontal: 14, alignItems: 'flex-start' },
  rowBorder: { borderTopWidth: 1, borderTopColor: ink.hairline },
  num: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  numText: { fontFamily: font.monoMedium, fontSize: 11, color: '#fff' },
  name: { fontFamily: font.medium, fontSize: 15, lineHeight: 22, color: ink.text },
  detail: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: ink.secondary, marginTop: 2 },
});
