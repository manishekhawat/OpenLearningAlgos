import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

import { dur, font, ink, pointerColors, radius, type PtrColor, type Tone } from '../theme';
import { ease, ms, useTo, useTone } from './motion';

export const DEPTH = 3;

/** Fades out when `leaving` flips on, fades in on mount. */
function useFade(leaving: boolean) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(a, {
      toValue: leaving ? 0 : 1,
      duration: ms(leaving ? 220 : dur.enter),
      easing: ease,
      useNativeDriver: false,
    }).start();
  }, [leaving, a]);
  return a;
}

/**
 * A value block with a little physical depth: a face sitting on an edge
 * that peeks out underneath. Position, colour and presence all tween.
 */
export function Tile({
  x,
  y,
  w,
  h,
  tone = 'idle',
  label,
  leaving = false,
  round = false,
  fontSize,
  flat = false,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  tone?: Tone;
  label: string | number;
  leaving?: boolean;
  round?: boolean;
  fontSize?: number;
  flat?: boolean;
}) {
  const ax = useTo(x);
  const ay = useTo(y);
  const c = useTone(tone);
  const fade = useFade(leaving);
  const lift = fade.interpolate({ inputRange: [0, 1], outputRange: [6, 0] });
  const r = round ? Math.max(w, h) / 2 : radius.tile;
  const depth = flat ? 0 : DEPTH;
  const fs = fontSize ?? Math.max(11, Math.min(17, Math.floor(Math.min(w, h) * 0.4)));
  const text = String(label);

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: w,
        height: h + depth,
        opacity: fade,
        transform: [{ translateX: ax }, { translateY: Animated.add(ay, lift) }],
      }}
    >
      {depth > 0 && (
        <Animated.View
          style={{ position: 'absolute', left: 0, right: 0, top: depth, height: h, borderRadius: r, backgroundColor: c.edge }}
        />
      )}
      <Animated.View
        style={{
          width: w,
          height: h,
          borderRadius: r,
          backgroundColor: c.bg,
          borderWidth: 1,
          borderColor: c.edge,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Animated.Text
          numberOfLines={1}
          style={{
            color: c.text,
            fontFamily: font.monoMedium,
            fontSize: text.length > 3 ? fs * 0.8 : fs,
            fontVariant: ['tabular-nums'],
          }}
        >
          {text}
        </Animated.Text>
      </Animated.View>
    </Animated.View>
  );
}

/** A small named marker that slides under a slot. */
export function PointerTag({ x, y, w, label, color = 'a' }: { x: number; y: number; w: number; label: string; color?: PtrColor }) {
  const ax = useTo(x);
  const ay = useTo(y);
  const fade = useFade(false);
  const col = pointerColors[color];
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.ptr, { width: w, opacity: fade, transform: [{ translateX: ax }, { translateY: ay }] }]}
    >
      <View style={[styles.caret, { borderBottomColor: col }]} />
      <View style={[styles.ptrPill, { backgroundColor: col }]}>
        <Text style={styles.ptrText} numberOfLines={1}>
          {label}
        </Text>
      </View>
    </Animated.View>
  );
}

export const PTR_ROW = 26;

/** Assigns each pointer a row so pointers on the same slot stack instead of overlapping. */
export function stackPointers<T extends { at: number }>(ptrs: T[]) {
  const seen = new Map<number, number>();
  const rows = ptrs.map((p) => {
    const r = seen.get(p.at) ?? 0;
    seen.set(p.at, r + 1);
    return r;
  });
  const depth = Math.max(0, ...[...seen.values()]);
  return { rows, depth };
}

export function PanelTitle({ children }: { children: string }) {
  return <Text style={styles.title}>{children}</Text>;
}

const styles = StyleSheet.create({
  ptr: { position: 'absolute', left: 0, top: 0, alignItems: 'center' },
  caret: {
    width: 0,
    height: 0,
    borderLeftWidth: 4,
    borderRightWidth: 4,
    borderBottomWidth: 5,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
  ptrPill: { borderRadius: 4, paddingHorizontal: 4, minWidth: 18, height: 16, alignItems: 'center', justifyContent: 'center' },
  ptrText: { color: '#fff', fontFamily: font.monoMedium, fontSize: 11, lineHeight: 14 },
  title: { color: ink.secondary, fontFamily: font.regular, fontSize: 13, lineHeight: 20, marginBottom: 8 },
});
