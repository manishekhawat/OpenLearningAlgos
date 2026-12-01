import * as Haptics from 'expo-haptics';
import { Power } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, Path, Pattern, Rect } from 'react-native-svg';

import { font, ink, radius, tones } from '../theme';
import { CircuitView } from './panels/CircuitView';
import type { Lab } from './types';

const tick = () => {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
};

/** A circuit you can switch on and change by tapping its highlighted parts. */
export function LabView({ lab, width }: { lab: Lab; width: number }) {
  const [power, setPower] = useState(true);
  const [vals, setVals] = useState<Record<string, number>>(() => Object.fromEntries(lab.controls.map((c) => [c.id, c.initial ?? 0])));
  const out = useMemo(() => lab.run(vals, power), [lab, vals, power]);
  const [h, setH] = useState(200);
  const pad = 16;

  const cycle = (id: string) => {
    const c = lab.controls.find((x) => x.id === id);
    if (!c) return;
    tick();
    setVals((v) => ({ ...v, [id]: (v[id] + 1) % c.options.length }));
  };
  const byPart = (partId: string) => lab.controls.find((c) => c.part === partId)?.id;
  const tappable = lab.controls.map((c) => c.part).filter((x): x is string => !!x);

  return (
    <View>
      <Text style={styles.intro}>{lab.intro}</Text>
      <View style={styles.sheet} onLayout={(e) => setH(e.nativeEvent.layout.height)}>
        <Svg width={width} height={h} style={StyleSheet.absoluteFill}>
          <Defs>
            <Pattern id="labgrid" x={0} y={0} width={16} height={16} patternUnits="userSpaceOnUse">
              <Path d="M16 0 L0 0 L0 16" stroke={ink.paperDot} strokeWidth={1} fill="none" />
            </Pattern>
          </Defs>
          <Rect x={0} y={0} width={width} height={h} fill="url(#labgrid)" />
        </Svg>
        <View style={{ padding: pad }}>
          <CircuitView p={out.panel} width={width - pad * 2} tappable={tappable} onTap={(pid) => {
            const id = byPart(pid);
            if (id) cycle(id);
          }} />
          <View style={styles.readouts}>
            {out.readouts.map((r) => (
              <View key={r.k} style={[styles.readout, r.tone && { borderColor: tones[r.tone].edge, backgroundColor: tones[r.tone].bg }]}>
                <Text style={[styles.rk, r.tone && { color: tones[r.tone].text }]}>{r.k}</Text>
                <Text style={[styles.rv, r.tone && { color: tones[r.tone].text }]}>{r.v}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>
      <Text style={styles.note}>{out.note}</Text>
      <View style={styles.controls}>
        <Pressable
          accessibilityRole="switch"
          accessibilityState={{ checked: power }}
          onPress={() => {
            tick();
            setPower((p) => !p);
          }}
          style={({ pressed }) => [styles.power, power && styles.powerOn, pressed && { transform: [{ scale: 0.98 }] }]}
        >
          <Power size={16} strokeWidth={1.75} color={power ? ink.onText : ink.text} />
          <Text style={[styles.powerText, power && { color: ink.onText }]}>{power ? 'Power on' : 'Power off'}</Text>
        </Pressable>
        {lab.controls.map((c) => (
          <Pressable key={c.id} accessibilityRole="button" accessibilityHint="Changes this part" onPress={() => cycle(c.id)} style={({ pressed }) => [styles.chip, pressed && { backgroundColor: ink.raised }]}>
            <Text style={styles.chipK}>{c.label}</Text>
            <Text style={styles.chipV}>{c.options[vals[c.id]]}</Text>
          </Pressable>
        ))}
      </View>
      {tappable.length > 0 && <Text style={styles.hint}>Tap a dashed part, or a button above, to change it.</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  intro: { fontFamily: font.regular, fontSize: 15, lineHeight: 22, color: ink.secondary, marginBottom: 12 },
  sheet: { borderRadius: radius.stage, backgroundColor: ink.paper, borderWidth: 1, borderColor: ink.hairline, overflow: 'hidden' },
  readouts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  readout: { flexDirection: 'row', gap: 8, height: 30, alignItems: 'center', paddingHorizontal: 10, borderRadius: 6, backgroundColor: ink.card, borderWidth: 1, borderColor: ink.hairline },
  rk: { fontFamily: font.mono, fontSize: 12, color: ink.muted },
  rv: { fontFamily: font.monoMedium, fontSize: 13, color: ink.text },
  note: { fontFamily: font.regular, fontSize: 16, lineHeight: 24, color: ink.text, marginTop: 12, minHeight: 48 },
  controls: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  power: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 44, paddingHorizontal: 16, borderRadius: radius.control, borderWidth: 1, borderColor: ink.hairlineStrong, backgroundColor: ink.card },
  powerOn: { backgroundColor: ink.text, borderColor: ink.text },
  powerText: { fontFamily: font.medium, fontSize: 14, color: ink.text },
  chip: { height: 44, paddingHorizontal: 12, borderRadius: radius.control, borderWidth: 1, borderColor: ink.hairlineStrong, backgroundColor: ink.card, justifyContent: 'center' },
  chipK: { fontFamily: font.regular, fontSize: 11, color: ink.muted },
  chipV: { fontFamily: font.monoMedium, fontSize: 13, color: ink.text },
  hint: { fontFamily: font.regular, fontSize: 13, color: ink.muted, marginTop: 10 },
});
