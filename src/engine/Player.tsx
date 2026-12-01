import * as Haptics from 'expo-haptics';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, Shuffle } from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { dur, font, ink, radius } from '../theme';
import { ease, ms, useTo } from './motion';
import { rngFrom } from './rng';
import { Stage } from './Stage';
import type { Lesson } from './types';

const tick = () => {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
};

function IconButton({ onPress, disabled, label, children }: { onPress: () => void; disabled?: boolean; label: string; children: React.ReactNode }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.iconBtn, disabled && { opacity: 0.35 }, pressed && { transform: [{ scale: 0.97 }], backgroundColor: ink.raised }]}
    >
      {children}
    </Pressable>
  );
}

export function Player({ lesson, width, onFinish }: { lesson: Lesson; width: number; onFinish?: () => void }) {
  const [seed, setSeed] = useState(7);
  const steps = useMemo(() => lesson.steps(rngFrom(seed)), [lesson, seed]);
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const last = steps.length - 1;
  const step = steps[Math.min(idx, last)];

  const note = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    note.setValue(0);
    Animated.timing(note, { toValue: 1, duration: ms(dur.enter), easing: ease, useNativeDriver: false }).start();
  }, [idx, seed, note]);

  // Reaching the last step of a multi-step diagram counts as watching it; a one-step lesson is finished from its button.
  useEffect(() => {
    if (last > 0 && idx === last) onFinish?.();
  }, [idx, last, onFinish]);

  useEffect(() => {
    if (!playing) return;
    if (idx >= last) {
      setPlaying(false);
      return;
    }
    const t = setTimeout(() => setIdx((i) => i + 1), 2600);
    return () => clearTimeout(t);
  }, [playing, idx, last]);

  const go = (to: number) => {
    const n = Math.max(0, Math.min(last, to));
    if (n !== idx) tick();
    setPlaying(false);
    setIdx(n);
  };
  const toggle = () => {
    tick();
    if (idx >= last) {
      setIdx(0);
      setPlaying(true);
      return;
    }
    setPlaying((p) => !p);
  };
  const reshuffle = () => {
    tick();
    setPlaying(false);
    setIdx(0);
    setSeed((s) => s + 1);
  };

  const trackW = width;
  const fill = useTo(((idx + 1) / steps.length) * trackW, dur.move);
  const atEnd = idx >= last;

  return (
    <View style={{ width }}>
      <Pressable onPress={() => go(idx + 1)} accessibilityHint="Shows the next step">
        <View accessible accessibilityRole="image" accessibilityLabel={`Diagram, step ${idx + 1} of ${steps.length}. ${step.note}`}>
          <Stage step={step} width={width} stepKey={`${seed}-${idx}`} />
        </View>
      </Pressable>

      {!!step.vars?.length && (
        <View style={styles.vars}>
          {step.vars.map((v) => (
            <View key={v.k} style={styles.var}>
              <Text style={styles.varK}>{v.k}</Text>
              <Text style={styles.varV}>{v.v}</Text>
            </View>
          ))}
        </View>
      )}

      <Animated.View
        style={{
          opacity: note,
          transform: [{ translateY: note.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }],
          minHeight: 72,
          marginTop: 12,
        }}
      >
        <Text style={styles.note} accessibilityLiveRegion="polite" aria-live="polite">
          {step.note}
        </Text>
      </Animated.View>

      <View style={styles.metaRow}>
        <Text style={styles.meta}>
          Step {idx + 1} of {steps.length}
        </Text>
        {lesson.random && (
          <Pressable onPress={reshuffle} accessibilityRole="button" hitSlop={8} style={styles.textBtn}>
            <Shuffle size={14} strokeWidth={1.5} color={ink.secondary} />
            <Text style={styles.textBtnLabel}>New example</Text>
          </Pressable>
        )}
      </View>
      <View style={styles.track}>
        <Animated.View style={[styles.fill, { width: fill, backgroundColor: ink.accent }]} />
      </View>

      <View style={styles.controls}>
        <IconButton onPress={() => go(idx - 1)} disabled={idx === 0} label="Previous step">
          <ChevronLeft size={20} strokeWidth={1.5} color={ink.text} />
        </IconButton>
        <Pressable
          onPress={toggle}
          accessibilityRole="button"
          accessibilityLabel={playing ? 'Pause' : atEnd ? 'Play again' : 'Play'}
          style={({ pressed }) => [styles.primary, pressed && { transform: [{ scale: 0.98 }], opacity: 0.92 }]}
        >
          {playing ? (
            <Pause size={18} strokeWidth={1.5} color={ink.onText} />
          ) : atEnd ? (
            <RotateCcw size={18} strokeWidth={1.5} color={ink.onText} />
          ) : (
            <Play size={18} strokeWidth={1.5} color={ink.onText} />
          )}
          <Text style={styles.primaryText}>{playing ? 'Pause' : atEnd ? 'Play again' : 'Play'}</Text>
        </Pressable>
        <IconButton onPress={() => go(idx + 1)} disabled={atEnd} label="Next step">
          <ChevronRight size={20} strokeWidth={1.5} color={ink.text} />
        </IconButton>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  vars: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  var: {
    flexDirection: 'row',
    gap: 8,
    height: 28,
    alignItems: 'center',
    paddingHorizontal: 10,
    borderRadius: 6,
    backgroundColor: ink.card,
    borderWidth: 1,
    borderColor: ink.hairline,
  },
  varK: { fontFamily: font.mono, fontSize: 12, color: ink.muted },
  varV: { fontFamily: font.monoMedium, fontSize: 12, color: ink.text, fontVariant: ['tabular-nums'] },
  note: { fontFamily: font.regular, fontSize: 16, lineHeight: 24, color: ink.text },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, height: 24 },
  meta: { fontFamily: font.mono, fontSize: 12, color: ink.muted },
  textBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 4 },
  textBtnLabel: { fontFamily: font.medium, fontSize: 13, color: ink.secondary },
  track: { height: 3, borderRadius: 2, backgroundColor: ink.raised, marginTop: 8, overflow: 'hidden' },
  fill: { height: 3, backgroundColor: ink.accent },
  controls: { flexDirection: 'row', gap: 8, marginTop: 16 },
  iconBtn: {
    width: 48,
    height: 48,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: ink.hairlineStrong,
    backgroundColor: ink.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: {
    flex: 1,
    height: 48,
    borderRadius: radius.control,
    backgroundColor: ink.text,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { color: ink.onText, fontFamily: font.medium, fontSize: 15 },
});
