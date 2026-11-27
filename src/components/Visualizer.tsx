import * as Haptics from 'expo-haptics';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import type { Lesson, Pointer, Step } from '../lessons/types';
import { colors, mono, radius } from '../theme';

const GAP = 6;
const useNative = Platform.OS !== 'web';

function tap() {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
}

/** A pointer label that glides to its new cell instead of jumping. */
function PointerTag({ pointer, cell, row }: { pointer: Pointer; cell: number; row: number }) {
  const x = useRef(new Animated.Value(pointer.index * (cell + GAP))).current;
  useEffect(() => {
    Animated.spring(x, {
      toValue: pointer.index * (cell + GAP),
      useNativeDriver: useNative,
      speed: 18,
      bounciness: 6,
    }).start();
  }, [pointer.index, cell, x]);

  return (
    <Animated.View style={[styles.pointer, { width: cell, top: row * 30, transform: [{ translateX: x }] }]}>
      <Text style={[styles.caret, { color: pointer.color }]}>▲</Text>
      <View style={[styles.pointerPill, { backgroundColor: pointer.color }]}>
        <Text style={styles.pointerText} numberOfLines={1}>
          {pointer.label}
        </Text>
      </View>
    </Animated.View>
  );
}

function Cells({ step, cell, accent }: { step: Step; cell: number; accent: string }) {
  const n = step.cells.length;
  const visible = step.pointers.filter((p) => p.index >= 0 && p.index < n);

  // Stack pointers that share a cell so their labels don't overlap.
  const rows = new Map<string, number>();
  const seen = new Map<number, number>();
  for (const p of visible) {
    const r = seen.get(p.index) ?? 0;
    rows.set(p.label, r);
    seen.set(p.index, r + 1);
  }
  const maxRows = Math.max(1, ...[...seen.values()]);

  const inWindow = (i: number) => !!step.window && i >= step.window[0] && i <= step.window[1];

  return (
    <View>
      <View style={styles.row}>
        {step.cells.map((_, i) => (
          <Text key={i} style={[styles.index, { width: cell }]}>
            {i}
          </Text>
        ))}
      </View>
      <View style={styles.row}>
        {step.cells.map((v, i) => {
          const found = step.found?.includes(i);
          const dim = step.dimmed?.includes(i) && !found;
          const ptr = visible.find((p) => p.index === i);
          return (
            <View
              key={i}
              style={[
                styles.cell,
                { width: cell, height: cell },
                inWindow(i) && { backgroundColor: accent + '30', borderColor: accent },
                ptr && { borderColor: ptr.color },
                found && { backgroundColor: colors.success, borderColor: colors.success },
                dim && { opacity: 0.28 },
              ]}
            >
              <Text style={[styles.cellText, { fontSize: cell > 38 ? 17 : 14 }, found && { color: '#06281A' }]}>{v}</Text>
            </View>
          );
        })}
      </View>
      <View style={{ height: maxRows * 30 + 6, marginTop: 4 }}>
        {visible.map((p) => (
          <PointerTag key={p.label} pointer={p} cell={cell} row={rows.get(p.label) ?? 0} />
        ))}
      </View>
      {step.row2 && (
        <View>
          <Text style={styles.row2Label}>{step.row2.label}</Text>
          <View style={styles.row}>
            {step.row2.values.map((v, i) => {
              const hi = step.row2?.highlight?.includes(i);
              return (
                <View
                  key={i}
                  style={[
                    styles.cell,
                    styles.cell2,
                    { width: cell, height: cell * 0.8 },
                    hi && { borderColor: colors.pointerC, backgroundColor: colors.pointerC + '30' },
                  ]}
                >
                  <Text style={[styles.cellText, { fontSize: 13, color: v === null ? colors.faint : colors.text }]}>
                    {v === null ? '·' : v}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      )}
    </View>
  );
}

export function Visualizer({ lesson, onFinish }: { lesson: Lesson; onFinish?: () => void }) {
  const { width } = useWindowDimensions();
  const [input, setInput] = useState(() => lesson.makeInput());
  const steps = useMemo(() => lesson.run(input), [lesson, input]);
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);

  const n = steps[0]?.cells.length ?? 1;
  const usable = Math.min(width, 520) - 32 - 32; // screen padding + card padding
  const cell = Math.max(26, Math.min(46, Math.floor((usable - GAP * (n - 1)) / n)));

  const last = steps.length - 1;
  const step = steps[Math.min(idx, last)];

  useEffect(() => {
    if (idx === last) onFinish?.();
  }, [idx, last, onFinish]);

  useEffect(() => {
    if (!playing) return;
    if (idx >= last) {
      setPlaying(false);
      return;
    }
    const t = setTimeout(() => setIdx((i) => i + 1), 1400);
    return () => clearTimeout(t);
  }, [playing, idx, last]);

  const go = (to: number) => {
    tap();
    setPlaying(false);
    setIdx(Math.max(0, Math.min(last, to)));
  };

  const shuffle = () => {
    tap();
    setPlaying(false);
    setIdx(0);
    setInput(lesson.makeInput());
  };

  const togglePlay = () => {
    tap();
    if (idx >= last) setIdx(0);
    setPlaying((p) => !p);
  };

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.task}>{lesson.describeInput(input)}</Text>
        <Text style={styles.counter}>
          {idx + 1}/{steps.length}
        </Text>
      </View>

      <View style={styles.stage}>
        <Cells step={step} cell={cell} accent={lesson.color} />
      </View>

      {!!step.vars?.length && (
        <View style={styles.vars}>
          {step.vars.map((v) => (
            <View key={v.label} style={styles.varChip}>
              <Text style={styles.varLabel}>{v.label}</Text>
              <Text style={styles.varValue}>{v.value}</Text>
            </View>
          ))}
        </View>
      )}

      <View style={[styles.note, { borderLeftColor: lesson.color }]}>
        <Text style={styles.noteText}>{step.note}</Text>
      </View>

      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${((idx + 1) / steps.length) * 100}%`, backgroundColor: lesson.color }]} />
      </View>

      <View style={styles.controls}>
        <Btn label="New" onPress={shuffle} />
        <Btn label="Back" onPress={() => go(idx - 1)} disabled={idx === 0} />
        <Btn label={playing ? 'Pause' : idx >= last ? 'Replay' : 'Play'} onPress={togglePlay} primary color={lesson.color} />
        <Btn label="Next" onPress={() => go(idx + 1)} disabled={idx >= last} />
      </View>
    </View>
  );
}

function Btn({
  label,
  onPress,
  disabled,
  primary,
  color,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  primary?: boolean;
  color?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.btn,
        primary && { backgroundColor: color, borderColor: color, flex: 1.4 },
        disabled && { opacity: 0.35 },
        pressed && { transform: [{ scale: 0.96 }] },
      ]}
    >
      <Text style={[styles.btnText, primary && { color: '#0E1116' }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, gap: 8 },
  task: { color: colors.text, fontSize: 15, fontWeight: '600', flex: 1 },
  counter: { color: colors.muted, fontFamily: mono, fontSize: 12 },
  stage: { alignItems: 'center' },
  row: { flexDirection: 'row', gap: GAP },
  index: { color: colors.faint, fontSize: 10, textAlign: 'center', marginBottom: 4, fontFamily: mono },
  cell: {
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.cardRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cell2: { borderWidth: 1, borderStyle: 'dashed' },
  cellText: { color: colors.text, fontWeight: '700', fontFamily: mono },
  row2Label: { color: colors.muted, fontSize: 11, marginBottom: 4, fontFamily: mono },
  pointer: { position: 'absolute', left: 0, alignItems: 'center' },
  caret: { fontSize: 9, lineHeight: 10 },
  pointerPill: { paddingHorizontal: 5, borderRadius: 6, minWidth: 22, alignItems: 'center' },
  pointerText: { color: '#0E1116', fontSize: 11, fontWeight: '800', fontFamily: mono },
  vars: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  varChip: {
    flexDirection: 'row',
    gap: 6,
    backgroundColor: colors.cardRaised,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  varLabel: { color: colors.muted, fontSize: 12, fontFamily: mono },
  varValue: { color: colors.text, fontSize: 12, fontWeight: '700', fontFamily: mono },
  note: {
    marginTop: 12,
    borderLeftWidth: 3,
    paddingLeft: 12,
    paddingVertical: 2,
    minHeight: 62,
    justifyContent: 'center',
  },
  noteText: { color: colors.text, fontSize: 15, lineHeight: 22 },
  progressTrack: { height: 3, backgroundColor: colors.border, borderRadius: 2, marginTop: 14, overflow: 'hidden' },
  progressFill: { height: 3 },
  controls: { flexDirection: 'row', gap: 8, marginTop: 14 },
  btn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.cardRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: { color: colors.text, fontWeight: '700', fontSize: 14 },
});
