import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing } from 'react-native';

import { dur, tones, type Tone } from '../theme';

export const ease = Easing.bezier(0.22, 1, 0.36, 1);

// Motion is reduced when the phone asks for it OR the app setting is on.
let osReduce = false;
let appReduce = false;
let reduceMotion = false;
const sync = () => (reduceMotion = osReduce || appReduce);
AccessibilityInfo.isReduceMotionEnabled?.()
  .then((v) => {
    osReduce = !!v;
    sync();
  })
  .catch(() => {});
AccessibilityInfo.addEventListener?.('reduceMotionChanged', (v) => {
  osReduce = !!v;
  sync();
});

export const ms = (d: number) => (reduceMotion ? 0 : d);
export const isReduced = () => reduceMotion;
export const setReduced = (v: boolean) => {
  appReduce = v;
  sync();
};

/** An animated number that eases to `value` whenever it changes. */
export function useTo(value: number, duration: number = dur.move, delay = 0) {
  const a = useRef(new Animated.Value(value)).current;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const anim = Animated.timing(a, {
      toValue: value,
      duration: ms(duration),
      delay: ms(delay),
      easing: ease,
      useNativeDriver: false,
    });
    anim.start();
    return () => anim.stop();
  }, [value, duration, delay, a]);
  return a;
}

/** Fades and lifts something in once, when it mounts. */
export function useEnter(delay = 0) {
  const a = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(a, { toValue: 1, duration: ms(dur.enter), delay: ms(delay), easing: ease, useNativeDriver: false }).start();
  }, [a, delay]);
  return a;
}

/** Cross-fades the three colours of a tone when the tone changes. */
export function useTone(tone: Tone = 'idle') {
  const [pair, setPair] = useState<[Tone, Tone]>([tone, tone]);
  const p = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (tone === pair[1]) return;
    setPair([pair[1], tone]);
    p.setValue(0);
    Animated.timing(p, { toValue: 1, duration: ms(dur.tone), easing: ease, useNativeDriver: false }).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tone]);
  const [from, to] = pair;
  const mix = (key: 'bg' | 'edge' | 'text') =>
    p.interpolate({ inputRange: [0, 1], outputRange: [tones[from][key], tones[to][key]] });
  return { bg: mix('bg'), edge: mix('edge'), text: mix('text'), raw: tones[to] };
}

/**
 * Keeps removed items around briefly so they can fade out in place
 * instead of vanishing. Returns entries with their last known index.
 */
export function usePresence<T extends { id: string }>(items: T[], linger = 260) {
  type Entry = { item: T; index: number; leaving: boolean };
  const [entries, setEntries] = useState<Entry[]>(() => items.map((item, index) => ({ item, index, leaving: false })));
  const prev = useRef<Entry[]>(entries);

  useEffect(() => {
    const ids = new Set(items.map((i) => i.id));
    const next: Entry[] = items.map((item, index) => ({ item, index, leaving: false }));
    const gone = prev.current.filter((e) => !ids.has(e.item.id) && !e.leaving).map((e) => ({ ...e, leaving: true }));
    const all = [...next, ...gone];
    prev.current = all;
    setEntries(all);
    if (gone.length) {
      const t = setTimeout(() => {
        prev.current = prev.current.filter((e) => !e.leaving);
        setEntries(prev.current);
      }, ms(linger) + 20);
      return () => clearTimeout(t);
    }
  }, [items, linger]);

  return entries;
}
