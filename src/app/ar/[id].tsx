/**
 * Camera overlay: the lesson's 3D model drawn over the live camera, turning
 * with the phone (device motion) so it seems to sit on the desk. Placement
 * comes from the lesson's `views.ar` data. No world tracking: drag to move it.
 */
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, useLocalSearchParams } from 'expo-router';
import { DeviceMotion } from 'expo-sensors';
import { X } from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';

import { locate } from '../../courses';
import { useContent } from '../../content/store';
import { prepare } from '../../three/geo';
import { modelFor } from '../../three/catalog';
import { sources3d, type Source3D } from '../../three/sources';
import { Scene } from '../../three/Viewer';
import { applyCourse, font, ink } from '../../theme';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const SIZE = { small: 0.55, medium: 0.78, large: 0.98 };

export default function ARScreen() {
  const { id, src } = useLocalSearchParams<{ id: string; src?: string }>();
  useContent();
  const modelKey = String(id).startsWith('model:') ? String(id).slice(6) : undefined;
  const at = modelKey ? undefined : locate(String(id));
  const { width, height } = useWindowDimensions();
  const [perm, requestPerm] = useCameraPermissions();
  const [on, setOn] = useState(false);
  const [labels, setLabels] = useState(false);
  const [motion, setMotion] = useState<{ yaw: number; el: number } | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0, zoom: 1 });
  const start = useRef({ x: 0, y: 0, zoom: 1, dist: 0 });
  const yaw0 = useRef<number | null>(null);

  const lesson = at?.lesson;
  const wb = modelKey ? modelFor(modelKey) : undefined;
  const sources: Source3D[] = lesson ? sources3d(lesson) : wb ? [{ label: wb.name, def: wb }] : [];
  const ar = lesson?.doc.views.ar;
  const pickIndex = ar?.target === 'scene' ? 0 : Math.max(0, sources.findIndex((s) => s.def.key === ar?.target));
  const source = sources[src !== undefined ? clamp(Number(src), 0, sources.length - 1) : pickIndex] ?? sources[0];
  const def = source?.def;
  const p = useMemo(() => {
    if (!def) return undefined;
    const q = prepare(def.build(on));
    return def.focus ? { ...q, centre: def.focus } : q;
  }, [def, on]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    let sub: { remove: () => void } | undefined;
    DeviceMotion.isAvailableAsync().then((ok) => {
      if (!ok) return;
      // 20 updates a second is smooth enough, and redrawing only when the phone has turned by
      // half a degree or more stops the model shimmering and saves battery.
      DeviceMotion.setUpdateInterval(50);
      let last = { yaw: 0, el: 0 };
      const STEP = (0.5 * Math.PI) / 180;
      sub = DeviceMotion.addListener((m) => {
        const r = m.rotation;
        if (!r) return;
        if (yaw0.current === null) yaw0.current = r.alpha;
        // Turning the phone round the desk turns the model the other way; tilting changes the view angle.
        const next = { yaw: -(r.alpha - yaw0.current), el: clamp(Math.PI / 2 - r.beta, 0.15, 1.5) };
        if (Math.abs(next.yaw - last.yaw) < STEP && Math.abs(next.el - last.el) < STEP) return;
        last = next;
        setMotion(next);
      });
    });
    return () => sub?.remove();
  }, []);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderGrant: (e) => {
          const t = e.nativeEvent.touches;
          start.current = { ...offset, dist: t.length > 1 ? Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY) : 0 };
        },
        onPanResponderMove: (e, g) => {
          const t = e.nativeEvent.touches;
          if (t.length > 1) {
            const d = Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY);
            if (!start.current.dist) start.current = { ...offset, dist: d };
            else setOffset((o) => ({ ...o, zoom: clamp((start.current.zoom * d) / start.current.dist, 0.4, 3) }));
            return;
          }
          setOffset((o) => ({ ...o, x: start.current.x + g.dx, y: start.current.y + g.dy }));
        },
      }),
    [offset],
  );

  if (!def || !p) return <Text style={{ padding: 20 }}>Nothing to show</Text>;
  applyCourse(at?.course.id ?? 'makers');

  const box = Math.round(width * SIZE[ar?.size ?? 'medium']);
  const yaw = (def.yaw ?? -0.5) + (motion?.yaw ?? 0);
  const el = motion?.el ?? def.el ?? 0.8;
  const granted = perm?.granted;

  return (
    <View style={styles.root}>
      {granted ? <CameraView style={StyleSheet.absoluteFill} facing="back" /> : <View style={[StyleSheet.absoluteFill, { backgroundColor: '#2a2a2c' }]} />}

      <View style={StyleSheet.absoluteFill} {...pan.panHandlers}>
        <View style={{ position: 'absolute', left: (width - box) / 2 + offset.x, top: height * 0.42 - box / 2 + offset.y, width: box, height: box }} pointerEvents="none">
          <Svg width={box} height={box} style={StyleSheet.absoluteFill}>
            <Defs>
              <RadialGradient id="shadow" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor="#000" stopOpacity={0.35} />
                <Stop offset="1" stopColor="#000" stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Ellipse cx={box / 2} cy={box * 0.6} rx={box * 0.42 * offset.zoom} ry={box * 0.42 * offset.zoom * Math.sin(el) * 0.5 + 6} fill="url(#shadow)" />
          </Svg>
          <Scene p={p} yaw={yaw} el={el} zoom={(def.zoom ?? 1) * offset.zoom} w={box} h={box} labels={labels} accent={ink.accent} />
        </View>
      </View>

      <SafeAreaView style={styles.top} edges={['top']} pointerEvents="box-none">
        <View style={styles.bar}>
          <Text style={styles.title} numberOfLines={1}>
            {source.def.name}
          </Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Close camera view" onPress={() => router.back()} style={styles.close}>
            <X size={20} color="#fff" />
          </Pressable>
        </View>
        {!granted && (
          <View style={styles.card}>
            <Text style={styles.cardText}>{perm && !perm.canAskAgain ? 'Camera access is off for this app. Turn it on in your phone’s settings to see the model on your desk.' : 'Allow the camera to see this model on your desk. Nothing is recorded or sent anywhere.'}</Text>
            {(!perm || perm.canAskAgain) && (
              <Pressable accessibilityRole="button" onPress={requestPerm} style={styles.primary}>
                <Text style={styles.primaryText}>Allow camera</Text>
              </Pressable>
            )}
          </View>
        )}
      </SafeAreaView>

      <SafeAreaView style={styles.bottom} edges={['bottom']} pointerEvents="box-none">
        {<Text style={styles.hint}>{ar?.hint ?? 'Point the camera at your desk.'} Drag to move it, pinch to resize, and turn or tilt your phone to look around it.</Text>}
        <View style={styles.row}>
          {def.toggle && (
            <Pressable accessibilityRole="switch" accessibilityState={{ checked: on }} onPress={() => setOn((v) => !v)} style={[styles.pill, on && styles.pillOn]}>
              <Text style={[styles.pillText, on && { color: ink.text }]}>{def.toggle}</Text>
            </Pressable>
          )}
          <Pressable accessibilityRole="switch" accessibilityState={{ checked: labels }} onPress={() => setLabels((v) => !v)} style={[styles.pill, labels && styles.pillOn]}>
            <Text style={[styles.pillText, labels && { color: ink.text }]}>Labels</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => { setOffset({ x: 0, y: 0, zoom: 1 }); yaw0.current = null; }} style={styles.pill}>
            <Text style={styles.pillText}>Re-centre</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  top: { position: 'absolute', top: 0, left: 0, right: 0 },
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 8, gap: 12 },
  title: { flex: 1, fontFamily: font.medium, fontSize: 16, color: '#fff' },
  close: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' },
  card: { margin: 16, padding: 16, borderRadius: 14, backgroundColor: 'rgba(20,20,20,0.82)' },
  cardText: { fontFamily: font.regular, fontSize: 15, lineHeight: 22, color: '#fff' },
  primary: { marginTop: 12, height: 44, borderRadius: 10, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  primaryText: { fontFamily: font.medium, fontSize: 15, color: '#111' },
  bottom: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingHorizontal: 16, paddingBottom: 12 },
  hint: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: '#fff', backgroundColor: 'rgba(0,0,0,0.5)', padding: 12, borderRadius: 12, overflow: 'hidden' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  pill: { height: 38, paddingHorizontal: 16, borderRadius: 19, backgroundColor: 'rgba(0,0,0,0.5)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)', justifyContent: 'center' },
  pillOn: { backgroundColor: '#fff', borderColor: '#fff' },
  pillText: { fontFamily: font.medium, fontSize: 14, color: '#fff' },
});
